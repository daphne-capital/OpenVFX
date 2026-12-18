import { defineEffect, keys } from '../../core/index.ts';

type Builder = Parameters<typeof defineEffect>[0]['build'];

function scatter(fx: Parameters<Builder>[0], travel: number) {
  const { count, height, spread, size, interval, streak, grit } = fx.p as Record<'count' | 'height' | 'spread' | 'size' | 'interval' | 'streak' | 'grit', number>;
  const lift = travel * height;
  const up = Math.PI / 2;
  const flat = fx.look.solid > 0;
  const coalSize = size * (flat ? 1 : 1.55) / Math.sqrt(fx.look.chunk);
  const dustSize = size * (flat ? 0.32 : 1) * (travel < 1 ? 1.25 : 1);
  // Heat leaves the small chips first. Keep the hot and cold ends addressable
  // separately when a game supplies a palette, even for just one part.
  function heat(part: string): ('core' | 'primary' | 'accent' | 'secondary' | 'gold' | 'bad')[] {
    return fx.recoloured(part)
      ? ['core', 'primary', 'accent', 'secondary', 'secondary']
      : ['core', 'gold', 'bad', 'bad', 'bad'];
  }

  // Fine incandescent dust carries a softer envelope below the heavier chips.
  fx.sprites({
    name: 'cinders', sprite: 'mote', count: grit * 0.74 * fx.intensity, emit: interval,
    life: [0.49, 0.86], dir: up, spread: spread * 1.45,
    speed: [2.8 * lift, 5.6 * lift], gravity: 10 * lift,
    size: [0.17 * dustSize, 0.37 * dustSize], aspect: [1, 1.35],
    sizeOver: keys([0, 0.3], [0.24, 1], [0.54, 0.86], [1, 0]),
    alphaOver: keys([0, 0.48], [0.22, 0.85], [0.62, 0.62], [1, 0]),
    color: heat('cinders'), glow: 0.86,
  });

  fx.sprites({
    name: 'kindling', sprite: 'mote', count: 11 * fx.intensity,
    life: [0.12, 0.29], dir: up, spread: 2.8, speed: [1.2 * lift, 3.4 * lift],
    gravity: 9 * lift, size: [0.08 * size, 0.18 * size],
    sizeOver: keys([0, 0.7], [0.19, 1.1], [1, 0]),
    color: heat('kindling'), glow: 0.75,
  });

  fx.sprites({
    name: 'sparks', sprite: 'spark', count: grit * fx.intensity, emit: interval * 0.64,
    life: [0.32, 0.69], dir: up, spread: spread * 1.32,
    speed: [3.5 * lift, 6.8 * lift], gravity: 13.6 * lift,
    size: [0.05 * size, 0.094 * size], aspect: [1.5 * streak, 3.7 * streak],
    sizeOver: keys([0, 0.55], [0.15, 1], [0.64, 0.72], [1, 0]),
    color: heat('sparks'), glow: 0.8,
  });

  fx.sprites({
    name: 'coals', sprite: fx.look.solid > 0 ? 'mote' : 'spark', count: count * fx.intensity, emit: interval,
    life: [0.84, 1.06], dir: up, spread, speed: [5.5 * lift, 7.3 * lift],
    gravity: 12.8 * lift, size: [0.095 * coalSize, 0.175 * coalSize], aspect: [1.05, 1.52],
    sizeOver: keys([0, 0.52], [0.17, 1], [0.6, 0.98], [0.82, 0.83], [1, 0]),
    alphaOver: keys([0, 1], [0.83, 1], [1, 0]), color: heat('coals'), glow: 0.62,
  });
  fx.sound('hit', { volume: 0.25, pitch: 1.45 });
}

export default defineEffect({
  id: 'fire.arcing-embers',
  title: 'Arcing embers cooling to red',
  category: 'fire',
  use: 'Play at a disturbed coal bed to toss hot chips into the air and watch them cool to red as they fall.',
  find: {
    en: ['arcing embers cooling to red', 'hot coals falling in arcs', 'campfire spits sparks', 'embers turn red in flight'],
    zh: ['弧线飞落的余烬', '火星在空中冷却变红', '篝火飞溅的火星'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.42, extent: 3.2, extentMax: 5.1,
  kind: 'spray', objects: [],
  params: {
    count: { default: 19, min: 8, max: 36, about: 'How many large coals leave the fire.' },
    height: { default: 1, min: 0.65, max: 1.25, about: 'Scale the throw and its downward pull together to raise the arcs.' },
    spread: { default: 0.94, min: 0.42, max: 1.22, about: 'Width of the fan of coals in radians.' },
    size: { default: 1, min: 0.75, max: 1.45, about: 'Width of the chips and the sparks around them.' },
    interval: { default: 0.2, min: 0.06, max: 0.34, about: 'Seconds between the first and last launches.' },
    streak: { default: 1, min: 0.7, max: 1.7, about: 'Length of the fine streaks relative to their width.' },
    grit: { default: 33, min: 12, max: 58, about: 'Number of fine sparks thrown between the coals.' },
  },
  variants: {
    forge: { about: 'A tight, high fountain of long sparks for a hammer blow.', params: { height: 1.22, spread: 0.48, grit: 56, streak: 1.65, interval: 0.08 } },
    hearth: { about: 'A few heavy coals roll out of a low, slow fire.', params: { count: 9, height: 0.68, size: 1.38, spread: 1.2, interval: 0.33, grit: 13 }, speed: 0.8 },
    frost: { about: 'Pale fragments cool to blue for a burst of icy cinders.', colors: ['#99faff', '#3653cf', '#55caff'], params: { count: 29, size: 0.83, streak: 0.75 }, speed: 1.24 },
  },
  build(fx) { scatter(fx, 1); },
  reduced(fx) { scatter(fx, 0.48); },
});
