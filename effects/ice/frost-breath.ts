import { clamp01, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role, SimIo } from '../../core/index.ts';
import { frostCone, frostRime } from '../../shapes/frost-breath.ts';

type Params = 'range' | 'coneWidth' | 'sink' | 'billow' | 'mist' | 'flakes' | 'glitter' | 'frost';

// Two seconds: a whole number of frames at both 15 fps (toon) and 12 fps (pixel), so stepped themes loop cleanly.
const PERIOD = 2;
// Seconds for the breath to unfurl out to full range on start before handing off to the standing cone.
const OPEN = 0.28;
// Release after stop(): mist rolls onward a little, sinks gently and settles while floor frost lingers then melts.
const RELEASE = 0.75;
// Nozzle sits at uv.x = -0.78 and tip at +0.58 inside frostCone's quad (-1..1), leaving generous margin on all sides.
const SPAN = 1.36;

interface Grain {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  rot: number;
  spin: number;
  phase: number;
  role: Role;
  rand: number;
}

interface StreamState {
  grains: Grain[];
  acc: number;
}

/** Live aim angle toward `fx.target` (or 0 along +x when the game has set no target). */
function aimOf(target: readonly [number, number] | null): number {
  if (!target) return 0;
  const dist = Math.hypot(target[0], target[1]);
  return dist > 0.1 ? Math.atan2(target[1], target[0]) : 0;
}

/** Shared builder for normal and reduced-motion versions; `calm` softens flutter, billow motion and shake. */
function make(fx: Fx<Params>, calm: boolean): void {
  const range = fx.p.range;
  const width = fx.p.coneWidth;
  const sink = fx.p.sink;
  const billow = calm ? fx.p.billow * 0.45 : fx.p.billow;
  const frostScale = fx.p.frost;
  const flat = fx.look.solid > 0;
  const solid = flat ? 1 : 0;
  const k = Math.sqrt(fx.intensity);

  // Quad sizing for the billowing frost cone: generous margins so widening, sinking billows never clip the border.
  const coneHalfX = range / SPAN;
  const coneHalfY = (1.1 + 0.52 * width + 0.32 * sink) * (0.68 + 0.11 * range);
  const coneSpread = clamp01(0.38 + 0.18 * width);
  const coneSink = clamp01(0.16 + 0.12 * sink);
  // Shift quad right so uv.x = -0.78 lands right at the caster's origin (0, 0).
  const coneCenterDist = 0.78 * coneHalfX;
  const conePos = (): readonly [number, number] => {
    const a = aimOf(fx.target);
    return [Math.cos(a) * coneCenterDist, Math.sin(a) * coneCenterDist];
  };
  const coneRot = (): number => aimOf(fx.target);
  const flowSpeed = calm ? 0.45 : 0.9;

  // Floor frost patches sitting clearly beneath the sinking lower belly of the breath so they show while blowing
  // and linger as crystalline ice patches after stop().
  const frostHalfX = range * 0.5 * (0.58 + 0.42 * frostScale);
  const frostHalfY = (0.58 + 0.24 * width) * (0.58 + 0.42 * frostScale);
  const frostDrop = (0.56 + 0.34 * sink) * (0.68 + 0.08 * range);
  const frostPos = (): readonly [number, number] => {
    const a = aimOf(fx.target);
    const d = range * 0.58;
    return [Math.cos(a) * d + Math.sin(a) * frostDrop, Math.sin(a) * d - Math.cos(a) * frostDrop];
  };

  // On stop(), p_open drops from 1 to 0 while spread shrinks smoothly to 0.06, so the rolling mist detaches from the
  // mouth, coasts onward and settles cleanly to nothing without any sudden pop or clipped edge.
  const closeCone = {
    size: keys([0, 1], [0.58, 1.03], [0.76, 0]),
    p: {
      open: keys([0, 1], [0.68, 0.02]),
      spread: keys([0, 1], [0.35, 0.72], [0.68, 0.06]),
    },
  };
  // Floor frost lingers clearly after the breath stops, then melts cleanly inward from the outer crystal tips.
  const closeFrost = {
    size: keys([0, 1], [0.8, 1], [0.92, 0]),
    p: { grow: keys([0, 1], [0.38, 1], [0.82, 0]) },
  };
  const spriteAlpha = flat ? 1 : fade(0.14, 0.38);
  const spriteClose = { size: keys([0, 1], [0.35, 0]) };
  const flatGlow = (g: number): number => (flat ? 0 : g);

  // ---- 1. Floor frost patches: form beneath the sinking cone as the cold mist hits the floor, linger on stop.
  if (frostScale > 0) {
    const frostOpenAt = 0.14;
    const frostOpenDur = 0.34;
    fx.shape(frostRime, {
      name: 'frost', loop: false, at: frostOpenAt, dur: frostOpenDur, pos: frostPos, rot: coneRot,
      size: [frostHalfX, frostHalfY], color: 'secondary', color2: 'accent', color3: 'core', glow: flatGlow(0.48),
      p: { grow: ramp(0.08, 1, ease.outCubic), shimmer: calm ? 0.4 : 1, solid },
      close: closeFrost,
    });
    fx.shape(frostRime, {
      name: 'frost', at: frostOpenAt + frostOpenDur, pos: frostPos, rot: coneRot,
      size: [frostHalfX, frostHalfY], color: 'secondary', color2: 'accent', color3: 'core', glow: flatGlow(0.48),
      p: { grow: 1, shimmer: calm ? 0.4 : 1, solid },
      close: closeFrost,
    });
  }

  // ---- 2. Billowing freezing vapour cone: unfurls smoothly from origin and billows forward while sinking.
  fx.shape(frostCone, {
    name: 'cone', loop: false, dur: OPEN, pos: conePos, rot: coneRot, size: [coneHalfX, coneHalfY],
    color: 'primary', color2: 'secondary', color3: 'core', glow: flatGlow(0.72),
    p: { reach: ramp(0.16, 1, ease.outCubic), open: 1, spread: coneSpread, sink: coneSink, billow, flow: flowSpeed, solid },
    close: closeCone,
  });
  fx.shape(frostCone, {
    name: 'cone', at: OPEN, pos: conePos, rot: coneRot, size: [coneHalfX, coneHalfY],
    color: 'primary', color2: 'secondary', color3: 'core', glow: flatGlow(0.72),
    p: { reach: 1, open: 1, spread: coneSpread, sink: coneSink, billow, flow: flowSpeed, solid },
    close: closeCone,
  });

  // ---- 3. Heavy sinking cold mist puffs (fx.sim): follow live aim across the FULL cone, billow and sink under
  // real gravity, slide along io.floor when present, and roll onward gently on stop.
  const mistRate = fx.p.mist;
  if (mistRate > 0) {
    fx.sim<StreamState>({
      name: 'mist',
      init: () => ({ grains: [], acc: 0 }),
      step(state, dt, _t, rng, io: SimIo) {
        const a = aimOf(io.target);
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const spreadAng = 0.28 * width;
        const speedBase = range * 1.15;
        const grav = 1.25 * sink * io.gravity;
        const drag = Math.exp(-0.78 * dt);

        if (!io.stopped) {
          state.acc += mistRate * io.intensity * io.density * dt;
          while (state.acc >= 1) {
            state.acc -= 1;
            const ang = a + (rng.next() - 0.5) * spreadAng * 2;
            const spd = speedBase * rng.range(0.72, 1.2);
            const life = rng.range(0.75, 1.15);
            const size = rng.range(0.17, 0.32) * (0.72 + 0.28 * billow) * (flat ? 0.62 : 1);
            state.grains.push({
              x: ca * rng.range(0.08, 0.35),
              y: sa * rng.range(0.08, 0.35) + rng.range(-0.08, 0.08),
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 0.1 * sink,
              age: 0,
              life,
              size,
              rot: rng.angle(),
              spin: calm ? 0 : rng.range(-1.2, 1.2),
              phase: rng.angle(),
              role: rng.next() < 0.62 ? 'secondary' : 'primary',
              rand: rng.next(),
            });
          }
        }
        let write = 0;
        for (let i = 0; i < state.grains.length; i += 1) {
          const g = state.grains[i];
          if (g) {
            g.age += dt;
            if (g.age < g.life) {
              g.vx = (g.vx + io.wind * dt) * drag;
              g.vy = (g.vy - grav * dt) * drag;
              g.x += g.vx * dt;
              g.y += g.vy * dt;
              g.rot += g.spin * dt;
              if (io.floor && g.y < io.floor.y) {
                g.y = io.floor.y;
                g.vy = Math.abs(g.vy) * io.floor.bounce * 0.25;
                g.vx *= io.floor.friction;
              }
              state.grains[write] = g;
              write += 1;
            }
          }
        }
        state.grains.length = write;
      },
      draw(state, pen, _t, io: SimIo) {
        // On flat themes, simLayer fades alpha over release: shrink sim marks cleanly out before env drops below 0.85
        // while the when:'stop' settling mist sprites roll onward solidly with zero ghost or checker.
        const stopScale = !io.stopped ? 1 : flat ? clamp01(1 - io.sinceStop / 0.085) : clamp01(1 - io.sinceStop / (RELEASE * 0.85));
        if (stopScale <= 0.01) return;
        for (let i = 0; i < state.grains.length; i += 1) {
          const g = state.grains[i];
          if (g) {
            const u = g.age / g.life;
            const growCurve = flat
              ? (u < 0.16 ? 0.35 + 0.65 * (u / 0.16) : u < 0.72 ? 1 + 0.35 * ((u - 0.16) / 0.56) : 1.35 * (1 - (u - 0.72) / 0.28))
              : (0.45 + 0.95 * ease.out(u));
            const sz = g.size * growCurve * stopScale;
            if (sz > 0.004) {
              const alpha = flat ? 1 : 0.72 * fade(0.14, 0.45)(u);
              pen.mark({
                x: g.x, y: g.y, size: sz, sprite: 'puff', color: g.role,
                alpha, rot: g.rot, glow: flatGlow(0.35), rand: g.rand,
              });
            }
          }
        }
      },
    });
    // Settling roll-on mist on stop(): glides forward and sinks softly, shrinking cleanly to 0 in all themes.
    fx.sprites({
      name: 'mist', when: 'stop', sprite: 'puff', count: Math.max(5, mistRate * 0.5) * k, emit: 0.08,
      life: [0.36, 0.58], from: { shape: 'line', from: [range * 0.25, -0.06 * sink], to: [range * 0.88, -0.34 * sink] },
      dir: -0.18, spread: 0.42, speed: [range * 0.24, range * 0.5], drag: 2.2, gravity: 0.95 * sink,
      size: [0.16 * (flat ? 0.62 : 1), 0.29 * (flat ? 0.62 : 1)],
      sizeOver: flat ? keys([0, 0.75], [0.25, 1.05], [0.72, 0.85], [1, 0]) : keys([0, 0.65], [0.3, 1.1], [1, 0.4]),
      alphaOver: flat ? 1 : fade(0.08, 0.5), color: ['primary', 'secondary'], glow: flatGlow(0.35),
    });
  }

  // ---- 4. Swirling snowflakes (fx.sim): follow live aim across the whole cone, flutter, sink under gravity and settle.
  const flakeRate = fx.p.flakes;
  if (flakeRate > 0) {
    fx.sim<StreamState>({
      name: 'flakes',
      init: () => ({ grains: [], acc: 0 }),
      step(state, dt, t, rng, io: SimIo) {
        const a = aimOf(io.target);
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const spreadAng = 0.34 * width;
        const speedBase = range * 1.25;
        const grav = 1.05 * sink * io.gravity;
        const drag = Math.exp(-0.7 * dt);
        const swirl = calm ? 0.3 : 1.7;

        if (!io.stopped) {
          state.acc += flakeRate * io.intensity * io.density * dt;
          while (state.acc >= 1) {
            state.acc -= 1;
            const ang = a + (rng.next() - 0.5) * spreadAng * 2;
            const spd = speedBase * rng.range(0.7, 1.22);
            const life = rng.range(0.75, 1.18);
            const size = rng.range(0.145, 0.235) * (flat ? 0.68 : 1);
            state.grains.push({
              x: ca * rng.range(0.08, 0.35),
              y: sa * rng.range(0.08, 0.35) + rng.range(-0.08, 0.08),
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              age: 0,
              life,
              size,
              rot: rng.angle(),
              spin: calm ? rng.range(-1, 1) : rng.range(-4.5, 4.5),
              phase: rng.angle(),
              role: 'accent',
              rand: rng.next(),
            });
          }
        }
        let write = 0;
        for (let i = 0; i < state.grains.length; i += 1) {
          const g = state.grains[i];
          if (g) {
            g.age += dt;
            if (g.age < g.life) {
              const flutter = Math.sin(t * 6.5 + g.phase) * swirl;
              g.vx = (g.vx + io.wind * dt) * drag;
              g.vy = (g.vy + (flutter - grav) * dt) * drag;
              g.x += g.vx * dt;
              g.y += g.vy * dt;
              g.rot += g.spin * dt;
              if (io.floor && g.y < io.floor.y) {
                g.y = io.floor.y;
                g.vy = Math.abs(g.vy) * io.floor.bounce * 0.2;
                g.vx *= io.floor.friction;
              }
              state.grains[write] = g;
              write += 1;
            }
          }
        }
        state.grains.length = write;
      },
      draw(state, pen, _t, io: SimIo) {
        const stopScale = !io.stopped ? 1 : flat ? clamp01(1 - io.sinceStop / 0.085) : clamp01(1 - io.sinceStop / (RELEASE * 0.82));
        if (stopScale <= 0.01) return;
        for (let i = 0; i < state.grains.length; i += 1) {
          const g = state.grains[i];
          if (g) {
            const u = g.age / g.life;
            const curve = u < 0.14 ? 0.3 + 0.7 * (u / 0.14) : u < 0.76 ? 1 : 1 - (u - 0.76) / 0.24;
            const sz = g.size * curve * stopScale;
            if (sz > 0.004) {
              const alpha = flat ? 1 : fade(0.12, 0.35)(u);
              pen.mark({
                x: g.x, y: g.y, size: sz, sprite: 'flare', color: g.role,
                alpha, rot: g.rot, glow: flatGlow(0.95), rand: g.rand,
              });
            }
          }
        }
      },
    });
    // Settling snowflakes on stop(): drift gently downward and shrink away cleanly in all themes.
    fx.sprites({
      name: 'flakes', when: 'stop', sprite: 'flare', count: Math.max(5, flakeRate * 0.45) * k, emit: 0.08,
      life: [0.34, 0.56], from: { shape: 'line', from: [range * 0.22, 0.05], to: [range * 0.9, -0.3 * sink] },
      dir: -0.18, spread: 0.52, speed: [range * 0.2, range * 0.44], drag: 2.2, gravity: 1.05 * sink,
      size: [0.09 * (flat ? 0.66 : 1), 0.15 * (flat ? 0.66 : 1)], spin: calm ? [-1, 1] : [-4, 4],
      sizeOver: keys([0, 0.85], [0.2, 1], [0.74, 0.8], [1, 0]), alphaOver: spriteAlpha,
      color: 'accent', glow: flatGlow(0.95),
    });
  }

  // ---- 5. Glittering frost motes (fx.sprites): sparkling ice dust dancing all along the widening cone.
  // Longest life 1 s divides PERIOD (2 s) cleanly so the stream repeats with zero seam.
  const glitterRate = fx.p.glitter;
  if (glitterRate > 0) {
    fx.sprites({
      name: 'glitter', sprite: 'mote', rate: glitterRate * fx.intensity, life: [0.6, 1],
      from: { shape: 'box', w: 0.32, h: 0.24, at: [0.25, 0] }, dir: -0.05 * sink, spread: 0.5 * width,
      speed: [range * 0.95, range * 1.55], drag: 0.85, gravity: 1.05 * sink,
      wobble: calm ? undefined : { amp: 0.15, freq: 2.4 },
      size: [0.078 * (flat ? 0.72 : 1), 0.13 * (flat ? 0.72 : 1)],
      sizeOver: keys([0, 0.4], [0.16, 1], [0.74, 0.8], [1, 0]), alphaOver: spriteAlpha,
      color: 'accent', glow: flatGlow(1), close: spriteClose,
    });
    fx.sprites({
      name: 'glitter', when: 'stop', sprite: 'mote', count: Math.max(4, glitterRate * 0.45) * k, emit: 0.08,
      life: [0.3, 0.52], from: { shape: 'line', from: [range * 0.25, 0], to: [range * 0.9, -0.3 * sink] },
      dir: -0.2, spread: 0.6, speed: [range * 0.18, range * 0.42], drag: 2.4, gravity: 1.05 * sink,
      size: [0.075 * (flat ? 0.72 : 1), 0.12 * (flat ? 0.72 : 1)],
      sizeOver: keys([0, 0.8], [0.2, 1], [0.7, 0.75], [1, 0]), alphaOver: spriteAlpha,
      color: 'accent', glow: flatGlow(1),
    });
  }

  // ---- 6. Ambient icy light following the breath cone.
  fx.light({
    name: 'light', color: 'primary', pos: [range * 0.48, -0.15 * sink], radius: range * 1.35,
    intensity: (u) => 0.8 + 0.15 * Math.cos(u * TAU),
    close: { alpha: keys([0, 1], [0.65, 0]) },
  });

  // ---- Audio & feel
  fx.sound('whoosh', { volume: 0.58, pitch: 0.82 });
  fx.sound('rain', { loop: true, volume: 0.34, pitch: 1.45 });
  fx.sound('sparkle', { when: 'stop', volume: 0.48, pitch: 1.25 });
  if (!calm) {
    fx.feel({ shake: 0.04 });
  }
}

export default defineEffect({
  id: 'ice.frost-breath',
  title: 'Frost breath',
  category: 'ice',
  use: 'A cone of freezing breath or cold spray: slow, heavy mist billows out along +x or toward the aim with swirling snowflakes and floor frost patches, then rolls on and settles when stopped.',
  find: {
    en: ['frost breath', 'ice breath', 'cold spray', 'freezing cone', 'chill mist', 'dragon ice', 'frost cone', 'cryo spray'],
    zh: ['冰霜吐息', '寒冰喷吐', '霜冻锥', '冷气喷雾', '冰雾', '冻结气息'],
  },
  events: ['debuff.freeze', 'debuff.slow'],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  extent: 3,
  center: [2.1, -0.25],
  extentMax: 5.5,
  elemental: true,
  params: {
    range: { default: 3.8, min: 2.2, max: 5.6, about: 'How far the freezing breath cone reaches along the aim, in units.' },
    coneWidth: { default: 1, min: 0.55, max: 1.65, about: 'Width of the widening frost cone, as a share of the usual spread.' },
    sink: { default: 1, min: 0.2, max: 1.8, about: 'How heavily the cold mist and snowflakes sink downward toward the floor.' },
    billow: { default: 1, min: 0.3, max: 1.8, about: 'Liveliness and puffiness of the rolling frost billows and mist clouds.' },
    mist: { default: 16, min: 0, max: 36, about: 'Heavy cold mist puffs billowing and settling along the breath per second; 0 for none.' },
    flakes: { default: 22, min: 0, max: 40, about: 'Swirling snowflakes drifting through the cone per second; 0 for none.' },
    glitter: { default: 18, min: 0, max: 32, about: 'Glittering frost motes sparkling in the cold air per second; 0 for none.' },
    frost: { default: 1, min: 0, max: 1.8, about: 'Size of the crystalline rime frost patches forming along the floor; 0 for none.' },
  },
  variants: {
    blizzard: {
      about: 'A fierce arctic gale: long, wide frost cone packed with heavy swirling snowflakes and dense glitter.',
      colors: ['#8ceeff', '#2b5ea8', '#e8fbff'],
      params: { range: 5.2, coneWidth: 1.5, flakes: 36, glitter: 28, mist: 28 },
      shake: 1.5,
    },
    glacial: {
      about: 'Slow, heavy sub-zero fog that sinks low and coats the floor in thick crystalline frost patches.',
      colors: ['#4fd2ff', '#163c7a', '#a8f0ff'],
      speed: 0.7,
      params: { sink: 1.7, frost: 1.7, billow: 1.5, mist: 30, flakes: 10 },
    },
    venomFrost: {
      about: 'A toxic chilling vapour: sickly mint-green mist with creeping emerald frost and falling acid motes.',
      colors: ['#5cff9d', '#165c42', '#d8ff66'],
      params: { coneWidth: 1.25, sink: 1.4, frost: 1.4, glitter: 22 },
    },
    puff: {
      about: 'A short, chilly cold breath puff for a small creature or quick freeze jab, with no floor frost.',
      params: { range: 2.3, coneWidth: 0.75, mist: 10, flakes: 8, glitter: 6, frost: 0 },
      parts: { frost: { off: true } },
      volume: 0.6,
    },
    rime: {
      about: 'A crisp dry-ice crystal spray of violet-blue snowflakes and sharp diamond glitter with light mist.',
      colors: ['#9b8cff', '#2d246e', '#7cf3ff'],
      shapes: { flare: 'star', mote: 'diamond' },
      params: { billow: 0.5, mist: 4, flakes: 34, glitter: 30, frost: 1.3 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
