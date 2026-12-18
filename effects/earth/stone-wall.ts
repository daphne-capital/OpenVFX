import { clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { stoneFissure, stoneSlab } from '../../shapes/stone-wall.ts';

type Param = 'length' | 'height' | 'segments' | 'jagged' | 'cracks' | 'gravel' | 'dust' | 'rubble';

/** Two seconds: a whole number of drawings at both 15 fps (toon) and 12 fps (pixel), so standing loops never stutter. */
const PERIOD = 2;
/** Seconds the slab takes to grind up out of the floor, matching the brief ("rises in 0.4 s"). */
const OPEN = 0.4;
/** Seconds the top-down crumble, falling rubble and settling dust take after stop(). */
const RELEASE = 0.95;
/** Geometry calibration inside the stone-slab quad: floor sits at uv.y = -0.78, standing wall height is 1.32 uv. */
const HALF_W_UV = 0.78;
const FULL_H_UV = 1.32;
const FLOOR_UV = -0.78;

/** Top-down crumble curve over release progress e in 0..1: holds briefly as cracks widen, then shears down to 0 by 0.56. */
const crumbleRemain = (e: number): number => {
  if (e < 0.06) return 1;
  if (e >= 0.56) return 0;
  return 1 - ease.in((e - 0.06) / 0.5);
};

/** Shared builder for normal and reduced-motion (`calm`) versions so both stay in sync. */
function make(fx: Fx<Param>, calm: boolean): void {
  const L = fx.p.length;
  const H = fx.p.height;
  const segments = Math.round(fx.p.segments);
  const jagged = fx.p.jagged;
  const cracks = fx.p.cracks;
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const chunk = fx.look.chunk;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const phase = fx.rand.next();

  // Exact quad dimensions so uv.y = FLOOR_UV lands on world y = 0 and FULL_H_UV spans world H.
  const quadW = (L * 0.5) / HALF_W_UV;
  const quadH = H / FULL_H_UV;
  const quadY = -FLOOR_UV * quadH;
  const slabBase = {
    halfW: HALF_W_UV,
    fullH: FULL_H_UV,
    floorY: FLOOR_UV,
    segments,
    jagged,
    cracks,
    solid: flat ? 1 : 0,
    phase,
  };

  // Shrink curve for standing particles when stop() is called so flat themes never leave faded specks.
  const shrinkStop = { size: keys([0, 1], [0.28, 0]) };
  // Wall close: crumbles from top down solidly (p.remain 1 -> 0), then drops quad size to 0 once invisible.
  const wallClose = {
    p: { remain: crumbleRemain },
    size: keys([0, 1], [0.58, 1], [0.6, 0]),
  };
  // Fissure close: holds open while rubble smashes onto it, then pinches shut cleanly.
  const fissureClose = {
    p: { open: keys([0, 1], [0.35, 1], [0.72, 0]) },
    size: keys([0, 1], [0.72, 1], [0.74, 0]),
  };
  const fissureSize: readonly [number, number] = [L * 0.68, Math.max(0.36, L * 0.18)];

  // ---- 1. Ground fissure: cracks open along x right at impact, frames the base while standing, closes on collapse.
  fx.shape(stoneFissure, {
    name: 'fissure', space: 'ground', loop: false, dur: OPEN, size: fissureSize,
    color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
    p: { halfW: 0.88, thick: 0.34, cracks, open: ramp(0.35, 1, ease.outCubic), solid: flat ? 1 : 0, phase },
    close: fissureClose,
  });
  fx.shape(stoneFissure, {
    name: 'fissure', space: 'ground', at: OPEN, size: fissureSize,
    color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
    p: { halfW: 0.88, thick: 0.34, cracks, open: 1, solid: flat ? 1 : 0, phase },
    close: fissureClose,
  });

  // ---- 2. Stone wall: opaque slab pushing up out of the floor in 0.4 s with a grinding horizontal shake,
  // then holding solid and still until stop(), when it crumbles down from the top.
  const risePos = (u: number): readonly [number, number] => {
    if (calm) return [0, quadY];
    const grind = Math.sin(u * TAU * 7.5) * 0.045 * (1 - u * 0.65);
    return [grind, quadY];
  };
  fx.shape(stoneSlab, {
    name: 'wall', loop: false, dur: OPEN, pos: risePos, size: [quadW, quadH],
    color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
    p: {
      ...slabBase,
      rise: (u) => {
        // Grinding heavy heave: brisk heave out of the crack with a subtle mechanical hitch near the top.
        const base = ease.outCubic(u);
        const hitch = calm ? 0 : Math.sin(u * TAU * 4) * 0.022 * (1 - u);
        return clamp01(base + hitch);
      },
      remain: 1,
    },
    close: wallClose,
  });
  fx.shape(stoneSlab, {
    name: 'wall', at: OPEN, pos: [0, quadY], size: [quadW, quadH],
    color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
    p: { ...slabBase, rise: 1, remain: 1 },
    close: wallClose,
  });

  // ---- 3. Gravel pouring off the rising top and sides, plus sparse loose grit flaking off while standing.
  const gravelSize = 1 / Math.pow(chunk, 0.55);
  if (fx.p.gravel >= 1) {
    // Rising burst: chunks kicked off the emerging crest and sides, tumbling down under real gravity.
    fx.sprites({
      name: 'gravel', loop: false, at: 0.04, sprite: 'shard',
      count: fx.p.gravel * n, emit: OPEN * 0.78, life: [0.32, 0.54],
      from: { shape: 'box', w: L * 1.02, h: H * 0.55, at: [0, H * 0.55] },
      dir: Math.PI / 2, spread: 2.3, speed: calm ? [0.6, 1.5] : [1.3, 3.0],
      drag: 1.4, gravity: 11.5,
      size: [0.065 * gravelSize, 0.13 * gravelSize], aspect: pixel ? [1, 1.4] : [1.1, 1.8],
      rot: [0, TAU], spin: calm ? [-2, 2] : [-9, 9],
      sizeOver: keys([0, 0.8], [0.15, 1], [0.75, 0.85], [1, 0]),
      alphaOver: fall(0.7), color: ['primary', 'secondary'], glow: 0,
    });
    // Standing trickle: rare tiny pebbles flaking off the face while the wall stands still.
    fx.sprites({
      name: 'gravel', at: OPEN, sprite: 'shard',
      rate: Math.max(1.5, fx.p.gravel * 0.16) * n, life: [0.35, 0.5],
      from: { shape: 'box', w: L * 0.9, h: H * 0.5, at: [0, H * 0.65] },
      dir: -Math.PI / 2, spread: 0.5, speed: [0.1, 0.45],
      gravity: 7.5, drag: 0.8,
      size: [0.04 * gravelSize, 0.075 * gravelSize], aspect: [1, 1.5],
      rot: [0, TAU], spin: [-4, 4],
      sizeOver: keys([0, 0.5], [0.2, 1], [0.75, 0.8], [1, 0]),
      alphaOver: fade(0.1, 0.3), color: ['secondary', 'primary'], glow: 0,
      close: shrinkStop,
    });
  }

  // ---- 4. Dust: billows along the ground crack and sides on rise, gentle dust drifting down while standing,
  // and a billowing dust cloud left behind when the wall crumbles on stop.
  // Flat themes enlarge marks via `chunk` and dither semi-transparent puffs, so dust there is sized compactly and
  // leaves by shrinking cleanly at full alpha instead of fading through a checkerboard.
  const puffScale = (0.2 + 0.1 * Math.sqrt(H)) * (soft ? 1.15 : pixel ? 0.62 : 0.72) / Math.pow(chunk, 0.55);
  const dustAlphaOver = flat ? 1 : fade(0.12, 0.42);
  // Opening ground dust billowing off both flanks and base as the rock grinds up.
  fx.sprites({
    name: 'dust', loop: false, at: 0.02, sprite: 'puff',
    count: fx.p.dust * n, emit: OPEN * 0.7, life: [0.38, 0.58],
    from: { shape: 'box', w: L * 1.14, h: H * 0.18, at: [0, 0.12] },
    dir: Math.PI / 2, spread: 2.35, speed: calm ? [0.35, 0.9] : [0.8, 1.9],
    drag: 2.8, gravity: 0.9,
    size: [0.65 * puffScale, 1.1 * puffScale],
    sizeOver: keys([0, 0.35], [0.22, 1.05], [0.7, 0.95], [1, 0]),
    rot: [0, TAU], spin: [-1.4, 1.4],
    alpha: soft ? 0.58 : 0.92, alphaOver: dustAlphaOver,
    color: ['primary', 'secondary', 'dark'], glow: 0,
  });
  // Standing subtle dust drifting down off the rock face (max life 1.0 s divides PERIOD = 2 s seamlessly).
  fx.sprites({
    name: 'dust', at: OPEN, sprite: 'mote',
    rate: Math.max(3, fx.p.dust * 0.38) * n, life: [0.65, 1.0],
    from: { shape: 'box', w: L * 0.96, h: H * 0.65, at: [0, H * 0.62] },
    dir: -Math.PI / 2, spread: 0.45, speed: [0.1, 0.35],
    gravity: 1.4, drag: 1.0, wobble: { amp: 0.06, freq: 1.2 },
    size: [0.045 * gravelSize, 0.085 * gravelSize],
    sizeOver: keys([0, 0.3], [0.18, 1], [0.72, 0.85], [1, 0]),
    alpha: soft ? 0.65 : 1, alphaOver: flat ? 1 : fade(0.12, 0.32),
    color: ['core', 'primary', 'secondary'], glow: 0,
    close: shrinkStop,
  });
  // Collapse dust cloud: billows out along the ground as falling chunks smash and break, clearing cleanly before RELEASE.
  fx.sprites({
    name: 'dust', when: 'stop', at: 0.14, sprite: 'puff',
    count: fx.p.dust * 1.35 * n, emit: 0.2, life: [0.28, 0.44],
    from: { shape: 'box', w: L * 1.15, h: H * 0.3, at: [0, 0.18] },
    dir: Math.PI / 2, spread: 2.4, speed: calm ? [0.45, 1.1] : [0.95, 2.2],
    drag: 2.6, gravity: 0.8,
    size: [0.75 * puffScale, 1.3 * puffScale],
    sizeOver: keys([0, 0.35], [0.22, 1.1], [0.68, 0.95], [1, 0]),
    rot: [0, TAU], spin: [-1.6, 1.6],
    alpha: soft ? 0.66 : 0.94, alphaOver: dustAlphaOver,
    color: ['primary', 'secondary', 'dark'], glow: 0,
  });

  // ---- 5. Collapse rubble (`when: 'stop'` sprites so flat themes stay 100% solid and shrink cleanly with no
  // release-alpha ghosting or pixel dithering): heavy stone chunks peel off the descending top crest and drop
  // under real gravity + wind, followed by breaking rock chips popping off the floor as the chunks smash down.
  const chunkBoost = soft ? 1.45 : pixel ? 0.72 : 0.85;
  const chunkUnit = (0.11 + 0.04 * Math.sqrt(H)) * chunkBoost / Math.pow(chunk, 0.58);
  const rubbleAlphaOver = flat ? 1 : fall(0.72);
  // Heavy rock chunks peeling off the crumbling top edge (y-offset tracks the descending crest; gravity & wind remain pure).
  fx.sprites({
    name: 'rubble', when: 'stop', at: 0.04, sprite: 'shard',
    count: fx.p.rubble * n, emit: 0.36, life: [0.26, 0.42],
    from: { shape: 'line', from: [-L * 0.46, 0], to: [L * 0.46, 0] },
    dir: -Math.PI / 2, spread: 1.5, speed: calm ? [0.25, 0.7] : [0.4, 1.3],
    drag: 0.7, gravity: 12.5,
    size: [0.85 * chunkUnit, 1.35 * chunkUnit], aspect: pixel ? [1, 1.3] : [1.05, 1.55],
    rot: [0, TAU], spin: calm ? [-2, 2] : [-8, 8],
    sizeOver: keys([0, 0.85], [0.15, 1], [0.7, 0.9], [1, 0]),
    alphaOver: rubbleAlphaOver,
    color: ['primary', 'secondary', 'core'], glow: 0,
    each: (p: Particle) => {
      const born = 0.04 + (p.i / Math.max(1, p.n)) * 0.36;
      const crest = Math.max(0.28, H * crumbleRemain(born / RELEASE));
      p.y += crest * (0.72 + 0.28 * p.r[2]);
    },
  });
  // Breaking rock chips scattering off the ground line as the falling chunks smash into the floor.
  fx.sprites({
    name: 'rubble', when: 'stop', at: 0.18, sprite: 'shard',
    count: fx.p.rubble * 1.1 * n, emit: 0.26, life: [0.18, 0.32],
    from: { shape: 'box', w: L * 1.05, h: 0.14, at: [0, 0.08] },
    dir: Math.PI / 2, spread: 2.3, speed: calm ? [0.6, 1.4] : [1.3, 2.9],
    drag: 1.3, gravity: 13.5,
    size: [0.48 * chunkUnit, 0.82 * chunkUnit], aspect: pixel ? [1, 1.25] : [1.05, 1.5],
    rot: [0, TAU], spin: calm ? [-3, 3] : [-11, 11],
    sizeOver: keys([0, 0.9], [0.65, 0.85], [1, 0]),
    alphaOver: rubbleAlphaOver,
    color: ['secondary', 'primary'], glow: 0,
  });

  // ---- 6. Subtle ground-impact bounce light, camera feel and heavy stone sounds.
  fx.light({
    name: 'light', loop: false, dur: 0.45, pos: [0, H * 0.35], color: 'primary',
    intensity: keys([0, 0.9 * k], [0.3, 0.6 * k], [1, 0]), radius: L * 1.4 + 1.2,
  });
  fx.light({
    name: 'light', when: 'stop', dur: 0.4, pos: [0, H * 0.35], color: 'secondary',
    intensity: keys([0, 0.7 * k], [1, 0]), radius: L * 1.3 + 1.0,
  });

  fx.feel(calm ? { at: 0.02, hitstop: 35 } : { at: 0.02, shake: 0.3, hitstop: 40, zoom: 0.015 });
  fx.feel(calm ? { when: 'stop', at: 0.05, hitstop: 30 } : { when: 'stop', at: 0.05, shake: 0.28 });

  fx.sound('heavy', { at: 0, pitch: 0.75, volume: 0.85 });
  fx.sound('hit', { at: OPEN * 0.9, pitch: 0.65, volume: 0.55 });
  fx.sound('explosion', { when: 'stop', at: 0.05, pitch: 0.7, volume: 0.75 });
  fx.sound('heavy', { when: 'stop', at: 0.28, pitch: 0.6, volume: 0.6 });
}

export default defineEffect({
  id: 'earth.stone-wall',
  title: 'Stone wall',
  category: 'earth',
  kind: 'growth',
  objects: ['wall'],
  use: 'A solid barrier of rock pushes up out of a cracked floor along x, holds still while the wall stands, and crumbles from the top into rubble and dust when stopped. Place it on the ground line.',
  find: {
    en: ['stone wall', 'rock wall', 'earth wall', 'earth barrier', 'stone barricade', 'raise rock', 'earthbender wall', 'boulder wall'],
    zh: ['石墙', '岩墙', '土墙', '岩石屏障', '地岩壁', '隆起石壁'],
  },
  events: ['shield.on'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.25,
  extent: 2.3,
  // The wall stands on the ground at y = 0 and rises upward.
  center: [0, 0.75],
  // With length 4.5, height 2.8, jagged 1.2, dust 36 and rubble 48 all at max.
  extentMax: 4.3,
  elemental: true,
  params: {
    length: {
      default: 2.4, min: 1.0, max: 4.5,
      about: 'Width of the stone wall along x in units; 2.4 blocks a narrow lane.',
    },
    height: {
      default: 1.5, min: 0.7, max: 2.8,
      about: 'Height the stone slab rises to above the ground in units; 1.5 is taller than a character.',
    },
    segments: {
      default: 5, min: 2, max: 9,
      about: 'Number of interlocking stone columns making up the wall; rounded to a whole number.',
    },
    jagged: {
      default: 0.6, min: 0.1, max: 1.2,
      about: 'How craggy and uneven the rock crest is: 0.1 dressed masonry, 1.2 raw jagged cliffs.',
    },
    cracks: {
      default: 1.0, min: 0.0, max: 2.0,
      about: 'Strength of the fracture seams across the rock face and ground trench; 0 is smooth uncracked stone.',
    },
    gravel: {
      default: 22, min: 0, max: 48,
      about: 'How many stone chips pour off the top and sides as the wall pushes out of the ground; 0 for none.',
    },
    dust: {
      default: 18, min: 4, max: 36,
      about: 'Thickness of the dust billowing on rise, drifting down while standing, and rising on collapse.',
    },
    rubble: {
      default: 24, min: 6, max: 48,
      about: 'How many rock chunks peel off the top and drop when the wall crumbles on stop.',
    },
  },
  variants: {
    granite: {
      about: 'A weathered grey granite barricade: cool stone tones, dressed columns and light dust.',
      colors: ['#b0b8c2', '#525b68', '#e6ebf0'],
      params: { segments: 6, jagged: 0.35, cracks: 0.8, dust: 12 },
    },
    sandstone: {
      about: 'A dry desert sandstone slab: warm ochre rock that sheds thick clouds of dust and gravel.',
      colors: ['#e0a458', '#8c5322', '#ffe0a8'],
      params: { jagged: 0.75, dust: 34, gravel: 38, rubble: 32 },
    },
    obsidian: {
      about: 'A towering volcanic obsidian wall: tall, razor-jagged dark slate spires with deep fracture seams.',
      colors: ['#6b5299', '#251a3d', '#ff7b3d', '#ffd6a8'],
      params: { height: 2.3, length: 2.0, segments: 7, jagged: 1.15, cracks: 1.8 },
      pitch: 0.75, shake: 1.5,
    },
    pillar: {
      about: 'A narrow single monolith pushing up fast: compact width, tall height and a crisp rumble.',
      params: { length: 1.15, height: 2.2, segments: 2, gravel: 14, rubble: 14 },
      speed: 1.25, pitch: 1.2,
    },
    barricade: {
      about: 'A wide low rampart: long across the floor, chest-high and heavy with rubble when broken.',
      params: { length: 4.0, height: 0.9, segments: 8, jagged: 0.45, rubble: 40 },
      parts: { light: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
