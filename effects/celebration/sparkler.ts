import { defineEffect, ease, fade, keys, ramp, Rng, TAU } from '../../core/index.ts';
import type { Fx, Pen, Role, SimIo } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { sparklerCore } from '../../shapes/sparkler.ts';

type Params = 'spraySize' | 'density' | 'branches' | 'branchAngle' | 'sparkSize' | 'coreSize' | 'glow' | 'embers';

/** One second loop: exact integer drawings in both toon (15 fps) and pixel (12 fps). */
const PERIOD = 1;
/** Seconds after stop() for the hot point to dim out and the last ember to drop cleanly. */
const RELEASE = 0.6;
/** Seconds after stop() for flat-theme sim sparks to shrink away cleanly before release alpha fades them. */
const SHRINK = 0.22;
const DOWN = -Math.PI / 2;
const GOLDEN_ANGLE = 2.399963229728653;

interface Spark {
  gen: number;
  x: number;
  y: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  splitAt: number;
  didSplit: boolean;
  r: number;
}

interface State {
  rng: Rng;
  sparks: Spark[];
  owed: number;
  started: boolean;
  simTime: number;
  angleAcc: number;
}

/** Shared builder for normal and reduced-motion sparklers. */
function make(fx: Fx<Params>, calm: boolean): void {
  const spray = fx.p.spraySize;
  const density = fx.p.density;
  const branches = fx.p.branches;
  const branchAngle = fx.p.branchAngle;
  const sparkScale = fx.p.sparkSize;
  const coreRadius = fx.p.coreSize;
  const glowGain = fx.p.glow;
  const emberRate = fx.p.embers;

  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const solidTheme = fx.look.solid > 0;

  // ---- Faint surrounding glow (soft themes only: flat themes cannot draw soft translucent halos cleanly).
  if (soft) {
    fx.shape(glow, {
      name: 'glow',
      size: spray * (0.94 + 0.22 * glowGain),
      color: 'primary',
      color2: 'core',
      glow: 0.85,
      alpha: (u) => Math.min(0.46, (0.16 + 0.03 * Math.sin(u * TAU * 2)) * glowGain),
      p: { radius: 0.9, power: 2.35 },
      close: { size: ramp(1, 0.2, ease.out), alpha: keys([0, 1], [0.55, 0]) },
    });
  }

  // ---- Branching spark simulation: primary stems (gen 0) split into daughter forks (gen 1) and fine twigs (gen 2).
  // Stems launch on a jittered golden-angle sequence so every direction stays evenly alive with no empty gaps,
  // split around halfway through their life, and linger briefly as afterglow so the Y-fork / crow's-foot junctions
  // read clearly in every frame. Two synced sims draw `sparks` and `branches` as separate named parts.
  const seed = fx.rand.int(0x7fffffff);
  const pace = calm ? 0.72 : 1;
  const init = (): State => {
    const rng = new Rng(seed);
    return { rng, sparks: [], owed: 0, started: false, simTime: 0, angleAcc: rng.angle() };
  };

  const spawnChildren = (s: State, parent: Spark, io: SimIo): void => {
    const rng = s.rng;
    const nextGen = parent.gen + 1;
    const heading = Math.atan2(parent.vy, parent.vx);
    const rawCount = nextGen === 1 ? branches : Math.min(2.4, Math.max(1, branches * 0.72));
    const whole = Math.floor(rawCount);
    const count = whole + (rng.next() < rawCount - whole ? 1 : 0);
    const drag = nextGen === 1 ? 8.5 : 10;
    for (let k = 0; k < count; k += 1) {
      const life = (nextGen === 1 ? rng.range(0.11, 0.16) : rng.range(0.075, 0.115)) / pace;
      const travelFactor = (1 - Math.exp(-drag * life)) / drag;
      const distShare = nextGen === 1 ? rng.range(0.28, 0.38) : rng.range(0.16, 0.24);
      const speed = (spray * distShare) / Math.max(0.025, travelFactor);
      let fan = 0;
      if (count === 1) {
        fan = rng.sign() * branchAngle * rng.range(0.55, 1.0);
      } else {
        const slot = (k / (count - 1)) * 2 - 1;
        fan = slot * branchAngle * (nextGen === 1 ? 1 : 0.88) + rng.range(-0.16, 0.16);
      }
      const a = heading + fan;
      const py = io.floor && parent.y < io.floor.y ? io.floor.y : parent.y;
      s.sparks.push({
        gen: nextGen,
        x: parent.x,
        y: py,
        ox: parent.x,
        oy: py,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        age: 0,
        life,
        splitAt: nextGen === 1 ? rng.range(0.38, 0.56) : 2,
        didSplit: nextGen >= 2,
        r: rng.next(),
      });
    }
  };

  const spawnStem = (s: State, io: SimIo, ageOffset: number): void => {
    const rng = s.rng;
    s.angleAcc = (s.angleAcc + GOLDEN_ANGLE + rng.range(-0.32, 0.32)) % TAU;
    const angle = s.angleAcc;
    const life = rng.range(0.17, 0.24) / pace;
    const drag = 9.2;
    const travelFactor = (1 - Math.exp(-drag * life)) / drag;
    const targetDist = spray * rng.range(0.5, 0.66);
    const speed = targetDist / Math.max(0.025, travelFactor);
    const jitter = coreRadius * 0.14 * rng.next();
    const ox = Math.cos(angle) * jitter;
    let oy = Math.sin(angle) * jitter;
    if (io.floor && oy < io.floor.y) oy = io.floor.y;
    const spark: Spark = {
      gen: 0,
      x: ox,
      y: oy,
      ox,
      oy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      age: 0,
      life,
      splitAt: rng.range(0.36, 0.5),
      didSplit: false,
      r: rng.next(),
    };
    if (ageOffset > 0) {
      const dt = Math.min(ageOffset, life * 0.62);
      const decay = Math.exp(-drag * dt);
      spark.x += (spark.vx * (1 - decay)) / drag;
      spark.y += (spark.vy * (1 - decay)) / drag;
      if (io.floor && spark.y < io.floor.y) spark.y = io.floor.y;
      spark.vx *= decay;
      spark.vy *= decay;
      spark.age = dt;
    }
    s.sparks.push(spark);
  };

  const step = (s: State, dt: number, io: SimIo): void => {
    s.simTime += dt;
    const cap = Math.max(32, Math.round(320 * io.density * Math.min(2, io.intensity)));
    if (!s.started) {
      s.started = true;
      const seedCount = Math.max(5, Math.round(density * 0.16 * io.intensity * io.density * (calm ? 0.72 : 1)));
      for (let i = 0; i < seedCount; i += 1) {
        spawnStem(s, io, s.rng.range(0.01, 0.085));
      }
    }
    if (!io.stopped) {
      s.owed += density * io.intensity * io.density * (calm ? 0.72 : 1) * dt;
    }
    while (s.owed >= 1 && s.sparks.length < cap) {
      s.owed -= 1;
      spawnStem(s, io, 0);
    }
    if (s.owed > 4) s.owed = 4;

    const fall = 1.45 * io.gravity;
    const floor = io.floor;
    for (let i = s.sparks.length - 1; i >= 0; i -= 1) {
      const p = s.sparks[i]!;
      p.age += dt;
      const drag = p.gen === 0 ? 9.2 : p.gen === 1 ? 8.5 : 10;
      p.vx += io.wind * dt;
      p.vy -= fall * dt;
      const damp = Math.max(0, 1 - drag * dt);
      p.vx *= damp;
      p.vy *= damp;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (floor && p.y < floor.y) {
        p.y = floor.y;
        if (p.vy < -0.1) p.vx *= 1 - floor.friction;
        p.vy = p.vy < 0 ? -p.vy * floor.bounce : p.vy;
      }

      const u = p.age / p.life;
      if (!p.didSplit && u >= p.splitAt && s.sparks.length < cap) {
        p.didSplit = true;
        spawnChildren(s, p, io);
      }
      if (p.age >= p.life) {
        s.sparks.splice(i, 1);
      }
    }
  };

  /** Shrink factor after stop() in flat themes so sparks leave cleanly by size with zero ghosting or dither. */
  const stopShrink = (io: SimIo): number => (soft || !io.stopped ? 1 : Math.max(0, 1 - io.sinceStop / SHRINK));

  const drawSparkList = (s: State, pen: Pen, t: number, io: SimIo, drawGen0: boolean): void => {
    const gone = stopShrink(io);
    if (gone <= 0) return;
    // Sub-step interpolation keeps positions and fades continuous across exact integer period boundaries.
    const frac = Math.max(0, Math.min(1 / 60, t - s.simTime));
    const floorY = io.floor ? io.floor.y : -Infinity;
    for (const p of s.sparks) {
      const want = drawGen0 ? p.gen === 0 : p.gen > 0;
      if (want) {
        const age = Math.min(p.life, p.age + frac);
        const u = age / p.life;
        if (u < 0.995) {
          const lifeCurve = u < 0.12 ? 0.45 + 0.55 * (u / 0.12) : 1 - ease.in((u - 0.12) / 0.88);
          const px = p.x + p.vx * frac;
          const py = Math.max(floorY, p.y + p.vy * frac);
          const yOrig = Math.max(floorY, p.oy);
          const dx = px - p.ox;
          const dy = py - yOrig;
          const dist = Math.hypot(dx, dy);
          // Keep streaks visibly connected from their birth/split junction to their growing tip.
          const maxTrail = spray * (p.gen === 0 ? 0.62 : p.gen === 1 ? 0.42 : 0.26) * (0.8 + 0.2 * sparkScale);
          const segLen = Math.min(dist, maxTrail);
          const rot = dist > 1e-4 ? Math.atan2(dy, dx) : Math.atan2(p.vy, p.vx);
          const ux = dist > 1e-4 ? dx / dist : Math.cos(rot);
          const uy = dist > 1e-4 ? dy / dist : Math.sin(rot);
          const mx = px - ux * (segLen * 0.5);
          const my = Math.max(floorY, py - uy * (segLen * 0.5));

          const baseW = (p.gen === 0 ? 0.014 : p.gen === 1 ? 0.015 : 0.013) * sparkScale;
          const role: Role = p.gen === 0 ? 'primary' : p.gen === 1 ? 'secondary' : 'accent';

          if (soft) {
            const w = baseW * (0.58 + 0.42 * lifeCurve);
            const asp = Math.max(1.5, segLen / Math.max(0.006, w * 2) + 0.45);
            pen.mark({
              x: mx, y: my, size: w, aspect: asp, rot, sprite: 'spark', color: role,
              alpha: Math.max(0.02, lifeCurve), glow: 1, rand: p.r,
            });
            const tipRole: Role = p.gen === 0 ? 'core' : p.gen === 1 ? 'secondary' : 'accent';
            const tipSize = (p.gen === 2 ? 0.029 : p.gen === 1 ? 0.023 : 0.016) * sparkScale * lifeCurve;
            pen.mark({
              x: px, y: py, size: tipSize, sprite: p.gen === 2 ? 'flare' : 'mote', color: tipRole,
              alpha: Math.max(0.02, lifeCurve), glow: 1, rand: p.r,
            });
          } else if (pix) {
            const sSize = baseW * 1.12 * lifeCurve * gone;
            if (sSize > 0.002) {
              const asp = segLen > 0.022 ? Math.max(1.35, segLen / Math.max(0.011, sSize * 2)) : 1;
              pen.mark({
                x: mx, y: my, size: sSize, aspect: asp, rot, sprite: 'spark', color: role,
                alpha: 1, glow: 0, rand: p.r,
              });
              if (p.gen === 2 && u < 0.72) {
                pen.mark({
                  x: px, y: py, size: sSize * 1.32, sprite: 'flare', color: 'accent',
                  alpha: 1, glow: 0, rand: p.r,
                });
              }
            }
          } else {
            // Toon / flat themes: bold crisp inked darts & branching forks that shrink cleanly to zero.
            const sSize = baseW * 1.48 * lifeCurve * gone;
            if (sSize > 0.002) {
              const asp = Math.max(1.7, segLen / Math.max(0.012, sSize * 2) + 0.35);
              pen.mark({
                x: mx, y: my, size: sSize, aspect: asp, rot, sprite: 'spark', color: role,
                alpha: 1, glow: 0, rand: p.r,
              });
              if (p.gen === 2 && u < 0.78) {
                pen.mark({
                  x: px, y: py, size: sSize * 1.55, sprite: 'flare', color: 'accent',
                  alpha: 1, glow: 0, rand: p.r,
                });
              }
            }
          }
        }
      }
    }
  };

  fx.sim<State>({
    name: 'sparks',
    init,
    step: (s, dt, _t, _rng, io) => step(s, dt, io),
    draw: (s, pen, t, io) => drawSparkList(s, pen, t, io, true),
  });
  fx.sim<State>({
    name: 'branches',
    init,
    step: (s, dt, _t, _rng, io) => step(s, dt, io),
    draw: (s, pen, t, io) => drawSparkList(s, pen, t, io, false),
  });

  // ---- Hot incandescent burning point drawn on top of the spark origins so the blazing tip cleanly caps where
  // stems emerge (eliminating overlapping ink seams in flat themes). On stop it dims/shrinks down cleanly.
  fx.shape(sparklerCore, {
    name: 'core',
    size: coreRadius * (soft ? 1.36 : pix ? 1.3 : 1.52),
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 0.95 : 0,
    p: {
      core: soft ? 0.28 : 0.4,
      rays: soft ? 10 : 6,
      reach: 0.82,
      crackle: calm ? 0.2 : 1,
      bloom: soft ? Math.min(1.1, 0.72 * glowGain) : 0,
    },
    close: { size: keys([0, 1], [0.42, 0.26], [0.76, 0]) },
  });

  // ---- Slow dropping embers under real gravity, plus a last ember falling on stop().
  // Longest life (0.5 s) divides the 1 s loop cleanly. Colour runs core -> primary -> secondary so it stays warm
  // and vivid without passing through grey between complementary colours.
  const emberSize: readonly [number, number] = [0.013 * sparkScale, 0.02 * sparkScale];
  const emberShrink = keys([0, 0.45], [0.14, 1], [0.76, 0.72], [1, 0]);
  const emberClose = { size: keys([0, 1], [0.35, 0]) };

  if (emberRate > 0) {
    fx.sprites({
      name: 'embers',
      sprite: 'mote',
      rate: emberRate * fx.intensity * (calm ? 0.7 : 1),
      life: [0.36, 0.5],
      from: { shape: 'disc', r: coreRadius * 0.28 },
      dir: DOWN,
      spread: 0.95,
      speed: [0.08, 0.2],
      gravity: 2.6,
      drag: 1.15,
      size: emberSize,
      sizeOver: emberShrink,
      alphaOver: solidTheme ? undefined : fade(0.08, 0.28),
      color: ['core', 'primary', 'secondary'],
      glow: soft ? 0.95 : 0,
      close: emberClose,
    });

    // On stop(), a last ember drops from the dimming tip and finishes cleanly before release ends.
    fx.sprites({
      name: 'embers',
      when: 'stop',
      at: 0.05,
      sprite: 'mote',
      count: Math.max(1, Math.round(emberRate * 0.32 * fx.intensity)),
      emit: 0.05,
      life: [0.32, 0.42],
      from: { shape: 'disc', r: coreRadius * 0.16 },
      dir: DOWN,
      spread: 0.6,
      speed: [0.06, 0.16],
      gravity: 2.7,
      drag: 1.1,
      size: [0.015 * sparkScale, 0.022 * sparkScale],
      sizeOver: keys([0, 0.5], [0.15, 1], [0.72, 0.7], [1, 0]),
      alphaOver: solidTheme ? undefined : fade(0.05, 0.3),
      color: ['core', 'primary', 'secondary'],
      glow: soft ? 0.95 : 0,
    });
  }

  // ---- Dynamic point light at the burning tip.
  fx.light({
    name: 'light',
    color: 'primary',
    intensity: (u) => (0.85 + 0.1 * Math.sin(u * TAU * 2) + 0.05 * Math.cos(u * TAU * 3)) * glowGain,
    radius: spray * 4.5 + 0.7,
    close: { alpha: keys([0, 1], [0.45, 0.25], [0.76, 0]) },
  });

  // ---- Sound & subtle ignition feel.
  fx.feel({ shake: 0.02 });
  fx.sound('sparkle', { loop: true, volume: 0.55, pitch: 1.2 });
  fx.sound('pop', { when: 'stop', at: 0.04, volume: 0.32, pitch: 1.45 });
}

export default defineEffect({
  id: 'celebration.sparkler',
  title: 'Sparkler',
  category: 'celebration',
  use: 'A handheld sparkler fizzes at a point held still: place it at the tip of a wand, torch or party stick and stop it when the celebration ends.',
  find: {
    en: ['sparkler', 'handheld sparkler', 'branching sparks', 'fizzing sparks', 'party sparkler', 'birthday sparkler', 'celebration', 'spark wand'],
    zh: ['仙女棒', '手持烟花', '烟花棒', '分叉火花', '庆祝火花', '滋滋火花'],
  },
  events: [],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.01,
  extent: 0.5,
  center: [0, -0.05],
  // At spraySize 0.72 and glow 2, the soft halo quad reaches ~1.05 units from center.
  extentMax: 1.15,
  elemental: true,
  params: {
    spraySize: { default: 0.3, min: 0.2, max: 0.72, about: 'Reach of the branching spark spray from the hot point, in units.' },
    density: { default: 62, min: 20, max: 120, about: 'Primary sparks thrown per second before branching.' },
    branches: { default: 2.6, min: 1, max: 4, about: 'Average number of daughter sparks each spark splits into.' },
    branchAngle: { default: 0.68, min: 0.25, max: 1.25, about: 'Fork angle of branching sparks in radians: 0.25 tight tufts, 1.25 wide starbursts.' },
    sparkSize: { default: 1, min: 0.55, max: 1.8, about: 'Scale of individual spark streaks, tips and embers.' },
    coreSize: { default: 0.095, min: 0.05, max: 0.145, about: 'Radius of the hot burning point and its crackle corona, in units.' },
    glow: { default: 1, min: 0.25, max: 2, about: 'Strength and reach of the warm halo and light around the burning point.' },
    embers: { default: 5, min: 0, max: 18, about: 'Slow glowing embers dropping from the burning point per second; 0 for none.' },
  },
  variants: {
    birthday: {
      about: 'A warm golden birthday sparkler with dense, delicate branching tufts and gently falling embers.',
      colors: ['#ffe066', '#ff8c2b', '#fff4b8'],
      params: { spraySize: 0.28, density: 76, branches: 3, branchAngle: 0.55, sparkSize: 0.85, embers: 6 },
    },
    festival: {
      about: 'A wide, exuberant festival sparkler throwing long starburst forks in magenta, violet and gold.',
      colors: ['#ff3b9a', '#8c3dff', '#ffe64d'],
      params: { spraySize: 0.54, density: 88, branches: 3.8, branchAngle: 0.95, coreSize: 0.135, glow: 1.45, embers: 10 },
    },
    crackler: {
      about: 'An electric cyan-and-blue crackling sparkler with wide jagged forks and no falling embers.',
      colors: ['#5cf2ff', '#3b7bff', '#e8ffff'],
      params: { spraySize: 0.38, density: 82, branches: 3.5, branchAngle: 1.15, sparkSize: 1.25, embers: 0 },
      parts: { embers: { off: true } },
    },
    mini: {
      about: 'A small, delicate handheld wand tip with a tight spray, fine sparks and a quiet fizz.',
      scale: 0.91,
      params: { spraySize: 0.235, density: 52, branches: 2.15, sparkSize: 1.06, coreSize: 0.093, embers: 3 },
      volume: 0.6,
    },
    emerald: {
      about: 'A slow-burning green-and-lime novelty sparkler dripping heavy glowing embers.',
      colors: ['#5cff6e', '#1fa855', '#e4ff5c'],
      speed: 0.75,
      params: { spraySize: 0.34, density: 48, branches: 2.2, sparkSize: 1.2, embers: 15, glow: 1.3 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
