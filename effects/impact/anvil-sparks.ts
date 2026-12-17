import { defineEffect, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';
import { smithAnvil } from '../../shapes/anvil-sparks.ts';

type Params = 'count' | 'speed' | 'angle' | 'width' | 'fall' | 'flash' | 'anvilSize' | 'flecks';

function strike(fx: Fx<Params>, calm: boolean) {
  const p = fx.p;
  const strength = Math.sqrt(fx.intensity);
  const speed = p.speed * (calm ? 0.55 : 1);
  const shrink = fall(0.57);
  const size = (u: number) => p.anvilSize * shrink(u);
  const weight = p.width * (fx.look.theme.pixel > 0 ? 0.95 : 1.52);
  fx.shape(smithAnvil, {
    name: 'anvil', dur: 0.75, size, pos: u => [0, -0.5 * size(u)],
    color: 'secondary', color2: 'primary', color3: 'accent', p: { heat: fall(0.08) },
  });

  // A low, wide contact flare at the lip of the anvil.
  const flare = keys([0, 0.48], [0.2, 1], [0.48, 0.8], [1, 0]);
  const reach = p.flash * strength * (calm ? 0.62 : 1);
  fx.shape(burst, {
    name: 'strike', dur: 0.19, size: [u => reach * flare(u), u => reach * 0.52 * flare(u)],
    color: 'primary', color2: 'core', glow: 0.7, p: { spikes: 8, jitter: 0.24, inner: 0.31 },
  });
  fx.light({ name: 'strike', dur: 0.16, radius: 2 * reach, intensity: fall(0), color: 'primary' });

  // Split the spray so the fastest slivers skim the face in both directions.
  for (const side of [-1, 1]) {
    const dir = side > 0 ? p.angle : Math.PI - p.angle;
    fx.sprites({
      name: 'sparks', sprite: 'spark', count: p.count * fx.intensity / 2,
      emit: 0.094, life: [0.34, 0.58], dir, spread: 1.12,
      speed: [speed * 0.49, speed], gravity: p.fall, drag: 1.65, rot: 'velocity',
      size: [weight * 0.56, weight], aspect: [2.2, 4.9], sizeOver: fall(0.42),
      color: ['core', 'accent', 'primary', 'secondary'], glow: 0.92,
    });
  }
  fx.sprites({
    name: 'flecks', sprite: 'mote', count: p.flecks * fx.intensity, emit: 0.105,
    life: [0.36, 0.69], dir: Math.PI / 2, spread: 2.65,
    speed: [speed * 0.34, speed * 0.74], gravity: p.fall * 0.84, drag: 2.45,
    size: [weight * 0.52, weight * 0.9], sizeOver: keys([0, 0.3], [0.25, 1], [0.6, 0.8], [1, 0]),
    color: ['accent', 'primary', 'secondary'], glow: 0.6,
  });
  fx.feel({ shake: 0.14, hitstop: 27 });
  fx.sound('hit', { pitch: 1.2, volume: 0.7 });
  fx.sound('coin', { pitch: 1.45, volume: 0.22 });
}

export default defineEffect({
  id: 'impact.anvil-sparks',
  title: 'Anvil sparks',
  category: 'impact',
  use: 'Play at the point of contact on a smithing anvil when a single blow sends sparks out to both sides.',
  find: {
    en: ['anvil sparks flying outward', 'blacksmith strike', 'forge sparks', 'metalworking', 'hammer blow', 'smithing sparks'],
    zh: ['铁砧火花四溅', '打铁', '锻造火花', '铁匠敲击', '金属撞击'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 0.85,
  extent: 3.1,
  extentMax: 4.1,
  elemental: true,
  kind: 'spray',
  objects: ['anvil'],
  params: {
    count: { default: 34, min: 10, max: 64, about: 'Number of elongated sparks in both fans together.' },
    speed: { default: 8.5, min: 5.5, max: 11, about: 'Launch speed of the fastest slivers in units per second.' },
    angle: { default: 0.56, min: 0.37, max: 1.04, about: 'Elevation of each fan above the face in radians.' },
    width: { default: 0.078, min: 0.052, max: 0.11, about: 'Base half-width of a spark before theme adjustments.' },
    fall: { default: 10, min: 4, max: 15, about: 'Downward acceleration as the sparks cool.' },
    flash: { default: 1.22, min: 0.7, max: 1.85, about: 'Half-width of the contact star in units.' },
    anvilSize: { default: 1.24, min: 0.75, max: 1.72, about: 'Height of the anvil below the contact point.' },
    flecks: { default: 18, min: 5, max: 34, about: 'Number of lingering round flecks above the strike.' },
  },
  variants: {
    hotIron: {
      about: 'A dense spray of orange sparks for a blow on hot iron.',
      colors: ['#ff9822', '#ad3718', '#ffd659', '#fff5be'], params: { count: 58, angle: 0.46, speed: 10 },
    },
    coldSteel: {
      about: 'A few broad silver slivers leap high from cold steel.',
      colors: ['#a5d8ff', '#445c8d', '#d6ffff'], params: { count: 16, angle: 1, width: 0.1, flecks: 6 },
    },
    tap: {
      about: 'A small quick tap for shaping fine metalwork.',
      scale: 0.74, speed: 1.3, params: { speed: 5.8, flash: 0.76, count: 12, flecks: 8 },
    },
  },
  build(fx) { strike(fx, false); },
  reduced(fx) { strike(fx, true); },
});
