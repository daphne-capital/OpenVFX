import { defineEffect, keys } from '../../core/index.ts';
import { billow } from '../../shapes/matter.ts';
import { smokeArrow } from '../../shapes/smoke-arrow.ts';

const duration = 2.4;

export default defineEffect({
  id: 'light.smoke-arrow',
  title: 'Projected arrow through thick smoke',
  category: 'light',
  use: 'Place at a smoky junction and aim along the escape route to project a luminous direction sign into the haze.',
  find: {
    en: ['projected arrow through thick smoke', 'holographic arrow in fog', 'exit direction in smoke', 'wayfinding light beam', 'evacuation arrow projection'],
    zh: ['浓烟中的投影箭头', '烟雾中的方向指示', '雾中全息箭头', '逃生路线光标', '疏散指示箭头'],
  },
  events: ['spawn'],
  timing: 'once', duration, extent: 3.15, extentMax: 3.8,
  kind: 'glow', objects: [], elemental: true,
  params: {
    length: { default: 2.35, min: 1.7, max: 2.85, about: 'Half-size of the arrow stencil in the smoke.' },
    shaft: { default: 0.125, min: 0.08, max: 0.19, about: 'Thickness of the broken stem and its two bars.' },
    wing: { default: 0.47, min: 0.33, max: 0.61, about: 'Flare of the triangular arrowhead.' },
    bank: { default: 3.05, min: 2.45, max: 3.7, about: 'Reach of the smoke bank around the sign.' },
    spread: { default: 1.15, min: 0.54, max: 1.7, about: 'Width of the fan of projected light.' },
    sweep: { default: 0.29, min: 0.16, max: 0.48, about: 'Fraction of the cue spent scanning the arrow into view.' },
    dust: { default: 21, min: 6, max: 44, about: 'Number of floating grains lit by the beam.' },
  },
  variants: {
    exit: {
      about: 'A broad green exit sign cuts through a deep bank of cold smoke.',
      colors: ['#2ef992', '#12374c', '#18a598', '#ddffed'], params: { bank: 3.65, shaft: 0.18, wing: 0.55, sweep: 0.19 },
    },
    caution: {
      about: 'A quick amber warning projects a long arrow through drifting ash.',
      colors: ['#ffba32', '#552238', '#ff5a18', '#fff7c3'], speed: 1.35, params: { length: 2.8, wing: 0.38, dust: 42 },
    },
    nightGuide: {
      about: 'A small violet route marker develops slowly in a narrow shaft of light.',
      colors: ['#ae8dff', '#312455', '#399dc9', '#e8e0ff'], speed: 0.78, params: { length: 1.82, spread: 0.6, sweep: 0.43, dust: 8 },
    },
  },
  build(fx) {
    const { length, shaft, wing, bank, spread, sweep, dust } = fx.p as Record<
      'length' | 'shaft' | 'wing' | 'bank' | 'spread' | 'sweep' | 'dust', number>;
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const cloud = keys([0, 0], [0.09, 0.86], [0.28, 1], [0.74, 1], [0.9, 0.66], [0.98, 0]);
    const beam = keys([0, 0], [0.07, 0], [0.2, 1], [0.69, 1], [0.85, 0]);
    const sign = keys([0, 0], [0.08, 0.86], [0.25, 1], [0.73, 1], [0.84, 0.87], [0.91, 0]);
    const size = (u: number) => k * bank * cloud(u);
    fx.shape(billow, {
      name: 'smoke', dur: duration, size: [size, u => size(u) * 0.77],
      color: 'secondary', color2: fx.recoloured('smoke') ? 'accent' : 'dark', color3: 'primary', glow: 0,
      p: { age: u => 0.18 + 0.58 * u, light: u => 0.12 + 0.73 * beam(u) },
    });
    // The rays have a common origin below the stencil and fan out toward its far edge.
    for (const side of [-1, 0, 1]) {
      fx.ribbon({
        name: 'rays', dur: duration * 0.85,
        path: s => [k * (-1.78 + (1.87 + side * spread * 0.79) * s), k * (-2.47 + s * 2.64)],
        width: u => k * beam(0.85 * u) * spread * (side === 0 ? 1.08 : 0.34),
        taper: s => (0.068 + s) * Math.min(1, (1 - s) * 5),
        color: ['core', 'primary', 'accent'], alpha: flat ? 0.91 : 0.61, glow: 0.64,
      });
    }
    fx.shape(smokeArrow, {
      name: 'arrow', dur: duration, size: u => length * k * sign(u),
      color: 'primary', color2: 'core', color3: 'accent', glow: flat ? 0 : 0.46,
      p: { shaft, wing, roll: u => 2.4 * u,
        scan: keys([0, -1], [0.07, -1], [0.07 + sweep, 1.03], [0.7, 1.03], [0.9, -1]) },
    });
    for (const side of [-1, 1]) {
      fx.shape(billow, {
        name: 'wisps', dur: duration, size: [u => 0.55 * size(u), u => 0.33 * size(u)],
        pos: u => [side * k * bank * (0.28 + 0.12 * u), side * k * cloud(u) * (0.56 + 0.5 * length * wing * beam(u))],
        color: 'secondary', color2: fx.recoloured('wisps') ? 'primary' : 'dark', color3: 'accent', glow: 0, alpha: flat ? 1 : 0.81,
        p: { age: u => 0.22 + 0.65 * u, light: u => 1.2 * beam(u) },
      });
    }
    fx.sprites({
      name: 'dust', sprite: 'mote', at: 0.22, emit: 1.06, count: dust * fx.intensity,
      from: { shape: 'disc', r: 1.3 * k }, speed: [0.08, 0.43], gravity: -0.54, drag: 0.8,
      life: [0.52, 0.93], size: [0.025, 0.062], sizeOver: keys([0, 0], [0.26, 1], [0.66, 0.81], [1, 0]),
      color: ['accent', 'core', 'primary'], glow: 0.72,
    });
    fx.sound('whoosh', { at: 0.16, pitch: 1.3, volume: 0.4 });
  },
});
