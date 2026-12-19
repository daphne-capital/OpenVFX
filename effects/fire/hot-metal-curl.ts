import { clamp01, defineEffect, keys } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';

export default defineEffect({
  id: 'fire.hot-metal-curl',
  title: 'Glowing hot metal curl',
  category: 'fire',
  use: 'Place at the cutting edge of a lathe or chisel as a glowing strip of metal peels away and coils up.',
  find: {
    en: ['glowing hot metal curl', 'red hot metal shaving', 'incandescent swarf', 'lathe chip', 'curling strip of molten steel', 'machining sparks'],
    zh: ['炽热金属卷屑', '发光的金属卷', '烧红的铁屑', '车削卷屑', '金属切削火花'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 1.35,
  extent: 1.36,
  extentMax: 1.96,
  center: [0.42, 0.84],
  kind: 'peel',
  objects: [],
  elemental: true,
  params: {
    radius: { default: 1, min: 0.72, max: 1.25, about: 'Outside bend radius of the shaving in units.' },
    turns: { default: 1.52, min: 1.05, max: 1.85, about: 'Number of winds before the tip breaks free.' },
    width: { default: 0.35, min: 0.2, max: 0.42, about: 'Width of the broad face of the strip in units.' },
    tilt: { default: 0.84, min: 0.65, max: 1.08, about: 'Height of each turn relative to its span.' },
    feed: { default: 0.51, min: 0.32, max: 0.78, about: 'Seconds to roll the strip into a spiral.' },
    sparks: { default: 10, min: 3, max: 21, about: 'Number of hot flecks knocked from the cutting edge.' },
  },
  variants: {
    forge: {
      about: 'A heavy orange shaving rolls slowly off a forging die with a spray of scale.',
      colors: ['#ff8e27', '#a52316', '#ffd34e', '#fff8cd'],
      params: { width: 0.33, feed: 0.75, turns: 1.15, sparks: 20 },
    },
    wire: {
      about: 'A fine tightly wound wire snaps off a small workpiece.',
      scale: 0.78, speed: 1.28, params: { width: 0.2, turns: 1.85, tilt: 1, sparks: 4 },
    },
    titanium: {
      about: 'A low blue-white curl for a fast pass through hard alloy.',
      colors: ['#63ccff', '#4042ab', '#b3faff', '#f9fbff'],
      params: { radius: 1.21, tilt: 0.65, feed: 0.34, turns: 1.32 },
    },
    waxShaving: {
      about: 'A soft shaving of candle wax peels away and rolls into a loose coil.',
      colors: ['#f3e5c9', '#b99975', '#fff1d8', '#fff5dc'], glow: 0,
      params: { radius: 0.92, width: 0.42, turns: 1.51, tilt: 0.82, feed: 0.72 },
      parts: { sparks: { off: true }, glint: { off: true }, hotLip: { off: true } },
    },
  },
  build(fx) {
    const { radius, turns, width, tilt, feed, sparks } = fx.p as Record<'radius' | 'turns' | 'width' | 'tilt' | 'feed' | 'sparks', number>;
    const k = Math.sqrt(fx.intensity);
    const r = radius * k;
    const w = width * k * Math.min(1, radius * tilt * 2.1 / turns);
    const twist = fx.rand.range(-0.08, 0.08);
    const flat = fx.look.solid > 0;
    const hot = fx.look.element || fx.recoloured('face') ? 'primary' : 'gold';
    const sweep = turns * 2 * Math.PI;
    const head = (u: number) => 1 - Math.pow(1 - clamp01(u * fx.duration / feed), 1.55);
    const tail = (u: number) => {
      const t = clamp01((u - 0.56) / 0.41);
      return t * t * (3 - 2 * t);
    };
    const weight = keys([0, 0.48], [0.1, 1], [0.58, 1], [0.83, 0.62], [0.96, 0], [1, 0]);
    // A straight tangent feeds the outer turn. The inner edge catches the light as the coil tightens.
    const strip = (s: number, u: number, bevel: number): Vec2 => {
      const t = Math.max(0, (s - 0.085) / 0.915);
      const angle = sweep * t - Math.PI / 2 + twist * t + 0.16 * t * (1 - head(u));
      const bend = r * (1 - 0.78 * t) + bevel * w * weight(u);
      return [r * 0.55 * Math.min(s / 0.085, 1) + bend * Math.cos(angle), (r + bend * Math.sin(angle)) * tilt];
    };
    const taper = (s: number) => (1 - 0.37 * s) * (0.8 + 0.2 * Math.cos(sweep * s * 2));
    const band = { dur: fx.duration, head, tail, taper, segments: 112 };
    fx.ribbon({ ...band, name: 'scaleEdge', path: (s, u) => strip(s, u, 0),
      width: u => w * weight(u), color: ['secondary', 'accent', 'secondary', 'secondary'], glow: 0.05 });
    fx.ribbon({ ...band, name: 'face', path: (s, u) => strip(s, u, -0.04),
      width: u => w * 0.76 * weight(u), color: [hot, hot, 'accent', hot, hot, 'secondary', hot, hot], glow: 0.12 });
    fx.ribbon({ ...band, name: 'hotLip', path: (s, u) => strip(s, u, -0.2 * taper(s)),
      width: u => w * 0.24 * weight(u), color: ['core', 'primary', 'core', 'accent', 'core'], glow: flat ? 0 : 0.76 });
    fx.ribbon({ name: 'glint', dur: fx.duration, segments: 20,
      path: (s, u) => strip(Math.max(0, head(u) - (1 - s) * 0.115), u, 0.08),
      taper: s => Math.sin(Math.PI * s) * (0.45 + 0.55 * s),
      width: u => w * 0.42 * weight(u) * (1 - clamp01((u * fx.duration - feed * 0.88) / 0.15)),
      color: ['accent', 'core', 'primary'], glow: 0.61 });
    fx.sprites({ name: 'sparks', sprite: 'spark', count: sparks * fx.intensity, emit: feed * 0.84,
      from: { shape: 'point', at: [0, 0] }, dir: 1.97, spread: 2.26, speed: [1.9, 5.1], gravity: 5.4, drag: 3.9,
      life: [0.19, 0.43], size: [0.038, 0.067], aspect: [1.6, 3.2], sizeOver: u => 1 - u * u,
      color: ['core', 'accent', 'primary', 'secondary'], glow: 0.72 });
    fx.sound('hit', { volume: 0.32, pitch: 1.38 });
  },
});
