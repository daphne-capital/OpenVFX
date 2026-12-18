import { bump, clamp01, defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  microburstDustFan,
  microburstImpact,
  microburstRing,
  tallgrassField,
} from '../../shapes/earth-microburst-dust-fan.ts';

type Params =
  | 'ringSpeed'
  | 'ringWidth'
  | 'grassLean'
  | 'fieldRadius'
  | 'fanSpokes'
  | 'recovery'
  | 'dustPuffs'
  | 'billow';

const DURATION = 1.25;
const FIELD_UV = 0.8;

function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.fieldRadius;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const quad = (R * k) / FIELD_UV;

  // Map ringSpeed (0.5..1.9) to how fast the cold ring traverses the field toward the far hedgerow.
  // Faster ring arrives early and leaves a longer slow grass-recovery wave behind it; slower ring rolls steadily across.
  const reachTime = clamp01(0.76 / Math.max(0.48, Math.pow(fx.p.ringSpeed, 0.55)));
  const frontR = (u: number): number => {
    const p = clamp01(u / Math.max(0.32, reachTime));
    return FIELD_UV * (0.06 + 0.92 * ease.outCubic(p));
  };

  // Ring presence builds crisply as air hits the ground, then thins out before reaching the far hedgerow.
  const ringPresence = (u: number): number => {
    const p = clamp01(u / Math.max(0.32, reachTime));
    if (p >= 0.98) return 0;
    const enter = p < 0.08 ? ease.out(p / 0.08) : 1;
    const thin = p > 0.36 ? 1 - ease.inOut((p - 0.36) / 0.62) : 1;
    return clamp01(enter * thin);
  };

  const baseRingW = 0.072 * chunk * fx.p.ringWidth;

  // ---- 1. Tallgrass field on the flat ground: pressed flat outward by the ring, rising back in a slow wave behind it.
  const endFade = keys([0, 0.7], [0.06, 1], [0.66, 1], [0.91, 0]);
  fx.shape(tallgrassField, {
    name: 'grassField',
    space: 'ground',
    dur: DURATION,
    size: quad,
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    alpha: endFade,
    glow: 0.35,
    p: {
      radius: FIELD_UV,
      frontR: calm ? (u) => FIELD_UV * (0.14 + 0.78 * ease.out(u)) : frontR,
      ringW: 0.14 * fx.p.ringWidth,
      lean: calm ? fx.p.grassLean * 0.55 : fx.p.grassLean,
      recovery: fx.p.recovery,
      vis: (u) => {
        if (u < 0.06) return ease.out(u / 0.06);
        if (u > 0.68) return Math.max(0, 1 - ease.inOut((u - 0.68) / 0.24));
        return 1;
      },
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Radial outflow dust-fan spokes stretching across the field behind the cold ring.
  fx.shape(microburstDustFan, {
    name: 'dustFan',
    space: 'ground',
    dur: DURATION,
    size: quad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: endFade,
    glow: 0.45,
    p: {
      outerR: (u) => Math.max(0.06, frontR(u) * 0.96),
      innerR: (u) => Math.max(0.02, frontR(u) * (0.14 + 0.55 * ease.in(clamp01(u / Math.max(0.35, reachTime * 1.15))))),
      spokes: Math.round(fx.p.fanSpokes),
      strength: (u) => {
        const endU = Math.min(0.9, reachTime * 1.12);
        if (u >= endU) return 0;
        const p = u / Math.max(0.25, endU);
        const rise = p < 0.12 ? ease.out(p / 0.12) : 1;
        const fadeOut = p > 0.36 ? 1 - ease.inOut((p - 0.36) / 0.64) : 1;
        return clamp01(rise * fadeOut);
      },
      solid: flat ? 1 : 0,
    },
  });

  // ---- 3. Cold scalloped ring of air spreading outward and thinning out before reaching the far hedgerow.
  fx.shape(microburstRing, {
    name: 'gustRing',
    space: 'ground',
    dur: DURATION,
    size: quad,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    alpha: (u) => (flat ? (ringPresence(u) > 0.01 ? 1 : 0) : ringPresence(u)),
    glow: 0.8,
    p: {
      radius: frontR,
      width: (u) => {
        const pr = ringPresence(u);
        if (pr <= 0.01) return 0;
        return baseRingW * (flat ? pr : 0.3 + 0.7 * pr);
      },
      billow: calm ? fx.p.billow * 0.3 : fx.p.billow,
      strength: ringPresence,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 4. Brief cold downdraft impact burst at the origin that launches the ring.
  const impactDur = Math.min(0.42, DURATION * 0.32);
  fx.shape(microburstImpact, {
    name: 'downrushCore',
    space: 'ground',
    dur: impactDur,
    size: quad * 0.7,
    color: 'core',
    color2: 'primary',
    color3: 'accent',
    alpha: keys([0, 0.85], [0.22, 1], [0.9, 0]),
    glow: 0.9,
    p: {
      radius: (u) => 0.14 + 0.34 * ease.outCubic(u),
      strength: keys([0, 0.85], [0.22, 1], [0.9, 0]),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 5. Lifted field dust puffs and grass-seed chaff flung outward by the cold front, settling back under real gravity.
  if (fx.p.dustPuffs >= 1) {
    const speedScale = (R / 1.75) * Math.pow(fx.p.ringSpeed, 0.38);
    fx.sprites({
      name: 'chaffDust',
      at: 0.04,
      emit: 0.18,
      sprite: 'puff',
      count: Math.round(fx.p.dustPuffs * 0.55 * fx.intensity),
      life: [0.38, 0.72],
      from: { shape: 'ring', r: R * 0.28 },
      speed: [2.0 * speedScale, 4.3 * speedScale],
      drag: 3.1,
      gravity: 4.8,
      size: [0.13 * (pixel ? 0.82 : 1), 0.23 * (pixel ? 0.88 : 1)],
      sizeOver: bump(0.32),
      ...(flat ? {} : { alphaOver: fall(0.32) }),
      color: ['primary', 'secondary'],
      glow: 0.35,
    });
    fx.sprites({
      name: 'chaffDust',
      at: 0.06,
      emit: 0.2,
      sprite: 'spark',
      count: Math.round(fx.p.dustPuffs * 0.6 * fx.intensity),
      life: [0.34, 0.68],
      from: { shape: 'ring', r: R * 0.3 },
      speed: [2.2 * speedScale, 4.6 * speedScale],
      drag: 3.0,
      gravity: 7.4,
      size: [0.06 * (pixel ? 0.85 : 1), 0.105 * (pixel ? 0.9 : 1)],
      aspect: [1.8, 3.2],
      sizeOver: fall(0.35),
      ...(flat ? {} : { alphaOver: fall(0.42) }),
      color: ['core', 'accent', 'primary'],
      glow: 0.75,
    });
  }

  // ---- 6. Light, camera impact feel, and rushing wind sounds.
  fx.light({
    name: 'gustRing',
    dur: DURATION,
    color: 'primary',
    intensity: (u) => 1.1 * ringPresence(u),
    radius: R * 2.1,
  });

  if (!calm) {
    fx.feel({ at: 0.03, shake: 0.09, zoom: -0.018 });
  }
  fx.sound('whoosh', { at: 0.02, pitch: 0.82 + 0.14 * fx.p.ringSpeed, volume: 0.85 });
  fx.sound('sweep', { at: 0.14, pitch: 1.05, volume: 0.5 });
}

export default defineEffect({
  id: 'earth.microburst-dust-fan',
  title: 'Microburst Dust Fan',
  category: 'earth',
  kind: 'wave',
  objects: ['grassField'],
  use: 'A cold ring of air spreads outward from one point on an open field, pressing tall grass flat in a sweeping wave while dust fans outward and the stems slowly rise behind it.',
  find: {
    en: [
      'microburst',
      'dust fan',
      'gust front',
      'wind ring',
      'bent grass',
      'tallgrass wave',
      'downdraft',
      'shockwave dust',
    ],
    zh: ['微下击暴流', '尘扇', '阵风锋', '风环', '倒伏草浪', '下沉气流', '地面冲击风'],
  },
  events: ['land.heavy', 'dash', 'explode.small', 'weather.thunder'],
  timing: 'once',
  duration: DURATION,
  extent: 2.25,
  extentMax: 3.15,
  elemental: true,
  params: {
    ringSpeed: {
      default: 1,
      min: 0.5,
      max: 1.9,
      about: 'How briskly the cold ring of air spreads across the field toward the far edge; 0.5 rolls slowly, 1.9 snaps outward quickly.',
    },
    ringWidth: {
      default: 1,
      min: 0.45,
      max: 1.9,
      about: 'Thickness of the rolling gust front and the flattened grass band beneath it.',
    },
    grassLean: {
      default: 1,
      min: 0.35,
      max: 1.85,
      about: 'How flat the tall grass stems press outward as the cold ring sweeps over them.',
    },
    fieldRadius: {
      default: 1.75,
      min: 1.0,
      max: 2.35,
      about: 'Outer reach of the meadow patch and gust front in effect units before the ring thins out.',
    },
    fanSpokes: {
      default: 9,
      min: 4,
      max: 14,
      about: 'Number of radial wind-shear dust fan spokes streaming outward behind the advancing front.',
    },
    recovery: {
      default: 1,
      min: 0.45,
      max: 1.85,
      about: 'How slowly the flattened grass stems rise back up in a trailing wave behind the passing ring.',
    },
    dustPuffs: {
      default: 14,
      min: 0,
      max: 28,
      about: 'Field dust puffs and lifted grass chaff swept outward by the front; 0 for none.',
    },
    billow: {
      default: 0.7,
      min: 0,
      max: 1.5,
      about: 'How scalloped and billowing the leading cold-air ring edge is; 0 leaves a smooth circular front.',
    },
  },
  variants: {
    prairieSquall: {
      about: 'A wide late-summer prairie microburst in golden wheat and ochre dust that lays the grass flat across a broad field.',
      colors: ['#e8b948', '#6b4a18', '#fff099', '#fffbe6'],
      params: { fieldRadius: 2.2, grassLean: 1.7, ringWidth: 1.45, fanSpokes: 12, dustPuffs: 22 },
    },
    coldDowndraft: {
      about: 'A fast, crisp slate-blue downdraft blast with a turbulent billowing edge and a slow meadow recovery wave.',
      colors: ['#63d2ff', '#1f5278', '#b4ff9f', '#f0ffff'],
      params: { ringSpeed: 1.75, billow: 1.35, recovery: 1.65, dustPuffs: 18 },
    },
    redEarthGale: {
      about: 'An arid terracotta dust fan with dense radial spokes and heavy grit puffs over low-lean dry scrub.',
      colors: ['#e06336', '#692211', '#ffba75', '#fff2e0'],
      params: { fanSpokes: 14, ringWidth: 1.6, grassLean: 0.5, dustPuffs: 26, ringSpeed: 0.75 },
    },
    meadowBreeze: {
      about: 'A smaller, softer field downdraft with a smooth thin ring, light stem bend and only a whisper of dust.',
      scale: 0.78,
      params: { fieldRadius: 1.25, ringWidth: 0.65, billow: 0.15, dustPuffs: 6, ringSpeed: 0.7 },
      volume: 0.6,
      shake: 0,
    },
    hornBlast: {
      about: 'A vehicle horn blast sends a sharp circular pressure wave through loose road dust.',
      colors: ['#d5a367', '#875536', '#f4d4a2', '#fff6d9'],
      speed: 1.2,
      glow: 0.25,
      density: 1.6,
      params: { ringSpeed: 1.65, ringWidth: 0.65, billow: 0.16, fieldRadius: 2, dustPuffs: 28 },
      parts: {
        grassField: { off: true },
        downrushCore: { off: true },
        dustFan: { off: true },
        chaffDust: { size: 1.22, colors: ['#be966c', '#996543', '#a97f56', '#d0ad81'] },
      },
    },
    seagrassSilt: {
      about: 'A soft puff of pale silt drifts out of a patch of seagrass as the blades slowly bend and rise underwater.',
      colors: ['#93c6cb', '#167e73', '#49d9a5', '#adf2bf'],
      speed: 0.52,
      glow: 0.2,
      density: 2,
      shake: 0,
      volume: 0,
      params: { fieldRadius: 1.4, ringSpeed: 0.5, grassLean: 1.1, recovery: 1.45, dustPuffs: 28, fanSpokes: 14 },
      parts: {
        gustRing: { off: true },
        downrushCore: { off: true },
        dustFan: { size: 0.85, colors: ['#bdb798', '#588d94', '#b7d5c7', '#c5dac9'] },
        chaffDust: { size: 1.06, colors: ['#d8cdaa', '#93b8b6', '#a4c4b5', '#e5ebcc'] },
      },
    },
    pureGrassWave: {
      about: 'A clean meadow wind-wave pressing the tall grass flat without lifted dust puffs or radial dust spokes.',
      params: { dustPuffs: 0, grassLean: 1.65, recovery: 1.5 },
      parts: { chaffDust: { off: true }, dustFan: { off: true } },
    },
  },
  source: 'microburst-dust-fan/tallgrass-ring-front',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
