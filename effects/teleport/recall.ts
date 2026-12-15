import { clamp01, defineEffect, ease, fade, keys, lerp, pulse, ramp, Rng, TAU } from '../../core/index.ts';
import type { Fx, Pen, Role, SimIo } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { recallCircle, recallColumn, recallCrown, recallRunes } from '../../shapes/recall.ts';

type Params = 'radius' | 'runeCount' | 'columnHeight' | 'motes' | 'streamCount' | 'closeIn' | 'spin' | 'beamWidth';

// Two seconds: 30 frames in 15 fps toon and 24 in 12 fps pixel, so stepped themes loop cleanly without stutter.
const PERIOD = 2;
// Seconds the opening floor-circle trace and sequential rune ignition take before the standing channel begins.
const OPEN = 0.55;
// Seconds the ending takes after stop(): either the rising departure column & flash, or the interrupted collapse.
const RELEASE = 0.72;
// Outer ring radius inside the floor quad, leaving room for the outer glow in soft themes.
const RING_UV = 0.78;
// Fixed simulation step in seconds (matches core/sim.ts).
const STEP = 1 / 60;
// Completion cutoff: if the game fed `progress` and stopped below this, the recall was interrupted early.
const COMPLETE_AT = 0.95;

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  slot: number;
  r: number;
  role: Role;
}

interface SimState {
  rng: Rng;
  motes: Mote[];
  owed: number;
  t: number;
}

const MOTE_ROLES: readonly Role[] = ['primary', 'secondary', 'accent', 'primary', 'accent', 'secondary'];

function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  // Keep the overhead gathering crown clearly above the floor circle even when vary picks large radius + low columnHeight.
  const H = Math.max(fx.p.columnHeight, R * 1.12 + 0.36);
  const runeCount = Math.round(fx.p.runeCount);
  const streamCount = Math.round(fx.p.streamCount);
  const spin = calm ? 0 : Math.round(fx.p.spin);
  const closeIn = fx.p.closeIn;
  const beamW = fx.p.beamWidth;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Live progress input (0..1) fed by the game via handle.set('progress', v). Negative means not fed (preview/default).
  const rawProg = (): number => fx.input('progress', -1);
  const isInterrupted = (): boolean => {
    const p = rawProg();
    return p >= 0 && p < COMPLETE_AT;
  };
  const isLiveDone = (): boolean => rawProg() >= 0.98;
  const ringScale = (): number => {
    const p = rawProg();
    return p >= 0 ? lerp(1, 1 - closeIn, clamp01(p)) : 1;
  };

  // Floor circle quad sized so RING_UV lands exactly on R units.
  const quad = R / RING_UV;
  // Inner contraction guide ring reflects `closeIn` visually even before live progress is driven.
  const innerUv = RING_UV * (0.72 - 0.32 * closeIn);
  const runeRingUv = 0.5 * (RING_UV + innerUv);
  const ringW = Math.max(0.056 * Math.sqrt(chunk), pix ? 0.095 / quad : 0);
  // Rune glyph size fits cleanly inside the annular band and avoids neighbour overlap up to 12 runes.
  const maxByArc = (0.36 * TAU * runeRingUv) / runeCount;
  const maxByBand = 0.45 * (RING_UV - innerUv);
  const glyphUv = Math.max(0.052, Math.min(0.11, maxByArc, maxByBand) * Math.sqrt(chunk));
  const phase = fx.rand.next();

  // ---- 1. Floor recall circle: traces itself clockwise on opening, holds & closes in with progress, then compresses.
  const circleParams = {
    radius: RING_UV,
    inner: innerUv,
    width: ringW,
    bloom: flat ? 0 : 1,
    pool: flat ? 0 : 0.16,
    ticks: 4,
  };
  fx.shape(recallCircle, {
    name: 'circle',
    loop: false,
    dur: OPEN,
    space: 'ground',
    size: () => quad * ringScale(),
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: flat ? 0 : 0.85,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: {
      ...circleParams,
      trace: ramp(0.04, 1, ease.outCubic),
      pulse: (u) => u,
    },
  });
  fx.shape(recallCircle, {
    name: 'circle',
    at: OPEN,
    space: 'ground',
    size: (u) => quad * ringScale() * (1 + (calm ? 0 : 0.025 * pulse(1)(u))),
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: flat ? 0 : 0.85,
    p: {
      ...circleParams,
      trace: 1,
      pulse: (u) => u,
    },
    close: {
      size: (e) => {
        if (isInterrupted()) return Math.max(0, 1 - ease.in(Math.min(1, e / 0.36)));
        // On completion, the ring pinches inward tightly by `closeIn`, then vanishes as it lifts into the column.
        if (e < 0.24) return lerp(1, 1 - closeIn * 0.7, ease.out(e / 0.24));
        return Math.max(0, (1 - closeIn * 0.7) * (1 - ease.in(Math.min(1, (e - 0.24) / 0.2))));
      },
    },
  });

  // ---- 2. Floor arcane runes: light up one by one around the ring, cycle during channel, extinguish on stop.
  const runeBase = {
    ring: runeRingUv,
    count: runeCount,
    glyph: glyphUv,
    bloom: flat ? 0 : 1,
  };
  fx.shape(recallRunes, {
    name: 'runes',
    loop: false,
    dur: OPEN,
    space: 'ground',
    size: () => quad * ringScale(),
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: flat ? 0 : 0.9,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: {
      ...runeBase,
      lit: (u) => {
        const p = rawProg();
        return p >= 0 ? clamp01(p) * ease.out(u) : ease.out(u);
      },
      turn: 0,
      wave: (u) => u,
    },
  });
  fx.shape(recallRunes, {
    name: 'runes',
    at: OPEN,
    space: 'ground',
    size: (u) => quad * ringScale() * (1 + (calm ? 0 : 0.025 * pulse(1)(u))),
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: flat ? 0 : 0.9,
    p: {
      ...runeBase,
      lit: () => {
        const p = rawProg();
        return p >= 0 ? clamp01(p) : 1;
      },
      turn: spin,
      wave: (u) => (calm ? 0.5 : u),
    },
    close: {
      size: (e) => {
        const cut = isInterrupted() ? 0.28 : 0.32;
        return Math.max(0, 1 - ease.in(Math.min(1, e / cut)));
      },
    },
  });

  // ---- 3. Thin vertical light streams rising from the closing ring up to the overhead crown.
  const streamW = (pix ? 0.095 : flat ? 0.085 : 0.072) * Math.sqrt(chunk);
  for (let i = 0; i < streamCount; i += 1) {
    const a0 = (i / streamCount) * TAU + phase * TAU;
    const twist = calm ? 0 : 1.05 * (spin < 0 ? -1 : 1);
    fx.ribbon({
      name: 'streams',
      at: 0.16,
      segments: 20,
      path: (s, u) => {
        const sc = ringScale();
        const rBase = R * sc * 0.9;
        const rTop = Math.min(0.32, R * 0.2 * beamW);
        // Stay wider through the lower half so streams read as a rising cylindrical column gathering overhead.
        const pinch = ease.in(s);
        const rad = lerp(rBase, rTop, pinch);
        const ang = a0 + spin * u * TAU + twist * s;
        return [Math.cos(ang) * rad, lerp(0.05, H * 0.96, s) + Math.sin(ang) * rad * 0.2];
      },
      width: (u) => streamW * (0.76 + 0.24 * Math.sin((u + i / streamCount) * TAU)),
      taper: (s) => Math.sin(s * Math.PI) ** 0.48,
      color: ['secondary', 'primary', 'accent'],
      alpha: flat ? 1 : 0.78,
      glow: flat ? 0 : 0.9,
      close: { size: keys([0, 1], [0.28, 0]), alpha: (e) => (e < 0.3 ? 1 : 0) },
    });
  }

  // ---- 4. Overhead gathering crown where rising streams and motes converge.
  const crownQuad = Math.min(0.84, 0.2 + R * 0.35 * beamW);
  const crownParams = {
    star: 0.48,
    ring: 0.74,
    width: Math.max(0.095 * Math.sqrt(chunk), pix ? 0.1 / crownQuad : 0),
    bloom: flat ? 0 : 1,
  };
  const crownAt = 0.24;
  fx.shape(recallCrown, {
    name: 'crown',
    loop: false,
    at: crownAt,
    dur: OPEN - crownAt,
    pos: [0, H],
    size: (u) => crownQuad * (0.12 + 0.88 * ease.outBack(u)),
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: flat ? 0 : 0.95,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { ...crownParams, spin: 0 },
  });
  fx.shape(recallCrown, {
    name: 'crown',
    at: OPEN,
    pos: [0, H],
    size: (u) => {
      const p = rawProg();
      const boost = p >= 0 ? 0.85 + 0.35 * clamp01(p) : 1;
      return crownQuad * boost * (0.94 + (calm ? 0 : 0.1 * pulse(2)(u)));
    },
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: flat ? 0 : 0.95,
    p: {
      ...crownParams,
      spin: (u) => (calm ? 0 : (spin === 0 ? 0.5 : spin) * u),
    },
    close: {
      size: (e) => {
        if (isInterrupted()) return Math.max(0, 1 - ease.in(Math.min(1, e / 0.26)));
        if (e < 0.14) return 1 + 0.35 * ease.out(e / 0.14);
        return Math.max(0, 1.35 * (1 - ease.in(Math.min(1, (e - 0.14) / 0.24))));
      },
    },
  });

  // ---- 5. Thin rising streams of motes (fx.sim): rise from the closing ring & gather overhead;
  //         if stopped early (progress < 0.95), upward lift cuts out and motes fall under gravity!
  const simSeed = fx.rand.int(0x7fffffff);
  const moteRate = fx.p.motes;
  const moteGone = RELEASE * 0.82;
  if (moteRate > 0) {
    fx.sim<SimState>({
      name: 'motes',
      init: () => ({ rng: new Rng(simSeed), motes: [], owed: 0, t: 0 }),
      step: (s, dt, t, _rng, io) => {
        s.t = t + dt;
        const rng = s.rng;
        const rawP = io.input('progress', -1);
        const prog = rawP >= 0 ? clamp01(rawP) : -1;
        const earlyStop = io.stopped && rawP >= 0 && rawP < COMPLETE_AT;
        const completeStop = io.stopped && (rawP < 0 || rawP >= COMPLETE_AT);
        const liveDone = !io.stopped && rawP >= 0.98;
        const sc = prog >= 0 ? lerp(1, 1 - closeIn, prog) : 1;
        const floor = io.floor;

        // Spawn motes in thin streams from the active rune positions around the floor circle.
        if (!io.stopped && !liveDone) {
          s.owed += moteRate * io.intensity * io.density * dt;
          const cap = Math.max(8, Math.round(140 * io.density));
          const activeSlots = prog >= 0 ? Math.max(1, Math.ceil(prog * runeCount)) : runeCount;
          while (s.owed >= 1 && s.motes.length < cap) {
            s.owed -= 1;
            const slot = rng.int(activeSlots);
            const spinA = spin * (t / PERIOD) * TAU;
            const slotA = Math.PI * 0.5 - ((slot + 0.5) / runeCount) * TAU + spinA + rng.range(-0.1, 0.1);
            const rSpawn = R * sc * rng.range(0.76, 1.0);
            const x = Math.cos(slotA) * rSpawn;
            let y = Math.sin(slotA) * rSpawn * 0.24 + rng.range(0.02, 0.14);
            if (floor && y < floor.y) y = floor.y;
            const life = rng.range(1.15, 1.7);
            const role = MOTE_ROLES[(slot + rng.int(MOTE_ROLES.length)) % MOTE_ROLES.length] ?? 'primary';
            s.motes.push({
              x,
              y,
              vx: -x * rng.range(0.18, 0.42),
              vy: H * rng.range(0.68, 0.98),
              age: 0,
              life,
              slot,
              r: rng.next(),
              role,
            });
          }
        }

        // Real downward gravity scaled by io.gravity, plus wind along x and floor bounce.
        const channelSag = 0.62 * io.gravity;
        const liftBase = 0.62 + 1.15 * (H / 2.3);
        const swirlDir = spin < 0 ? -1 : 1;
        for (let i = s.motes.length - 1; i >= 0; i -= 1) {
          const m = s.motes[i]!;
          m.age += dt;
          if (earlyStop) {
            // Interrupted: upward channel fails, motes drop under gravity.
            m.vx += io.wind * dt;
            m.vy -= 5.8 * io.gravity * dt;
            m.vx *= 1 - 0.6 * dt;
          } else if (completeStop || liveDone) {
            // Completed: motes pull tightly into the ascending column and surge skyward.
            m.vx += (-m.x * 7.5 + io.wind) * dt;
            m.vy += (5.2 - channelSag) * dt;
            m.vx *= 1 - 2.2 * dt;
          } else {
            // Active channel: thin rising streams spiral gently inward and gather overhead around (0, H).
            const hRatio = clamp01(m.y / Math.max(0.5, H));
            const targetR = lerp(R * sc * 0.78, 0.14 * R * beamW, ease.in(hRatio));
            const curR = Math.abs(m.x);
            const pullIn = curR > targetR * 0.45 ? -Math.sign(m.x) * (curR - targetR * 0.35) * 2.8 : -m.x * 1.9;
            const spiralX = calm ? 0 : swirlDir * Math.cos(m.age * 3.4 + m.r * TAU) * 0.48 * (1 - 0.55 * hRatio);
            m.vx += (pullIn + spiralX + io.wind) * dt;
            // Strong climb through the lower column, then gather smoothly around the overhead crown at H.
            const overTop = m.y > H * 0.9 ? (m.y - H * 0.9) * 8.0 : 0;
            m.vy += (liftBase * (1 - 0.58 * hRatio) - channelSag - overTop) * dt;
            m.vx *= 1 - 1.25 * dt;
            m.vy *= 1 - (0.35 + 1.65 * hRatio * hRatio) * dt;
          }
          m.x += m.vx * dt;
          m.y += m.vy * dt;

          // Respect game floor (Styling.floor) when given, and ground plane during early fall.
          if (floor && m.y < floor.y) {
            m.y = floor.y;
            if (m.vy < -0.25) m.vx *= 1 - floor.friction;
            m.vy = m.vy < 0 ? -m.vy * floor.bounce : m.vy;
          } else if (earlyStop && m.y < -0.15 * R) {
            m.y = -0.15 * R;
            m.vy = -m.vy * 0.3;
            m.vx *= 0.7;
          }
          // Clamp vertical reach inside column bounds.
          const topCap = H * 1.18;
          if (m.y > topCap) {
            m.y = topCap;
            if (m.vy > 0) m.vy *= 0.2;
          }
          if (!io.stopped && m.age >= m.life) s.motes.splice(i, 1);
          else if (io.stopped && io.sinceStop > moteGone + 0.05) s.motes.splice(i, 1);
        }
      },
      draw: (s, pen: Pen, lt: number, io: SimIo) => {
        const stopFade = !io.stopped ? 1 : clamp01((moteGone - io.sinceStop) / (moteGone - 0.08));
        if (stopFade <= 0) return;
        const since = Math.max(0, Math.min(STEP, lt - s.t));
        const floorY = io.floor ? io.floor.y : -Infinity;
        for (const m of s.motes) {
          const u = clamp01(m.age / m.life);
          const x = m.x + m.vx * since;
          const y = Math.max(floorY, m.y + m.vy * since);
          const lifeScale = pix
            ? keys([0, 0.35], [0.14, 1], [0.76, 0.85], [1, 0])(u)
            : keys([0, 0.25], [0.14, 1], [0.78, 0.85], [1, 0.15])(u);
          const sz = (soft ? 0.072 + 0.048 * m.r : 0.062 + 0.042 * m.r) * lifeScale * stopFade;
          if (sz >= (flat ? 0.018 : 0.004)) {
            const nearTop = y > H * 0.72;
            const role: Role = nearTop && m.r > 0.5 ? 'core' : m.role;
            const speed = Math.hypot(m.vx, m.vy);
            const stretch = !pix && speed > 1.3 ? Math.min(2.4, 1 + (speed - 1.3) * 0.3) : 1;
            const rot = stretch > 1 ? Math.atan2(m.vy, m.vx) : 0;
            const a = flat ? 1 : fade(0.12, 0.3)(u) * stopFade;
            if (soft) {
              pen.mark({
                x,
                y,
                size: sz * 2.3,
                sprite: 'glow',
                color: m.role,
                alpha: a * 0.48,
                glow: 1,
                rand: m.r,
              });
            }
            pen.mark({
              x,
              y,
              size: sz,
              aspect: stretch,
              rot,
              sprite: stretch > 1.4 ? 'spark' : 'mote',
              color: role,
              alpha: a,
              glow: flat ? 0 : 1,
              rand: m.r,
            });
          }
        }
      },
    });
  }

  // ---- 6. Ascending departure column: rises from the floor ring and flashes when recall completes
  //         (either live at progress >= 0.98, or on stop() when not interrupted early).
  const colHalfW = Math.min(1.6, Math.max(0.45, R * beamW * 0.82));
  const colHalfH = H * 0.66;
  const colPos: readonly [number, number] = [0, H * 0.62];

  // Live completion column (shows immediately if a game holds progress at 1.0 before calling stop()).
  fx.shape(recallColumn, {
    name: 'column',
    pos: colPos,
    size: [() => (isLiveDone() ? colHalfW : 0), () => (isLiveDone() ? colHalfH : 0)],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: flat ? 0 : 0.95,
    alpha: () => (isLiveDone() ? 1 : 0),
    p: {
      beam: (u) => 0.44 + (calm ? 0 : 0.06 * pulse(2)(u)),
      top: 1,
      ringY: (u) => lerp(-0.85, 0.9, u),
      ringW: 0.12,
      bloom: flat ? 0 : 1,
    },
    close: { size: keys([0, 1], [0.1, 0]) },
  });

  // Departure column on stop() (when completed / default run; stays hidden on early interrupt).
  const colDur = RELEASE * 0.86;
  fx.shape(recallColumn, {
    name: 'column',
    when: 'stop',
    at: 0.02,
    dur: colDur,
    pos: colPos,
    size: [() => (isInterrupted() ? 0 : colHalfW), () => (isInterrupted() ? 0 : colHalfH)],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: flat ? 0 : 0.95,
    alpha: (u) => {
      if (isInterrupted()) return 0;
      if (flat) return u < 0.92 ? 1 : 0;
      return keys([0, 0.3], [0.14, 1], [0.68, 0.88], [0.94, 0], [1, 0])(u);
    },
    p: {
      beam: keys([0, 0.24], [0.16, 0.62], [0.46, 0.46], [0.9, 0], [1, 0]),
      top: ramp(0.12, 1, ease.outExpo),
      ringY: ramp(-0.82, 0.54, ease.outCubic),
      ringW: keys([0, 0.14], [0.2, 0.16], [0.48, 0.06], [0.62, 0]),
      bloom: flat ? 0 : 1,
    },
  });

  // ---- 7. Departure flash at the rising column's ignition peak (hidden on early interrupt).
  const flashPos: readonly [number, number] = [0, H * 0.46];
  const flashSize = Math.min(1.65, R * (0.65 + 0.45 * beamW));
  if (soft) {
    fx.shape(glow, {
      name: 'flash',
      when: 'stop',
      at: 0.05,
      dur: 0.34,
      pos: flashPos,
      size: (u) => (isInterrupted() ? 0 : flashSize * (0.55 + 0.65 * ease.outCubic(u))),
      color: 'accent',
      color2: 'core',
      glow: 1,
      alpha: (u) => (isInterrupted() ? 0 : keys([0, 0], [0.22, 0.92], [1, 0])(u)),
      p: { power: 1.5 },
    });
  } else {
    fx.shape(burst, {
      name: 'flash',
      when: 'stop',
      at: 0.05,
      dur: 0.3,
      pos: flashPos,
      size: (u) => (isInterrupted() ? 0 : flashSize * 0.78 * keys([0, 0.18], [0.28, 1], [0.84, 0], [1, 0])(u)),
      color: 'accent',
      color2: 'core',
      glow: 0,
      alpha: (u) => (isInterrupted() || u >= 0.85 ? 0 : 1),
      p: { radius: 0.9, spikes: 8, sharp: 1.7, inner: 0.28, jitter: 0.35 },
    });
  }

  // ---- 8. Dynamic light on the floor during channel and spiking brightly on departure.
  fx.light({
    name: 'light',
    pos: [0, 0.4],
    color: 'primary',
    intensity: (u) => 0.75 + 0.25 * pulse(1)(u),
    radius: R * 3.2,
    close: { alpha: keys([0, 1], [0.35, 0]) },
  });
  fx.light({
    name: 'light',
    when: 'stop',
    at: 0.04,
    dur: 0.42,
    pos: flashPos,
    color: 'accent',
    intensity: (u) => (isInterrupted() ? 0 : 1.7 * keys([0, 0.2], [0.22, 1], [1, 0])(u)),
    radius: R * 3.8,
  });

  // ---- Sound & camera feel.
  fx.sound('sparkle', { at: 0.04, volume: 0.45 });
  fx.sound('charge', { loop: true, volume: 0.55 });
  fx.sound('rise', { when: 'stop', volume: 0.75 });
  fx.sound('whoosh', { when: 'stop', at: 0.06, volume: 0.55 });
  if (!calm) {
    fx.feel({ at: 0.08, shake: 0.03 });
    fx.feel({ when: 'stop', at: 0.05, shake: 0.11, zoom: 0.035 });
  }
}

export default defineEffect({
  id: 'teleport.recall',
  title: 'Recall',
  category: 'teleport',
  use: 'A character channels a teleport home while standing still: place at their feet, feed input "progress" from 0 to 1, and call stop() when interrupted or complete.',
  find: {
    en: ['recall', 'teleport home', 'hearthstone', 'return', 'warp channel', 'town portal', 'channel teleport', 'fast travel'],
    zh: ['回城', '传送回家', '炉石', '引导传送', '回城法阵', '传送阵'],
  },
  events: [],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 2.4,
  center: [0, 0.75],
  extentMax: 4.1,
  elemental: true,
  params: {
    radius: { default: 1.15, min: 0.65, max: 2.0, about: 'Radius of the recall circle on the floor in units; 1.15 fits around one character.' },
    runeCount: { default: 6, min: 3, max: 12, about: 'Number of arcane runes spaced around the floor circle; rounded to a whole number.' },
    columnHeight: { default: 2.35, min: 1.7, max: 3.4, about: 'Height in units where rising motes gather overhead and the departure column ascends.' },
    motes: { default: 22, min: 0, max: 48, about: 'Motes rising in thin streams from the ring per second; 0 for none.' },
    streamCount: { default: 4, min: 0, max: 6, about: 'Thin vertical light filaments rising from the circle to the overhead beacon; 0 for none. Rounded to a whole number.' },
    closeIn: { default: 0.42, min: 0.1, max: 0.65, about: 'How tightly the floor ring closes in toward the feet as input "progress" approaches 1.' },
    spin: { default: 1, min: -2, max: 2, about: 'Whole turns the runes and rising streams make per 2 s cycle; 0 holds still, negative reverses.' },
    beamWidth: { default: 0.72, min: 0.35, max: 1.25, about: 'Width of the overhead gathering crown and ascending departure column, as a share of radius.' },
  },
  variants: {
    hearth: {
      about: 'A warm golden hearthstone recall with eight runes, a broader departure pillar and a bright chime.',
      colors: ['#ffb833', '#d95b16', '#fff2a6'],
      params: { runeCount: 8, beamWidth: 0.95, closeIn: 0.5 },
      pitch: 1.12,
    },
    astral: {
      about: 'A tall celestial starlight recall with ten fine runes, a slender spire and a dense rise of motes.',
      colors: ['#5ce1ff', '#3b4fff', '#e0a6ff'],
      params: { runeCount: 10, columnHeight: 3.1, beamWidth: 0.48, motes: 40, streamCount: 6 },
    },
    crimson: {
      about: 'A wide, ominous dark-pact recall turning in reverse with four bold runes and no light filaments.',
      colors: ['#ff2e4c', '#7a0a24', '#ff9b54'],
      params: { radius: 1.55, runeCount: 4, spin: -1, streamCount: 0, closeIn: 0.25 },
      pitch: 0.78,
    },
    swift: {
      about: 'A compact, brisk emergency recall: smaller circle, shorter ascent and faster channel tempo.',
      speed: 1.5,
      params: { radius: 0.8, columnHeight: 1.75, runeCount: 5, motes: 14 },
      volume: 0.85,
    },
    bare: {
      about: 'A floor-focused recall keeping the traced circle, runes, motes and final column without filaments or overhead crown.',
      params: { streamCount: 0, closeIn: 0.55 },
      parts: { crown: { off: true } },
    },
  },
  source: 'teleportation/circle-ignition',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
