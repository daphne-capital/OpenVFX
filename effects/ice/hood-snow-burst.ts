import { defineEffect, fall, keys } from '../../core/index.ts';
import { hoodSnow, winterHood } from '../../shapes/hood-snow-burst.ts';

export default defineEffect({
  id: 'ice.hood-snow-burst',
  title: 'Snow burst on red hood',
  category: 'ice',
  use: 'Place at the top of a winter hood when a snowball hits, scattering powder to both sides and leaving a snowy cap.',
  find: {
    en: ['snow burst on red hood', 'snowball hits hood', 'snow scatters off a cloak', 'powder splash on head', 'snow covered hood'],
    zh: ['红兜帽上雪花飞溅', '雪球砸中帽子', '雪粉四散', '斗篷帽积雪'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 1.05,
  extent: 1.65,
  extentMax: 2.24,
  kind: 'spray',
  objects: ['hood'],
  params: {
    hoodSize: { default: 1.36, min: 1, max: 1.62, about: 'Width of the hood and the snow clinging to it.' },
    depth: { default: 0.11, min: 0.06, max: 0.17, about: 'Thickness of the snowy lip left on the crown.' },
    count: { default: 42, min: 18, max: 72, about: 'Number of loose flakes in the two fans.' },
    speed: { default: 4.4, min: 3.1, max: 5.6, about: 'Launch speed of the loose snow.' },
    spread: { default: 0.83, min: 0.51, max: 1.12, about: 'Angle of each spray away from vertical in radians.' },
    grain: { default: 0.072, min: 0.048, max: 0.103, about: 'Typical radius of a tumbling flake.' },
    puff: { default: 0.155, min: 0.09, max: 0.23, about: 'Radius of the soft clumps that break off first.' },
  },
  variants: {
    dusting: { about: 'A little flurry brushes the crown without piling up.', params: { count: 21, grain: 0.051, depth: 0.063, speed: 3.2, puff: 0.1 }, speed: 1.2 },
    snowball: { about: 'A heavy snowball bursts into thick, high fountains of snow.', params: { count: 65, depth: 0.16, grain: 0.094, spread: 0.57, puff: 0.2 }, speed: 0.89 },
    crosswind: { about: 'A gust sweeps a wide spray of fine snow off a blue hood.', params: { spread: 1.1, speed: 4.9, grain: 0.056 }, wind: 2.2, parts: { hood: { colors: '#2356b3' } } },
  },
  build(fx) {
    const { hoodSize, depth, count, speed, spread, grain, puff } = fx.p as Record<'hoodSize' | 'depth' | 'count' | 'speed' | 'spread' | 'grain' | 'puff', number>;
    const k = Math.sqrt(fx.intensity);
    const tilt = fx.rand.range(-0.14, 0.14);
    const flakeSize = grain * k / Math.sqrt(fx.look.chunk);
    const clumpSize = puff * k / fx.look.chunk;
    const tuck = keys([0, 0], [0.075, 0.088], [0.21, -0.016], [0.35, 0], [1, 0]);
    const stay = keys([0, 1], [0.58, 1], [0.76, 0.89], [0.91, 0.32], [1, 0]);
    const size = (u: number) => hoodSize * k * stay(u);
    fx.shape(winterHood, {
      name: 'hood', dur: 0.95, size, color: 'bad', color2: 'core', color3: 'secondary', glow: 0,
      p: { tuck },
    });
    fx.shape(hoodSnow, {
      name: 'snowCap', dur: 0.95, size, color: 'core', color2: 'secondary', glow: 0,
      p: { tuck, depth, melt: keys([0, 0.36], [0.09, 1], [0.43, 0.93], [0.75, 0.74], [1, 0]) },
    });
    for (const side of [-1, 1]) {
      const dir = Math.PI / 2 + side * spread + tilt;
      const from = { shape: 'point' as const, at: [-side * hoodSize * k * 0.024, -0.025 * k] as [number, number] };
      fx.sprites({
        name: 'powder', sprite: 'puff', count: Math.ceil(count * 0.22 * fx.intensity),
        from, dir, spread: 1.12, speed: [0.27 * speed * k, speed * k], drag: 4.9, gravity: 3.7 * k,
        emit: 0.053, life: [0.22, 0.46], size: [clumpSize * 0.64, clumpSize * 1.3],
        sizeOver: keys([0, 0.51], [0.32, 1.15], [0.63, 0.84], [1, 0]), alphaOver: fall(0.37),
        color: ['core', 'secondary', 'secondary'], glow: 0.06,
      });
      fx.sprites({
        name: 'flakes', sprite: 'mote', count: Math.ceil(count * 0.5 * fx.intensity),
        at: 0.012, emit: 0.078, from, dir, spread: 1.62,
        speed: [speed * 0.49 * k, speed * 1.12 * k], gravity: 8.2 * k, drag: 2.75,
        size: [flakeSize * 0.57, flakeSize * 1.27], sizeOver: fall(0.47), life: [0.42, 0.87],
        color: ['core', 'core', 'secondary'], glow: 0.14,
      });
    }
    fx.feel({ shake: 0.048 });
    fx.sound('hit', { volume: 0.35 });
  },
});
