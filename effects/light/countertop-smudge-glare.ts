import { defineEffect, keys } from '../../core/index.ts';
import { counterGlare } from '../../shapes/countertop-smudge-glare.ts';

export default defineEffect({
  id: 'light.countertop-smudge-glare',
  title: 'Countertop smudge glare',
  category: 'light',
  use: 'Lay across a polished counter to reveal greasy wipe marks as a fluorescent reflection slides over it.',
  find: {
    en: ['fluorescent glare catching countertop smudges', 'greasy wipe marks', 'reflected strip light', 'streaky kitchen worktop', 'oily cloth swirls'],
    zh: ['荧光灯照出台面油渍', '台面反光', '抹布擦痕', '条形灯倒影', '油污光晕'],
  },
  events: ['ambient.dust'],
  timing: 'loop', duration: 4, release: 0.5,
  extent: 2.5, extentMax: 3.4,
  kind: 'reflect', objects: [],
  params: {
    span: { default: 2.3, min: 1.5, max: 3, about: 'Half-span of the area catching the light.' },
    tilt: { default: 0.19, min: -0.34, max: 0.44, about: 'Angle of the reflected tubes in radians.' },
    breadth: { default: 0.061, min: 0.035, max: 0.1, about: 'Thickness of the reflected strip.' },
    travel: { default: 0.21, min: 0.05, max: 0.32, about: 'Excursion of the reflection across the smudges.' },
    spread: { default: 0.27, min: 0.16, max: 0.38, about: 'How far the glare scatters beyond the tubes.' },
    tracks: { default: 7, min: 3, max: 11, about: 'Number of fine parallel ridges in each wipe.' },
    grease: { default: 0.95, min: 0.55, max: 1.5, about: 'Strength of the residue left by the cloth.' },
    bend: { default: 0.78, min: 0.43, max: 1.3, about: 'Radius of the curved wiping strokes.' },
  },
  variants: {
    deliCase: { about: 'A long blue-white strip moves slowly over faint polishing lines.', colors: ['#94e4fa', '#4773a3', '#e2ffff'], speed: 0.7, params: { span: 2.9, tilt: -0.11, grease: 0.58, breadth: 0.04 } },
    greasyGrill: { about: 'A broad amber reflection catches heavy arcs of cooking oil.', colors: ['#ffb657', '#ac553d', '#ffedab'], params: { tracks: 4, bend: 0.52, grease: 1.45, spread: 0.36, breadth: 0.09 } },
    sideLight: { about: 'A short oblique reflection rakes quickly over close cloth tracks.', speed: 1.35, params: { tilt: 0.43, span: 1.7, travel: 0.3, tracks: 10, bend: 1.22 } },
  },
  build(fx) {
    const { span, tilt, breadth, travel, spread, tracks, grease, bend } = fx.p as Record<
      'span' | 'tilt' | 'breadth' | 'travel' | 'spread' | 'tracks' | 'grease' | 'bend', number>;
    const size = span * Math.sqrt(fx.intensity);
    const seed = fx.rand.next();
    const offset = (u: number) => travel * (fx.reduced ? 0.12 : 1) * Math.sin(2 * Math.PI * u);
    const surface = {
      size: [size, 0.74 * size] as const, space: 'ground' as const, rot: tilt,
      close: { size: keys([0, 1], [0.33, 0.76], [0.78, 0]) },
    };
    const p = { seed, offset, breadth, spread, tracks, grease, bend };
    fx.shape(counterGlare, { ...surface, name: 'haze', color: 'primary', color2: 'secondary', glow: 0.32, p: { ...p, layer: 0 } });
    fx.shape(counterGlare, { ...surface, name: 'strip', color: 'core', color2: 'primary', glow: 0.25, p: { ...p, layer: 1 } });
    fx.shape(counterGlare, { ...surface, name: 'smudges', color: 'primary', color2: 'core', color3: 'secondary', glow: 0, p: { ...p, layer: 2 } });
    fx.sound('shield', { pitch: 0.63, volume: 0.05 });
  },
});
