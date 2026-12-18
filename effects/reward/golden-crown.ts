import { defineEffect, fade, keys } from '../../core/index.ts';
import { coronet } from '../../shapes/coronet.ts';

export default defineEffect({
  id: 'reward.golden-crown',
  title: 'Golden crown with rising sparks',
  category: 'reward',
  use: 'Play above the winner or on a rank badge to reveal a gold crown amid tiny rising sparks.',
  find: {
    en: ['golden crown rising tiny sparks', 'coronation', 'winner crown', 'royal rank reward', 'jeweled crown sparkle'],
    zh: ['金色皇冠', '皇冠升起细小火花', '加冕', '冠军奖励', '王冠闪光'],
  },
  events: ['level.complete'],
  timing: 'once',
  duration: 2.1,
  extent: 1.85,
  extentMax: 2.45,
  center: [0, 0.38],
  kind: 'spray',
  objects: ['crown'],
  params: {
    radius: { default: 1.2, min: 0.8, max: 1.55, about: 'Size of the crown and its beaded rim.' },
    peak: { default: 0.57, min: 0.37, max: 0.78, about: 'Height of the middle point above the side points.' },
    stone: { default: 0.15, min: 0.09, max: 0.19, about: 'Width of the center jewel and matching side stones.' },
    count: { default: 46, min: 22, max: 78, about: 'Number of fine sparks lifted around the crown.' },
    spread: { default: 1.2, min: 0.65, max: 1.6, about: 'How far the sparks fan out to either side.' },
    rise: { default: 3.2, min: 1.5, max: 4.3, about: 'Buoyancy carrying the sparks up as they dim.' },
    sparkSize: { default: 0.068, min: 0.048, max: 0.095, about: 'Width of the sparks and their star glints.' },
  },
  variants: {
    slowSparks: {
      about: 'Only drifting gold sparks that rise slowly and fade away above a reward.',
      parts: { crown: { off: true }, sparks: {} }, speed: 0.55,
      params: { count: 68, sparkSize: 0.084, rise: 4.1, spread: 0.82 },
    },
    iceQueen: {
      about: 'A tall silver crown with cold blue stones for a winter champion.',
      colors: ['#b4ecff', '#2286cf', '#72fdff', '#ffffff'], params: { peak: 0.77, stone: 0.18, count: 29 },
    },
    bronze: {
      about: 'A small copper circlet with sparse sparks for a lower rank.',
      colors: ['#ea8844', '#853725', '#ffe68c'], params: { radius: 0.88, peak: 0.39, spread: 0.84, count: 24 }, speed: 1.22,
    },
  },
  build(fx) {
    const { radius, peak, stone, count, spread, rise, sparkSize } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const gold = fx.recoloured('crown') ? 'primary' : 'gold';
    const r = radius * k;
    for (const dir of [0, Math.PI]) {
      fx.sprites({
        name: 'sparks', sprite: 'spark', count: 0.5 * count * fx.intensity, emit: 1.15,
        dir, spread: 0.58, life: [0.72, 0.92], gravity: -rise * k,
        speed: [0.8 * spread * k, 1.8 * spread * k], size: [sparkSize * 0.85, sparkSize * 1.45], aspect: [1.1, 1.55],
        alphaOver: keys([0, 0], [0.15, 1], [0.64, 1], [1, 0]), sizeOver: keys([0, 0.6], [0.23, 1], [0.76, 0.93], [1, 0]),
        color: ['core', 'gold', 'gold'], glow: 0.42,
      });
    }
    fx.shape(coronet, {
      name: 'crown', dur: 1.86,
      size: keys([0, 0], [0.065, r * 0.76], [0.15, r * 1.08], [0.24, r], [0.79, r], [0.86, r * 1.035], [0.975, 0]),
      color: gold, color2: fx.recoloured('crown') ? 'accent' : 'core', color3: 'secondary', glow: 0,
      p: { peak, stone, sweep: keys([0, -1.4], [0.22, -1.4], [0.58, 1.4]) },
    });
    fx.sprites({
      name: 'glints', sprite: 'flare', count: 0.32 * count * fx.intensity, at: 0.14, emit: 1.16,
      speed: [0.55 * spread * k, 1.85 * spread * k], dir: 0, spread: Math.PI, life: [0.4, 0.72], gravity: -rise * k,
      size: [sparkSize * 1.3, sparkSize * 2.35], sizeOver: keys([0, 0], [0.32, 1], [0.67, 0.58], [1, 0]),
      color: ['gold', 'core', 'accent'], alphaOver: fade(0.14, 0.5), glow: 0.58,
    });
    fx.sound('chime' as Parameters<typeof fx.sound>[0]);
  },
});
