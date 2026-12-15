import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Particle, Role } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'radius' | 'lift' | 'dustSpeed' | 'covers' | 'cracks' | 'bulge' | 'dust' | 'debris';

const UP = Math.PI / 2;
// Seconds the whole thing takes: the covers' flight is the longest part.
const LENGTH = 1.9;
// Seconds the bulge takes to reach its full radius.
const RISE = 0.7;
// The share of the ring's radius where the covers sit and the bulge reaches.
const REACH = 0.92;
// Gravity the covers and the chunks fall with, in units per second squared.
const G = 16;
// Room round a ring in its quad, so its glow is never cut off by the quad's edge.
const ROOM = 1.2;

/** Time the bulge front, which reaches REACH x radius at RISE seconds on an ease-out curve, is at a share `x` of the way out. */
function arrive(x: number): number {
  return RISE * (1 - (1 - Math.min(0.99, x)) ** (1 / 3));
}

/** Both versions share one builder; `calm` is the reduced-motion one: the same ring, a slow swell and no shake. */
function stomp(fx: Fx<Params>, calm: boolean): void {
  const n = fx.intensity;
  const R = fx.p.radius;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const pix = fx.look.theme.pixel > 0;
  // Dust and rubble are grey unless a game gives them colours: then they take the game's.
  const greyOr = (part: string, own: readonly Role[]): Role | readonly Role[] => (fx.recoloured(part) ? own : fx.look.backdrop === 'light' ? 'dark' : ['light', 'dark']);
  const dustPaint = greyOr('dust', ['secondary', 'accent', 'primary']);
  const rubblePaint = greyOr('debris', ['secondary', 'accent', 'primary']);
  const sink = { size: keys([0, 1], [0.35, 0]) };

  // The foot lands: a hot flash and a short white star on the ground.
  if (!calm) {
    if (fx.look.edge > 0.2) {
      fx.shape(glow, { name: 'flash', dur: 0.14, size: ramp(0.8, 1.6 * Math.sqrt(R), ease.outExpo), pos: [0, 0.2], color: 'core', color2: 'primary', alpha: fall(0.2), glow: 1, p: { power: 1.6 } });
    }
    fx.shape(burst, {
      name: 'flash', dur: 0.16, space: 'ground', size: ramp(0.5 * R, 0.9 * R, ease.outExpo), color: 'core', color2: 'primary', alpha: fall(0.3), glow: 0.9,
      p: { spikes: 7, sharp: 2.2, inner: 0.08, jitter: 0.4 },
    });
  }

  // The cracks run out from the foot over the asphalt and stay a moment.
  fx.shape(burst, {
    name: 'cracks', space: 'ground', dur: 1.2, size: ramp(0.35 * R, 1.08 * R, ease.outExpo), rot: fx.rand.angle(), color: 'secondary', color2: 'accent',
    alpha: keys([0, 1], [0.7, 1], [1, 0]), glow: 0.4,
    p: { radius: 0.9, spikes: Math.round(fx.p.cracks), sharp: 2.4, inner: 0.04, jitter: 0.7 },
  });

  // The road bulging out in a ring: a broad band that races to full size, thins and sinks again. Flat themes thin it by width.
  const wide = 0.16 * fx.p.bulge;
  const dur = calm ? 1.0 : 1.1;
  if (flat) {
    fx.shape(solidRing, {
      name: 'bulge', space: 'ground', dur, size: R * ROOM, color: 'primary', color2: 'core', glow: 0,
      p: { radius: (u) => (REACH * ease.outCubic(Math.min(1, (u * dur) / RISE))) / ROOM, width: keys([0, 0.05], [0.12, wide * chunk * 0.6 / ROOM], [0.9, 0.012], [1, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'bulge', space: 'ground', dur, size: R * ROOM, color: 'primary', color2: 'core', glow: 0.8, alpha: keys([0, 0.4], [0.1, 1], [0.75, 0.7], [1, 0]),
      p: { radius: (u) => (REACH * ease.outCubic(Math.min(1, (u * dur) / RISE))) / ROOM, width: keys([0, 0.04], [0.15, wide * 1.3 / ROOM], [1, 0.02]), bloom: 1 },
    });
  }
  // A second, finer line riding the front of the bulge: where the asphalt splits.
  if (!flat) {
    fx.shape(ring, {
      name: 'bulge', space: 'ground', dur: 0.9, size: R * ROOM, color: 'accent', color2: 'core', glow: 1, alpha: keys([0, 0], [0.08, 0.8], [1, 0]),
      p: { radius: (u) => (REACH * 1.04 * ease.outCubic(Math.min(1, (u * 0.9) / RISE))) / ROOM, width: ramp(0.05 / ROOM, 0.01 / ROOM), bloom: 0.5 },
    });
  }

  // Manhole covers pop up in turn as the bulge reaches them, on both sides, and tumble back down.
  const pairs = Math.round(fx.p.covers);
  for (let i = 0; i < pairs; i += 1) {
    const x = REACH * R * (0.28 + 0.72 * (pairs === 1 ? 0.5 : i / (pairs - 1)));
    const reach = x / (REACH * R);
    const rise = fx.p.lift * (1 - 0.25 * fx.rand.next());
    const v0 = Math.sqrt(2 * G * rise);
    const flight = (2 * v0) / G;
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'covers', sprite: 'disc', at: arrive(reach), count: 1, emit: 0, life: flight, from: { shape: 'point', at: [side * x, 0] },
        dir: UP + side * 0.08, spread: 0, speed: v0, gravity: G, size: 0.3, sizeOver: keys([0, 1], [0.9, 1], [1, 0]), aspect: 1,
        color: ['accent', 'primary'], glow: 0.3,
        each: (p: Particle) => {
          p.aspect = Math.max(0.3, Math.abs(Math.cos(p.age * 7 + p.r[0] * 6)));
          p.rot = p.r[1] * 0.6 * side;
        },
      });
    }
  }

  // Grey dust rolls out along both sidewalks.
  const roll = fx.p.dustSpeed;
  for (const side of [0, Math.PI]) {
    fx.sprites({
      name: 'dust', sprite: 'puff', at: 0.03, count: (fx.p.dust / 2) * n, emit: 0.5, life: [0.8, 1.2], from: { shape: 'box', w: 0.5, h: 0.2, at: [0, 0.1] },
      dir: side, spread: 0.12, speed: [0.55 * roll, roll], drag: 1.4, gravity: -0.5, size: [0.3 * Math.sqrt(R), 0.5 * Math.sqrt(R)],
      sizeOver: ramp(0.6, 1.5, ease.outCubic), rot: [-0.15, 0.15], aspect: [1.5, 2.2], color: dustPaint,
      alpha: 0.7, alphaOver: pix ? undefined : fade(0.1, 0.6), glow: 0.1, close: sink,
    });
  }

  // Chunks of road thrown up and falling back.
  if (fx.p.debris >= 1) {
    fx.sprites({
      name: 'debris', sprite: 'shard', at: 0.05, count: fx.p.debris * n, emit: 0.3, life: [0.55, 0.85],
      from: { shape: 'line', from: [-0.8 * R, 0], to: [0.8 * R, 0] }, dir: UP, spread: 0.8, speed: [3, 7 * Math.sqrt(fx.p.lift)], drag: 0.3, gravity: G * 0.9,
      size: [0.07, 0.14], sizeOver: fall(0.7), rot: [0, 6.28], spin: [-8, 8], color: rubblePaint, glow: 0.2,
    });
  }

  fx.light({ name: 'light', dur: 0.7, pos: [0, 0.4], color: 'primary', radius: 3 + 1.2 * R, intensity: keys([0, 1.6], [0.2, 1], [1, 0]) });
  fx.feel(calm ? { hitstop: 40 } : { shake: 0.75, zoom: 0.03, hitstop: 70 });
  fx.sound('heavy');
  fx.sound('hit', { at: 0.18, volume: 0.5, pitch: 0.7 });
}

export default defineEffect({
  id: 'tech.kaiju',
  title: 'Kaiju footfall',
  category: 'tech',
  use: 'A giant creature, mech or boss stamps down on a street or arena floor. Play it at the point of the footfall.',
  find: {
    en: ['kaiju', 'giant monster', 'monster footstep', 'stomp', 'footfall', 'ground shockwave', 'manhole covers', 'street bulge', 'boss stomp', 'godzilla style'],
    zh: ['怪兽', '怪兽脚步', '巨兽', '踩踏', '地面冲击波', '井盖', '街道震动'],
  },
  events: ['land.heavy'],
  timing: 'once',
  duration: LENGTH,
  extent: 4.2,
  extentMax: 9,
  source: 'kaiju/ring-in-the-asphalt',
  params: {
    radius: { default: 2.6, min: 1.4, max: 5, about: 'Radius the asphalt ring bulges out to, in units; the cracks and the covers follow it.' },
    lift: { default: 1.6, min: 0.6, max: 2.6, about: 'How high the manhole covers jump, in units.' },
    dustSpeed: { default: 9, min: 4, max: 16, about: 'How fast the grey dust wave rolls down the sidewalks, in units per second.' },
    covers: { default: 4, min: 0, max: 6, about: 'Manhole covers on each side of the ring, jumping one after another; 0 for none. Rounded to a whole number.' },
    cracks: { default: 11, min: 6, max: 20, about: 'Cracks running out from the foot. Rounded to a whole number.' },
    bulge: { default: 1, min: 0.5, max: 2, about: 'How broad the raised band of road is, as a share of the usual width.' },
    dust: { default: 18, min: 6, max: 40, about: 'Puffs in the dust wave, in all.' },
    debris: { default: 14, min: 0, max: 40, about: 'Chunks of road thrown up; 0 for none.' },
  },
  variants: {
    titan: {
      about: 'A colossal footfall: a wide ring, covers thrown high, a thick dust wave and a heavy shake.',
      params: { radius: 4.4, lift: 2.5, dust: 34, debris: 30 }, shake: 1.5,
    },
    tremor: {
      about: 'A small tremor: a tight ring of cracks, a few low covers and a thin wisp of dust.',
      params: { radius: 1.6, lift: 0.8, covers: 2, dust: 8, debris: 4 }, shake: 0.5,
    },
    radioactive: {
      about: 'A glowing footfall: toxic green light welling up through the cracks and a green dust wave.',
      colors: ['#7dff3a', '#1c8f2a', '#d9ff6a', '#f4ffd6'], params: { cracks: 16, bulge: 1.5 },
    },
    desert: {
      about: 'A sand-street stomp: a broad warm ring with no covers, a fast cloud of dust and a spray of rubble.',
      colors: ['#e0a458', '#8a5a2b', '#ffd79a', '#fff1d6'], params: { covers: 0, dustSpeed: 14, dust: 36, debris: 28 },
    },
  },
  build(fx) {
    stomp(fx, false);
  },
  reduced(fx) {
    stomp(fx, true);
  },
});
