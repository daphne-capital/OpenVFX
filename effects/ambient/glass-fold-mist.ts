import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { foldingBank, mistPane } from '../../shapes/glass-fold-mist.ts';

type Controls = 'span' | 'height' | 'pane' | 'bend' | 'thickness' | 'billows' | 'passes' | 'curl' | 'bevel';

function current(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { span, height, pane, bend, thickness, billows, passes, curl, bevel } = fx.p as Record<Controls, number>;
    const phase = fx.rand.next();
    const turns = calm ? 0 : Math.round(passes);
    const size = [span, height] as const;
    const depth = thickness * Math.min(1.22, Math.sqrt(fx.intensity));
    const close = { size: keys([0, 1], [0.1, 0.96], [0.44, 0.38], [0.59, 0]) };
    // Two layers move at different speeds but meet the same cut in the glass.
    fx.shape(foldingBank, {
      name: 'bank', size, color: 'primary', color2: 'secondary', color3: 'core', glow: 0.06,
      p: { pane, bend, depth, lane: 0.105, phase, passes: turns, billows, curl }, close,
    });
    fx.shape(mistPane, {
      name: 'glass', size, color: 'primary', color2: 'secondary', color3: 'core', glow: 0.16,
      p: { pane, bevel, drift: u => 0.2 * Math.cos(2 * Math.PI * (phase + (calm ? 0 : u))) }, close,
    });
    fx.shape(foldingBank, {
      name: 'wisps', size, color: 'accent', color2: 'primary', color3: 'core', glow: 0.11,
      p: { pane, bend, depth: depth * 0.6, lane: -0.135, phase: fx.rand.next(),
        passes: calm ? 0 : turns + 1, billows: billows * 1.3, curl: curl * 0.83 }, close,
    });
    fx.sound('whoosh', { loop: true, volume: 0.055, pitch: 0.62 });
  };
}

export default defineEffect({
  id: 'ambient.glass-fold-mist', title: 'Drifting mist folding through glass', category: 'ambient',
  use: 'Center on a glass partition to bend drifting fog into a narrow fold before it fans out on the far side.',
  find: {
    en: ['drifting mist folding through glass', 'fog bending through a pane', 'refracted vapor', 'mist curling through a glass partition'],
    zh: ['穿过玻璃时折叠的薄雾', '雾气透过玻璃折射', '玻璃隔板间的流雾', '扭曲的雾带'],
  },
  events: ['weather.fog'], timing: 'loop', duration: 10, release: 0.9,
  extent: 3, extentMax: 4, kind: 'fog', objects: ['glass'],
  params: {
    span: { default: 3, min: 2.3, max: 4, about: 'Half the distance the fog crosses in world units.' },
    height: { default: 2.1, min: 1.5, max: 2.7, about: 'Vertical scale of the pane and its mist in world units.' },
    pane: { default: 0.19, min: 0.115, max: 0.32, about: 'Fraction of the crossing occupied by glass.' },
    bend: { default: 0.34, min: 0.17, max: 0.49, about: 'Depth of the reverse curve between the glass edges.' },
    thickness: { default: 0.2, min: 0.12, max: 0.27, about: 'Thickness of the cloud banks before compression.' },
    billows: { default: 2.4, min: 1.2, max: 4, about: 'Number of broad eddies per radian of drifting fog.' },
    passes: { default: 1, min: 1, max: 3, about: 'Whole crossings of the rear bank per loop.' },
    curl: { default: 0.089, min: 0.03, max: 0.145, about: 'Height of the ripples travelling through each bank.' },
    bevel: { default: 0.018, min: 0.01, max: 0.035, about: 'Width of the polished double edge as a fraction of the span.' },
  },
  variants: {
    frost: { about: 'Dense blue fog rolls through thick frosted glass.', colors: ['#82cadb', '#436893', '#bce8ed'],
      params: { pane: 0.3, thickness: 0.265, bevel: 0.031, billows: 3.6 } },
    hairline: { about: 'A fine veil of mist slips through a narrow sliver of glass.',
      params: { pane: 0.12, thickness: 0.125, bend: 0.43, curl: 0.041 }, parts: { wisps: { off: true } } },
    amberDraft: { about: 'A warm gust sends ragged wisps through a sunlit pane.', colors: ['#f7ac61', '#945d6e', '#ffdc98'],
      params: { passes: 2, curl: 0.14, bend: 0.21, height: 1.65, span: 3.7 } },
  },
  build: current(false), reduced: current(true),
});
