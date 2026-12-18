import { bump, defineEffect, ease, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';
import { frostPool } from '../../shapes/ice-frost.ts';

type Params = 'seeds' | 'spreadSpeed' | 'clarity' | 'poolSize' | 'roughness' | 'armLength' | 'mist' | 'glints' | 'shards';

const DURATION = 2.6;
// The story in seconds: the needle touches at TOUCH, the star blooms, the front rolls out, the surface sets, the ice melts away.
const TOUCH = 0.12;
const FRONT_FROM = 0.16;
const GONE_FROM = 2.15;
const GONE_TO = 2.5;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function make(fx: Fx<Params>): void {
  const k = fx.intensity;
  const R = fx.p.poolSize;
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const speed = fx.p.spreadSpeed;
  // The front is done at `spread` seconds, the whole surface is solid half a second after.
  const spread = 1.3 / speed;
  const frontEnd = FRONT_FROM + spread;
  const solidEnd = frontEnd + 0.5;
  const arms = Math.round(fx.p.seeds) * 2;
  const quad = R / 0.8;

  // ---- the pool: clear water, then the frost front rolling over it, then ice. It dwindles away at the end by shrinking.
  const keep = (u: number): number => 1 - ease.in(smooth(GONE_FROM, GONE_TO, u * DURATION));
  fx.shape(frostPool, {
    name: 'ice', space: 'ground', size: (u) => quad * Math.max(0.001, keep(u)), color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.3,
    p: {
      radius: 0.8,
      front: (u) => ease.outCubic(smooth(FRONT_FROM, frontEnd, u * DURATION)),
      solid: (u) => smooth(0.7, solidEnd, u * DURATION),
      arms, armLen: fx.p.armLength, rough: fx.p.roughness, clarity: fx.p.clarity, rim: 0.045 * Math.sqrt(chunk),
    },
  });

  // ---- the needle: dips to the water, touches, lifts away
  const TIP_HIGH = 1.3;
  const tip = keys([0, TIP_HIGH], [TOUCH / DURATION, 0.02], [(TOUCH + 0.1) / DURATION, 0.02], [(TOUCH + 0.4) / DURATION, TIP_HIGH]);
  const length = 0.9;
  fx.ribbon({
    name: 'needle', dur: TOUCH + 0.5, loop: false, head: 1, tail: 0,
    path: (s, u) => [0, tip(u * (TOUCH + 0.5) / DURATION) + length * (1 - s)],
    width: (u) => (u * (TOUCH + 0.5) < TOUCH + 0.4 ? 0.07 * Math.sqrt(chunk) : 0),
    taper: (s) => (s > 0.85 ? Math.max(0.12, (1 - s) / 0.15) : 1), color: 'accent', alpha: 1, glow: 0.4,
  });

  // ---- the white star blooming from the touch, on the water
  fx.shape(burst, {
    name: 'star', at: TOUCH, dur: 0.7, space: 'ground', size: 0.5 * R * Math.sqrt(k), rot: Math.PI / 2, color: 'core', color2: 'primary', glow: 0.9,
    alpha: keys([0, 0], [0.12, 1], [0.6, 0.8], [1, 0]),
    p: { spikes: Math.round(fx.p.seeds), sharp: 2.6, inner: ramp(0.12, 0.3), radius: ramp(0.3, 1, ease.outCubic), jitter: 0.25 },
  });

  // ---- a splash of droplets at the touch
  fx.sprites({
    name: 'shards', at: TOUCH, dur: 0.6, loop: false, sprite: 'mote', count: 6 * k, emit: 0.05, life: [0.3, 0.5], from: { shape: 'point', at: [0, 0.04] },
    dir: Math.PI / 2, spread: 1.2, speed: [1, 2.2], gravity: 6, size: [0.04, 0.07], sizeOver: pix ? keys([0, 1], [1, 0]) : keys([0, 1], [0.6, 0.9], [1, 0]),
    color: ['core', 'primary'], glow: 1,
  });

  // ---- ice shards thrown up off the front as it rolls out
  fx.sprites({
    name: 'shards', at: FRONT_FROM + 0.1, dur: spread, loop: false, sprite: 'shard', count: fx.p.shards * k, emit: spread * 0.8, life: [0.4, 0.8],
    from: { shape: 'disc', r: 0.8 * R }, dir: Math.PI / 2, spread: 0.9, speed: [0.5, 1.5], gravity: 3, drag: 0.5,
    size: [0.05, 0.09], sizeOver: keys([0, 0.5], [0.15, 1], [0.7, 0.85], [1, 0]), rot: [-0.8, 0.8], spin: [-3, 3], color: ['core', 'primary'], glow: 0.6,
  });

  // ---- cold mist drifting up off the front
  fx.sprites({
    name: 'mist', at: FRONT_FROM + 0.2, dur: spread + 0.6, loop: false, sprite: 'puff', count: fx.p.mist * k, emit: spread, life: [0.6, 1],
    from: { shape: 'disc', r: 0.75 * R }, dir: Math.PI / 2, spread: 1.6, speed: [0.3, 0.7], gravity: -0.7, drag: 0.8,
    size: [0.12, 0.2], sizeOver: keys([0, 0.4], [0.25, 1], [0.8, 0.7], [1, 0]),
    alphaOver: flat ? undefined : keys([0, 0], [0.2, 0.28], [1, 0]), color: ['core', 'secondary'], glow: 0.2,
  });

  // ---- glints on the finished ice
  fx.sprites({
    name: 'glints', at: Math.min(solidEnd - 0.2, 1.7), dur: 0.8, loop: false, sprite: 'flare', count: fx.p.glints * k, emit: 0.4, life: [0.25, 0.4],
    from: { shape: 'disc', r: 0.8 * R }, speed: 0, size: [0.07, 0.13], sizeOver: bump(0.4), color: ['core', 'accent'], glow: 1,
  });

  fx.light({ name: 'light', at: TOUCH, dur: DURATION - TOUCH, color: 'primary', intensity: (u) => 0.9 * bump(0.35)(u), radius: 2.5 * R + 1 });
  fx.sound('sparkle', { at: TOUCH, volume: 0.5, pitch: 1.4 });
  fx.sound('sweep', { at: FRONT_FROM, volume: 0.35, pitch: 1.6 });
  fx.sound('pop', { at: solidEnd, volume: 0.4, pitch: 1.5 });
}

export default defineEffect({
  id: 'ice.frost',
  title: 'Freezing over',
  category: 'ice',
  kind: 'creep',
  objects: ['needle'],
  use: 'Water freezes where a needle touches it: a white star blooms, then a cloudy front rolls out and sets the surface solid. Play it on the pool or puddle to be frozen.',
  find: {
    en: ['freezing water', 'frost bloom', 'ice spreading', 'freeze', 'ice crystal', 'frozen pond', 'frost', 'ice over', 'cold snap'],
    zh: ['冰冻', '结冰', '霜花', '冰面', '冰晶', '冻结', '寒霜'],
  },
  events: ['water.splash'],
  timing: 'once',
  duration: DURATION,
  extent: 2.1,
  center: [0, 0.35],
  extentMax: 4,
  elemental: true,
  source: 'frost/nucleus-bloom',
  params: {
    seeds: { default: 4, min: 2, max: 8, about: 'Tips of the white star at the touch; the crystal arms that lead the frost are twice as many. Rounded to a whole number.' },
    spreadSpeed: { default: 1, min: 0.8, max: 2, about: 'How fast the front rolls out: 1 takes 1.3 s to cross the pool, 2 takes half that.' },
    clarity: { default: 0.5, min: 0, max: 1, about: 'How clear the finished ice is: 0 milky white frost, 1 glassy ice with a bright sheen.' },
    poolSize: { default: 1.3, min: 0.7, max: 2.2, about: 'Radius of the pool, in units.' },
    roughness: { default: 0.5, min: 0, max: 1, about: 'How ragged the edge of the front is: 0 a clean circle, 1 jagged and uneven.' },
    armLength: { default: 0.6, min: 0, max: 1.2, about: 'How far the crystal arms reach ahead of the front; 0 for a plain round front.' },
    mist: { default: 10, min: 0, max: 24, about: 'Puffs of cold mist rising off the front; 0 for none.' },
    glints: { default: 8, min: 0, max: 20, about: 'Glints that wink on the finished ice; 0 for none.' },
    shards: { default: 8, min: 0, max: 20, about: 'Ice shards thrown up as the front rolls out; 0 for none.' },
  },
  variants: {
    hoarfrost: {
      about: 'A thin, milky hoarfrost: ragged, long-armed crystals over a cloudy surface with no glints.',
      params: { clarity: 0, roughness: 1, armLength: 1.1, seeds: 6, glints: 0 },
    },
    glacier: {
      about: 'Deep glacier ice: a big, clear and glassy pool that freezes slowly with heavy mist.',
      colors: ['#7fd8ff', '#0b4a8f', '#e6fbff', '#ffffff'], params: { clarity: 1, poolSize: 2, spreadSpeed: 0.8, mist: 20 },
    },
    flash: {
      about: 'A flash freeze: the front snaps across the pool at once in a round, clean sheet.',
      speed: 1.4, params: { spreadSpeed: 2, roughness: 0.1, armLength: 0.2, shards: 14 },
    },
    toxic: {
      about: 'A poisonous crust: sickly green frost with few crystals and thick mist.',
      colors: ['#a6e63c', '#2b5a0a', '#efffb8', '#ffffff'], params: { mist: 24, seeds: 3, glints: 3 }, parts: { star: { off: true } },
    },
    puddle: {
      about: 'A small puddle: a little pool that freezes in a moment with a few tiny glints.',
      params: { poolSize: 0.7, shards: 3, mist: 4, glints: 4 },
    },
    dawnPuddle: {
      about: 'A calm dawn puddle shifting from blue-hour water to rosy pink light with soft shimmer and mist.',
      colors: ['#ff6fa5', '#247eff', '#ff94bd', '#ffe6f0'],
      params: { poolSize: 1, spreadSpeed: 0.8, clarity: 0.75, roughness: 0.35, armLength: 0, seeds: 5, mist: 6, glints: 8, shards: 0 },
      parts: { needle: { off: true }, star: { off: true }, shards: { off: true } },
    },
    chalkFinish: {
      about: 'A glossy surface turns matte as a chalky film spreads from the center to the rim.',
      colors: ['#dadada', '#94999d', '#dadada', '#ffffff'],
      glow: 0,
      params: { poolSize: 1.6, spreadSpeed: 0.95, clarity: 0, roughness: 0.7, armLength: 0, seeds: 2, mist: 0, glints: 0, shards: 0 },
      parts: {
        needle: { off: true }, shards: { off: true }, light: { off: true },
        star: { stretch: [1.25, 0.45], offset: [-0.42, 0.58] },
      },
    },
    rollingMist: {
      about: 'Thick icy mist rolling and billowing slowly over a dark cold water surface.',
      colors: ['#b8dff5', '#09223d', '#8ec5e6', '#f0f9ff'],
      density: 3,
      intensity: 1.25,
      speed: 0.75,
      params: { poolSize: 1.45, spreadSpeed: 1.15, clarity: 0.15, roughness: 1, armLength: 0, seeds: 2, mist: 24, glints: 0, shards: 0 },
      parts: {
        needle: { off: true },
        star: { off: true },
        shards: { off: true },
        glints: { off: true },
        ice: { stretch: [1.55, 0.68], brightness: 0.72, saturation: 0.7 },
        mist: { size: 4.5, stretch: [1.6, 0.75], colors: ['#f2fbff', '#b5e2fa'], brightness: 1.6, blend: 'add', offset: [0, 0.1] },
      },
    },
  },
  build(fx) {
    make(fx);
  },
});
