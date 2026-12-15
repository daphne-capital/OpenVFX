import { defineEffect, ease, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { spinSmear, thrownBlade } from '../../shapes/thrown-blade.ts';

type Param = 'spin' | 'flight' | 'size' | 'reach' | 'profile' | 'smear' | 'trail' | 'sparks';

const DURATION = 0.85;

/** Shared builder for normal and reduced-motion plays. `calm` slows the spin, drops camera shake and tones down flashes. */
function buildBlade(fx: Fx<Param>, calm: boolean): void {
  const flight = fx.p.flight;
  const size = fx.p.size;
  const reach = fx.p.reach;
  const spinRate = calm ? fx.p.spin * 0.35 : fx.p.spin;
  const profile = Math.round(fx.p.profile);
  const smearAmt = fx.p.smear;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const crisp = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const glowAmt = crisp ? 0 : 1;

  // Straight flight from origin to target (or across [-reach/2, +reach/2] at y = 0 in previews, keeping y >= 0 for floor-kept).
  const startX = -reach * 0.5;
  const goal = (): readonly [number, number] => fx.target ?? [reach * 0.5, 0];
  const originX = (): number => (fx.target ? 0 : startX);
  fx.motion((age) => {
    const t = Math.min(1, age / flight);
    const g = goal();
    return [lerp(originX(), g[0], t), lerp(0, g[1], t)];
  });

  // Rotation: spins clockwise at the exact `spinRate` turns/s during flight, solved backward from `stickAngle` so
  // the blade always buries nose-first along +x (with slight natural tilt) and quivers sharply on arrival.
  const stickAngle = (fx.rand.next() - 0.5) * 0.28;
  const startAngle = stickAngle + spinRate * flight * TAU;
  // Quiver window after impact: blade trembles in place, then shrinks cleanly away before DURATION (no stray pixel dot).
  const stickDur = Math.max(0.18, Math.min(0.29, DURATION - 0.08 - flight));
  const bladeDur = flight + stickDur;
  const flightShare = flight / bladeDur;

  const bladeRot = (u: number): number => {
    const age = u * bladeDur;
    if (age <= flight) {
      return startAngle - spinRate * age * TAU;
    }
    const post = age - flight;
    const damp = Math.exp(-11 * post);
    const amp = calm ? 0.06 : 0.24;
    return stickAngle + amp * damp * Math.sin(post * 68);
  };

  // Sharp metallic glint pulse once per full turn during flight (0..1).
  const glintPulse = (u: number): number => {
    const age = u * flight;
    const phase = (age * spinRate) % 1;
    const dist = Math.abs(phase - 0.35);
    const tri = Math.max(0, 1 - dist * 4.8);
    const endFade = u > 0.9 ? (1 - u) / 0.1 : 1;
    return tri * tri * endFade;
  };

  // ---- 1. Thin line trail behind the spinning blade.
  const trailDur = Math.min(DURATION - 0.06, flight + Math.min(0.14, fx.p.trail * 0.75));
  const trailPeakW = size * (crisp ? 0.3 : 0.24);
  const trailCut = flight / trailDur;
  fx.trail({
    name: 'trail',
    dur: trailDur,
    length: fx.p.trail,
    width: keys([0, trailPeakW], [trailCut, trailPeakW * 0.92], [Math.min(0.95, trailCut + 0.14), 0], [1, 0]),
    color: ['secondary', 'primary', 'accent'],
    alpha: crisp ? 1 : keys([0, 0.88], [trailCut, 0.8], [1, 0]),
    glow: crisp ? 0 : 0.85,
    segments: 18,
  });

  // ---- 2. Round rotational motion-blur smear around the spinning blade during flight.
  if (smearAmt > 0.01) {
    const smearQuad = size * (1.28 + 0.16 * smearAmt);
    const smearArc = Math.min(5.6, 2.3 + 2.0 * smearAmt);
    fx.shape(spinSmear, {
      name: 'smear',
      dur: flight,
      size: (u) => smearQuad * (u < 0.08 ? lerp(0.55, 1, u / 0.08) : 1),
      rot: (u) => startAngle - spinRate * (u * flight) * TAU,
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: crisp ? 0 : 0.8,
      alpha: 1,
      p: {
        inner: Math.max(0.22, 0.42 - 0.08 * smearAmt),
        outer: 0.83,
        arc: smearArc,
        crisp: crisp ? 1 : 0,
        vis: crisp
          ? keys([0, 0.65], [0.08, 1], [0.88, 1], [1, 0])
          : keys([0, 0], [0.08, Math.min(1, 0.58 + 0.3 * smearAmt)], [0.88, Math.min(1, 0.52 + 0.28 * smearAmt)], [1, 0]),
      },
    });
  }

  // ---- 3. The spinning blade itself: flies straight turning fast, then sticks and quivers before shrinking out cleanly.
  const bladeQuad = size * 1.18;
  fx.shape(thrownBlade, {
    name: 'blade',
    dur: bladeDur,
    size: (u) => {
      if (u < 0.05) return bladeQuad * lerp(0.5, 1, u / 0.05);
      const shrinkStart = flightShare + (1 - flightShare) * 0.56;
      const shrinkEnd = flightShare + (1 - flightShare) * 0.92;
      if (u <= shrinkStart) return bladeQuad;
      if (u >= shrinkEnd) return 0;
      const tail = (u - shrinkStart) / Math.max(0.01, shrinkEnd - shrinkStart);
      return bladeQuad * Math.max(0, 1 - ease.in(tail));
    },
    rot: bladeRot,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: crisp ? 0 : 0.48,
    alpha: 1,
    p: {
      profile,
      glint: (u) => (u <= flightShare ? glintPulse(u / Math.max(0.01, flightShare)) : 0),
    },
  });

  // ---- 4. Flashing star glint: rides near the spinning blade edge and flashes crisply once per full turn.
  const glintSize = size * (crisp ? 0.68 : 0.78);
  fx.shape(burst, {
    name: 'glint',
    dur: flight,
    pos: (u) => {
      const a = startAngle - spinRate * (u * flight) * TAU;
      return [Math.cos(a) * size * 0.36, Math.sin(a) * size * 0.36];
    },
    size: (u) => {
      const p = glintPulse(u);
      return p > 0.05 ? glintSize * (0.28 + 0.72 * p) : 0;
    },
    rot: 0.7854,
    color: 'accent',
    color2: 'core',
    glow: glowAmt,
    alpha: 1,
    p: { spikes: 4, sharp: 3.2, inner: 0.14, jitter: 0 },
  });

  // ---- 5. Arrival impact: crisp little shock ring + burst of sparks & chips with real gravity.
  const land = { at: flight };
  const ringDur = Math.min(0.2, DURATION - 0.06 - flight);
  const ringSize = size * 1.75 * k;
  if (crisp) {
    fx.shape(solidRing, {
      ...land,
      name: 'impact',
      dur: ringDur,
      size: ringSize,
      color: 'primary',
      color2: 'accent',
      glow: 0,
      p: { radius: ramp(0.18, 0.85, ease.outCubic), width: ramp(0.22, 0) },
    });
  } else {
    fx.shape(ring, {
      ...land,
      name: 'impact',
      dur: ringDur,
      size: ringSize,
      color: 'primary',
      color2: 'accent',
      glow: 0.9,
      alpha: fall(0.2, ease.out),
      p: { radius: ramp(0.16, 0.86, ease.outCubic), width: ramp(0.18, 0.03, ease.out) },
    });
  }

  if (fx.p.sparks >= 1) {
    const sparkMaxLife = Math.max(0.14, Math.min(0.26, DURATION - 0.06 - flight));
    const sparkMinLife = Math.max(0.1, sparkMaxLife * 0.58);
    fx.sprites({
      ...land,
      name: 'sparks',
      sprite: 'spark',
      count: fx.p.sparks * 0.65 * n,
      emit: 0.02,
      life: [sparkMinLife, sparkMaxLife],
      dir: Math.PI,
      spread: 2.4,
      speed: [2.6 * k, 5.8 * k],
      drag: 4.5,
      gravity: calm ? 3.5 : 7.2,
      size: [0.055, 0.095],
      aspect: [2.2, 3.8],
      sizeOver: pix ? keys([0, 0.8], [0.2, 1], [0.76, 0.7], [1, 0]) : fall(0.35),
      alphaOver: crisp ? keys([0, 1], [0.92, 1], [1, 0]) : fall(0.5),
      color: ['core', 'accent', 'primary'],
      glow: glowAmt,
    });

    fx.sprites({
      ...land,
      name: 'sparks',
      sprite: 'shard',
      count: fx.p.sparks * 0.45 * n,
      emit: 0.02,
      life: [sparkMinLife, sparkMaxLife],
      dir: Math.PI,
      spread: 2.6,
      speed: [1.8 * k, 4.2 * k],
      drag: 3.2,
      gravity: calm ? 4.2 : 8.5,
      size: [0.06, 0.1],
      aspect: [1.2, 1.9],
      spin: [-8, 8],
      sizeOver: keys([0, 0.75], [0.2, 1], [0.78, 0.65], [1, 0]),
      alphaOver: crisp ? keys([0, 1], [0.92, 1], [1, 0]) : fall(0.55),
      color: ['secondary', 'primary'],
      glow: crisp ? 0 : 0.5,
    });
  }

  // ---- 6. Light, feel, sound and arrival hit signal.
  const litDur = Math.min(DURATION - 0.06, flight + 0.22);
  fx.light({
    name: 'light',
    dur: litDur,
    color: 'primary',
    intensity: keys([0, 0.85], [flight / litDur, 0.9], [Math.min(0.95, (flight + 0.03) / litDur), 1.45], [1, 0]),
    radius: size * 3.8,
  });

  fx.feel(calm ? { at: flight, hitstop: 20 } : { at: flight, shake: 0.14, hitstop: 25 });
  fx.sound('whoosh', { at: 0, pitch: 1.25, volume: 0.85 });
  fx.sound('hit', { at: flight, pitch: 1.35, volume: 0.8 });
  fx.signal('hit', flight);
}

export default defineEffect({
  id: 'projectile.thrown-blade',
  title: 'Thrown blade',
  category: 'projectile',
  use: 'A thrown knife, throwing star or axe spins straight to its target with a round spin smear, flashing glint and thin trail, then sticks with sparks and a quiver.',
  find: {
    en: ['thrown blade', 'throwing knife', 'shuriken', 'throwing star', 'throwing axe', 'kunai', 'spinning dagger', 'projectile blade'],
    zh: ['飞刀', '手里剑', '飞镖', '飞斧', '投掷武器', '旋转飞刃'],
  },
  events: ['attack.shoot', 'projectile.fire'],
  timing: 'once',
  duration: DURATION,
  extent: 2.95,
  // At reach 7.6, size 1.05 and sparks 28, flight spans +/-3.8 plus smear and arrival sparks up to ~5.6.
  extentMax: 5.8,
  elemental: true,
  source: 'projectiles/knife-spin-flight',
  params: {
    spin: { default: 5.3, min: 1.2, max: 9.5, about: 'Full turns the blade spins per second during flight.' },
    flight: { default: 0.44, min: 0.18, max: 0.6, about: 'Seconds the blade takes to fly straight to the target before sticking.' },
    size: { default: 0.66, min: 0.34, max: 1.05, about: 'Half-size of the spinning blade and its rotational smear, in units.' },
    reach: { default: 4, min: 2, max: 7.6, about: 'Distance flown along +x in units when no target is given.' },
    profile: { default: 0, min: 0, max: 2, about: 'Weapon silhouette: 0 for a throwing knife, 1 for a four-point throwing star, 2 for a throwing axe.' },
    smear: { default: 1, min: 0, max: 1.8, about: 'Strength and arc length of the round spin blur around the blade; 0 for none.' },
    trail: { default: 0.16, min: 0.04, max: 0.34, about: 'Length of the thin flight trail behind the blade, in seconds of travel.' },
    sparks: { default: 16, min: 0, max: 28, about: 'Number of impact sparks and chips thrown off when the blade sticks; 0 for none.' },
  },
  variants: {
    shuriken: {
      about: 'A steel throwing star: a fast four-point shuriken spinning rapidly with a crisp icy-blue trail.',
      colors: ['#7ad7ff', '#2b4d82', '#ffffff'],
      params: { profile: 1, spin: 7.8, size: 0.58, flight: 0.34, trail: 0.22 },
    },
    hatchet: {
      about: 'A heavy throwing axe: a large, slower-spinning amber-steel hatchet that lands with a burst of sparks.',
      colors: ['#ff9c3b', '#6e2e14', '#ffe87a'],
      params: { profile: 2, spin: 2.7, size: 0.88, flight: 0.54, sparks: 24 },
    },
    kunai: {
      about: 'A swift crimson kunai: a sleek throwing knife flying fast on a long thin trail with tight spin blur.',
      colors: ['#e6194b', '#4a0d2e', '#ff6b1a'],
      speed: 1.2,
      params: { profile: 0, spin: 6.4, size: 0.6, smear: 0.65, trail: 0.32, sparks: 14 },
    },
    arcane: {
      about: 'A conjured spectral blade: a glowing violet knife wrapped in a wide luminous spin smear and no metal sparks.',
      colors: ['#b666ff', '#3a1b8f', '#66f7ff'],
      params: { profile: 0, spin: 5.8, smear: 1.7, sparks: 0, trail: 0.28 },
    },
    cleaver: {
      about: 'A venomous broad axe: a toxic-green heavy cleaver spinning wide with heavy impact chips and no glint flash.',
      colors: ['#7cff47', '#1f6b24', '#f0ff85'],
      params: { profile: 2, spin: 3.6, size: 0.82, smear: 1.35, sparks: 22 },
      parts: { glint: { off: true } },
    },
  },
  build(fx) {
    buildBlade(fx, false);
  },
  reduced(fx) {
    buildBlade(fx, true);
  },
});
