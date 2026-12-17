import { defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { skipWake, wetPebble } from '../../shapes/skipping-stone.ts';

type Param = 'reach' | 'height' | 'stoneSize' | 'radius' | 'width' | 'drops' | 'spray' | 'depth';

function skip(fx: Fx<Param>, calm: boolean): void {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const reach = p.reach * (calm ? 0.58 : 1);
  const height = p.height * (calm ? 0.22 : 1);
  const rock = p.stoneSize;
  const hits = [
    { at: 0, x: 0, power: 1 },
    { at: 0.46, x: reach * 0.61, power: 0.76 },
    { at: 0.78, x: reach, power: 0.9 },
  ] as const;
  for (const { at, x, power } of hits) {
    const phase = fx.rand.next() * TAU;
    for (let j = 0; j < 2; j++) {
      const radius = p.radius * power * (j ? 1 : 1.56) * (0.8 + 0.2 * k);
      const spread = ramp(radius * (calm ? 0.52 : 0.17), radius, ease.out);
      fx.shape(skipWake, {
        name: 'ripples', at: at + j * 0.09, dur: 0.77 - j * 0.12,
        space: 'ground', pos: [x, 0], size: [spread, u => p.depth * spread(u)],
        color: j ? 'primary' : 'secondary', color2: 'accent', color3: 'core',
        p: { width: ramp(p.width * 1.66, 0.06), phase: phase + j * 3 },
        glow: 0.22, alpha: fx.look.solid ? 1 : fall(0.52),
      });
    }
    const velocity = p.spray * power * (calm ? 0.32 : 1);
    for (const side of [-1, 1]) {
      const reach = (side < 0 ? 0.15 : 0.095) * velocity;
      fx.ribbon({
        name: 'splash', at, dur: 0.28, segments: 10,
        path: (s, u) => [
          x + side * reach * (0.14 + s * s * 0.84) * ease.outCubic(u),
          reach * s * (0.18 + 0.92 * Math.sin(Math.PI * ease.out(u))),
        ],
        width: keys([0, 0.08], [0.24, 0.32 * power], [1, 0]),
        taper: s => Math.sqrt(1 - s),
        color: ['primary', 'accent', 'core'], glow: 0.25,
      });
    }
    fx.sprites({
      name: 'spray', at, sprite: 'drop', count: Math.round(p.drops * power * fx.intensity),
      from: { shape: 'ring', r: rock * 0.43, at: [x, 0.03] },
      life: [0.18, 0.34], dir: Math.PI * 0.55, spread: 0.94, speed: [velocity * 0.67, velocity],
      gravity: 5.2 * velocity, size: [0.075, 0.13], aspect: [1.1, 1.7], rot: 'velocity',
      sizeOver: keys([0, 0.5], [0.2, 1], [0.7, 0.74], [1, 0]),
      color: ['core', 'accent', 'primary'], glow: 0.44,
    });
    fx.sound('pop', { at, pitch: 1.45 - at * 0.69, volume: 0.43 * power });
  }

  // Both flight segments use the same acceleration, so the shorter second hop is lower.
  function path(t: number): Vec2 {
    const first = t < hits[1].at;
    const a = first ? hits[0] : hits[1], b = first ? hits[1] : hits[2];
    const dt = b.at - a.at;
    const u = Math.min(1, (t - a.at) / dt);
    return [a.x + u * (b.x - a.x), rock * 0.22 + 4 * height * (dt / 0.46) ** 2 * u * (1 - u)];
  }
  fx.shape(wetPebble, {
    name: 'stone', dur: 0.93, pos: u => path(u * 0.93),
    size: [rock, u => rock * (0.64 + (calm ? 0 : 0.12 * Math.cos(16 * u)))],
    color: 'secondary', color2: 'accent', color3: 'core', glow: 0,
    rot: u => (calm ? 0 : 0.31 * Math.sin(14 * u)),
    p: { spin: ramp(0, calm ? 0.6 : TAU * 1.6), sink: keys([0, 0], [0.84, 0], [1, 1.9]) },
  });
}

export default defineEffect({
  id: 'water.skipping-stone',
  title: 'Skipping stone',
  category: 'water',
  use: 'Place at the first touch of a flat rock skipping to the right across a pond.',
  find: {
    en: ['bouncing wet rock ripples', 'skipping stone', 'pebble skimming water', 'pond splash rings'],
    zh: ['打水漂', '石子弹跳', '水面涟漪', '石头落水'],
  },
  events: ['water.splash'],
  timing: 'once',
  duration: 1.65,
  center: [1.28, 0.32],
  extent: 2.72,
  extentMax: 3.9,
  kind: 'rings',
  objects: ['stone'],
  elemental: true,
  params: {
    reach: { default: 2.56, min: 1.7, max: 3.4, about: 'Distance between the first and last splashes.' },
    height: { default: 1.05, min: 0.4, max: 1.65, about: 'Height of the first bounce above the water.' },
    stoneSize: { default: 0.39, min: 0.2, max: 0.46, about: 'Half-width of the spinning pebble.' },
    radius: { default: 1.23, min: 0.68, max: 1.45, about: 'Reach of the outermost water ridge.' },
    width: { default: 0.17, min: 0.12, max: 0.205, about: 'Thickness of the reflected bands of water.' },
    drops: { default: 14, min: 6, max: 28, about: 'Number of beads kicked up on first contact.' },
    spray: { default: 4.6, min: 2.6, max: 6, about: 'Launch speed of the spray at each bounce.' },
    depth: { default: 0.48, min: 0.31, max: 0.8, about: 'Depth of the ripples relative to their width.' },
  },
  variants: {
    skim: { about: 'A light pebble skips low and fast across a still pond.', speed: 1.25,
      colors: ['#2185aa', '#184383', '#28bac6'],
      params: { height: 0.42, reach: 2.84, stoneSize: 0.29, drops: 9, width: 0.15 } },
    boulder: { about: 'A heavy stone slaps down in a broad fan of water.', speed: 0.8,
      params: { stoneSize: 0.46, radius: 1.42, drops: 26, spray: 5.7, width: 0.17 } },
    moonlight: { about: 'Silver rings trace a tall skip across dark water.', colors: ['#599acd', '#464777', '#a4faff'],
      params: { height: 1.5, depth: 0.69, radius: 0.89, spray: 3.2 } },
  },
  build: fx => skip(fx, false),
  reduced: fx => skip(fx, true),
});
