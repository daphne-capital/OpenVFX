import { defineEffect } from '../../core/index.ts';
import { sandFurrow } from '../../shapes/sand-furrow.ts';

function draw(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const p = fx.p;
  const smooth = (u: number) => {
    const t = Math.min(1, Math.max(0, u));
    return t * t * (3 - 2 * t);
  };
  const head = (u: number) => calm ? 1 : 1 - Math.pow(1 - Math.min(1, u / p.travel!), 1.3);
  const tail = (u: number) => calm ? 0 : smooth((u - 0.44) / 0.5);
  const envelope = (u: number) => calm ? smooth(u / 0.22) * (1 - smooth((u - 0.64) / 0.3)) : 1;
  const size = p.reach! * Math.sqrt(fx.intensity);
  const path = {
    head, tail, bend: p.bend!, turns: p.turns!, width: (u: number) => Math.max(0.001, p.width! * envelope(u)),
    spread: p.spread!, grain: p.grain!, density: p.density!, sway: calm ? 0 : 1,
  };
  const ground = {
    space: 'ground' as const, size, dur: 1.6,
    alpha: (u: number) => 1 - smooth((u - 0.86) / 0.08),
  };
  fx.shape(sandFurrow, {
    ...ground, name: 'banks', color: 'secondary', color2: 'gold', color3: 'primary',
    p: { ...path, layer: 0 },
  });
  fx.shape(sandFurrow, {
    ...ground, name: 'seam', color: 'primary', color2: 'accent', color3: 'core', glow: 0.76,
    p: { ...path, layer: 1 },
  });
  fx.shape(sandFurrow, {
    ...ground, name: 'grains', color: 'secondary', color2: 'primary', color3: 'accent',
    p: { ...path, layer: 2, spread: (u: number) => p.spread! * envelope(u) },
  });
  fx.sound('whoosh', { volume: 0.32, pitch: 0.72 });
}

export default defineEffect({
  id: 'trail.swaying-sand',
  title: 'Swaying glowing sand trail',
  category: 'trail',
  use: 'Place at the midpoint of a winding track as a light skims across sand and leaves raised banks of grains.',
  find: {
    en: ['swaying glowing trail sand', 'glowing sand trail', 'luminous furrow in sand', 'winding desert track', 'sand wake'],
    zh: ['摇曳发光的沙痕', '沙地光轨', '蜿蜒沙迹', '沙粒拖尾'],
  },
  events: ['dash'],
  timing: 'once', duration: 1.6, extent: 2.5, extentMax: 3.4,
  kind: 'trail', objects: [], elemental: true,
  params: {
    reach: { default: 2.5, min: 1.6, max: 3.4, about: 'Half span of the ground patch in game units.' },
    bend: { default: 0.25, min: 0.08, max: 0.34, about: 'Sideways sweep of the track relative to its reach.' },
    turns: { default: 1.4, min: 0.75, max: 1.85, about: 'Number of waves traced from end to end.' },
    width: { default: 0.09, min: 0.055, max: 0.125, about: 'Width of the groove and its banks relative to reach.' },
    travel: { default: 0.68, min: 0.52, max: 0.81, about: 'Fraction of the play spent crossing the sand.' },
    grain: { default: 0.018, min: 0.012, max: 0.028, about: 'Size of each loose grain relative to reach.' },
    spread: { default: 0.21, min: 0.09, max: 0.31, about: 'How far loose grains fan out from the banks.' },
    density: { default: 0.65, min: 0.32, max: 0.95, about: 'Share of the scattered grains that catch the light.' },
  },
  variants: {
    faint: {
      about: 'A faint glowing sand trail for following an old track at dusk.',
      colors: ['#bc8648', '#815637', '#f7cd81', '#fff3be'], opacity: 0.6, glow: 0.32,
      params: { width: 0.06, density: 0.42, bend: 0.13, travel: 0.79 },
    },
    sunlit: {
      about: 'A broad golden wake of coarse sand for a fast slide down a dune.',
      colors: ['#e69133', '#994920', '#ffce65', '#fff8c9'], speed: 1.25,
      params: { grain: 0.026, width: 0.12, spread: 0.3, turns: 0.85 },
    },
    moonlit: {
      about: 'A winding silver-blue thread through fine sand for a night crossing.',
      colors: ['#60a5de', '#323876', '#a9f6fc', '#edfaff'],
      params: { turns: 1.8, bend: 0.3, grain: 0.013, density: 0.85 },
    },
  },
  build(fx) { draw(fx, false); },
  reduced(fx) { draw(fx, true); },
});
