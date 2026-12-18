import { bump, defineEffect, ease, fade, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { sandCraterRim, sandRippleField, sandWaveCrest } from '../../shapes/earth-sand-ripples.ts';

type Params =
  | 'maxRadius'
  | 'count'
  | 'thickness'
  | 'settleTime'
  | 'craterDepth'
  | 'wobble'
  | 'grainCount'
  | 'dustCount';

const MAX_DURATION = 1.28;
const FIELD_FIT = 0.90;

/** Shared builder for normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.maxRadius;
  const rings = fx.p.count;
  const thick = fx.p.thickness;
  const settle = fx.p.settleTime;
  const crater = fx.p.craterDepth * (calm ? 0.68 : 1.0);
  const wobble = fx.p.wobble;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const arcBaseAngle = fx.rand.angle();

  // 1. Expanding concentric sand ripples (`sandBed`): sunlit granular crests and recessed leeward troughs.
  fx.shape(sandRippleField, {
    name: 'sandBed',
    space: 'ground',
    at: 0.01,
    dur: settle,
    size: R / FIELD_FIT,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.28 : 0,
    alpha: flat ? 1 : keys([0, 0.85], [0.1, 1], [0.74, 0.92], [0.96, 0], [1, 0]),
    p: {
      rings,
      front: (u) => 0.24 + (calm ? 0.46 : 0.64) * ease.outCubic(u),
      inner: (u) => 0.06 + (calm ? 0.16 : 0.42) * ease.inOut(u),
      phase: (u) => (calm ? 0.06 : 0.46) * ease.out(u),
      thickness: thick,
      wobble: calm ? wobble * 0.5 : wobble,
      fade: keys([0, 0.72], [0.1, 1], [0.62, 0.94], [0.92, 0], [1, 0]),
    },
  });

  // 2. Central sunlit sand dimple and displaced rim (`centerDip`): opens immediately and flattens back into sand.
  const dipDur = Math.min(settle * 0.64, MAX_DURATION * 0.64);
  fx.shape(sandCraterRim, {
    name: 'centerDip',
    space: 'ground',
    at: 0,
    dur: dipDur,
    size: R * (0.42 + 0.14 * Math.min(crater, 1.8)),
    color: 'secondary',
    color2: 'core',
    color3: 'primary',
    glow: soft ? 0.30 : 0,
    alpha: flat ? 1 : keys([0, 0.92], [0.16, 1], [0.66, 0.50], [0.90, 0], [1, 0]),
    p: {
      radius: (u) => (0.28 + 0.20 * Math.min(crater, 1.8)) * keys([0, 0.58], [0.16, 1], [0.62, 0.92], [0.88, 0.16], [1, 0])(u),
      rim: (u) => (0.12 + 0.065 * thick) * keys([0, 0.75], [0.18, 1], [0.64, 0.52], [0.88, 0], [1, 0])(u),
      depth: crater,
      wobble: calm ? wobble * 0.5 : wobble,
      fade: keys([0, 0.9], [0.14, 1], [0.62, 0.70], [0.88, 0], [1, 0]),
    },
  });

  // 3. Leading outer sand-surge crest and trailing echo (`crestRing`): leads the concentric wave outward.
  const crestDur = Math.min(settle * 0.84, MAX_DURATION * 0.84);
  fx.shape(sandWaveCrest, {
    name: 'crestRing',
    space: 'ground',
    at: 0.02,
    dur: crestDur,
    size: R * 1.04,
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: soft ? 0.52 : 0.04,
    alpha: flat ? 1 : keys([0, 0.9], [0.14, 0.95], [0.70, 0.42], [0.94, 0], [1, 0]),
    p: {
      radius: (u) => 0.18 + (calm ? 0.48 : 0.69) * ease.outCubic(u),
      width: (u) => (0.072 + 0.042 * thick) * (calm ? 0.65 : 1.0) * keys([0, 0.65], [0.14, 1], [0.68, 0.45], [0.91, 0], [1, 0])(u),
      wobble: calm ? wobble * 0.5 : wobble,
      echo: calm ? 0 : keys([0, 0], [0.18, 0.72], [0.72, 0.34], [0.90, 0], [1, 0]),
      bloom: soft ? 0.65 : 0,
    },
  });

  // 4. Curved crest-spray arcs riding the expanding ripple ridge (`sprayArcs`): kinetic sand plumes along the wave.
  const arcDur = Math.min(settle * 0.64, MAX_DURATION * 0.64);
  const arcCount = calm ? 2 : 3;
  const halfSpan = (0.42 + 0.14 * Math.min(thick, 1.75)) * (calm ? 0.65 : 1.0);
  for (let i = 0; i < arcCount; i += 1) {
    const aCenter = arcBaseAngle + (i * Math.PI * 2) / arcCount;
    fx.ribbon({
      name: 'sprayArcs',
      space: 'ground',
      at: 0.03 + i * 0.015,
      dur: arcDur,
      segments: 16,
      path: (s, u) => {
        const rArc = R * (0.28 + (calm ? 0.36 : 0.56) * ease.outCubic(u)) * (0.94 + 0.06 * Math.sin(s * Math.PI));
        const a = aCenter + (s - 0.5) * 2 * halfSpan;
        return [Math.cos(a) * rArc, Math.sin(a) * rArc];
      },
      width: (u) => R * (0.044 + 0.030 * thick) * (calm ? 0.65 : 1.0) * (flat ? 0.85 : 1.0) * keys([0, 0.48], [0.18, 1], [0.70, 0.38], [0.91, 0], [1, 0])(u),
      taper: (s) => Math.sin(s * Math.PI),
      color: ['primary', 'accent', 'core'],
      alpha: flat ? keys([0, 0.95], [0.70, 0.92], [0.90, 0], [1, 0]) : keys([0, 0.78], [0.18, 0.86], [0.72, 0.34], [0.94, 0], [1, 0]),
      glow: soft ? 0.48 : 0.05,
    });
  }

  // 5. Loose sand grains kicked off the ripple crests (`sandGrains`): real gravity, wind and floor bounce.
  const grains = fx.p.grainCount * k;
  const grainMaxLife = Math.min(settle * 0.72, MAX_DURATION - 0.22);
  const grainMinLife = Math.max(0.24, grainMaxLife * 0.54);
  const grainSizeOver = flat ? keys([0, 0.65], [0.16, 1], [0.72, 0.78], [1, 0]) : bump(0.26);
  const grainAlphaOver = flat ? undefined : fade(0.08, 0.36);

  if (grains > 0) {
    // Upward hopping grit from the inner crater rim (reads vividly in side-view and 3D).
    fx.sprites({
      name: 'sandGrains',
      at: 0.02,
      emit: 0.09,
      sprite: 'shard',
      count: grains * 0.48,
      life: [grainMinLife, grainMaxLife],
      from: { shape: 'ring', r: R * 0.38 },
      dir: Math.PI / 2,
      spread: 1.85,
      speed: [1.05 + 0.28 * R, 2.0 + 0.45 * R],
      gravity: 6.4,
      drag: 1.5,
      size: [0.06, 0.105],
      aspect: [1.0, 1.45],
      rot: 'velocity',
      sizeOver: grainSizeOver,
      alphaOver: grainAlphaOver,
      color: ['core', 'primary', 'secondary'],
      glow: soft ? 0.42 : 0.05,
    });

    // Radial outward-skimming sand specks scattered off the expanding ripple crests (reads clearly top-down too).
    fx.sprites({
      name: 'sandGrains',
      at: 0.05,
      emit: 0.14,
      sprite: 'mote',
      count: grains * 0.52,
      life: [grainMinLife * 0.85, grainMaxLife * 0.92],
      from: { shape: 'ring', r: R * 0.54 },
      spread: 0.45,
      speed: [0.9 + 0.35 * R, 1.7 + 0.55 * R],
      gravity: 4.2,
      drag: 2.1,
      size: [0.055, 0.095],
      sizeOver: grainSizeOver,
      alphaOver: grainAlphaOver,
      color: ['core', 'accent', 'primary'],
      glow: soft ? 0.58 : 0.08,
    });
  }

  // 6. Fine airborne sand dust lifted along the expanding ripple front (`sandDust`).
  const dust = fx.p.dustCount * k;
  const dustMaxLife = Math.min(settle * 0.74, MAX_DURATION - 0.24);
  const dustMinLife = Math.max(0.28, dustMaxLife * 0.56);
  const dustSizeOver = pix
    ? keys([0, 0.55], [0.18, 1], [0.72, 0.72], [1, 0])
    : flat
      ? keys([0, 0.55], [0.2, 1], [0.74, 0.7], [1, 0])
      : keys([0, 0.55], [0.24, 1.05], [0.75, 1.2], [1, 0.45]);
  const dustAlphaOver = flat ? undefined : fade(0.1, 0.46);

  if (dust > 0) {
    fx.sprites({
      name: 'sandDust',
      at: 0.05,
      emit: 0.15,
      sprite: 'puff',
      count: dust,
      life: [dustMinLife, dustMaxLife],
      from: { shape: 'ring', r: R * 0.54 },
      spread: 0.75,
      speed: [0.55 + 0.22 * R, 1.25 + 0.38 * R],
      gravity: 2.2,
      drag: 2.35,
      size: [0.12, 0.22],
      sizeOver: dustSizeOver,
      alphaOver: dustAlphaOver,
      color: ['primary', 'secondary', 'accent'],
      glow: soft ? 0.30 : 0.04,
    });
  }

  // 7. Ground bounce light, tactile thump and granular rush sound.
  fx.light({
    name: 'light',
    dur: Math.min(settle * 0.65, MAX_DURATION * 0.65),
    color: 'accent',
    intensity: fall(0.1, ease.out),
    radius: R * 2.1,
  });
  fx.feel({ at: 0, shake: 0.15, zoom: 0.015 });
  fx.sound('heavy', { at: 0, volume: 0.56, pitch: 0.78 });
  fx.sound('whoosh', { at: 0.04, volume: 0.46, pitch: 0.92 });
}

export default defineEffect({
  id: 'earth.sand-ripples',
  title: 'Sand ripples',
  category: 'earth',
  use: 'Concentric circular ripples radiate outward through a bed of sand, lifting loose grains and dust before settling flat. Place it on the ground at the disturbance or impact point.',
  find: {
    en: [
      'concentric ripples through sand',
      'sand ripples',
      'sand ripples from impact',
      'desert ground ripple',
      'sand shockwave',
      'sand tremor rings',
      'granular ground wave',
    ],
    zh: ['沙地同心波纹', '沙面涟漪', '沙地冲击波纹', '沙层扩散波', '沙漠震动波纹'],
  },
  events: ['land.heavy', 'land', 'hit.heavy'],
  timing: 'once',
  duration: MAX_DURATION,
  extent: 2.45,
  // At maxRadius 3.0 with max thickness, craterDepth, grainCount and dustCount, reach stays inside 3.7 units.
  extentMax: 3.7,
  elemental: true,
  kind: 'rings',
  objects: [],
  params: {
    maxRadius: {
      default: 2.0,
      min: 1.1,
      max: 3.0,
      about: 'Outer radius in units that the concentric sand ripples reach across the ground.',
    },
    count: {
      default: 5,
      min: 3,
      max: 8,
      about: 'Number of concentric ripple rings travelling outward through the sand.',
    },
    thickness: {
      default: 1.0,
      min: 0.55,
      max: 1.75,
      about: 'Width of each raised sand ripple ridge and leading surge crest.',
    },
    settleTime: {
      default: 1.16,
      min: 0.62,
      max: 1.26,
      about: 'Seconds until the concentric sand ripples flatten and settle back to stillness.',
    },
    craterDepth: {
      default: 0.85,
      min: 0.25,
      max: 1.8,
      about: 'Prominence and span of the central sand depression and displaced rim.',
    },
    wobble: {
      default: 0.35,
      min: 0.0,
      max: 1.0,
      about: 'Organic irregularity along the sand ripple crests; 0 for smooth geometric circles.',
    },
    grainCount: {
      default: 26,
      min: 0,
      max: 52,
      about: 'Loose sand grains popped off the ripple crests; 0 for none.',
    },
    dustCount: {
      default: 14,
      min: 0,
      max: 28,
      about: 'Airborne sand dust puffs lifted around the expanding ripples; 0 for none.',
    },
  },
  variants: {
    impact: {
      about: 'Heavy sand ripples from an impact: deep central crater, bold fast surge crest, dense kicked grains and ground shake.',
      colors: ['#dfa95c', '#6e451e', '#fff0be'],
      speed: 1.22,
      shake: 1.8,
      params: { maxRadius: 2.5, count: 4, thickness: 1.45, craterDepth: 1.75, grainCount: 46, dustCount: 24 },
    },
    gentle: {
      about: 'Quiet fine concentric ripples across pale sand: eight narrow rings, soft centre dimple and no airborne dust.',
      colors: ['#e8d8b5', '#8c7a5b', '#fff9e6'],
      speed: 0.8,
      params: { maxRadius: 2.1, count: 8, thickness: 0.65, craterDepth: 0.35, wobble: 0.15, grainCount: 8, dustCount: 0 },
      parts: { sprayArcs: { off: true } },
    },
    redDune: {
      about: 'Coarse red desert sand ripples: uneven wind-sculpted crests, deep ochre troughs and heavy scattered grains.',
      colors: ['#d46233', '#5c2312', '#ffcf7d'],
      params: { maxRadius: 2.35, count: 6, thickness: 1.25, wobble: 0.9, grainCount: 38, dustCount: 18 },
    },
    footstep: {
      about: 'Compact sand ripples from a step or small drop: tight footprint, quick settle and a crisp puff of grit.',
      colors: ['#c9a468', '#5e4626', '#fae7b4'],
      params: { maxRadius: 1.25, count: 4, thickness: 0.85, settleTime: 0.68, craterDepth: 1.15, grainCount: 16, dustCount: 8 },
    },
    fogRipples: {
      about: 'Concentric rings of pale fog spread slowly across the ground and dissolve into wisps.',
      colors: ['#b2c7d3', '#798fa3', '#e0edf1'],
      speed: 0.58,
      glow: 0.45,
      shake: 0,
      density: 1.55,
      params: { maxRadius: 1.8, thickness: 1.4, settleTime: 1.26, wobble: 0.4, grainCount: 0, dustCount: 28 },
      parts: {
        sandBed: { off: true },
        centerDip: { off: true },
        sprayArcs: { off: true },
        crestRing: { size: 1.22 },
        sandDust: { size: 4.6 },
        light: { off: true },
      },
    },
    dimplePulse: {
      about: 'Concentric rings of cyan light pulse outward from a dimple with an indigo rim.',
      colors: ['#42cfff', '#241961', '#a4fffc'],
      glow: 1.45,
      shake: 0,
      params: { maxRadius: 2.25, count: 4, thickness: 0.65, settleTime: 1.24, craterDepth: 1.65, wobble: 0, grainCount: 0, dustCount: 0 },
      parts: { sprayArcs: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
