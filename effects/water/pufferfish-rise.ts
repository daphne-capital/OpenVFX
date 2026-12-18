import { clamp01, defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { pufferfish } from '../../shapes/water-pufferfish-rise.ts';

const duration = 2.6;
function smooth(x: number) {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
}

function animate(calm: boolean) {
  return function build(fx: Fx) {
    const { radius, rise, inflate, spines, sway, spots, bubbles, strokes } = fx.p as Record<
      'radius' | 'rise' | 'inflate' | 'spines' | 'sway' | 'spots' | 'bubbles' | 'strokes', number>;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.next() * TAU;
    const gulp = inflate / duration;
    const puff = (u: number) => smooth((u - 0.075) / gulp);
    const buoy = (u: number) => smooth((u - 0.09 - gulp * 0.55) / (0.91 - gulp * 0.55));
    const beat = (u: number) => Math.sin(phase + u * TAU * strokes * (calm ? 0.32 : 1));
    const roll = (u: number) => Math.sin(phase + u * TAU * 1.35);
    const envelope = (u: number) => smooth(u / 0.068) * (1 - smooth((u - 0.80) / 0.177));
    const scale = radius * k;
    const travel = rise * (calm ? 0.32 : 1);

    // Displaced water follows the gulp; free bubbles can drift away from the fish.
    fx.sprites({
      name: 'wake', sprite: 'mote', at: 0.16 + inflate * 0.52, emit: 0.26,
      count: 1.6 * bubbles * fx.intensity, from: { shape: 'ring', r: 0.62 * scale },
      speed: calm ? [0.35, 0.6] : [1.15, 2.05], drag: 2.9, gravity: -1.15,
      life: [0.46, 0.86], size: [0.048, 0.095], sizeOver: keys([0, 0.4], [0.21, 1], [1, 0]),
      color: ['accent', 'primary', 'secondary'], glow: 0.32,
    });
    fx.sprites({
      name: 'bubbles', sprite: 'ring', at: 0.22, emit: 0.94, count: bubbles * fx.intensity,
      from: { shape: 'disc', r: 0.11, at: [0.69 * scale, 0.16 * scale] },
      dir: 0.32, spread: 0.68, speed: [0.32, 1.25], drag: 1.35, gravity: calm ? -1.35 : -3.65,
      life: [0.68, 1.22], size: [0.055, 0.124], sizeOver: keys([0, 0.15], [0.20, 1], [0.76, 0.79], [1, 0]),
      color: ['core', 'primary', 'accent'], glow: 0.18,
    });
    fx.shape(pufferfish, {
      name: 'fish', dur: duration, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      pos: u => [sway * (calm ? 0.16 : 1) * (roll(u) - Math.sin(phase)) * 0.52 * puff(u),
        travel * buoy(u) - 0.08 * Math.sin(Math.PI * puff(u))],
      size: u => scale * envelope(u) * (1 + (calm ? 0 : 0.07) * Math.sin(Math.PI * smooth((u - gulp) / 0.14))),
      rot: u => (calm ? 0.08 : 0.28) * puff(u) + (calm ? 0.016 : 0.085) * roll(u),
      p: {
        puff, quill: spines, spots, beat: u => beat(u) * (calm ? 0.35 : 1),
        gape: u => 0.84 + 0.78 * Math.sin(Math.PI * puff(u)) + 0.11 * beat(u),
      },
    });
    fx.sound('whoosh', { at: 0.16, volume: 0.22, pitch: 1.35 });
    fx.sound('pop', { at: 0.18 + inflate, volume: 0.44, pitch: 0.85 });
  };
}

export default defineEffect({
  id: 'water.pufferfish-rise', title: 'Pufferfish inflates and floats up', category: 'water',
  use: 'Place at a startled pufferfish to show it gulp water, bristle and bob toward the surface.',
  find: {
    en: ['pufferfish inflate and float upward', 'blowfish puff up', 'spiky balloon fish rising', 'porcupine fish defense', 'startled puffer fish'],
    zh: ['河豚膨胀上浮', '河豚鼓起身体', '刺豚受惊', '气鼓鼓的河豚', '河豚吐泡泡'],
  },
  events: ['hit.light'], kind: 'figure', objects: ['fish'], elemental: true,
  timing: 'once', duration, center: [0, 0.68], extent: 1.95, extentMax: 2.54,
  params: {
    radius: { default: 1.22, min: 0.92, max: 1.49, about: 'Overall size of the fish and its displaced water.' },
    rise: { default: 1.64, min: 0.88, max: 2.1, about: 'Distance the inflated fish floats upward.' },
    inflate: { default: 0.57, min: 0.32, max: 0.9, about: 'Seconds spent filling the belly after the first gulp.' },
    spines: { default: 0.23, min: 0.1, max: 0.36, about: 'Length of extended spines relative to the belly.' },
    sway: { default: 0.24, min: 0.05, max: 0.46, about: 'Sideways drift of the rising fish.' },
    spots: { default: 1, min: 0.6, max: 1.52, about: 'Diameter of the spots along the back.' },
    bubbles: { default: 9, min: 4, max: 17, about: 'Number of air bubbles and density of the wake.' },
    strokes: { default: 6, min: 3, max: 9, about: 'Number of paddle strokes during the rise.' },
  },
  variants: {
    lemon: { about: 'A little yellow reef puffer makes a quick escape.', colors: ['#ffc442', '#85401c', '#fff7c7'], speed: 1.26, params: { radius: 0.96, inflate: 0.35, strokes: 8, rise: 2 } },
    porcupine: { about: 'A large bristling fish raises long spines in warning.', colors: ['#ff7859', '#672653', '#ffda9a'], params: { radius: 1.45, spines: 0.36, spots: 1.4, rise: 1.12 } },
    lagoon: { about: 'A sea-green fish drifts through a dense stream of bubbles.', colors: ['#2ecca8', '#11447f', '#caffed'], speed: 0.81, params: { bubbles: 17, sway: 0.45, strokes: 3, inflate: 0.85 } },
  },
  build: animate(false), reduced: animate(true),
});
