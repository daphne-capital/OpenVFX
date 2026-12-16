import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { ammoChevron, ammoCrate } from '../../shapes/ammo-crate.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'crateSize'
  | 'casings'
  | 'ejection'
  | 'chevrons'
  | 'rise'
  | 'ringSize'
  | 'sparks'
  | 'motes';

const UP = Math.PI / 2;
const DURATION = 0.94;
const OPEN_AT = 0.12;

/** Normal and reduced-motion versions share one builder so both tell the same ammo resupply story. */
function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const k = Math.sqrt(fx.intensity);
  const cs = fx.p.crateSize;
  const ej = fx.p.ejection * (calm ? 0.65 : 1);
  const ringR = fx.p.ringSize;
  const chevCount = Math.round(fx.p.chevrons);
  const rise = fx.p.rise * (calm ? 0.72 : 1);

  // ---- 1. Ground tactical shock ring expanding around the crate base as the lid pops open.
  const floorY = -0.34 * cs;
  const ringHalf = ringR * 1.12 * k;
  if (flat || pixel) {
    const band = (pixel ? 0.2 : 0.16) * Math.sqrt(chunk);
    fx.shape(solidRing, {
      name: 'ring',
      space: 'ground',
      at: OPEN_AT,
      dur: 0.44,
      pos: [0, floorY],
      size: (u) => (u >= 0.94 ? 0 : ringHalf),
      color: 'primary',
      color2: 'secondary',
      glow: 0,
      p: {
        radius: ramp(0.24, 0.88, ease.outCubic),
        width: keys([0, band], [0.22, band * 1.05], [0.66, band * 0.65], [0.78, band * 0.48], [0.781, 0], [1, 0]),
      },
    });
    fx.shape(solidRing, {
      name: 'ring',
      space: 'ground',
      at: OPEN_AT + 0.04,
      dur: 0.34,
      pos: [0, floorY],
      size: (u) => (u >= 0.94 ? 0 : ringHalf * 0.72),
      color: 'secondary',
      color2: 'accent',
      glow: 0,
      p: {
        radius: ramp(0.2, 0.84, ease.outCubic),
        width: keys([0, band * 0.85], [0.56, band * 0.54], [0.74, band * 0.44], [0.741, 0], [1, 0]),
      },
    });
  } else {
    fx.shape(glow, {
      name: 'ring',
      space: 'ground',
      at: OPEN_AT,
      dur: 0.5,
      pos: [0, floorY],
      size: ramp(ringR * 0.45, ringR * 1.18 * k, ease.outCubic),
      color: 'secondary',
      color2: 'primary',
      glow: 0.8,
      alpha: keys([0, 0], [0.16, 0.6], [0.58, 0.36], [1, 0]),
      p: { radius: 0.95, power: 1.85 },
    });
    fx.shape(ring, {
      name: 'ring',
      space: 'ground',
      at: OPEN_AT,
      dur: 0.44,
      pos: [0, floorY],
      size: ringHalf,
      color: 'primary',
      color2: 'secondary',
      glow: 0.85,
      alpha: keys([0, 0.95], [0.28, 0.78], [0.95, 0], [1, 0]),
      p: {
        radius: ramp(0.22, 0.9, ease.outCubic),
        width: ramp(0.16, 0.028, ease.out),
        bloom: 0.75,
      },
    });
    fx.shape(ring, {
      name: 'ring',
      space: 'ground',
      at: OPEN_AT + 0.04,
      dur: 0.35,
      pos: [0, floorY],
      size: ringHalf * 0.72,
      color: 'secondary',
      color2: 'accent',
      glow: 0.75,
      alpha: keys([0, 0.85], [0.35, 0.6], [0.95, 0], [1, 0]),
      p: {
        radius: ramp(0.18, 0.86, ease.outCubic),
        width: ramp(0.12, 0.02, ease.out),
        bloom: 0.65,
      },
    });
  }

  // ---- 2. Tactical ammunition crate (object part): sits with anticipation, lid swings open, shrinks cleanly.
  const crateDur = 0.68;
  const crateBaseHalf = 1.14 * cs;
  fx.shape(ammoCrate, {
    name: 'crate',
    at: 0,
    dur: crateDur,
    pos: (u) => {
      if (calm) return [0, 0.2 * cs];
      const hop = keys([0, 0], [0.14, -0.05], [0.28, 0.16], [0.5, 0.04], [0.76, 0.02], [1, 0.08])(u);
      return [0, (0.2 + hop) * cs];
    },
    size: (u) => {
      const scale = flat
        ? keys([0, 0.88], [0.12, 1.0], [0.24, 1.05], [0.72, 1.0], [0.81, 0.68], [0.811, 0], [1, 0])(u)
        : keys([0, 0.84], [0.12, 1.0], [0.24, 1.05], [0.72, 1.0], [0.95, 0.25], [1, 0])(u);
      return crateBaseHalf * scale;
    },
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.42 : 0,
    alpha: flat ? 1 : keys([0, 0.92], [0.08, 1], [0.76, 1], [0.98, 0], [1, 0]),
    p: {
      open: keys([0, 0], [0.15, 0], [0.3, 1], [0.74, 0.95], [1, 0.9]),
      squash: calm
        ? 1
        : keys([0, 1], [0.14, 0.84], [0.26, 1.13], [0.44, 0.97], [0.64, 1], [0.82, 0.84], [1, 0.8]),
      seamGlow: keys([0, 0], [0.16, 0], [0.24, 1], [0.62, 0.85], [0.82, 0], [1, 0]),
    },
  });

  // ---- 3. Crisp resupply seam flash and light right at the opened crate mouth (above the front emblem).
  const mouthY = 0.28 * cs;
  const burstDur = 0.17;
  if (soft) {
    fx.shape(glow, {
      name: 'burst',
      at: OPEN_AT,
      dur: burstDur + 0.06,
      pos: [0, mouthY],
      size: [(u) => 0.95 * cs * ramp(0.55, 1.15, ease.outCubic)(u), (u) => 0.62 * cs * ramp(0.45, 1.08, ease.outCubic)(u)],
      color: 'accent',
      color2: 'core',
      glow: 1,
      alpha: keys([0, 0.95], [0.24, 0.82], [0.92, 0], [1, 0]),
      p: { radius: 0.92, power: 1.9 },
    });
  }
  fx.shape(disc, {
    name: 'burst',
    at: OPEN_AT,
    dur: burstDur,
    pos: [0, mouthY],
    size: [
      (u) =>
        (flat ? 0.44 * Math.sqrt(chunk) : 0.36) *
        cs *
        (flat
          ? keys([0, 0.85], [0.25, 1.0], [0.74, 0.58], [0.741, 0], [1, 0])(u)
          : keys([0, 0.85], [0.25, 1.0], [0.72, 0.56], [0.95, 0], [1, 0])(u)),
      (u) =>
        (flat ? 0.26 * Math.sqrt(chunk) : 0.22) *
        cs *
        (flat
          ? keys([0, 0.85], [0.25, 1.0], [0.74, 0.58], [0.741, 0], [1, 0])(u)
          : keys([0, 0.85], [0.25, 1.0], [0.72, 0.56], [0.95, 0], [1, 0])(u)),
    ],
    color: 'accent',
    color2: 'core',
    glow: soft ? 1 : 0.12,
    alpha: flat ? 1 : fall(0.16, ease.out),
    // Negative hole avoids a central ink speck in flat themes.
    p: { radius: 0.74, hole: -0.25, bloom: 0.85 },
  });
  fx.light({
    name: 'burst',
    at: OPEN_AT,
    dur: 0.4,
    pos: [0, mouthY],
    color: 'accent',
    intensity: keys([0, 0.4], [0.16, calm ? 1.1 : 1.7], [0.6, 0.75], [1, 0]),
    radius: 1.6 + 0.8 * cs,
  });

  // ---- 4. Stacked tactical resupply chevrons rising cleanly above the opened crate.
  const chevDur = 0.68;
  const chevHalf = (0.5 + 0.11 * chevCount) * (0.8 + 0.2 * cs);
  const chevStroke = (pixel ? 0.14 : flat ? 0.12 : 0.11) * Math.sqrt(chunk);
  fx.shape(ammoChevron, {
    name: 'chevrons',
    at: OPEN_AT + 0.02,
    dur: chevDur,
    pos: (u) => [0, mouthY + 0.2 * cs + rise * ease.outCubic(u)],
    size: (u) => {
      const s = flat
        ? keys([0, 0.6], [0.16, 1.04], [0.3, 1.0], [0.74, 0.94], [0.86, 0.7], [0.861, 0], [1, 0])(u)
        : keys([0, 0.52], [0.18, 1.04], [0.34, 1.0], [0.84, 0.94], [1, 0.74])(u);
      return chevHalf * s;
    },
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    glow: soft ? 0.95 : 0.12,
    alpha: flat ? 1 : keys([0, 0], [0.1, 1], [0.72, 0.96], [0.96, 0], [1, 0]),
    p: {
      count: chevCount,
      width: flat
        ? keys([0, chevStroke * 0.92], [0.22, chevStroke], [0.72, chevStroke * 0.82], [0.86, chevStroke * 0.58], [0.861, 0], [1, 0])
        : keys([0, chevStroke * 0.88], [0.2, chevStroke], [0.8, chevStroke * 0.72], [1, 0]),
      spacing: 0.35,
      scale: 0.94,
    },
  });

  // ---- 5. Ejected brass bullet casings / shells popping out of the crate and arcing under real gravity.
  if (fx.p.casings > 0) {
    const casingSizeOver = flat
      ? keys([0, 0.4], [0.14, 1], [0.72, 0.64], [0.721, 0], [1, 0])
      : keys([0, 0.4], [0.14, 1], [0.78, 0.82], [1, 0]);
    fx.sprites({
      name: 'casings',
      sprite: 'shard',
      at: OPEN_AT + 0.01,
      emit: 0.12,
      count: fx.p.casings * fx.intensity,
      life: [0.44, 0.64],
      from: { shape: 'line', from: [-0.46 * cs, mouthY], to: [0.46 * cs, mouthY] },
      dir: UP,
      spread: 1.24,
      speed: [3.1 * ej, 5.0 * ej],
      gravity: 9.2,
      drag: 0.85,
      size: [0.08, 0.125],
      aspect: [1.8, 2.45],
      sizeOver: casingSizeOver,
      rot: pixel ? 0 : [0, 3.14],
      spin: calm || pixel ? 0 : [-10, 10],
      color: ['accent', 'primary', 'secondary'],
      glow: soft ? 0.65 : 0.1,
      alphaOver: flat ? fade(0, 0) : fade(0.05, 0.3),
    });
  }

  // ---- 6. Crisp metallic latch sparks snapping out as the crate opens.
  if (fx.p.sparks > 0) {
    const sparkSizeOver = flat
      ? keys([0, 0.42], [0.16, 1], [0.7, 0.55], [0.701, 0], [1, 0])
      : keys([0, 0.42], [0.15, 1], [0.7, 0.65], [1, 0]);
    fx.sprites({
      name: 'sparks',
      sprite: 'spark',
      at: OPEN_AT,
      emit: 0.05,
      count: fx.p.sparks * fx.intensity,
      life: [0.22, 0.38],
      from: { shape: 'line', from: [-0.48 * cs, mouthY], to: [0.48 * cs, mouthY] },
      dir: UP,
      spread: 1.8,
      speed: [3.4 * ej, 6.2 * ej],
      gravity: 4.5,
      drag: 3.0,
      size: [0.06, 0.095],
      aspect: [2.2, 3.8],
      sizeOver: sparkSizeOver,
      color: ['core', 'accent', 'secondary'],
      glow: soft ? 1 : 0.2,
      alphaOver: flat ? fade(0, 0) : fade(0.04, 0.34),
    });
  }

  // ---- 7. Buoyant tactical glints drifting upward after the resupply burst.
  if (fx.p.motes > 0) {
    const moteSizeOver = flat
      ? keys([0, 0.42], [0.18, 1], [0.7, 0.56], [0.701, 0], [1, 0])
      : keys([0, 0.35], [0.18, 1], [0.74, 0.78], [1, 0]);
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      at: OPEN_AT + 0.04,
      emit: 0.13,
      count: fx.p.motes * fx.intensity,
      life: [0.4, 0.58],
      from: { shape: 'box', w: 0.85 * cs, h: 0.32 * cs, at: [0, mouthY + 0.14] },
      dir: UP,
      spread: 0.9,
      speed: [1.1, 2.2],
      gravity: -1.6,
      drag: 1.2,
      size: [0.07, 0.12],
      sizeOver: moteSizeOver,
      wobble: { amp: 0.07, freq: 2.2 },
      color: ['accent', 'secondary', 'primary'],
      glow: soft ? 0.95 : 0.15,
      alphaOver: flat ? fade(0, 0) : fade(0.06, 0.32),
    });
  }

  // Tactile feel and mechanical resupply audio cues.
  if (!calm) fx.feel({ at: OPEN_AT, shake: 0.09, zoom: 0.025 });
  fx.sound('pop', { at: 0, volume: 0.32, pitch: 0.85 });
  fx.sound('shoot', { at: OPEN_AT, volume: 0.42, pitch: 1.35 });
  fx.sound('coin', { at: OPEN_AT + 0.03, volume: 0.52, pitch: 0.92 });
  fx.sound('sparkle', { at: OPEN_AT + 0.13, volume: 0.28, pitch: 1.18 });
}

export default defineEffect({
  id: 'pickup.ammo-crate',
  title: 'Ammo crate',
  category: 'pickup',
  kind: 'spray',
  objects: ['crate'],
  use: 'An ammunition crate or resupply box pops open to refill ammo: place it where the ammo crate sits, or play with objects off over your own crate art.',
  find: {
    en: ['ammo crate', 'ammo box', 'ammo pickup', 'ammunition crate', 'resupply box', 'reload pickup', 'bullet crate', 'supply drop'],
    zh: ['弹药箱', '补给箱', '弹药拾取', '子弹箱', '军火箱', '补弹特效'],
  },
  events: ['pickup.item', 'chest.open'],
  timing: 'once',
  duration: DURATION,
  extent: 1.95,
  center: [0, 0.45],
  extentMax: 3.4,
  elemental: true,
  params: {
    crateSize: { default: 1, min: 0.55, max: 1.55, about: 'Size of the ammo crate and its opening seam flash; 1 is about one character wide.' },
    casings: { default: 10, min: 0, max: 24, about: 'Number of tumbling brass bullet casings ejected from the crate; 0 for none.' },
    ejection: { default: 1, min: 0.5, max: 1.6, about: 'Launch speed and spread height of the ejected casings and latch sparks.' },
    chevrons: { default: 2, min: 1, max: 3, about: 'Number of stacked resupply chevrons rising out of the opened crate.' },
    rise: { default: 1.45, min: 0.7, max: 2.4, about: 'How high the tactical resupply chevrons rise above the crate, in units.' },
    ringSize: { default: 1.25, min: 0.65, max: 2.0, about: 'Radius of the tactical shock ring expanding on the ground around the crate, in units.' },
    sparks: { default: 12, min: 0, max: 26, about: 'Number of sharp metallic latch sparks snapping out as the lid pops; 0 for none.' },
    motes: { default: 6, min: 0, max: 16, about: 'Number of buoyant tactical glints drifting upward after the resupply; 0 for none.' },
  },
  variants: {
    tactical: {
      about: 'A military olive-and-brass supply drop with crisp amber shells, bright latch sparks and a steady resupply pulse.',
      colors: ['#7cc450', '#3d7330', '#ffcf48'],
      params: { casings: 14, sparks: 16, chevrons: 2, ejection: 1.15 },
    },
    heavy: {
      about: 'A heavy ordnance crate in crimson and gold: larger box, wider shock ring, triple chevrons and a dense shower of shells.',
      colors: ['#e84d2a', '#8c1d18', '#ffd84d'],
      speed: 0.82,
      pitch: 0.78,
      volume: 1.25,
      params: { crateSize: 1.35, casings: 20, ejection: 1.32, chevrons: 3, rise: 1.95, ringSize: 1.72, sparks: 20 },
    },
    energy: {
      about: 'A sci-fi plasma ammo cell in electric cyan and lime: triple fast chevrons and rising diamond motes with no brass casings.',
      colors: ['#26d9f2', '#2b4fd6', '#b8f23a'],
      shapes: { mote: 'diamond' },
      pitch: 1.28,
      params: { casings: 0, chevrons: 3, rise: 2.05, motes: 14, sparks: 18, ringSize: 1.5 },
    },
    quick: {
      about: 'A compact, snappy ammo grab for fast arcade shooters: smaller crate, single chevron and a brisk burst.',
      colors: ['#f0a326', '#9e4d12', '#ffe97a'],
      speed: 1.35,
      volume: 0.65,
      params: { crateSize: 0.72, casings: 5, sparks: 6, motes: 2, chevrons: 1, rise: 1.0, ringSize: 0.85 },
    },
    overlay: {
      about: 'Pure resupply feedback with the crate hidden, ready to play directly over a game’s own ammo box sprite.',
      colors: ['#34c77b', '#177549', '#ffda47'],
      parts: { crate: { off: true } },
      params: { casings: 14, chevrons: 3, ringSize: 1.5, motes: 10 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
