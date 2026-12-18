import { defineEffect, ease, keys } from '../../core/index.ts';
import { brightCutMetal } from '../../shapes/bright-cut-metal.ts';

export default defineEffect({
  id: 'light.bright-cut-metal',
  title: 'Bright-cut metal facets',
  category: 'light',
  use: 'Centre on a freshly engraved item to catch the light in its V cuts, hiding the plate if the item already has a metal face.',
  find: {
    en: ['bright facets carved into metal', 'bright cut engraving', 'polished metal bevels', 'chisel cut star', 'faceted steel glint'],
    zh: ['金属雕刻亮面', '金属切面反光', '錾刻星纹', '抛光刻痕', '钢板雕花高光'],
  },
  events: ['item.drop'],
  timing: 'once',
  duration: 1.1,
  extent: 2.2,
  extentMax: 3,
  kind: 'sweep',
  objects: ['plate'],
  params: {
    radius: { default: 2.1, min: 1.35, max: 2.9, about: 'Half-size of the engraved surface in units.' },
    points: { default: 8, min: 4, max: 12, about: 'Number of chisel cuts radiating from the centre.' },
    waist: { default: 0.34, min: 0.22, max: 0.49, about: 'Distance to the notches between points as a fraction of the radius.' },
    turn: { default: 0, min: -0.44, max: 0.44, about: 'Rotation of the engraved pattern in radians.' },
    band: { default: 0.21, min: 0.11, max: 0.36, about: 'Width of the reflection as a fraction of the radius.' },
    flare: { default: 0.18, min: 0.09, max: 0.3, about: 'Length of a glint on a polished tip in plate radii.' },
    crossing: { default: 0.47, min: 0.36, max: 0.58, about: 'Fraction of the play when the reflection crosses the centre.' },
  },
  variants: {
    silverCompass: {
      about: 'Four long needle cuts shine in cool silver for a compass or wayfinder.',
      colors: ['#99cfe1', '#354860', '#e0f4ff', '#ffffff'], params: { points: 4, waist: 0.23, flare: 0.26 },
    },
    sunCoin: {
      about: 'A fast glimmer across a small gold coin with a dense sunburst engraving.',
      colors: ['#f8b74d', '#88451f', '#ffeb91', '#fffbea'], params: { points: 12, waist: 0.44, radius: 1.55, band: 0.3 }, speed: 1.3,
    },
    blackenedSteel: {
      about: 'A narrow reflection traces six deep cuts in dark blued steel.',
      colors: ['#6281aa', '#20263f', '#9cd9ef', '#f1ffff'], params: { points: 6, turn: 0.26, band: 0.13, crossing: 0.56 }, speed: 0.8,
    },
  },
  build(fx) {
    const { radius, points, waist, turn, band, flare, crossing } = fx.p as Record<
      'radius' | 'points' | 'waist' | 'turn' | 'band' | 'flare' | 'crossing', number>;
    const scale = radius * Math.sqrt(fx.intensity);
    const open = keys([0, 0], [0.08, 0.86], [0.16, 1], [0.72, 1], [0.83, 0.64], [0.95, 0]);
    const size = (u: number) => scale * open(u);
    const travel = keys([0.1, -1.12], [crossing, 0], [0.8, 1.1]);
    const sweep = (u: number) => travel(u) * (fx.reduced ? 0.18 : 1);
    const reveal = (u: number) => 0.76 * ease.outCubic(Math.max(0, Math.min(1, (u - 0.04) / 0.29)));
    const surface = { points: Math.round(points), waist, turn: turn + fx.rand.range(-0.06, 0.06),
      sweep, reveal, band, grain: fx.rand.range(1, 6), flare: flare * (fx.reduced ? 0.5 : 1) };
    fx.shape(brightCutMetal, {
      name: 'plate', size, dur: fx.duration, glow: 0, color: 'secondary', color2: 'primary', color3: 'accent',
      p: { ...surface, pass: 0 },
    });
    fx.shape(brightCutMetal, {
      name: 'facets', size, dur: fx.duration, glow: 0, color: 'primary', color2: 'secondary', color3: 'accent',
      p: { ...surface, pass: 1 },
    });
    fx.shape(brightCutMetal, {
      name: 'glints', size, dur: fx.duration, glow: 0.5, color: 'secondary', color2: 'accent', color3: 'core',
      p: { ...surface, pass: 2 },
    });
    fx.sound('sparkle', { at: fx.duration * crossing, volume: 0.35 });
  },
});
