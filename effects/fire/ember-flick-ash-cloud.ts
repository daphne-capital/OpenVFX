import { defineEffect, ease, fade, keys, materialShape } from '../../core/index.ts';
import { billow } from '../../shapes/matter.ts';
import { disc, glow } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'fire.ember-flick-ash-cloud',
  title: 'Ember flick with an ash cloud',
  category: 'fire',
  use: 'Play at the tip of a burning stick when a tap knocks a live ember free and leaves a puff of ash.',
  find: {
    en: ['ember flick ash cloud', 'flick a coal', 'tap ash off a torch', 'cinder with a puff of ash', 'spark shedding soot'],
    zh: ['弹落火星扬起灰烬', '火星飞溅', '抖落烟灰', '余烬与灰云'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 1.16, elemental: true,
  extent: 1.85, extentMax: 2.55, center: [0.38, 0.38],
  kind: 'spray', objects: [],
  params: {
    reach: { default: 1.42, min: 0.82, max: 1.85, about: 'How far the live ember skips before breaking apart.' },
    loft: { default: 0.88, min: 0.36, max: 1.24, about: 'Height of the curved flick above the source.' },
    emberSize: { default: 0.15, min: 0.09, max: 0.22, about: 'Radius of the hot chip and thickness of its streak.' },
    radius: { default: 0.85, min: 0.48, max: 1.14, about: 'Size of the ash cloud left at the source.' },
    linger: { default: 0.94, min: 0.58, max: 1.08, about: 'Seconds the cloud and loose flakes hang in the air.' },
    count: { default: 23, min: 8, max: 44, about: 'Number of loose flakes shaken off the coal.' },
    spread: { default: 2.8, min: 1.1, max: 4.4, about: 'Width in radians of the fan of ash and sparks.' },
  },
  variants: {
    tinder: { about: 'A quick low flick for tapping the tip of a glowing twig.', scale: 0.8, speed: 1.35,
      params: { count: 12, radius: 0.74, linger: 0.7, loft: 0.5, reach: 1.08 } },
    ashHeavy: { about: 'A thick cloud of spent ash for disturbing a banked fire.',
      params: { reach: 0.94, radius: 1.14, count: 42, linger: 1.08, spread: 4.2 }, parts: { sparks: { opacity: 0.42 } } },
    snap: { about: 'A long bright skip as a dry log cracks open.',
      params: { reach: 1.85, loft: 1.1, emberSize: 0.21, spread: 1.3, radius: 0.56 }, speed: 1.18 },
  },
  build(fx) {
    const { reach, loft, emberSize, radius, linger, count, spread } = fx.p as Record<
      'reach' | 'loft' | 'emberSize' | 'radius' | 'linger' | 'count' | 'spread', number>;
    const k = Math.sqrt(fx.intensity);
    const motion = fx.reduced ? 0.49 : 1;
    const distance = reach * motion * k * fx.rand.range(0.92, 1.05);
    const height = loft * motion * k * fx.rand.range(0.91, 1.08);
    const chip = emberSize * k;
    const arc = (s: number): [number, number] => [distance * s, height * s * (2.84 - 2.2 * s)];
    const travel = (u: number) => ease.out(u);
    const flight = fx.reduced ? 0.46 : 0.34;
    const tilt = fx.rand.range(0.78, 1.24);
    const flat = fx.look.solid > 0;

    // The first fold lifts under the stroke; the smaller pockets peel back against it.
    const folds = [[0.24, 0.32, 1.12], [-0.32, 0.15, 0.92], [0.57, 0.03, 0.69],
      [-0.62, 0.39, 0.53], [-0.13, -0.18, 0.59]] as const;
    const cloud = radius * k;
    const dissipate = fade(0.17, 0.47);
    for (let i = 0; i < folds.length; i++) {
      const [dx, dy, width] = folds[i]!;
      const lag = 0.035 * i;
      const dur = (1 - lag) * linger;
      const roll = fx.rand.range(-0.43, 0.43);
      const drift = fx.rand.range(-0.16, 0.18);
      fx.shape(billow, { name: 'ashSmoke', at: 0.025 + lag * linger, dur, ...materialShape('smoke'),
        pos: u => [cloud * (0.1 + dx * ease.outCubic(u) + motion * drift * u) + 0.5 * fx.look.wind * (u * dur) ** 2,
          cloud * (0.09 + dy * ease.out(u) + 0.64 * fx.look.gravity * motion * u)],
        size: u => cloud * width * (0.18 + 0.86 * ease.outCubic(u)), rot: u => roll - dx * motion * u,
        p: { age: u => 0.05 + 0.95 * u, light: -1.4 - dx, relief: 0.84 }, alpha: u => 0.85 * dissipate(u), glow: 0 });
    }
    fx.sprites({ name: 'flakes', sprite: 'shard', at: 0.03, count: count * fx.intensity, emit: 0.09,
      from: { shape: 'disc', r: 0.15 * radius * k }, dir: 1.45, spread,
      life: [0.45 * linger, 0.91 * linger], speed: [1.4 * motion * k, 4.9 * motion * k], drag: 3.6,
      gravity: 2.8 * k, spin: [-7 * motion, 8 * motion], rot: [-3, 3], wobble: { amp: 0.07 * motion, freq: 3 },
      size: [0.046 * k, 0.091 * k], aspect: [0.55, 1.38], sizeOver: keys([0, 0.6], [0.24, 1], [0.68, 0.82], [1, 0]),
      material: 'smoke', color: ['secondary', 'primary', 'accent'], alphaOver: fade(0.08, 0.24), glow: 0 });

    // The stroke closes onto the same moving tip that releases the last grains.
    fx.ribbon({ name: 'streak', dur: flight, path: arc, segments: 24, head: travel,
      tail: u => u ** 2.35, taper: s => 0.12 + 0.88 * s,
      width: u => chip * (1.42 - 0.55 * u) * (1 - u ** 4), color: ['secondary', 'primary', 'accent', 'core'], glow: 0.64 });
    fx.shape(glow, { name: 'ember', dur: flight, pos: u => arc(travel(u)), size: 3.5 * chip,
      color: 'primary', alpha: u => (flat ? 0.26 : 0.82) * (1 - u * u), glow: 1 });
    fx.shape(disc, { name: 'ember', dur: flight, pos: u => arc(travel(u)), rot: u => tilt - 1.5 * u,
      size: [u => 1.45 * chip * (1.65 - 0.85 * u) * (1 - u ** 6), u => 1.45 * chip * (1 - u ** 5)],
      color: 'accent', color2: 'core', glow: 0.72, p: { hole: -0.1, radius: 0.58, bloom: 0.18 } });
    fx.sprites({ name: 'sparks', sprite: 'spark', count: count * 0.64 * fx.intensity, emit: 0.07,
      dir: tilt, spread: spread * 0.76, speed: [2.7 * motion * k, 7.4 * motion * k], gravity: 4.3 * k, drag: 3.8,
      life: [0.22, 0.56], size: [0.05 * k, 0.094 * k], velocityStretch: { amount: 0.45, max: 3.6 },
      color: ['core', 'accent', 'primary', 'secondary'], material: 'embers', glow: 0.92, sizeOver: u => 1 - u * u });
    fx.sprites({ name: 'crumbs', sprite: 'shard', at: flight * 0.89, from: { shape: 'point', at: arc(travel(0.89)) },
      count: 0.36 * count * fx.intensity, emit: 0.067, dir: -0.34, spread: spread * 1.2, speed: [0.84 * motion * k, 2.6 * motion * k],
      drag: 3, gravity: 3.6 * k, spin: [-5, 5], life: [0.23, 0.46], size: [chip * 0.46, chip * 0.83],
      color: ['core', 'accent', 'primary', 'secondary'], material: 'embers', glow: 0.8,
      sizeOver: keys([0, 0.35], [0.23, flat ? 0.78 : 1], [0.52, 0.66], [1, 0]) });
    fx.sound('hit', { volume: 0.22, pitch: 1.75 });
  },
});
