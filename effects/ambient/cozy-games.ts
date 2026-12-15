import { clamp01, defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { fruit } from '../../shapes/ambient-fruit.ts';

/** When the fruit has finished ripening and the glints pop, in seconds. */
const POP = 0.66;
/** How long a glint lives, in seconds. */
const LIFE = 0.7;
/** The drag on a glint: its rise is the speed it leaves at times (1 - e^(-DRAG x LIFE)) / DRAG. */
const DRAG = 3;
const REACH = (1 - Math.exp(-DRAG * LIFE)) / DRAG;
const LENGTH = 1.5;

export default defineEffect({
  id: 'ambient.cozy-games',
  title: 'Ripe sparkle pop',
  category: 'ambient',
  use: 'A crop in a farming or life-sim game has just ripened. Play it on the fruit: it turns from green to red and star glints pop off its skin.',
  find: {
    en: ['ripe', 'ripen', 'harvest ready', 'tomato', 'crop ready', 'sparkle pop', 'garden', 'farming', 'glint', 'fruit'],
    zh: ['成熟', '丰收', '番茄', '闪光', '农场', '收获', '作物'],
  },
  events: ['ui.ready'],
  timing: 'once',
  duration: LENGTH,
  extent: 1.9,
  extentMax: 2.3,
  elemental: true,
  params: {
    sparkles: { default: 4, min: 1, max: 12, about: 'How many star glints pop off the skin.' },
    popHeight: { default: 0.45, min: 0.15, max: 1.3, about: 'How far each glint rises from the skin, in units: 0.15 barely lifts, 1.3 floats up well clear of the fruit.' },
    glintSize: { default: 0.17, min: 0.08, max: 0.32, about: 'Half-width of each star glint, in units.' },
    twist: { default: 1, min: 0, max: 3, about: 'How many times each glint turns as it rises and fades: 0 for no twist.' },
    fruitSize: { default: 0.42, min: 0.22, max: 0.75, about: 'Radius of the fruit, in units.' },
    blush: { default: 1, min: 0.35, max: 1, about: 'How far the ripe colour spreads: 1 turns the whole fruit, 0.35 blushes only its lower part.' },
    leaves: { default: 4, min: 0, max: 12, about: 'Leaves around the stalk that the glints fade into: 0 for none.' },
    gleam: { default: 1, min: 0.4, max: 1.4, about: 'Size of the soft light and the ring that flash as the fruit ripens.' },
  },
  variants: {
    golden: { about: 'A golden harvest: warm yellow fruit, bright gold glints and a few more of them.', colors: ['#ffc83a', '#c98a00', '#fff1a8'], params: { sparkles: 7, gleam: 1.4 } },
    berry: { about: 'A plum-coloured berry crop with small, slow, many glints.', colors: ['#8a3dff', '#3c1a8a', '#ff9cf0'], speed: 0.8, params: { fruitSize: 0.3, sparkles: 9, glintSize: 0.11 } },
    mini: { about: 'A tiny quick pop for a crowded field: a small fruit and two small glints that barely lift.', scale: 0.7, speed: 1.3, params: { sparkles: 2, popHeight: 0.2, leaves: 2 } },
    soaring: { about: 'Glints that spin three times and float high, for a prize crop.', params: { popHeight: 1.2, twist: 3, sparkles: 8, glintSize: 0.28 } },
    frost: { about: 'A winter crop in icy blue with no leaves and a wide, cool flash.', colors: ['#7fd4ff', '#2f7fd0', '#ffffff'], params: { leaves: 0, gleam: 1.4 } },
  },
  source: 'cozy-games/ripe-sparkle-pop',
  build(fx) {
    const { sparkles, popHeight, glintSize, twist, fruitSize, blush, leaves, gleam } = fx.p;
    const given = fx.recoloured();
    const unripe = given ? 'secondary' : 'good';
    const ripe = given ? 'primary' : 'bad';
    const leafy = fx.recoloured('leaves') || given ? 'accent' : 'good';
    // The fruit: it pops in, sits green, ripens from the bottom up, settles, and shrinks away at the end.
    const quad = fruitSize / 0.9;
    const stay = keys([0, 0], [0.08, 1.12], [0.14, 1], [0.84, 1], [1, 0]);
    // A soft light and a ring flash as the fruit finishes ripening.
    if (fx.look.edge > 0.2) fx.shape(glow, {
      name: 'gleam', at: POP - 0.18, dur: 0.6, size: ramp(0.7, 1.9, ease.outCubic), color: 'accent', color2: 'core',
      alpha: keys([0, 0], [0.3, 0.55], [1, 0]), glow: 1, p: { radius: 0.95, power: 2 },
    });
    // Leaves round the stalk, still while the fruit ripens, drawn in before the fruit.
    if (leaves > 0) {
      fx.sprites({
        name: 'leaves', sprite: 'shard', count: leaves, emit: 0.12, life: [1.2, 1.4], from: { shape: 'arc', r: fruitSize * 0.95, a0: 0.5, a1: Math.PI - 0.5 },
        spread: 0.25, speed: [0.05, 0.25], drag: 2, size: [0.05, 0.085], aspect: [1.8, 2.4], rot: 'radial', sizeOver: keys([0, 0.5], [0.15, 1], [0.8, 1], [1, 0]),
        color: leafy, alpha: 1, alphaOver: 1, glow: 0.1,
      });
    }
    fx.shape(fruit, {
      name: 'fruit', size: (u) => quad * stay(u), color: unripe, color2: ripe, color3: 'accent', alpha: keys([0, 1], [1, 1]), glow: 0.35,
      p: { radius: 0.9, ripe: (u) => blush * ease.smooth(clamp01((u - 0.2 / LENGTH) / ((POP - 0.2) / LENGTH))), cap: 0.3, shine: 1 },
    });
    fx.shape(ring, {
      name: 'gleam', at: POP, dur: 0.45, size: (u) => fruitSize * gleam * (1.2 + 0.9 * ease.outCubic(u)),
      color: 'accent', color2: 'core', alpha: fall(0.25), glow: 0.8,
      p: { radius: 0.62, width: ramp(0.2, 0.03, ease.out) },
    });
    // Star glints pop off the upper skin, rise a little, twist and fade away.
    const spin = (twist * TAU) / LIFE;
    fx.sprites({
      name: 'glints', sprite: 'flare', at: POP, count: sparkles, emit: 0.09, life: [LIFE * 0.85, LIFE],
      from: { shape: 'arc', r: fruitSize * 0.9, a0: 0.25, a1: Math.PI - 0.25 }, spread: 0.3,
      speed: [(popHeight / REACH) * 0.85, popHeight / REACH], drag: DRAG, size: [glintSize * 0.8, glintSize],
      sizeOver: keys([0, 0.4], [0.2, 1], [0.7, 1], [1, 0]), rot: [0, TAU], spin: [spin * 0.95, spin * 1.05], color: ['accent', 'core', 'accent'],
      alpha: 1, alphaOver: keys([0, 0], [0.12, 1], [0.7, 1], [1, 0]), glow: 1,
    });
    fx.sound('pop', { at: 0.04, volume: 0.5 });
    fx.sound('sparkle', { at: POP });
  },
});
