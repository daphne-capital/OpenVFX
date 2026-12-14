import { clamp01, defineEffect, ease, fade, keys, lerp, pulse, Rng, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { vacuumKnot, vacuumStreaks } from '../../shapes/vacuum-pull.ts';

type Params = 'radius' | 'pullStrength' | 'swirl' | 'streaks' | 'streakWidth' | 'knotSize' | 'debris' | 'dust';

// Two seconds: a whole number of drawings in every stepped theme (30 at 15 fps toon, 24 at 12 fps pixel).
const PERIOD = 2;
// Seconds the inward suction takes to spin up; the standing loop starts here with matching phase and speed.
const OPEN = 0.26;
// Seconds after stop() for the streaks to relax outward and the airborne debris to drop onto the floor and clear.
const RELEASE = 0.75;
// Radius of the streak field inside its quad, leaving a small margin so soft glow never clips at the quad edge.
const FIELD = 0.92;
// Radius of the turbulent knot inside its quad.
const KNOT_R = 0.78;
// Fixed step of fx.sim, for smooth sub-step interpolation when drawing.
const SIM_STEP = 1 / 60;
// Time after stop() by which dropping debris shrinks away cleanly (leaving a full stepped-frame empty margin).
const DROP_SHRINK_START = 0.36;
const DROP_GONE = 0.52;
// Downward acceleration applied to airborne debris when suction cuts off on stop(), scaled by io.gravity.
const DROP_GRAVITY = 9.5;
// Gentle downward sag while debris is still caught in the draft, scaled by io.gravity.
const DRAFT_WEIGHT = 0.65;

interface DebrisPiece {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rot: number;
  spin: number;
  size: number;
  age: number;
  life: number;
  r: number;
  leaf: boolean;
  dropY: number;
  dropSet: boolean;
}

interface DebrisState {
  rng: Rng;
  items: DebrisPiece[];
  owed: number;
  opened: boolean;
  t: number;
}

/** Shared builder for normal and reduced-motion (`calm`) plays so both keep the same silhouette and sounds. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const pull = fx.p.pullStrength;
  const swirl = fx.p.swirl;
  const arms = Math.round(fx.p.streaks);
  const wScale = fx.p.streakWidth;
  // Keep the central knot compact relative to small pull radii so every random take stays a wide inward pull.
  const knotR = Math.min(fx.p.knotSize, R * 0.36);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Whole integer turns and flow cycles per 2 s period so the floor wind field loops with zero seam.
  const fieldSpin = calm ? 0 : Math.max(1, Math.round(0.65 * swirl));
  const fieldFlow = calm ? 1 : Math.max(1, Math.round(1.9 * pull));
  const knotSpin = calm ? 0 : Math.max(1, Math.round(1.35 * pull + 0.55 * swirl));

  const phase = fx.rand.next();
  const fieldQuad = R / FIELD;
  const knotQuad = knotR / KNOT_R;
  const innerShare = clamp01((knotR * 0.78) / R);

  // Streak half-width in uv units: sleek wind whips on soft themes, crisp bold comic/pixel arcs on flat themes.
  const baseW = soft ? 0.0175 : pix ? 0.025 : 0.022;
  const streakW = baseW * wScale * (flat ? Math.sqrt(chunk) : 1) * (4 / Math.max(R, 1.5)) ** 0.28;
  const twistRad = (0.95 + 1.15 * swirl) * (calm ? 0.55 : 1);
  const accelExp = 1.25 + 0.45 * pull;
  const dashes = 1.05 + 0.28 * (R / 4);

  const streakBase = {
    radius: FIELD,
    inner: Math.max(0.08, Math.min(0.32, innerShare)),
    arms,
    twist: twistRad,
    width: streakW,
    accel: accelExp,
    dashes,
    sub: pix ? 0.58 : 0.78,
    phase,
  };

  // Seamless opening handoff at OPEN: opening copy arrives at turn = 0, slide = 0 with matching velocity.
  const openFieldTurn = (u: number): number => fieldSpin * (u - 1) * (OPEN / PERIOD);
  const openFieldSlide = (u: number): number => fieldFlow * (u - 1) * (OPEN / PERIOD);
  const openGrow = (u: number): number => ease.outCubic(u);

  // On stop: the floor wind streaks visibly relax (twist unwinds outward, quad eases out slightly) and thin cleanly to 0;
  // once width has reached 0, size and alpha close to 0 unseen so the last frame is completely empty in every theme.
  const streakClose = {
    size: keys([0, 1], [0.56, 1.06], [0.7, 0]),
    alpha: keys([0, 1], [flat ? 0.56 : 0.46, 1], [flat ? 0.66 : 0.6, 0]),
    p: {
      twist: keys([0, 1], [0.58, 0.35]),
      width: keys([0, 1], [0.12, 0.84], [flat ? 0.46 : 0.54, 0]),
    },
  };

  // ---- 1. Floor wind streaks (`streaks`, space: 'ground'): curved accelerating air streams + 3 hero gust ribbons.
  fx.shape(vacuumStreaks, {
    name: 'streaks', loop: false, dur: OPEN, space: 'ground',
    size: (u) => fieldQuad * (1.05 - 0.05 * ease.outCubic(u)),
    color: 'primary', color2: 'core', color3: 'secondary',
    glow: flat ? 0 : 0.72,
    alpha: (u) => (u < 1 ? (flat ? 1 : clamp01(u / 0.25)) : 0),
    p: {
      ...streakBase,
      spin: 0,
      turn: openFieldTurn,
      flow: 0,
      slide: openFieldSlide,
      width: (u) => streakW * openGrow(u),
    },
  });
  fx.shape(vacuumStreaks, {
    name: 'streaks', at: OPEN, space: 'ground', size: fieldQuad,
    color: 'primary', color2: 'core', color3: 'secondary',
    glow: flat ? 0 : 0.72,
    p: { ...streakBase, spin: fieldSpin, turn: 0, flow: fieldFlow, slide: 0 },
    close: streakClose,
  });

  // Three hero wind-whip ribbons sweeping inward along curved spiral paths across the floor for bold kinetic read.
  const ribbonCount = calm ? 2 : 3;
  const ribbonSpan = 0.86;
  const ribbonW = (pix ? 0.2 : flat ? 0.19 : 0.2) * wScale * (0.65 + 0.35 * (R / 4));
  const ribbonHead = (u: number): number => ease.in(clamp01(u / ribbonSpan));
  const ribbonTail = (u: number): number => ease.in(clamp01((u - 0.24) / (ribbonSpan - 0.24)));
  const ribbonWidth = (u: number): number => {
    const a = clamp01(u / 0.14);
    const b = clamp01((ribbonSpan - u) / 0.16);
    return ribbonW * a * b;
  };
  for (let i = 0; i < ribbonCount; i += 1) {
    const baseAng = phase * TAU + (i * TAU) / ribbonCount;
    const offsetAt = (i * PERIOD) / ribbonCount;
    const isSecondary = i === 1;
    fx.ribbon({
      name: 'streaks',
      at: offsetAt,
      dur: PERIOD,
      space: 'ground',
      path: (s, u) => {
        // s runs 0 (outer tail) -> 1 (inner leading head), accelerating radially as s approaches 1.
        const rNow = lerp(R * 0.94, knotR * 0.62, s ** (0.85 + 0.22 * pull));
        const aNow = baseAng + (calm ? 0 : u * 0.55 * swirl) + twistRad * 0.85 * (1 - (rNow / R) ** 0.68);
        return [Math.cos(aNow) * rNow, Math.sin(aNow) * rNow];
      },
      head: ribbonHead,
      tail: ribbonTail,
      width: ribbonWidth,
      taper: (s) => Math.sin(Math.PI * s) ** 0.75,
      color: isSecondary
        ? (soft ? ['secondary', 'primary', 'core'] : 'secondary')
        : (soft ? ['secondary', 'primary', 'core'] : 'primary'),
      alpha: 1,
      glow: flat ? 0 : 0.78,
      segments: 22,
      close: { size: keys([0, 1], [0.46, 0]), alpha: keys([0, 1], [0.46, 1], [0.52, 0]) },
    });
  }

  // ---- 2. Small churning turbulent wind knot at the centre (`knot`, space: 'ground').
  const knotW = ((pix ? 0.128 : 0.098) * (0.72 + 0.28 * wScale)) * (flat ? Math.sqrt(chunk) : 1);
  const knotBase = {
    radius: KNOT_R,
    coils: 3,
    twist: (2.9 + 1.3 * swirl) * (calm ? 0.55 : 1),
    width: knotW,
    churn: calm ? 0.25 : 0.55 + 0.35 * pull,
    phase: (phase + 0.31) % 1,
  };
  const openKnotTurn = (u: number): number => knotSpin * (u - 1) * (OPEN / PERIOD);
  const knotClose = {
    size: keys([0, 1], [0.54, 1.15], [0.66, 0]),
    alpha: keys([0, 1], [flat ? 0.54 : 0.44, 1], [flat ? 0.64 : 0.58, 0]),
    p: {
      twist: keys([0, 1], [0.52, 0.28]),
      width: keys([0, 1], [0.12, 0.88], [flat ? 0.4 : 0.52, 0]),
    },
  };
  fx.shape(vacuumKnot, {
    name: 'knot', loop: false, dur: OPEN, space: 'ground',
    size: (u) => knotQuad * (0.35 + 0.65 * ease.outBack(u)),
    color: 'primary', color2: 'core', color3: 'accent',
    glow: flat ? 0 : 0.84,
    alpha: (u) => (u < 1 ? (flat ? 1 : clamp01(u / 0.22)) : 0),
    p: { ...knotBase, spin: 0, turn: openKnotTurn, width: (u) => knotW * openGrow(u) },
  });
  fx.shape(vacuumKnot, {
    name: 'knot', at: OPEN, space: 'ground', size: knotQuad,
    color: 'primary', color2: 'core', color3: 'accent',
    glow: flat ? 0 : 0.84,
    p: { ...knotBase, spin: knotSpin, turn: 0 },
    close: knotClose,
  });

  // ---- 3. Swirling floor dust (`dust`, space: 'ground'): puffs pulled inward along the floor and swallowed.
  // Max life divides PERIOD (1 s divides 2 s) so streams close cleanly with zero seam.
  const dustRate = fx.p.dust * (pix ? 0.55 : 1) * fx.intensity;
  const omega = calm ? 0 : (1.1 + 1.1 * swirl) * (0.65 + 0.35 * pull);
  const pullCurve = (u: number): number => u ** (1.35 + 0.4 * pull);
  if (dustRate > 0) {
    fx.sprites({
      name: 'dust',
      space: 'ground',
      sprite: 'puff',
      rate: dustRate,
      life: [0.65, 1],
      from: { shape: 'ring', r: R * 0.88 },
      speed: 0,
      orbit: calm ? 0 : [omega * 0.75, omega * 1.25],
      pull: { to: [0, 0], over: pullCurve },
      size: [0.15 * (0.75 + 0.25 * (R / 4)), 0.27 * (0.75 + 0.25 * (R / 4))],
      sizeOver: pix
        ? keys([0, 0.35], [0.18, 1], [0.76, 0.7], [1, 0])
        : keys([0, 0.25], [0.18, 1], [0.8, 0.6], [1, 0.1]),
      alpha: flat ? 1 : 0.64,
      alphaOver: pix ? undefined : fade(0.14, 0.24),
      rot: [0, TAU],
      spin: calm ? 0 : [-2.2, 2.2],
      color: ['secondary', 'primary'],
      glow: flat ? 0 : 0.4,
      close: { size: keys([0, 1], [0.46, 0]) },
    });
  }

  // ---- 4. Fast air-grit streaks (`grit`, space: 'ground'): fine speeding wind wisps rushing into the knot.
  const gritRate = (pix ? 0.48 : 1) * (7 + 1.3 * arms + 5 * pull) * fx.intensity;
  fx.sprites({
    name: 'grit',
    space: 'ground',
    sprite: 'spark',
    rate: gritRate,
    life: [0.42, 0.6666667],
    from: { shape: 'ring', r: R * 0.82 },
    speed: 0,
    orbit: calm ? 0 : [omega * 1.05, omega * 1.6],
    pull: { to: [0, 0], over: (u) => 0.94 * pullCurve(u) },
    rot: 'velocity',
    size: pix ? [0.055, 0.08] : [0.05, 0.082],
    aspect: pix ? [1.4, 2.1] : [2.5, 4.3],
    sizeOver: pix
      ? keys([0, 0.45], [0.2, 1], [0.8, 0.85], [1, 0])
      : keys([0, 0.3], [0.18, 1], [0.85, 0.75], [1, 0.15]),
    alphaOver: pix ? undefined : fade(0.12, 0.22),
    color: ['accent', 'accent', 'primary'],
    glow: flat ? 0 : 0.9,
    close: { size: keys([0, 1], [0.38, 0]) },
  });

  // ---- 5. Leaves & small debris (`debris`, fx.sim on the floor): dragged along the floor spiral and swallowed at
  // the centre while running; on stop(), suction cuts off and real gravity drops them onto the floor!
  const debrisRate = fx.p.debris * (pix ? 0.65 : 1);
  if (debrisRate > 0) {
    const simSeed = fx.rand.int(0x7fffffff);
    const swallowR = Math.max(0.24, knotR * 0.56);
    const radialAccel = (4.8 + 7.2 * pull) * (R / 4);
    const swirlTarget = (calm ? 0.3 : 1) * (1.6 + 1.9 * swirl) * (0.7 + 0.3 * pull);
    const sizeScale = (soft ? 1.18 : 1) * (0.8 + 0.2 * (R / 4));

    fx.sim<DebrisState>({
      name: 'debris',
      space: 'ground',
      init: () => ({ rng: new Rng(simSeed), items: [], owed: 0, opened: false, t: 0 }),
      step(s, dt, t, _rng, io) {
        s.t = t + dt;
        const rng = s.rng;
        const floor = io.floor;
        const maxItems = Math.max(12, Math.round(100 * io.density * Math.max(1, io.intensity * 0.7)));

        const spawn = (fracMin: number, fracMax: number): void => {
          const ang = rng.angle();
          const rad = R * rng.range(fracMin, fracMax);
          const x = Math.cos(ang) * rad;
          let y = Math.sin(ang) * rad;
          if (floor && y < floor.y) y = floor.y + Math.abs(floor.y - y) * 0.35;
          if (floor && y < floor.y) y = floor.y;
          const d = Math.max(0.1, Math.hypot(x, y));
          const tanSpd = swirlTarget * rng.range(0.7, 1.25) * (d / Math.max(R, 1));
          const inSpd = (0.7 + 0.9 * pull) * rng.range(0.6, 1.2);
          s.items.push({
            x,
            y,
            z: rng.range(0.06, 0.32),
            vx: (-y / d) * tanSpd - (x / d) * inSpd,
            vy: (x / d) * tanSpd - (y / d) * inSpd,
            vz: rng.range(0.1, 0.45),
            rot: rng.angle(),
            spin: calm ? rng.range(-1.5, 1.5) : rng.range(-8.5, 8.5),
            size: rng.range(0.105, 0.165) * sizeScale,
            age: 0,
            life: rng.range(1.1, 2.2),
            r: rng.next(),
            leaf: rng.next() < 0.62,
            dropY: y - rng.range(0.45, 0.95),
            dropSet: false,
          });
        };

        // Initial scatter of leaves & debris already caught in the draft when the pull starts.
        if (!s.opened) {
          s.opened = true;
          const initial = Math.max(2, Math.round(debrisRate * 0.34 * io.intensity * io.density));
          for (let i = 0; i < initial && s.items.length < maxItems; i += 1) spawn(0.42, 0.94);
        }

        if (!io.stopped) {
          s.owed += debrisRate * io.intensity * io.density * dt;
          while (s.owed >= 1 && s.items.length < maxItems) {
            s.owed -= 1;
            spawn(0.66, 0.96);
          }
        }

        // After stop(): suction relaxes rapidly over 0.12 s, then gravity drops every piece cleanly onto the floor.
        const suction = io.stopped ? Math.max(0, 1 - io.sinceStop / 0.12) : 1;
        const gravY = (io.stopped ? DROP_GRAVITY : DRAFT_WEIGHT) * io.gravity;
        const leash = R * 1.04;

        for (let i = s.items.length - 1; i >= 0; i -= 1) {
          const p = s.items[i]!;
          p.age += dt;

          if (io.stopped && !p.dropSet) {
            p.dropSet = true;
            // Local resting floor plane when the game did not provide Styling.floor, kept neatly inside radius.
            p.dropY = Math.max(-R * 0.92, p.y - (0.42 + 0.58 * p.r) * (0.7 + 0.3 * (R / 4)));
          }

          const dist = Math.max(0.04, Math.hypot(p.x, p.y));
          const ux = p.x / dist;
          const uy = p.y / dist;

          if (suction > 0) {
            // Accelerates sharply as dist shrinks toward the central knot.
            const nearBoost = 1 + 1.8 * (1 - clamp01(dist / R)) ** 1.4;
            const inForce = radialAccel * nearBoost * suction;
            // Tangential swirl pulls particles into curved trajectories matching the floor wind streaks.
            const tx = -uy;
            const ty = ux;
            const vt = p.vx * tx + p.vy * ty;
            const wantVt = swirlTarget * (0.85 + 1.15 * (1 - clamp01(dist / R)));
            const tanForce = (wantVt - vt) * 3.4 * suction;
            const leashForce = !io.stopped && dist > leash ? 10 * (dist - leash) : 0;

            p.vx += (-ux * (inForce + leashForce) + tx * tanForce) * dt;
            p.vy += (-uy * (inForce + leashForce) + ty * tanForce) * dt;
            // Gentle turbulent lift off the floor in 3D hosts while caught in the draft.
            p.vz += (0.28 * (1 - clamp01(dist / R)) - p.z * 2.2) * dt;
          } else {
            p.vz -= DROP_GRAVITY * Math.abs(io.gravity) * 0.55 * dt;
          }

          // Real game gravity & wind always act on debris (strong drop on stop, subtle weight during pull).
          p.vx += io.wind * dt;
          p.vy -= gravY * dt;

          const drag = io.stopped ? 2.6 : 1.45;
          const damp = Math.max(0, 1 - drag * dt);
          p.vx *= damp;
          p.vy *= damp;
          p.vz *= damp;

          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z = Math.max(0, p.z + p.vz * dt);
          if (p.z === 0 && p.vz < 0) p.vz = -p.vz * 0.25;
          p.rot += p.spin * (io.stopped ? 0.35 : 1) * dt;

          // Bounce on Styling.floor whenever present; otherwise bounce gently on local drop plane after stop().
          if (floor && p.y < floor.y) {
            p.y = floor.y;
            if (p.vy < -0.25) p.vx *= 1 - floor.friction;
            p.vy = p.vy < 0 ? -p.vy * floor.bounce : p.vy;
            p.spin *= 0.72;
          } else if (!floor && io.stopped && gravY > 0 && p.y < p.dropY) {
            p.y = p.dropY;
            p.vx *= 0.68;
            p.vy = p.vy < 0 ? -p.vy * 0.28 : p.vy;
            p.spin *= 0.55;
          }

          const nowDist = Math.hypot(p.x, p.y);
          // Swallowed at the turbulent central knot while active, or timed out.
          if ((!io.stopped && nowDist < swallowR) || (!io.stopped && p.age > p.life)) {
            s.items.splice(i, 1);
          } else if (io.stopped && io.sinceStop >= (pix ? DROP_GONE - 0.04 : DROP_GONE)) {
            s.items.splice(i, 1);
          }
        }
      },
      draw(s, pen, lt, io) {
        const goneAt = pix ? DROP_GONE - 0.04 : DROP_GONE;
        const shrink = !io.stopped
          ? 1
          : clamp01((goneAt - io.sinceStop) / (goneAt - DROP_SHRINK_START));
        if (shrink <= 0) return;

        const since = Math.max(0, Math.min(SIM_STEP, lt - s.t));
        const floorY = io.floor ? io.floor.y : -Infinity;
        const minSz = pix ? 0.05 : 0.008;

        for (const p of s.items) {
          const x = p.x + p.vx * since;
          const y = Math.max(floorY, p.y + p.vy * since);
          const z = Math.max(0, p.z + p.vz * since);
          const dist = Math.hypot(x, y);
          // Grow smoothly in on spawn, shrink quickly as swallowed into the knot, and shrink cleanly at release end.
          const born = clamp01(p.age / 0.12);
          const swallow = io.stopped ? 1 : clamp01((dist - swallowR * 0.85) / (swallowR * 0.9));
          const sz = p.size * born * swallow * shrink;
          if (sz >= minSz) {
            // Leaves (`petal`) take accent colour; small debris (`shard`) splits between secondary and primary.
            const role: Role = p.leaf ? 'accent' : p.r < 0.55 ? 'secondary' : 'primary';
            const sprite = p.leaf ? 'petal' : 'shard';
            const aspect = p.leaf ? (pix ? 1.35 : 1.75) : (pix ? 1.2 : 1.55);
            pen.mark({
              x,
              y,
              z,
              size: sz,
              aspect,
              rot: p.rot,
              sprite,
              color: role,
              alpha: flat ? 1 : 0.98 * born,
              glow: flat ? 0 : (p.leaf ? 0.65 : 0.5),
              rand: p.r,
            });
          }
        }
      },
    });
  }

  // ---- 6. Central turbulent air light (`light`).
  const breathe = pulse(2);
  fx.light({
    name: 'light',
    color: 'primary',
    intensity: (u) => (0.55 + 0.25 * pull) * (0.85 + 0.15 * breathe(u)),
    radius: R * 1.35,
    close: { alpha: keys([0, 1], [0.58, 0]) },
  });

  // ---- Sound & camera feel.
  fx.sound('whoosh', { volume: 0.55, pitch: 0.85 + 0.15 * pull });
  fx.sound('rain', { loop: true, volume: Math.min(0.85, 0.35 + 0.2 * pull), pitch: 0.85 + 0.2 * pull });
  fx.sound('sweep', { when: 'stop', volume: 0.48, pitch: 0.75 });
  if (!calm) {
    fx.feel({ shake: Math.min(0.14, 0.05 * pull), zoom: 0.015 });
    fx.feel({ when: 'stop', shake: 0.04 });
  }
}

export default defineEffect({
  id: 'wind.vacuum-pull',
  title: 'Vacuum pull',
  category: 'wind',
  use: 'Wind rushes inward across the floor toward a point, dragging leaves, dust and small debris into a churning knot until stopped. Play at the suction centre on the floor.',
  find: {
    en: ['vacuum pull', 'wind suction', 'air pull', 'inward wind', 'vortex pull', 'cyclone suction', 'absorb wind', 'pull in', 'draft'],
    zh: ['风力吸引', '真空牵引', '吸风', '气旋吸引', '风涡', '聚拢气流', '吸收'],
  },
  events: ['absorb'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.22,
  extent: 4.5,
  // At radius 6.5 (max), the relaxing floor streak quad (6.5 / 0.92 * 1.06) reaches ~7.5 units.
  extentMax: 7.6,
  elemental: true,
  params: {
    radius: { default: 4, min: 2.2, max: 6.5, about: 'Reach of the inward wind pull across the floor, in units; 4 draws air from about four character widths around.' },
    pullStrength: { default: 1, min: 0.35, max: 2.2, about: 'How strongly the wind accelerates streaks, dust and debris inward toward the centre.' },
    swirl: { default: 1.4, min: 0.2, max: 2.8, about: 'How tightly the wind streaks and debris spiral inward: 0.2 pulls almost straight in, 2.8 coils tightly.' },
    streaks: { default: 7, min: 3, max: 12, about: 'Number of curved floor wind streak channels spiralling inward; rounded to a whole number.' },
    streakWidth: { default: 1, min: 0.5, max: 1.8, about: 'Thickness of the curved floor air streaks and sweeping wind ribbons.' },
    knotSize: { default: 0.86, min: 0.4, max: 1.35, about: 'Radius of the churning turbulent wind knot at the centre, in units.' },
    debris: { default: 22, min: 0, max: 52, about: 'Leaves and small debris dragged inward per second and dropped onto the floor on stop; 0 for none.' },
    dust: { default: 24, min: 0, max: 56, about: 'Floor dust puffs whipped inward per second; 0 for none.' },
  },
  variants: {
    gale: {
      about: 'A fierce storm suction: wide reach, thick rapid wind streaks and a dense swirl of leaves and dust.',
      colors: ['#58d8ff', '#1c66c4', '#e0f7ff'],
      params: { radius: 5.4, pullStrength: 1.9, streaks: 10, streakWidth: 1.35, debris: 40, dust: 42 },
      speed: 1.25,
    },
    dustDevil: {
      about: 'A dry desert whirlwind pulling sand, dust clouds and tumbling leaves into a tight ochre vortex.',
      colors: ['#f0b254', '#a86526', '#ffe49e'],
      params: { swirl: 2.4, dust: 50, debris: 34, knotSize: 1.15, streakWidth: 0.8 },
    },
    zephyr: {
      about: 'A gentle leaf-gathering breeze: smaller reach, slender mint air streams and a soft, quiet pull.',
      colors: ['#5ce0a0', '#1f8568', '#d4ff8a'],
      params: { radius: 2.6, pullStrength: 0.55, streaks: 5, streakWidth: 0.65, dust: 10, debris: 14 },
      speed: 0.8,
      volume: 0.5,
      shake: 0,
    },
    vortexTrap: {
      about: 'An arcane snare pulling sharply into a large, tightly coiled violet knot.',
      colors: ['#b56bff', '#5b1fb8', '#ff6ed4'],
      params: { swirl: 2.6, pullStrength: 1.65, knotSize: 1.35, streaks: 9, dust: 18 },
      glow: 1.35,
    },
    cleanAir: {
      about: 'Pure rushing wind streaks and turbulent centre knot with no floor dust or debris.',
      params: { dust: 0, debris: 0, streaks: 9, streakWidth: 1.25 },
      parts: { dust: { off: true }, debris: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
