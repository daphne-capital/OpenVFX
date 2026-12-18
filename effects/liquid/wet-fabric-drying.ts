import { defineEffect } from '../../core/index.ts';
import { wetFabric } from '../../shapes/wet-fabric.ts';

function smooth(a: number, b: number, t: number) {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

export default defineEffect({
  id: 'liquid.wet-fabric-drying',
  title: 'Wet fabric darkening then drying',
  category: 'liquid',
  use: 'Centre on cloth hit by water to show a dark patch wicking through the weave and drying from its edges.',
  find: {
    en: ['wet fabric darkening then drying', 'water soaking into cloth', 'damp textile drying out', 'splash on a towel', 'wet patch evaporating'],
    zh: ['布料沾水变深再晾干', '水渍扩散', '湿布变干', '毛巾吸水'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 3,
  extent: 1.65,
  extentMax: 2.15,
  kind: 'creep',
  objects: ['cloth'],
  params: {
    size: { default: 1.55, min: 1, max: 2.1, about: 'Half-width of the woven swatch and its wet area in units.' },
    radius: { default: 0.59, min: 0.35, max: 0.76, about: 'How far water spreads across the swatch.' },
    soak: { default: 0.34, min: 0.23, max: 0.5, about: 'Fraction of the play when water reaches its widest point.' },
    depth: { default: 0.61, min: 0.32, max: 0.82, about: 'How much darker soaked thread becomes.' },
    threads: { default: 17, min: 8, max: 24, about: 'Twill repeats per half-width of the cloth.' },
    folds: { default: 3, min: 1.5, max: 5, about: 'Number of soft flutes running down the cloth.' },
    beads: { default: 6, min: 2, max: 8, about: 'Number of glistening beads left on top of the fibres.' },
    print: { default: 0, min: 0, max: 1.4, about: 'Width of the water-reactive rune print; 0 for none.' },
  },
  variants: {
    wetRunes: {
      about: 'The wet runes turn from reflective gold to dark dye as the fabric dries.',
      colors: ['#c88a56', '#492942', '#f8db98', '#fffada'], params: { print: 1.12, folds: 1.75, depth: 0.39, beads: 3, soak: 0.24 },
    },
    denim: {
      about: 'A broad slow stain spreads over finely woven blue denim.',
      colors: ['#709cca', '#253e79', '#adc9e2'], params: { radius: 0.74, folds: 2.2, threads: 23, depth: 0.72, beads: 8 }, speed: 0.77,
    },
    drizzle: {
      about: 'A small shower spots a tightly folded coral scarf and quickly dries away.',
      colors: ['#ed836c', '#963356', '#ffbe8f'], params: { radius: 0.37, folds: 4.5, soak: 0.26, beads: 3, size: 1.22 }, speed: 1.45,
    },
  },
  build(fx) {
    const p = fx.p;
    const size = (u: number) => p.size * Math.sqrt(fx.intensity) * smooth(0, 0.09, u) * (1 - smooth(0.84, 0.99, u));
    const dry = (u: number) => smooth(p.soak + 0.045, 0.82, u);
    const spread = (u: number) => p.radius * smooth(0.085, p.soak, u) * (1 - dry(u));
    const common = {
      spread, dry, threads: p.threads, folds: p.folds, depth: p.depth,
      beads: Math.round(p.beads), print: p.print,
    };
    fx.shape(wetFabric, {
      name: 'cloth', size, dur: 3, glow: 0, color: 'primary', color2: 'secondary', color3: 'accent', p: { ...common, pass: 0 },
    });
    fx.shape(wetFabric, {
      name: 'damp', size, dur: 3, glow: 0, color: 'primary', color2: 'secondary', color3: 'accent', p: { ...common, pass: 1 },
    });
    if (p.print > 0) fx.shape(wetFabric, {
      name: 'runes', size, dur: 3, glow: 0, color: 'accent', color2: 'secondary', color3: 'core', p: { ...common, pass: 3 },
    });
    fx.shape(wetFabric, {
      name: 'beads', size, dur: 3, glow: 0, color: 'primary', color2: 'secondary', color3: 'core', p: { ...common, pass: 2 },
    });
    fx.sound('splash' as Parameters<typeof fx.sound>[0], { at: 0.26 });
  },
});
