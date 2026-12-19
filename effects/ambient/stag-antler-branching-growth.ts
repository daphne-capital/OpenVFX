import { defineEffect, ease, fade, fall, keys } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { stagHead } from '../../shapes/ambient-stag-antler-branching-growth.ts';

type Param =
  | 'tineReach'
  | 'growthSpeed'
  | 'trailGlow'
  | 'tineThickness'
  | 'crownSpread'
  | 'headSize'
  | 'frostMotes'
  | 'velvetFlakes';

/** Total play duration in seconds. */
const DURATION = 1.16;

/** Build the bare stag head silhouette, sequentially branching antler beams & tines, luminous tip trails, and frost motes. */
function buildStagAntlers(fx: Fx<Param>, calm: boolean): void {
  const reach = fx.p.tineReach;
  const speed = fx.p.growthSpeed;
  const glowAmt = fx.p.trailGlow;
  const thick = fx.p.tineThickness;
  const spread = fx.p.crownSpread;
  const headS = fx.p.headSize;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Per-part recolour helper so single-part recolours clearly show the requested colour.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const headQuad = headS * k;
  const headY = -0.56 * k;
  const pedOffX = 0.14 * headQuad;
  const pedY = headY + 0.28 * headQuad;

  // Compute a point along either symmetrical main antler beam (side = -1 left, +1 right; s in 0..1).
  const beamPoint = (side: number, s: number): Vec2 => {
    const x = side * (pedOffX + spread * reach * (0.66 * Math.sin(s * Math.PI * 0.68) + 0.14 * s) * k);
    const y = pedY + reach * (0.84 * s + 0.16 * Math.sin(s * Math.PI)) * k;
    return [x, y];
  };

  // Growth timing scaled by growthSpeed while always finishing cleanly before DURATION (1.16 s).
  const beamGrowFrac = Math.min(0.6, Math.max(0.22, 0.36 / speed));
  const browAt = 0.06 + Math.min(0.26, 0.15 / speed);
  const crownAt = 0.06 + Math.min(0.38, 0.25 / speed);

  // ---- 1. Bare sculpted stag head silhouette with warming brow pedicle buds.
  const headDur = 1.0;
  const headSizeCurve = (u: number): number => {
    if (flat) {
      return headQuad * keys([0, 0.45], [0.09, 1], [0.84, 1], [1, 0])(u);
    }
    return headQuad * keys([0, 0.78], [0.1, 1], [0.84, 1], [1, 0.94])(u);
  };
  fx.shape(stagHead, {
    name: 'stagHead',
    at: 0,
    dur: headDur,
    pos: [0, headY],
    size: headSizeCurve,
    color: 'secondary',
    color2: 'primary',
    color3: own('stagHead') ? 'secondary' : 'accent',
    alpha: flat ? 1 : keys([0, 0.65], [0.1, 1], [0.82, 1], [1, 0]),
    glow: 0.48 * Math.min(1.4, 0.55 + 0.45 * glowAmt),
    p: {
      bud: (u) => {
        const rise = ease.outCubic(Math.min(1, u / Math.max(0.14, beamGrowFrac * 0.55)));
        return (0.15 + 0.95 * rise) * Math.min(1.4, glowAmt);
      },
      bloom: soft ? 0.68 : 0,
    },
  });

  // Natural antler taper: sturdy base at s=0 tapering smoothly to a crisp pointed tip at s=1.
  const antlerTaper = (s: number): number => Math.max(0.24, 1 - 0.74 * Math.pow(Math.min(1, Math.max(0, s)), 1.15));

  // ---- 2. Symmetrical main antler beams pushing upward and outward from the bare brow pedicles.
  const beamDur = 0.96;
  const beamW = thick * (flat ? 1.15 : 1.0) * k;
  const beamHead = (u: number): number => ease.outCubic(Math.min(1, u / beamGrowFrac));
  const beamWidth = keys([0, beamW * 0.85], [0.18, beamW], [0.76, beamW], [0.94, 0]);
  const beamPaint: readonly Role[] = own('mainBeams') ? ['primary', 'secondary', 'primary'] : ['primary', 'primary', hot('mainBeams')];

  [-1, 1].forEach((side) => {
    fx.ribbon({
      name: 'mainBeams',
      at: 0.06,
      dur: beamDur,
      path: (s, u) => {
        const [bx, by] = beamPoint(side, s);
        const sway = calm ? 0 : Math.sin(u * Math.PI * 1.4) * 0.024 * s * k;
        return [bx + side * sway, by];
      },
      head: beamHead,
      tail: 0,
      width: beamWidth,
      taper: antlerTaper,
      color: beamPaint,
      alpha: flat ? 1 : fall(0.74, ease.out),
      glow: 0.75 * Math.min(1.45, 0.5 + 0.55 * glowAmt),
      segments: 22,
    });
  });

  // ---- 3. Lower brow tines and mid trez forks sprouting as the main beams pass their joints.
  const browDur = Math.max(0.4, 1.02 - browAt);
  const browGrowFrac = Math.min(0.54, Math.max(0.2, 0.28 / speed));
  const browW = thick * 0.84 * (flat ? 1.14 : 1.0) * k;
  const browHead = (u: number): number => ease.outCubic(Math.min(1, u / browGrowFrac));
  const browWidth = keys([0, browW * 0.82], [0.22, browW], [0.74, browW], [0.94, 0]);
  const browPaint: readonly Role[] = own('browTines') ? ['primary', 'secondary', 'primary'] : ['accent', 'primary', hot('browTines')];

  const browSpecs: readonly { forkS: number; dx: number; dy: number; bend: number; delay: number }[] = [
    { forkS: 0.25, dx: -0.2, dy: 0.42, bend: 0.08, delay: 0 },
    { forkS: 0.52, dx: 0.28, dy: 0.46, bend: -0.06, delay: 0.04 },
  ];

  [-1, 1].forEach((side) => {
    browSpecs.forEach((spec) => {
      const [ox, oy] = beamPoint(side, spec.forkS);
      fx.ribbon({
        name: 'browTines',
        at: browAt + spec.delay,
        dur: Math.max(0.34, browDur - spec.delay),
        path: (s) => {
          const x = ox + side * (spec.dx * s + spec.bend * Math.sin(s * Math.PI)) * reach * spread * k;
          const y = oy + (spec.dy * s + 0.06 * Math.sin(s * Math.PI)) * reach * k;
          return [x, y];
        },
        head: browHead,
        tail: 0,
        width: browWidth,
        taper: antlerTaper,
        color: browPaint,
        alpha: flat ? 1 : fall(0.73, ease.out),
        glow: 0.82 * Math.min(1.45, 0.5 + 0.55 * glowAmt),
        segments: 14,
      });
    });
  });

  // ---- 4. Upper royal crown forks blooming off the high sweeping tips of both beams.
  const crownDur = Math.max(0.36, 1.02 - crownAt);
  const crownGrowFrac = Math.min(0.54, Math.max(0.2, 0.27 / speed));
  const crownW = thick * 0.74 * (flat ? 1.15 : 1.0) * k;
  const crownHead = (u: number): number => ease.outCubic(Math.min(1, u / crownGrowFrac));
  const crownWidth = keys([0, crownW * 0.8], [0.24, crownW], [0.73, crownW], [0.94, 0]);
  const crownPaint: readonly Role[] = own('crownForks') ? ['primary', 'secondary', 'primary'] : ['accent', 'secondary', hot('crownForks')];

  const crownSpecs: readonly { forkS: number; dx: number; dy: number; bend: number; delay: number }[] = [
    { forkS: 0.72, dx: -0.24, dy: 0.44, bend: 0.07, delay: 0 },
    { forkS: 0.8, dx: 0.3, dy: 0.4, bend: -0.05, delay: 0.04 },
  ];

  [-1, 1].forEach((side) => {
    crownSpecs.forEach((spec) => {
      const [ox, oy] = beamPoint(side, spec.forkS);
      fx.ribbon({
        name: 'crownForks',
        at: crownAt + spec.delay,
        dur: Math.max(0.32, crownDur - spec.delay),
        path: (s) => {
          const x = ox + side * (spec.dx * s + spec.bend * Math.sin(s * Math.PI)) * reach * spread * k;
          const y = oy + (spec.dy * s + 0.05 * Math.sin(s * Math.PI)) * reach * k;
          return [x, y];
        },
        head: crownHead,
        tail: 0,
        width: crownWidth,
        taper: antlerTaper,
        color: crownPaint,
        alpha: flat ? 1 : fall(0.72, ease.out),
        glow: 0.86 * Math.min(1.45, 0.5 + 0.55 * glowAmt),
        segments: 14,
      });
    });
  });

  // ---- 5. Luminous growth trail glints trailing behind the extending antler tips (buoyant negative gravity).
  const tipCount = Math.max(6, Math.round((8 + 14 * glowAmt) * n));
  const tipEmit = Math.min(0.42, Math.max(0.18, 0.38 / speed));
  const tipLifeMax = Math.min(0.4, 1.04 - (0.08 + tipEmit));
  const [tipLX, tipLY] = beamPoint(-1, 0.82);
  const [tipRX, tipRY] = beamPoint(1, 0.82);

  fx.sprites({
    name: 'tipTrails',
    sprite: 'spark',
    at: 0.08,
    emit: tipEmit,
    count: tipCount,
    life: [Math.max(0.16, tipLifeMax * 0.5), tipLifeMax],
    from: { shape: 'line', from: [tipLX * 0.95, tipLY * 0.72], to: [tipRX * 0.95, tipRY * 0.96] },
    dir: Math.PI * 0.5,
    spread: 1.5,
    speed: calm ? [0.45, 1.05] : [0.85, 1.95],
    gravity: -1.15,
    drag: 2.15,
    size: pix ? [0.042, 0.078] : [0.055 * (0.75 + 0.32 * glowAmt), 0.105 * (0.75 + 0.32 * glowAmt)],
    aspect: pix ? [1, 1.2] : [1.8, 3.2],
    sizeOver: keys([0, 0.45], [0.2, 1], [0.72, 0.65], [1, 0]),
    alphaOver: pix ? undefined : fade(0.08, 0.32),
    color: own('tipTrails') ? ['primary', 'secondary'] : [hot('tipTrails'), 'accent', 'primary'],
    glow: 0.92 * Math.min(1.4, 0.55 + 0.55 * glowAmt),
  });

  // ---- 6. Frost-rime motes gathering around the upper crown tips and slowly settling under gravity.
  if (fx.p.frostMotes >= 1) {
    const moteCount = Math.round(fx.p.frostMotes * n);
    const moteAt = Math.min(0.34, browAt + 0.05);
    const moteEmit = Math.min(0.34, Math.max(0.14, 0.7 - moteAt));
    fx.sprites({
      name: 'frostMotes',
      sprite: 'mote',
      at: moteAt,
      emit: moteEmit,
      count: moteCount,
      life: [0.2, Math.min(0.36, 1.06 - (moteAt + moteEmit))],
      from: { shape: 'box', w: Math.max(0.7, (tipRX - tipLX) * 1.15), h: 0.45 * reach * k, at: [0, pedY + 0.88 * reach * k] },
      dir: -Math.PI * 0.5,
      spread: 2.2,
      speed: calm ? [0.25, 0.6] : [0.45, 1.05],
      gravity: 1.55,
      drag: 1.9,
      size: pix ? [0.048, 0.082] : [0.058, 0.108],
      sizeOver: keys([0, 0.35], [0.24, 1], [0.72, 0.78], [1, 0]),
      alphaOver: pix ? undefined : fade(0.1, 0.3),
      wobble: { amp: calm ? 0.04 : 0.16, freq: 2.1 },
      color: own('frostMotes') ? ['primary', 'secondary'] : ['accent', 'primary'],
      glow: 0.78,
    });
  }

  // ---- 7. Fine shed velvet and frost slivers flaking downward off the growing beams under positive gravity.
  const flakeCount = Math.max(3, Math.round(fx.p.velvetFlakes * n));
  const flakeAt = Math.min(0.3, browAt);
  const flakeEmit = Math.min(0.34, Math.max(0.14, 0.68 - flakeAt));
  fx.sprites({
    name: 'velvetFlakes',
    sprite: 'shard',
    at: flakeAt,
    emit: flakeEmit,
    count: flakeCount,
    life: [0.2, Math.min(0.36, 1.06 - (flakeAt + flakeEmit))],
    from: { shape: 'line', from: [tipLX * 0.86, pedY + 0.46 * reach * k], to: [tipRX * 0.86, pedY + 0.46 * reach * k] },
    dir: -Math.PI * 0.5,
    spread: 1.35,
    speed: calm ? [0.45, 1.0] : [0.85, 1.75],
    gravity: 4.8,
    drag: 1.45,
    size: pix ? [0.052, 0.088] : [0.064, 0.116],
    aspect: pix ? [1, 1.2] : [1.3, 2.2],
    rot: [0, Math.PI * 2],
    spin: calm ? [-1.5, 1.5] : [-4.8, 4.8],
    sizeOver: keys([0, 0.48], [0.18, 1], [0.75, 0.8], [1, 0]),
    alphaOver: pix ? undefined : fade(0.06, 0.25),
    color: own('velvetFlakes') ? ['primary', 'secondary'] : ['secondary', 'primary'],
    glow: 0.44,
  });

  // ---- 8. Crown glow light, subtle swell feel, and crystalline antler-growth chimes.
  fx.light({
    name: 'light',
    at: 0.04,
    dur: 0.9,
    pos: [0, pedY + 0.52 * reach * k],
    color: 'accent',
    intensity: (u) => {
      const swell = ease.outCubic(Math.min(1, u / Math.max(0.2, beamGrowFrac)));
      const fadeOut = u > 0.75 ? 1 - (u - 0.75) / 0.25 : 1;
      return (0.2 + 1.15 * swell) * glowAmt * Math.max(0, fadeOut);
    },
    radius: (1.5 + reach * 1.15) * k,
  });

  fx.feel({ at: 0.08, shake: 0.08, zoom: 0.025 });
  fx.sound('rise', { at: 0.04, pitch: 0.85 + 0.18 * speed, volume: 0.56 });
  fx.sound('sparkle', { at: browAt, pitch: 1.08, volume: 0.52 });
  fx.sound('sparkle', { at: crownAt, pitch: 1.32, volume: 0.48 });
}

export default defineEffect({
  id: 'ambient.stag-antler-branching-growth',
  title: 'Stag Antler Branching Growth',
  category: 'ambient',
  kind: 'growth',
  objects: ['stagHead'],
  source: 'stag-antler-branching-growth/hartwood-bare-silhouette-first-tine',
  use: 'A bare stag silhouette grows a symmetrical branching crown of antler tines with luminous growing tips, settling frost motes and falling velvet flakes.',
  find: {
    en: ['stag antlers', 'antler growth', 'branching antlers', 'deer silhouette', 'frost crown', 'forest spirit', 'tine growth', 'hartwood'],
    zh: ['鹿角生长', '分枝鹿角', '雄鹿剪影', '霜冠鹿角', '森林鹿灵', '鹿角绽放'],
  },
  events: ['spawn', 'levelup', 'ui.ready'],
  timing: 'once',
  duration: DURATION,
  extent: 2.25,
  // At max params (tineReach 2.35, crownSpread 1.55, headSize 1.48), stag silhouette and full branching antler crown
  // stay within 4.05 units of center [0, 0.22].
  extentMax: 4.05,
  center: [0, 0.22],
  elemental: true,
  params: {
    tineReach: { default: 1.55, min: 0.85, max: 2.35, about: 'How far the branching antler beams and crown tines extend from the stag brow, in units.' },
    growthSpeed: { default: 1, min: 0.55, max: 1.85, about: 'How quickly the first tines push out and fork into a full antler crown.' },
    trailGlow: { default: 0.9, min: 0.2, max: 1.6, about: 'Brightness of the luminous growth trail behind each extending antler tip and crown halo.' },
    tineThickness: { default: 0.155, min: 0.08, max: 0.24, about: 'Thickness of the main antler beams and branching forks, in units.' },
    crownSpread: { default: 1, min: 0.55, max: 1.55, about: 'Lateral spread width of the symmetrical antler crown as the beams sweep outward.' },
    headSize: { default: 1.04, min: 0.62, max: 1.48, about: 'Scale of the bare stag head silhouette from which the antlers grow, in units.' },
    frostMotes: { default: 16, min: 0, max: 36, about: 'Drifting frost-rime motes gathering around the fresh antler tips; 0 for none.' },
    velvetFlakes: { default: 12, min: 4, max: 28, about: 'Fine shed velvet and frost slivers falling from the extending antler beams.' },
  },
  variants: {
    hoarfrostCrown: {
      about: 'A winter dawn hoarfrost crown: glacial blue-and-silver antlers sweeping wide with dense drifting frost motes.',
      colors: ['#a8e6ff', '#28445e', '#dff7ff', '#ffffff'],
      params: { tineReach: 1.78, crownSpread: 1.18, frostMotes: 34, trailGlow: 1.35 },
    },
    emberHart: {
      about: 'An autumn wildfire spirit hart: blazing gold-and-scarlet antlers surging fast with thick beams and heavy falling embers.',
      colors: ['#ff9f38', '#4d2318', '#ff4733', '#fff7db'],
      speed: 1.25,
      params: { growthSpeed: 1.65, tineThickness: 0.22, velvetFlakes: 26 },
    },
    youngSpike: {
      about: 'A first-year woodland fawn spike: muted moss-and-walnut silhouette growing compact narrow tines with no frost motes.',
      colors: ['#90c47a', '#4f3a29', '#d6f0a8', '#f7ffeb'],
      speed: 0.82,
      params: { tineReach: 0.95, crownSpread: 0.62, headSize: 0.78, frostMotes: 0 },
    },
    spiritCrown: {
      about: 'A floating spectral antler crown with the stag silhouette hidden: wide moonlit violet-silver branches glowing brightly.',
      colors: ['#d4b8ff', '#3a2a66', '#8ce8ff', '#faf5ff'],
      params: { tineReach: 1.75, trailGlow: 1.5, crownSpread: 1.18 },
      parts: { stagHead: { off: true } },
    },
    goldBranchDrawing: {
      about: 'Luminous golden branching lines drawing smoothly outward with fine calligraphic strokes and soft gold dust.',
      colors: ['#ffd700', '#d4931a', '#ffea75', '#fff8cc'],
      glow: 1.65,
      speed: 0.9,
      params: { tineReach: 1.58, growthSpeed: 0.82, trailGlow: 1.45, tineThickness: 0.125, crownSpread: 1.08, frostMotes: 12 },
      parts: {
        stagHead: { off: true },
        velvetFlakes: { off: true },
        tipTrails: { off: true },
        crownForks: { brightness: 1.18 },
        frostMotes: { size: 0.52, brightness: 1.15 },
      },
    },
    blueSpikes: {
      about: 'Four glowing blue spikes grow in staggered pairs and brighten to ice blue at the tips.',
      colors: ['#149bff', '#1538ce', '#195aff', '#a4f6ff'],
      glow: 1.85,
      params: { tineReach: 1.9, growthSpeed: 0.86, trailGlow: 1.55, tineThickness: 0.24, crownSpread: 0.55, headSize: 0.62, frostMotes: 0 },
      parts: {
        stagHead: { off: true },
        mainBeams: { off: true },
        crownForks: { off: true },
        velvetFlakes: { off: true },
        tipTrails: { off: true },
        browTines: { size: 1.55 },
      },
    },
    hatchlingSpikes: {
      about: 'Two pairs of short golden spikes with ivory tips sprout over a hatchling sprite’s brow in a flicker of sparks.',
      colors: ['#ffad24', '#f47e26', '#8f3019', '#fffad1'],
      scale: 1.55,
      density: 0.55,
      glow: 1.18,
      params: { tineReach: 0.95, crownSpread: 0.59, headSize: 0.64, growthSpeed: 1.12, tineThickness: 0.24, trailGlow: 0.98, frostMotes: 0 },
      parts: {
        stagHead: { off: true },
        mainBeams: { off: true },
        crownForks: { off: true },
        velvetFlakes: { off: true },
        browTines: { size: 1.25 },
        tipTrails: { size: 0.66 },
      },
    },
    coralTips: {
      about: 'Branching reef coral stalks growing upward as their upper forks and tips glow progressively brighter.',
      colors: ['#d95448', '#ff7a66', '#ff9c7a', '#ffd9c4'],
      glow: 1.6,
      speed: 0.85,
      params: { tineReach: 1.45, growthSpeed: 0.85, trailGlow: 1.55, tineThickness: 0.22, crownSpread: 1.06, frostMotes: 18 },
      parts: {
        stagHead: { off: true },
        velvetFlakes: { off: true },
        tipTrails: { off: true },
        mainBeams: { brightness: 0.88 },
        browTines: { brightness: 1.12 },
        crownForks: { brightness: 1.32 },
        frostMotes: { size: 0.65, brightness: 1.25 },
      },
    },
  },
  build(fx) {
    buildStagAntlers(fx, false);
  },
  reduced(fx) {
    buildStagAntlers(fx, true);
  },
});
