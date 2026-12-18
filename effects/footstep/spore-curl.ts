import { defineEffect, keys } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';

// Run back along the sole, then wind inward around a point above the heel.
function coil(x: number, y: number, reach: number, radius: number, turns: number, s: number): [number, number] {
  if (s < 0.24) {
    const t = s / 0.24;
    return [x - reach * t, y + radius * 0.32 * t * t * (3 - 2 * t)];
  }
  const t = (s - 0.24) / 0.76;
  const a = t * turns * 2 * Math.PI;
  const r = radius * (1 - 0.82 * t);
  return [x - reach - r * Math.sin(a), y + 1.32 * radius - r * Math.cos(a)];
}

// A row of round grains cut from one band. Leave a gap between neighbours.
function grainProfile(s: number, beads: number) {
  const d = ((s * beads) % 1 - 0.5) * 2.7;
  return Math.sqrt(Math.max(0, 1 - d * d)) * (0.8 + 0.2 * Math.cos(2.5 * Math.floor(s * beads)));
}

function stepSound(i: number) {
  return { at: i * 0.19, volume: 0.13, pitch: i % 2 ? 0.91 : 0.78 };
}

export default defineEffect({
  id: 'footstep.spore-curl',
  title: 'Curling spore trails behind footsteps',
  category: 'footstep',
  use: 'Place at the first step of a walk along +x to leave three alternating prints with spirals of spores rolling off the heels.',
  find: {
    en: ['curling spore trails behind footsteps', 'fungal footprints', 'mushroom spore wake', 'spiralling pollen footfalls', 'magic forest walking trail'],
    zh: ['脚步后卷曲的孢子轨迹', '蘑菇孢子脚印', '脚后跟飘出螺旋花粉', '森林足迹'],
  },
  events: ['footstep'],
  timing: 'once',
  duration: 1.5,
  extent: 1.68,
  center: [0.53, 0.4],
  extentMax: 2.25,
  kind: 'sweep',
  objects: [],
  elemental: true,
  params: {
    stride: { default: 0.87, min: 0.67, max: 1.1, about: 'Distance between successive heel strikes.' },
    reach: { default: 0.53, min: 0.29, max: 0.78, about: 'Distance behind each heel to the heart of its curl.' },
    radius: { default: 0.41, min: 0.28, max: 0.56, about: 'Outer radius of the rolling spore trail.' },
    turns: { default: 1.29, min: 0.84, max: 1.48, about: 'Number of turns before the tip dissolves.' },
    width: { default: 0.088, min: 0.036, max: 0.12, about: 'Thickness of the thread connecting the spores.' },
    count: { default: 7, min: 4, max: 11, about: 'Spore beads strung along each curl.' },
    size: { default: 0.079, min: 0.054, max: 0.113, about: 'Radius of the largest floating spores.' },
    linger: { default: 0.94, min: 0.68, max: 1.06, about: 'Seconds from each footfall until its curl disperses.' },
  },
  variants: {
    moss: {
      about: 'Large lime spores cluster in tight coils for a walk over springy moss.',
      colors: ['#83df4d', '#227459', '#f7fb91'], params: { size: 0.105, turns: 1.41, reach: 0.39, count: 9 },
    },
    fairyDust: {
      about: 'Thin rose threads and tiny gold spores hang in the air after a fairy passes.',
      colors: ['#fd8ae6', '#863cb7', '#ffdf69'], speed: 0.84, params: { count: 11, size: 0.057, width: 0.039, radius: 0.52 },
    },
    quickstep: {
      about: 'Short blue hooks flick away from the heels of a sprinter without leaving prints.',
      colors: ['#1881ce', '#4328ac', '#159b93'], speed: 1.3, parts: { prints: { off: true } },
      params: { turns: 0.87, stride: 1.03, count: 5, size: 0.097, width: 0.11, radius: 0.37, reach: 0.72 },
    },
  },
  build(fx) {
    const { stride, reach, radius, turns, width, count, size, linger } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const soft = fx.look.edge > 0.2;
    const beads = Math.max(2, Math.round(count * k));
    const dustSize = size * k / Math.sqrt(fx.look.chunk);
    for (let i = 0; i < 3; i++) {
      const at = i * 0.19;
      const side = i % 2 ? -1 : 1;
      const x = i * stride;
      const y = side * 0.135;
      const r = radius * (1 + side * 0.12) * fx.rand.range(0.94, 1.06);
      const back = reach * fx.rand.range(0.92, 1.08);
      const dur = linger * fx.rand.range(0.93, 1);
      const path = (s: number) => coil(x, y, back, r, turns, s);
      const head = keys([0, 0], [0.16, 0.43], [0.4, 0.87], [0.58, 1], [1, 1]);
      const tail = keys([0, 0], [0.38, 0], [0.66, 0.19], [0.86, 0.61], [1, 1]);

      for (const toe of [false, true]) {
        const length = (toe ? 0.178 : 0.104) * k;
        fx.shape(disc, {
          name: 'prints', space: 'ground', at: at + (toe ? 0.035 : 0), dur: dur * 0.68,
          pos: [x + (toe ? 0.242 : 0), y + (toe ? side * 0.045 : 0)], rot: side * 0.19,
          size: [length * 1.3, (toe ? 0.157 : 0.116) * k], color: 'secondary', color2: 'primary',
          p: { hole: -1, bloom: 0.12, radius: keys([0, 0.43], [0.12, 0.69], [0.5, 0.61], [1, 0]) },
        });
      }
      fx.ribbon({
        name: 'curls', at, dur, path, head, tail, segments: 42,
        width: keys([0, width * k * 0.5], [0.23, width * k], [0.58, width * k * 0.8], [1, 0]),
        taper: s => 0.28 + 0.72 * Math.sin(Math.PI * s),
        color: ['secondary', 'primary', 'accent'], glow: soft ? 0.28 : 0,
      });
      // Let the whole string flow along the growing curl before gathering at its tip.
      const grain = size * k * 2.1;
      fx.ribbon({
        name: 'spores', at, dur, segments: beads * 10,
        path: (s, u) => path(tail(u) + (head(u) - tail(u)) * s),
        taper: s => grainProfile(s, beads),
        width: keys([0, 0], [0.18, grain], [0.58, grain], [0.94, 0]),
        color: ['accent', 'secondary', 'accent', 'primary', 'accent'], glow: soft ? 0.23 : 0,
      });
      fx.sprites({
        name: 'pollen', sprite: 'mote', at: at + dur * 0.18, count: count * fx.intensity, emit: dur * 0.24,
        from: { shape: 'box', w: r * 0.76, h: r * 0.46, at: path(0.39) },
        dir: 1.24, spread: 2.52, speed: [0.38, 1.54], drag: 1.7, gravity: -1.3,
        life: [dur * 0.37, dur * 0.58], size: [dustSize * 0.38, dustSize * 0.77],
        sizeOver: keys([0, 0.3], [0.23, 1], [0.65, 0.72], [1, 0]), color: ['accent', 'primary', 'secondary'], glow: 0.3,
      });
      fx.sound('pop', stepSound(i));
    }
  },
  reduced(fx) {
    const { stride, reach, radius, turns, width, linger, count, size } = fx.p;
    const beads = Math.round(count * 0.5);
    for (let i = 0; i < 3; i++) {
      const x = i * stride;
      const y = i % 2 ? -0.135 : 0.135;
      const at = i * 0.19;
      const path = (s: number) => coil(x, y, reach * 0.75, radius * 0.75, turns, s);
      fx.ribbon({
        name: 'spores', at, dur: linger, path, segments: beads * 12,
        taper: s => grainProfile(s, beads), color: ['accent', 'primary', 'accent'],
        width: keys([0, 0], [0.22, size * 2], [0.61, size * 2], [1, 0]),
      });
      fx.ribbon({
        name: 'curls', at, dur: linger, path,
        width: keys([0, 0], [0.19, width], [0.56, width], [1, 0]), segments: 36,
        color: ['secondary', 'primary', 'accent'],
      });
      fx.shape(disc, {
        name: 'prints', at, dur: linger, space: 'ground', pos: [x + 0.13, y], size: [0.32, 0.17],
        color: 'secondary', color2: 'primary', p: { radius: keys([0, 0.52], [0.38, 0.68], [1, 0]), hole: -1, bloom: 0.12 },
      });
      fx.sound('pop', stepSound(i));
    }
  },
});
