import { bump, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { frostPatch, iceBlock } from '../../shapes/ice.ts';

type Params = 'blockSize' | 'shards' | 'spikes' | 'facets' | 'rim' | 'glint' | 'motes' | 'frost';

const UP = Math.PI / 2;
/** Two seconds: a whole number of drawings in both stepped themes (30 at 15 fps, 24 at 12 fps), so the loop never stutters. */
const PERIOD = 2;
/** Seconds the opening frost creep + crystal encasement takes before the standing block takes over seamlessly. */
const OPEN = 0.48;
/** Seconds the ground frost takes to creep outward from the feet before the standing ring takes over. */
const FLOOR_OPEN = 0.38;
/** Seconds the crack, shatter and hanging frost puff take after stop(). */
const RELEASE = 0.72;

/** Both full and reduced-motion versions share one builder. `calm` holds the glint still, softens motion and removes shake. */
function make(fx: Fx<Params>, calm: boolean): void {
  const B = fx.p.blockSize;
  const F = fx.p.frost;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const chunk = fx.look.chunk;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const phase = fx.rand.next();

  // Quad dimensions of the faceted ice block: base sits planted inside the ground frost around the feet (y = 0) and encases the body.
  const blockW = 1.24 * B;
  const blockH = 1.32 * B;
  const blockY = 0.66 * B;
  // Wide crystalline frost ring on the floor around the feet, extending beyond the block's base.
  const floorSize = 1.48 * B * (0.5 + 0.5 * F);

  const blockParams = {
    spikes: fx.p.spikes,
    facets: fx.p.facets,
    rim: 0.044 * chunk * fx.p.rim,
    glint: calm ? 0 : Math.round(fx.p.glint),
    crack: 1,
    tone: 1,
    solid: flat ? 1 : 0,
    phase,
    chunk,
  };

  // How the ice block closes on stop() (e is 0 at stop, 1 at RELEASE):
  // Bright fracture crack lines race across the crystal facets (e = 0..0.22) as it swells slightly under pressure,
  // flashes cold-white, then snaps cleanly to 0 right as the shard burst erupts (gone by e = 0.29, zero ghost).
  const blockClose = {
    size: keys([0, 1], [0.18, 1.05], [0.24, 0.94], [0.29, 0]),
    p: {
      crack: keys([0, 1], [0.05, 1.45], [0.2, 2], [0.29, 2]),
      tone: keys([0, 1], [0.15, 0.9], [0.23, 0.14], [0.29, 0.08]),
    },
  };

  // Ground frost breaks up right with the ice block so it never lingers as a stray ring below the flying shards.
  const floorClose = {
    size: keys([0, 1], [0.16, 1.02], [0.3, 0]),
  };

  // ---- Ground frost crust (both opening creep and standing ring declared FIRST so they always stay behind the ice block).
  const floorParams = {
    radius: 0.86,
    spikes: fx.p.spikes,
    rim: 0.052 * chunk * fx.p.rim,
    solid: flat ? 1 : 0,
    phase,
  };
  fx.shape(frostPatch, {
    name: 'frostBase', space: 'ground', loop: false, dur: FLOOR_OPEN, size: floorSize,
    color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.45 : 0.05,
    p: { ...floorParams, spread: ramp(0.06, 1, ease.outCubic) },
    close: floorClose,
  });
  fx.shape(frostPatch, {
    name: 'frostBase', space: 'ground', at: FLOOR_OPEN, dur: PERIOD, size: floorSize,
    color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.45 : 0.05,
    p: { ...floorParams, spread: 1 },
    close: floorClose,
  });

  // Soft cold ambient backlight behind the frozen block (soft themes only, drawn behind the crystal facets).
  if (soft) {
    fx.shape(glow, {
      name: 'frostMist', at: OPEN, dur: PERIOD, pos: [0, blockY], size: [1.35 * B, 1.45 * B],
      color: 'primary', color2: 'core', glow: 0.85,
      alpha: (u) => 0.14 + 0.07 * Math.sin(u * TAU),
      p: { power: 2.0 },
      close: { alpha: keys([0, 1], [0.26, 0]) },
    });
  }

  // ---- Opening frost wisps creeping upward from the feet in the first 0.4 s.
  fx.sprites({
    name: 'frostCreep', loop: false, at: 0, sprite: 'mote', count: Math.round((14 + 10 * F) * k), emit: 0.24,
    life: [0.24, 0.4], from: { shape: 'box', w: 1.25 * B * (0.6 + 0.4 * F), h: 0.18, at: [0, 0.04] },
    dir: UP, spread: 0.34, speed: [1.6 * B, 2.8 * B], gravity: -1.8 * B, drag: 1.7,
    size: [0.065 * B, 0.12 * B], sizeOver: bump(0.28), alphaOver: fade(0.1, 0.4),
    color: ['core', 'primary', 'secondary'], glow: soft ? 0.95 : 0.3,
  });
  fx.sprites({
    name: 'frostCreep', loop: false, at: 0.03, sprite: 'puff', count: Math.round((flat ? 4 + 3 * F : 6 + 4 * F) * k), emit: 0.22,
    life: [0.24, 0.38], from: { shape: 'box', w: 1.2 * B * (0.6 + 0.4 * F), h: 0.14, at: [0, 0.08] },
    dir: UP, spread: 0.48, speed: [0.9 * B, 1.8 * B], drag: 2.5,
    size: flat ? [0.1 * B, 0.16 * B] : [0.15 * B, 0.24 * B],
    sizeOver: keys([0, 0.35], [0.28, 1], [0.72, 0.85], [1, 0]),
    alpha: soft ? 0.42 : 0.85, alphaOver: fade(0.12, 0.45), color: ['core', 'secondary'], glow: soft ? 0.35 : 0,
  });

  // ---- Jagged faceted crystal ice block: thrusts up from the floor (0.12..0.48 s), then holds seamlessly until stop().
  fx.shape(iceBlock, {
    name: 'block', loop: false, at: 0.12, dur: OPEN - 0.12, pos: [0, blockY], size: [blockW, blockH],
    color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.55 : 0.08,
    p: { ...blockParams, glint: 0, grow: ramp(0.02, 1, ease.outCubic), tone: keys([0, 0.65], [0.75, 1], [0.92, 0.72], [1, 1]) },
    close: blockClose,
  });
  fx.shape(iceBlock, {
    name: 'block', at: OPEN, dur: PERIOD, pos: [0, blockY], size: [blockW, blockH],
    color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.55 : 0.08,
    p: { ...blockParams, grow: 1 },
    close: blockClose,
  });

  // Crisp freeze-lock rim sparks kicked off as the crystals snap together around the body.
  fx.sprites({
    name: 'frostCreep', loop: false, at: 0.36, sprite: 'spark', count: Math.round(10 * k), emit: 0.06,
    life: [0.16, 0.3], from: { shape: 'box', w: 1.15 * B, h: 1.3 * B, at: [0, blockY] },
    speed: calm ? [0.6, 1.3] : [1.4, 3.0], drag: 4.5, gravity: 2.5,
    size: [0.048 * B, 0.078 * B], aspect: [2.2, 3.6], sizeOver: fall(0.3), alphaOver: fade(0.05, 0.35),
    color: ['core', 'primary'], glow: 0.9,
  });

  // ---- Falling frost motes drifting gently down around the frozen block under real gravity.
  // Max life is 1.0 s, which divides PERIOD = 2 cleanly so a baked loop repeats without a seam.
  if (fx.p.motes > 0) {
    fx.sprites({
      name: 'motes', sprite: 'mote', at: 0.28, rate: fx.p.motes * n, life: [0.6, 1],
      from: { shape: 'box', w: 1.7 * B, h: 1.5 * B, at: [0, 1.05 * B] },
      speed: [0.05, 0.25], drag: 1.4, gravity: calm ? 0.9 : 2.1,
      wobble: calm ? undefined : { amp: 0.12, freq: 1.5 },
      size: [0.052 * Math.sqrt(B), 0.095 * Math.sqrt(B)],
      sizeOver: keys([0, 0.2], [0.15, 1], [0.75, 0.85], [1, 0]),
      alphaOver: fade(0.1, 0.3), color: ['core', 'primary', 'secondary'], glow: soft ? 0.95 : 0.35,
      close: { size: keys([0, 1], [0.22, 0]) },
    });
  }

  fx.light({
    name: 'light', loop: false, dur: 0.52, pos: [0, blockY], color: 'primary',
    intensity: keys([0, 0.2], [0.35, 1.3], [1, 0.65]), radius: 3.2 * B + 0.8,
  });
  fx.light({
    name: 'light', at: OPEN, dur: PERIOD, pos: [0, blockY], color: 'primary',
    intensity: (u) => 0.65 + 0.15 * Math.cos(u * TAU), radius: 3 * B + 0.8,
    close: { alpha: keys([0, 1], [0.22, 1.5], [0.55, 0]) },
  });

  // ---- Release on stop(): block cracks with bright lines (0..0.15 s in blockClose above) and shatters:
  // a cold puff of frost hangs behind while jagged shards fly outward, tumble and fall under real gravity.
  const shatterAt = 0.14;
  const shardScale = Math.pow(B, 0.65);

  if (soft) {
    fx.shape(glow, {
      name: 'frostMist', when: 'stop', at: shatterAt - 0.02, dur: 0.18, pos: [0, blockY], size: 1.35 * B,
      color: 'primary', color2: 'core', glow: 1, alpha: keys([0, 0.45], [0.28, 0.85], [1, 0]), p: { power: 1.2 },
    });
  }

  // Hanging puff of cold frost mist drawn BEHIND the shards in contrasting roles so flying shards stay crisp in every theme.
  const puffCount = Math.round((flat ? 5 + 3 * F : 8 + 6 * F) * k);
  const puffScale = B * (0.62 + 0.38 * F);
  fx.sprites({
    name: 'frostMist', when: 'stop', at: shatterAt + 0.02, sprite: 'puff', count: puffCount, emit: 0.06,
    life: [0.3, 0.44], from: { shape: 'box', w: 1.25 * B, h: 1.2 * B, at: [0, blockY] },
    speed: [0.5 * puffScale, 1.35 * puffScale], drag: 3.6, gravity: 0.6,
    size: flat ? [0.1 * puffScale, 0.17 * puffScale] : [0.17 * puffScale, 0.3 * puffScale],
    sizeOver: keys([0, 0.45], [0.24, 1], [0.7, 0.88], [1, 0]),
    alpha: soft ? 0.48 : 0.85, alphaOver: fade(0.1, 0.45),
    color: ['core', 'secondary'], glow: soft ? 0.3 : 0,
  });

  // Main tumbling ice shards bursting outward from the block, spinning and falling under real gravity.
  fx.sprites({
    name: 'shards', when: 'stop', at: shatterAt, sprite: 'shard', count: Math.round(fx.p.shards * k), emit: 0.035,
    life: [0.3, 0.46], from: { shape: 'box', w: 1.15 * B, h: 1.35 * B, at: [0, blockY] },
    dir: UP, spread: TAU, speed: calm ? [1.3 * shardScale, 2.5 * shardScale] : [2.7 * shardScale, 5.4 * shardScale],
    drag: 2.9, gravity: 7.8,
    size: [0.11 * shardScale, 0.2 * shardScale], aspect: [1.3, 2.3], rot: [0, TAU],
    spin: calm ? 0 : [-12, 12],
    sizeOver: keys([0, 1], [0.65, 0.92], [1, 0]), alphaOver: fall(0.55),
    color: ['core', 'primary', 'secondary'], glow: soft ? 0.72 : 0.15,
  });

  // Fine bright ice splinters flying off faster with the shards for crisp shatter detail.
  fx.sprites({
    name: 'shards', when: 'stop', at: shatterAt, sprite: 'spark', count: Math.round(fx.p.shards * 0.55 * k), emit: 0.03,
    life: [0.18, 0.34], from: { shape: 'box', w: 1.0 * B, h: 1.25 * B, at: [0, blockY] },
    speed: calm ? [1.5 * shardScale, 2.8 * shardScale] : [3.0 * shardScale, 5.6 * shardScale],
    drag: 4.0, gravity: 5.5,
    size: [0.05 * shardScale, 0.08 * shardScale], aspect: [2.0, 3.6],
    sizeOver: fall(0.35), alphaOver: fade(0.05, 0.4),
    color: ['core', 'primary'], glow: 0.95,
  });

  // ---- Sounds & camera feel
  fx.sound('whoosh', { pitch: 1.5, volume: 0.45 });
  fx.sound('shield', { at: 0.22, pitch: 1.45, volume: 0.75 });
  fx.sound('pop', { when: 'stop', at: 0.02, pitch: 1.6, volume: 0.7 });
  fx.sound('hit', { when: 'stop', at: shatterAt, pitch: 1.5, volume: 0.85 });
  fx.sound('sparkle', { when: 'stop', at: shatterAt + 0.03, pitch: 1.25, volume: 0.5 });

  if (!calm) {
    fx.feel({ at: 0.24, shake: 0.07, hitstop: 30, zoom: 0.015 });
    fx.feel({ when: 'stop', at: shatterAt, shake: 0.15, zoom: 0.02 });
  }
}

export default defineEffect({
  id: 'debuff.frozen',
  title: 'Frozen',
  category: 'debuff',
  use: 'A character is frozen solid in a jagged block of ice: play it at their feet while frozen and stop it to crack and shatter the block free.',
  find: {
    en: ['frozen', 'freeze', 'ice block', 'encased in ice', 'frozen solid', 'ice prison', 'frost debuff', 'cryo', 'shatter ice'],
    zh: ['冰冻', '冻结', '冰块', '冰封', '冰牢', '冻住', '碎冰'],
  },
  events: ['debuff.freeze'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.25,
  extent: 2.4,
  // The block stands up from the character's feet (y = 0) into a tall faceted crystal cluster, centred over the torso.
  center: [0, 0.62],
  // At blockSize 1.8, frost 1.8 and spikes 2, the ground frost ring and flying shards reach about 4.3 units from center.
  extentMax: 4.5,
  elemental: true,
  params: {
    blockSize: { default: 1, min: 0.55, max: 1.8, about: 'Size of the ice block and ground frost in units; 1 encases a character one unit wide.' },
    shards: { default: 22, min: 6, max: 48, about: 'Ice shards thrown outward when the frozen block shatters on stop.' },
    spikes: { default: 1, min: 0.2, max: 2, about: 'Length and jaggedness of the outer crystal spikes jutting from the block; 0.2 is smoother, 2 is bristling.' },
    facets: { default: 1, min: 0.3, max: 2, about: 'Contrast and boldness of the internal crystal facets and bevel edges.' },
    rim: { default: 1, min: 0.4, max: 2.2, about: 'Width of the bright frosty rim round the block; 0.4 is a fine line, 2.2 a thick frosted edge.' },
    glint: { default: 1, min: 0, max: 3, about: 'Cold light glints sweeping across the ice block per 2 s loop; 0 holds it still. Rounded to a whole number.' },
    motes: { default: 10, min: 0, max: 32, about: 'Frost motes drifting and falling around the ice block per second while frozen. Use 0 for none.' },
    frost: { default: 1, min: 0.3, max: 1.8, about: 'Spread of the jagged frost ring on the floor and the puff of frost that hangs when the block shatters.' },
  },
  variants: {
    glacial: {
      about: 'Deep glacial ice: a towering, heavily chiseled cyan-blue monolith bristling with spikes that shatters into a storm of shards.',
      colors: ['#6ee7ff', '#1b5fd6', '#e8fbff'],
      params: { blockSize: 1.45, spikes: 1.8, facets: 1.7, rim: 1.5, shards: 42, motes: 22, frost: 1.4 },
      shake: 1.6,
      pitch: 0.85,
    },
    blackIce: {
      about: 'Dark cursed frost: a sleek violet-indigo crystal prison with minimal spikes, sharp facet edges and no shatter mist.',
      colors: ['#5c4aff', '#1d1448', '#b8d8ff'],
      params: { spikes: 0.4, facets: 1.6, rim: 1.6, glint: 2, motes: 6, frost: 0.7 },
      parts: { frostMist: { off: true } },
      pitch: 0.75,
    },
    amber: {
      about: 'Encased in golden amber: a smooth, heavy resin block with slow glints, no falling frost motes and a clean shatter.',
      colors: ['#ffae2b', '#9e4708', '#fff0b3'],
      params: { spikes: 0.35, facets: 0.7, rim: 1.2, glint: 1, motes: 0, frost: 0.5, shards: 26 },
      parts: { frostCreep: { off: true }, frostMist: { off: true } },
      pitch: 0.9,
    },
    hoarfrost: {
      about: 'Light rime encasement: a smaller, delicate shell of pale frost with thick falling snow motes and a wide frosty base.',
      colors: ['#c8f4ff', '#6cb2d8', '#ffffff'],
      params: { blockSize: 0.75, spikes: 0.7, facets: 0.6, rim: 1.8, motes: 28, shards: 14, frost: 1.6 },
      volume: 0.75,
      shake: 0.5,
      pitch: 1.2,
    },
    emeraldCrystal: {
      about: 'Crystallised in jagged emerald: a spiky green gem cluster with vivid diamond shards and rapid glints, for stasis or petrify.',
      colors: ['#34e89e', '#0e6b4c', '#d8fff0'],
      params: { blockSize: 1.15, spikes: 1.9, facets: 1.9, glint: 3, motes: 8, shards: 32 },
      shapes: { mote: 'diamond', shard: 'diamond' },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
