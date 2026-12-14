import { bump, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { iceBase, iceCracks, iceGlint, iceWall } from '../../shapes/ice-wall.ts';

type Params = 'length' | 'height' | 'blocks' | 'jagged' | 'glint' | 'mist' | 'chunks' | 'dust';

// Two seconds: exact multiple of 1/3 s (30 frames at 15 fps toon, 24 at 12 fps pixel) and matches the 2 s glint sweep.
const PERIOD = 2;
// Blocks push up in a left-to-right ripple over 0.4 s.
const OPEN = 0.4;
// Release after stop(): bright cracks flash first, then blocks collapse into tumbling chunks and glittering dust.
const RELEASE = 0.65;
const UP = Math.PI / 2;

/** Both versions share one builder; `calm` is reduced-motion: smooth simultaneous rise, steady sheen, no camera shake. */
function make(fx: Fx<Params>, calm: boolean): void {
  const len = fx.p.length;
  const tall = fx.p.height;
  const halfLen = len * 0.5;
  const blocks = Math.round(fx.p.blocks);
  const jag = fx.p.jagged;
  const glint = fx.p.glint;
  const k = Math.sqrt(fx.intensity);
  const seed = fx.rand.next();

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  // Moderate glow on soft themes keeps the faceted ice rich and translucent rather than blowing out to flat white.
  const wallGlow = flat ? 0 : 0.42;
  const softGlow = flat ? 0 : 0.35;
  const glintGlow = flat ? 0 : 0.9;

  // Quad padded around the wall so outer glow and ink outlines never touch the quad border.
  const padX = Math.max(0.3, len * 0.14);
  const padY = Math.max(0.26, tall * 0.18);
  const wallPos: readonly [number, number] = [0, tall * 0.5];
  const wallSize: readonly [number, number] = [halfLen + padX, tall * 0.5 + padY];
  const baseSize: readonly [number, number] = [halfLen + padX, Math.max(0.4, len * 0.16)];

  const wallParams = {
    len, tall, blocks, jag, glint, calm: calm ? 1 : 0, solid: flat ? 1 : 0, seed,
  };

  // On stop: intact holds 1..0.56 during e=0..0.24 while bright cracks blaze across the blocks, then collapses cleanly to 0 by e=0.58.
  const wallClose = {
    size: keys([0, 1], [0.6, 1], [0.68, 0]),
    p: { intact: keys([0, 1], [0.24, 0.58], [0.58, 0]) },
  };
  const baseClose = {
    size: keys([0, 1], [0.22, 1.04], [0.58, 0]),
  };
  const streamClose = {
    size: keys([0, 1], [0.28, 0]),
  };

  // ---- Opening (0 .. 0.4 s): floor rime freezes across x, jagged blocks erupt in a left-to-right ripple,
  // frost mist spills off their bases, and small ice chips kick up along the floor.
  const riseCurve = calm ? ease.outCubic : ease.linear;
  fx.shape(iceBase, {
    name: 'base', loop: false, space: 'ground', dur: OPEN, pos: [0, 0], size: baseSize,
    color: 'primary', color2: 'core', color3: 'secondary', glow: softGlow,
    p: { rise: riseCurve, solid: flat ? 1 : 0, seed }, close: baseClose,
  });
  fx.shape(iceWall, {
    name: 'blocks', loop: false, dur: OPEN, pos: wallPos, size: wallSize,
    color: 'primary', color2: 'core', color3: 'secondary', glow: wallGlow,
    p: { ...wallParams, rise: riseCurve, intact: 1 }, close: wallClose,
  });
  if (glint > 0.01) {
    fx.shape(iceGlint, {
      name: 'glint', loop: false, dur: OPEN, pos: wallPos, size: wallSize,
      color: 'accent', color2: 'core', color3: 'primary', glow: glintGlow,
      p: { ...wallParams, rise: riseCurve, intact: 1 }, close: wallClose,
    });
  }

  // Opening frost mist spilling outward along the floor from the erupting wall bases.
  if (fx.p.mist > 0) {
    fx.sprites({
      name: 'mist', loop: false, sprite: 'puff', count: Math.max(4, fx.p.mist * 0.95) * k, emit: OPEN * 0.85,
      life: [0.45, 0.8], from: { shape: 'box', w: len * 0.94, h: 0.08, at: [0, 0.02] },
      speed: calm ? [0.25, 0.55] : [0.55, 1.25], gravity: 0.7, drag: 2.5,
      size: flat ? [0.1, 0.17] : [0.16, 0.28], sizeOver: keys([0, 0.3], [0.22, 1], [0.72, 0.85], [1, 0]),
      alpha: soft ? 0.62 : 0.88, alphaOver: flat ? undefined : fade(0.12, 0.48),
      color: ['primary', 'secondary'], glow: flat ? 0 : 0.32,
    });
  }

  // Small ice chips kicking up along the floor as the jagged blocks push upward.
  if (fx.p.chunks > 0) {
    fx.sprites({
      name: 'shards', loop: false, at: 0.03, sprite: 'shard', count: Math.max(4, fx.p.chunks * 0.45) * k, emit: OPEN * 0.78,
      life: [0.22, 0.4], from: { shape: 'line', from: [-halfLen * 0.9, 0.08], to: [halfLen * 0.9, 0.08] },
      dir: UP, spread: 1.4, speed: calm ? [0.9, 1.6] : [1.8, 3.2], gravity: 7.5, drag: 1.2,
      size: [0.06, 0.11], aspect: [1.2, 2.0], rot: [0, TAU], spin: calm ? 0 : [-7, 7],
      sizeOver: keys([0, 0.6], [0.15, 1], [0.7, 0.78], [0.96, 0]),
      alphaOver: flat ? undefined : fade(0.05, 0.35),
      color: ['core', 'primary', 'secondary'], glow: flat ? 0 : 0.5,
    });
  }

  fx.light({
    name: 'light', loop: false, dur: OPEN + 0.15, pos: [0, tall * 0.45], color: 'primary',
    intensity: keys([0, 0.3], [0.4, 1.4], [1, 0]), radius: Math.max(len, tall) * 1.8,
  });

  // ---- Standing (at: OPEN, repeating every 2 s): translucent faceted blocks, cold glint sliding across every 2 s,
  // low frost mist spilling off the bases, and glittering frost dust drifting around the wall.
  fx.shape(iceBase, {
    name: 'base', at: OPEN, space: 'ground', pos: [0, 0], size: baseSize,
    color: 'primary', color2: 'core', color3: 'secondary', glow: softGlow,
    p: { rise: 1, solid: flat ? 1 : 0, seed }, close: baseClose,
  });
  fx.shape(iceWall, {
    name: 'blocks', at: OPEN, pos: wallPos, size: wallSize,
    color: 'primary', color2: 'core', color3: 'secondary', glow: wallGlow,
    p: { ...wallParams, rise: 1, intact: 1 }, close: wallClose,
  });
  if (glint > 0.01) {
    fx.shape(iceGlint, {
      name: 'glint', at: OPEN, pos: wallPos, size: wallSize,
      color: 'accent', color2: 'core', color3: 'primary', glow: glintGlow,
      p: { ...wallParams, rise: 1, intact: 1 }, close: wallClose,
    });
  }

  // Continuous low frost mist spilling outward and sinking gently off the wall bases (max life 1.0 divides PERIOD = 2).
  if (fx.p.mist > 0) {
    fx.sprites({
      name: 'mist', sprite: 'puff', rate: fx.p.mist * fx.intensity, life: [0.6, 1],
      from: { shape: 'box', w: len * 0.98, h: 0.06, at: [0, 0.01] },
      speed: calm ? [0.2, 0.42] : [0.45, 0.95], gravity: 0.55, drag: 2.2,
      wobble: calm ? undefined : { amp: 0.08, freq: 1.1 },
      size: flat ? [0.09, 0.16] : [0.18, 0.3],
      sizeOver: pix ? keys([0, 0.45], [0.22, 1], [0.7, 0.8], [0.95, 0]) : keys([0, 0.25], [0.22, 1], [0.75, 0.85], [1, 0]),
      alpha: soft ? 0.6 : 0.88, alphaOver: flat ? undefined : fade(0.18, 0.45),
      color: ['primary', 'secondary'], glow: flat ? 0 : 0.3, close: streamClose,
    });
  }

  // Glittering frost dust motes and tiny cold sparkles drifting near the faceted wall (max life 1.0 divides PERIOD = 2).
  if (fx.p.dust > 0) {
    fx.sprites({
      name: 'dust', sprite: 'flare', rate: fx.p.dust * 0.55 * fx.intensity, life: [0.5, 1],
      from: { shape: 'box', w: len * 0.96, h: tall * 0.88, at: [0, tall * 0.52] },
      dir: UP, spread: TAU, speed: calm ? [0.05, 0.12] : [0.1, 0.26], gravity: 0.4, drag: 2.4,
      size: [0.055, 0.1], sizeOver: pix ? keys([0, 0.5], [0.25, 1], [0.72, 0.8], [0.95, 0]) : bump(0.45),
      alphaOver: flat ? undefined : bump(0.45), spin: calm ? 0 : [-2.2, 2.2],
      color: ['accent', 'core'], glow: flat ? 0 : 0.95, close: streamClose,
    });
    fx.sprites({
      name: 'dust', sprite: 'mote', rate: fx.p.dust * 0.45 * fx.intensity, life: [0.5, 1],
      from: { shape: 'box', w: len * 0.92, h: tall * 0.84, at: [0, tall * 0.48] },
      dir: UP, spread: TAU, speed: calm ? [0.06, 0.14] : [0.12, 0.28], gravity: 0.55, drag: 2.2,
      size: [0.05, 0.085], sizeOver: keys([0, 0.35], [0.2, 1], [0.72, 0.72], [0.95, 0]),
      alphaOver: flat ? undefined : fade(0.15, 0.4),
      color: 'accent', glow: flat ? 0 : 0.85, close: streamClose,
    });
  }

  fx.light({
    name: 'light', at: OPEN, pos: [0, tall * 0.5], color: 'primary',
    intensity: (u) => 0.65 + 0.3 * glint * Math.exp(-(((u - 0.5) * 3.8) ** 2)),
    radius: Math.max(len, tall) * 1.7,
    close: { alpha: keys([0, 1], [0.2, 1.35], [0.6, 0]) },
  });

  // ---- Collapse (when: 'stop'): bright fracture cracks spider across the wall first, then it shatters into tumbling
  // ice chunks and a burst of glittering frost dust, all finished cleanly before RELEASE ends.
  fx.shape(iceCracks, {
    name: 'cracks', when: 'stop', dur: RELEASE * 0.5, pos: wallPos, size: wallSize,
    color: 'core', color2: 'accent', color3: 'primary', glow: flat ? 0 : 1,
    p: {
      len, tall, blocks, jag,
      intact: keys([0, 1], [0.46, 0.58], [1, 0]),
      solid: flat ? 1 : 0, seed,
    },
  });

  const cleanShrink = keys([0, 1], [0.66, 0.88], [0.94, 0]);
  if (fx.p.chunks > 0) {
    fx.sprites({
      name: 'shards', when: 'stop', at: 0.11, sprite: 'shard', count: fx.p.chunks * k, emit: 0.08,
      life: [0.2, 0.32], from: { shape: 'box', w: len * 0.92, h: tall * 0.84, at: [0, tall * 0.48] },
      dir: UP, spread: 2.3, speed: calm ? [0.5, 1.2] : [1.1, 2.7], gravity: 8.5, drag: 1.1,
      size: flat ? [0.065, 0.125] : [0.09, 0.18], aspect: [1.1, 1.8], rot: [0, TAU], spin: calm ? 0 : [-9, 9],
      sizeOver: cleanShrink,
      alphaOver: flat ? undefined : fade(0.04, 0.28),
      color: ['core', 'primary', 'secondary'], glow: flat ? 0 : 0.55,
    });
  }

  if (fx.p.dust > 0) {
    fx.sprites({
      name: 'dust', when: 'stop', at: 0.12, sprite: 'mote', count: Math.max(6, fx.p.dust * 1.1) * k, emit: 0.09,
      life: [0.18, 0.3], from: { shape: 'box', w: len * 0.96, h: tall * 0.88, at: [0, tall * 0.5] },
      dir: UP, spread: TAU, speed: calm ? [0.25, 0.6] : [0.5, 1.4], gravity: 1.6, drag: 2.8,
      size: [0.05, 0.095], sizeOver: keys([0, 0.45], [0.18, 1], [0.68, 0.7], [0.94, 0]),
      alphaOver: flat ? undefined : fade(0.08, 0.38),
      color: ['core', 'accent', 'primary'], glow: flat ? 0 : 0.95,
    });
    fx.sprites({
      name: 'dust', when: 'stop', at: 0.1, sprite: 'flare', count: Math.max(4, fx.p.dust * 0.55) * k, emit: 0.08,
      life: [0.18, 0.28], from: { shape: 'box', w: len * 0.92, h: tall * 0.85, at: [0, tall * 0.52] },
      dir: UP, spread: TAU, speed: calm ? [0.2, 0.5] : [0.4, 1.1], gravity: 0.9, drag: 3.0,
      size: [0.07, 0.13], sizeOver: keys([0, 0.5], [0.25, 1], [0.7, 0.72], [0.94, 0]),
      alphaOver: flat ? undefined : fade(0.08, 0.38), spin: calm ? 0 : [-4, 4],
      color: ['core', 'accent'], glow: flat ? 0 : 1,
    });
  }

  fx.light({
    name: 'light', when: 'stop', dur: 0.26, pos: [0, tall * 0.5], color: 'accent',
    intensity: keys([0, 0.5], [0.25, 1.8], [1, 0]), radius: Math.max(len, tall) * 2.0,
  });

  // ---- Sound & camera feel
  fx.sound('rise', { volume: 0.72, pitch: 1.25 });
  fx.sound('shield', { at: 0.06, volume: 0.62, pitch: 1.32 });
  fx.sound('hit', { when: 'stop', volume: 0.75, pitch: 1.48 });
  fx.sound('pop', { when: 'stop', at: 0.08, volume: 0.68, pitch: 1.18 });
  fx.sound('sparkle', { when: 'stop', at: 0.12, volume: 0.48, pitch: 1.32 });
  if (!calm) {
    fx.feel({ shake: 0.08, zoom: 0.012 });
    fx.feel({ when: 'stop', at: 0.06, shake: 0.13, hitstop: 24 });
  }
}

export default defineEffect({
  id: 'ice.ice-wall',
  title: 'Ice wall',
  category: 'ice',
  use: 'A jagged wall of faceted ice erupts along a line on the floor to block a path, glints coldly while standing, and cracks and shatters into chunks and glittering dust when stopped. Place it on the floor at the midpoint of the wall.',
  find: {
    en: ['ice wall', 'frost wall', 'glacier wall', 'frozen barrier', 'ice barrier', 'crystal wall', 'ice barricade', 'frost rampart', 'ice block wall'],
    zh: ['冰墙', '寒冰之墙', '冰霜屏障', '冰壁', '冰晶墙', '冰柱墙'],
  },
  events: ['shield.on'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  extent: 2.35,
  center: [0, 0.75],
  // At length 5 and height 3, the padded wall quad and spilling shards/mist stay inside 4.0 units from center [0, 0.75].
  extentMax: 4.0,
  elemental: true,
  params: {
    length: { default: 3, min: 1.2, max: 5, about: 'Length of the ice wall along the floor in units; 3 blocks a corridor or doorway.' },
    height: { default: 1.75, min: 0.8, max: 3, about: 'Height of the tallest jagged ice blocks above the floor in units.' },
    blocks: { default: 7, min: 3, max: 11, about: 'Number of interlocking jagged ice blocks standing along the wall; rounded to a whole number.' },
    jagged: { default: 0.85, min: 0.15, max: 1.4, about: 'How sharp and uneven the chiseled ice peaks are: 0.15 is a flat-topped frozen parapet, 1.4 tall jagged spires.' },
    glint: { default: 1, min: 0, max: 2, about: 'Strength and width of the cold glint sliding across the facets every 2 s; 0 for none.' },
    mist: { default: 16, min: 0, max: 36, about: 'Frost mist puffs spilling off the bases per second; 0 for none.' },
    chunks: { default: 22, min: 0, max: 44, about: 'Tumbling ice chunks the wall shatters into when stopped; 0 for none.' },
    dust: { default: 14, min: 0, max: 32, about: 'Glittering frost dust motes drifting around the wall and bursting on collapse; 0 for none.' },
  },
  variants: {
    glacier: {
      about: 'A towering deep-sapphire glacier rampart with massive jagged spires, heavy rolling mist and a thunderous shatter.',
      colors: ['#5ce1ff', '#1b5fd9', '#d6f8ff'],
      params: { length: 4.2, height: 2.5, blocks: 9, jagged: 1.2, mist: 28, chunks: 38 },
      shake: 1.7, pitch: 0.78,
    },
    crystal: {
      about: 'A sharp amethyst crystal barrier with intense sweeping glints, dense glittering dust and no floor mist.',
      colors: ['#c678ff', '#5d26b8', '#7df9ff'],
      params: { blocks: 6, jagged: 1.35, glint: 1.8, mist: 0, dust: 28 },
      parts: { mist: { off: true } },
    },
    barricade: {
      about: 'A short, flat-topped frost knee-wall for blocking a tight lane, with lighter shards and softer impact.',
      params: { length: 1.6, height: 1.0, blocks: 5, jagged: 0.22, chunks: 12 },
      volume: 0.75, shake: 0.5,
    },
    blackIce: {
      about: 'A dark midnight-blue cursed ice wall with blazing cyan cracks and slow, eerie crystalline shimmer.',
      colors: ['#4f95c9', '#1d3c6b', '#8cf7ff'],
      speed: 0.72,
      params: { blocks: 8, jagged: 1.0, glint: 1.5, mist: 24 },
      parts: { cracks: { colors: '#8cf7ff' } },
    },
    frostbite: {
      about: 'A razor-spiked emerald rime wall shrouded in thick frost mist and swirling snow glitter.',
      colors: ['#6bffd8', '#148f82', '#e8fff9'],
      params: { blocks: 10, jagged: 1.3, mist: 34, dust: 30 },
      pitch: 1.15,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
