import { bump, defineEffect, ease, fade, fall, keys, pulse, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { basaltCobble, cobbleSunPool, cobbleWarmthWave } from '../../shapes/earth-warm-stone-massage-glow.ts';

type StoneParams =
  | 'sunAngle'
  | 'glowDepth'
  | 'cobbleCount'
  | 'stoneScale'
  | 'warmthReach'
  | 'shimmerLift'
  | 'moteRate'
  | 'sheenStrength';

/** 2 s period is a whole number of steps at both 15 fps (toon) and 12 fps (pixel). */
const PERIOD = 2;
const ATTACK = 0.16;
const RELEASE = 0.55;

interface CobbleLayout {
  readonly x: number;
  readonly y: number;
  readonly sx: number;
  readonly sy: number;
  readonly rot: number;
  readonly seed: number;
}

/** Natural asymmetrical flat riverbank cobble layouts for counts 1..5 (back pebbles first, main flat basalt slab in front). */
const LAYOUTS: Record<number, readonly CobbleLayout[]> = {
  1: [{ x: 0, y: -0.06, sx: 1.56, sy: 0.88, rot: -0.05, seed: 0.17 }],
  2: [
    { x: 0.6, y: 0.24, sx: 0.96, sy: 0.58, rot: 0.14, seed: 0.63 },
    { x: -0.22, y: -0.18, sx: 1.42, sy: 0.8, rot: -0.08, seed: 0.19 },
  ],
  3: [
    { x: 0.58, y: 0.28, sx: 0.98, sy: 0.58, rot: 0.14, seed: 0.83 },
    { x: -0.24, y: -0.14, sx: 1.44, sy: 0.8, rot: -0.07, seed: 0.14 },
    { x: 0.74, y: -0.32, sx: 0.7, sy: 0.44, rot: -0.18, seed: 0.41 },
  ],
  4: [
    { x: -0.12, y: 0.42, sx: 0.82, sy: 0.48, rot: 0.08, seed: 0.91 },
    { x: 0.72, y: 0.14, sx: 0.9, sy: 0.54, rot: 0.16, seed: 0.72 },
    { x: -0.82, y: 0.04, sx: 0.72, sy: 0.46, rot: -0.18, seed: 0.37 },
    { x: -0.06, y: -0.28, sx: 1.38, sy: 0.74, rot: -0.05, seed: 0.12 },
  ],
  5: [
    { x: 0.32, y: 0.44, sx: 0.74, sy: 0.46, rot: 0.18, seed: 0.87 },
    { x: -0.56, y: 0.36, sx: 0.72, sy: 0.44, rot: -0.16, seed: 0.53 },
    { x: 0.8, y: -0.04, sx: 0.82, sy: 0.5, rot: 0.12, seed: 0.69 },
    { x: -0.84, y: -0.1, sx: 0.7, sy: 0.44, rot: -0.14, seed: 0.29 },
    { x: -0.04, y: -0.26, sx: 1.32, sy: 0.72, rot: -0.04, seed: 0.11 },
  ],
};

/** Solid shrink-close over the release so flat & soft themes vanish cleanly together by e = 0.58. */
function closeScale(e: number): number {
  if (e < 0.1) return 1 + 0.04 * ease.out(e / 0.1);
  if (e >= 0.58) return 0;
  return 1.04 * (1 - ease.in((e - 0.1) / 0.48));
}

function buildStones(fx: Fx<StoneParams>, calm: boolean): void {
  const { sunAngle, glowDepth, stoneScale, warmthReach, shimmerLift, moteRate, sheenStrength } = fx.p;
  const cobbleCount = Math.max(1, Math.min(5, Math.round(fx.p.cobbleCount)));
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const k = Math.sqrt(fx.intensity);
  const scale = stoneScale * k;
  const stones = LAYOUTS[cobbleCount] ?? LAYOUTS[3]!;
  // Subtle seeded riverbank rotation keeps each seed visually distinct while staying grounded.
  const clusterRot = (fx.rand.next() - 0.5) * 0.22;
  const seedShift = fx.rand.next();
  const cosR = Math.cos(clusterRot);
  const sinR = Math.sin(clusterRot);
  const place = (lx: number, ly: number): [number, number] => [
    (lx * cosR - ly * sinR) * scale,
    (lx * sinR + ly * cosR) * scale,
  ];

  const poolClose = {
    size: (e: number) => (closeScale(e) < 0.24 ? 0 : closeScale(e)),
    alpha: soft ? keys([0, 1], [0.4, 1], [0.56, 0]) : 1,
    p: { scale: keys([0, 1], [0.46, 0.95], [0.56, 0]) },
  };
  const cobbleClose = {
    size: (e: number) => (closeScale(e) < 0.24 ? 0 : closeScale(e)),
    alpha: soft ? keys([0, 1], [0.4, 1], [0.56, 0]) : 1,
    p: { scale: keys([0, 1], [0.46, 0.95], [0.56, 0]) },
  };
  const waveClose = {
    size: closeScale,
    alpha: keys([0, 1], [0.42, 0]),
    p: { width: keys([0, 1], [0.45, 0]) },
  };
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };

  const poolQuad = (1.82 + (cobbleCount > 1 ? 0.24 : 0)) * scale;
  const poolParams = {
    scale: 1,
    sunAngle: sunAngle + clusterRot,
    glowDepth,
    calm: calm ? 1 : 0,
    glow: soft ? 0.55 : 0,
  };
  const waveQuad = 1.98 * warmthReach * scale;
  const waveWidth = (pixel ? 0.068 : flat ? 0.06 : 0.052) * (0.7 + 0.3 * glowDepth);
  const waveParams = {
    width: waveWidth,
    reach: warmthReach,
    calm: calm ? 1 : 0,
    glow: soft ? 0.68 : 0,
  };

  // ---- Flat-theme solid opening (grows smoothly so attack never draws a half-transparent grey slab)
  if (flat) {
    const grow = (u: number): number => 0.32 + 0.68 * ease.outBack(u);
    fx.shape(cobbleSunPool, {
      name: 'sunPool',
      loop: false,
      dur: ATTACK,
      pos: [0, -0.02 * scale],
      size: (u) => poolQuad * grow(u),
      color: 'secondary',
      color2: 'accent',
      color3: hot('sunPool'),
      glow: 0.1,
      p: poolParams,
      close: poolClose,
    });
    for (let i = 0; i < stones.length; i += 1) {
      const s = stones[i]!;
      const [px, py] = place(s.x, s.y);
      fx.shape(basaltCobble, {
        name: 'cobbles',
        loop: false,
        dur: ATTACK,
        pos: [px, py],
        size: [(u) => s.sx * scale * grow(u), (u) => s.sy * scale * grow(u)],
        rot: s.rot + clusterRot,
        color: 'secondary',
        color2: 'primary',
        color3: hot('cobbles'),
        glow: 0.12,
        p: {
          scale: 1,
          sunAngle: sunAngle - s.rot,
          glowDepth,
          sheen: sheenStrength,
          shapeSeed: (s.seed + seedShift) % 1,
          calm: 1,
          glow: 0,
        },
        close: cobbleClose,
      });
    }
  }

  const loopAt = flat ? ATTACK : 0;

  // 1. Sunlit riverbank ground pool and directional afternoon shadow under the cobbles.
  fx.shape(cobbleSunPool, {
    name: 'sunPool',
    at: loopAt,
    pos: [0, -0.02 * scale],
    size: poolQuad,
    color: 'secondary',
    color2: 'accent',
    color3: hot('sunPool'),
    glow: soft ? 0.55 : 0.1,
    p: poolParams,
    close: poolClose,
  });

  // 2. Concentric golden warmth rings radiating gently outward from the sun-soaked basalt.
  fx.shape(cobbleWarmthWave, {
    name: 'warmthRings',
    at: loopAt,
    pos: [0, -0.02 * scale],
    size: waveQuad,
    color: 'accent',
    color2: 'primary',
    color3: hot('warmthRings'),
    glow: soft ? 0.68 : 0.12,
    p: waveParams,
    close: waveClose,
  });

  // 3. Flat river basalt cobbles soaking up afternoon sunlight from centre to outer edge.
  for (let i = 0; i < stones.length; i += 1) {
    const s = stones[i]!;
    const [px, py] = place(s.x, s.y);
    const isMain = i === stones.length - 1;
    fx.shape(basaltCobble, {
      name: 'cobbles',
      at: loopAt,
      pos: [px, py],
      size: [s.sx * scale, s.sy * scale],
      rot: s.rot + clusterRot,
      color: 'secondary',
      color2: isMain || own('cobbles') ? 'primary' : i % 2 === 0 ? 'primary' : 'accent',
      color3: hot('cobbles'),
      glow: soft ? 0.55 : 0.12,
      p: {
        scale: 1,
        sunAngle: sunAngle - s.rot,
        glowDepth: glowDepth * (isMain ? 1.08 : 0.92),
        sheen: sheenStrength,
        shapeSeed: (s.seed + seedShift) % 1,
        calm: calm ? 1 : 0,
        glow: soft ? 0.5 : 0,
      },
      close: cobbleClose,
    });
  }

  // 4. Two delicate rising thermal shimmer wisps curling upward from the sun-baked basalt faces.
  const wispCount = calm ? 1 : 2;
  const wispW = (0.068 + 0.045 * glowDepth) * Math.sqrt(scale);
  const wispWidthCurve = keys([0, 0], [0.12, 0], [0.32, wispW], [0.64, wispW * 0.85], [0.84, 0], [1, 0]);
  const wispHead = keys([0, 0], [0.08, 0], [0.7, 1], [1, 1]);
  const wispTail = keys([0, 0], [0.26, 0], [0.86, 1], [1, 1]);
  const liftH = (0.95 + 0.62 * shimmerLift) * scale;
  const sunPushX = -Math.cos(sunAngle) * 0.16 * scale;
  for (let i = 0; i < wispCount; i += 1) {
    const xBase = (i === 0 ? -0.32 : 0.44) * scale;
    const yBase = (i === 0 ? -0.12 : 0.1) * scale;
    const phase = i * 2.3 + seedShift * TAU;
    fx.ribbon({
      name: 'heatWisps',
      at: loopAt,
      head: wispHead,
      tail: wispTail,
      width: wispWidthCurve,
      taper: (s) => Math.sin(s * Math.PI),
      color: own('heatWisps') ? ['secondary', 'primary'] : soft ? ['primary', 'accent', 'core'] : ['accent', 'primary'],
      alpha: fall(0.86),
      glow: soft ? 0.72 : 0.15,
      segments: 18,
      close: { size: keys([0, 1], [0.35, 0]), alpha: keys([0, 1], [0.35, 0]) },
      path: (s, u) => {
        const swayAmp = (calm ? 0.05 : 0.14 * (0.65 + 0.35 * shimmerLift)) * scale;
        const x = xBase + sunPushX * s + Math.sin(s * TAU * 1.15 - u * TAU * 2 + phase) * swayAmp;
        const y = yBase + s * liftH;
        return [x, y];
      },
    });
  }

  // 5. Warm sunlit dust motes lifting gently upward on thermal convection (life 1.0 divides 2.0 s cleanly).
  const dustAmt = moteRate * (calm ? 0.45 : 1) * fx.intensity;
  const moteSizeOver = pixel ? keys([0, 0.3], [0.2, 1], [0.78, 0.85], [1, 0]) : keys([0, 0.3], [0.2, 1], [0.75, 0.8], [1, 0.15]);
  fx.sprites({
    name: 'sunMotes',
    sprite: 'mote',
    rate: dustAmt,
    life: [0.65, 1],
    from: { shape: 'box', w: 1.7 * scale, h: 0.9 * scale, at: [0, -0.05 * scale] },
    dir: Math.PI * 0.5,
    spread: 0.9,
    speed: [0.25 * (0.6 + 0.4 * shimmerLift), 0.75 * (0.6 + 0.5 * shimmerLift)],
    drag: 0.8,
    // Real upward thermal buoyancy (negative gravity: gravity: 0 visibly halts the thermal rise).
    gravity: -0.95 * (0.65 + 0.35 * shimmerLift),
    wobble: calm ? undefined : { amp: 0.09, freq: 1.5 },
    size: pixel ? [0.054, 0.078] : [0.056, 0.098],
    sizeOver: moteSizeOver,
    alphaOver: pixel ? undefined : fade(0.16, 0.35),
    color: own('sunMotes') ? ['primary', 'secondary'] : soft ? ['core', 'primary', 'accent'] : ['primary', 'accent'],
    glow: soft ? 0.78 : 0.12,
    close: shrinkOut,
  });

  // 6. Quiet afternoon specular sparkles catching the polished cobble faces (life 0.5 divides 2.0 s cleanly).
  const glintRate = (4 + 5 * sheenStrength) * (calm ? 0.4 : 1) * fx.intensity;
  fx.sprites({
    name: 'sheenSparks',
    sprite: 'flare',
    rate: glintRate,
    life: [0.32, 0.5],
    from: { shape: 'box', w: 1.45 * scale, h: 0.95 * scale, at: [Math.cos(sunAngle) * 0.14 * scale, Math.sin(sunAngle) * 0.1 * scale] },
    speed: [0.08, 0.26],
    drag: 2.2,
    gravity: -0.35,
    spin: calm || pixel ? 0 : [-1.8, 1.8],
    size: pixel ? [0.072, 0.105] : [0.088, 0.15],
    sizeOver: bump(0.35),
    alphaOver: pixel ? undefined : bump(0.35),
    color: own('sheenSparks') ? ['primary', 'secondary'] : soft ? ['core', 'accent', 'primary'] : ['accent', 'primary'],
    glow: soft ? 0.9 : 0.15,
    close: shrinkOut,
  });

  // Warm breathing afternoon light pool centered on the basalt cluster.
  fx.light({
    name: 'light',
    at: loopAt,
    pos: [0, 0],
    color: 'primary',
    intensity: (u) => (0.48 + 0.32 * pulse(1)(u)) * (0.65 + 0.35 * glowDepth),
    radius: 2.6 * scale,
    close: { alpha: fall(0) },
  });

  // Gentle warm breath of rising motes on stop() finishing well before RELEASE ends.
  const stopMotes = Math.max(4, Math.round(moteRate * 0.45 * (calm ? 0.5 : 1) * fx.intensity));
  fx.sprites({
    name: 'sunMotes',
    when: 'stop',
    sprite: 'mote',
    count: stopMotes,
    emit: 0.08,
    life: [0.18, 0.28],
    from: { shape: 'box', w: 1.5 * scale, h: 0.8 * scale },
    dir: Math.PI * 0.5,
    spread: 1.2,
    speed: [0.55, 1.45],
    drag: 2.2,
    gravity: -0.85,
    size: pixel ? [0.054, 0.078] : [0.056, 0.092],
    sizeOver: keys([0, 0.7], [0.4, 1], [1, 0]),
    alphaOver: pixel ? undefined : fade(0.08, 0.35),
    color: own('sunMotes') ? ['primary', 'secondary'] : ['core', 'primary'],
    glow: soft ? 0.75 : 0.1,
  });

  if (!calm) {
    fx.feel({ at: 0.02, shake: 0.025, zoom: 0.01 });
  }

  // Calm riverside audio: warm opening chord, gentle sustained sun-warmth hum, and soft settling chime.
  fx.sound('heal', { at: 0.02, pitch: 0.86, volume: 0.42 });
  fx.sound('charge', { at: 0.1, loop: true, pitch: 0.64 + 0.18 * glowDepth, volume: 0.2 });
  fx.sound('sparkle', { when: 'stop', pitch: 0.94, volume: 0.38 });
}

export default defineEffect({
  id: 'earth.warm-stone-massage-glow',
  title: 'Warm Stone Massage Glow',
  category: 'earth',
  kind: 'creep',
  objects: ['cobbles'],
  use: 'Smooth river basalt cobbles soak up mid-afternoon sun until a warm amber sheen spreads from centre to edge; place at a resting hearth, healing stone or sunlit riverbank.',
  find: {
    en: ['warm stone', 'basalt cobble', 'sunlit stone', 'river stones', 'massage stone', 'amber glow', 'stone warmth', 'hearth'],
    zh: ['暖石微光', '玄武岩鹅卵石', '日光暖石', '温石光泽', '河滩暖石', '琥珀石晕'],
  },
  events: ['heal', 'buff.regen', 'ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  extent: 2.2,
  extentMax: 4.2,
  elemental: true,
  source: 'warm-stone-massage-glow/basalt-cobble-sun-soak',
  params: {
    sunAngle: {
      default: 0.75,
      min: 0,
      max: 3.14,
      about: 'Angle of the afternoon sun across the stones in radians, shifting the sunlit sheen and riverbank shadow.',
    },
    glowDepth: {
      default: 1,
      min: 0.3,
      max: 2,
      about: 'How deeply the warm golden sheen spreads outward from each cobble centre toward its darker rim.',
    },
    cobbleCount: {
      default: 3,
      min: 1,
      max: 5,
      about: 'How many smooth flat basalt cobbles rest together on the sunlit riverbank; rounded to a whole number.',
    },
    stoneScale: {
      default: 1,
      min: 0.65,
      max: 1.4,
      about: 'Overall size of the basalt cobbles and sunlit riverbank bed.',
    },
    warmthReach: {
      default: 1,
      min: 0.5,
      max: 1.45,
      about: 'How far the concentric golden warmth rings expand outward around the sun-soaked stones.',
    },
    shimmerLift: {
      default: 1,
      min: 0.3,
      max: 1.85,
      about: 'Height and gentle sway of the rising thermal air wisps and motes above the warm stones.',
    },
    moteRate: {
      default: 14,
      min: 4,
      max: 34,
      about: 'Sunlit motes lifting upward on warm air currents from the stones each second.',
    },
    sheenStrength: {
      default: 1,
      min: 0.3,
      max: 1.9,
      about: 'Brightness of the afternoon specular sheen and surface sparkles across the smooth basalt.',
    },
  },
  variants: {
    riverAmber: {
      about: 'Mid-afternoon riverbank basalt soaking in deep honey-amber sunlight with generous rising golden motes.',
      colors: ['#f5a638', '#423a3e', '#ffcf6b', '#fff5d6'],
      params: { cobbleCount: 3, glowDepth: 1.5, sheenStrength: 1.4, moteRate: 24 },
    },
    spaHearth: {
      about: 'Five clustered massage stones glowing hot crimson-copper with tall rising thermal wisps and no outer rings.',
      colors: ['#ff7847', '#4a262c', '#ffd166', '#fff2d9'],
      params: { cobbleCount: 5, glowDepth: 1.9, shimmerLift: 1.65, moteRate: 28 },
      parts: { warmthRings: { off: true } },
    },
    heatedStack: {
      about: 'Two ribbons of heat shimmer rise from a low stack of four dark rocks with ember-orange centers.',
      colors: ['#ff6227', '#493437', '#ff9137', '#ffd591'],
      speed: 0.85,
      glow: 0.7,
      params: { cobbleCount: 4, sunAngle: 1.57, glowDepth: 0.92, shimmerLift: 1.8, sheenStrength: 0.65 },
      parts: {
        warmthRings: { off: true },
        sunMotes: { off: true },
        cobbles: { size: 1.16 },
        heatWisps: { size: 1.65, colors: ['#ffcf72', '#ff6925'] },
      },
    },
    singleMonolith: {
      about: 'One large solitary basalt stone bathed in low late-afternoon gold with wide spreading warmth rings.',
      colors: ['#ffbe4d', '#5c4138', '#ff8c42', '#fff7e0'],
      params: { cobbleCount: 1, stoneScale: 1.32, sunAngle: 2.55, warmthReach: 1.45, glowDepth: 1.6 },
    },
    slabPulse: {
      about: 'A faint blue glow slowly brightens and dims across a single flat slab of dark basalt.',
      colors: ['#598298', '#38404a', '#50697a', '#83aabd'],
      speed: 0.72,
      glow: 0.25,
      params: { cobbleCount: 1, stoneScale: 1.35, sunAngle: 2.4, glowDepth: 0.83, sheenStrength: 0.7 },
      parts: {
        sunPool: { size: 0.82, colors: ['#516e82', '#28303c', '#466378'] },
        warmthRings: { off: true },
        heatWisps: { off: true },
        sunMotes: { off: true },
        sheenSparks: { off: true },
      },
    },
    jadeSpring: {
      about: 'Four cool sunlit river-jade cobbles warming beside a clear spring, sparkling brightly without thermal wisps.',
      colors: ['#5ee0a8', '#244d47', '#8cf2ff', '#f0fffa'],
      speed: 0.8,
      params: { cobbleCount: 4, sunAngle: 1.2, glowDepth: 1.15, sheenStrength: 1.65, moteRate: 16 },
      parts: { heatWisps: { off: true } },
    },
    hearthFirelight: {
      about: 'A low pool of amber firelight softens to ember red as small sparks drift up from the hearth.',
      colors: ['#ff802c', '#ce4719', '#fa5817', '#ff7826'],
      speed: 0.7,
      glow: 1.45,
      params: { sunAngle: 1.57, glowDepth: 1.55, stoneScale: 1.12, shimmerLift: 0.4, moteRate: 10 },
      parts: {
        cobbles: { off: true },
        warmthRings: { off: true },
        sheenSparks: { off: true },
        sunMotes: { colors: ['#ffbf59', '#ff6321'] },
      },
    },
    warmRoomGlow: {
      about: 'A broad wash of warm amber light slowly brightens and dims across the room.',
      colors: ['#ffac62', '#f59852', '#ffa558', '#ffb667'],
      speed: 0.4,
      scale: 1.8,
      glow: 1.35,
      params: { glowDepth: 1.65, sunAngle: 1.57 },
      parts: {
        cobbles: { off: true },
        warmthRings: { off: true },
        heatWisps: { off: true },
        sunMotes: { off: true },
        sheenSparks: { off: true },
      },
    },
    duskCooling: {
      about: 'Two quiet twilight stones holding a gentle rose-plum afterglow with sparse motes and no surface sparkles.',
      colors: ['#e88ca8', '#3d3354', '#f2b880', '#fff0f5'],
      speed: 0.72,
      params: { cobbleCount: 2, sunAngle: 2.85, glowDepth: 0.65, warmthReach: 0.75, moteRate: 8 },
      parts: { sheenSparks: { off: true } },
    },
    chalkLateSun: {
      about: 'Pale chalk-white stones lit by low late sun that stains them with a soft golden-peach glow.',
      colors: ['#ffc277', '#d9d2c4', '#ffa763', '#fffaf0'],
      speed: 0.85,
      params: { cobbleCount: 3, sunAngle: 2.7, glowDepth: 1.3, sheenStrength: 0.7, moteRate: 10, warmthReach: 1.15 },
    },
  },
  build(fx) {
    buildStones(fx, false);
  },
  reduced(fx) {
    buildStones(fx, true);
  },
});
