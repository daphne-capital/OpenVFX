import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { skyBloom, skyCloud, skyRing, skyShaft } from '../../shapes/sky-call.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param =
  | 'shaftWidth'
  | 'height'
  | 'rings'
  | 'ringThickness'
  | 'clouds'
  | 'motes'
  | 'bloomSize'
  | 'sparks';

const DURATION = 2.0;
const ARRIVE = 1.4;
const DOWN = -Math.PI / 2;
const UP = Math.PI / 2;

/**
 * Sky summon: clouds of light gather overhead in 0.4 s, a wide gentle shaft opens down to
 * the origin, rings of light descend slowly one by one and settle on the floor while motes
 * drift down, and a final radiant bloom on the floor marks the arrival at 1.4 s.
 * `calm` is the reduced-motion version: steady clouds and shaft, gentle ring glides, no shake.
 */
function buildSkyCall(fx: Fx<Param>, calm: boolean): void {
  const W = fx.p.shaftWidth * 0.5;
  const H = fx.p.height;
  const ringCount = Math.round(fx.p.rings);
  const ringThick = fx.p.ringThickness;
  const cloudScale = fx.p.clouds;
  const bloomR = fx.p.bloomSize;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const glowAmt = flat ? 0 : 0.85;
  const chunk = fx.look.chunk;

  // ---- 1. Gathering clouds of light overhead (0.0 -> 0.4 s gather, hold steadily, part cleanly by 1.72 s)
  const cloudDur = 1.72;
  fx.shape(skyCloud, {
    name: 'clouds',
    at: 0,
    dur: cloudDur,
    pos: [0, H],
    size: [W * 2.1 * cloudScale * k, 1.05 * cloudScale * k],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: flat ? 0 : 0.72,
    alpha: flat ? 1 : keys([0, 0], [0.14, 0.92], [0.80, 0.88], [1, 0]),
    p: {
      open: keys([0, 0], [0.23, 1], [0.80, 0.98], [0.97, 0]),
      drift: calm ? 0 : 1,
      cleft: keys([0, 0], [0.20, 1], [0.76, 1], [0.85, 1.2], [0.97, 0]),
    },
  });

  // ---- 2. Wide, gentle shaft opening downward from the clouds onto the origin (0.24 -> 1.60 s)
  // Retracts smoothly right as the arrival bloom opens, so no thin vertical stick lingers over the bloom.
  const shaftAt = 0.24;
  const shaftDur = 1.36;
  const sAt = (sec: number): number => (sec - shaftAt) / shaftDur;
  fx.shape(skyShaft, {
    name: 'shaft',
    at: shaftAt,
    dur: shaftDur,
    pos: [0, H * 0.5],
    size: [W * 1.48 * k, H * 0.54],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: flat ? 0 : 0.78,
    alpha: flat ? 1 : keys([0, 0], [0.12, 0.88], [sAt(ARRIVE), 1], [0.92, 0.42], [1, 0]),
    p: {
      reach: (u) => ease.outCubic(Math.min(1, u / 0.26)),
      width: keys([0, 0.22], [0.24, 1], [sAt(ARRIVE), 1.06], [0.88, 0.62], [0.98, 0]),
      surge: calm ? 0 : keys([0, 0], [sAt(1.26), 0], [sAt(ARRIVE), 1], [sAt(1.52), 0.2], [1, 0]),
      shimmer: calm ? 0 : 1,
    },
  });

  // ---- 3. Descending rings of light (staggered down the shaft, settling on the floor cleanly before the bloom)
  for (let i = 0; i < ringCount; i += 1) {
    const frac = ringCount === 1 ? 0.5 : i / (ringCount - 1);
    const start = ringCount === 1 ? 0.46 : 0.36 + frac * 0.36;
    const dur = ringCount === 1 ? 0.94 : 0.82;
    const landU = 0.64;
    const startY = calm ? H * (0.58 - 0.10 * frac) : H * 0.86;
    const rx = W * 1.50 * k;
    const ry = rx * 0.37;
    const baseW = (flat ? 0.165 : 0.135) * ringThick * (flat ? Math.sqrt(chunk) : 1);
    const ringSpin = i * 1.15;

    fx.shape(skyRing, {
      name: 'rings',
      at: start,
      dur,
      pos: (u) => {
        const t = Math.min(1, u / landU);
        const y = startY * (1 - ease.inOut(t));
        return [0, y];
      },
      size: [rx, ry],
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: glowAmt,
      alpha: flat ? 1 : keys([0, 0], [0.10, 0.96], [landU, 1], [0.86, 0.72], [1, 0]),
      p: {
        radius: (u) => {
          if (u < landU) {
            const t = u / landU;
            return 0.56 + 0.18 * ease.out(t);
          }
          const s = (u - landU) / (1 - landU);
          return 0.74 + 0.16 * ease.outCubic(s);
        },
        width: (u) => {
          if (u < 0.08) return baseW * (0.30 + 0.70 * (u / 0.08));
          if (u < landU) return baseW;
          const s = Math.min(1, (u - landU) / (0.94 - landU));
          return baseW * (1 - ease.in(s));
        },
        spin: calm ? ringSpin : (u) => ringSpin + u * 2.2,
        glint: calm ? 0.25 : 1,
      },
    });
  }

  // ---- 4. Drifting motes falling gently down through the shaft under real gravity
  if (fx.p.motes >= 1) {
    const gFall = 2.4 * (H / 3.9);
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      at: 0.28,
      emit: 0.96,
      count: fx.p.motes * n,
      life: [0.46, 0.66],
      from: { shape: 'box', w: W * 1.65 * k, h: H * 0.64, at: [0, H * 0.56] },
      dir: DOWN,
      spread: calm ? 0.25 : 0.6,
      speed: calm ? [0.1, 0.28] : [0.15, 0.45],
      gravity: gFall,
      drag: 0.45,
      wobble: calm ? { amp: 0.03, freq: 0.6 } : { amp: 0.14, freq: 1.4 },
      size: [0.075, 0.13],
      sizeOver: pix
        ? keys([0, 0.25], [0.16, 1], [0.76, 0.85], [1, 0])
        : keys([0, 0.2], [0.18, 1], [0.78, 0.85], [1, 0.2]),
      alphaOver: pix ? undefined : fade(0.14, 0.32),
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0 : 1,
    });
  }

  // ---- 5. Final arrival bloom on the floor at 1.4 s
  const bloomQuad = bloomR * 1.24 * k;
  fx.shape(skyBloom, {
    name: 'bloom',
    space: 'ground',
    at: ARRIVE,
    dur: 0.56,
    pos: [0, 0],
    size: bloomQuad,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: flat ? 0 : 0.9,
    alpha: flat ? 1 : keys([0, 0], [0.14, 0.95], [0.58, 0.78], [1, 0]),
    p: {
      radius: flat
        ? keys([0, 0.16], [0.36, 0.84], [0.64, 0.76], [0.90, 0])
        : (u) => 0.16 + 0.68 * ease.outCubic(Math.min(1, u / 0.52)),
      petals: 8,
      coreR: keys([0, 0.10], [0.22, 0.34], [0.58, 0.24], [0.84, 0]),
      spin: calm ? 0 : ramp(0, 0.45, ease.out),
    },
  });

  if (flat) {
    fx.shape(solidRing, {
      name: 'bloom',
      space: 'ground',
      at: ARRIVE,
      dur: 0.52,
      pos: [0, 0],
      size: bloomQuad,
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: {
        radius: ramp(0.22, 0.90, ease.outCubic),
        width: keys([0, 0.125 * Math.sqrt(chunk)], [0.25, 0.105 * Math.sqrt(chunk)], [0.90, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'bloom',
      space: 'ground',
      at: ARRIVE,
      dur: 0.54,
      pos: [0, 0],
      size: bloomQuad,
      color: 'accent',
      color2: 'core',
      glow: 0.95,
      alpha: keys([0, 0], [0.12, 0.95], [0.55, 0.65], [1, 0]),
      p: {
        radius: ramp(0.20, 0.88, ease.outCubic),
        width: ramp(0.14, 0.03, ease.out),
        bloom: 0.9,
      },
    });
  }

  // ---- 6. Graceful arrival sparks lifting off the floor ring at 1.4 s
  if (fx.p.sparks >= 1) {
    fx.sprites({
      name: 'sparks',
      sprite: 'spark',
      at: ARRIVE,
      emit: 0.08,
      count: fx.p.sparks * n,
      life: [0.28, 0.44],
      from: { shape: 'ring', r: bloomR * 0.72 * k },
      dir: UP,
      spread: calm ? 0.5 : 1.35,
      speed: calm ? [1.0, 2.0] : [1.8, 3.6],
      drag: 1.8,
      gravity: 4.2,
      size: [0.075, 0.115],
      aspect: calm ? [1.4, 2.0] : [1.8, 3.0],
      sizeOver: keys([0, 0.3], [0.18, 1], [0.72, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.08, 0.32),
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0 : 1,
    });
  }

  // ---- 7. Lighting, signal, feel & sound
  fx.light({
    name: 'light',
    at: 0,
    dur: 1.92,
    pos: [0, H * 0.38],
    color: 'primary',
    radius: Math.max(4.5, W * 4.5),
    intensity: keys([0, 0], [0.20, 0.9], [0.68, 1.05], [0.74, 1.75], [0.88, 0.65], [1, 0]),
  });

  fx.signal('arrive', ARRIVE);

  if (!calm) {
    fx.feel({ at: ARRIVE, shake: 0.12, zoom: 0.025 });
  }

  fx.sound('sweep', { at: 0.05, volume: 0.48 });
  fx.sound('sparkle', { at: 0.52, volume: 0.42 });
  fx.sound('heal', { at: ARRIVE - 0.02, volume: 0.78 });
}

export default defineEffect({
  id: 'summon.sky-call',
  title: 'Sky summon',
  category: 'summon',
  use: 'A creature or ally descends slowly from the sky in a column of light and rings. Play it on the ground where the arrival happens.',
  find: {
    en: ['sky summon', 'celestial summon', 'heavenly summon', 'light beam spawn', 'angelic descent', 'beam from sky', 'divine spawn', 'summon beam'],
    zh: ['天降召唤', '光柱召唤', '神圣降临', '天降光柱', '召唤光环', '降临特效'],
  },
  events: ['spawn', 'spawn.enemy'],
  timing: 'once',
  duration: DURATION,
  extent: 3.7,
  extentMax: 5.9,
  center: [0, 1.5],
  elemental: true,
  params: {
    shaftWidth: { default: 2.1, min: 1.0, max: 3.3, about: 'Full width of the descending shaft of light in units; 2.1 frames a character.' },
    height: { default: 3.9, min: 2.6, max: 5.4, about: 'How high above the floor the sky clouds gather and the shaft opens, in units.' },
    rings: { default: 3, min: 1, max: 6, about: 'Number of light rings descending down the shaft to settle on the floor; rounded to a whole number.' },
    ringThickness: { default: 1, min: 0.5, max: 1.8, about: 'Thickness of the descending rings of light: 0.5 gives fine halos, 1.8 bold bands.' },
    clouds: { default: 1, min: 0.55, max: 1.6, about: 'Spread and fullness of the luminous clouds gathering overhead.' },
    motes: { default: 30, min: 0, max: 64, about: 'Light motes drifting down through the shaft during the descent; 0 for none.' },
    bloomSize: { default: 1.65, min: 0.85, max: 2.5, about: 'Radius of the final arrival bloom and ring on the floor, in units.' },
    sparks: { default: 18, min: 0, max: 38, about: 'Arrival sparks lifting off the floor when the bloom opens; 0 for none.' },
  },
  variants: {
    celestial: {
      about: 'A golden angelic descent: a broad sunlit shaft, five fine halos, lush clouds and abundant drifting motes.',
      colors: ['#ffd966', '#ff9e2c', '#fff6b8'],
      params: { shaftWidth: 2.6, rings: 5, ringThickness: 0.75, clouds: 1.3, motes: 46 },
    },
    voidCall: {
      about: 'A dark violet rift-call from above: a narrow indigo beam, two thick magenta rings and no arrival sparks.',
      colors: ['#8c4dff', '#31126e', '#ff5cc8'],
      params: { shaftWidth: 1.35, rings: 2, ringThickness: 1.5, clouds: 1.15, motes: 20, sparks: 0 },
    },
    boss: {
      about: 'A grand boss summoning pillar: a towering wide shaft, six bold rings, a huge arrival bloom and stronger tremor.',
      colors: ['#ff5a36', '#9e1928', '#ffd166'],
      params: { shaftWidth: 2.9, height: 5.0, rings: 6, ringThickness: 1.3, bloomSize: 2.25, sparks: 32 },
      shake: 1.8,
    },
    gentle: {
      about: 'A quiet, compact sky call: a slender low beam, two fine rings, sparse motes and a slower pace.',
      colors: ['#6be6ff', '#2c7be5', '#c8f7ff'],
      speed: 0.82,
      params: { shaftWidth: 1.25, height: 3.0, rings: 2, ringThickness: 0.65, clouds: 0.75, motes: 12, bloomSize: 1.1, sparks: 8 },
    },
    emerald: {
      about: 'A verdant nature call: a lush green shaft with warm golden rings and a rich shower of drifting motes.',
      colors: ['#4ce67c', '#187a48', '#ffe066'],
      params: { shaftWidth: 2.25, rings: 4, clouds: 1.25, motes: 48, bloomSize: 1.85, sparks: 24 },
    },
  },
  build(fx) {
    buildSkyCall(fx, false);
  },
  reduced(fx) {
    buildSkyCall(fx, true);
  },
});
