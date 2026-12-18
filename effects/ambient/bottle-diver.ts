import { defineEffect, TAU } from '../../core/index.ts';
import { exhale, flaskShell, flaskWater, helmetDiver } from '../../shapes/bottle-diver.ts';

export default defineEffect({
  id: 'ambient.bottle-diver',
  title: 'Diver pausing in a glass bottle',
  category: 'ambient',
  use: 'Place at the centre of a curiosity shelf to show a tiny diver sinking, hovering for a breath and swimming back up.',
  find: {
    en: ['diver pausing in glass bottle', 'Cartesian diver', 'bottled deep sea diver', 'tiny scuba diver hovering underwater', 'diving toy in a flask'],
    zh: ['玻璃瓶中悬停的潜水员', '浮沉子', '瓶中潜水小人', '水下吐泡泡'],
  },
  events: ['ambient.dust'],
  timing: 'loop', duration: 4, release: 0.58,
  extent: 2.6, extentMax: 3.4,
  kind: 'figure', objects: ['bottle', 'diver'],
  params: {
    radius: { default: 2.6, min: 1.9, max: 3.4, about: 'Half height of the entire bottled scene in units.' },
    girth: { default: 0.57, min: 0.51, max: 0.72, about: 'Width of the glass body relative to its height.' },
    suit: { default: 0.48, min: 0.35, max: 0.52, about: 'Size of the helmeted swimmer relative to the flask.' },
    depth: { default: 0.28, min: 0.14, max: 0.36, about: 'Distance the diver sinks before stopping, in bottle radii.' },
    pause: { default: 0.36, min: 0.18, max: 0.56, about: 'Fraction of each cycle spent holding still at depth.' },
    count: { default: 5, min: 3, max: 8, about: 'Number of air beads along the breath trail.' },
    swell: { default: 0.024, min: 0.006, max: 0.056, about: 'Height of the waves across the waterline.' },
  },
  variants: {
    lagoon: { about: 'A broad turquoise flask with a copper diver floating near the surface.',
      colors: ['#31dcd7', '#123457', '#ff942e', '#fff8ce'], params: { girth: 0.71, depth: 0.15, pause: 0.51 } },
    midnight: { about: 'A long, slow dive in indigo water with only a few bubbles.',
      colors: ['#638bfb', '#23124f', '#ee99ff', '#c2ffff'], speed: 0.72, params: { depth: 0.36, count: 3, suit: 0.4 } },
    pocket: { about: 'A miniature, briskly bobbing toy in a narrow bottle.',
      scale: 0.69, speed: 1.28, params: { girth: 0.52, pause: 0.19, count: 7, swell: 0.049 } },
  },
  build(fx) {
    const { radius, girth, suit, depth, pause, count, swell } = fx.p as Record<
      'radius' | 'girth' | 'suit' | 'depth' | 'pause' | 'count' | 'swell', number>;
    const phase = fx.rand.range(0, TAU);
    const drift = fx.rand.range(0, TAU);
    const calm = fx.reduced ? 0.22 : 1;
    const travel = (1 - pause) / 2;
    const progress = (u: number) => Math.min(1, Math.min(u, 1 - u) / travel);
    const level = (u: number) => -0.028 - depth * (1 - calm * (0.5 + 0.5 * Math.cos(Math.PI * progress(u))));
    const kick = (u: number) => calm * Math.sin(TAU * 4 * u) * (1 - progress(u));
    const close = { size: (e: number) => Math.pow(Math.max(0, 1 - (e / 0.78) ** 2), 2) };
    const common = { size: radius * Math.sqrt(fx.intensity), dur: fx.duration, close, glow: 0 };
    fx.shape(flaskWater, { ...common, name: 'water', color: 'primary', color2: 'secondary', color3: 'core',
      p: { girth, swell: swell * calm, phase: u => phase + TAU * u } });
    fx.shape(helmetDiver, { ...common, name: 'diver', color: 'secondary', color2: 'accent', color3: 'core',
      p: { depth: level, span: suit, kick, lean: u => calm * 0.15 * Math.sin(TAU * u) * (1 - progress(u)) } });
    const beads = Math.min(8, Math.max(2, Math.round(count * Math.sqrt(fx.intensity))));
    fx.shape(exhale, { ...common, name: 'bubbles', color: 'core', color2: 'primary',
      p: { depth: level, span: suit, phase: u => u * (fx.reduced ? 2 : 7), count: beads, drift } });
    fx.shape(flaskShell, { ...common, name: 'bottle', color: 'primary', color2: 'accent', color3: 'core',
      p: { girth, glint: u => 0.097 * calm * Math.sin(TAU * u + phase) } });
    fx.sound('pop', { at: travel * fx.duration, volume: 0.13 });
  },
});
