import { defineEffect, keys } from '../../core/index.ts';
import { copperSpire } from '../../shapes/copper-spire.ts';

export default defineEffect({
  id: 'light.copper-spire',
  title: 'First light on a copper spire',
  category: 'light',
  use: 'Place at the centre of a steeple as the rising sun clears its tip and sweeps the shadow down the copper roof.',
  find: {
    en: ['copper spire clearing morning shadow', 'sunrise on a steeple', 'first light on a copper roof', 'dawn glint on a tower'],
    zh: ['晨光照亮铜尖塔', '尖塔阴影退去', '日出照亮塔顶', '铜屋顶反光'],
  },
  events: ['level.start'],
  timing: 'once', duration: 3.2, extent: 2.6, extentMax: 3.1,
  kind: 'sweep', objects: ['steeple'], elemental: true,
  params: {
    height: { default: 2.5, min: 1.85, max: 3, about: 'Half height of the scene in world units.' },
    span: { default: 0.51, min: 0.34, max: 0.69, about: 'Reach of the flared copper eaves relative to height.' },
    radius: { default: 0.36, min: 0.23, max: 0.47, about: 'Radius of the rising disc relative to height.' },
    courses: { default: 7, min: 3, max: 12, about: 'Number of overlapping courses of copper panels.' },
    slant: { default: 0.44, min: 0.12, max: 0.78, about: 'Slope of the shadow across the roof.' },
    sweep: { default: 0.62, min: 0.4, max: 0.73, about: 'Fraction of the play taken by sunrise.' },
    gleam: { default: 0.095, min: 0.045, max: 0.18, about: 'Breadth of the reflection at the edge of the shadow.' },
  },
  variants: {
    burnished: { about: 'Polished red copper catches a broad stripe of gold at sunrise.', colors: ['#df7437', '#6e2f2c', '#ffbd59', '#fff0b9'], params: { gleam: 0.17, span: 0.65, courses: 5 } },
    verdigris: { about: 'A narrow weathered tower emerges slowly into cool sea light.', colors: ['#51c8a9', '#19505d', '#faa952', '#fff2b4'], params: { span: 0.35, sweep: 0.72, courses: 11 }, speed: 0.8 },
    highSummer: { about: 'A large low sun sends a steep quick reflection over the eaves.', params: { radius: 0.47, slant: 0.76, sweep: 0.41 }, speed: 1.28 },
  },
  build(fx) {
    const { height, span, radius, courses, slant, sweep, gleam } = fx.p as Record<
      'height' | 'span' | 'radius' | 'courses' | 'slant' | 'sweep' | 'gleam', number>;
    const phase = fx.rand.next();
    const size = keys([0, 0], [0.1, height], [0.82, height], [0.98, 0]);
    const day = keys([0, 0], [0.1, 0], [0.1 + sweep, 1], [1, 1]);
    const p = { span, radius, courses, slant, day, phase, shine: gleam };
    fx.shape(copperSpire, { name: 'sun', size, color: 'accent', color2: 'gold', glow: 0, p: { ...p, layer: 0 } });
    fx.shape(copperSpire, { name: 'steeple', size, glow: 0, color: 'secondary', color2: 'primary', p: { ...p, layer: 1 } });
    fx.shape(copperSpire, { name: 'reflection', size, glow: 0, color: 'gold', color2: 'secondary', color3: 'core', p: { ...p, layer: 2 } });
    const peak = 0.1 + sweep * 0.09;
    fx.shape(copperSpire, { name: 'glint', size, color: 'core', color2: 'primary', glow: 0.8,
      p: { ...p, layer: 3, shine: keys([0, 0.01], [0.1, 0.01], [peak, 1], [peak + 0.17, 0.01]) } });
    fx.sound('sweep', { at: 0.32, pitch: 0.68, volume: 0.18 });
  },
});
