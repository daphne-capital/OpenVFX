import { defineEffect } from '../../core/index.ts';
import { drainingGlass } from '../../shapes/draining-glass.ts';

export default defineEffect({
  id: 'water.draining-glass',
  category: 'water', title: 'Bubbles in a draining glass',
  use: 'Centre on a drink or reservoir as it empties, with bubbles climbing against the falling waterline.',
  find: {
    en: ['rising bubbles draining down glass', 'fizzy drink draining', 'falling water level', 'emptying tumbler', 'liquid running down glass'],
    zh: ['玻璃杯水位下降', '气泡上升', '汽水排空', '水珠沿杯壁滑落'],
  },
  events: ['water.splash'], elemental: true, kind: 'bubbles', objects: ['glass'],
  timing: 'once', duration: 3.2, extent: 2.1, extentMax: 2.6,
  params: {
    size: { default: 2.1, min: 1.45, max: 2.6, about: 'Half size of the glass and its contents.' },
    breadth: { default: 0.56, min: 0.41, max: 0.74, about: 'Half width of the mouth relative to the glass height.' },
    fill: { default: 0.91, min: 0.54, max: 0.96, about: 'Fraction of the glass full before the drain opens.' },
    drainTime: { default: 0.74, min: 0.5, max: 0.8, about: 'Share of the play spent draining the liquid.' },
    ripple: { default: 0.032, min: 0.008, max: 0.064, about: 'Height of the wave on the sinking surface.' },
    columns: { default: 4, min: 3, max: 7, about: 'Number of rising trails of air.' },
    radius: { default: 0.08, min: 0.038, max: 0.098, about: 'Radius of the largest bubbles in the drink.' },
    rise: { default: 2.6, min: 1.2, max: 4.3, about: 'Distance the bubbles climb during the play in glass radii.' },
    runoff: { default: 0.22, min: 0.1, max: 0.42, about: 'Length of the trails left by sliding beads.' },
    roundness: { default: 0, min: 0, max: 1, about: 'Curvature of the wet surface, from straight walls to a spherical film.' },
  },
  variants: {
    rainbowFilm: {
      about: 'Bands of rainbow colour slide down the curved skin of a single soap bubble.',
      colors: ['#28edeb', '#944aff', '#ff537e', '#ffe78a'],
      params: { roundness: 1, ripple: 0.06, drainTime: 0.8, runoff: 0.32 },
      parts: { glass: { off: true }, bubbles: { off: true } },
    },
    sparklingCider: {
      about: 'A broad glass of golden cider empties amid a rush of fine fizz.',
      colors: ['#ffa637', '#ad3725', '#ffe369', '#fff9cf'],
      params: { breadth: 0.72, columns: 7, radius: 0.045, drainTime: 0.55, rise: 4.2 },
    },
    tonic: {
      about: 'Large slow bubbles climb through a narrow glass of emerald tonic.',
      colors: ['#3eeabb', '#13587c', '#baff64', '#e9fff8'],
      params: { breadth: 0.43, columns: 3, radius: 0.095, rise: 1.45, fill: 0.74, runoff: 0.4 },
    },
  },
  build(fx) {
    const { size, breadth, fill, drainTime, ripple, columns, radius, rise, runoff, roundness } = fx.p as Record<
      'size' | 'breadth' | 'fill' | 'drainTime' | 'ripple' | 'columns' | 'radius' | 'rise' | 'runoff' | 'roundness', number>;
    const calm = fx.reduced;
    const seed = fx.rand.next();
    const scale = size * Math.sqrt(fx.intensity);
    const frame = (u: number) => {
      const t = Math.max(0, Math.min(1, u / 0.09, (0.985 - u) / 0.15));
      return scale * t * t * (3 - 2 * t);
    };
    const drain = (u: number) => {
      const t = Math.max(0, Math.min(1, (u - 0.075) / drainTime));
      return t * (1 + (1 - t) * (t - 0.5));
    };
    // All layers share the wet boundary, so the last bubbles break exactly at the moving surface.
    const p = {
      breadth, seed, roundness, runoff, radius, columns: Math.round(columns),
      level: (u: number) => fill * (1 - drain(u)),
      ripple: ripple * (calm ? 0.16 : 1),
      time: (u: number) => u * (calm ? 0.24 : 1),
      rise: rise * (calm ? 0.24 : 1),
    };
    const base = { size: frame, dur: fx.duration };
    fx.shape(drainingGlass, { ...base, name: 'liquid', color: 'primary', color2: 'secondary', color3: 'accent', p: { ...p, pass: 0 } });
    fx.shape(drainingGlass, { ...base, name: 'bubbles', color: 'accent', color2: 'secondary', color3: 'core', p: { ...p, pass: 1 } });
    fx.shape(drainingGlass, { ...base, name: 'film', color: 'accent', color2: 'primary', color3: 'core', p: { ...p, pass: 2 } });
    fx.shape(drainingGlass, { ...base, name: 'glass', color: 'primary', color2: 'secondary', color3: 'core', p: { ...p, pass: 3 } });
    fx.sound('splash', { at: 0.24, volume: 0.23, pitch: 1.28 });
    fx.sound('pop', { at: fx.duration * (0.075 + drainTime * 0.68), volume: 0.18, pitch: 1.55 });
  },
});
