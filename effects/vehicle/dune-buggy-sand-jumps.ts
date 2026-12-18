import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { duneCrestLip } from '../../shapes/vehicle-dune-buggy-sand-jumps.ts';

type Param =
  | 'launchHeight'
  | 'lipSpill'
  | 'sandDensity'
  | 'fanSpread'
  | 'curlReach'
  | 'sheetWidth'
  | 'plumeSize'
  | 'sunGlints';

/**
 * Knobbly crest lip launch. `calm` is the reduced-motion version: the dune crest still peels a curling sand fan and
 * sunlit dust plumes off the lip, but with unhurried arcs, no abrupt glare and no camera shake.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const H = fx.p.launchHeight;
  const spill = fx.p.lipSpill;
  const density = fx.p.sandDensity * fx.intensity;
  const spread = fx.p.fanSpread;
  const reach = fx.p.curlReach;
  const sheetW = fx.p.sheetWidth;
  const plume = fx.p.plumeSize;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);
  const arcScale = Math.sqrt((H / 1.85 + reach / 2.2) * 0.5);
  // Keep puffs proportional on flat themes, whose `chunk` enlarges small marks so they read.
  const puffScale = (plume * (0.88 + 0.14 * k)) / Math.sqrt(fx.look.chunk);

  // When a game recolours one part on its own, paint its hot highlight with `primary` so a single colour given to
  // that part never washes out to white (or dark ink on a light backdrop).
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // ---- 1. Crest lip bite & lee spill: the pale dune ridge shears under the knobbly tyres and slumps away cleanly.
  const lipDur = calm ? 0.62 : 0.52;
  // Open strong at frame 0 so the dune crest silhouette reads immediately, then slump/shrink away with zero ghosting.
  const lipScale = flat
    ? keys([0, 0.78], [0.14, 1], [0.68, 0.94], [0.9, 0.3], [1, 0])
    : keys([0, 0.8], [0.14, 1], [0.72, 0.94], [1, 0.68]);
  const lipAlpha = flat ? 1 : keys([0, 0.85], [0.12, 1], [0.66, 0.92], [1, 0]);
  const lipW = 1.32 * spill * k;
  const lipH = 1.02 * spill * k;

  fx.shape(duneCrestLip, {
    name: 'crestLip',
    dur: lipDur,
    pos: [-0.14 * spill, -0.06 * spill],
    size: [(u) => lipW * lipScale(u), (u) => lipH * lipScale(u)],
    color: 'primary',
    color2: 'secondary',
    color3: hot('crestLip'),
    alpha: lipAlpha,
    glow: soft ? 0.45 : 0,
    p: {
      height: keys([0, 0.58], [0.18, 0.72], [0.7, 0.6], [1, 0.2]),
      curl: calm ? ramp(0.3, 0.75, ease.outCubic) : ramp(0.25, 1.0, ease.outCubic),
      bite: calm ? 0.45 : ramp(0.35, 0.88, ease.out),
      lugs: 4,
      slide: calm ? ramp(0, 0.3) : ramp(0, 0.9, ease.out),
      width: 0.78 + 0.45 * sheetW,
      bloom: soft ? 0.55 : 0,
    },
  });

  // Sun-kissed sand bounce glow right over the crest bite on soft themes.
  if (soft && !calm) {
    fx.shape(glow, {
      name: 'crestLip',
      dur: 0.24,
      pos: [0.05 * spill, 0.16 * spill],
      size: [1.1 * spill * k, 0.75 * spill * k],
      color: 'primary',
      color2: hot('crestLip'),
      alpha: keys([0, 0.25], [0.22, 0.62], [1, 0]),
      glow: 0.9,
      p: { power: 1.8 },
    });
  }

  // Low lee-side slip ribbon: loose sand sliding down the front slope of the crest as the tyres kick back.
  fx.ribbon({
    name: 'crestLip',
    at: 0.03,
    dur: calm ? 0.44 : 0.38,
    path: (s, u) => {
      const slide = 0.28 * spill * ease.outCubic(u);
      const x = -0.1 * spill + s * (1.05 * spill + slide);
      const y = 0.12 * spill - s * (0.48 * spill + 0.18 * spill * ease.in(u)) + Math.sin(s * Math.PI) * 0.08 * spill;
      return [x, y];
    },
    head: ramp(0.08, 1, ease.outCubic),
    tail: keys([0, 0], [0.35, 0], [0.95, 1], [1, 1]),
    width: keys([0, 0.12 * spill], [0.24, 0.24 * spill], [0.65, 0.14 * spill], [0.88, 0]),
    taper: (s) => Math.sin(s * Math.PI),
    color: own('crestLip') ? ['primary', 'secondary'] : ['primary', 'secondary'],
    alpha: flat ? 1 : fall(0.55),
    glow: soft ? 0.4 : 0,
    segments: 16,
  });

  // Cascading sand grains spilling straight down the lee face of the crest lip under gravity.
  fx.sprites({
    name: 'crestLip',
    sprite: 'mote',
    at: 0.02,
    count: Math.max(6, Math.round(14 * spill * density)),
    emit: calm ? 0.14 : 0.1,
    life: [0.36, 0.64],
    from: { shape: 'line', from: [-0.46 * spill, -0.08], to: [0.42 * spill, 0.1] },
    dir: -0.2,
    spread: 1.15,
    speed: calm ? [0.8 * spill, 1.7 * spill] : [1.3 * spill, 2.8 * spill],
    gravity: 8.4,
    drag: 1.55,
    size: [0.06, 0.115],
    sizeOver: keys([0, 0.6], [0.18, 1], [0.76, 0.78], [1, 0]),
    alphaOver: flat ? undefined : fade(0.06, 0.3),
    color: own('crestLip') ? ['primary', 'secondary'] : ['primary', 'secondary', 'secondary'],
    glow: soft ? 0.5 : 0,
  });

  // ---- 2. Curling sand sheet: two fanning ribbons peeling off the crest lip and dissolving cleanly into spray.
  const sheetDur = calm ? 0.64 : 0.56;
  // Upper main breaking wave: launches off the lip, arches high to the apex and curls over downward as it breaks.
  const mainPath = (s: number, u: number): [number, number] => {
    const drive = calm ? 0.08 * ease.out(u) : 0.18 * ease.outCubic(u);
    const tip = Math.max(0, s - 0.55) / 0.45;
    const x = -0.34 + reach * (s * (0.92 + drive) - 0.14 * tip * tip * (0.25 + 0.75 * u));
    const arch = Math.sin(s * Math.PI * 0.76);
    const curlDown = 0.44 * tip * tip * (0.35 + 0.65 * ease.in(u));
    const y = -0.02 + H * (arch * (0.88 + 0.14 * ease.out(u)) - curlDown);
    return [x, y];
  };
  // Lower outer fan veil: peels wider and lower behind the upper sheet for a layered rooster-tail wave.
  const fanPath = (s: number, u: number): [number, number] => {
    const drive = calm ? 0.06 * ease.out(u) : 0.16 * ease.outCubic(u);
    const tip = Math.max(0, s - 0.5) / 0.5;
    const x = -0.44 + reach * 1.04 * (s * (0.88 + drive));
    const arch = Math.sin(s * Math.PI * 0.84);
    const drop = 0.36 * tip * tip * (0.3 + 0.7 * ease.in(u));
    const y = -0.14 + H * 0.68 * (arch * (0.84 + 0.14 * ease.out(u)) - drop);
    return [x, y];
  };

  const sheetHead = ramp(0.06, 1, calm ? ease.outCubic : ease.outQuint);
  const sheetTail = keys([0, 0], [0.24, 0], [0.84, 1], [1, 1]);
  // Pinch width smoothly to 0 before the tail closes so the curling sheet breaks into grains with zero floating slivers.
  const mainWidth = keys([0, sheetW * 0.35], [0.16, sheetW], [0.52, sheetW * 0.74], [0.8, 0]);
  const fanWidth = keys([0, sheetW * 0.24], [0.18, sheetW * 0.64], [0.5, sheetW * 0.46], [0.78, 0]);
  const fanTaper = (s: number): number => Math.sin(s * Math.PI * 0.92) * (0.45 + 0.55 * (1 - s * 0.38));

  fx.ribbon({
    name: 'sandSheet',
    at: 0.01,
    dur: sheetDur,
    path: mainPath,
    head: sheetHead,
    tail: sheetTail,
    width: mainWidth,
    taper: fanTaper,
    color: own('sandSheet') ? ['secondary', 'primary', 'primary'] : ['secondary', 'primary', 'core'],
    alpha: flat ? 1 : fall(0.72),
    glow: soft ? 0.6 : 0,
    segments: 30,
  });

  // Sun-lit outer fan ribbon curling across the rooster-tail wake.
  fx.ribbon({
    name: 'sandSheet',
    at: 0.03,
    dur: sheetDur * 0.94,
    path: fanPath,
    head: sheetHead,
    tail: keys([0, 0], [0.26, 0], [0.82, 1], [1, 1]),
    width: fanWidth,
    taper: fanTaper,
    color: own('sandSheet') ? ['primary', 'secondary'] : ['accent', 'accent', 'core'],
    alpha: flat ? 1 : fall(0.7),
    glow: soft ? 0.82 : 0,
    segments: 28,
  });

  // ---- 3. Sand grains & knobbly clods: fanning skyward off the tyres, breaking off the apex and raining down.
  const launchAngle = Math.atan2(H * 1.12, reach * 0.88);
  const grainSpeed = (calm ? 2.8 : 4.8) * arcScale;
  const clodCount = Math.max(8, Math.round(18 * density));
  const grainCount = Math.max(14, Math.round(32 * density));
  const apexCount = Math.max(8, Math.round(18 * density));

  // Heavy knobbly sand clods kicked off the tread lugs, arcing high and dropping hard under gravity.
  fx.sprites({
    name: 'sandGrains',
    sprite: 'shard',
    at: 0.01,
    count: clodCount,
    emit: calm ? 0.16 : 0.12,
    life: [0.46, 0.8],
    from: { shape: 'line', from: [-0.42 * spill, -0.02], to: [0.26 * spill, 0.18] },
    dir: launchAngle,
    spread: spread * 0.88,
    speed: [grainSpeed * 0.56, grainSpeed * 1.04],
    gravity: calm ? 5.6 : 10.6,
    drag: 1.25,
    size: pix ? [0.075, 0.125] : [0.072, 0.132],
    aspect: [1.1, 1.85],
    rot: [0, 6.28],
    spin: [-5.5, 5.5],
    sizeOver: keys([0, 0.78], [0.16, 1], [0.76, 0.82], [1, 0]),
    alphaOver: flat ? undefined : fade(0.05, 0.25),
    color: own('sandGrains') ? ['primary', 'secondary'] : ['secondary', 'primary'],
    glow: soft ? 0.45 : 0,
  });

  // Fast streaking fan of fine sand grains fanning into the sunlight and curving downward.
  fx.sprites({
    name: 'sandGrains',
    sprite: 'spark',
    at: 0.02,
    count: grainCount,
    emit: calm ? 0.18 : 0.14,
    life: [0.42, 0.76],
    from: { shape: 'line', from: [-0.32 * spill, 0.04], to: [0.34 * spill, 0.24] },
    dir: launchAngle + 0.06,
    spread,
    speed: [grainSpeed * 0.68, grainSpeed * 1.24],
    gravity: calm ? 4.8 : 9.0,
    drag: 1.65,
    size: [0.058, 0.095],
    aspect: pix ? [1.2, 1.8] : [2.2, 3.8],
    rot: 'velocity',
    sizeOver: keys([0, 0.55], [0.16, 1], [0.74, 0.74], [1, 0]),
    alphaOver: flat ? undefined : fade(0.06, 0.32),
    color: own('sandGrains') ? ['primary', 'secondary'] : ['core', 'accent', 'primary'],
    glow: soft ? 0.85 : 0,
  });

  // Breaking-crest shower: fine sand raining off the curling sheet apex as the ribbon dissolves.
  fx.sprites({
    name: 'sandGrains',
    sprite: 'mote',
    at: 0.12,
    count: apexCount,
    emit: calm ? 0.22 : 0.18,
    life: [0.42, 0.72],
    from: { shape: 'line', from: [0.15 * reach, 0.36 * H], to: [0.85 * reach, 0.82 * H] },
    dir: 0.15,
    spread: spread * 1.1,
    speed: [grainSpeed * 0.22, grainSpeed * 0.56],
    gravity: calm ? 4.4 : 8.2,
    drag: 1.35,
    size: [0.055, 0.098],
    sizeOver: keys([0, 0.5], [0.18, 1], [0.74, 0.76], [1, 0]),
    alphaOver: flat ? undefined : fade(0.08, 0.34),
    color: own('sandGrains') ? ['primary', 'secondary'] : ['accent', 'primary', 'secondary'],
    glow: soft ? 0.65 : 0,
  });

  // ---- 4. Sun-lit dust plumes: launched right off the crest lip so they billow, arc over and settle cleanly.
  const plumeCount = Math.max(6, Math.round(12 * density));
  const crownCount = Math.max(5, Math.round(9 * density));
  const puffSizeOver = flat
    ? keys([0, 0.28], [0.22, 1], [0.72, 0.84], [1, 0])
    : keys([0, 0.4], [0.26, 1.08], [0.84, 1.38], [1, 0.9]);
  const puffAlphaOver = flat ? undefined : fade(0.14, 0.42);
  const plumeSpeed = (calm ? 1.5 : 2.9) * arcScale;

  // Main billowing dust cloud launching off the crest and curving down as it settles.
  fx.sprites({
    name: 'dustPlumes',
    sprite: 'puff',
    at: 0.04,
    count: plumeCount,
    emit: calm ? 0.2 : 0.16,
    life: [0.54, 0.86],
    from: { shape: 'box', w: 0.65 * spill, h: 0.35 * spill, at: [-0.12 * spill, 0.08] },
    dir: launchAngle - 0.06,
    spread: 0.78,
    speed: [plumeSpeed * 0.55, plumeSpeed * 1.15],
    gravity: calm ? 1.9 : 3.4,
    drag: 1.65,
    size: [0.24 * puffScale, 0.46 * puffScale],
    sizeOver: puffSizeOver,
    rot: [0, 6.28],
    spin: [-0.9, 0.9],
    wobble: { amp: 0.11, freq: 1.35 },
    color: own('dustPlumes') ? ['primary', 'secondary'] : ['primary', 'primary', 'secondary'],
    alpha: flat ? 1 : 0.82,
    alphaOver: puffAlphaOver,
    glow: soft ? 0.35 : 0,
  });

  // Lighter sun-lit dust wisps riding higher along the arc and mingling with the crest plume.
  fx.sprites({
    name: 'dustPlumes',
    sprite: 'puff',
    at: 0.07,
    count: crownCount,
    emit: calm ? 0.2 : 0.16,
    life: [0.5, 0.82],
    from: { shape: 'box', w: 0.7 * spill, h: 0.38 * spill, at: [0.12 * reach, 0.22 * H] },
    dir: launchAngle + 0.06,
    spread: 0.92,
    speed: [plumeSpeed * 0.62, plumeSpeed * 1.25],
    gravity: calm ? 1.6 : 2.8,
    drag: 1.85,
    size: [0.18 * puffScale, 0.35 * puffScale],
    sizeOver: puffSizeOver,
    rot: [0, 6.28],
    spin: [-1.1, 1.1],
    wobble: { amp: 0.13, freq: 1.55 },
    color: own('dustPlumes') ? ['primary', 'secondary'] : ['accent', 'primary', 'secondary'],
    alpha: flat ? 1 : 0.74,
    alphaOver: puffAlphaOver,
    glow: soft ? 0.6 : 0,
  });

  // ---- 5. Sun glints: crisp sparkles catching sunlight on airborne grit near the jump apex.
  if (fx.p.sunGlints >= 1) {
    fx.sprites({
      name: 'sunGlints',
      sprite: 'flare',
      at: 0.07,
      count: Math.round(fx.p.sunGlints * fx.intensity),
      emit: calm ? 0.22 : 0.18,
      life: [0.34, 0.62],
      from: { shape: 'line', from: [-0.05, 0.22 * H], to: [0.82 * reach, 0.88 * H] },
      dir: launchAngle + 0.18,
      spread: 1.45,
      speed: calm ? [0.5 * arcScale, 1.2 * arcScale] : [0.85 * arcScale, 2.0 * arcScale],
      gravity: 2.6,
      drag: 2.0,
      size: soft ? [0.1, 0.18] : [0.07, 0.12],
      sizeOver: keys([0, 0.2], [0.24, 1], [0.72, 0.78], [1, 0]),
      alphaOver: flat ? undefined : fade(0.12, 0.3),
      color: own('sunGlints') ? ['primary', 'secondary'] : ['core', 'accent'],
      glow: soft ? 1 : 0.4,
    });
  }

  // ---- 6. Sunlit bounce light, camera punch and layered sand-launch audio.
  fx.light({
    name: 'sunLight',
    dur: 0.56,
    pos: [0.35 * reach, 0.42 * H],
    color: 'primary',
    intensity: keys([0, 0], [0.16, calm ? 1.0 : 1.6], [1, 0]),
    radius: 4.4 * k,
  });

  fx.feel(calm ? { hitstop: 24 } : { shake: 0.22, hitstop: 24 });
  fx.sound('hit', { volume: 0.55 });
  fx.sound('whoosh', { at: 0.04, volume: 0.85 });
  fx.sound('sweep', { at: 0.1, volume: 0.6 });
}

export default defineEffect({
  id: 'vehicle.dune-buggy-sand-jumps',
  title: 'Dune Buggy Sand Jumps',
  category: 'vehicle',
  kind: 'grains',
  objects: ['crestLip'],
  use: 'A dune buggy bites a pale dune crest lip and launches skyward, peeling a curling fan of sand grains and sun-lit dust plumes. Place it at the crest lip pointing along the jump.',
  find: {
    en: ['dune buggy jump', 'sand jump', 'crest launch', 'rooster tail', 'sand spray', 'desert jump', 'off-road dust', 'dune lip'],
    zh: ['沙丘越野车飞跃', '沙坡起跳', '扬沙', '沙尘飞溅', '沙漠跳跃'],
  },
  events: ['jump', 'dash'],
  timing: 'once',
  duration: 1.15,
  extent: 2.25,
  center: [0.5, 0.48],
  extentMax: 4.4,
  elemental: true,
  source: 'dune-buggy-sand-jumps/knobbly-crest-lip-launch',
  params: {
    launchHeight: {
      default: 1.85,
      min: 0.9,
      max: 2.75,
      about: 'How high the curling sand sheet and airborne dust plumes climb off the dune crest, in units.',
    },
    lipSpill: {
      default: 1.0,
      min: 0.45,
      max: 1.7,
      about: 'Scale of the shearing dune crest lip, lee sand slide and grains cascading off the edge.',
    },
    sandDensity: {
      default: 1.0,
      min: 0.4,
      max: 2.0,
      about: 'Multiplier on how many sand grains, knobbly clods and billowing dust puffs peel off the crest.',
    },
    fanSpread: {
      default: 0.95,
      min: 0.35,
      max: 1.7,
      about: 'Angular spread of the flying sand grain cone in radians: 0.35 is a tight jet, 1.7 a broad curtain.',
    },
    curlReach: {
      default: 2.2,
      min: 1.1,
      max: 3.1,
      about: 'Forward reach of the peeling sand fan and launch arc in units.',
    },
    sheetWidth: {
      default: 0.58,
      min: 0.2,
      max: 0.95,
      about: 'Thickness of the curling sand veil ribbon at its crest, in units.',
    },
    plumeSize: {
      default: 1.0,
      min: 0.5,
      max: 1.65,
      about: 'Scale of the sun-lit billowing dust plumes trailing behind the wheels.',
    },
    sunGlints: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Number of sunlit sparkles glinting off airborne grit near the jump apex; 0 for none.',
    },
  },
  variants: {
    duskErg: {
      about: 'A towering amber-and-violet dusk erg launch with a thick curling sand wave and heavy lingering plumes.',
      colors: ['#ff9e3d', '#8c3b6b', '#ffd875'],
      speed: 0.85,
      params: { launchHeight: 2.4, curlReach: 2.8, sheetWidth: 0.82, plumeSize: 1.4, sandDensity: 1.4 },
    },
    clayWadi: {
      about: 'A snappy red-clay bank hop: low, fast and tight with heavy clods and no sunlit glints.',
      colors: ['#d95a36', '#7a2c1c', '#f5b87a'],
      speed: 1.28,
      shake: 1.4,
      params: { launchHeight: 1.2, lipSpill: 0.7, fanSpread: 0.5, curlReach: 1.5, plumeSize: 0.65, sunGlints: 0 },
      parts: { sunGlints: { off: true } },
    },
    saltFlat: {
      about: 'A blinding high-speed salt-crust spray: wide crystalline fan packed with glints and no dust cloud.',
      colors: ['#9ee8ff', '#4589c4', '#ffffff'],
      speed: 1.18,
      params: { sandDensity: 1.7, fanSpread: 1.5, sheetWidth: 0.28, sunGlints: 22 },
      parts: { dustPlumes: { off: true } },
    },
    moonlit: {
      about: 'A cool silver-indigo night jump with slow hang-time, wide crest spill and headlamp-lit sparkles.',
      colors: ['#7aa8ff', '#2b3e82', '#d8f0ff'],
      speed: 0.74,
      params: { launchHeight: 2.2, lipSpill: 1.35, sunGlints: 20, sheetWidth: 0.36 },
    },
    whiteGrainArc: {
      about: 'A narrow sprinkle of white grains arcs forward and falls in scattered flecks.',
      colors: ['#ffffff', '#9aa8bb', '#f5f8ff'],
      speed: 0.85,
      shake: 0,
      glow: 0.4,
      scale: 1.3,
      params: { launchHeight: 1.28, curlReach: 1.8, lipSpill: 0.78, fanSpread: 0.62, sandDensity: 1.55, sunGlints: 0 },
      parts: {
        crestLip: { off: true },
        sandSheet: { off: true },
        sandGrains: { size: 0.8 },
        dustPlumes: { off: true },
        sunGlints: { off: true },
        sunLight: { off: true },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
