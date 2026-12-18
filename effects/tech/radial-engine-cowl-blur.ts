import { bump, defineEffect, ease, fade, keys, lerp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { crankSpinner, polishedCowlRing, radialCylinderStar } from '../../shapes/tech-radial-engine-cowl-blur.ts';

type CowlParams =
  | 'sheenWidth'
  | 'spinRate'
  | 'cowlRadius'
  | 'cylinders'
  | 'propBlur'
  | 'gillContrast'
  | 'rimGlints'
  | 'exhaustSparks';

// Two seconds: exact whole drawings in 15 fps toon (30) and 12 fps pixel (24), so the loop never stutters.
const PERIOD = 2;
const RELEASE = 0.6;
const COWL_FIT = 0.84;

function closeScale(flat: boolean): (e: number) => number {
  return (e) => {
    const s = e >= 0.86 ? 0 : 1 - ease.inCubic(e / 0.86);
    return flat && s < 0.14 ? 0 : s;
  };
}

function buildCowlBlur(fx: Fx<CowlParams>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);

  const R = fx.p.cowlRadius * (0.9 + 0.1 * k);
  const quadR = R / COWL_FIT;
  const sheenW = fx.p.sheenWidth;
  // Whole crank turns per 2 s period so the cowl sheen, spinner, blades and ribbons loop seamlessly.
  const turns = calm ? 0 : Math.round(fx.p.spinRate);
  const cylCount = Math.round(fx.p.cylinders);
  const propBlur = calm ? Math.min(0.45, fx.p.propBlur) : fx.p.propBlur;
  const contrast = fx.p.gillContrast;
  const phase = fx.rand.next();

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');
  const shut = closeScale(flat);

  // 1. Star of air-cooled radial engine cylinders and dark crankcase recessed inside the cowl throat.
  fx.shape(radialCylinderStar, {
    name: 'cylinders',
    size: quadR,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: 1,
    glow: soft ? 0.18 : 0,
    p: {
      radius: COWL_FIT * 0.78,
      cylinders: cylCount,
      turns,
      contrast,
      phase,
      solid: flat ? 1 : 0,
    },
    close: { size: shut },
  });

  // 2. Hero polished radial-engine cowl ring catching low sun and smearing the bright band around its rim.
  fx.shape(polishedCowlRing, {
    name: 'cowl',
    size: quadR,
    color: 'primary',
    color2: 'accent',
    color3: hot('cowl'),
    alpha: 1,
    glow: soft ? 0.42 : 0,
    p: {
      outerR: COWL_FIT,
      innerR: COWL_FIT * 0.67,
      sheenWidth: sheenW,
      turns,
      contrast,
      phase,
      solid: flat ? 1 : 0,
    },
    close: { size: shut },
  });
  fx.light({
    name: 'cowl',
    color: 'primary',
    intensity: (u) => (0.65 + 0.3 * Math.cos(u * TAU * Math.max(1, turns))) * k,
    radius: R * 2.3,
    close: { alpha: keys([0, 1], [0.85, 0]) },
  });

  // 3. Central nose spinner cone and sleek swept 3-blade propeller blur turning in 1:1 lockstep with the crank.
  fx.shape(crankSpinner, {
    name: 'spinner',
    size: quadR,
    color: 'primary',
    color2: 'secondary',
    color3: hot('spinner'),
    alpha: 1,
    glow: soft ? 0.3 : 0,
    p: {
      coneR: 0.25,
      blur: propBlur,
      turns,
      phase,
      solid: flat ? 1 : 0,
    },
    close: { size: shut },
  });

  // 4. Twin smeared sun-sheen blur ribbons orbiting along the polished cowl lip at crank pace.
  // Period 2 s matches PERIOD cleanly for a seamless loop.
  const arcColors: readonly Role[] = own('sheenArc')
    ? ['secondary', 'primary', 'primary']
    : ['accent', hot('sheenArc'), 'primary'];
  const arcSpan = 0.65 + 0.78 * sheenW;
  const arcWidth = (0.075 + 0.05 * sheenW) * (R / 1.4) * (pixel ? 1.18 : 1);
  for (let side = 0; side < 2; side += 1) {
    const offsetA = side * Math.PI;
    const radScale = side === 0 ? 0.87 : 0.78;
    const arcR = R * radScale;
    const wMul = side === 0 ? 1 : 0.62;
    fx.ribbon({
      name: 'sheenArc',
      dur: PERIOD,
      path: (s, u) => {
        const headA = TAU * (turns * u + phase) + offsetA;
        // Trail behind the leading glint edge along the rim
        const a = headA - lerp(arcSpan, 0, s);
        return [Math.cos(a) * arcR, Math.sin(a) * arcR];
      },
      head: 1,
      tail: 0,
      width: (u) => {
        const breathe = calm ? 0.85 : 0.82 + 0.18 * Math.sin(u * TAU);
        const w = arcWidth * wMul * breathe;
        return flat && w < 0.025 ? 0 : w;
      },
      taper: (s) => (s ** 0.7) * Math.sin(s * Math.PI) ** 0.45,
      color: arcColors,
      alpha: flat ? 1 : 0.9,
      glow: soft ? 0.85 : 0,
      segments: 20,
      close: { size: keys([0, 1], [0.32, 0]), alpha: keys([0, 1], [0.32, 0]) },
    });
  }

  // 5. Metallic rim glint flares flashing along the polished cowl lip as the sheen passes.
  // Max life 0.5 s divides PERIOD = 2 cleanly.
  const glintRate = fx.p.rimGlints * fx.intensity * (pixel ? 0.75 : 1);
  const glintColors: readonly Role[] = own('glints')
    ? ['primary', 'primary', 'secondary']
    : [hot('glints'), 'accent', 'primary'];
  const glintSize: readonly [number, number] = pixel
    ? [0.1, 0.16]
    : flat
      ? [0.12, 0.19]
      : [0.135, 0.23];
  fx.sprites({
    name: 'glints',
    sprite: 'flare',
    rate: glintRate,
    life: [0.22, 0.5],
    from: { shape: 'ring', r: R * 0.86 },
    speed: calm ? [0.18, 0.5] : [0.5, 1.35],
    drag: 2.6,
    gravity: calm ? 1.2 : 2.2,
    size: glintSize,
    sizeOver: flat ? keys([0, 0.24], [0.2, 1], [0.72, 0.52], [0.721, 0]) : bump(0.24),
    rot: pixel ? 0 : [0, 1.5],
    spin: calm || pixel ? 0 : [-2.4, 2.4],
    color: glintColors,
    alphaOver: flat ? fade(0, 0) : fade(0.08, 0.36),
    glow: soft ? 0.92 : 0,
    close: { size: keys([0, 1], [0.32, 0]) },
  });

  // 6. Warm exhaust-stub sparks and oil-mist specks flung off the cowl gills under real gravity.
  if (fx.p.exhaustSparks >= 1) {
    const sparkRate = fx.p.exhaustSparks * fx.intensity * (pixel ? 0.78 : 1);
    const sparkColors: readonly Role[] = own('exhaust')
      ? ['primary', 'primary', 'secondary']
      : [hot('exhaust'), 'accent', 'secondary'];
    const sparkSize: readonly [number, number] = pixel
      ? [0.065, 0.1]
      : flat
        ? [0.075, 0.12]
        : [0.07, 0.115];
    fx.sprites({
      name: 'exhaust',
      sprite: 'spark',
      rate: sparkRate,
      life: [0.25, 0.5],
      from: { shape: 'ring', r: R * 0.94 },
      dir: -Math.PI * 0.25,
      spread: calm ? 1.2 : 2.1,
      speed: calm ? [0.5, 1.1] : [1.7, 3.4],
      drag: 2.1,
      gravity: calm ? 2.4 : 5.4,
      size: sparkSize,
      aspect: pixel ? 1 : [1.4, 2.7],
      sizeOver: flat ? keys([0, 0.24], [0.2, 1], [0.72, 0.5], [0.721, 0]) : bump(0.22),
      color: sparkColors,
      alphaOver: flat ? fade(0, 0) : fade(0.06, 0.34),
      glow: soft ? 0.88 : 0,
      close: { size: keys([0, 1], [0.3, 0]) },
    });
  }

  // Subtle radial-engine vibration feel and clean looping + shut-down sounds.
  fx.feel({ at: 0.04, shake: 0.025, zoom: 0.01 });
  fx.sound('whoosh', { loop: true, pitch: 0.74, volume: 0.34 });
  fx.sound('charge', { loop: true, pitch: 0.82, volume: 0.22 });
  fx.sound('sweep', { when: 'stop', pitch: 0.76, volume: 0.45 });
}

export default defineEffect<CowlParams>({
  id: 'tech.radial-engine-cowl-blur',
  title: 'Radial Engine Cowl Blur',
  category: 'tech',
  kind: 'sweep',
  objects: ['cylinders', 'cowl', 'spinner'],
  use: 'A polished aircraft radial-engine cowl catches a low sun and smears a bright band around its rim in lockstep with the turning crank and nose spinner.',
  find: {
    en: ['radial engine', 'cowl ring', 'propeller blur', 'aircraft nose', 'cowl sheen', 'piston engine', 'crank spin', 'vintage plane'],
    zh: ['星形发动机', '整流罩反光', '螺旋桨模糊', '飞机机头', '引擎旋转'],
  },
  events: ['buff.speed', 'charge.gather'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.18,
  extent: 2.2,
  extentMax: 3.9,
  elemental: true,
  source: 'radial-engine-cowl-blur/cowl-ring-sheen-sweep',
  params: {
    sheenWidth: {
      default: 1,
      min: 0.35,
      max: 1.85,
      about: 'Angular smear length and width of the bright sunlit band circling the polished cowl rim.',
    },
    spinRate: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Full crank, spinner and cowl-sheen revolutions per 2 s loop; rounded to a whole number so the loop stays seamless.',
    },
    cowlRadius: {
      default: 1.4,
      min: 0.75,
      max: 2.15,
      about: 'Outer radius of the polished radial-engine cowl ring in units.',
    },
    cylinders: {
      default: 9,
      min: 5,
      max: 11,
      about: 'Number of air-cooled radial cylinders arranged around the crankcase; rounded to a whole number.',
    },
    propBlur: {
      default: 0.85,
      min: 0.2,
      max: 1.6,
      about: 'Strength and width of the blurred propeller blade sweep turning with the nose spinner.',
    },
    gillContrast: {
      default: 1,
      min: 0.3,
      max: 1.8,
      about: 'Boldness of the cowl cooling gills, flush rivets and cylinder cooling fins.',
    },
    rimGlints: {
      default: 12,
      min: 4,
      max: 28,
      about: 'Bright metallic star glints flashing off the polished cowl rim per second.',
    },
    exhaustSparks: {
      default: 14,
      min: 0,
      max: 34,
      about: 'Warm exhaust-stub sparks and oil specks flung off the cowl gills per second; 0 for none.',
    },
  },
  variants: {
    barnstormer: {
      about: 'Warm sunset copper and cream cowl catching a wide golden sheen at lively cruise revs with sparks from the gills.',
      colors: ['#f5d08a', '#7a3d1e', '#ff9843', '#fff8e0'],
      params: { sheenWidth: 1.45, spinRate: 3, cylinders: 7, exhaustSparks: 24, gillContrast: 1.4 },
    },
    fullThrottle: {
      about: 'High-rev racing nose in polished silver-blue: rapid crank spin, wide continuous sheen smear and strong propeller blur.',
      colors: ['#d4e6ff', '#3b5278', '#78d5ff', '#ffffff'],
      params: { spinRate: 4, sheenWidth: 1.75, propBlur: 1.55, rimGlints: 24, exhaustSparks: 30 },
      speed: 1.3,
    },
    hangarIdle: {
      about: 'Slow warm-up tick-over: a crisp narrow sheen gliding lazily past five bold cylinders with no exhaust sparks.',
      colors: ['#c9d6cc', '#3d5247', '#f0cf7a', '#f7fff7'],
      params: { spinRate: 1, sheenWidth: 0.45, cylinders: 5, propBlur: 0.35, exhaustSparks: 0, rimGlints: 6 },
      speed: 0.75,
    },
    spinningBall: {
      about: 'Two tapered white and cyan streaks trace a motion blur ring around a spinning ball, leaving the middle clear for the ball sprite.',
      colors: ['#f4ffff', '#3188da', '#009ae8', '#a9f6ff'],
      params: { spinRate: 4, sheenWidth: 1.85, cowlRadius: 1.25, exhaustSparks: 0 },
      parts: {
        sheenArc: { size: 2.5 },
        cylinders: { off: true },
        cowl: { off: true },
        spinner: { off: true },
        glints: { off: true },
      },
    },
    nightRaid: {
      about: 'Cool indigo moonlight glinting off a wide eleven-cylinder cowl with sharp rim flares and ember-like exhaust sparks.',
      colors: ['#9ea8ff', '#25285c', '#ff6e9c', '#eef0ff'],
      params: { cowlRadius: 1.65, cylinders: 11, sheenWidth: 1.2, gillContrast: 1.6, rimGlints: 22, exhaustSparks: 26 },
    },
  },
  build(fx) {
    buildCowlBlur(fx, false);
  },
  reduced(fx) {
    buildCowlBlur(fx, true);
  },
});
