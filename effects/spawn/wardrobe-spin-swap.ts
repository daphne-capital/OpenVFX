import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { claspEmblem, tabardSweep } from '../../shapes/spawn-wardrobe-spin-swap.ts';

type Params =
  | 'sweepWidth'
  | 'wipeAngle'
  | 'hemLag'
  | 'pleatFolds'
  | 'crestSize'
  | 'sashWidth'
  | 'linenShreds'
  | 'threadSparks';

/** Rotate a 2D point by angle (radians). */
const rot = (x: number, y: number, c: number, s: number): [number, number] => [c * x - s * y, s * x + c * y];

function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const W = fx.p.sweepWidth;
  const ang = fx.p.wipeAngle;
  const lag = fx.p.hemLag;
  const folds = Math.round(fx.p.pleatFolds);
  const crest = fx.p.crestSize;
  const sashW = fx.p.sashWidth;
  const cs = Math.cos(ang);
  const sn = Math.sin(ang);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // 1. Upright heraldic tabard swept diagonally from shoulder to hip while old linen dissolves ahead.
  const tabardDur = calm ? 0.66 : 0.72;
  const tabardSize = W * 1.48;
  fx.shape(tabardSweep, {
    name: 'tabard',
    at: 0,
    dur: tabardDur,
    size: tabardSize,
    color: 'primary',
    color2: own('tabard') ? 'primary' : 'secondary',
    color3: own('tabard') ? 'primary' : 'accent',
    glow: soft ? 0.32 : 0,
    alpha: flat ? 1 : keys([0, 0.2], [0.07, 1], [0.84, 1], [1, 0]),
    p: {
      progress: calm ? ramp(0.06, 0.96, ease.inOut) : ramp(0.03, 1, ease.inOut),
      angle: ang,
      lag: calm ? lag * 0.55 : lag,
      folds,
      open: keys([0, 0.4], [0.06, 1], [0.85, 1], [0.97, 0]),
    },
  });

  // 2. Twin wide spinning cloth sash ribbons wrapping around the shoulders and weighted flared hem.
  const sashDur = calm ? 0.54 : 0.60;
  const head = ramp(0, 1, ease.outCubic);
  const tail = keys([0, 0], [0.30, 0], [0.96, 1]);
  const upperPath = (s: number, u: number): [number, number] => {
    const x = (-1.02 + 2.04 * s) * W;
    const arch = Math.sin(s * Math.PI) * 0.40 * W;
    const wave = calm ? 0 : Math.sin(s * Math.PI * 2 - u * 4.5) * 0.05 * W;
    const y = (0.30 - 0.54 * s) * W + arch + wave;
    return rot(x, y, cs, sn);
  };
  const lowerPath = (s: number, u: number): [number, number] => {
    const lagBack = 0.22 * lag * W;
    const x = (-1.00 + 2.00 * s) * W - lagBack * Math.sin(s * Math.PI);
    const dip = -Math.sin(s * Math.PI) * (0.34 + 0.15 * lag) * W;
    const wave = calm ? 0 : Math.cos(s * Math.PI * 2 - u * 4.0) * 0.045 * W;
    const y = (-0.15 - 0.32 * s) * W + dip + wave;
    return rot(x, y, cs, sn);
  };

  fx.ribbon({
    name: 'sashRibbons',
    at: 0.04,
    dur: sashDur,
    path: upperPath,
    head,
    tail,
    width: keys([0, sashW * 1.05], [0.35, sashW * 1.4], [0.88, 0]),
    color: own('sashRibbons')
      ? ['primary', 'primary']
      : soft
        ? ['accent', 'primary', hot('sashRibbons')]
        : ['accent', 'primary'],
    alpha: flat ? 1 : fall(0.75, ease.out),
    glow: soft ? 0.65 : 0,
    segments: 26,
  });

  const lowerDelay = 0.08 + lag * 0.06;
  fx.ribbon({
    name: 'sashRibbons',
    at: lowerDelay,
    dur: sashDur * 0.92,
    path: lowerPath,
    head,
    tail,
    width: keys([0, sashW * 0.92], [0.38, sashW * 1.26], [0.88, 0]),
    color: own('sashRibbons')
      ? ['primary', 'primary']
      : soft
        ? ['secondary', 'accent', hot('sashRibbons')]
        : ['secondary', 'accent'],
    alpha: flat ? 1 : fall(0.75, ease.out),
    glow: soft ? 0.55 : 0,
    segments: 26,
  });

  // 3. Chest heraldic clasp emblem & armoury lamp glow at the swap lock-in moment.
  const swapTime = 0.34;
  const cx = 0;
  const cy = 0.12 * W;
  fx.shape(claspEmblem, {
    name: 'crestFlash',
    at: swapTime - 0.03,
    dur: calm ? 0.36 : 0.42,
    pos: [cx, cy],
    size: crest * 1.26,
    color: 'primary',
    color2: hot('crestFlash'),
    color3: own('crestFlash') ? 'primary' : 'accent',
    glow: soft ? 0.85 : 0,
    alpha: flat ? 1 : keys([0, 0], [0.16, 1], [0.68, 0.95], [1, 0]),
    p: {
      radius: keys([0, 0.12], [0.22, 0.72], [0.62, 0.62], [0.92, 0.04], [1, 0]),
      width: keys([0, 0.06], [0.22, 0.16], [0.66, 0.11], [0.94, 0]),
      spin: calm ? 0 : ramp(-0.22, 0.08, ease.outCubic),
    },
  });

  fx.light({
    name: 'crestFlash',
    at: 0.05,
    dur: 0.64,
    pos: [cx, cy],
    color: own('crestFlash') ? 'primary' : 'accent',
    intensity: keys([0, 0.18], [0.44, 1.6 * k], [0.76, 0.55 * k], [1, 0]),
    radius: W * 2.6,
  });

  // Notify game code at the exact chest swap moment so it can switch character outfits.
  fx.signal('swap', swapTime);

  // 4. Dissolving old linen cloth shreds fluttering off ahead of the moving wipe edge (real gravity!).
  const shredCount = Math.round(fx.p.linenShreds * k * (calm ? 0.5 : 1));
  if (shredCount > 0) {
    const halfLen = W * 0.56;
    const shredFrom = rot(0.24 * W, -halfLen, cs, sn);
    const shredTo = rot(0.24 * W, halfLen, cs, sn);
    fx.sprites({
      name: 'linenShreds',
      at: 0.10,
      emit: 0.32,
      sprite: 'petal',
      count: shredCount,
      life: [0.22, 0.34],
      from: { shape: 'line', from: shredFrom, to: shredTo },
      dir: ang,
      spread: 1.0,
      speed: calm ? [0.6, 1.2] : [1.1, 2.2],
      drag: 2.6,
      gravity: 1.9,
      spin: calm ? [-2, 2] : [-7, 7],
      size: [0.08 * Math.sqrt(W), 0.14 * Math.sqrt(W)],
      aspect: [1.2, 2.0],
      sizeOver: keys([0, 0.75], [0.2, 1], [0.82, 0.35], [1, 0]),
      alphaOver: flat ? 1 : fall(0.45, ease.out),
      color: own('linenShreds') ? ['primary'] : ['secondary', 'secondary', 'primary'],
      glow: soft ? 0.2 : 0,
    });
  }

  // 5. Embroidery thread sparks peeling off the luminous wipe seam with buoyant upward drift.
  const sparkCount = Math.round(fx.p.threadSparks * k * (calm ? 0.45 : 1));
  if (sparkCount > 0) {
    const halfLen = W * 0.62;
    const sparkFrom = rot(0.02 * W, -halfLen, cs, sn);
    const sparkTo = rot(0.02 * W, halfLen, cs, sn);
    fx.sprites({
      name: 'threadSparks',
      at: 0.12,
      emit: 0.34,
      sprite: 'spark',
      count: sparkCount,
      life: [0.20, 0.32],
      from: { shape: 'line', from: sparkFrom, to: sparkTo },
      dir: ang,
      spread: 1.7,
      speed: calm ? [0.8, 1.7] : [1.6, 3.1],
      drag: 3.2,
      gravity: -1.4,
      rot: 'velocity',
      size: [0.068 * Math.sqrt(W), 0.115 * Math.sqrt(W)],
      aspect: flat ? [1.2, 1.8] : [2.2, 4.0],
      sizeOver: keys([0, 0.85], [0.25, 1], [0.84, 0.25], [1, 0]),
      alphaOver: flat ? 1 : fall(0.4, ease.out),
      color: own('threadSparks') ? ['primary'] : [hot('threadSparks'), 'accent', 'primary'],
      glow: soft ? 0.95 : 0,
    });
  }

  // 6. Floating tailor motes drifting gently around the revealed outfit as it settles.
  const moteCount = Math.max(5, Math.round((8 + W * 4) * k * (calm ? 0.55 : 1)));
  fx.sprites({
    name: 'clothMotes',
    at: 0.26,
    emit: 0.24,
    sprite: 'mote',
    count: moteCount,
    life: [0.18, 0.28],
    from: { shape: 'disc', r: W * 0.62, at: [0, 0.04 * W] },
    speed: calm ? [0.25, 0.6] : [0.45, 1.1],
    drag: 2.2,
    gravity: -0.9,
    size: [0.052 * Math.sqrt(W), 0.095 * Math.sqrt(W)],
    sizeOver: keys([0, 0.2], [0.25, 1], [0.82, 0.3], [1, 0]),
    alphaOver: flat ? 1 : fall(0.5, ease.out),
    color: own('clothMotes') ? ['primary'] : ['accent', 'secondary', hot('clothMotes')],
    glow: soft ? 0.75 : 0,
  });

  // Subtle camera flourish and crisp cloth-sweep audio cues.
  if (!calm) {
    fx.feel({ at: 0.05, shake: 0.07 });
    fx.feel({ at: swapTime, shake: 0.11, zoom: 0.025 });
  }
  fx.sound('whoosh', { at: 0.02, pitch: 0.92, volume: 0.8 });
  fx.sound('sweep', { at: 0.15, pitch: 1.08, volume: 0.75 });
  fx.sound('sparkle', { at: swapTime, pitch: 1.15, volume: 0.85 });
}

export default defineEffect({
  id: 'spawn.wardrobe-spin-swap',
  title: 'Wardrobe Spin Swap',
  category: 'spawn',
  source: 'wardrobe-spin-swap/tabard-sweep-armoury-door',
  use: 'Play on a character body during an armoury or magical outfit swap, sweeping a weighted embroidered tabard from shoulder to hip as old linen dissolves.',
  find: {
    en: ['wardrobe', 'outfit swap', 'costume change', 'tabard sweep', 'cloth wipe', 'armoury', 'equip', 'cloak swirl', 'dress up'],
    zh: ['换装', '衣橱换装', '战袍拂过', '衣装切换', '布匹擦除', '披风旋转'],
  },
  events: ['spawn', 'respawn', 'ui.confirm'],
  timing: 'once',
  duration: 0.82,
  extent: 1.95,
  extentMax: 3.1,
  elemental: true,
  params: {
    sweepWidth: {
      default: 1.25,
      min: 0.7,
      max: 1.85,
      about: 'Overall width and height of the sweeping tabard curtain and collar sash swirl, in units.',
    },
    wipeAngle: {
      default: 0.36,
      min: -0.75,
      max: 0.75,
      about: 'Diagonal tilt of the shoulder-to-hip cloth sweep, in radians (0 is horizontal).',
    },
    hemLag: {
      default: 0.48,
      min: 0.05,
      max: 0.95,
      about: 'How far the weighted lower hem trails behind the shoulder pull, curving the wipe edge.',
    },
    pleatFolds: {
      default: 4,
      min: 2,
      max: 7,
      about: 'Number of woven wool folds and embroidered trim repeats across the tabard; rounded to a whole number.',
    },
    crestSize: {
      default: 0.72,
      min: 0.38,
      max: 1.2,
      about: 'Radius of the embroidered heraldic clasp emblem flashing at chest centre on the swap, in units.',
    },
    sashWidth: {
      default: 0.16,
      min: 0.06,
      max: 0.3,
      about: 'Thickness of the twin spinning collar-to-hip sash ribbons wrapping the figure, in units.',
    },
    linenShreds: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Number of dissolving old linen cloth shreds fluttering away ahead of the wipe edge; 0 for none.',
    },
    threadSparks: {
      default: 18,
      min: 0,
      max: 38,
      about: 'Number of embroidery stitch sparks shed along the moving swap seam; 0 for none.',
    },
  },
  variants: {
    royalTabard: {
      about: 'Royal ceremonial wool tabard in crimson and burnished gold: wide sweeping mantle, bold crest and lively stitch sparks.',
      colors: ['#b81d38', '#e8d8b8', '#f5b82e'],
      params: { sweepWidth: 1.55, hemLag: 0.65, pleatFolds: 5, crestSize: 1.0, sashWidth: 0.24, threadSparks: 28 },
    },
    armouryMail: {
      about: 'Crisp armoury steel-and-cobalt uniform swap: steep wipe angle, taut low hem lag, fine pleats and compact clasp.',
      colors: ['#2b66c4', '#a8b7cc', '#5de2ff'],
      params: { wipeAngle: 0.62, hemLag: 0.14, pleatFolds: 6, crestSize: 0.54, linenShreds: 6 },
    },
    velvetCloak: {
      about: 'Heavy plum-and-emerald court cloak: deep billowing hem lag, broad velvet sashes and a slower majestic sweep.',
      colors: ['#6c2894', '#2cb87c', '#e6c25a'],
      speed: 0.78,
      params: { sweepWidth: 1.48, hemLag: 0.85, pleatFolds: 3, sashWidth: 0.26, linenShreds: 22 },
    },
    quickChange: {
      about: 'Rapid rogue disguise flick: compact reversed-slant sweep, brisk cadence and clean switch with no trailing shreds.',
      colors: ['#1f9e89', '#d4c4a8', '#ff9f43'],
      speed: 1.35,
      params: { sweepWidth: 0.92, wipeAngle: -0.52, hemLag: 0.22, crestSize: 0.5, linenShreds: 0, threadSparks: 10 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
