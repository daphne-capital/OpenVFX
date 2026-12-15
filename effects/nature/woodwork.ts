import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { sawBlade } from '../../shapes/nature-woodwork.ts';

type Param = 'bladeSpeed' | 'fanAngle' | 'dustLife' | 'dust' | 'flecks' | 'shavings' | 'reach' | 'bladeSize' | 'aim';

/**
 * A table saw biting into a board. The origin is the kerf where the blade enters the wood; the fan leaves toward +x
 * and a little up. `calm` is the reduced-motion version: the blade turns slowly and the dust drifts out in a
 * short, slow fan.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const { bladeSpeed, fanAngle, dustLife, dust, flecks, shavings, reach, bladeSize, aim } = fx.p;
  const k = fx.intensity;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const R = bladeSize;
  const slow = calm ? 0.5 : 1;
  const turns = calm ? 0.5 : bladeSpeed;

  // The blade, half sunk in the board, turning fast and gone before the dust has thinned out. It stands above the
  // kerf and is drawn first so the dust leaves in front of it.
  fx.shape(sawBlade, {
    name: 'blade', dur: 0.42, pos: [-0.3 * R, 0.5 * R], size: R * 1.1, color: 'core', color2: 'secondary', color3: 'accent',
    alpha: flat ? 1 : fade(0.08, 0.3), glow: 0.15,
    p: { turn: ramp(0, -turns * 0.42 * 1.5), radius: 0.74, teeth: 20, depth: 0.1, hole: 0.12 },
  });
  // The hot flash at the kerf where the teeth meet the wood.
  if (!flat) {
    fx.shape(glow, {
      name: 'kerf', dur: 0.2, pos: [0.1, 0.05], size: ramp(0.5 * R, 1.1 * R, ease.outCubic), color: 'accent', color2: 'core',
      alpha: fall(0.2, ease.out), glow: 1, p: { power: 1.6 },
    });
  }
  // The cut itself: a bright seam along the board the teeth just passed through.
  fx.ribbon({
    name: 'kerf', dur: 0.3, path: (s) => [-0.9 * R + s * 1.8 * R, 0.02], width: ramp(0.12 * R, 0), alpha: fall(0.2),
    head: ramp(0.1, 1, ease.outCubic), tail: ramp(0, 0.7, ease.out), color: ['accent', 'core'], glow: 0.7,
  });

  // The fan: pale dust in puffs that spread as they leave the table, thin out and drift on.
  const speed = 8 * reach * slow;
  fx.sprites({
    name: 'dust', sprite: 'puff', count: dust * k, emit: 0.28, life: [0.6 * dustLife, 1.2 * dustLife], from: { shape: 'point', at: [0.15, 0.1] },
    dir: aim, spread: fanAngle, speed: [speed * 0.4, speed], drag: 1, gravity: -1.2,
    size: [0.2, 0.42], sizeOver: pix ? keys([0, 0.6], [0.3, 1], [1, 0.1]) : keys([0, 0.5], [0.4, 1.4], [1, 1.6]),
    alphaOver: flat ? undefined : keys([0, 1], [0.35, 0.75], [1, 0]), color: ['primary', 'accent', 'secondary'], glow: 0.5,
    close: { size: ramp(1, 0) },
  });
  // Flecks that catch the shop light: bright specks thrown a little further, they flicker and settle.
  const catchLight = (p: Particle): void => {
    const tw = 0.55 + 0.45 * Math.sin(p.age * 38 + p.r[0] * 40);
    p.alpha *= tw;
  };
  fx.sprites({
    name: 'flecks', sprite: 'mote', count: flecks * k, emit: 0.3, life: [0.6 * dustLife, 1.2 * dustLife], from: { shape: 'point', at: [0.15, 0.1] },
    dir: aim, spread: fanAngle * 1.1, speed: [speed * 0.4, speed], drag: 0.9, gravity: 4,
    size: [0.05, 0.1], sizeOver: pix ? keys([0, 1], [0.8, 1], [1, 0]) : ramp(1, 0.4), alphaOver: pix ? undefined : fade(0.05, 0.3),
    color: ['core', 'accent', 'primary'], glow: 1, each: pix || flat ? undefined : catchLight, close: { size: ramp(1, 0) },
  });
  // Shavings: a few heavier curls that arc out and drop.
  fx.sprites({
    name: 'shavings', sprite: 'shard', count: shavings * k, emit: 0.2, life: [0.45 * dustLife, 0.8 * dustLife], from: { shape: 'point', at: [0.1, 0.05] },
    dir: aim + 0.1, spread: fanAngle * 0.8, speed: [speed * 0.5, speed * 0.9], drag: 0.7, gravity: 14, rot: [0, 6.28], spin: [-9, 9],
    size: [0.07, 0.13], aspect: [1.5, 3], sizeOver: fall(0.3), color: ['accent', 'secondary'], close: { size: ramp(1, 0) },
  });
  fx.light({ name: 'dust', dur: 0.5, pos: [0.4, 0.3], color: 'accent', intensity: ramp(1, 0, ease.out), radius: 3 * R });
  fx.feel({ shake: 0.06 });
  fx.sound('slash', { pitch: 0.55, volume: 0.7 });
  fx.sound('whoosh', { at: 0.05, volume: 0.35, pitch: 1.2 });
}

export default defineEffect({
  id: 'nature.woodwork',
  title: 'Table saw dust',
  category: 'nature',
  use: 'A saw cuts wood: a blade spins at the kerf and throws a fan of pale dust and flecks. Place it at the cut, pointing along +x.',
  find: {
    en: ['sawdust', 'table saw', 'woodworking', 'wood cutting', 'carpentry', 'sawing', 'saw blade', 'wood chips'],
    zh: ['锯木屑', '台锯', '木工', '锯木头', '锯末', '木屑'],
  },
  events: ['break.wood'],
  timing: 'once',
  duration: 1.7,
  extent: 5,
  extentMax: 6,
  center: [2.2, 1.4],
  params: {
    bladeSpeed: { default: 3, min: 1, max: 6, about: 'How fast the blade spins: turns it makes while it is on show.' },
    fanAngle: { default: 0.9, min: 0.3, max: 1.4, about: 'Width of the fan of dust in radians: narrow is a tight jet, wide a spray.' },
    dustLife: { default: 1, min: 0.5, max: 1.3, about: 'How long the dust and flecks stay in the air before they settle, as a multiple of the usual.' },
    dust: { default: 26, min: 8, max: 60, about: 'How many puffs of dust the fan holds.' },
    flecks: { default: 18, min: 0, max: 40, about: 'Bright flecks catching the light; 0 for none.' },
    shavings: { default: 5, min: 0, max: 14, about: 'Heavier shavings that arc out and drop; 0 for none.' },
    reach: { default: 1, min: 0.6, max: 1.3, about: 'How far and fast the fan is thrown from the kerf.' },
    bladeSize: { default: 1, min: 0.6, max: 1.5, about: 'Size of the blade and the seam it cuts, in units.' },
    aim: { default: 0.35, min: 0, max: 0.9, about: 'How far the fan points up from the table, in radians; 0 sprays straight along it.' },
  },
  variants: {
    oak: {
      about: 'Dark oak: a dark brown dust, deeper shavings and a slower, heavier throw.',
      colors: ['#a0714a', '#4a2a14', '#e0b070'], params: { reach: 0.8, shavings: 9, dustLife: 1.3 },
    },
    pine: {
      about: 'Fresh pine: pale yellow dust in a wide, bright spray with many flecks.',
      colors: ['#f3dfa0', '#c9a14a', '#fff6d0'], params: { fanAngle: 1.2, flecks: 32 },
    },
    fine: {
      about: 'A fine cloud: sanding dust that hangs in the air, with no shavings and a big, slow fan.',
      colors: ['#f4efe6', '#b9b0a0', '#fffaf0'], speed: 0.8, params: { dust: 52, shavings: 0, dustLife: 1.3, reach: 0.7, bladeSpeed: 1.5 },
    },
    rip: {
      about: 'A hard rip cut: a fast blade, a tight jet that is thrown far.',
      params: { bladeSpeed: 5.5, fanAngle: 0.4, reach: 1.3, dust: 40, shavings: 10 },
    },
  },
  source: 'woodwork/table-saw-fan',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
