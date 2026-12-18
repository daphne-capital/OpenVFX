import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { cloakSleeveFlare, featherFanBurst } from '../../shapes/nature-crow-feather-burst-cloak.ts';

type Params =
  | 'featherCount'
  | 'burstForce'
  | 'sleeveWidth'
  | 'fanSpread'
  | 'featherSize'
  | 'driftCount'
  | 'sheenGlints'
  | 'ribbonWidth';

function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const fCount = Math.round(fx.p.featherCount);
  const force = fx.p.burstForce;
  const sleeveW = fx.p.sleeveWidth;
  const spread = fx.p.fanSpread;
  const fSize = fx.p.featherSize;
  const driftN = Math.round(fx.p.driftCount);
  const glintN = Math.round(fx.p.sheenGlints);
  const ribW = fx.p.ribbonWidth;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // Anchor the draped spell-caster bell sleeve on the left so the feather cloud explodes across centre and +x.
  const cuffX = -0.74 * sleeveW;
  const mouthX = cuffX + 0.30 * sleeveW;
  const mouthY = -0.10 * sleeveW;

  // 1. Flaring draped bell sleeve cuff opening wide as the caster flicks their arm.
  fx.shape(cloakSleeveFlare, {
    name: 'sleeveFlare',
    at: 0,
    dur: calm ? 0.48 : 0.54,
    pos: [cuffX, 0.08],
    size: 1.18 * sleeveW,
    color: 'primary',
    color2: own('sleeveFlare') ? 'primary' : 'secondary',
    color3: own('sleeveFlare') ? 'primary' : 'accent',
    glow: soft ? 0.34 : 0,
    alpha: flat ? 1 : keys([0, 0.25], [0.12, 1], [0.76, 0.92], [1, 0]),
    p: {
      open: keys([0, 0.22], [0.22, 1], [0.64, 0.92], [0.94, 0]),
      sheen: calm ? 0.55 : ramp(0.15, 0.95, ease.out),
    },
  });

  fx.light({
    name: 'sleeveFlare',
    at: 0.02,
    dur: 0.52,
    pos: [mouthX, mouthY],
    color: own('sleeveFlare') ? 'primary' : 'accent',
    intensity: keys([0, 0.2], [0.22, 1.5 * k], [0.65, 0.45 * k], [1, 0]),
    radius: 2.4 * (0.6 + 0.4 * force),
  });

  // 2. Overlapping radial fan of glossy crow feathers bursting out of the flared sleeve mouth.
  const fanSize = 1.48 * (0.58 + 0.42 * force) * (0.78 + 0.22 * sleeveW);
  fx.shape(featherFanBurst, {
    name: 'plumeFan',
    at: 0.03,
    dur: calm ? 0.46 : 0.52,
    pos: [mouthX + 0.32 * fanSize, mouthY + 0.04],
    size: fanSize,
    color: 'primary',
    color2: own('plumeFan') ? 'primary' : 'secondary',
    color3: own('plumeFan') ? 'primary' : 'accent',
    glow: soft ? 0.38 : 0,
    alpha: flat ? 1 : keys([0, 0.2], [0.14, 1], [0.68, 0.9], [1, 0]),
    p: {
      reach: keys([0, 0.14], [0.28, 0.80], [0.72, 0.78], [0.95, 0.05], [1, 0]),
      spread,
      open: keys([0, 0.35], [0.18, 1], [0.66, 0.88], [0.94, 0]),
      sheen: calm ? 0.5 : ramp(0.1, 0.95, ease.outCubic),
    },
  });

  // 3. Twin cloak-wind gust ribbons arcing wide out of the flared sleeve across the floor.
  const ribReach = 1.85 * (0.55 + 0.45 * force);
  const ribDur = calm ? 0.50 : 0.58;
  const head = ramp(0, 1, ease.outCubic);
  const tail = keys([0, 0], [0.28, 0], [0.96, 1]);
  const upperArc = (s: number, u: number): [number, number] => {
    const a = (0.42 * spread) * (0.35 + 0.65 * s);
    const r = (0.12 + 0.98 * s) * ribReach;
    const flutter = calm ? 0 : Math.sin(s * Math.PI * 2 - u * 5) * 0.065 * force;
    return [mouthX + Math.cos(a) * r, mouthY + 0.10 + Math.sin(a) * r * 0.72 + flutter - 0.22 * s * s];
  };
  const lowerArc = (s: number, u: number): [number, number] => {
    const a = (-0.38 * spread) * (0.35 + 0.65 * s);
    const r = (0.12 + 0.95 * s) * ribReach;
    const flutter = calm ? 0 : Math.cos(s * Math.PI * 2 - u * 4.5) * 0.055 * force;
    return [mouthX + Math.cos(a) * r, mouthY - 0.04 + Math.sin(a) * r * 0.68 + flutter - 0.16 * s * s];
  };

  fx.ribbon({
    name: 'windRibbons',
    at: 0.04,
    dur: ribDur,
    path: upperArc,
    head,
    tail,
    width: keys([0, ribW * 1.15], [0.32, ribW * 1.5], [0.88, 0]),
    color: own('windRibbons')
      ? ['primary', 'primary']
      : soft
        ? ['secondary', 'primary', 'accent']
        : ['primary', 'accent'],
    alpha: flat ? 1 : fall(0.7, ease.out),
    glow: soft ? 0.65 : 0,
    segments: 26,
  });

  fx.ribbon({
    name: 'windRibbons',
    at: 0.07,
    dur: ribDur * 0.94,
    path: lowerArc,
    head,
    tail,
    width: keys([0, ribW * 1.0], [0.36, ribW * 1.32], [0.88, 0]),
    color: own('windRibbons')
      ? ['primary', 'primary']
      : soft
        ? ['accent', 'secondary', hot('windRibbons')]
        : ['secondary', 'accent'],
    alpha: flat ? 1 : fall(0.7, ease.out),
    glow: soft ? 0.55 : 0,
    segments: 26,
  });

  // 4. Main dense burst of glossy crow feathers fanning in a wide arc and dropping toward the floor (real gravity!).
  const mainCount = Math.max(4, Math.round(fCount * k * (calm ? 0.55 : 1)));
  fx.sprites({
    name: 'burstFeathers',
    at: 0.05,
    emit: 0.16,
    sprite: 'petal',
    count: mainCount,
    life: [0.44, 0.68],
    from: {
      shape: 'line',
      from: [mouthX, mouthY - 0.34 * sleeveW],
      to: [mouthX, mouthY + 0.30 * sleeveW],
    },
    dir: 0.14,
    spread,
    speed: calm ? [1.4 * force, 2.6 * force] : [2.4 * force, 4.9 * force],
    drag: 1.9,
    gravity: 2.25,
    spin: calm ? [-2, 2] : [-7.5, 7.5],
    size: [0.13 * fSize, 0.22 * fSize],
    aspect: [2.1, 3.2],
    sizeOver: keys([0, 0.7], [0.16, 1], [0.80, 0.88], [1, 0]),
    alphaOver: flat ? 1 : fall(0.58, ease.out),
    color: own('burstFeathers') ? ['primary'] : ['primary', 'accent', 'secondary'],
    glow: soft ? 0.52 : 0,
  });

  // 5. Late slow-drifting feathers fluttering gently downward across the wide arc after the main cloud lands.
  const lateCount = Math.round(driftN * k * (calm ? 0.5 : 1));
  if (lateCount > 0) {
    fx.sprites({
      name: 'driftFeathers',
      at: 0.22,
      emit: 0.20,
      sprite: 'petal',
      count: lateCount,
      life: [0.38, 0.50],
      from: {
        shape: 'line',
        from: [mouthX + 0.25 * force, 0.44],
        to: [mouthX + 1.45 * force, 0.28],
      },
      dir: -0.35,
      spread: 1.4,
      speed: calm ? [0.25, 0.6] : [0.45, 1.05],
      drag: 3.1,
      gravity: 1.05,
      wobble: calm ? undefined : { amp: 0.26, freq: 7 },
      spin: calm ? [-1.5, 1.5] : [-3.5, 3.5],
      size: [0.145 * fSize, 0.235 * fSize],
      aspect: [2.0, 3.0],
      sizeOver: keys([0, 0.5], [0.22, 1], [0.82, 0.78], [1, 0]),
      alphaOver: flat ? 1 : fall(0.55, ease.out),
      color: own('driftFeathers') ? ['primary'] : ['secondary', 'primary', 'accent'],
      glow: soft ? 0.50 : 0,
    });
  }

  // 6. Iridescent blue-teal sheen glints flashing off the tumbling feather barbs.
  const sparkCount = Math.round(glintN * k * (calm ? 0.45 : 1));
  if (sparkCount > 0) {
    fx.sprites({
      name: 'sheenGlints',
      at: 0.06,
      emit: 0.34,
      sprite: 'spark',
      count: sparkCount,
      life: [0.22, 0.38],
      from: { shape: 'disc', r: 0.48 * sleeveW, at: [mouthX + 0.45 * force, mouthY + 0.06] },
      dir: 0.08,
      spread: Math.min(2.6, spread * 1.15),
      speed: calm ? [0.8, 1.6] : [1.8 * force, 3.4 * force],
      drag: 2.6,
      gravity: -0.65,
      rot: 'velocity',
      size: [0.06 * Math.sqrt(fSize), 0.105 * Math.sqrt(fSize)],
      aspect: flat ? [1.2, 1.8] : [2.4, 4.0],
      sizeOver: keys([0, 0.85], [0.22, 1], [0.82, 0.25], [1, 0]),
      alphaOver: flat ? 1 : fall(0.4, ease.out),
      color: own('sheenGlints') ? ['primary'] : [hot('sheenGlints'), 'accent', 'primary'],
      glow: soft ? 0.95 : 0,
    });
  }

  // Tactile arm-flick shake and crisp cloth-snap + rustling plume sound cues.
  if (!calm) {
    fx.feel({ at: 0.04, shake: 0.11, zoom: 0.02 });
  }
  fx.sound('whoosh', { at: 0.02, pitch: 0.96, volume: 0.85 });
  fx.sound('sweep', { at: 0.09, pitch: 1.14, volume: 0.72 });
  fx.sound('sparkle', { at: 0.16, pitch: 1.05, volume: 0.55 });
}

export default defineEffect({
  id: 'nature.crow-feather-burst-cloak',
  title: 'Crow Feather Burst Cloak',
  category: 'nature',
  kind: 'spray',
  objects: ['sleeveFlare'],
  source: 'crow-feather-burst-cloak/crow-cloak-sleeve-burst',
  use: 'Play on a spell-caster or shapeshifter during a dodge, cloak flourish or crow-form cast: a flaring sleeve releases a wide fanning cloud of glossy feathers with slow late drifters.',
  find: {
    en: ['crow feathers', 'feather burst', 'cloak sleeve', 'raven plumes', 'shapeshifter', 'dark cloak', 'bird dash', 'plume scatter', 'witch cloak'],
    zh: ['乌鸦羽毛', '羽翼爆发', '斗篷袖口', '黑羽散落', '变形施法', '鸦羽披风'],
  },
  events: ['dash', 'spell.cast', 'teleport.out'],
  timing: 'once',
  duration: 0.94,
  extent: 2.15,
  extentMax: 3.8,
  elemental: true,
  params: {
    featherCount: {
      default: 26,
      min: 8,
      max: 52,
      about: 'Number of glossy crow feathers bursting from the flared sleeve in the main wide arc.',
    },
    burstForce: {
      default: 1,
      min: 0.45,
      max: 1.75,
      about: 'Launch speed and forward reach of the exploding feather cloud and cloak-wind ribbons.',
    },
    sleeveWidth: {
      default: 1,
      min: 0.55,
      max: 1.55,
      about: 'Scale and flare opening of the spell-caster bell sleeve cuff, in units.',
    },
    fanSpread: {
      default: 1.55,
      min: 0.7,
      max: 2.4,
      about: 'Angular width of the fanning feather plume and burst cone, in radians.',
    },
    featherSize: {
      default: 1,
      min: 0.6,
      max: 1.6,
      about: 'Size multiplier for both the bursting arc feathers and slow late-drifting plumes.',
    },
    driftCount: {
      default: 8,
      min: 0,
      max: 20,
      about: 'Number of late feathers that linger and flutter down slowly after the main burst settles; 0 for none.',
    },
    sheenGlints: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Iridescent glint sparks flashing off the glossy feather barbs during the burst; 0 for none.',
    },
    ribbonWidth: {
      default: 0.15,
      min: 0.06,
      max: 0.28,
      about: 'Thickness of the twin cloak-wind gust ribbons sweeping out of the sleeve, in units.',
    },
  },
  variants: {
    ravenStorm: {
      about: 'Midnight indigo-and-teal storm burst: dense flock of feathers, powerful launch force, wide fan and rich glints.',
      colors: ['#3258c9', '#1e2845', '#38e6d0'],
      params: { featherCount: 46, burstForce: 1.45, fanSpread: 2.1, ribbonWidth: 0.24, sheenGlints: 26 },
    },
    snowOwl: {
      about: 'Pale frost-and-silver owl mantle: broad soft bell sleeve, gentle burst, large slow-drifting plumes and unhurried pace.',
      colors: ['#d8ecff', '#7b99bd', '#82f0ff'],
      speed: 0.8,
      params: { sleeveWidth: 1.35, burstForce: 0.72, featherSize: 1.38, driftCount: 16, ribbonWidth: 0.2 },
    },
    emberPhoenix: {
      about: 'Blazing crimson-and-gold ember plumes: brisk focused lance fan, fiery sheen glints and no late drifters.',
      colors: ['#ff4422', '#8f1b24', '#ffd046'],
      speed: 1.25,
      params: { burstForce: 1.4, fanSpread: 0.92, driftCount: 0, sheenGlints: 28, featherCount: 34 },
    },
    glowingTips: {
      about: 'Violet feathers fan open with glowing turquoise tips for a crest flourish.',
      colors: ['#5532bd', '#251654', '#67ffed'],
      speed: 1.05,
      glow: 2,
      params: { burstForce: 1.55, fanSpread: 2.4, driftCount: 0, sheenGlints: 0 },
      parts: {
        plumeFan: { size: 1.25, speed: 0.6 },
        sleeveFlare: { off: true },
        windRibbons: { off: true },
        burstFeathers: { off: true },
      },
    },
    featherGlint: {
      about: 'Gold glints spread across a fan of teal bird feathers as it opens.',
      colors: ['#137886', '#112c53', '#50cabb'],
      speed: 0.84,
      glow: 1.1,
      params: { sleeveWidth: 1.2, burstForce: 1.32, fanSpread: 1.88, driftCount: 0, sheenGlints: 28 },
      parts: {
        sleeveFlare: { off: true },
        windRibbons: { off: true },
        burstFeathers: { off: true },
        plumeFan: { size: 1.35, speed: 0.75 },
        sheenGlints: { colors: ['#ffd36d'], size: 0.78 },
      },
    },
    cuffFlick: {
      about: 'Compact rogue sleeve snap: slender cuff, modest plume scatter, tight fan and quiet air with no sheen sparks.',
      colors: ['#5c46b8', '#2a2240', '#b48cff'],
      speed: 1.18,
      params: { sleeveWidth: 0.68, featherCount: 12, burstForce: 0.78, fanSpread: 0.95, sheenGlints: 0, driftCount: 4 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
