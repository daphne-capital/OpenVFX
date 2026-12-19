import { defineEffect, fall, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';

type Param = 'stride' | 'stance' | 'radius' | 'drift' | 'grains' | 'grainSize' | 'linger';

function steps(fx: Fx<Param>, calm: boolean) {
  const p = fx.p;
  const scale = Math.sqrt(fx.intensity);
  const size = scale * (fx.look.edge > 0.2 ? 1.32 : 1) / Math.sqrt(fx.look.chunk);
  const speed = p.drift * (calm ? 0.42 : 1);
  const soft = fx.look.edge > 0.2;

  for (let i = 0; i < 4; i++) {
    const at = i * 0.14;
    const side = i % 2 ? 1 : -1;
    const x = i * p.stride;
    const y = side * p.stance;
    const life = p.linger * fx.rand.range(0.92, 1);

    // Heel and forefoot plant in order. Leave the impression on the floor as the dust lifts.
    for (const toe of [false, true]) {
      const radius = (toe ? 0.17 : 0.105) * scale;
      fx.shape(disc, {
        name: 'prints', space: 'ground', at: at + (toe ? 0.028 : 0), dur: life * 0.86,
        pos: [x + (toe ? 0.18 : -0.046), y + (toe ? side * 0.035 : 0)],
        rot: side * 0.16, size: [radius, radius * (toe ? 0.72 : 0.87)],
        color: 'secondary', color2: 'accent', alpha: soft ? fall(0.26) : 1,
        p: { radius: keys([0, 0.78], [0.12, 0.88], [0.49, 0.83], [1, 0.01]), hole: -1, bloom: 0 },
      });
    }

    fx.sprites({
      name: 'dust', sprite: 'puff', at, count: 6 * fx.intensity, emit: 0.019,
      from: { shape: 'box', w: 0.12, h: 0.08, at: [x - 0.1, y] },
      dir: Math.PI - 0.33, spread: 1.04, speed: [0.72 * speed, 2.42 * speed],
      gravity: -1.65 * speed, drag: 4.2, rot: [0, TAU], spin: [-3, 3],
      life: [life * 0.65, life], size: [p.radius * size * 0.61, p.radius * size],
      sizeOver: keys([0, 0.54], [0.3, 1], [0.6, 0.82], [1, 0]),
      alphaOver: soft ? fall(0.53) : 1, color: ['primary', 'primary', 'secondary'], glow: 0.07,
    });

    fx.sprites({
      name: 'grains', sprite: 'mote', at: at + 0.02, count: p.grains * fx.intensity, emit: 0.025,
      from: { shape: 'box', w: 0.19, h: 0.09, at: [x - 0.06, y + 0.04] },
      dir: Math.PI - 0.6, spread: 1.36, speed: [1.35 * speed, 3.05 * speed],
      gravity: 7.4 * speed, drag: 1.3, rot: [0, TAU], spin: [-9, 9],
      life: [life * 0.68, life], size: [p.grainSize * size * 0.65, p.grainSize * size],
      aspect: [1.1, 1.85], sizeOver: keys([0, 0.58], [0.18, 1], [0.58, 0.9], [1, 0]),
      color: ['core', 'accent'], glow: 0.14,
    });
    fx.sound('pop', { at, pitch: 0.67 + side * 0.04, volume: 0.16 });
  }
}

export default defineEffect({
  id: 'footstep.dust-trail',
  title: 'Fast fading footstep dust trail',
  category: 'footstep',
  use: 'Place at the first footfall of a quick run along +x for four alternating dusty prints that disappear within a few beats.',
  find: {
    en: ['footstep dust trail fading fast', 'quick fading footprints', 'running dust trail', 'dusty footfalls', 'sprint heel puffs'],
    zh: ['快速消散的脚步尘迹', '奔跑扬尘', '脚印尘土', '跑步烟尘轨迹'],
  },
  events: ['footstep'],
  timing: 'once',
  duration: 0.91,
  extent: 1.54,
  center: [0.76, 0.08],
  extentMax: 2.36,
  kind: 'vapour',
  objects: [],
  elemental: true,
  params: {
    stride: { default: 0.61, min: 0.39, max: 0.83, about: 'Forward distance between footfalls.' },
    stance: { default: 0.13, min: 0.04, max: 0.27, about: 'Distance of each print from the centre line.' },
    radius: { default: 0.21, min: 0.07, max: 0.27, about: 'Half width of the largest rolling clump of dust.' },
    drift: { default: 1, min: 0.48, max: 1.37, about: 'How fast powder and grains leave the heel.' },
    grains: { default: 7, min: 3, max: 16, about: 'Number of tumbling grains from each footfall.' },
    grainSize: { default: 0.044, min: 0.028, max: 0.081, about: 'Half width of the loose grains.' },
    linger: { default: 0.35, min: 0.24, max: 0.42, about: 'Seconds each cloud takes to disperse.' },
  },
  variants: {
    flourFootprints: {
      about: 'Pale flour prints alternate heel to toe and fade behind each fresh step.',
      colors: ['#e4d9c6', '#fff8e7', '#f7edda', '#fffdf5'],
      speed: 0.72, glow: 0,
      params: { stride: 0.48, stance: 0.14, drift: 0.48, grains: 8, grainSize: 0.028, linger: 0.42 },
      parts: { prints: { size: 1.32 }, dust: { off: true }, grains: { size: 0.62 } },
    },
    paleSeeds: {
      about: 'Cream seeds flutter up from the prints of a runner crossing a dry meadow.',
      colors: ['#d7b57e', '#a08055', '#fff0be', '#ffffed'],
      params: { radius: 0.077, grains: 12, grainSize: 0.074, linger: 0.41, drift: 1.22 },
    },
    sprint: {
      about: 'Long fast strides throw tall clouds of grit behind a sprinter.',
      speed: 1.3, params: { stride: 0.79, radius: 0.25, drift: 1.31, stance: 0.075 },
    },
    trudge: {
      about: 'Heavy boots take short wide steps through deep powder that hangs near the ground.',
      speed: 0.78, params: { stride: 0.44, stance: 0.23, radius: 0.265, drift: 0.78, grains: 5, linger: 0.41 },
    },
  },
  build(fx) { steps(fx, false); },
  reduced(fx) { steps(fx, true); },
});
