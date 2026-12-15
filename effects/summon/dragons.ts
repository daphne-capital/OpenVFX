import { bump, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { flatGrass } from '../../shapes/summon-downwash.ts';

type Param = 'wingSpan' | 'height' | 'reach' | 'bend' | 'rays' | 'grass' | 'dust' | 'dustSize' | 'lift' | 'seeds';

// The wing strikes the ground at this time; the downdraft leaves from then.
const STRIKE = 0.3;

function downwash(fx: Fx<Param>): void {
  const n = fx.intensity;
  const span = fx.p.wingSpan;
  const reach = fx.p.reach;
  // Where the draft leaves: from under the wing's joints, on either side of the body.
  const start = Math.min(span * 0.4, reach * 0.45);
  const travel = reach - start;
  const bend = fx.p.bend;
  const H = fx.p.height;

  // The wing: a broad band that swings down from above, its tips trailing behind and up, gone as it meets the ground.
  const wingPath = (lag: number) => (s: number, u: number): [number, number] => {
    const k = Math.abs(2 * s - 1);
    const drop = ease.in(u);
    return [(s - 0.5) * span * (1 - 0.1 * k * k), 0.35 + H * (1 - drop) + lag * span * 0.22 * k * k * (1 - 0.6 * u)];
  };
  const wingColor = ['secondary', 'primary', 'core', 'primary', 'secondary'] as const;
  const taper = (s: number): number => Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, s))), 0.55);
  fx.ribbon({
    name: 'wing', at: 0, dur: 0.34, path: wingPath(1.2), width: keys([0, 0], [0.2, 0.9 + 0.2 * span], [0.8, 0.8 + 0.18 * span], [1, 0]),
    taper, color: [...wingColor], alpha: 0.9, glow: 0.6, segments: 24,
  });
  fx.ribbon({
    name: 'wing', at: 0.05, dur: 0.3, path: wingPath(0.7), width: keys([0, 0], [0.2, 0.5 + 0.1 * span], [0.8, 0.5 + 0.1 * span], [1, 0]),
    taper, color: [...wingColor], alpha: 0.9, glow: 0.8, segments: 24,
  });

  // The ring of pressed grass spreading from under the joints.
  const quad = reach * 1.12;
  fx.shape(flatGrass, {
    name: 'grass', space: 'ground', at: STRIKE, dur: 0.65, glow: 0.5, size: quad, color: 'accent', color2: 'primary', color3: 'secondary',
    alpha: keys([0, 1], [0.75, 1], [1, 0]),
    p: {
      radius: ramp(start / quad, (reach * 0.97) / quad, ease.outCubic),
      width: keys([0, 0.12], [0.25, 0.3], [0.75, 0.05], [0.92, 0]),
      rays: fx.p.rays, bend,
    },
  });
  // The wavefront of the draft: a thin ring just ahead of the blades.
  fx.shape(ring, {
    name: 'gust', space: 'ground', at: STRIKE, dur: 0.6, size: quad, color: 'core', color2: 'accent',
    alpha: keys([0, 0.9], [0.5, 0.6], [1, 0]), glow: 0.5,
    p: { radius: ramp(start / quad, (reach * 1.02) / quad, ease.outCubic), width: ramp(0.05, 0.012, ease.out), bloom: 0.6 },
  });

  // Loose blades streaking across the ground, curling round the ring.
  if (fx.p.grass >= 1) {
    fx.sprites({
      name: 'grass', sprite: 'shard', space: 'ground', at: STRIKE, count: fx.p.grass * n, emit: 0.1, life: [0.4, 0.62],
      from: { shape: 'ring', r: start }, speed: [travel * 1.6, travel * 3.2], drag: 3.5, orbit: [bend * 0.25, bend * 0.9],
      size: [0.07, 0.12], aspect: [3, 5.5], rot: 'velocity', sizeOver: ramp(1, 0.3, ease.in), alphaOver: fade(0.05, 0.6),
      color: ['primary', 'secondary', 'accent'], glow: 0.2,
    });
  }

  // The dust halo: a ring of thick puffs spreading along the ground, and puffs thrown up and out to both sides.
  if (fx.p.dust >= 1) {
    fx.sprites({
      name: 'dust', sprite: 'puff', space: 'ground', at: STRIKE + 0.01, count: Math.ceil(fx.p.dust * 0.75 * n), emit: 0.14, life: [0.6, 0.95],
      from: { shape: 'ring', r: start }, speed: [travel * 1.8, travel * 3.4], drag: 2.8, orbit: [bend * 0.1, bend * 0.4],
      size: [0.35 * fx.p.dustSize, 0.65 * fx.p.dustSize], sizeOver: ramp(0.5, 1.5, ease.outCubic), rot: [0, 6.28], spin: [-0.8, 0.8],
      color: ['secondary', 'primary', 'accent', 'secondary'], alpha: 0.9, alphaOver: bump(0.18), glow: 0.3,
    });
    const side = (dir: number, sign: number) => fx.sprites({
      name: 'dust', sprite: 'puff', at: STRIKE + 0.02, count: Math.ceil(fx.p.dust * 0.125 * n), emit: 0.16, life: [0.65, 1.0],
      from: { shape: 'box', w: 0.5, h: 0.3, at: [sign * start, 0.15] }, dir, spread: 0.7,
      speed: [travel * 2, travel * 4], drag: 2.8, gravity: -1.6 * fx.p.lift,
      size: [0.32 * fx.p.dustSize, 0.6 * fx.p.dustSize], sizeOver: ramp(0.5, 1.5, ease.outCubic), rot: [0, 6.28], spin: [-0.8, 0.8],
      color: ['secondary', 'primary', 'accent', 'secondary'], alpha: 0.9, alphaOver: bump(0.18), glow: 0.3,
    });
    side(0.25, 1);
    side(Math.PI - 0.25, -1);
  }

  // Seeds and dry chaff flung up and out of the meadow.
  if (fx.p.seeds >= 1) {
    const side = (dir: number, sign: number) => fx.sprites({
      name: 'seeds', sprite: 'mote', at: STRIKE + 0.04, count: Math.ceil(fx.p.seeds * n / 2), emit: 0.18, life: [0.7, 1.1],
      from: { shape: 'box', w: 1, h: 0.2, at: [sign * start, 0.2] }, dir, spread: 1,
      speed: [travel * 0.7, travel * 1.6], drag: 1.6, gravity: 2.5, size: [0.05, 0.1], sizeOver: ramp(1, 0.4, ease.in),
      color: ['accent', 'core', 'primary'], glow: 0.4,
    });
    side(0.7, 1);
    side(Math.PI - 0.7, -1);
  }

  fx.feel({ at: STRIKE, shake: 0.3 });
  fx.sound('whoosh', { at: 0.02, pitch: 0.7 });
  fx.sound('heavy', { at: STRIKE, volume: 0.45 });
}

export default defineEffect({
  id: 'summon.dragons',
  title: 'Dragon downwash',
  category: 'summon',
  use: 'A great winged creature beats its wings over open ground: a dragon taking off, landing or hovering over a meadow. Play it at the spot under its wings.',
  find: {
    en: ['dragon', 'downwash', 'wing beat', 'wingbeat', 'downdraft', 'wind gust', 'flattened grass', 'dust ring', 'takeoff', 'landing wind', 'wyrm'],
    zh: ['龙', '翼龙', '龙翼', '下洗气流', '扇翅', '起飞', '飞龙', '气浪', '草地'],
  },
  events: ['spawn', 'land.heavy', 'attack.heavy'],
  timing: 'once',
  duration: 1.3,
  extent: 6.5,
  extentMax: 11,
  source: 'dragons/downwash-ring',
  params: {
    wingSpan: { default: 4, min: 1.8, max: 7, about: 'Width of the sweeping wing in units, and how far from the centre the draft leaves the ground.' },
    height: { default: 3.2, min: 1.5, max: 5, about: 'How high above the ground the wing starts its stroke, in units.' },
    reach: { default: 5.5, min: 3, max: 9, about: 'How far the pressed grass and the dust spread, in units from the centre.' },
    bend: { default: 0.6, min: 0, max: 1.5, about: 'How far the flattened grass bends round the ring: 0 lies straight out, 1.5 swirls like a whirl of wind.' },
    rays: { default: 28, min: 12, max: 48, about: 'How many blades of grass lie round the ring, rounded to a whole number.' },
    grass: { default: 30, min: 0, max: 80, about: 'How many loose blades streak across the ground; 0 for none.' },
    dust: { default: 60, min: 0, max: 80, about: 'How many puffs make the dust halo; 0 for none.' },
    dustSize: { default: 1, min: 0.6, max: 2, about: 'Size of the dust puffs: small is a fine haze, large a thick cloud.' },
    lift: { default: 1, min: 0, max: 2.5, about: 'How strongly the dust rises as it spreads: 0 stays low and flat.' },
    seeds: { default: 14, min: 0, max: 40, about: 'How many seeds and bits of chaff are flung into the air; 0 for none.' },
  },
  variants: {
    meadow: {
      about: 'A dry golden meadow: straw-coloured grass and pale dust.',
      colors: { primary: '#d8b95a', secondary: '#9c8438', accent: '#f1dc8e', core: '#fff3cf' },
    },
    hurricane: {
      about: 'A violent takeoff: a wide swirling ring, thick dust and a heavy shake.',
      params: { reach: 8.5, bend: 1.4, dust: 70, dustSize: 1.5, grass: 64 }, shake: 1.8,
    },
    hover: {
      about: 'A dragon hovering low: a close, gentle downwash with little dust.',
      scale: 0.7, speed: 0.8, params: { height: 1.8, reach: 3.6, dust: 14, seeds: 5, lift: 0.5 }, shake: 0.4,
    },
    ash: {
      about: 'A burnt waste: grey ash and embers kicked up instead of grass and dust.',
      colors: { primary: '#8a8a94', secondary: '#4c4c58', accent: '#ff8a3c', core: '#ffe2c4' },
      params: { seeds: 34, lift: 1.8, dustSize: 1.3 },
    },
  },
  build(fx) {
    downwash(fx);
  },
});
