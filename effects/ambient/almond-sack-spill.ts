import { bump, clamp01, defineEffect, ease, fade, keys, lerp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { flagstoneNutHeap, wovenJuteSack } from '../../shapes/ambient-almond-sack-spill.ts';

type Params =
  | 'pourRate'
  | 'seamWidth'
  | 'nutCount'
  | 'sackSize'
  | 'spillReach'
  | 'heapHeight'
  | 'dustPuffs';

const DURATION = 1.5;

function compose(fx: Fx<Params>, reduced: boolean): void {
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const lightBg = fx.look.backdrop === 'light' ? 1 : 0;
  const k = Math.sqrt(fx.intensity);

  const pour = fx.p.pourRate;
  const seamW = fx.p.seamWidth;
  const sackScale = fx.p.sackSize * k;
  const reach = fx.p.spillReach * k;
  const heapH = fx.p.heapHeight;

  const activeDur = 1.32;
  const uToT = (u: number): number => u * activeDur;

  // Clean opening & exit envelope finishing by 1.32 s so flat & pixel themes leave zero ghosts by 1.5 s.
  const openEnv = (u: number): number => {
    const t = uToT(u);
    if (t < 0.09) return ease.outCubic(t / 0.09);
    if (t > 1.12) return Math.max(0, 1 - ease.in((t - 1.12) / (activeDur - 1.12)));
    return 1;
  };

  // Seam splits briskly from 0.06..0.22 s, stays parted while almonds gush, then sags as the sack empties.
  const seamOpen = (u: number): number => {
    const t = uToT(u);
    return ease.outCubic(clamp01((t - 0.06) / 0.16));
  };
  const sackSag = (u: number): number => {
    const t = uToT(u);
    return ease.inOut(clamp01((t - 0.16) / 0.92));
  };

  // Pour timing: starts thin, thickens at mid-pour, then slows to a trickle (scaled by pourRate).
  const pourStart = 0.10;
  const pourDur = Math.max(0.55, Math.min(1.02, 0.92 / Math.sqrt(pour)));
  const pourEnd = Math.min(1.16, pourStart + pourDur);

  // Grounded courtyard geometry: sack rests flush on left stone step, torn lip pours downward-right onto flagstones.
  const sackPos: readonly [number, number] = [-0.76 * k, -0.02 * k];
  const lipX = sackPos[0] + 0.44 * sackScale;
  const lipY = sackPos[1] - 0.08 * sackScale;
  const heapX = 0.56 * reach;
  const heapY = -0.78 * k;

  const hot: Role = lightBg > 0.5 ? 'accent' : 'core';

  // 1. Courtyard flagstones spanning under the sack ledge & growing conical heap of pale almonds at bottom-right.
  const floorCenterX = (sackPos[0] + heapX) * 0.5 + 0.06 * k;
  const floorHalfW = Math.max(1.55 * k, (heapX - sackPos[0]) * 0.5 + 0.92 * k);
  const floorHalfH = (0.74 + 0.14 * heapH) * k;
  const heapOffNorm = clamp01(((heapX - floorCenterX) / Math.max(floorHalfW, 0.1) + 1) * 0.5) * 2 - 1;

  fx.shape(flagstoneNutHeap, {
    name: 'nutHeap',
    at: 0,
    dur: activeDur,
    pos: [floorCenterX, heapY + 0.30 * k],
    size: [floorHalfW, floorHalfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: flat ? 1 : fade(0.06, 0.14),
    glow: flat ? 0 : 0.28,
    p: {
      open: openEnv,
      fill: (u) => ease.outCubic(clamp01((uToT(u) - (pourStart + 0.12)) / Math.max(0.35, pourDur * 0.85))),
      heapH,
      heapOffX: heapOffNorm,
      lightBg,
    },
  });

  // 2. Fine sunlit nut-meal & jute dust puffs lifting behind the pour (drawn behind stream & almonds so nuts stay crisp).
  const totalDust = Math.round(fx.p.dustPuffs * fx.intensity * (reduced ? 0.45 : 1));
  if (totalDust > 0) {
    const dustSize = flat
      ? (pixel ? [0.08 * k, 0.12 * k] as const : [0.085 * k, 0.135 * k] as const)
      : [0.14 * k, 0.26 * k] as const;
    const dustEmit = Math.max(0.22, Math.min(0.55, pourEnd - pourStart));
    const dustMaxLife = Math.max(0.26, Math.min(0.46, 1.36 - (pourStart + 0.06 + dustEmit)));

    fx.sprites({
      name: 'sackDust',
      at: pourStart + 0.06,
      emit: dustEmit,
      count: totalDust,
      sprite: 'puff',
      life: [dustMaxLife * 0.65, dustMaxLife],
      from: { shape: 'line', from: [lipX, lipY + 0.10 * k], to: [heapX + 0.20 * reach, heapY + 0.14 * k] },
      dir: Math.PI / 2,
      spread: 1.0,
      speed: [0.35 * k, 0.82 * k],
      gravity: -1.35,
      drag: 1.9,
      size: dustSize,
      sizeOver: flat ? keys([0, 0.4], [0.25, 1], [0.72, 0.55], [0.721, 0]) : bump(0.35),
      color: ['accent', 'primary', 'secondary'],
      alpha: flat ? 1 : 0.54,
      alphaOver: flat ? fade(0, 0) : fade(0.15, 0.45),
      glow: flat ? 0 : 0.25,
    });
  }

  // 3. Plump leaning woven jute sack resting on the left stone ledge with stitched seam ripping open.
  const sackQuad = 0.96 * sackScale;
  fx.shape(wovenJuteSack, {
    name: 'juteSack',
    at: 0,
    dur: activeDur,
    pos: sackPos,
    size: sackQuad,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? 1 : fade(0.05, 0.14),
    glow: flat ? 0 : 0.22,
    p: {
      open: openEnv,
      seamOpen,
      seamW,
      sag: reduced ? 0 : sackSag,
      lightBg,
    },
  });

  // 4. Curving pour stream arching out of the torn lip onto the flagstones: thin -> thickens -> slows to a trickle.
  const streamMaxW = (0.095 + 0.065 * Math.sqrt(pour * seamW)) * k * (flat ? 1.15 : 1);
  fx.ribbon({
    name: 'pourStream',
    at: pourStart,
    dur: pourEnd - pourStart,
    segments: 20,
    path: (s, u) => {
      const x = lerp(lipX, heapX - 0.06 * reach, s);
      const drop = s * s;
      const arch = Math.sin(s * Math.PI) * 0.14 * k * (1 - 0.28 * u);
      const y = lerp(lipY, heapY + 0.06 * k, drop) + arch;
      return [x, y];
    },
    head: (u) => ease.outCubic(clamp01(u / 0.22)),
    tail: (u) => ease.in(clamp01((u - 0.72) / 0.28)),
    width: (u) => {
      const thick = keys([0, 0.35], [0.24, 1], [0.52, 0.92], [0.82, 0.32], [1, 0])(u);
      return streamMaxW * thick;
    },
    taper: (s) => 0.62 + 0.38 * Math.sin(s * Math.PI),
    color: [hot, 'primary', 'accent'],
    alpha: flat ? 1 : fade(0.06, 0.22),
    glow: flat ? 0 : 0.45,
  });

  // 5. Individual tumbling pale almonds pouring out of the torn lip and bouncing across the flagstones (real gravity).
  const totalNuts = Math.round(fx.p.nutCount * fx.intensity * (reduced ? 0.5 : 1));
  const pourNuts = Math.max(4, Math.round(totalNuts * 0.62));
  const hopNuts = Math.max(3, totalNuts - pourNuts);
  const nutSize = pixel ? [0.072 * k, 0.102 * k] as const : [0.064 * k, 0.105 * k] as const;
  const nutEmit = Math.max(0.28, (pourEnd - pourStart) * 0.78);
  const nutMaxLife = Math.max(0.24, Math.min(0.44, 1.36 - (pourStart + 0.04 + nutEmit)));

  fx.sprites({
    name: 'almonds',
    at: pourStart + 0.04,
    emit: nutEmit,
    count: pourNuts,
    sprite: 'shard',
    life: [nutMaxLife * 0.65, nutMaxLife],
    from: { shape: 'line', from: [lipX - 0.04 * k, lipY - 0.07 * seamW * k], to: [lipX + 0.04 * k, lipY + 0.07 * seamW * k] },
    dir: -0.18,
    spread: reduced ? 0.22 : 0.45,
    speed: [1.5 * reach * Math.sqrt(pour), 2.8 * reach * Math.sqrt(pour)],
    gravity: 9.0,
    drag: 0.45,
    size: nutSize,
    aspect: pixel ? [1, 1.4] : [1.45, 2.0],
    rot: pixel ? 0 : [0, 3.14],
    spin: pixel || reduced ? 0 : [-7, 7],
    sizeOver: flat ? keys([0, 0.55], [0.15, 1], [0.76, 0.6], [0.761, 0]) : keys([0, 0.5], [0.12, 1], [0.8, 0.85], [1, 0.15]),
    color: [hot, 'primary', 'accent'],
    alphaOver: flat ? fade(0, 0) : fade(0.05, 0.28),
    glow: flat ? 0 : 0.45,
  });

  // Scattered almonds hopping lightly off the landing heap across the flagstones.
  const hopStart = pourStart + 0.22;
  const hopEmit = Math.max(0.22, Math.min(0.52, pourEnd - hopStart));
  const hopMaxLife = Math.max(0.22, Math.min(0.42, 1.38 - (hopStart + hopEmit)));

  fx.sprites({
    name: 'almonds',
    at: hopStart,
    emit: hopEmit,
    count: hopNuts,
    sprite: 'shard',
    life: [hopMaxLife * 0.62, hopMaxLife],
    from: { shape: 'line', from: [heapX - 0.24 * reach, heapY + 0.06 * k], to: [heapX + 0.30 * reach, heapY + 0.06 * k] },
    dir: Math.PI * 0.36,
    spread: reduced ? 0.5 : 1.15,
    speed: reduced ? [0.7 * k, 1.25 * k] : [1.25 * k, 2.55 * k],
    gravity: 8.6,
    drag: 0.9,
    size: nutSize,
    aspect: pixel ? [1, 1.35] : [1.4, 1.95],
    rot: pixel ? 0 : [0, 3.14],
    spin: pixel || reduced ? 0 : [-9, 9],
    sizeOver: flat ? keys([0, 0.55], [0.15, 1], [0.75, 0.55], [0.751, 0]) : keys([0, 0.5], [0.12, 1], [0.78, 0.8], [1, 0.1]),
    color: ['primary', 'accent', 'secondary'],
    alphaOver: flat ? fade(0, 0) : fade(0.05, 0.3),
    glow: flat ? 0 : 0.38,
  });

  // Subtle warm courtyard sunlight catch on the spilling almonds.
  fx.light({
    name: 'nutHeap',
    pos: [heapX * 0.5, heapY * 0.3],
    color: 'primary',
    intensity: (u) => 0.55 * fade(0.14, 0.32)(u),
    radius: 2.2 * k,
  });

  // Tactile audio: cloth rip, dry cascading pour, and crisp clattering nut taps onto flagstones.
  fx.sound('whoosh', { at: 0.06, volume: 0.4, pitch: 1.15 });
  fx.sound('sweep', { at: pourStart + 0.04, volume: 0.34, pitch: 0.85 + 0.15 * pour });
  fx.sound('pop', { at: pourStart + 0.18, volume: 0.32, pitch: 1.35 });
  fx.sound('pop', { at: pourStart + 0.34, volume: 0.36, pitch: 1.22 });
  fx.sound('pop', { at: pourStart + 0.52, volume: 0.28, pitch: 1.44 });
}

export default defineEffect({
  id: 'ambient.almond-sack-spill',
  title: 'Almond sack spill',
  category: 'ambient',
  kind: 'grains',
  objects: ['juteSack'],
  use: 'A stitched seam on a woven jute sack splits open and pours a curving stream of pale almonds onto courtyard flagstones, thickening and then slowing to a trickle. Play for market spills, broken grain sacks, crate mishaps or harvest pickups.',
  find: {
    en: ['almond spill', 'jute sack', 'grain pour', 'torn seam', 'burlap bag', 'market spill', 'nuts bouncing', 'flagstone spill'],
    zh: ['杏仁倾洒', '麻袋破口', '粮食撒落', '粗布袋', '集市洒豆', '坚果弹落'],
  },
  events: ['break.wood', 'item.drop'],
  timing: 'once',
  duration: DURATION,
  extent: 2.05,
  extentMax: 2.65,
  source: 'almond-sack-spill/torn-almond-sack-seam-pour',
  params: {
    pourRate: { default: 1, min: 0.45, max: 2, about: 'How briskly and thickly the almond stream gushes out of the torn seam before slowing to a trickle.' },
    seamWidth: { default: 1, min: 0.4, max: 2, about: 'How wide the split jute seam opens along the sack lip.' },
    nutCount: { default: 28, min: 8, max: 56, about: 'How many tumbling almonds spill from the sack and hop across the flagstones.' },
    sackSize: { default: 1, min: 0.65, max: 1.5, about: 'Size of the leaning woven jute sack.' },
    spillReach: { default: 1, min: 0.6, max: 1.6, about: 'How far rightward the almond arc and flagstone heap spread.' },
    heapHeight: { default: 1, min: 0.45, max: 1.8, about: 'How high the mound of pale almonds piles up on the flagstones.' },
    dustPuffs: { default: 12, min: 0, max: 28, about: 'Fine nut-meal and jute dust puffs lifting from the rip and landing heap; 0 for none.' },
  },
  variants: {
    goldenRoast: {
      about: 'A brisk, wide gush of warm toasted amber almonds pouring from a split burlap sack with sunlit dust.',
      colors: ['#f5b041', '#87431d', '#ffe8a3'],
      params: { pourRate: 1.7, seamWidth: 1.65, nutCount: 44, dustPuffs: 22 },
    },
    pistachioSlump: {
      about: 'A steady fan of pale pistachio-green nuts piling into a tall heap on moss-tinted flagstones.',
      colors: ['#8ee07b', '#3f6236', '#f4f1a8'],
      params: { heapHeight: 1.55, spillReach: 1.25, nutCount: 36, pourRate: 1.2 },
    },
    pinholeTrickle: {
      about: 'A slow, narrow trickle of a few almonds slipping through a tiny tear with no dust puffs.',
      scale: 0.85,
      params: { pourRate: 0.55, seamWidth: 0.48, nutCount: 12, dustPuffs: 0 },
      parts: { sackDust: { off: true } },
    },
    spiceMarket: {
      about: 'A vibrant saffron-crimson market spill cascading far across the stones in a dense, dusty shower.',
      colors: ['#ff6b4a', '#7c2d3e', '#ffd452'],
      params: { spillReach: 1.45, pourRate: 1.75, nutCount: 52, dustPuffs: 26, sackSize: 1.22 },
    },
    stepGrains: {
      about: 'Pale oat-colored grains hopping off an upper stone step, bouncing down onto the lower landing and gathering in a soft dusty drift.',
      colors: ['#f0e2c2', '#787269', '#dac69a'],
      params: { nutCount: 56, heapHeight: 0.45, spillReach: 1.25, pourRate: 1.35, sackSize: 0.65, dustPuffs: 10 },
      parts: {
        juteSack: { off: true },
        pourStream: { off: true },
        nutHeap: { offset: [0, 0.44], stretch: [1, 1.56] },
        almonds: { colors: ['#fff9eb', '#f0e2c2', '#d8c498'], offset: [0, -0.14], stretch: [1, 0.72], size: 1.05 },
        sackDust: { offset: [0, -0.06], stretch: [1, 0.76] },
      },
    },
    coloredGrainFan: {
      about: 'A wide fan of vivid dyed grains spilling across the floor into a bright low spread with colored dust.',
      colors: ['#ff4d79', '#1fd6c2', '#ffd23f'],
      density: 2.5,
      scale: 1.12,
      gravity: 0.62,
      params: { pourRate: 1.9, seamWidth: 2, nutCount: 56, sackSize: 0.65, spillReach: 1.55, heapHeight: 0.82, dustPuffs: 12 },
      parts: {
        juteSack: { off: true },
        pourStream: { off: true },
        nutHeap: { colors: ['#ff5c77', '#4e4a60', '#ffd23f'], stretch: [1.15, 0.82], offset: [0, -0.04] },
        almonds: { colors: ['#1fd6c2', '#ff4d79', '#ffd23f'], offset: [0.04, -0.08], stretch: [1.14, 0.66], size: 1.12 },
        sackDust: { colors: ['#ffd23f', '#1fd6c2', '#ff4d79'], offset: [0.16, -0.18], stretch: [1.12, 0.64], size: 0.95 },
      },
    },
  },
  build(fx) {
    compose(fx, false);
  },
  reduced(fx) {
    compose(fx, true);
  },
});
