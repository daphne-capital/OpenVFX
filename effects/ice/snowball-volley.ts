import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import { packedSnow, snowBloom } from '../../shapes/snowball-volley.ts';

export default defineEffect({
  id: 'ice.snowball-volley',
  title: 'Arcing snowballs burst into powder',
  category: 'ice',
  use: 'Place at the first landing point for a snowball fight, with the throws arriving from the left.',
  find: {
    en: ['arcing snowballs burst into powder', 'snowball volley', 'lob snowballs', 'snowball fight', 'thrown snowballs splatter', 'snow powder impact'],
    zh: ['雪球划过弧线炸成雪粉', '打雪仗', '抛出雪球', '雪球连发', '雪球落地飞溅'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 2.05, center: [-1.2, 0.82], extent: 3.1, extentMax: 3.9,
  kind: 'spray', objects: [], elemental: true,
  params: {
    count: { default: 3, min: 2, max: 5, about: 'Number of snowballs in the volley.' },
    distance: { default: 3.8, min: 2.6, max: 4.5, about: 'Horizontal distance from the thrower to the first hit.' },
    height: { default: 2.2, min: 1.2, max: 2.95, about: 'Height of the arc above the launching line.' },
    flight: { default: 0.8, min: 0.58, max: 0.89, about: 'Seconds each snowball spends in the air.' },
    radius: { default: 0.29, min: 0.19, max: 0.41, about: 'Radius of each packed snowball.' },
    wake: { default: 0.38, min: 0.16, max: 0.63, about: 'Fraction of the arc traced by a trailing wisp.' },
    powder: { default: 36, min: 16, max: 60, about: 'Number of loose grains thrown up by each landing.' },
    speed: { default: 5.1, min: 3.3, max: 6.3, about: 'Top speed of the powder fan in units per second.' },
  },
  variants: {
    lob: { about: 'Two large, slow snowballs crest high before breaking into dense powder.',
      params: { count: 2, height: 2.9, flight: 0.89, radius: 0.4, powder: 55 }, speed: 0.87 },
    barrage: { about: 'Five small snowballs skim low in quick succession.',
      params: { count: 5, radius: 0.2, flight: 0.59, height: 1.32, wake: 0.22, powder: 20 }, speed: 1.2 },
    freshSnow: { about: 'Blue-white snowballs leave a long wake and kick up broad fans of fine snow.',
      colors: ['#a9e3ff', '#517cb8', '#d3f5ff', '#f9fcff'], params: { wake: 0.6, speed: 6.2, powder: 57, distance: 4.4 } },
  },
  build(fx) {
    const { count, distance, height, flight, radius, wake, powder, speed } = fx.p as Record<
      'count' | 'distance' | 'height' | 'flight' | 'radius' | 'wake' | 'powder' | 'speed', number>;
    const n = Math.round(count);
    const k = Math.sqrt(fx.intensity);
    const travel = fx.reduced ? 0.53 : 1;
    const grain = k / fx.look.chunk;
    fx.signal('hit', flight);
    for (let i = 0; i < n; i++) {
      const at = 0.49 * i / (n - 1);
      const hit = at + flight;
      const x = i === 0 ? 0 : (i % 2 ? -0.73 : 0.34) + fx.rand.range(-0.15, 0.15);
      const y = i === 0 ? 0 : fx.rand.range(-0.14, 0.14);
      const crest = height * travel * ((i % 2 ? 0.75 : 1) + fx.rand.range(-0.07, 0.07));
      const r = radius * k * fx.rand.range(0.89, 1.08);
      const start = -distance * travel;
      const arc = (t: number) => [start + (x - start) * t, y * t + (1 - t) * (0.28 + 4 * crest * t)] as const;
      const roll = fx.rand.angle();
      // Both edges of the wake stop travelling when the head makes contact.
      const span = flight * (1 + wake);
      fx.ribbon({
        name: 'wake', at, dur: span, color: ['secondary', 'primary', 'accent'],
        path: (s, u) => {
          const t = u * (1 + wake);
          const tail = Math.max(0, t - wake);
          return arc(tail + s * (Math.min(1, t) - tail));
        },
        width: u => 0.56 * r * Math.min(1, (1 - u) * (1 + wake) / wake),
        taper: s => s ** 0.83, glow: 0.1,
      });
      fx.shape(packedSnow, {
        name: 'snowballs', at, dur: flight, pos: arc, size: u => r * 1.21 * Math.min(1, 0.3 + u * 7),
        color: 'core', color2: 'primary', color3: 'secondary', glow: 0,
        p: { roll: u => roll + 5 * u * travel },
      });
      // A short cloud expands in place, then separates into coarse and fine snow.
      const from = { shape: 'disc' as const, at: [x, y] as const, r: r * 0.56 };
      const launch = speed * k * (fx.reduced ? 0.55 : 1);
      fx.shape(snowBloom, {
        name: 'cloud', pos: [x, y], at: hit, dur: 0.37,
        size: u => r + (0.35 * k + launch * 0.09) * ease.outCubic(Math.min(1, 1.75 * u)),
        p: { scatter: keys([0, 0], [0.28, 0.03], [0.74, 0.52], [1, 1]) },
        color: 'core', color2: 'secondary', color3: 'primary', glow: 0.03, alpha: fall(0.74),
      });
      fx.sprites({
        name: 'powder', sprite: 'puff', from, at: hit, emit: 0.035, count: Math.ceil(powder * 0.32 * fx.intensity),
        dir: 1.45, spread: 3.08, speed: [0.22 * launch, 0.8 * launch], drag: 5, gravity: 4.8 * k,
        life: [0.22, 0.43], size: [0.53 * r / fx.look.chunk, 1.1 * r / fx.look.chunk],
        sizeOver: keys([0, 0.66], [0.27, 1.25], [0.63, 0.82], [1, 0]), alphaOver: fall(0.42),
        color: ['core', 'accent', 'primary', 'secondary'], glow: 0.04,
      });
      fx.sprites({
        name: 'flakes', sprite: 'mote', from, at: hit, emit: 0.048, count: Math.ceil(powder * fx.intensity),
        dir: 1.46, spread: 2.92, speed: [0.57 * launch, 1.17 * launch], gravity: 8.6 * k, drag: 2.35,
        life: [0.29, 0.59], size: [0.061 * grain, 0.127 * grain], sizeOver: fall(0.5),
        color: ['core', 'core', 'primary', 'secondary'], glow: 0.17,
      });
      fx.sound('hit', { at: hit, pitch: fx.rand.range(0.86, 1.15), volume: 0.27 });
    }
  },
});
