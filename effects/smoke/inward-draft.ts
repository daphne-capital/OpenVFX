import { defineEffect, fade } from '../../core/index.ts';
import { inwardDraft } from '../../shapes/inward-draft.ts';

export default defineEffect({
  id: 'smoke.inward-draft',
  title: 'Dark smoke sucked inward',
  category: 'smoke',
  use: 'Play at the mouth of a vent or a closing void to draw banks of soot into a single point.',
  find: {
    en: ['dark smoke sucked inward', 'black smoke implosion', 'inhale fumes', 'vacuum up soot', 'smoke drawn into a vortex'],
    zh: ['黑烟向内吸入', '烟雾收缩', '吸走烟尘', '黑烟漩涡'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: 1.16,
  extent: 2.35,
  extentMax: 3.1,
  kind: 'vapour',
  objects: [],
  params: {
    radius: { default: 2.25, min: 1.45, max: 3, about: 'Reach of the loose smoke before the pull begins.' },
    count: { default: 5, min: 3, max: 8, about: 'Number of broad folds feeding the centre.' },
    thickness: { default: 0.19, min: 0.12, max: 0.25, about: 'Depth of the rolling smoke banks.' },
    curl: { default: 1.65, min: 0.3, max: 3.2, about: 'Bend of the folds as they are pulled into the throat.' },
    pull: { default: 1.65, min: 0.85, max: 2.6, about: 'How late the pull gathers speed before the smoke vanishes.' },
    fray: { default: 0.19, min: 0.055, max: 0.32, about: 'How ragged the outer edges of each fold become.' },
    knot: { default: 0.44, min: 0.27, max: 0.6, about: 'Width of the last knot of compressed smoke relative to the bank.' },
  },
  variants: {
    gulp: { about: 'A small fast gulp for a valve snapping shut.', scale: 0.68, speed: 1.55, params: { count: 3, curl: 0.45, pull: 1 } },
    undertow: { about: 'Draw a broad, dense spiral into a slow sinkhole.', speed: 0.77, params: { radius: 2.8, curl: 3, thickness: 0.24, knot: 0.56 } },
    cinders: { about: 'Thin copper-edged fumes collapse over a spent fire.', colors: ['#784336', '#321d29', '#f29b54'], params: { count: 7, thickness: 0.13, fray: 0.28 } },
  },
  build(fx) {
    const { radius, count, thickness, curl, pull, fray, knot } = fx.p;
    const span = radius * Math.sqrt(fx.intensity);
    const layers = [
      { name: 'wisps', at: 0, dur: 0.88, reach: 1, start: 0.64, depth: 0.56, twist: 0.67 },
      { name: 'billows', at: 0.045, dur: 0.93, reach: 0.95, start: 0.52, depth: 1, twist: 1 },
      { name: 'knot', at: 0.24, dur: 0.85, reach: knot, start: 0.32, depth: 1.38, twist: 1.24 },
    ];
    for (const [i, layer] of layers.entries()) {
      const { name, at, dur, reach, start, depth, twist } = layer;
      const phase = i * 2.3;
      fx.shape(inwardDraft, {
        name, at, dur, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
        size: u => span * reach * (1 - Math.pow(u, pull + 0.4)),
        alpha: fade(0.14, 0.24),
        p: {
          dye: fx.recoloured(name) ? 1 : 0,
          radius: u => start * (1 - Math.pow(u, pull)),
          width: u => thickness * depth * (0.72 + 0.38 * Math.sin(Math.PI * u)),
          curl: u => twist * curl * (0.65 + u),
          fold: u => phase + curl * twist * u * u * 0.66,
          rolls: Math.round(count) + (i === 0 ? 2 : 0), fray,
        },
      });
    }
    fx.sound('whoosh');
  },
  reduced(fx) {
    const { radius, count, thickness, fray } = fx.p;
    fx.shape(inwardDraft, {
      name: 'billows', dur: 1.05, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      size: u => radius * Math.sqrt(fx.intensity) * (0.78 - 0.48 * u), alpha: fade(0.22, 0.53),
      p: { dye: fx.recoloured('billows') ? 1 : 0, radius: u => 0.44 - 0.32 * u, width: thickness, rolls: Math.round(count), curl: 0.5, fray },
    });
    fx.sound('whoosh');
  },
});
