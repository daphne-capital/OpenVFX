import { defineEffect, ease, fade, keys, pulse, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { burnerBase, innerGluePot, waterJacket } from '../../shapes/ambient-hide-glue-pot-simmer.ts';

type Params =
  | 'jacketDepth'
  | 'heatRise'
  | 'amberTint'
  | 'potScale'
  | 'burnerGlow'
  | 'simmerRate'
  | 'steamRate'
  | 'emberCount';

const UP = Math.PI / 2;
/** One full simmer cycle: 2 s is an exact integer frame count in both 12 fps pixel (24) and 15 fps toon (30). */
const PERIOD = 2;
const OPEN = 0.3;
const RELEASE = 0.55;

/** Solid shrink curve that snaps cleanly to 0 below 0.22 in flat themes so no tiny 1-pixel sliver lingers at exit. */
function snapClose(curve: (e: number) => number, flat: boolean): (e: number) => number {
  return (e: number): number => {
    const v = curve(e);
    return flat && v < 0.22 ? 0 : v;
  };
}

function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.potScale;
  const D = fx.p.jacketDepth;
  const H = fx.p.heatRise;
  const A = fx.p.amberTint;
  const B = fx.p.burnerGlow;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const phase = fx.rand.next();
  const breathe = pulse(1);

  // Hero-framed double-walled pot geometry: outer water jacket sits on the burner, smaller inner pot rises clearly proud.
  const burnerY = -0.82 * S;
  const burnerW = 1.18 * S * (0.85 + 0.15 * B);
  const burnerH = 0.46 * S * (0.75 + 0.25 * B);

  const jacketW = 1.16 * S;
  const jacketH = 0.72 * S * (0.7 + 0.3 * D);
  const jacketY = -0.78 * S + jacketH * 0.88;
  const jacketTop = jacketY + jacketH * 0.56;

  const innerW = 0.78 * S;
  const innerH = 0.5 * S * (0.8 + 0.2 * D);
  const innerY = jacketTop + 0.02 * S;
  const glueMouthY = innerY + innerH * 0.3;

  // Standing thermal heat level (0.28..1.15) controlled by heatRise.
  const heatLevel = Math.min(1.15, 0.22 + 0.52 * H);

  // Clean solid shrink-out closings: innerPot retracts cleanly into the jacket mouth before jacket shrinks away,
  // eliminating any vertical floating gap at exit and leaving zero slivers or checkerboards in toon/pixel.
  const closeBurner = {
    size: snapClose(keys([0, 1], [0.36, 0]), flat),
    p: { flame: keys([0, 1], [0.28, 0]) },
  };
  const closeJacket = {
    size: snapClose(keys([0, 1], [0.16, 1.03], [0.58, 0]), flat),
    p: { heat: keys([0, 1], [0.46, 0.08]) },
  };
  const closeInner = {
    size: snapClose(keys([0, 1], [0.08, 1.02], [0.34, 0]), flat),
  };
  const shrinkParticle = { size: keys([0, 1], [0.32, 0]) };
  const growOpen = (u: number): number => 0.35 + 0.65 * ease.outBack(u);
  const handoffAlpha = (u: number): number => (u < 1 ? 1 : 0);
  const pivotY = burnerY;

  // ---- 1. Low burner base, radiant under-glow (soft themes) and warm light
  if (!flat) {
    fx.shape(glow, {
      name: 'burner',
      at: 0,
      pos: [0, burnerY + 0.16 * S],
      size: [burnerW * 1.12, (0.7 + 0.18 * B) * S],
      color: 'accent',
      color2: 'core',
      glow: 0.85,
      alpha: (u) => (0.26 + 0.1 * (calm ? 0 : breathe(u))) * Math.min(1.3, 0.55 + 0.45 * B),
      p: { power: 1.8 },
      close: { size: keys([0, 1], [0.5, 0.4]), alpha: keys([0, 1], [0.46, 0]) },
    });
  }
  fx.shape(burnerBase, {
    name: 'burner',
    loop: false,
    dur: OPEN,
    pos: [0, burnerY],
    size: [(u) => burnerW * growOpen(u), (u) => burnerH * growOpen(u)],
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: 0.85,
    alpha: handoffAlpha,
    p: {
      flame: ramp(0.25 * B, B, ease.outCubic),
      heat: ramp(0.2, 1, ease.outCubic),
      phase,
      calm: calm ? 1 : 0,
      solid: flat ? 1 : 0,
    },
    close: closeBurner,
  });
  fx.shape(burnerBase, {
    name: 'burner',
    at: OPEN,
    pos: [0, burnerY],
    size: [burnerW, burnerH],
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: 0.85,
    p: {
      flame: (u) => B * (calm ? 1 : 0.9 + 0.18 * breathe(u)),
      heat: 1,
      phase,
      calm: calm ? 1 : 0,
      solid: flat ? 1 : 0,
    },
    close: closeBurner,
  });
  fx.light({
    name: 'burner',
    at: 0,
    pos: [0, burnerY + 0.25 * S],
    color: 'accent',
    intensity: (u) => (0.55 + 0.35 * B) * (calm ? 1 : 0.88 + 0.18 * breathe(u)),
    radius: (2.2 + 0.8 * B) * S,
    close: { alpha: keys([0, 1], [0.48, 0]) },
  });

  // ---- 2. Outer water jacket vessel warming slowly from the base upward
  fx.shape(waterJacket, {
    name: 'jacket',
    loop: false,
    dur: OPEN,
    pos: (u) => [0, pivotY + (jacketY - pivotY) * growOpen(u)],
    size: [(u) => jacketW * growOpen(u), (u) => jacketH * growOpen(u)],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    glow: 0.45,
    alpha: handoffAlpha,
    p: {
      depth: D,
      heat: ramp(0.14, heatLevel * 0.78, ease.outCubic),
      wave: H,
      phase,
      calm: calm ? 1 : 0,
      solid: flat ? 1 : 0,
    },
    close: closeJacket,
  });
  fx.shape(waterJacket, {
    name: 'jacket',
    at: OPEN,
    pos: [0, jacketY],
    size: [jacketW, jacketH],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    glow: 0.45,
    p: {
      depth: D,
      heat: (u) => heatLevel * (calm ? 0.95 : 0.78 + 0.28 * breathe(u)),
      wave: H,
      phase,
      calm: calm ? 1 : 0,
      solid: flat ? 1 : 0,
    },
    close: closeJacket,
  });

  // ---- 3. Nested inner glue pot shifting from pale straw to deep honey amber
  fx.shape(innerGluePot, {
    name: 'innerPot',
    loop: false,
    dur: OPEN,
    pos: (u) => [0, pivotY + (innerY - pivotY) * growOpen(u)],
    size: [(u) => innerW * growOpen(u), (u) => innerH * growOpen(u)],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.55,
    alpha: handoffAlpha,
    p: {
      amber: ramp(Math.min(0.1, A), A * 0.68, ease.outCubic),
      simmer: H,
      phase,
      calm: calm ? 1 : 0,
      solid: flat ? 1 : 0,
    },
    close: closeInner,
  });
  fx.shape(innerGluePot, {
    name: 'innerPot',
    at: OPEN,
    pos: [0, innerY],
    size: [innerW, innerH],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.55,
    p: {
      amber: (u) => Math.min(1, A * (calm ? 0.95 : 0.68 + 0.34 * breathe(u))),
      simmer: H,
      phase,
      calm: calm ? 1 : 0,
      solid: flat ? 1 : 0,
    },
    close: closeInner,
  });

  // ---- 4. Simmer bubbles lifting buoyantly from the water jacket gap and glue rim
  const bubbleGrav = -(0.82 + 0.55 * H) * Math.sqrt(S);
  const bubbleSizeCurve = pix
    ? keys([0, 0.35], [0.18, 1], [0.78, 0.85], [1, 0])
    : keys([0, 0.35], [0.18, 1], [0.78, 0.85], [1, 0.2]);
  fx.sprites({
    name: 'bubbles',
    sprite: 'mote',
    rate: fx.p.simmerRate * k,
    life: [0.45, 1],
    from: { shape: 'box', w: 1.24 * S, h: 0.14 * S, at: [0, jacketTop + 0.04 * S] },
    dir: UP,
    spread: 0.34,
    speed: [0.14 * S, 0.3 * S],
    gravity: bubbleGrav,
    drag: 1.25,
    size: [0.055 * S, 0.095 * S],
    sizeOver: bubbleSizeCurve,
    alphaOver: pix ? undefined : fade(0.14, 0.32),
    wobble: calm ? undefined : { amp: 0.06 * S, freq: 1.8 },
    color: ['core', 'primary', 'secondary'],
    glow: 0.9,
    close: shrinkParticle,
  });

  // ---- 5. Warm vapour wisps rising cleanly above the open glue pool (never obscuring the pool face)
  const steamGrav = -(1.05 + 0.65 * H) * Math.sqrt(S);
  const steamSizeCurve = pix
    ? keys([0, 0.28], [0.28, 0.9], [0.72, 1.05], [1, 0])
    : keys([0, 0.28], [0.28, 0.95], [0.75, 1.15], [1, 0.25]);
  const steamSize: readonly [number, number] = flat ? [0.095 * S, 0.16 * S] : [0.15 * S, 0.24 * S];
  fx.sprites({
    name: 'steam',
    sprite: 'puff',
    rate: fx.p.steamRate * k,
    life: [0.55, 1],
    from: { shape: 'box', w: 0.74 * S, h: 0.12 * S, at: [0, glueMouthY + 0.22 * S] },
    dir: UP,
    spread: 0.36,
    speed: [0.2 * S, 0.38 * S],
    gravity: steamGrav,
    drag: 1.2,
    size: steamSize,
    sizeOver: steamSizeCurve,
    alpha: flat ? 0.85 : 0.44,
    alphaOver: pix ? undefined : fade(0.2, 0.42),
    wobble: calm ? undefined : { amp: 0.09 * S, freq: 1.15 },
    color: ['core', 'accent', 'secondary'],
    glow: 0.5,
    close: shrinkParticle,
  });
  // Final cooling wisp when the burner is turned off (only when steamRate > 0).
  if (fx.p.steamRate > 0) {
    fx.sprites({
      name: 'steam',
      when: 'stop',
      sprite: 'puff',
      count: Math.max(3, Math.round(fx.p.steamRate * 0.4 * k)),
      emit: 0.08,
      life: [0.16, 0.25],
      from: { shape: 'box', w: 0.68 * S, h: 0.1 * S, at: [0, glueMouthY + 0.22 * S] },
      dir: UP,
      spread: 0.45,
      speed: [0.7 * S, 1.15 * S],
      gravity: -1.1 * S,
      drag: 1.4,
      size: flat ? [0.095 * S, 0.155 * S] : [0.14 * S, 0.22 * S],
      sizeOver: keys([0, 0.7], [0.55, 1], [1, 0]),
      alpha: flat ? 0.82 : 0.42,
      alphaOver: pix ? undefined : fade(0.08, 0.45),
      color: ['core', 'accent'],
      glow: 0.45,
    });
  }

  // ---- 6. Tiny burner embers lifting briefly from the low flame ring
  fx.sprites({
    name: 'embers',
    sprite: 'spark',
    rate: fx.p.emberCount * k,
    life: [0.25, 0.5],
    from: { shape: 'box', w: 1.36 * S, h: 0.1 * S, at: [0, burnerY + 0.02 * S] },
    dir: UP,
    spread: 0.75,
    speed: [0.18 * S, 0.42 * S],
    gravity: -(1.25 + 0.6 * B) * Math.sqrt(S),
    drag: 1.6,
    size: [0.048 * S, 0.078 * S],
    aspect: [1.5, 2.4],
    sizeOver: keys([0, 0.5], [0.2, 1], [0.8, 0.7], [1, 0]),
    alphaOver: pix ? undefined : fade(0.1, 0.35),
    color: ['core', 'accent', 'primary'],
    glow: 1,
    close: shrinkParticle,
  });

  // ---- Sound and subtle tactile feel
  fx.sound('rise', { volume: 0.45, pitch: 0.85 });
  fx.sound('rain', { at: 0.15, loop: true, volume: 0.22, pitch: 0.72 });
  fx.sound('whoosh', { when: 'stop', volume: 0.35, pitch: 0.7 });
  if (!calm) {
    fx.feel({ shake: 0.025, zoom: 0.01 });
    fx.feel({ when: 'stop', shake: 0.02 });
  }
}

export default defineEffect({
  id: 'ambient.hide-glue-pot-simmer',
  title: 'Hide Glue Pot Simmer',
  category: 'ambient',
  kind: 'vapour',
  objects: ['burner', 'jacket', 'innerPot'],
  source: 'hide-glue-pot-simmer/water-jacket-glow-rise',
  use: 'A double-walled workshop glue pot warms steadily over a low burner while its water jacket glows upward and the glue deepens to honey amber.',
  find: {
    en: ['hide glue pot', 'glue pot simmer', 'double boiler', 'water jacket', 'workshop burner', 'amber glue', 'woodworking pot', 'simmering cauldron'],
    zh: ['动物胶锅', '隔水炖胶', '木工胶锅', '微火熬煮', '琥珀胶液'],
  },
  events: ['fire.burn'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 1.9,
  extentMax: 3.3,
  center: [0, 0.28],
  elemental: true,
  params: {
    jacketDepth: {
      default: 1,
      min: 0.65,
      max: 1.45,
      about: 'Height and fullness of the outer water jacket surrounding the inner glue pot.',
    },
    heatRise: {
      default: 1,
      min: 0.35,
      max: 1.85,
      about: 'Height and vigour of the thermal glow rising from the burner up through the water jacket and into the steam.',
    },
    amberTint: {
      default: 0.72,
      min: 0.15,
      max: 1,
      about: 'How deeply the warming hide glue shifts from pale straw (0.15) toward rich honey amber (1).',
    },
    potScale: {
      default: 1,
      min: 0.65,
      max: 1.45,
      about: 'Overall width and scale of the double-walled glue pot and burner assembly.',
    },
    burnerGlow: {
      default: 1,
      min: 0.35,
      max: 1.8,
      about: 'Height and radiance of the low burner flames warming the base of the water jacket.',
    },
    simmerRate: {
      default: 14,
      min: 3,
      max: 30,
      about: 'Simmer bubbles lifting per second from the warm water jacket gap and glue surface.',
    },
    steamRate: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Warm vapour wisps rising per second off the simmering pot; 0 for none.',
    },
    emberCount: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Small burner sparks lifting per second from the flame tips; 0 for none.',
    },
  },
  variants: {
    coldStart: {
      about: 'A freshly lit pot just beginning to warm, with pale straw glue, low flames and gentle wisps.',
      colors: ['#ecd88b', '#4d7c8f', '#ff9840', '#fff9dc'],
      params: { heatRise: 0.45, amberTint: 0.2, burnerGlow: 0.55, simmerRate: 5, steamRate: 4, emberCount: 4 },
      volume: 0.7,
    },
    honeyBoil: {
      about: 'A hot, vigorously simmering pot of deep honey-amber glue over bright flames with thick steam.',
      colors: ['#d96a14', '#8c3210', '#ffb830', '#fff0b0'],
      params: { heatRise: 1.7, amberTint: 0.96, burnerGlow: 1.65, simmerRate: 26, steamRate: 20, emberCount: 20 },
      intensity: 1.25,
    },
    alchemist: {
      about: 'An arcane tall copper cauldron simmering with emerald resin over a violet spirit burner.',
      colors: ['#36d97e', '#1a6b54', '#c94aff', '#e0ff9c'],
      params: { jacketDepth: 1.32, heatRise: 1.4, simmerRate: 22, steamRate: 16 },
      pitch: 1.15,
    },
    cloudyKettle: {
      about: 'A milky cloud rises from the bottom of an open kettle as the blue water heats up.',
      colors: ['#91d7ef', '#165373', '#c3d6db', '#f7fcff'],
      params: { potScale: 1.25, jacketDepth: 1.25, heatRise: 1.55, burnerGlow: 0.85, simmerRate: 16, steamRate: 6, emberCount: 0 },
      parts: { burner: { colors: ['#ffb848', '#573d34', '#fc7628', '#ffdf91'] }, innerPot: { off: true } },
      glow: 0.16,
      speed: 0.55,
    },
    benchMini: {
      about: 'A compact benchtop glue pot without rising steam or burner sparks, for a quiet background prop.',
      params: { potScale: 0.72, jacketDepth: 0.8, steamRate: 0, emberCount: 0, simmerRate: 8 },
      parts: { steam: { off: true }, embers: { off: true } },
      volume: 0.55,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
