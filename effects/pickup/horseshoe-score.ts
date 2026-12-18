import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { pointBonus, scoreShoe } from '../../shapes/score-shoe.ts';

export default defineEffect({
  id: 'pickup.horseshoe-score',
  title: 'Glowing horseshoe score',
  category: 'pickup',
  use: 'Play at the scoring peg or pickup when a lucky horseshoe earns a point.',
  find: {
    en: ['glowing horseshoe scoring effect', 'horseshoe toss ringer', 'lucky horseshoe bonus', 'horseshoe +1 point pop'],
    zh: ['发光马蹄铁得分特效', '投马蹄铁命中', '幸运马蹄铁奖励', '马蹄铁加一分'],
  },
  events: ['pickup.coin'],
  timing: 'once',
  duration: 0.96,
  extent: 1.72,
  extentMax: 2.36,
  kind: 'glow',
  objects: ['horseshoe'],
  params: {
    radius: { default: 1.24, min: 0.92, max: 1.52, about: 'Sets the size of the horseshoe and its point emblem.' },
    band: { default: 0.155, min: 0.125, max: 0.186, about: 'Sets the thickness of the metal around the nail holes.' },
    pointSize: { default: 0.36, min: 0.26, max: 0.41, about: 'Sizes the plus one inside the shoe.' },
    hold: { default: 0.74, min: 0.56, max: 0.86, about: 'Seconds the shoe stays on screen including its bounce and exit.' },
    pulse: { default: 1.42, min: 1.1, max: 1.92, about: 'How far the scoring ripple expands.' },
    count: { default: 16, min: 6, max: 32, about: 'Number of sparks in the scoring burst.' },
    speed: { default: 4.6, min: 3, max: 6.2, about: 'Launch speed of the sparks flying past the shoe.' },
  },
  variants: {
    luckyGold: { about: 'A broad gold shoe scatters a shower of sparks for a lucky throw.', colors: ['#ffbc28', '#b3420a', '#fff689'], params: { band: 0.18, count: 30, hold: 0.86 } },
    quickPoint: { about: 'A small green shoe pops quickly for a run of ordinary points.', colors: ['#36efad', '#086170', '#eaffaa'], params: { radius: 0.94, pulse: 1.14, speed: 3.3, count: 8, hold: 0.58 }, speed: 1.25 },
    perfectThrow: { about: 'A large violet shoe throws a wide pink ripple on a perfect ringer.', colors: ['#a170ff', '#56239e', '#ff73cf'], params: { radius: 1.5, pulse: 1.91, speed: 6, pointSize: 0.4 }, speed: 0.84 },
  },
  build(fx) {
    const { radius, band, pointSize, hold, pulse, count, speed } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const pop = keys([0, 0.12], [0.15, 1.09], [0.25, 0.97], [0.34, 1], [0.64, 1], [0.69, 1.035], [0.86, 0.38], [0.96, 0.065], [1, 0]);
    const size = (u: number) => radius * k * pop(u);
    fx.shape(ring, {
      name: 'ripple', at: 0.065, dur: 0.39, size: pulse * k, color: 'accent', color2: 'primary', glow: 0.58,
      p: { radius: ramp(0.24, 0.93, ease.outCubic), width: ramp(0.135, 0, ease.out) }, alpha: fall(0.52),
    });
    fx.sprites({
      name: 'sparks', at: 0.08, emit: 0.125, count: count * fx.intensity, from: { shape: 'ring', r: 0.51 * radius * k },
      sprite: 'spark', life: [0.3, 0.61], speed: [0.63 * speed * k, speed * k], drag: 4.8, gravity: 1.4,
      size: [0.047, 0.087], aspect: [1.5, 3.3], sizeOver: fall(0.18), color: ['core', 'accent', 'primary'], glow: 0.92,
    });
    fx.shape(scoreShoe, {
      name: 'radiance', dur: hold, size: u => size(u) * (flat ? 1.1 : 1), color: 'accent',
      p: { band: band + (flat ? 0.018 : 0), aura: flat ? 0 : 0.21 }, glow: 0.95,
      alpha: flat ? 1 : keys([0, 0.4], [0.18, 0.95], [0.45, 0.46], [0.72, 0.62], [1, 0]),
    });
    fx.shape(scoreShoe, {
      name: 'horseshoe', dur: hold, size, color: 'primary', color2: 'secondary', color3: 'core', glow: 0.23,
      p: { band, shine: ramp(-1.36, 1.56) },
    });
    fx.shape(pointBonus, {
      name: 'point', at: 0.105, dur: hold - 0.105,
      size: u => pointSize * (0.535 - band) / 0.39 * size((0.105 + u * (hold - 0.105)) / hold) * ease.outCubic(Math.min(1, u * 5)),
      color: 'accent', color2: 'secondary', glow: 0.22,
    });
    fx.feel({ shake: 0.05 });
    fx.sound('coin');
  },
});
