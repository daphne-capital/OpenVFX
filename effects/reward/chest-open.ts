import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { chestRays, chestSeam } from '../../shapes/chest-open.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'rayWidth' | 'motes' | 'rayHeight' | 'rays' | 'opening' | 'fountain' | 'sparkles' | 'pool';

const UP = Math.PI / 2;
const DURATION = 1.6;
const SEAM_TIME = 0.15;
const RAY_END = 1.0;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Both versions share one builder; `calm` is the reduced-motion one: steady rays, gentler fountain, no shake or zoom. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = fx.intensity;
  const k = Math.sqrt(fx.intensity);
  const opening = fx.p.opening;
  const rayHeight = fx.p.rayHeight;
  const rayWidth = fx.p.rayWidth;
  const rays = Math.round(fx.p.rays);
  const fountain = fx.p.fountain * (calm ? 0.58 : 1);
  const poolR = fx.p.pool;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  // Over a light background some themes darken `core` to deep ink; keep un-recoloured golden light warm and bright there.
  // When recoloured (whole effect or per-part), paint primary, secondary and accent so every colour in a game's list shows.
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.gold) ? 'core' : 'gold';
  const cPrim = (part: string): Role => (fx.recoloured(part) ? 'primary' : 'gold');
  const cSec = (part: string): Role => (fx.recoloured(part) ? 'secondary' : 'gold');
  const cAcc = (part: string): Role => (fx.recoloured(part) ? 'accent' : hot);
  const moteTrail: readonly Role[] = [cAcc('motes'), cPrim('motes'), cSec('motes')];
  const sparkleTrail: readonly Role[] = [cAcc('sparkles'), cAcc('sparkles'), cPrim('sparkles')];

  const rayStart = 0.14;
  const rayDur = RAY_END - rayStart;

  // ---- 1. Soft pool of light spreading on the floor around the chest (drawn underneath the opening and rays).
  if (poolR >= 0.15) {
    const floorPos: readonly [number, number] = [0, -0.34];
    if (flat) {
      // Flat themes: crisp concentric ground light rings that expand and thin away cleanly without turning into a solid disc.
      fx.shape(solidRing, {
        name: 'pool',
        space: 'ground',
        at: rayStart,
        dur: 0.96,
        pos: floorPos,
        size: (u) => (u >= 0.96 ? 0 : poolR * 0.92),
        color: cPrim('pool'),
        color2: cAcc('pool'),
        glow: 0,
        p: {
          radius: keys([0, 0.24], [0.22, 0.76], [0.65, 0.84], [1, 0.88]),
          width: keys([0, 0.08], [0.2, 0.18], [0.58, 0.14], [0.95, 0]),
        },
      });
      fx.shape(solidRing, {
        name: 'pool',
        space: 'ground',
        at: rayStart,
        dur: 0.42,
        pos: floorPos,
        size: (u) => (u >= 0.96 ? 0 : poolR * 1.18 * k),
        color: cSec('pool'),
        color2: cPrim('pool'),
        glow: 0,
        p: { radius: ramp(0.24, 0.94, ease.outCubic), width: ramp(0.14, 0) },
      });
    } else {
      fx.shape(glow, {
        name: 'pool',
        space: 'ground',
        at: rayStart,
        dur: 1.18,
        pos: floorPos,
        size: ramp(poolR * 0.38, poolR * 1.25, ease.outCubic),
        color: cPrim('pool'),
        color2: cAcc('pool'),
        glow: 0.85,
        alpha: keys([0, 0], [0.14, 0.74], [0.56, 0.56], [1, 0]),
        p: { power: 1.65 },
      });
      fx.shape(ring, {
        name: 'pool',
        space: 'ground',
        at: rayStart,
        dur: 0.44,
        pos: floorPos,
        size: poolR * 1.18 * k,
        color: cSec('pool'),
        color2: cPrim('pool'),
        alpha: fall(0.18, ease.out),
        glow: 0.75,
        p: { radius: ramp(0.18, 0.92, ease.outCubic), width: ramp(0.14, 0.02, ease.out), bloom: 0.6 },
      });
    }
  }

  // ---- 2. Leaking line of light from the chest seam for 0.15 s, then handing off cleanly to the bursting rays.
  const seamDur = 0.23;
  const popU = SEAM_TIME / seamDur;
  fx.shape(chestSeam, {
    name: 'seam',
    at: 0,
    dur: seamDur,
    pos: [0, 0],
    size: [(u) => (u >= 0.98 ? 0 : opening * 0.78), (u) => (u >= 0.98 ? 0 : 0.44)],
    color: cPrim('seam'),
    color2: cAcc('seam'),
    glow: soft ? 0.95 : 0.14,
    alpha: 1,
    p: {
      width: (u) => (u < popU ? 0.62 + 0.28 * ease.out(u / popU) : 0.9 * (1 - 0.25 * ((u - popU) / (1 - popU)))),
      thick: (u) => {
        if (u < popU) return (0.14 + 0.16 * ease.in(u / popU)) * Math.sqrt(chunk);
        return 0.3 * Math.sqrt(chunk) * (1 - ease.in((u - popU) / (1 - popU)));
      },
      leak: (u) => (u < popU ? 0.3 + 0.7 * ease.in(u / popU) : 1 - (u - popU) / (1 - popU)),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 3. Widening fan of light rays bursting up out of the opening at 0.15 s and fading cleanly by 1.0 s.
  const maxFan = Math.min(1.08, 0.68 * rayWidth);
  const rayHalfH = rayHeight * 0.56;
  const rayHalfW = Math.max(opening * 0.85, rayHeight * Math.sin(maxFan) * 0.96 + opening * 0.48);
  const openingUv = Math.min(0.46, (opening * 0.48) / rayHalfW);

  fx.shape(chestRays, {
    name: 'rays',
    at: rayStart,
    dur: rayDur,
    // Place uv.y = -0.86 (the chest opening mouth inside the shader) right on y = 0.
    pos: [0, rayHalfH * 0.86],
    size: [(u) => (u >= 0.97 ? 0 : rayHalfW), (u) => (u >= 0.97 ? 0 : rayHalfH)],
    color: cPrim('rays'),
    color2: cAcc('rays'),
    color3: cSec('rays'),
    glow: soft ? 0.9 : 0.14,
    alpha: flat ? 1 : keys([0, 0], [0.08, 1], [0.55, 0.92], [1, 0]),
    p: {
      fan: (u) => {
        const minFan = Math.min(maxFan * 0.45, 0.28);
        if (u < 0.36) return minFan + (maxFan - minFan) * ease.outCubic(u / 0.36);
        return maxFan * (1 - 0.14 * ease.in((u - 0.36) / 0.64));
      },
      reach: (u) => {
        if (u < 0.22) return 0.18 + 0.82 * ease.outCubic(u / 0.22);
        if (u < 0.56) return 1;
        return Math.max(0, 1 - ease.in((u - 0.56) / 0.41));
      },
      rays,
      opening: openingUv,
      rayWidth: (u) => (u < 0.56 ? 1 : Math.max(0, 1 - ease.in((u - 0.56) / 0.41))),
      mouth: (u) => {
        if (u < 0.18) return ease.out(u / 0.18);
        if (u < 0.55) return 1;
        return Math.max(0, 1 - ease.in((u - 0.55) / 0.4));
      },
      solid: flat ? 1 : 0,
    },
  });

  // ---- 4. Gold motes spilling upward out of the opening like a fountain and drifting down around the chest by 1.6 s.
  fx.sprites({
    name: 'motes',
    at: rayStart,
    sprite: 'mote',
    count: fx.p.motes * n,
    emit: 0.44,
    life: [0.76, 0.96],
    from: { shape: 'line', from: [-opening * 0.42, 0.02], to: [opening * 0.42, 0.02] },
    dir: UP,
    spread: 1.32,
    speed: [3.2 * fountain, 5.6 * fountain],
    gravity: 6.4,
    drag: 0.92,
    size: [0.06, 0.105],
    sizeOver: keys([0, 0.25], [0.14, 1], [0.76, 0.82], [1, 0]),
    alphaOver: fade(0.06, 0.34),
    wobble: { amp: 0.08, freq: 2.1 },
    color: moteTrail,
    glow: soft ? 1 : 0.25,
  });

  // ---- 5. Small twinkling star sparkles spilling upward with the fountain and settling gently around the chest.
  if (fx.p.sparkles >= 1) {
    fx.sprites({
      name: 'sparkles',
      at: rayStart + 0.01,
      sprite: 'flare',
      count: fx.p.sparkles * n,
      emit: 0.48,
      life: [0.54, 0.94],
      from: { shape: 'line', from: [-opening * 0.46, 0.05], to: [opening * 0.46, 0.05] },
      dir: UP,
      spread: 1.45,
      speed: [2.7 * fountain, 4.9 * fountain],
      gravity: 4.8,
      drag: 1.18,
      size: [0.105, 0.185],
      sizeOver: keys([0, 0.2], [0.18, 1], [0.55, 0.78], [0.78, 0.96], [1, 0]),
      alphaOver: fade(0.06, 0.32),
      rot: [0, 1.57],
      spin: calm ? 0 : [-4, 4],
      color: sparkleTrail,
      glow: soft ? 1 : 0.3,
    });
  }

  // ---- 6. Warm treasure light, joyful subtle feel and reveal sound.
  fx.light({
    name: 'light',
    at: 0,
    dur: 1.32,
    pos: [0, 0.35],
    color: cPrim('light'),
    intensity: keys([0, 0.2], [0.11, 0.75], [0.18, calm ? 1.4 : 2.3], [0.55, 1.15], [1, 0]),
    radius: rayHeight * 1.8 + 1.5,
  });
  if (!calm) fx.feel({ at: SEAM_TIME, shake: 0.09, zoom: 0.025 });
  fx.sound('rise', { at: 0, pitch: 1.15, volume: 0.45 });
  fx.sound('coin', { at: SEAM_TIME, pitch: 1.05, volume: 0.72 });
  fx.sound('sparkle', { at: SEAM_TIME + 0.03, pitch: 1.25, volume: 0.65 });
  fx.sound('sparkle', { at: 0.56, pitch: 1.5, volume: 0.32 });
}

export default defineEffect({
  id: 'reward.chest-open',
  title: 'Chest open',
  category: 'reward',
  objects: [],
  use: 'A treasure chest or loot box opens: light leaks from the seam, a fan of rays bursts upward and gold motes spill out like a fountain. Place it on the chest opening.',
  find: {
    en: ['chest open', 'treasure chest', 'loot box', 'open chest', 'treasure reveal', 'loot burst', 'golden rays', 'reward fountain'],
    zh: ['开宝箱', '宝箱打开', '开启战利品', '金光喷涌', '宝箱光芒', '开箱奖励'],
  },
  events: ['chest.open'],
  timing: 'once',
  duration: DURATION,
  extent: 2.5,
  center: [0, 0.72],
  // Combined extremes (rayHeight 3.6, rayWidth 1.75, fountain 1.7, pool 2.4): reaches ~5.2 units from [0, 0.72].
  extentMax: 5.5,
  params: {
    rayWidth: { default: 1, min: 0.45, max: 1.75, about: 'How wide the upward fan of light rays opens out from the chest; 1 is a medium heroic fan.' },
    motes: { default: 28, min: 6, max: 56, about: 'How many gold motes spill upward out of the chest like a fountain and drift down around it.' },
    rayHeight: { default: 2.3, min: 1.2, max: 3.6, about: 'How high the fan of light rays reaches above the opening, in units.' },
    rays: { default: 7, min: 3, max: 11, about: 'Number of distinct light shafts in the upward fan; rounded to a whole number.' },
    opening: { default: 0.9, min: 0.45, max: 1.6, about: 'Width of the chest seam and opening slit in units; 0.9 suits a standard treasure chest.' },
    fountain: { default: 1, min: 0.5, max: 1.7, about: 'How high and wide the fountain of gold motes and sparkles leaps before drifting down.' },
    sparkles: { default: 18, min: 0, max: 38, about: 'How many small twinkling star sparkles spill out with the motes; 0 turns them off.' },
    pool: { default: 1.35, min: 0, max: 2.4, about: 'Radius of the soft pool of light spreading across the floor around the chest, in units; 0 turns it off.' },
  },
  variants: {
    legendary: {
      about: 'A grand legendary chest opening: blazing amber-orange rays soaring tall and wide with a rich fountain of motes and sparkles.',
      colors: ['#ff9d1c', '#ff4d00', '#fff2b0'],
      params: { rayWidth: 1.55, rayHeight: 3.2, rays: 11, motes: 48, sparkles: 34, fountain: 1.4, pool: 2.1 },
      shake: 1.6,
      zoom: 1.6,
    },
    epic: {
      about: 'A mystical violet loot box: tall purple rays and lively lavender sparkles rising with a bright floor pool.',
      colors: ['#c06bff', '#6222d8', '#f3dcff'],
      params: { rayWidth: 0.85, rayHeight: 2.8, rays: 7, motes: 34, sparkles: 28, fountain: 1.25 },
      pitch: 1.12,
    },
    cursed: {
      about: 'A haunted emerald-green chest: narrow eerie rays, slower heavy drift and no twinkling sparkles.',
      colors: ['#5cff6a', '#167a3e', '#d6ffdb'],
      params: { rayWidth: 0.65, rays: 5, motes: 24, sparkles: 0, fountain: 0.75, pool: 1.6 },
      parts: { sparkles: { off: true } },
      speed: 0.85,
      pitch: 0.78,
    },
    small: {
      about: 'A small wooden coffer or pouch: narrow opening, short modest rays, few motes and no floor pool.',
      params: { opening: 0.5, rayWidth: 0.6, rayHeight: 1.4, rays: 5, motes: 12, sparkles: 8, fountain: 0.65, pool: 0 },
      parts: { pool: { off: true } },
      volume: 0.7,
      shake: 0.4,
    },
    divine: {
      about: 'A radiant pale-gold reliquary: wide soft sky-bright rays with a broad glowing floor pool and buoyant drifting motes.',
      colors: ['#ffe885', '#7be3ff', '#ffffff'],
      params: { rayWidth: 1.45, rayHeight: 2.9, rays: 9, motes: 22, sparkles: 24, pool: 2.2 },
      gravity: 0.55,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
