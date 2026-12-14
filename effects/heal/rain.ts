import { bump, clamp01, defineEffect, ease, fade, fall, keys, pulse, ramp } from '../../core/index.ts';
import type { Fx, Particle, Rgb, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { healBloom, healCloud, healPool } from '../../shapes/heal-rain.ts';

type Params = 'area' | 'rate' | 'height' | 'dropLength' | 'sparkles' | 'ringSize' | 'blooms' | 'cloud';

const UP = Math.PI / 2;
const DOWN = -Math.PI / 2;
/** Two seconds: a whole number of frames in toon (30 at 15 fps) and pixel (24 at 12 fps), so loops never stutter. */
const PERIOD = 2;
/** Seconds the cloud takes to gather open at the start. */
const OPEN = 0.4;
/** Seconds after stop() for the cloud to thin and the last drops to fall and land. */
const RELEASE = 0.9;
/** Drag keeping falling light drops at steady speed while obeying Styling.gravity and Styling.wind. */
const DRAG = 4;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Shared builder for full and reduced-motion healing rain. */
function make(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.area;
  const half = W / 2;
  const H = fx.p.height;
  const n = fx.intensity;
  const cloudK = fx.p.cloud;
  const soft = fx.look.edge > 0.2;
  const coarse = fx.look.theme.pixel > 0;
  const solid = fx.look.solid;
  const chunk = fx.look.chunk;

  // Over a light background some themes shift `core` to a saturated ink or yellow; use `core` only when it is near-white
  // and brighter than `good`, so healing drops never get stray yellow or blue streaks over light backdrops.
  const coreRgb = fx.look.rgb.core;
  const hot: Role = lum(coreRgb) > lum(fx.look.rgb.good) && Math.min(coreRgb[0], coreRgb[1], coreRgb[2]) > 0.55 ? 'core' : 'good';
  // Brief bright sparkle leaving the cloud, then pure luminous healing green for most of the fall.
  const dropColor: readonly Role[] = [hot, 'good', 'good', 'good'];
  const sparkleColor: readonly Role[] = [hot, 'good', 'good'];

  // Soft themes blur small marks inward, so plus-sparkles and drops get slightly more weight there.
  const plusW = 1 + 0.42 * fx.look.edge;
  const dropW = 1 + 0.38 * fx.look.edge;

  // Keep total particles comfortably under frame budget even at rate max and intensity 3.
  const rateBase = fx.p.rate * n;
  const cap = 750 * Math.min(2, Math.max(1, n));
  const est = rateBase * (0.5 + 0.55 * 0.5 + 0.65 * fx.p.sparkles * 0.5);
  const k = Math.min(1, cap / Math.max(1e-6, est));

  // Terminal fall speed so drops cross from cloud underside to ground in ~0.48 s (calmer in reduced motion).
  const fallDur = calm ? 0.52 : 0.48;
  const vDrop = (H + 0.35) / fallDur;
  const landAt = Math.min(0.55, 0.16 + fallDur * 0.78);

  // Clean endings: flat themes shrink solidly to 0 before release ends (no grey ghosts or pixel checkerboards).
  const closeCloudSize = keys([0, 1], [0.2, 0.92], [0.78, 0]);
  const closeCloudAlpha = soft ? keys([0, 1], [0.15, 0.9], [0.84, 0]) : keys([0, 1], [0.76, 1], [0.82, 0]);
  const closePoolSize = keys([0, 1], [0.25, 0.95], [0.82, 0]);
  const closePoolAlpha = soft ? keys([0, 1], [0.2, 0.9], [0.86, 0]) : keys([0, 1], [0.8, 1], [0.85, 0]);
  const closeDrops = solid > 0
    ? { size: keys([0, 1], [0.52, 0.9], [0.84, 0]) }
    : { alpha: keys([0, 1], [0.5, 1], [0.88, 0]) };
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };

  const clipDrop = (p: Particle): void => {
    const topF = ease.smooth(clamp01((H + 0.12 - p.y) / 0.45));
    const botF = clamp01((p.y + 0.08) / 0.24);
    const sideF = ease.smooth(clamp01((half + 0.35 - Math.abs(p.x)) / 0.45));
    const clip = topF * botF * sideF;
    if (solid > 0) {
      if (clip <= 0.1) p.alpha = 0;
      else p.size *= clip ** 0.55;
    } else {
      p.alpha *= clip;
    }
  };

  // ---- 1. Faint pool of healing light lying on the ground under the cloud.
  const poolW = half * 1.15;
  const poolH = half * 0.82;
  const poolFill = coarse ? 0 : soft ? 0.18 : 0.16;
  const poolRim = 0.042 * Math.sqrt(chunk);
  const poolShimmer = calm ? 0 : 0.06;

  fx.shape(healPool, {
    name: 'pool',
    space: 'ground',
    loop: false,
    at: 0.18,
    dur: 0.42,
    size: [poolW, poolH],
    color: 'good',
    color2: hot,
    glow: soft ? 0.62 : 0.12,
    alpha: soft ? fade(0.35, 0) : 1,
    p: {
      radius: ramp(0.25, 0.78, ease.outCubic),
      rim: poolRim,
      fill: poolFill,
      shimmer: 0,
    },
  });
  fx.shape(healPool, {
    name: 'pool',
    space: 'ground',
    at: 0.6,
    dur: PERIOD,
    size: [poolW, poolH],
    color: 'good',
    color2: hot,
    glow: soft ? 0.62 : 0.12,
    alpha: soft ? (u) => 0.72 + 0.14 * pulse(1)(u) : 1,
    p: { radius: 0.78, rim: poolRim, fill: poolFill, shimmer: poolShimmer },
    close: { size: closePoolSize, alpha: closePoolAlpha },
  });

  // ---- 2. Soft low cloud of healing glow hovering ~3 units above the area.
  const cloudW = half * 1.24 * (0.86 + 0.14 * cloudK);
  const cloudH = 1.05 * cloudK * (0.88 + 0.12 * (W / 4.8));
  const cloudPos = [0, H + 0.12] as const;

  if (soft) {
    // Broad soft atmospheric halo behind the cloud in soft-light themes.
    fx.shape(glow, {
      name: 'cloud',
      loop: false,
      dur: OPEN,
      pos: cloudPos,
      size: [cloudW * 1.15, cloudH * 1.35],
      color: 'good',
      color2: hot,
      glow: 0.85,
      alpha: ramp(0, 0.34, ease.outCubic),
      p: { radius: 0.92, power: 2.1 },
    });
    fx.shape(glow, {
      name: 'cloud',
      at: OPEN,
      dur: PERIOD,
      pos: cloudPos,
      size: [cloudW * 1.15, cloudH * 1.35],
      color: 'good',
      color2: hot,
      glow: 0.85,
      alpha: (u) => 0.3 + 0.08 * pulse(1)(u),
      p: { radius: 0.92, power: 2.1 },
      close: { size: closeCloudSize, alpha: closeCloudAlpha },
    });
  }

  // Cloud body: gathers in on start, breathes gently while sustained, thins cleanly on stop.
  fx.shape(healCloud, {
    name: 'cloud',
    loop: false,
    dur: OPEN,
    pos: cloudPos,
    size: [cloudW, cloudH],
    color: 'good',
    color2: hot,
    glow: soft ? 0.72 : 0.12,
    alpha: soft ? ramp(0.15, 0.92, ease.outCubic) : 1,
    p: { billow: cloudK, pulse: 0, glow: soft ? 0.8 : 0, scale: ramp(0.22, 1, ease.outBack) },
  });
  fx.shape(healCloud, {
    name: 'cloud',
    at: OPEN,
    dur: PERIOD,
    pos: cloudPos,
    size: [cloudW, cloudH],
    color: 'good',
    color2: hot,
    glow: soft ? 0.72 : 0.12,
    alpha: soft ? (u) => 0.86 + 0.08 * pulse(1)(u) : 1,
    p: { billow: cloudK, pulse: calm ? 0 : 0.85, glow: soft ? 0.8 : 0, scale: 1 },
    close: { size: closeCloudSize, alpha: closeCloudAlpha },
  });

  // ---- 3. Steady thin drops of healing light falling from the cloud underside.
  const dropRate = rateBase * k * (calm ? 0.75 : 1);
  fx.sprites({
    name: 'drops',
    at: 0.16,
    sprite: 'streak',
    rate: dropRate,
    life: 0.5,
    from: { shape: 'box', w: W * 0.86, h: 0.25, at: [0, H - 0.1] },
    dir: DOWN,
    spread: 0.04,
    speed: [vDrop * 0.88, vDrop * 1.12],
    drag: DRAG,
    gravity: DRAG * vDrop,
    size: [0.045 * dropW, 0.072 * dropW],
    aspect: [4.8 * fx.p.dropLength, 7.6 * fx.p.dropLength],
    rot: 'velocity',
    color: dropColor,
    alpha: coarse ? 1 : 0.92,
    alphaOver: 1,
    glow: soft ? 0.88 : 0.18,
    each: clipDrop,
    close: closeDrops,
  });

  // ---- 4. Small ripple rings on the floor where drops land.
  // Heavy-outline cartoon themes ink both sides of a thin 'ring' mark into a black circle; there a bright 'mote'
  // disc splash keeps the healing green vivid with a crisp outer ink line.
  const floorBox = { shape: 'box' as const, w: W * 0.84, h: W * 0.42, at: [0, 0] as const };
  const ringRate = dropRate * 0.55;
  const ringSprite = fx.look.outline > 0.08 ? 'mote' : 'ring';
  const ringSpec = {
    name: 'rings',
    space: 'ground' as const,
    flat: true,
    sprite: ringSprite as 'mote' | 'ring',
    life: [0.34, 0.5] as const,
    from: floorBox,
    size: fx.look.outline > 0.08
      ? ([0.11 * fx.p.ringSize, 0.17 * fx.p.ringSize] as const)
      : ([0.23 * fx.p.ringSize, 0.36 * fx.p.ringSize] as const),
    sizeOver: ramp(0.3, 1, ease.outCubic),
    color: dropColor,
    alpha: coarse ? 1 : 0.85,
    alphaOver: fade(0.08, 0.45),
    glow: soft ? 0.78 : 0.12,
  };
  fx.sprites({ ...ringSpec, at: landAt, rate: ringRate, close: shrinkOut });
  fx.sprites({ ...ringSpec, when: 'stop', count: Math.max(2, ringRate * 0.32), emit: 0.28, life: [0.22, 0.3] });

  // ---- 5. Tiny upright plus-shaped sparkles popping where drops land.
  const sparkleRate = dropRate * 0.62 * fx.p.sparkles;
  if (sparkleRate > 0) {
    const sparkleSpec = {
      name: 'sparkles',
      sprite: 'cross' as const,
      life: [0.36, 0.5] as const,
      from: { shape: 'box' as const, w: W * 0.84, h: 0.35, at: [0, 0.1] as const },
      dir: UP,
      spread: 0.35,
      speed: [0.55, 1.15] as const,
      gravity: -1.35,
      drag: 0.65,
      size: [0.13 * plusW, 0.195 * plusW] as const,
      sizeOver: bump(0.28),
      rot: [-0.1, 0.1] as const,
      color: sparkleColor,
      alpha: coarse ? 1 : 0.96,
      alphaOver: fade(0.1, 0.35),
      glow: soft ? 0.94 : 0.16,
    };
    fx.sprites({ ...sparkleSpec, at: landAt, rate: sparkleRate, close: shrinkOut });
    fx.sprites({ ...sparkleSpec, when: 'stop', count: Math.max(2, sparkleRate * 0.3), emit: 0.28, life: [0.22, 0.3] });
  }

  // ---- 6. Occasional brighter hero drops landing with a larger floor bloom and plus-sparkle burst.
  const bloomCount = calm ? 0 : Math.round(fx.p.blooms);
  const heroFall = 0.36;
  const vHero = (H + 0.2) / heroFall;
  const bloomClose = {
    size: keys([0, 1], [0.42, 0]),
    alpha: keys([0, 1], [0.42, 1], [0.46, 0]),
  };
  for (let j = 0; j < bloomCount; j += 1) {
    const lane = bloomCount > 1 ? j / (bloomCount - 1) - 0.5 : 0;
    const jitter = (fx.rand.next() - 0.5) * (0.32 / Math.max(1, bloomCount));
    const bx = (lane * 0.54 + jitter) * W;
    const by = (fx.rand.next() - 0.5) * Math.min(0.35, W * 0.08);
    const t0 = 0.35 + (j * 1.15) / Math.max(1, bloomCount);
    const tLand = t0 + heroFall;
    const bloomSize = (0.82 + 0.2 * fx.rand.next()) * fx.p.ringSize;

    // Bright hero drop streaking down from the cloud to (bx, by).
    fx.sprites({
      name: 'blooms',
      at: t0,
      dur: PERIOD,
      loop: true,
      sprite: 'streak',
      count: 1,
      life: heroFall,
      from: { shape: 'point', at: [bx, H - 0.08] },
      dir: DOWN,
      spread: 0,
      speed: vHero,
      drag: DRAG,
      gravity: DRAG * vHero,
      size: 0.095 * dropW,
      aspect: 6.2 * fx.p.dropLength,
      rot: 'velocity',
      color: [hot, 'good'],
      alpha: 1,
      alphaOver: 1,
      glow: soft ? 1 : 0.25,
      each: clipDrop,
      close: closeDrops,
    });

    // Larger expanding floor bloom at the exact landing moment and spot.
    const activeWindow = 0.34;
    fx.shape(healBloom, {
      name: 'blooms',
      space: 'ground',
      at: tLand,
      dur: PERIOD,
      loop: true,
      pos: [bx, by],
      size: bloomSize,
      color: 'good',
      color2: hot,
      glow: soft ? 0.92 : 0.2,
      alpha: (u) => {
        if (u >= activeWindow) return 0;
        const w = u / activeWindow;
        return solid > 0 ? (w < 0.84 ? 1 : 0) : fall(0.22, ease.out)(w);
      },
      p: {
        radius: (u) => 0.16 + 0.68 * ease.outCubic(clamp01(u / activeWindow)),
        width: (u) => {
          const w = clamp01(u / activeWindow);
          return solid > 0 ? 0.16 * (1 - ease.out(w)) : 0.14 * (1 - 0.8 * ease.out(w));
        },
        core: (u) => {
          if (coarse) return 0;
          const w = clamp01(u / activeWindow);
          return (soft ? 0.72 : 0.42) * (1 - ease.outCubic(w));
        },
        bloom: soft ? 1 : 0,
      },
      close: bloomClose,
    });

    // Small cluster of bright plus-signs lifting off the hero bloom (omitted when sparkles is 0).
    if (fx.p.sparkles > 0) {
      fx.sprites({
        name: 'blooms',
        at: tLand,
        dur: PERIOD,
        loop: true,
        sprite: 'cross',
        count: Math.max(1, Math.round(3 * Math.sqrt(n) * Math.min(1.5, fx.p.sparkles))),
        emit: 0.08,
        life: [0.38, 0.5],
        from: { shape: 'disc', r: 0.22 * fx.p.ringSize, at: [bx, by + 0.08] },
        dir: UP,
        spread: 0.75,
        speed: [0.85, 1.5],
        gravity: -1.55,
        drag: 0.6,
        size: [0.13 * plusW, 0.19 * plusW],
        sizeOver: bump(0.28),
        rot: [-0.1, 0.1],
        color: sparkleColor,
        alpha: 1,
        alphaOver: fade(0.08, 0.35),
        glow: soft ? 1 : 0.2,
        close: shrinkOut,
      });
    }
  }

  // ---- 7. Gentle scene lighting under the cloud.
  fx.light({
    name: 'light',
    pos: [0, H * 0.45],
    color: 'good',
    intensity: (u) => 0.7 + 0.25 * pulse(1)(u),
    radius: W * 1.15,
    close: { alpha: keys([0, 1], [0.8, 0]) },
  });

  // ---- Audio: warm healing chord on cast, shimmering light rain loop while active, soft sparkle chime on stop.
  fx.sound('heal', { at: 0, volume: 0.65 });
  fx.sound('rain', { at: 0.15, loop: true, volume: Math.min(0.75, 0.26 + 0.0075 * fx.p.rate), pitch: 1.32 });
  fx.sound('sparkle', { when: 'stop', volume: 0.45, pitch: 1.1 });
}

export default defineEffect({
  id: 'heal.rain',
  title: 'Healing rain',
  category: 'heal',
  use: 'A spell heals everyone in an area by raining light from an overhead cloud: play it at the ground centre of the area and stop it when the spell ends.',
  find: {
    en: ['healing rain', 'heal rain', 'rain of light', 'aoe heal', 'area heal', 'party heal', 'restoration rain', 'healing shower', 'regen rain'],
    zh: ['治疗之雨', '治愈之雨', '群体治疗', '范围回血', '光雨治疗', '生命甘霖'],
  },
  events: ['heal', 'buff.regen'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.25,
  extent: 3.3,
  // Centred mid-way between the floor pool (y = 0) and the hovering cloud (y = 3).
  center: [0, 1.5],
  // At area 9, height 4.5, cloud 1.6 and ringSize 1.8, the cloud and blooms reach ~6.1 units from (0, 1.5).
  extentMax: 6.4,
  params: {
    area: { default: 4.8, min: 2.2, max: 9, about: 'Width of the healing rain area on the ground and the glowing cloud above it, in units.' },
    rate: { default: 42, min: 12, max: 90, about: 'Light drops falling from the cloud per second.' },
    height: { default: 3, min: 1.8, max: 4.5, about: 'Height of the glowing healing cloud above the ground, in units.' },
    dropLength: { default: 1, min: 0.5, max: 2, about: 'Length of the falling light streaks: 0.5 short droplets, 2 long glowing threads.' },
    sparkles: { default: 1, min: 0, max: 2.2, about: 'How many plus-shaped sparkles pop up where drops land; 0 leaves floor rings only.' },
    ringSize: { default: 1, min: 0.5, max: 1.8, about: 'Size of the small floor ripple rings and hero blooms where drops land.' },
    blooms: { default: 2, min: 0, max: 4, about: 'Brighter hero drops per 2 s cycle that land with a larger healing bloom; 0 for steady rain only. Rounded to a whole number.' },
    cloud: { default: 1, min: 0.4, max: 1.6, about: 'Thickness and puffiness of the glowing cloud gathering overhead.' },
  },
  variants: {
    sanctuary: {
      about: 'A broad golden-white blessing shower covering a wide party with four radiant floor blooms.',
      colors: ['#ffe066', '#e09f24', '#fff5b8', '#ffffff'],
      params: { area: 7.5, rate: 68, blooms: 4, cloud: 1.35 },
    },
    mist: {
      about: 'A quiet, slow restorative drizzle with fine droplets, sparse sparkles and no large blooms.',
      speed: 0.7,
      params: { rate: 18, dropLength: 0.65, sparkles: 0.45, blooms: 0, cloud: 0.75 },
      parts: { pool: { opacity: 0.55 } },
    },
    manaShower: {
      about: 'A sparkling sapphire mana rain of long light streaks and bright blooms, with no plus signs.',
      colors: ['#47a8ff', '#2458d6', '#9ce6ff', '#eef9ff'],
      glow: 1.25,
      params: { rate: 56, dropLength: 1.45, sparkles: 0, blooms: 3 },
    },
    natureDew: {
      about: 'A lush spring-green woodland shower from a low, full cloud with big ripples and rich plus-sparkles.',
      colors: ['#66f28a', '#249956', '#d8ff7a', '#f2ffe8'],
      params: { height: 2.3, rate: 52, sparkles: 1.8, ringSize: 1.4, cloud: 1.4 },
    },
    crimsonDrain: {
      about: 'A crimson blood-magic shower falling from a deep ruby cloud with heavy, vivid floor blooms.',
      colors: ['#ff4066', '#8c1230', '#ff99aa', '#ffe6eb'],
      params: { rate: 60, dropLength: 1.35, blooms: 4, ringSize: 1.25 },
      parts: { cloud: { colors: ['#991a38', '#4d0a1a', '#ff6680'] } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
