import { defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { iceHeave, iceHeaveGlint } from '../../shapes/ice-heave.ts';

type Controls = 'radius' | 'height' | 'span' | 'depth' | 'riseTime' | 'facets' | 'shine' | 'count' | 'glint';
const duration = 1.6;
const smooth = (x: number) => ease.smooth(Math.max(0, Math.min(1, x)));

function heave(fx: Fx<Controls>, calm: boolean) {
  const { radius, height, span, depth, riseTime, facets, shine, count, glint } = fx.p;
  const r = radius * Math.sqrt(fx.intensity);
  const seed = fx.rand.range(0, 9);
  const size = (u: number) => r * smooth(u / 0.17) * smooth((0.96 - u) / 0.24);
  const rise = (u: number) => height * (calm ? 0.67 : 1) * smooth((u - 0.09) / riseTime) * smooth((0.83 - u) / 0.33);
  const sweep = (u: number) => calm ? -0.17 : 2.9 * (u - 0.46);
  const field = { rise, span, depth, seed, pitch: facets, sweep, gloss: shine };
  const flat = fx.look.solid > 0;
  const cool = (name: string) => flat && !fx.look.element && !fx.recoloured(name);
  const highlight = (name: string) => cool(name) && fx.look.backdrop === 'light' ? 'light' : 'core';
  fx.shape(iceHeave, {
    name: 'surface', dur: duration, size, glow: 0,
    color: cool('surface') ? 'accent' : 'secondary', color2: cool('surface') ? 'accent' : 'primary', color3: highlight('surface'), p: { ...field, pass: 0 },
  });
  fx.shape(iceHeave, {
    name: 'facets', dur: duration, size, glow: 0,
    color: cool('facets') ? 'accent' : 'primary', color2: 'accent', color3: 'core', p: { ...field, pass: 1 },
  });
  fx.shape(iceHeave, {
    name: 'reflection', dur: duration, size, glow: flat ? 0 : 0.42,
    color: 'accent', color2: highlight('reflection'), p: { ...field, pass: 2 },
  });

  // Sample the same arch as the sheet, so each star sticks to the moving crest.
  const n = Math.ceil(count * Math.min(1, fx.intensity) * (calm ? 0.5 : 1));
  for (let i = 0; i < n; i++) {
    const x = ((i + fx.rand.range(0.21, 0.79)) / n - 0.5) * 1.48;
    const foot = Math.max(0, 1 - x*x / (span*span));
    const offset = fx.rand.range(0.1, 0.88);
    const peak = 0.46 + x * 0.35 + fx.rand.range(-0.055, 0.055);
    const reach = glint * fx.rand.range(0.65, 1.19);
    fx.shape(iceHeaveGlint, {
      name: 'glints', dur: duration, glow: flat ? 0 : 0.7, color: 'core', color2: 'primary',
      size: u => size(u) * reach * (calm ? 0.65 * smooth(u / 0.32) : smooth(1 - Math.abs(u - peak) / 0.155)),
      pos: u => {
        const h = rise(u) * foot*foot;
        const rim = depth * Math.sqrt(1 - x*x);
        const y = -0.34 + (2*offset - 1)*rim + h * (0.12 + 0.88*offset);
        return [0.94*x*size(u), y*size(u)];
      },
    });
  }
  fx.sound('sweep', { at: 0.08, pitch: 0.68, volume: 0.33 });
  fx.sound('sparkle', { at: duration * (0.09 + riseTime), pitch: 1.22, volume: 0.41 });
}

export default defineEffect({
  id: 'ice.surface-bulge',
  title: 'Shimmering ice surface bulge',
  category: 'ice',
  use: 'Place over a frozen surface where pressure from below lifts a gleaming mound and lets it settle.',
  find: {
    en: ['shimmering ice surface bulge', 'frozen ground heave', 'ice sheet swelling', 'bowing frost', 'ice dome shimmer'],
    zh: ['冰面闪光隆起', '冰层鼓包', '冰面变形', '冰晶起伏'],
  },
  events: ['spell.cast'],
  timing: 'once', duration, elemental: true,
  extent: 2.4, extentMax: 3.3,
  kind: 'deform', objects: [],
  params: {
    radius: { default: 2.4, min: 1.4, max: 3.3, about: 'Half-width of the deforming patch in world units.' },
    height: { default: 0.84, min: 0.42, max: 1, about: 'Maximum lift of the crest as a share of the radius.' },
    span: { default: 0.74, min: 0.48, max: 0.96, about: 'Fraction of the sheet that bends upward.' },
    depth: { default: 0.18, min: 0.1, max: 0.26, about: 'Apparent depth of the unbent surface.' },
    riseTime: { default: 0.29, min: 0.16, max: 0.41, about: 'Fraction of the play spent lifting the ice.' },
    facets: { default: 6, min: 3, max: 10, about: 'Number of crystal cuts across each half of the surface.' },
    shine: { default: 0.15, min: 0.07, max: 0.32, about: 'Width of the travelling band of reflected light.' },
    count: { default: 7, min: 3, max: 12, about: 'Number of glints caught across the sheet.' },
    glint: { default: 0.145, min: 0.08, max: 0.22, about: 'Length of each star point relative to the radius.' },
  },
  variants: {
    surfaceDeform: {
      about: 'A smooth flexible surface bulges and deforms under pressure without the crystal cuts or stars.',
      parts: { facets: { off: true }, glints: { off: true } }, colors: ['#7996b5', '#344161', '#a6becf', '#d5e3e7'],
      params: { height: 0.7, span: 0.91, riseTime: 0.21, shine: 0.28 },
    },
    glacier: {
      about: 'A deep blue ridge rises slowly in a broad glacier with large planes of ice.',
      params: { radius: 3.1, facets: 3.5, span: 0.58, height: 1, riseTime: 0.41, count: 4 },
      colors: ['#3796cc', '#122d69', '#5ee5ff', '#edffff'], speed: 0.74,
    },
    quicksilver: {
      about: 'A shallow silvery swell ripples quickly under a flurry of small glints.',
      params: { height: 0.46, depth: 0.13, facets: 9, count: 12, glint: 0.11, shine: 0.09 },
      colors: ['#c9caec', '#545b91', '#86aece', '#fff9ff'], speed: 1.45,
    },
  },
  build(fx) { heave(fx, false); },
  reduced(fx) { heave(fx, true); },
});
