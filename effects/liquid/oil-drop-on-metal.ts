import { clamp01, defineEffect, ease, keys, lerp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { brushedPlate, oilLens } from '../../shapes/liquid-oil-drop-on-metal.ts';

type Controls = 'radius' | 'speed' | 'grain' | 'film' | 'reflection' | 'ripples' | 'count' | 'beadSize';

function pour(fx: Fx<Controls>, calm: boolean) {
  const p = fx.p;
  const unit = Math.sqrt(fx.intensity);
  const phase = fx.rand.range(0, TAU);
  const close = keys([0, 1], [0.72, 1], [0.85, 0.81], [0.96, 0.12], [1, 0]);
  const plate = (u: number) => unit * close(u) * ease.outCubic(clamp01(u * 12));
  fx.shape(brushedPlate, {
    name: 'metal', space: 'ground', dur: 2.3, size: [u => 2.1 * plate(u), u => 1.68 * plate(u)],
    color: fx.recoloured('metal', true) ? 'primary' : 'secondary', color2: 'accent', color3: 'core',
    glow: 0, p: { grain: p.grain, tint: fx.recoloured('metal') ? 1 : 0 },
  });

  const spread = (u: number) => ease.outCubic(clamp01(u * p.speed));
  const lens = (u: number) => {
    const impact = calm ? 0 : 0.16 * Math.sin(u * 36) * Math.exp(-12 * u);
    const settle = lerp(calm ? 0.71 : 0.4, 1, spread(u)) + impact;
    return unit * p.radius * settle * close(u) * ease.outCubic(clamp01(u * 15));
  };
  fx.shape(oilLens, {
    name: 'oil', space: 'ground', at: 0.12, dur: 2.02,
    size: [lens, u => lens(u) * (1 - 0.22 * spread(u))],
    color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
    p: { phase, spread, ripples: p.ripples, film: p.film, reflection: p.reflection, tint: fx.recoloured('oil') ? 1 : 0 },
  });

  const count = Math.max(1, Math.round(p.count * fx.intensity));
  for (let i = 0; i < count; i++) {
    const a = phase + TAU * (i + fx.rand.range(-0.22, 0.22)) / count;
    const reach = fx.rand.range(1.04, 1.16) * unit * p.radius;
    const radius = p.beadSize * fx.rand.range(0.61, 1) * unit;
    const travel = (u: number) => reach * lerp(calm ? 0.94 : 0.36, 1, ease.outCubic(clamp01(u * 4)));
    fx.shape(oilLens, {
      name: 'beads', space: 'ground', at: 0.2 + fx.rand.range(0, 0.09), dur: 1.64,
      pos: u => [Math.cos(a) * travel(u), Math.sin(a) * travel(u) * 0.75],
      size: u => radius * ease.outCubic(clamp01(u * 9)) * close(u),
      color: 'primary', color2: 'accent', color3: 'core', glow: 0,
      p: { tint: fx.recoloured('beads') ? 1 : 0, phase: a, reflection: 0.18, film: p.film },
    });
  }
  fx.sound('pop', { at: 0.14, pitch: 0.74, volume: 0.44 });
}

export default defineEffect({
  id: 'liquid.oil-drop-on-metal',
  title: 'Dark oil drop on metal',
  category: 'liquid',
  use: 'Place at a machine leak to show a bead of dark oil flattening on a brushed metal plate.',
  find: {
    en: ['dark oil drop on metal', 'oil drop spreading on metal', 'engine oil leak', 'greasy steel plate'],
    zh: ['金属上的黑油滴', '机油渗漏', '钢板油渍'],
  },
  events: ['item.drop', 'water.splash'],
  timing: 'once', duration: 2.4, extent: 2.15,
  kind: 'creep', objects: ['metal'],
  params: {
    radius: { default: 1.22, min: 0.8, max: 1.48, about: 'How far the oil spreads across the plate.' },
    speed: { default: 1.65, min: 0.95, max: 3.6, about: 'How quickly the drop flattens.' },
    grain: { default: 0.94, min: 0.15, max: 2, about: 'Contrast of the horizontal brush strokes on the metal.' },
    film: { default: 0.29, min: 0.12, max: 0.55, about: 'Width of the coloured film along the edge of the oil.' },
    reflection: { default: 0.11, min: 0.05, max: 0.18, about: 'Width of the overhead reflection on the drop.' },
    ripples: { default: 0.1, min: 0.02, max: 0.16, about: 'How unevenly the rim wets the plate.' },
    count: { default: 5, min: 2, max: 9, about: 'Number of tiny oil drops around the main drop.' },
    beadSize: { default: 0.16, min: 0.1, max: 0.22, about: 'Size of the scattered drops.' },
  },
  variants: {
    spreading: { about: 'A slow oil drop spreads into a wide, uneven slick on the metal.', params: { speed: 0.95, radius: 1.48, film: 0.44, ripples: 0.16, count: 3 } },
    grease: { about: 'A small, thick bead settles quickly on coarsely brushed steel.', params: { radius: 0.83, speed: 3.2, grain: 1.9, count: 2, ripples: 0.025 } },
    hydraulic: { about: 'Red hydraulic fluid spatters across a gearbox plate.', parts: { oil: { colors: '#c33427' }, beads: { colors: '#a52219' } }, params: { count: 9, reflection: 0.07, beadSize: 0.2 } },
  },
  build(fx) { pour(fx, false); },
  reduced(fx) { pour(fx, true); },
});
