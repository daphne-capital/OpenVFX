import { defineEffect, keys, TAU, type Fx } from '../../core/index.ts';

type Params = 'strands' | 'reach' | 'spread' | 'sway' | 'ripples' | 'width' | 'streak';

function stream(fx: Fx<Params>, calm: boolean) {
  const { strands, reach, spread, sway, ripples, width, streak } = fx.p;
  const n = Math.round(strands);
  const k = Math.sqrt(fx.intensity);
  const breeze = fx.rand.next() * TAU;
  const close = {
    size: keys([0, 1], [0.28, 0.78], [0.52, 0]),
    alpha: keys([0, 1], [0.24, 1], [0.52, 0]),
  };
  for (let i = 0; i < n; i++) {
    const lane = i / (n - 1) - 0.5;
    const phase = breeze + lane * 2.7 + fx.rand.next() * 0.8;
    const length = reach * (0.8 + 0.2 * fx.rand.next());
    const weight = width * (0.9 + 0.3 * fx.rand.next()) * k * (1 + 0.55 * fx.look.solid);
    const path = (s: number, u: number): [number, number] => {
      const flutter = calm ? 0 : 0.54 * Math.sin(TAU * u + lane * 1.4 + breeze);
      const angle = TAU * (ripples * s - u * (calm ? 1 : 2)) + phase + flutter;
      const gust = Math.sin(angle) + 0.24 * Math.sin(2 * angle + TAU * u);
      const y = lane * spread * (0.58 + 0.42 * s)
        + sway * (calm ? 0.25 : 1) * (0.17 + 0.83 * s) * gust;
      return [length * (s - 0.5) * k, y * k];
    };
    const taper = (s: number) => Math.sin(Math.PI * s) ** 0.56;
    fx.ribbon({
      name: 'aura', path, taper, width: weight * (fx.look.solid ? 1.5 : 3.2),
      color: 'secondary', alpha: fx.look.solid ? 1 : 0.24, glow: 0.85, segments: 24, close,
    });
    fx.ribbon({
      name: 'trails', path, taper, width: weight, segments: 24, close,
      color: i % 2 ? ['secondary', 'accent', 'primary'] : ['primary', 'core', 'accent'], glow: 0.86,
    });

    // A short crest of light runs down each strand, thinning away at either end.
    const offset = fx.rand.next();
    const position = (u: number) => calm ? 0.32 + 0.36 * offset : (u * 3 + offset) % 1;
    fx.ribbon({
      name: 'crests', segments: 8, close: { size: keys([0, 1], [0.4, 0]), alpha: keys([0, 1], [0.4, 0]) },
      path: (s, u) => path(position(u) * (1 - streak) + s * streak, u),
      width: u => weight * 1.6 * Math.sin(Math.PI * position(u)) ** 2,
      taper: s => Math.sin(Math.PI * s) * (0.4 + s),
      color: ['accent', 'core', 'core'], glow: 1,
    });
  }
  fx.sound('whoosh', { loop: true, volume: 0.14, pitch: 0.86 });
}

export default defineEffect({
  id: 'wind.swaying-trails',
  title: 'Glowing wind trails',
  category: 'wind',
  use: 'Place the centre of a bundle of swaying light trails across a breezy passage, pointing downwind.',
  find: {
    en: ['glowing trails swaying in wind', 'rippling light ribbons', 'luminous streamers', 'wind swept wisps'],
    zh: ['随风摇曳的光迹', '发光飘带', '风中光丝'],
  },
  events: [],
  timing: 'loop',
  duration: 4,
  release: 0.48,
  extent: 2.75,
  extentMax: 3.5,
  kind: 'strips',
  objects: [],
  elemental: true,
  params: {
    strands: { default: 5, min: 3, max: 8, about: 'Number of separate light trails.' },
    reach: { default: 5, min: 3.6, max: 6.4, about: 'Length of the longest strand in units.' },
    spread: { default: 1.65, min: 1, max: 2.5, about: 'Distance between the outer lanes at the loose tips.' },
    sway: { default: 0.62, min: 0.25, max: 1, about: 'How far the breeze swings the tips sideways.' },
    ripples: { default: 1.15, min: 0.6, max: 1.8, about: 'Number of waves travelling along each trail.' },
    width: { default: 0.125, min: 0.05, max: 0.18, about: 'Thickness of a strand at its middle.' },
    streak: { default: 0.22, min: 0.12, max: 0.4, about: 'Fraction of the strand lit by the passing crest.' },
  },
  variants: {
    zephyr: { about: 'Three thin strands drift lazily in a mild breeze.', speed: 0.65, params: { strands: 3, width: 0.055, sway: 0.3 } },
    gale: { about: 'A dense gust whips bright crests through tight waves.', speed: 1.4, params: { strands: 7, ripples: 1.62, sway: 0.95, spread: 2.3 } },
    silk: { about: 'Broad ribbons of light roll in a single long fold.', params: { width: 0.15, ripples: 0.65, streak: 0.39, spread: 2.45 } },
    nightRibbons: {
      about: 'Luminous midnight-blue and starlight ribbons sway softly through the night.',
      speed: 0.78, glow: 1.25,
      colors: { primary: '#3b82f6', secondary: '#1e1b4b', accent: '#93c5fd', core: '#f8fafc' },
      params: { strands: 5, reach: 5.6, spread: 2.1, sway: 0.55, ripples: 0.9, width: 0.145, streak: 0.32 },
    },
    violetSpines: {
      about: 'Slender violet and magenta glowing spines sway in tight luminous waves.',
      speed: 0.95, glow: 1.3,
      colors: { primary: '#8b5cf6', secondary: '#3b0764', accent: '#e879f9', core: '#fae8ff' },
      params: { strands: 7, reach: 5.2, spread: 2.0, sway: 0.52, ripples: 1.35, width: 0.075, streak: 0.18 },
    },
    moonlitIce: {
      about: 'Frosty ice-blue and silver streamers sway under cool moonlight.',
      speed: 0.85, glow: 1.2,
      colors: { primary: '#7dd3fc', secondary: '#1e3a5f', accent: '#e0f2fe', core: '#ffffff' },
      params: { strands: 6, reach: 5.8, spread: 1.9, sway: 0.68, ripples: 1.2, width: 0.095, streak: 0.28 },
    },
  },
  build(fx) { stream(fx, false); },
  reduced(fx) { stream(fx, true); },
});
