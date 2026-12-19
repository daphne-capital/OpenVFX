import { defineEffect } from '../../core/index.ts';
import { flaskFoam, flaskGlass, flaskPool, flaskThread } from '../../shapes/flask-fill.ts';

function smooth(t: number) {
  const v = Math.max(0, Math.min(1, t));
  return v * v * (3 - 2 * v);
}

export default defineEffect({
  id: 'liquid.flask-fill',
  title: 'Bright liquid thread into flask',
  category: 'liquid',
  kind: 'liquid',
  objects: ['glass'],
  use: 'Centre on a brewing slot as a fine stream pours through a narrow glass neck and fills the round flask.',
  find: {
    en: ['bright liquid thread into flask', 'pour glowing potion into bottle', 'alchemy flask filling', 'thin stream of luminous elixir', 'refill glass vial'],
    zh: ['发光液流注入烧瓶', '细流灌入瓶口', '药水装瓶', '炼金药剂', '玻璃瓶液面上升'],
  },
  events: ['water.splash'],
  elemental: true,
  timing: 'once',
  duration: 2.4,
  extent: 2.1,
  extentMax: 2.1,
  params: {
    breadth: { default: 1, min: 0.72, max: 1.31, about: 'Width of the round belly relative to its height.' },
    neck: { default: 0.146, min: 0.115, max: 0.212, about: 'Half-width of the flask mouth in flask radii.' },
    bend: { default: 0.37, min: 0.06, max: 0.64, about: 'Sideways reach of the pour before it enters the neck.' },
    thickness: { default: 0.034, min: 0.022, max: 0.055, about: 'Radius of the luminous thread relative to the vessel height.' },
    fill: { default: 0.77, min: 0.38, max: 0.91, about: 'Fraction of the bulb height reached by the finished pour.' },
    pour: { default: 1.19, min: 0.76, max: 1.38, about: 'Seconds of flowing liquid after the first drop lands.' },
    bubbles: { default: 6, min: 2, max: 8, about: 'Number of air pockets circulating under the surface.' },
    ripple: { default: 0.028, min: 0.008, max: 0.053, about: 'Height of waves where the thread meets the pool.' },
  },
  variants: {
    tincture: { about: 'A measured trickle leaves a small dose in a slim violet vial.',
      colors: ['#c387ff', '#6130ad', '#ffbbdb'], params: { breadth: 0.74, bend: 0.12, thickness: 0.023, fill: 0.42, bubbles: 2 } },
    quickBrew: { about: 'A heavy green stream quickly fills a wide, fizzing flask.',
      colors: ['#8beb4d', '#067367', '#fff99c'], params: { breadth: 1.26, neck: 0.2, thickness: 0.052, pour: 0.8, fill: 0.9, bubbles: 8, ripple: 0.049 } },
    honey: { about: 'A slow amber ribbon bends in from the side and settles without foam.',
      colors: ['#ffb12e', '#ae5016', '#fff3a6'], params: { bend: 0.61, pour: 1.37, ripple: 0.009, thickness: 0.044 }, parts: { bubbles: { off: true } } },
  },
  build(fx) {
    const { breadth, neck, bend, thickness, fill, pour, bubbles, ripple } = fx.p as Record<
      'breadth' | 'neck' | 'bend' | 'thickness' | 'fill' | 'pour' | 'bubbles' | 'ripple', number>;
    const calm = fx.reduced;
    const phase = fx.rand.angle();
    const reach = bend * fx.rand.range(0.91, 1.05);
    const radius = 2 * Math.sqrt(fx.intensity);
    const size = (t: number) => radius * (0.26 + 0.74 * smooth(t / 0.22)) * (1 - smooth((t - 1.99) / 0.35));
    const start = 0.18;
    const land = 0.49;
    const end = land + pour;
    const level = (t: number) => {
      const progress = Math.max(0, Math.min(1, (t - land) / pour));
      return -0.845 + fill * (0.6 * progress + 0.4 * smooth(progress));
    };
    const wet = fx.duration - land;
    const wetTime = (u: number) => land + wet * u;
    const vessel = { breadth, neck };
    fx.shape(flaskPool, {
      name: 'liquid', at: land, dur: wet, size: u => size(wetTime(u)),
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.15,
      p: { ...vessel, level: u => level(wetTime(u)), phase: u => phase + u * (calm ? 3 : 32),
        wave: u => ripple * (calm ? 0.18 : 1) * (1 - smooth((wetTime(u) - end + 0.07) / 0.34)) },
    });
    fx.shape(flaskFoam, {
      name: 'bubbles', at: land, dur: wet, size: u => size(wetTime(u)), color: 'accent', color2: 'core', glow: 0.28,
      p: { ...vessel, level: u => level(wetTime(u)), phase: u => phase + u * (calm ? 0.23 : 1.73),
        count: Math.max(1, Math.min(8, Math.round(bubbles * fx.intensity * (calm ? 0.5 : 1)))) },
    });
    const source = 0.85;
    const stream = end - start;
    const time = (u: number) => start + stream * u;
    fx.shape(flaskThread, {
      name: 'thread', at: start, dur: stream, size: u => size(time(u)),
      color: 'primary', color2: 'secondary', color3: 'core', glow: 0.64,
      p: { bend: reach, motion: calm ? 0.1 : 1, phase: u => phase + time(u) * (calm ? 3 : 29),
        thickness: u => thickness * (1 - smooth((time(u) - end + 0.1) / 0.1)),
        head: u => source + (level(time(u)) - source) * smooth((time(u) - start) / (land - start)),
        tail: u => source + (level(time(u)) - source) * smooth((time(u) - end + 0.24) / 0.24) },
    });
    fx.shape(flaskGlass, {
      name: 'glass', dur: fx.duration, size: u => size(fx.duration * u),
      color: 'accent', color2: 'secondary', color3: 'core', glow: 0.09,
      p: { ...vessel, gleam: u => calm ? 0.33 : -1.1 + 1.69 * smooth((fx.duration * u - end + 0.21) / 0.5) },
    });
    fx.sound('pop', { at: land, volume: 0.24, pitch: 1.27 });
    fx.sound('pop', { at: end, volume: 0.32, pitch: 1.64 });
  },
});
