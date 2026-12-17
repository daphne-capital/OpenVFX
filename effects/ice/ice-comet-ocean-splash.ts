import { bump, defineEffect, ease, fade, fall, keys, lerp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { iceCometBall, oceanImpactRing, oceanSplashCrown } from '../../shapes/ice-ice-comet-ocean-splash.ts';

type Param =
  | 'fallSpeed'
  | 'iceGlow'
  | 'tailLength'
  | 'cometSize'
  | 'splashHeight'
  | 'sprayCount'
  | 'chunkCount'
  | 'steamCount';

/** Total play length in seconds: blazing diagonal ice-comet descent, ocean impact crown eruption, then clean settle. */
const DURATION = 1.25;

/** Shared builder for full and reduced motion (`calm`: removes heavy camera shake and softens spray speed). */
function make(fx: Fx<Param>, calm: boolean): void {
  const { fallSpeed, iceGlow, tailLength, cometSize, splashHeight, sprayCount, chunkCount, steamCount } = fx.p;
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const onLight = fx.look.backdrop === 'light';

  const hotFor = (part: string, fallback: Role): Role =>
    fx.recoloured(part, true) || onLight ? fallback : 'core';

  // Compute exact impact time from `fallSpeed`: fast descent hits early (~0.27s), slow dramatic descent hits ~0.58s,
  // always leaving generous time for the ocean splash crown & droplets to erupt and clear inside DURATION.
  const impactAt = Math.min(0.58, Math.max(0.26, 0.43 / Math.max(0.55, 0.35 + 0.65 * fallSpeed)));
  const splashDur = Math.max(0.46, 1.16 - impactAt);

  // Diagonal entry trajectory from upper-left sky down into the dark sea impact point.
  const startX = -0.92 * k;
  const startY = 0.88 * k;
  const hitX = 0.16 * k;
  const hitY = -0.44 * k;
  const dx = hitX - startX;
  const dy = hitY - startY;
  const fallAngle = Math.atan2(dy, dx);
  const len = Math.hypot(dx, dy);
  const ux = dx / Math.max(len, 0.001);
  const uy = dy / Math.max(len, 0.001);

  // Comet loses a slight bit of speed in the thicker lower air (`out` blend with linear).
  const cometPos = (u: number): readonly [number, number] => {
    const t = lerp(u, ease.out(u), 0.3);
    return [lerp(startX, hitX, t), lerp(startY, hitY, t)];
  };

  // ---- 1. Pale atmospheric vapour trail (`vapourTail`): anchored directly to the blazing rear face of the
  // descending ice comet, streaming long behind it and thinning out cleanly after ocean impact.
  const tailSpan = Math.min(0.96, 0.46 * tailLength);
  const tailDur = Math.min(0.98, impactAt + 0.14 * tailLength);
  const tailW = (flat ? 0.24 : 0.34) * cometSize * (0.72 + 0.28 * tailLength) * k;
  const tailHot = hotFor('vapourTail', 'accent');
  const impactFrac = Math.min(0.86, impactAt / tailDur);

  fx.ribbon({
    name: 'vapourTail',
    dur: tailDur,
    path: (s, u) => {
      const timeNow = u * tailDur;
      const rawHead = Math.min(1, timeNow / impactAt);
      const afterImpact = Math.max(0, (timeNow - impactAt) / Math.max(0.08, tailDur - impactAt));
      const rawTail = Math.max(0, rawHead - tailSpan * (1 - 0.45 * afterImpact));
      const pFrac = lerp(rawTail, rawHead, s);
      const [px, py] = cometPos(pFrac);
      const backExt = (1 - s) * 0.24 * tailLength * k * (1 - afterImpact * 0.6);
      return [px - ux * backExt, py - uy * backExt];
    },
    head: 1,
    tail: keys([0, 0], [impactFrac, 0], [1, 1]),
    width: keys([0, tailW * 0.5], [0.16, tailW], [impactFrac, tailW * 0.9], [0.96, 0]),
    taper: (s) => Math.sin(Math.min(1, s) * Math.PI * 0.92) ** 0.65 * (0.2 + 0.8 * s),
    color: flat ? 'primary' : ['secondary', 'primary', tailHot],
    alpha: flat ? 1 : keys([0, 0], [0.1, 0.88], [impactFrac, 0.82], [1, 0]),
    glow: soft ? Math.min(0.92, 0.52 + 0.24 * iceGlow) : 0,
    segments: 18,
  });

  // ---- 2. Blazing rough ice comet boulder (`cometCore`): faceted mountain-sized ice ball plunging into the sea
  // with a glowing blue-white atmospheric-entry bow shock on its leading face.
  const cometHalf = 0.45 * cometSize * k;
  fx.shape(iceCometBall, {
    name: 'cometCore',
    dur: impactAt + 0.03,
    pos: cometPos,
    rot: fallAngle,
    size: [cometHalf, cometHalf],
    color: 'primary',
    color2: 'secondary',
    color3: hotFor('cometCore', 'accent'),
    alpha: flat ? 1 : 0.98,
    glow: soft ? Math.min(0.92, 0.45 + 0.26 * iceGlow) : 0,
    p: { glow: iceGlow, solid: flat ? 1 : 0 },
  });

  // Signal the exact instant the ice comet strikes the ocean surface!
  fx.signal('impact', impactAt);

  // ---- 3. Expanding ocean impact shockwave (`seaRing`): concentric dark-sea waves surging outward across the
  // water surface around the impact crater.
  const ringW = (1.12 + 0.22 * splashHeight) * k;
  const ringH = (0.36 + 0.1 * splashHeight) * k;
  fx.shape(oceanImpactRing, {
    name: 'seaRing',
    at: impactAt,
    dur: splashDur,
    pos: [hitX, hitY - 0.04 * k],
    size: [ringW, ringH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? 1 : 0.92,
    glow: soft ? Math.min(0.85, 0.42 + 0.22 * iceGlow) : 0,
    p: { glow: iceGlow, solid: flat ? 1 : 0 },
  });

  // ---- 4. Towering ocean splash crown (`splashCrown`): flared scalloped ring of foaming white-and-cyan spray
  // erupting vertically out of the dark sea and collapsing smoothly back into the crater.
  const crownW = (0.76 + 0.24 * splashHeight) * k;
  const crownH = (0.64 + 0.34 * splashHeight) * k;
  fx.shape(oceanSplashCrown, {
    name: 'splashCrown',
    at: impactAt,
    dur: splashDur * 0.94,
    pos: [hitX, hitY + crownH * 0.56],
    size: [crownW, crownH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: flat ? 1 : 0.95,
    glow: soft ? Math.min(0.88, 0.46 + 0.22 * iceGlow) : 0,
    p: { glow: iceGlow, solid: flat ? 1 : 0 },
  });

  // ---- 5. Arcing ocean spray droplets (`sprayDrops`): beads of water flung high out of the splash crown and
  // falling back into the sea under real downward gravity (so `gravity: 0` floats them -> forces-kept).
  const dropHot = hotFor('sprayDrops', 'accent');
  const dropSize: readonly [number, number] = pixel ? [0.052, 0.08] : flat ? [0.058, 0.092] : [0.068, 0.11];
  const dropOver = flat
    ? keys([0, 0.5], [0.18, 1], [0.72, 0.7], [0.76, 0])
    : bump(0.22);
  const sprayLift = (0.65 + 0.45 * splashHeight) * (calm ? 0.58 : 1);

  fx.sprites({
    name: 'sprayDrops',
    sprite: 'drop',
    at: impactAt + 0.02,
    count: sprayCount * n,
    emit: 0.14,
    life: [Math.min(0.38, splashDur * 0.55), Math.min(0.56, splashDur * 0.8)],
    from: { shape: 'box', w: crownW * 1.15, h: 0.28 * k, at: [hitX, hitY + crownH * 0.42] },
    dir: Math.PI * 0.5,
    spread: 1.65,
    speed: [2.2 * sprayLift, 4.3 * sprayLift],
    drag: 1.2,
    gravity: calm ? 5.2 : 9.8,
    size: dropSize,
    aspect: pixel ? 1 : [0.72, 1.45],
    sizeOver: dropOver,
    alphaOver: flat ? fade(0, 0) : fall(0.45),
    color: flat ? 'accent' : [dropHot, 'accent', 'primary'],
    glow: soft ? 0.84 : 0,
  });

  // ---- 6. Ablation frost flakes & shattered ice chunks (`iceChunks`): peeling frost flakes shed along the
  // comet's wake plus angular ice chunks flung outward from impact under real downward gravity.
  if (chunkCount >= 1) {
    const chunkHot = hotFor('iceChunks', 'accent');
    const chunkSize: readonly [number, number] = pixel ? [0.054, 0.082] : flat ? [0.062, 0.098] : [0.072, 0.115];
    const chunkOver = flat
      ? keys([0, 0.45], [0.2, 1], [0.72, 0.65], [0.75, 0])
      : bump(0.24);
    const wakeChunks = Math.max(2, Math.round(chunkCount * 0.4));
    const hitChunks = Math.max(2, chunkCount - wakeChunks);

    fx.sprites({
      name: 'iceChunks',
      sprite: 'shard',
      at: 0.04,
      count: wakeChunks * n,
      emit: Math.max(0.14, impactAt * 0.72),
      life: [0.24, 0.4],
      from: { shape: 'line', from: [startX, startY], to: [lerp(startX, hitX, 0.78), lerp(startY, hitY, 0.78)] },
      dir: fallAngle + Math.PI,
      spread: 1.1,
      speed: calm ? [0.35, 0.75] : [0.65, 1.45],
      drag: 1.8,
      gravity: calm ? 1.8 : 3.5,
      rot: pixel ? 0 : [0, TAU],
      spin: calm || pixel ? 0 : [-5.5, 5.5],
      size: chunkSize,
      sizeOver: chunkOver,
      alphaOver: flat ? fade(0, 0) : fall(0.42),
      color: flat ? 'accent' : [chunkHot, 'primary', 'accent'],
      glow: soft ? 0.88 : 0,
    });

    fx.sprites({
      name: 'iceChunks',
      sprite: 'shard',
      at: impactAt + 0.02,
      count: hitChunks * n,
      emit: 0.12,
      life: [Math.min(0.36, splashDur * 0.52), Math.min(0.52, splashDur * 0.76)],
      from: { shape: 'box', w: crownW * 0.8, h: 0.2 * k, at: [hitX, hitY + 0.1 * k] },
      dir: Math.PI * 0.5,
      spread: 1.75,
      speed: [1.7 * sprayLift, 3.3 * sprayLift],
      drag: 1.4,
      gravity: calm ? 4.4 : 8.2,
      rot: pixel ? 0 : [0, TAU],
      spin: calm || pixel ? 0 : [-7, 7],
      size: chunkSize,
      sizeOver: chunkOver,
      alphaOver: flat ? fade(0, 0) : fall(0.45),
      color: flat ? 'accent' : [chunkHot, 'accent', 'primary'],
      glow: soft ? 0.88 : 0,
    });
  }

  // ---- 7. Crater vapour & cooling sea mist (`impactSteam`): pale buoyant steam puffs curling upward from the
  // ocean impact crater after contact.
  if (steamCount >= 1) {
    const themePuff = pixel ? 0.56 : soft ? 1.25 : 0.8;
    const pScale = (0.85 * splashHeight / Math.sqrt(chunk)) * themePuff * Math.sqrt(k);
    const puffOver = flat
      ? keys([0, 0.35], [0.22, 1.05], [0.66, 0.88], [0.74, 0.48], [0.76, 0])
      : keys([0, 0.28], [0.22, 1.15], [0.68, 1.04], [1, 0.28]);
    const puffAlpha = flat ? fade(0, 0) : keys([0, 0], [0.15, 0.76], [0.64, 0.65], [1, 0]);

    fx.sprites({
      name: 'impactSteam',
      sprite: 'puff',
      at: impactAt + 0.04,
      count: steamCount * n,
      emit: 0.16,
      life: [Math.min(0.38, splashDur * 0.52), Math.min(0.54, splashDur * 0.75)],
      from: { shape: 'box', w: crownW * 1.15, h: 0.26 * k, at: [hitX, hitY + 0.16 * k] },
      dir: Math.PI * 0.5,
      spread: 1.4,
      speed: calm ? [0.35, 0.75] : [0.65, 1.35],
      drag: 2.0,
      gravity: calm ? -0.8 : -1.5,
      wobble: calm ? undefined : { amp: 0.05, freq: 2.0 },
      size: [0.18 * pScale, 0.3 * pScale],
      sizeOver: puffOver,
      rot: pixel ? 0 : [0, TAU],
      spin: calm || pixel ? 0 : [-1.0, 1.0],
      alpha: flat ? 1 : 0.82,
      alphaOver: puffAlpha,
      color: flat ? 'secondary' : ['primary', 'secondary', 'secondary'],
      glow: soft ? 0.4 : 0,
    });
  }

  // ---- 8. Dynamic atmospheric entry & impact flash light, punchy feel, and plunging-splash audio cues.
  const impactU = Math.min(0.68, impactAt / 1.16);
  fx.light({
    name: 'impactLight',
    dur: 1.16,
    pos: [hitX, hitY + 0.18 * k],
    color: 'primary',
    intensity: keys(
      [0, 0],
      [impactU * 0.5, (calm ? 0.5 : 0.75) * (0.6 + 0.4 * iceGlow)],
      [impactU, (calm ? 0.95 : 1.55) * (0.6 + 0.4 * iceGlow)],
      [Math.min(0.92, impactU + 0.22), 0.55],
      [1, 0],
    ),
    radius: (2.4 + 0.8 * splashHeight) * k,
  });

  fx.feel(calm ? { at: impactAt, hitstop: 20 } : { at: impactAt, shake: 0.2, hitstop: 28, zoom: 0.025 });
  fx.sound('whoosh', { at: 0.02, pitch: 0.72, volume: 0.56 });
  fx.sound('explosion', { at: impactAt, pitch: 0.86, volume: 0.72 });
  fx.sound('heavy', { at: impactAt + 0.03, pitch: 0.78, volume: 0.62 });
}

export default defineEffect({
  id: 'ice.ice-comet-ocean-splash',
  title: 'Ice Comet Ocean Splash',
  category: 'ice',
  kind: 'spray',
  objects: ['cometCore'],
  use: 'A blazing rough ice comet drops through high air with a pale vapour trail and strikes a dark sea in a towering foaming crown of spray and expanding ocean rings. Place at the ocean impact point.',
  find: {
    en: [
      'ice comet',
      'ocean splash',
      'comet impact',
      'falling ice ball',
      'water crown',
      'meteor splash',
      'hydrogen snowball',
      'vapour trail',
      'sea impact',
      'frost meteor',
    ],
    zh: ['冰彗星入海', '冰陨石溅浪', '海面水冠', '寒冰坠落', '蒸汽尾迹', '冰球撞海'],
  },
  events: ['water.splash', 'explode.large', 'hit.heavy'],
  timing: 'once',
  duration: DURATION,
  extent: 1.75,
  center: [-0.08, 0.12],
  // At max splashHeight 1.6, cometSize 1.45, tailLength 1.75, all layers stay comfortably inside 2.85.
  extentMax: 2.85,
  elemental: true,
  params: {
    fallSpeed: {
      default: 1,
      min: 0.55,
      max: 1.85,
      about: 'How swiftly the rough ice comet plunges through the high air before striking the sea below.',
    },
    iceGlow: {
      default: 1,
      min: 0.4,
      max: 1.85,
      about: 'Brilliance of the blazing atmospheric-entry glow on the comet leading face and impact splash.',
    },
    tailLength: {
      default: 1,
      min: 0.45,
      max: 1.75,
      about: 'Length and fullness of the pale vapour trail streaming behind the falling ice ball.',
    },
    cometSize: {
      default: 1,
      min: 0.6,
      max: 1.45,
      about: 'Scale of the craggy ice comet boulder and its glowing atmospheric bow shock.',
    },
    splashHeight: {
      default: 1,
      min: 0.55,
      max: 1.6,
      about: 'Height and spread of the erupting ocean splash crown and expanding sea shockwave ring.',
    },
    sprayCount: {
      default: 20,
      min: 4,
      max: 42,
      about: 'Number of arcing ocean spray droplets flung high out of the splash crown and falling back into the sea.',
    },
    chunkCount: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Number of peeling ablation frost flakes and shattered ice chunks scattered from the comet; 0 for none.',
    },
    steamCount: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Number of pale vapour mist puffs rising off the sea impact crater after contact; 0 for none.',
    },
  },
  variants: {
    glacialImpact: {
      about: 'Blazing cyan-white hydrogen ice comet plunging into a midnight ocean with a tall foaming crown of spray.',
      colors: ['#63e6ff', '#1c4480', '#e8fbff'],
      params: { iceGlow: 1.45, tailLength: 1.35, splashHeight: 1.3, sprayCount: 30 },
    },
    emberAblation: {
      about: 'High-friction atmospheric entry: fiery amber bow heat, long streaking vapour tail and dense flying ice shards.',
      colors: ['#ff8a3d', '#472a4f', '#fff0a8'],
      speed: 1.18,
      params: { fallSpeed: 1.55, iceGlow: 1.75, tailLength: 1.6, chunkCount: 28, steamCount: 0 },
      parts: { impactSteam: { off: true } },
    },
    deepSeaPlunge: {
      about: 'Slow monumental mountain-sized icefall: oversized rough core, deep teal swell and billowing crater steam.',
      colors: ['#38d9b8', '#15394a', '#c9fff2'],
      speed: 0.84,
      params: { fallSpeed: 0.65, cometSize: 1.38, splashHeight: 1.45, steamCount: 22, chunkCount: 0 },
      parts: { iceChunks: { off: true } },
    },
    highAirGlaze: {
      about: 'Compact brisk frost-meteor drop: slender pale silver vapour trail and a crisp small splash ring.',
      colors: ['#b5d4f0', '#485d78', '#ffffff'],
      params: { cometSize: 0.72, tailLength: 0.68, splashHeight: 0.7, sprayCount: 10, chunkCount: 6, steamCount: 4 },
    },
    iceChunkTumble: {
      about: 'Craggy pale ice chunks tumbling down without a blazing comet tail and splashing into cold dark water.',
      colors: ['#9be3f5', '#174869', '#eefbff'],
      speed: 0.88,
      glow: 0.1,
      density: 1.25,
      params: {
        fallSpeed: 0.72,
        iceGlow: 0.4,
        cometSize: 0.78,
        splashHeight: 0.92,
        sprayCount: 24,
        chunkCount: 32,
        steamCount: 0,
      },
      parts: {
        vapourTail: { off: true },
        impactSteam: { off: true },
        cometCore: { colors: ['#bcecff', '#3f84ad', '#f0fbff'], size: 0.92, brightness: 0.92 },
        iceChunks: { colors: ['#dcf6ff', '#6cb6d9', '#ffffff'], size: 2.1 },
        seaRing: { colors: ['#5cb7d6', '#164563', '#d9f5ff'] },
        splashCrown: { colors: ['#7ad0eb', '#1d587a', '#e8faff'] },
        sprayDrops: { colors: ['#b8ecfc', '#3c8ab0', '#f5fdff'] },
      },
    },
    dustyYellowTrail: {
      about: 'A wide dusty ochre-yellow trail and golden pollen motes plunging into a clear blue water splash.',
      colors: ['#dec04b', '#1d5878', '#f2e085'],
      speed: 0.92,
      glow: 0.08,
      params: {
        fallSpeed: 0.85,
        iceGlow: 0.4,
        tailLength: 1.7,
        cometSize: 0.95,
        splashHeight: 0.95,
        sprayCount: 22,
        chunkCount: 30,
        steamCount: 22,
      },
      parts: {
        vapourTail: { colors: ['#dec04b', '#8f7224', '#f2e085'], size: 1.25 },
        cometCore: { colors: ['#c9a838', '#80641a', '#ebd673'], size: 0.48 },
        iceChunks: { colors: ['#e6ca53', '#9e8026', '#fae996'], size: 1.25 },
        impactSteam: { colors: ['#dec354', '#947829', '#f0df8d'], size: 1.2 },
        seaRing: { colors: ['#4fa8c9', '#194e6e', '#d6f4ff'] },
        splashCrown: { colors: ['#6cc4e3', '#1f5e80', '#e6f8ff'] },
        sprayDrops: { colors: ['#a6e2f7', '#3782a8', '#f0fbff'] },
      },
    },
  },
  source: 'ice-comet-ocean-splash/odrin-hydrogen-snowball-descent',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
