import { defineEffect, keys } from '../../core/index.ts';
import { hailCanvas, icePellet } from '../../shapes/hail-on-canvas.ts';

function pressure(t: number, settle: number, depth: number) {
  const age = t / settle;
  if (age <= 0 || age >= 1) return 0;
  const push = Math.min(1, age * 14);
  return depth * push * Math.cos(5.8 * (age - 0.07)) * (1 - age) ** 2;
}

export default defineEffect({
  id: 'impact.hail-on-canvas',
  title: 'Hail on canvas',
  category: 'impact',
  use: 'Place at the centre of a tent wall when windblown hail dimples the stretched fabric and scatters ice chips.',
  find: {
    en: ['hailstones denting fabric wall', 'hail hitting tent', 'ice pellets on canvas', 'tarp puckering under impact', 'hailstorm on cloth'],
    zh: ['冰雹砸在布墙上', '冰雹打帐篷', '帆布凹陷回弹', '冰粒撞击篷布'],
  },
  events: ['hit.light', 'hit.heavy'],
  timing: 'once', duration: 1.45, extent: 2.25, extentMax: 2.8,
  kind: 'spray', objects: ['canvas'], elemental: true,
  params: {
    span: { default: 2, min: 1.45, max: 2.55, about: 'Half width of the cloth and spacing of the impact points.' },
    folds: { default: 4, min: 2, max: 7, about: 'Number of loose folds between the stitched side hems.' },
    radius: { default: 0.42, min: 0.26, max: 0.53, about: 'Width of each pressure pocket relative to the cloth.' },
    depth: { default: 1.15, min: 0.55, max: 1.6, about: 'How deeply the ice drives into the weave.' },
    settle: { default: 0.48, min: 0.28, max: 0.6, about: 'Seconds for the dent to spring out and settle.' },
    iceSize: { default: 0.18, min: 0.12, max: 0.26, about: 'Radius of the incoming hailstones in units.' },
    slant: { default: 0.4, min: -0.38, max: 0.54, about: 'Sideways travel of each incoming stone as a fraction of the panel span.' },
    chips: { default: 7, min: 3, max: 14, about: 'Ice splinters shed by each hailstone on contact.' },
  },
  variants: {
    sleet: {
      about: 'Small, sharply angled sleet rattles against tightly stretched blue cloth.',
      colors: ['#3885c2', '#192756', '#93dfff', '#f5ffff'], speed: 1.3,
      params: { iceSize: 0.12, radius: 0.28, settle: 0.32, folds: 2, slant: 0.53 },
    },
    heavy: {
      about: 'Large stones push deep bowls into loose canvas and break into many fragments.',
      params: { depth: 1.55, radius: 0.51, iceSize: 0.26, chips: 13, folds: 6, settle: 0.6 }, speed: 0.82,
    },
    crosswind: {
      about: 'A reverse gust hits a small ochre tent from the right.',
      colors: ['#d28740', '#562e39', '#ffe1a6', '#ffffff'], params: { slant: -0.38, span: 1.6, folds: 3, chips: 4 },
    },
  },
  build(fx) {
    const { span, folds, radius, depth, settle, iceSize, slant, chips } = fx.p as Record<
      'span' | 'folds' | 'radius' | 'depth' | 'settle' | 'iceSize' | 'slant' | 'chips', number>;
    const k = Math.sqrt(fx.intensity);
    const w = span * k, h = w * 0.78;
    const strikes = [[-0.34, 0.22, 0.23], [0.39, -0.09, 0.47], [-0.09, -0.29, 0.72]] as const;
    const hits = strikes.map(([x, y, at]) => ({
      x: x + fx.rand.range(-0.075, 0.075), y: y + fx.rand.range(-0.08, 0.08), at,
    }));
    const [a, b, c] = [hits[0]!, hits[1]!, hits[2]!] as const;
    const open = keys([0, 0], [0.09, 1], [0.76, 1], [0.86, 0.78], [0.96, 0]);
    fx.shape(hailCanvas, {
      name: 'canvas', size: [u => w * open(u), u => h * open(u)],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: {
        folds, radius,
        ax: a.x, ay: a.y, az: u => pressure(u * fx.duration - a.at, settle, depth),
        bx: b.x, by: b.y, bz: u => pressure(u * fx.duration - b.at, settle, depth),
        cx: c.x, cy: c.y, cz: u => pressure(u * fx.duration - c.at, settle, depth),
      },
    });
    for (const hit of hits) {
      const x = w * hit.x, y = h * hit.y, dx = slant * w, dy = (1.16 - hit.y) * h;
      const flight = 0.22, at = hit.at - flight, r = iceSize * k * fx.rand.range(0.88, 1.12);
      // The stroke and stone are aimed at the same moving patch; only the broken ice is free to drift.
      fx.ribbon({
        name: 'streaks', at, dur: flight, width: u => 0.76 * r * Math.sin(Math.PI * u),
        path: (s, u) => [x - dx * (1 - s * u), y + dy * (1 - s * u)],
        taper: s => s * s, color: ['accent', 'core'], glow: 0.25,
      });
      fx.shape(icePellet, {
        name: 'hail', at, dur: flight + 0.085, color: 'accent', color2: 'secondary', color3: 'core',
        pos: u => {
          const left = Math.max(0, 1 - u * (flight + 0.085) / flight);
          return [x - dx * left, y + dy * left];
        },
        size: keys([0, 0], [0.15, r * 1.18], [0.72, r], [0.87, 0.78 * r], [1, 0]),
        rot: u => 2 * u, glow: 0.04,
      });
      fx.sprites({
        name: 'chips', at: hit.at, sprite: 'shard', from: { shape: 'point', at: [x, y] },
        count: chips * fx.intensity, life: [0.17, 0.34], speed: [1.65, 4.3], gravity: 9, drag: 3.6,
        dir: 1.56, spread: 5.8, size: [r * 0.3, r * 0.54], sizeOver: u => 1 - u * u,
        aspect: [1.1, 1.85], color: ['core', 'accent', 'primary'], glow: 0.22,
      });
      fx.sound('hit', { at: hit.at, volume: 0.33, pitch: fx.rand.range(1.2, 1.55) });
    }
    fx.feel({ at: c.at, shake: 0.055 });
  },
});
