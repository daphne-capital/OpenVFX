import { clamp01, defineEffect, ease, fade, keys, pulse, TAU } from '../../core/index.ts';
import type { Fx, Particle, Role } from '../../core/index.ts';
import { frostChainLinks } from '../../shapes/frost-links.ts';

type Param =
  | 'span'
  | 'dropHeight'
  | 'density'
  | 'flakeSize'
  | 'glowShare'
  | 'drift'
  | 'flutter'
  | 'rime'
  | 'band';

// Four seconds: an exact whole number of drawings in stepped themes (60 at 15 fps, 48 at 12 fps).
const PERIOD = 4;
const RELEASE = 1;
const DRAG = 1.65;
const MOST = 460;

/** Shared builder for both full and reduced-motion versions. */
function make(fx: Fx<Param>, calm: boolean): void {
  const { span, dropHeight, density, flakeSize, glowShare, drift, rime, band } = fx.p;
  const flutter = calm ? 0 : fx.p.flutter;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const own = (part: string): boolean => fx.recoloured(part, true);

  const halfSpan = span * 0.5;
  const chainY = dropHeight * 0.35;
  const botY = -dropHeight * 0.62;
  const topY = chainY + 0.78;
  const halfX = halfSpan + 0.44;

  const softBoost = 1 + 0.58 * fx.look.edge;
  const flatTrim = flat ? 0.76 : 1;
  const scale = flakeSize * flatTrim * (calm ? 1.18 : 1) * (fx.look.theme.pixel ? 0.88 : 1.05);

  // Gravity scales with dropHeight so flakes drift all the way down the fall curtain; real gravity obeys io.gravity and io.wind.
  const heightScale = Math.max(0.75, dropHeight / 3.8);
  const gMain = 3.95 * heightScale * (calm ? 0.72 : 1);
  const gGlow = 3.45 * heightScale * (calm ? 0.72 : 1);
  const gDust = 2.65 * heightScale * (calm ? 0.68 : 1);

  // Emission zone: hugs the underside of the frosted links at default `band`, or fills the fall curtain at large `band`.
  const bandH = Math.min(band, dropHeight * 0.82);
  const emitW = span * 0.94;
  const emitCenterY = chainY - 0.26 - (bandH - 0.22) * 0.5;
  const emitOffsetX = -drift * Math.min(0.65, dropHeight * 0.14);

  // Keep total in-air particles comfortably inside budget and airy enough that links and individual flakes read cleanly.
  const spanFactor = (span / 4.4) * (0.68 + 0.32 * (dropHeight / 3.8));
  const coldShare = 1 - 0.35 * glowShare;
  const mainRate = 13.5 * spanFactor * coldShare;
  const glowRate = (4.5 + 16.5 * glowShare) * spanFactor;
  const dustRate = 10.5 * spanFactor * (0.7 + 0.3 * rime);
  const glintRate = (4.5 + 6.5 * glowShare) * spanFactor;
  const mistRate = (2.6 + 5.2 * rime) * spanFactor;

  const rawInAir =
    (mainRate * 2 + glowRate * 2 + dustRate * 2 + glintRate * 1 + mistRate * 2) * density * fx.intensity;
  const k = density * fx.intensity * Math.min(1, MOST / Math.max(1e-6, rawInAir));

  // Smooth boundary clipping inside the effect box: soft alpha fade in soft themes, crisp shrink in flat themes.
  const sideBand = Math.min(0.55, halfX * 0.22);
  const vertBand = Math.min(0.55, dropHeight * 0.2);
  const clipEdge = (p: Particle): void => {
    const ex = clamp01((halfX - Math.abs(p.x)) / sideBand);
    const eyTop = clamp01((topY - p.y) / vertBand);
    const eyBot = clamp01((p.y - botY) / vertBand);
    const edge = ease.smooth(ex) * ease.smooth(Math.min(eyTop, eyBot));
    if (flat) {
      p.size *= edge;
      if (edge < 0.08) p.alpha = 0;
    } else {
      p.alpha *= edge;
    }
  };

  const flakeClose = flat
    ? { size: keys([0, 1], [0.34, 0]) }
    : { size: keys([0, 1], [0.85, 0.25], [0.98, 0]), alpha: keys([0, 1], [0.65, 0.4], [0.95, 0]) };

  const flakeSizeOver = flat
    ? keys([0, 0], [0.10, 1], [0.85, 0.94], [1, 0])
    : keys([0, 0.52], [0.12, 1.06], [0.85, 0.92], [1, 0.28]);
  const flakeAlphaOver = flat ? 1 : fade(0.10, 0.22);

  // ---- 1. Cold sinking frost vapour wisps detaching behind the rimed chain
  const mistColors: readonly Role[] = own('chillMist')
    ? ['primary', 'secondary']
    : ['secondary', 'primary', 'accent'];
  fx.sprites({
    name: 'chillMist',
    sprite: 'puff',
    rate: mistRate * k,
    life: [1.5, 2],
    from: { shape: 'box', w: emitW * 0.92, h: Math.max(0.24, bandH * 0.42), at: [emitOffsetX * 0.5, chainY - 0.34] },
    dir: Math.atan2(-1, drift),
    spread: 0.55,
    speed: [0.22, 0.52],
    gravity: [drift * (1.6 * heightScale), -1.85 * heightScale * (calm ? 0.68 : 1)],
    drag: 1.9,
    size: flat
      ? [0.075 * (0.75 + 0.45 * rime), 0.125 * (0.75 + 0.45 * rime)]
      : [0.22 * (0.75 + 0.45 * rime), 0.38 * (0.75 + 0.45 * rime)],
    aspect: flat ? [1.6, 2.3] : [1.2, 1.8],
    sizeOver: flat
      ? keys([0, 0], [0.16, 1], [0.8, 0.88], [1, 0])
      : keys([0, 0.35], [0.25, 1], [0.78, 0.9], [1, 0.3]),
    rot: [0, TAU],
    spin: [-0.6 * flutter, 0.6 * flutter],
    color: mistColors,
    alpha: flat ? 1 : 0.36,
    alphaOver: flat ? 1 : fade(0.18, 0.32),
    glow: soft ? 0.2 : 0,
    each: clipEdge,
    close: flakeClose,
  });

  // ---- 2. Fine airy rime dust drifting down behind and below the links for depth
  const dustColors: readonly Role[] = own('rimeDust')
    ? ['primary', 'secondary', 'accent']
    : ['secondary', 'primary', 'accent'];
  fx.sprites({
    name: 'rimeDust',
    sprite: 'mote',
    rate: dustRate * k,
    life: [1.5, 2],
    from: { shape: 'box', w: emitW, h: bandH, at: [emitOffsetX, emitCenterY - 0.08] },
    dir: Math.atan2(-1, drift),
    spread: 0.65,
    speed: [0.25, 0.65],
    gravity: [drift * gDust, -gDust],
    drag: DRAG,
    size: [0.058 * scale * softBoost, 0.095 * scale * softBoost],
    aspect: [1.1, 1.45],
    sizeOver: flakeSizeOver,
    rot: [0, TAU],
    spin: [-1.4 * flutter, 1.4 * flutter],
    wobble: flutter > 0 ? { amp: 0.24 * flutter, freq: 1.3 } : undefined,
    color: dustColors,
    alpha: flat ? 1 : 0.78,
    alphaOver: flakeAlphaOver,
    glow: soft ? 0.35 + 0.25 * glowShare : 0,
    each: clipEdge,
    close: flakeClose,
  });

  // ---- 3. Frosted interlocking chain links spanning the upper zone (object part; toggles cleanly with objects: false)
  const linkHalfW = halfSpan * 1.04;
  const linkHalfH = 0.60 + 0.14 * rime;
  fx.shape(frostChainLinks, {
    name: 'links',
    pos: [0, chainY],
    size: [linkHalfW, linkHalfH],
    color: own('links') ? 'primary' : 'secondary',
    color2: own('links') ? 'secondary' : 'primary',
    color3: 'accent',
    alpha: 1,
    glow: soft ? 0.32 + 0.25 * glowShare : 0,
    p: {
      aspect: linkHalfW / linkHalfH,
      rime,
      sway: calm ? 0 : 0.12 + 0.22 * Math.min(2.2, flutter),
      bloom: soft ? 0.72 + 0.48 * glowShare : 0,
    },
    close: flat
      ? { size: keys([0, 1], [0.34, 0]) }
      : { size: keys([0, 1], [0.85, 0.35], [0.98, 0]), alpha: keys([0, 1], [0.65, 0.35], [0.95, 0]) },
  });

  // ---- 4. Hero crisp frost flakes peeling off the underside of the links and tumbling downward
  const frostColors: readonly Role[] = own('frostFlakes')
    ? ['primary', 'accent', 'secondary']
    : ['primary', 'accent', 'primary'];
  fx.sprites({
    name: 'frostFlakes',
    sprite: 'shard',
    rate: mainRate * k,
    life: [1.4, 2],
    from: { shape: 'box', w: emitW, h: bandH, at: [emitOffsetX, emitCenterY] },
    dir: Math.atan2(-1, drift),
    spread: 0.45 + 0.18 * Math.min(2, flutter),
    speed: [0.3, 0.75],
    gravity: [drift * gMain, -gMain],
    drag: DRAG,
    size: [0.092 * scale * softBoost, 0.16 * scale * softBoost],
    aspect: [1.3, 2.1],
    sizeOver: flakeSizeOver,
    rot: [0, TAU],
    spin: [-2.8 * flutter, 2.8 * flutter],
    wobble: flutter > 0 ? { amp: 0.34 * flutter, freq: 1.55 } : undefined,
    color: frostColors,
    alpha: flat ? 1 : 0.96,
    alphaOver: flakeAlphaOver,
    glow: soft ? 0.45 + 0.25 * glowShare : 0,
    each: clipEdge,
    close: flakeClose,
  });

  // ---- 5. Pale glowing flakes drifting and shimmering brightly as they fall
  const glowColors: readonly Role[] = own('glowFlakes')
    ? ['primary', 'accent', 'core']
    : ['core', 'accent', 'primary'];
  fx.sprites({
    name: 'glowFlakes',
    sprite: 'shard',
    rate: glowRate * k,
    life: [1.4, 2],
    from: { shape: 'box', w: emitW, h: bandH, at: [emitOffsetX, emitCenterY] },
    dir: Math.atan2(-1, drift),
    spread: 0.48 + 0.16 * Math.min(2, flutter),
    speed: [0.28, 0.7],
    gravity: [drift * gGlow, -gGlow],
    drag: DRAG,
    size: [
      0.085 * scale * softBoost * (0.85 + 0.28 * glowShare),
      0.148 * scale * softBoost * (0.85 + 0.28 * glowShare),
    ],
    aspect: [1.2, 1.85],
    sizeOver: flat
      ? keys([0, 0], [0.1, 1], [0.8, 0.86], [1, 0])
      : keys([0, 0.48], [0.12, 1.06], [0.78, 0.88], [1, 0.25]),
    rot: [0, TAU],
    spin: [-2.4 * flutter, 2.4 * flutter],
    wobble: flutter > 0 ? { amp: 0.30 * flutter, freq: 1.4 } : undefined,
    color: glowColors,
    alpha: 1,
    alphaOver: flat ? 1 : fade(0.1, 0.24),
    glow: soft ? 0.84 + 0.16 * glowShare : 0,
    each: clipEdge,
    close: flakeClose,
  });

  // ---- 6. Sharp crystalline star glints catching light along the rimed chain and falling flakes
  const glintColors: readonly Role[] = own('glints')
    ? ['primary', 'accent']
    : ['core', 'accent', 'primary'];
  fx.sprites({
    name: 'glints',
    sprite: 'flare',
    rate: glintRate * k,
    life: [0.65, 1],
    from: { shape: 'box', w: emitW * 0.96, h: Math.max(0.28, bandH * 0.8), at: [emitOffsetX * 0.6, emitCenterY + 0.12] },
    dir: Math.atan2(-1, drift),
    spread: 0.55,
    speed: [0.15, 0.42],
    gravity: [drift * (1.25 * heightScale), -1.55 * heightScale * (calm ? 0.68 : 1)],
    drag: 2.0,
    size: [0.072 * scale * softBoost, 0.13 * scale * softBoost],
    sizeOver: flat
      ? keys([0, 0], [0.3, 1], [0.72, 0.72], [1, 0])
      : keys([0, 0], [0.32, 1], [0.7, 0.75], [1, 0]),
    rot: [0, TAU],
    spin: [-1.5 * flutter, 1.5 * flutter],
    color: glintColors,
    alpha: 1,
    alphaOver: flat ? 1 : fade(0.18, 0.32),
    glow: soft ? 0.95 : 0,
    each: clipEdge,
    close: flakeClose,
  });

  // Subtle cold glow cast by the frosted links and luminous flakes
  fx.light({
    name: 'glowFlakes',
    pos: [0, chainY - 0.35],
    color: own('glowFlakes') ? 'primary' : 'accent',
    intensity: (u) => (0.3 + 0.28 * glowShare) * (0.86 + 0.14 * pulse(2)(u)),
    radius: Math.max(halfSpan, dropHeight * 0.75) * 1.25,
    close: { alpha: keys([0, 1], [0.85, 0]) },
  });

  fx.sound('rain', {
    loop: true,
    pitch: 1.42,
    volume: Math.min(1, 0.18 + 0.14 * density),
  });
}

export default defineEffect({
  id: 'ice.frost-link-flakes',
  title: 'Frost flakes off links',
  category: 'ice',
  kind: 'motes',
  objects: ['links'],
  elemental: true,
  use: 'Place along suspended frozen chains, icy shackles or a cold zone where frost flakes peel off links and drift downward.',
  find: {
    en: [
      'frost flakes falling off links',
      'frost flakes off chains',
      'frozen chain shedding frost',
      'pale glowing flakes falling',
      'icy flakes drifting off links',
      'rime flaking from chain',
    ],
    zh: ['铁链飘落霜片', '冰霜锁链掉霜', '淡色发光雪片飘落', '寒霜铁链落屑'],
  },
  events: ['debuff.freeze', 'weather.snow', 'ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 2.65,
  extentMax: 4.4,
  center: [0, -0.18],
  params: {
    span: { default: 4.4, min: 2.8, max: 6.8, about: 'Width of the chain and falling frost flake span in units.' },
    dropHeight: { default: 3.8, min: 2.2, max: 5.8, about: 'Vertical distance the frost flakes fall below the links, in units.' },
    density: { default: 1.0, min: 0.3, max: 2.4, about: 'How thickly frost flakes, glowing crystals and icy dust shed and fall.' },
    flakeSize: { default: 1.0, min: 0.55, max: 1.75, about: 'Size scale of the falling frost flakes, glowing shards and glints.' },
    glowShare: { default: 0.45, min: 0.1, max: 1.0, about: 'Share and brightness of pale glowing flakes relative to crisp frost chips.' },
    drift: { default: 0.25, min: -1.1, max: 1.1, about: 'Sideways breeze pushing falling flakes: negative drifts left, 0 falls straight, positive drifts right.' },
    flutter: { default: 1.0, min: 0, max: 2.2, about: 'How strongly the flakes sway and tumble as they fall, and how much the chain shivers; 0 drops steadily.' },
    rime: { default: 0.6, min: 0.15, max: 1.0, about: 'Thickness of the jagged frost crust clinging to the links and sinking cold mist.' },
    band: { default: 0.32, min: 0.15, max: 2.8, about: 'Vertical thickness of the flake release zone: 0.15 hugs the links tightly, 2.8 fills the whole fall height.' },
  },
  variants: {
    paleGlow: {
      about: 'Luminous pale glowing flakes and soft crystalline motes drifting down across the scene with no chain links.',
      colors: ['#a8dcff', '#5890d8', '#ffe49e'],
      glow: 1.35,
      params: {
        span: 5.2,
        dropHeight: 4.6,
        density: 1.4,
        flakeSize: 1.28,
        glowShare: 1.0,
        drift: 0.15,
        flutter: 1.45,
        rime: 0.4,
        band: 2.6,
      },
      parts: { links: { off: true } },
    },
    blizzardChains: {
      about: 'Heavy storm-whipped rime flakes and thick cold mist tearing sideways off heavily frosted links.',
      colors: ['#8ad8ff', '#285482', '#d2f4ff'],
      speed: 1.25,
      params: {
        span: 5.8,
        dropHeight: 4.4,
        density: 2.1,
        flakeSize: 1.15,
        glowShare: 0.2,
        drift: 1.0,
        flutter: 1.9,
        rime: 0.98,
        band: 0.4,
      },
    },
    cinderLinks: {
      about: 'Slow smouldering amber flakes and glowing sparks shedding off heated chains with no cold mist.',
      colors: ['#ff9430', '#7a2b1c', '#ffe070'],
      glow: 1.25,
      speed: 0.8,
      params: {
        span: 4.0,
        dropHeight: 3.6,
        density: 1.2,
        flakeSize: 0.95,
        glowShare: 0.85,
        drift: -0.45,
        flutter: 1.3,
        rime: 0.35,
        band: 0.25,
      },
      parts: { chillMist: { off: true } },
    },
    arcaneShackle: {
      about: 'Eerie violet-cyan crystalline flakes and sharp twinkling glints drifting slowly off cursed links.',
      colors: ['#b074ff', '#3c1e70', '#60f2ff'],
      speed: 0.72,
      glow: 1.2,
      params: {
        span: 3.4,
        dropHeight: 4.2,
        density: 0.9,
        flakeSize: 1.45,
        glowShare: 0.75,
        drift: -0.2,
        flutter: 0.45,
        rime: 0.8,
        band: 0.5,
      },
    },
    buckleGlitter: {
      about: 'Compact cascade of sparkling icy glitter and sharp crystalline glints falling from a frosted buckle.',
      colors: ['#38a8ff', '#16529c', '#9ee6ff'],
      glow: 1.35,
      params: {
        span: 3.1,
        dropHeight: 3.4,
        density: 1.8,
        flakeSize: 0.9,
        glowShare: 1.0,
        drift: 0.1,
        flutter: 1.4,
        rime: 0.3,
        band: 0.2,
      },
      parts: {
        links: { off: true },
        chillMist: { off: true },
        frostFlakes: { off: true },
        glints: { size: 1.35 },
        glowFlakes: { size: 0.92 },
        rimeDust: { size: 1.05 },
      },
    },
    orangeDrips: {
      about: 'Small beads of orange water drop straight down from steel chain links.',
      colors: ['#ff770b', '#f45b08', '#ff9c24'],
      speed: 1.65,
      glow: 0,
      params: {
        span: 3.8,
        dropHeight: 3.6,
        density: 0.78,
        flakeSize: 1.25,
        glowShare: 0.1,
        drift: 0,
        flutter: 0,
        rime: 0.15,
        band: 0.15,
      },
      parts: {
        links: { colors: ['#27394c', '#a4baca', '#ff9c42'] },
        chillMist: { off: true },
        glints: { off: true },
        frostFlakes: { off: true },
        glowFlakes: { off: true },
        rimeDust: { size: 1.45 },
      },
    },
    chainThaw: {
      about: 'Clear blue meltwater beads under ice-crusted hanging links and drips straight down.',
      colors: ['#63d8ff', '#189ad7', '#d0faff'],
      speed: 1.8,
      glow: 0,
      params: {
        span: 4.2,
        dropHeight: 2.8,
        density: 0.58,
        flakeSize: 1.05,
        glowShare: 0.12,
        drift: 0,
        flutter: 0,
        rime: 1,
        band: 0.15,
      },
      parts: {
        links: { colors: ['#344e69', '#a6e5fc', '#efffff'] },
        chillMist: { off: true },
        frostFlakes: { off: true },
        glowFlakes: { off: true },
        glints: { off: true },
        rimeDust: { size: 1.55 },
      },
    },
    rimeCloudFall: {
      about: 'Dense sinking rime vapour cloud and fine icy dust spilling downward from an overhead cable.',
      colors: ['#c8e8ff', '#7aa8cc', '#eaf8ff'],
      glow: 0.6,
      params: {
        span: 5.2,
        dropHeight: 4.2,
        density: 2.2,
        flakeSize: 0.85,
        glowShare: 0.15,
        drift: 0.35,
        flutter: 0.8,
        rime: 1.0,
        band: 0.2,
      },
      parts: {
        links: { off: true },
        glints: { off: true },
        glowFlakes: { off: true },
        frostFlakes: { size: 0.65 },
        chillMist: { size: 1.55 },
        rimeDust: { size: 1.15 },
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
