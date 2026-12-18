import { defineEffect, keys } from '../../core/index.ts';
import { metalRunoff } from '../../shapes/metal-runoff.ts';

type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function drain(fx: Builder, calm: boolean) {
  const { span, fingers, depth, lag, gloss, drops, bead } = fx.p as Record<'span' | 'fingers' | 'depth' | 'lag' | 'gloss' | 'drops' | 'bead', number>;
  const k = Math.sqrt(fx.intensity);
  const radius = 1.55 * k;
  const size = keys([0, 0], [0.1, radius], [0.76, radius], [0.93, 0], [1, 0]);
  const slide = (a: number) => {
    const t = Math.max(0, Math.min(1, a));
    return t*t*(3-2*t);
  };
  // A delayed rear contact line lets the same surface take a lasting coat instead.
  const advance = (u: number) => (calm ? 0.68 : 0.19) + 1.39*slide((u-0.045)/(calm ? 0.54 : 0.39));
  const retreat = (u: number) => -0.22 + (calm ? 1.45 : 2.02)*slide((u-lag)/0.49);
  const p = { span, lobes: fingers, depth: depth*(calm ? 0.55 : 1), shine: gloss, advance, retreat };
  const dur = 1.8;
  fx.shape(metalRunoff, {
    name: 'plate', dur, size, color: 'secondary', color2: 'accent', color3: 'core', glow: 0,
    p: { pass: 0, span, steel: fx.recoloured('plate') ? 0 : 0.88 },
  });
  fx.shape(metalRunoff, {
    name: 'film', dur, size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { ...p, pass: 1 },
  });
  fx.shape(metalRunoff, {
    name: 'reflections', dur, size, color: 'core', color2: 'accent', color3: 'primary', glow: 0.2,
    p: { ...p, pass: 2 },
  });
  fx.shape(metalRunoff, {
    name: 'beads', dur, size, color: 'primary', color2: 'accent', color3: 'core', glow: 0,
    p: { ...p, pass: 3, drops: Math.max(1, Math.round(drops*k)), bead },
  });
  fx.sound('hit', { at: 0, volume: 0.16 });
}

export default defineEffect({
  id: 'liquid.metal-runoff',
  title: 'Water film sliding off metal',
  category: 'liquid',
  use: 'Place at the centre of a wet steel panel as a sheet of water slips down and drips off the lip.',
  find: {
    en: ['water film sliding off metal', 'sheet of water draining', 'wet steel runoff', 'water slipping off a plate'],
    zh: ['金属表面水膜滑落', '钢板流水', '水膜下滑', '金属板滴水'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.8, extent: 1.65, extentMax: 1.8,
  kind: 'creep', objects: ['plate'], elemental: true,
  params: {
    span: { default: 0.83, min: 0.54, max: 0.96, about: 'Half width of the wet face relative to its frame.' },
    fingers: { default: 4, min: 2, max: 8, about: 'Number of scallops along the travelling waterline.' },
    depth: { default: 0.19, min: 0.06, max: 0.29, about: 'Length of the fingers that hang over the lip.' },
    lag: { default: 0.24, min: 0.12, max: 0.91, about: 'Fraction of the play before the trailing edge starts to drain.' },
    gloss: { default: 1, min: 0.48, max: 1.55, about: 'Width of the moving highlights across the film.' },
    drops: { default: 9, min: 2, max: 19, about: 'Number of beads left on the exposed steel.' },
    bead: { default: 0.064, min: 0.04, max: 0.092, about: 'Radius of the largest clinging bead.' },
  },
  variants: {
    blackMetal: {
      about: 'A dark metallic film grows over the plate and holds like a layer of gunmetal plating.',
      params: { lag: 0.9, depth: 0.09, fingers: 6, gloss: 0.72 },
      parts: { beads: { off: true }, film: { colors: ['#243041', '#080e18', '#596878'] }, reflections: { colors: '#97b2be' } },
    },
    washdown: {
      about: 'A broad rinse rushes off a wide panel in a shower of fine drops.',
      speed: 1.35, params: { span: 0.95, drops: 19, fingers: 7, lag: 0.15, bead: 0.046 },
      colors: ['#1397cc', '#064686', '#77f9ff'],
    },
    oil: {
      about: 'Thick amber oil crawls down a narrow plate and sheds a few heavy beads.',
      speed: 0.68, params: { span: 0.61, fingers: 2, depth: 0.28, drops: 4, bead: 0.09, lag: 0.37 },
      colors: ['#d57c13', '#773712', '#ffe985'],
    },
  },
  build(fx) { drain(fx, false); },
  reduced(fx) { drain(fx, true); },
});
