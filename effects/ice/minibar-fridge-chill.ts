import { clamp01, defineEffect, fade, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { minibarChillMist, minibarDoorSeal, minibarLightWedge } from '../../shapes/ice-minibar-fridge-chill.ts';

type Params =
  | 'sliverWidth'
  | 'sealGlow'
  | 'fadeSpeed'
  | 'wedgeLength'
  | 'doorHeight'
  | 'frostMist'
  | 'chillDrops'
  | 'hingeSkew';

const DURATION = 1.5;
const UP = Math.PI / 2;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** Matches doorOpen in shapes/ice-minibar-fridge-chill.ts. */
function doorOpen(u: number, fadeSpd: number, calm: boolean): number {
  const peakAt = Math.max(0.24, Math.min(0.5, 0.42 / Math.max(fadeSpd, 0.5) ** 0.45));
  const shutAt = Math.max(0.62, Math.min(0.93, 0.92 / Math.max(fadeSpd, 0.5) ** 0.35));
  const v = smoothstep(0.02, peakAt, u) * (1 - smoothstep(peakAt + 0.06, shutAt, u));
  return calm ? v * 0.85 : v;
}

/** Shared builder for full and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const sliver = fx.p.sliverWidth;
  const glow = fx.p.sealGlow;
  const fadeSpd = fx.p.fadeSpeed;
  const len = fx.p.wedgeLength;
  const doorH = fx.p.doorHeight;
  const mist = fx.p.frostMist;
  const skew = fx.p.hingeSkew;
  const phase = fx.rand.next();
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Unified quad centred at [0, 0] across all three shapes with generous padding so halos never clip a border.
  const sealX = -0.34 * len;
  const quadW = Math.max(0.34 * len + 0.82, 0.66 * len + 0.46) + 0.22;
  const quadH = 0.52 * doorH + sliver * 0.96 + Math.abs(skew) * len * 0.48 + 0.46;

  const door = {
    hx: quadW,
    hy: quadH,
    len,
    doorH,
    sliver,
    glow,
    fadeSpd,
    skew,
    solid: flat ? 1 : 0,
    calm: calm ? 1 : 0,
    phase,
  };

  // ---- 1. Expanding and narrowing wedge of cold white fridge light spilling across the hotel carpet.
  fx.shape(minibarLightWedge, {
    name: 'lightWedge',
    dur: DURATION * 0.94,
    pos: [0, 0],
    size: [quadW, quadH],
    color: 'core',
    color2: 'primary',
    color3: 'accent',
    glow: 0.92,
    p: { ...door, width: 0.1 * Math.sqrt(chunk) },
  });

  // ---- 2. Low tendrils of cold fridge mist curling out along the lower carpet edge of the light wedge.
  fx.shape(minibarChillMist, {
    name: 'chillMist',
    dur: DURATION * 0.94,
    pos: [0, 0],
    size: [quadW, quadH],
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    glow: 0.52,
    p: { ...door, mist, width: 0.08 * Math.sqrt(chunk) },
  });

  // ---- 3. Chilled minibar cabinet jamb, rubber seal gasket, and swinging door leaf.
  fx.shape(minibarDoorSeal, {
    name: 'doorSeal',
    dur: DURATION * 0.94,
    pos: [0, 0],
    size: [quadW, quadH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: 0.24,
    p: { ...door, width: 0.1 * Math.sqrt(chunk) },
  });

  // ---- 4. Luminous vertical light sliver ribbon hugging the parting rubber seal edge.
  const sealRibW = (0.085 + 0.045 * Math.min(glow, 1.8)) * Math.sqrt(chunk);
  fx.ribbon({
    name: 'sealEdge',
    dur: DURATION * 0.88,
    path: (s, u): Vec2 => {
      const o = doorOpen(u, fadeSpd, calm);
      const x = sealX + 0.04 + 0.08 * o;
      const y = (s - 0.5) * doorH * (0.68 + 0.28 * o);
      return [x, y];
    },
    width: (u) => {
      const o = doorOpen(u, fadeSpd, calm);
      return o < 0.06 ? 0 : sealRibW * o;
    },
    taper: (s) => Math.sin(s * Math.PI),
    color: ['accent', 'core', 'primary'],
    alpha: (u) => {
      const o = doorOpen(u, fadeSpd, calm);
      if (o < 0.06) return 0;
      return flat ? 1 : clamp01(o * 1.15);
    },
    glow: 0.96,
    segments: 16,
  });

  // ---- 5. Heavy cold vapour droplets tumbling out of the open minibar threshold and sinking onto the carpet.
  const dropCount = Math.round(fx.p.chillDrops * 0.58 * k);
  const dropSize = pix ? keys([0, 0.35], [0.16, 1], [0.7, 0.8], [1, 0]) : keys([0, 0.25], [0.18, 1], [0.75, 0.82], [1, 0.15]);
  const dropAlpha = pix ? undefined : fade(0.12, 0.38);
  fx.sprites({
    name: 'frostDrops',
    at: 0.1,
    sprite: 'mote',
    count: dropCount,
    emit: 0.42,
    life: [0.34, 0.56],
    from: { shape: 'line', from: [sealX + 0.14, -doorH * 0.36], to: [sealX + 0.24, doorH * 0.22] },
    dir: skew * 0.45,
    spread: 0.65,
    speed: calm ? [0.45, 0.95] : [0.95, 1.95],
    gravity: calm ? 1.1 : 2.5,
    drag: 1.4,
    size: [0.068, 0.125],
    sizeOver: dropSize,
    alphaOver: dropAlpha,
    color: ['core', 'primary', 'accent'],
    glow: 0.85,
  });

  // ---- 6. Crisp floating frost crystals & condensation sparkles catching the widening light wedge.
  const sparkCount = Math.round(fx.p.chillDrops * 0.42 * k);
  fx.sprites({
    name: 'iceSparkles',
    at: 0.14,
    sprite: 'shard',
    count: sparkCount,
    emit: 0.4,
    life: [0.28, 0.52],
    from: { shape: 'box', w: len * 0.55, h: doorH * 0.65, at: [sealX + len * 0.36, skew * len * 0.14] },
    dir: UP,
    spread: 1.1,
    speed: calm ? [0.12, 0.28] : [0.28, 0.68],
    gravity: calm ? -0.45 : -1.15,
    drag: 1.5,
    size: [0.052, 0.095],
    aspect: [1.15, 1.85],
    sizeOver: pix ? keys([0, 0.4], [0.16, 1], [0.7, 0.78], [1, 0]) : keys([0, 0.3], [0.16, 1], [1, 0.2]),
    alphaOver: pix ? undefined : fade(0.1, 0.38),
    color: ['core', 'accent', 'secondary'],
    glow: 0.9,
  });

  // ---- 7. Cold interior fridge light spilling across the floor and snapping off when the door latches.
  fx.light({
    name: 'fridgeLight',
    dur: DURATION * 0.92,
    pos: [sealX + len * 0.25, 0],
    color: 'primary',
    intensity: (u) => doorOpen(u, fadeSpd, calm) * Math.min(1.8, 0.75 + 0.65 * glow),
    radius: len * 1.9 + 1.2,
  });

  // ---- Tactile door-seal suction open, chilly sparkle, and muffled magnetic latch thud on close.
  const closeAt = Math.min(DURATION * 0.88, DURATION * (0.86 / Math.max(fadeSpd, 0.6) ** 0.32));
  fx.feel({ at: closeAt, shake: 0.04, zoom: 0.012 });
  fx.sound('whoosh', { at: 0.04, volume: 0.34, pitch: 1.15 });
  fx.sound('sparkle', { at: 0.22, volume: 0.3, pitch: 1.38 });
  fx.sound('pop', { at: closeAt, volume: 0.36, pitch: 0.64 });
}

export default defineEffect({
  id: 'ice.minibar-fridge-chill',
  title: 'Minibar Fridge Chill',
  category: 'ice',
  kind: 'lightcast',
  objects: ['doorSeal'],
  source: 'minibar-fridge-chill/minibar-door-seal-sliver',
  use: 'A thin wedge of white light and low cold mist slip past a minibar rubber door seal across the dark carpet, widen, and narrow shut as the door swings closed. Play it facing along the door spill when a chilled cabinet, hatch or freezer opens.',
  find: {
    en: [
      'minibar',
      'fridge chill',
      'door seal sliver',
      'light wedge',
      'cold mist',
      'refrigerator light',
      'frost spill',
      'hotel fridge',
      'door light spill',
    ],
    zh: ['迷你吧冰箱', '冷气外泄', '门缝光楔', '冰箱冷雾', '寒气', '门缝白光'],
  },
  events: ['chest.open'],
  timing: 'once',
  duration: DURATION,
  extent: 2.3,
  // At max params (wedgeLength 3.3, doorHeight 1.65, sliverWidth 1.25, hingeSkew 0.35): quadW ~2.86, quadH ~3.06.
  extentMax: 3.3,
  elemental: true,
  params: {
    sliverWidth: {
      default: 0.72,
      min: 0.3,
      max: 1.25,
      about: 'How wide the wedge of cold light fans open across the carpet at peak door swing, in units.',
    },
    sealGlow: {
      default: 1,
      min: 0.35,
      max: 1.85,
      about: 'Brightness and halo intensity of the white light slipping past the rubber door seal.',
    },
    fadeSpeed: {
      default: 1,
      min: 0.65,
      max: 1.55,
      about: 'How quickly the minibar door swings shut and narrows the light wedge back into the dark.',
    },
    wedgeLength: {
      default: 2.25,
      min: 1.2,
      max: 3.3,
      about: 'How far the cold wedge of fridge light stretches across the floor along +x, in units.',
    },
    doorHeight: {
      default: 1.15,
      min: 0.7,
      max: 1.65,
      about: 'Height of the minibar cabinet door and vertical glowing seal sliver, in units.',
    },
    frostMist: {
      default: 1,
      min: 0.2,
      max: 1.8,
      about: 'Volume and reach of the low cold mist curling out of the open minibar onto the carpet.',
    },
    chillDrops: {
      default: 18,
      min: 0,
      max: 44,
      about: 'Sinking cold vapour droplets and floating frost sparkles spilling out when the door opens; 0 for none.',
    },
    hingeSkew: {
      default: 0.16,
      min: -0.35,
      max: 0.35,
      about: 'Upward or downward slant of the spilled light wedge across the carpet; 0 aims straight along +x.',
    },
  },
  variants: {
    midnightHotel: {
      about: 'A dim midnight hotel room minibar: crisp pale cyan-white wedge spilling across a dark navy floor with gentle mist.',
      colors: ['#8ce8ff', '#1b3556', '#d6f7ff'],
      params: { sliverWidth: 0.78, sealGlow: 1.15, wedgeLength: 2.5, frostMist: 1.15 },
    },
    deepFreeze: {
      about: 'A frosty sub-zero freezer crack: intense sapphire-ice beam, heavy billowing cold vapour, and dense sinking frost droplets.',
      colors: ['#45c4ff', '#102d66', '#9cf2ff'],
      glow: 1.3,
      params: { sliverWidth: 1.1, sealGlow: 1.6, frostMist: 1.65, chillDrops: 38 },
    },
    quickPeek: {
      about: 'A sleepy guest cracking the door open a narrow sliver and shutting it briskly with minimal cold mist.',
      speed: 1.3,
      params: { sliverWidth: 0.38, fadeSpeed: 1.45, wedgeLength: 1.55, frostMist: 0.4, chillDrops: 8 },
    },
    warmPantry: {
      about: 'A vintage incandescent pantry fridge bulb: warm amber-cream doorway spill over mahogany trim with no ice sparkles.',
      colors: ['#ffd078', '#522f1c', '#fff0c2'],
      params: { sealGlow: 1.25, sliverWidth: 0.85, frostMist: 0.45 },
      parts: { iceSparkles: { off: true } },
    },
    lightsOutMist: {
      about: 'A low bank of blue-grey cold mist lingers in the dark after the lights go out.',
      colors: ['#a3c9dc', '#58799a', '#c4e7fa'],
      speed: 0.32,
      glow: 0.1,
      params: { doorHeight: 0.7, sliverWidth: 1.15, wedgeLength: 3.3, hingeSkew: -0.08, fadeSpeed: 0.65, frostMist: 1.8, chillDrops: 0 },
      parts: { lightWedge: { off: true }, doorSeal: { off: true }, sealEdge: { off: true }, fridgeLight: { off: true } },
    },
    underDoorFog: {
      about: 'Pale grey fog creeps out beneath a dark door and curls along the floor.',
      colors: ['#b4c0ca', '#536170', '#e0e7eb'],
      speed: 0.32,
      glow: 0.08,
      params: {
        doorHeight: 1.65, sliverWidth: 0.78, sealGlow: 0.35, wedgeLength: 2.65,
        hingeSkew: -0.04, fadeSpeed: 0.7, frostMist: 1.8, chillDrops: 0,
      },
      parts: { lightWedge: { off: true }, sealEdge: { off: true }, fridgeLight: { off: true } },
    },
    miniCooler: {
      about: 'A compact under-desk mini cooler cracking open with a short narrow light wedge and no cold vapour particles.',
      params: { doorHeight: 0.75, wedgeLength: 1.3, sliverWidth: 0.5, chillDrops: 0 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
