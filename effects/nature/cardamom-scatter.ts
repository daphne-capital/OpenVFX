import { clamp01, defineEffect, ease, fall, type Fx } from '../../core/index.ts';
import { cardamomPod } from '../../shapes/cardamom-pod.ts';

// The whole pods skid on the work surface. Only the lighter crumbs are airborne.
function scatter(calm: boolean) {
  return function build(fx: Fx) {
    const { count, radius, length, girth, spin, slide, seeds, flakes } = fx.p as Record<
      'count' | 'radius' | 'length' | 'girth' | 'spin' | 'slide' | 'seeds' | 'flakes', number>;
    const n = Math.max(2, Math.round(count * Math.sqrt(fx.intensity)));
    const phase = fx.rand.angle();
    const dyed = fx.recoloured('pods');
    const k = Math.sqrt(fx.intensity);
    const speed = calm ? 0.27 : 1;
    fx.sprites({
      name: 'husks', sprite: 'shard', count: flakes * fx.intensity, emit: 0.12,
      from: { shape: 'disc', r: 0.17 }, life: [0.32, 0.63],
      speed: [3 * speed, 6.3 * speed], drag: 4, gravity: 2.6,
      size: [0.05, 0.093], aspect: [1.2, 2.2], sizeOver: fall(0.35),
      color: fx.recoloured('husks') ? ['accent', 'primary'] : ['gold', 'good'], glow: 0,
    });
    fx.sprites({
      name: 'seeds', sprite: 'disc', count: seeds * fx.intensity, at: 0.045, emit: 0.14,
      from: { shape: 'disc', r: 0.26 }, life: [0.44, 0.88],
      speed: [1.6 * speed, 4.2 * speed], drag: 3.3, gravity: 1.1,
      size: [0.046, 0.069], aspect: [1, 1.18], sizeOver: fall(0.62),
      color: ['secondary', 'accent'], glow: 0,
      each(p) {
        p.rgb = [p.rgb[0] * 0.36, p.rgb[1] * 0.36, p.rgb[2] * 0.36];
      },
    });

    for (let i = 0; i < n; i++) {
      // Interleave the inner and outer tracks so nearby pods rarely land together.
      const a = phase + i * 2.39996 + fx.rand.range(-0.17, 0.17);
      const r = radius * k * Math.sqrt((i + 0.32) / n) * fx.rand.range(0.89, 1.04);
      const dx = Math.cos(a) * r;
      const dy = Math.sin(a) * r * 0.82;
      const bend = fx.rand.range(-0.32, 0.32);
      const at = i === 0 ? 0 : fx.rand.range(0.01, 0.145);
      const dur = fx.rand.range(1.08, 1.27) - at;
      const stop = slide * fx.rand.range(0.83, 1.12);
      const travel = (u: number) => ease.outCubic(clamp01(u * dur / stop));
      const base = length * fx.rand.range(0.83, 1.09) * Math.sqrt(k);
      const turn = fx.rand.angle();
      const twist = spin * fx.rand.sign() * fx.rand.range(0.55, 1.13) * speed;
      const seam = fx.rand.range(-0.23, 0.23);
      fx.shape(cardamomPod, {
        name: 'pods', at, dur, space: 'ground',
        pos: u => {
          const t = travel(u);
          const run = 1 - (calm ? 0.12 : 0.89) * (1 - t);
          const arc = bend * t * (1 - t) * speed;
          return [dx * run - dy * arc, dy * run + dx * arc];
        },
        rot: u => turn + twist * travel(u),
        size: u => base * ease.out(clamp01(u / (0.1 + 0.2 * stop))) * ease.smooth(clamp01((0.97 - u) / 0.31)),
        color: dyed ? (i % 3 === 1 ? 'secondary' : i % 3 === 2 ? 'accent' : 'primary') : 'good',
        color2: dyed ? (i % 3 === 1 ? 'accent' : i % 3 === 2 ? 'primary' : 'secondary') : 'gold',
        color3: dyed ? (i % 3 === 1 ? 'primary' : i % 3 === 2 ? 'secondary' : 'accent') : 'gold', glow: 0,
        p: { girth, turn: u => seam + 0.18 * twist * (1 - travel(u)), tint: fx.rand.range(0.84, 1.1) },
      });
    }
    fx.sound('hit', { volume: 0.19, pitch: 1.6 });
    fx.sound('hit', { at: 0.115, volume: 0.1, pitch: 1.9 });
  };
}

export default defineEffect({
  id: 'nature.cardamom-scatter',
  title: 'Green cardamom scatter',
  category: 'nature',
  use: 'Place at the spill point when a handful of green cardamom pods rolls across a counter or into a pan.',
  find: {
    en: ['green spice pods scattered', 'cardamom pods', 'spilled cardamom', 'whole spices', 'scatter green seed pods'],
    zh: ['撒落的绿豆蔻', '小豆蔻荚', '绿色香料荚散落', '撒香料', '豆蔻籽'],
  },
  events: ['item.drop'],
  timing: 'once', duration: 1.3, extent: 1.95, extentMax: 2.6,
  kind: 'spray', objects: [],
  params: {
    count: { default: 9, min: 5, max: 14, about: 'Number of whole pods in the handful.' },
    radius: { default: 1.48, min: 1.06, max: 1.96, about: 'How far the outer pods slide across the surface.' },
    length: { default: 0.42, min: 0.31, max: 0.55, about: 'Half-length of a typical capsule in units.' },
    girth: { default: 0.43, min: 0.32, max: 0.58, about: 'Fullness of the husk relative to its length.' },
    spin: { default: 2.65, min: 0.45, max: 5, about: 'How many radians the pods turn as they slide.' },
    slide: { default: 0.57, min: 0.32, max: 0.84, about: 'Seconds for the pods to come to rest.' },
    seeds: { default: 13, min: 4, max: 26, about: 'Loose seeds spilling between the pods.' },
    flakes: { default: 11, min: 4, max: 23, about: 'Number of papery husk flakes shaken loose.' },
  },
  variants: {
    pinch: { about: 'A small pinch of plump pods for a single serving.', params: { count: 5, length: 0.48, radius: 1.08, spin: 1.1, flakes: 4, seeds: 5 } },
    sackSpill: { about: 'A torn sack spills many narrow pods and loose seeds over a wide area.', params: { count: 14, radius: 1.92, length: 0.35, slide: 0.77, seeds: 25, flakes: 21 } },
    toasted: { about: 'Dry golden pods skid quickly with brittle flakes of toasted husk.', colors: ['#c08334', '#643319', '#ffda70'], params: { slide: 0.35, girth: 0.35, spin: 4.5, flakes: 20 } },
  },
  build: scatter(false),
  reduced: scatter(true),
});
