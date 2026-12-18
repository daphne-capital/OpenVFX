import { bump, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { quinceWrist, wetFlagstones } from '../../shapes/trail-flow-form-petal-trails.ts';

type Params =
  | 'arcSpan'
  | 'trailLife'
  | 'dewShine'
  | 'arcRadius'
  | 'ribbonWidth'
  | 'petalRate'
  | 'petalSize'
  | 'stoneDepth';

// Two seconds: a whole number of drawings at both 15 fps (toon: 30) and 12 fps (pixel: 24), so the loop never stutters.
const PERIOD = 2;
const OPEN = 0.26;
const RELEASE = 0.55;
const DOWN = -Math.PI / 2;

/** Smooth solid close curve for standing shapes and ribbons: shuts cleanly by e = 0.60 with zero tiny-quad clipping. */
const closeSolid = (e: number): number => {
  if (e >= 0.60) return 0;
  const s = 1 - ease.in(e / 0.60);
  return s < 0.14 ? 0 : s;
};
/** Hard alpha cutoff at the exact instant closeSolid hits 0 so ribbons emit no degenerate zero-width vertices. */
const closeCut = (e: number): number => (e >= 0.56 ? 0 : 1);

/** Shared builder for full and reduced-motion versions. `calm` slows the wrist sweep and removes wobble/spin. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.arcRadius;
  const sqrtR = Math.sqrt(R);
  const span = Math.PI * 0.88 * fx.p.arcSpan;
  const trailLife = fx.p.trailLife;
  const dew = fx.p.dewShine;
  const ribW = fx.p.ribbonWidth;
  const petalRate = fx.p.petalRate;
  const petalSc = fx.p.petalSize;
  const stoneSc = 0.65 + 0.35 * fx.p.stoneDepth;

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const solid = flat ? 1 : 0;

  // Point along the wide overarching half-circle wrist arc above the wet flagstones (s = 0 left .. 1 right).
  const arcCenterY = -0.14 * R;
  const arcPoint = (s: number, u: number): Vec2 => {
    const aStart = Math.PI * 0.5 + span * 0.5;
    const aEnd = Math.PI * 0.5 - span * 0.5;
    const ang = aStart + (aEnd - aStart) * s;
    const breathe = calm ? 0 : 0.045 * R * Math.sin(s * Math.PI * 2 + u * TAU);
    const rx = R * 1.04 + breathe;
    const ry = R * 0.88 + breathe * 0.7;
    return [Math.cos(ang) * rx, arcCenterY + Math.sin(ang) * ry];
  };

  // Sweep timing across each 2 s loop: wrist turns smoothly 0 -> 1 over u = 0..0.72, while the mist tail
  // hangs behind it according to trailLife and gently closes up before the next dawn arc begins.
  const headPos = (u: number): number => ease.inOut(Math.min(1, u / 0.72));
  const tailPos = (u: number): number => {
    const lag = 0.24 + 0.52 * trailLife;
    const raw = (u - lag * 0.55) / Math.max(1 - lag * 0.55, 0.2);
    return ease.smooth(Math.max(0, Math.min(1, raw)));
  };
  const sweepXCurve = (u: number): number => {
    const h = headPos(u);
    const aStart = Math.PI * 0.5 + span * 0.5;
    const aEnd = Math.PI * 0.5 - span * 0.5;
    return Math.cos(aStart + (aEnd - aStart) * h);
  };
  // Envelope for the arc mist brightness over each 2 s sweep so the loop joins cleanly at u = 0 and u = 1.
  const arcWidthEnv = (u: number): number => {
    if (u < 0.08) return ease.outCubic(u / 0.08);
    if (u > 0.86) return Math.max(0, 1 - ease.in((u - 0.86) / 0.14));
    return 1;
  };

  const stonePos: Vec2 = [0, -0.56 * R];
  // Quad padded by 1 / 0.82 so wetFlagstones keeps a clean 22% border margin at every scale.
  const stoneW = 1.38 * R * stoneSc;
  const stoneH = 0.46 * R * stoneSc;
  const stoneQuadW = stoneW / 0.82;
  const stoneQuadH = stoneH / 0.82;
  const openScale = (u: number): number => 0.22 + 0.78 * ease.outCubic(u);

  // ---- 1. Wet courtyard flagstones catching the sliding dawn dew shine beneath the wrist arc.
  fx.shape(wetFlagstones, {
    name: 'flagstones', loop: false, dur: OPEN, pos: stonePos,
    size: [(u) => stoneQuadW * openScale(u), (u) => stoneQuadH * openScale(u)],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: flat ? 0.05 : 0.22,
    p: { sweepX: sweepXCurve(0), dew, mist: (u) => ease.outCubic(u) * (0.55 + 0.45 * trailLife), solid },
    close: { size: closeSolid },
  });
  fx.shape(wetFlagstones, {
    name: 'flagstones', at: OPEN, pos: stonePos, size: [stoneQuadW, stoneQuadH],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: flat ? 0.05 : 0.22,
    p: {
      sweepX: calm ? 0 : sweepXCurve,
      dew,
      mist: (u) => (0.55 + 0.45 * trailLife) * (0.65 + 0.35 * Math.sin(u * Math.PI)),
      solid,
    },
    close: { size: closeSolid },
  });

  // ---- 2. Thin pale ribbon of mist hanging in the wide half-circle arc behind the turning wrist.
  // A lingering pale after-mist ribbon gently dims across the start of each cycle while the fresh wrist
  // arc sweeps across, so the mist truly hangs in the arc and dims over seconds with no blank gap.
  const outerW = (0.20 + 0.10 * ribW) * R;
  const innerW = outerW * 0.48;
  fx.ribbon({
    name: 'mistArc', at: OPEN, segments: 44,
    path: (s, u) => arcPoint(s, u),
    head: calm ? 1 : headPos,
    tail: calm ? (1 - 0.85 * trailLife) * 0.35 : tailPos,
    width: (u) => outerW * (calm ? 0.85 : arcWidthEnv(u)),
    taper: (s) => Math.sin(s * Math.PI) ** 0.52,
    color: ['secondary', 'primary', 'core'],
    alpha: flat ? 1 : (u) => (calm ? 0.76 : 0.86 * arcWidthEnv(u)),
    glow: flat ? 0.12 : 0.78,
    close: { size: closeSolid, alpha: closeCut },
  });
  fx.ribbon({
    name: 'mistArc', at: OPEN, segments: 44,
    path: (s, u) => {
      const [px, py] = arcPoint(s, u);
      return [px, py + 0.028 * R];
    },
    head: calm ? 1 : headPos,
    tail: calm ? (1 - 0.75 * trailLife) * 0.45 : (u) => Math.min(1, tailPos(u) + 0.12 * (1 - tailPos(u))),
    width: (u) => innerW * (calm ? 0.85 : arcWidthEnv(u)),
    taper: (s) => Math.sin(s * Math.PI) ** 0.68,
    color: ['accent', 'core', 'primary'],
    alpha: flat ? 1 : (u) => (calm ? 0.88 : 0.95 * arcWidthEnv(u)),
    glow: flat ? 0.18 : 0.94,
    close: { size: closeSolid, alpha: closeCut },
  });
  // Lingering afterglow veil from the previous sweep: hangs softly across the arc while u = 0..0.48 and dims smoothly.
  if (!calm) {
    const fadeSpan = 0.25 + 0.40 * trailLife;
    const lingerEnv = (u: number): number => {
      if (u >= fadeSpan) return 0;
      const rise = Math.min(1, u / 0.06);
      return rise * (1 - ease.out(u / fadeSpan));
    };
    fx.ribbon({
      name: 'mistArc', at: OPEN, segments: 40,
      path: (s, u) => {
        const [px, py] = arcPoint(s, u);
        return [px, py + 0.05 * R * u];
      },
      head: 1,
      tail: (u) => 0.18 + 0.72 * ease.smooth(Math.min(1, u / (fadeSpan + 0.04))),
      width: (u) => outerW * 0.62 * lingerEnv(u),
      taper: (s) => Math.sin(s * Math.PI) ** 0.6,
      color: ['primary', 'accent', 'core'],
      alpha: flat ? 1 : (u) => 0.55 * lingerEnv(u),
      glow: flat ? 0.1 : 0.65,
      close: { size: (e) => (e >= 0.35 ? 0 : 1 - ease.in(e / 0.35)), alpha: (e) => (e >= 0.34 ? 0 : 1) },
    });
  }

  // ---- 3. Turning quince-blossom wrist focus gliding smoothly along the leading tip of the arc.
  const wristOpen = (u: number): number => {
    if (u < 0.08) return ease.outCubic(u / 0.08);
    if (u > 0.78) return Math.max(0, 1 - ease.in((u - 0.78) / 0.22));
    return 1;
  };
  fx.shape(quinceWrist, {
    name: 'wristFocus', at: OPEN,
    pos: (u) => arcPoint(calm ? 0.5 : headPos(u), u),
    size: (0.20 + 0.05 * ribW) * R,
    color: 'core', color2: 'accent', color3: 'primary', glow: flat ? 0.15 : 0.85,
    p: { rot: (u) => (calm ? 0 : u * TAU), open: calm ? 0.9 : wristOpen, solid },
    close: { size: closeSolid },
  });

  // ---- 4. Soft quince petals drifting gently down from the arc toward the wet flagstones (real positive gravity).
  // Longest life (1.0 s) divides PERIOD (2.0 s) so the continuous stream loops seamlessly.
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };
  if (petalRate > 0) {
    const pSize = pix ? keys([0, 0.4], [0.16, 1], [0.76, 0.8], [1, 0]) : bump(0.32);
    const pAlpha = pix ? undefined : fade(0.14, 0.34);
    fx.sprites({
      name: 'petals', at: OPEN, sprite: 'petal', rate: petalRate * fx.intensity, life: [0.62, 1.0],
      from: { shape: 'arc', r: R * 0.96, a0: Math.PI * 0.5 - span * 0.46, a1: Math.PI * 0.5 + span * 0.46, at: [0, arcCenterY] },
      dir: DOWN, spread: 0.95, speed: [0.15 * sqrtR, 0.45 * sqrtR], gravity: (calm ? 0.45 : 0.95) * sqrtR, drag: 1.7,
      size: [0.088 * R * petalSc, 0.145 * R * petalSc], aspect: [1.15, 1.65], rot: [0, TAU],
      spin: calm ? 0 : [-2.6, 2.6], sizeOver: pSize, alphaOver: pAlpha,
      ...(calm ? {} : { wobble: { amp: 0.14 * R, freq: 1.8 } }),
      color: ['core', 'accent', 'primary'], glow: 0.85, close: shrinkOut,
    });
  }

  // ---- 5. Dawn dew glints twinkling softly across the wet flagstones (real gentle negative buoyancy).
  const dewSize = pix ? keys([0, 0.4], [0.2, 1], [0.72, 0.75], [1, 0]) : bump(0.38);
  const dewAlpha = pix ? undefined : fade(0.18, 0.4);
  fx.sprites({
    name: 'dewGlints', at: OPEN, sprite: 'flare', rate: Math.max(2, 4.5 * dew * fx.intensity), life: [0.5, 1.0],
    from: { shape: 'box', w: stoneW * 1.45, h: stoneH * 1.15, at: stonePos },
    dir: Math.PI / 2, spread: 0.5, speed: [0.06 * sqrtR, 0.18 * sqrtR], gravity: -(calm ? 0.2 : 0.45) * sqrtR, drag: 2.2,
    size: [0.075 * R * Math.sqrt(dew), 0.13 * R * Math.sqrt(dew)], sizeOver: dewSize, alphaOver: dewAlpha,
    spin: calm ? 0 : [-1.4, 1.4], color: ['core', 'accent', 'primary'], glow: 0.92, close: shrinkOut,
  });

  // ---- 6. Pale dawn light following the sweeping arc over the courtyard.
  fx.light({
    name: 'light', at: OPEN, pos: [0, 0.35 * R], color: 'primary',
    intensity: (u) => (0.75 + 0.35 * dew) * (0.75 + 0.25 * Math.sin(u * Math.PI)),
    radius: 3.2 * R, close: { alpha: keys([0, 1], [0.72, 0]) },
  });

  // ---- Gentle opening breeze, quiet sustained air hum, closing chime, and subtle dawn breath feel.
  fx.sound('whoosh', { volume: 0.32, pitch: 0.82 });
  fx.sound('sweep', { at: OPEN, loop: true, volume: 0.24, pitch: 0.78 });
  fx.sound('sparkle', { when: 'stop', volume: 0.36, pitch: 1.05 });
  if (!calm) {
    fx.feel({ shake: 0.02, zoom: 0.012 });
  }
}

export default defineEffect({
  id: 'trail.flow-form-petal-trails',
  title: 'Flow Form Petal Trails',
  category: 'trail',
  kind: 'trail',
  objects: ['flagstones'],
  use: 'A serene dawn martial form or flowing movement loop: a slow wrist sweeps a wide half-circle above wet courtyard flagstones, leaving a lingering pale mist ribbon, dew glints and drifting quince petals.',
  find: {
    en: [
      'petal trail',
      'flow form',
      'wrist arc',
      'mist ribbon',
      'dawn sweep',
      'martial form trail',
      'quince petals',
      'wet flagstones',
      'silk arc',
    ],
    zh: ['花瓣拖尾', '行云流水', '腕弧薄雾', '晨露石板', '飘落花瓣', '丝带轨迹'],
  },
  events: ['buff.speed', 'ambient.dust', 'heal'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.05,
  extent: 2.1,
  center: [0, 0.06],
  // At max arcRadius 1.65, stoneDepth 1.5, arcSpan 1.45 and petalSize 1.65, padded stoneQuadW stays inside 3.4 units.
  extentMax: 3.4,
  elemental: true,
  source: 'flow-form-petal-trails/quince-wrist-arc-at-dawn',
  params: {
    arcSpan: {
      default: 1.0, min: 0.55, max: 1.45,
      about: 'Angular breadth of the sweeping half-circle wrist arc above the flagstones.',
    },
    trailLife: {
      default: 0.68, min: 0.28, max: 0.95,
      about: 'How long the pale ribbon of mist lingers behind the turning hand along the arc.',
    },
    dewShine: {
      default: 1.0, min: 0.35, max: 1.85,
      about: 'Strength of the dawn dew sheen and twinkling highlights across the wet flagstones.',
    },
    arcRadius: {
      default: 1.15, min: 0.7, max: 1.65,
      about: 'Reach of the sweeping wrist arc and wet courtyard terrace in units.',
    },
    ribbonWidth: {
      default: 1.0, min: 0.5, max: 1.85,
      about: 'Width of the pale mist ribbon hanging behind the hand along the sweep.',
    },
    petalRate: {
      default: 7, min: 0, max: 18,
      about: 'Soft quince petals drifting slowly down from the arc per second; 0 for none.',
    },
    petalSize: {
      default: 1.0, min: 0.55, max: 1.65,
      about: 'Size of the petals slipping off the arc toward the wet stones.',
    },
    stoneDepth: {
      default: 1.0, min: 0.55, max: 1.5,
      about: 'Extent of the wet courtyard flagstone terrace beneath the sweeping arc.',
    },
  },
  variants: {
    quinceDawn: {
      about: 'First-light quince blush and pearl mist sweeping gently above cool wet slate with drifting petals.',
      colors: ['#ffd6e0', '#4a5568', '#a8f0dc'],
      params: { arcSpan: 1.1, trailLife: 0.82, dewShine: 1.35, petalRate: 10 },
      speed: 0.8,
    },
    jadeCourtyard: {
      about: 'Cool celadon mist and bright emerald dew over broad wet flagstones with a wide ribbon.',
      colors: ['#6be8b8', '#224f4d', '#d8ff96'],
      params: { ribbonWidth: 1.55, dewShine: 1.65, stoneDepth: 1.35, petalRate: 12 },
    },
    autumnPlum: {
      about: 'Rich plum-rose petals drifting abundantly from a broad overarching sweep at dusk.',
      colors: ['#e86ba0', '#4a234f', '#ffd27d'],
      params: { arcSpan: 1.35, petalRate: 16, petalSize: 1.45, trailLife: 0.88 },
      intensity: 1.2,
    },
    stillWater: {
      about: 'A quiet, tight mist trace above gleaming wet flagstones with no drifting petals.',
      params: { arcSpan: 0.65, trailLife: 0.42, dewShine: 1.55, petalRate: 0 },
      parts: { petals: { off: true } }, volume: 0.6,
    },
    silkFan: {
      about: 'A grand, brisk ribbon of pale gold mist sweeping cleanly through a wide bright arc.',
      colors: ['#ffe28a', '#594236', '#fff4cc'],
      params: { arcRadius: 1.5, arcSpan: 1.3, ribbonWidth: 1.75, trailLife: 0.92 },
      speed: 1.35,
    },
    wetSlateTrail: {
      about: 'A wet streak slides across dark slate and fades behind the moving reflection.',
      colors: ['#a4d2df', '#48535e', '#4e6c7b'],
      params: { arcRadius: 1.4, arcSpan: 0.96, stoneDepth: 1.4, dewShine: 1.3, trailLife: 0.76, petalRate: 0 },
      parts: {
        mistArc: { off: true }, wristFocus: { off: true }, petals: { off: true },
        dewGlints: { size: 0.55 }, light: { off: true },
      },
      glow: 0, speed: 0.78, volume: 0,
    },
    paleStoneTrail: {
      about: 'A soft sheen travels along a path of smooth pale limestone slabs.',
      colors: ['#fff4df', '#dbd6c9', '#fff9ef'],
      params: { arcRadius: 1.45, arcSpan: 0.68, stoneDepth: 1.35, dewShine: 0.7, trailLife: 0.3, petalRate: 0 },
      parts: {
        mistArc: { off: true }, wristFocus: { off: true }, petals: { off: true },
        dewGlints: { size: 0.7 }, light: { off: true },
      },
      glow: 0.1, speed: 0.8, volume: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
