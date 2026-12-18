import { defineEffect, ease, fall } from '../../core/index.ts';
import { smokeCurtain } from '../../shapes/thinning-smoke-curtain.ts';

export default defineEffect({
  id: 'smoke.thinning-grey-wall',
  title: 'Thinning grey smoke wall',
  category: 'smoke',
  use: 'Place at the centre of a spent smokescreen as gaps open across it and the last curls disperse.',
  find: {
    en: ['thinning grey smoke wall', 'gray smoke screen clearing', 'dissipating smoke curtain', 'smokescreen wearing off', 'breaking fog bank'],
    zh: ['逐渐变薄的灰色烟墙', '烟幕消散', '灰烟散去', '烟雾屏障消失'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: 2.4,
  extent: 3.4,
  extentMax: 4.5,
  kind: 'vapour',
  objects: [],
  params: {
    span: { default: 3.2, min: 2.3, max: 4.2, about: 'Half the width of the smoke bank.' },
    height: { default: 1.35, min: 0.85, max: 1.75, about: 'Half the height of the standing screen.' },
    folds: { default: 5, min: 3, max: 8, about: 'Number of rolling folds across each half of the wall.' },
    roughness: { default: 1, min: 0.6, max: 1.28, about: 'Depth of the scalloped edges and holes.' },
    shear: { default: 0.85, min: -1.5, max: 1.8, about: 'How far the upper folds drift sideways relative to the base.' },
    hold: { default: 0.14, min: 0.02, max: 0.38, about: 'Fraction of the play before gaps start opening in the wall.' },
    skirt: { default: 0.44, min: 0.28, max: 0.68, about: 'Thickness of the low trailing band of smoke.' },
  },
  variants: {
    groundFog: { about: 'A wide low blanket of mist lingers across a road.', params: { span: 4.1, height: 0.88, skirt: 0.64, hold: 0.3 }, speed: 0.78 },
    crosswind: { about: 'A sharp crosswind tears the screen into small ragged curls.', params: { shear: -1.5, folds: 7.6, roughness: 1.26, hold: 0.03 }, speed: 1.45 },
    sulfur: { about: 'Dense sulphurous fumes clear from a narrow breach.', colors: ['#b6ad55', '#615730', '#ece6a1'], params: { span: 2.4, height: 1.72, folds: 3.5 } },
  },
  build(fx) {
    const { span, height, folds, roughness, shear, hold, skirt } = fx.p as Record<'span' | 'height' | 'folds' | 'roughness' | 'shear' | 'hold' | 'skirt', number>;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.range(0, 20);
    const soft = fx.look.edge > 0.2;
    // The background tears first; the slower foot keeps its position as the crest unravels.
    const banks = [
      ['veil', 0.98, 0.94, 0.03, 1.82, 1.15, 'secondary', 'primary', 'accent'],
      ['crest', 0.95, 0.78, 0.28, 2.25, 1, 'primary', 'secondary', 'accent'],
      ['skirt', 1, skirt, -0.49, 2.38, 0.54, 'accent', 'secondary', 'primary'],
    ] as const;
    for (const [name, width, depth, y, dur, flow, color, color2, color3] of banks) {
      const offset = phase + fx.rand.range(0, 8);
      fx.shape(smokeCurtain, {
        name, dur, pos: [0, y * height * k], size: [span * width * k, height * depth * k],
        color, color2, color3, glow: 0,
        alpha: fall(soft ? hold : 0.72, ease.smooth),
        p: {
          phase: offset, folds: folds / width, roughness, grey: fx.recoloured(name) ? 0 : 1,
          shear: u => shear * flow * ease.smooth(u),
          erosion: u => 1.16 * Math.max(0, (u - hold) / (1 - hold)) ** 1.3,
        },
      });
    }
    fx.sound('whoosh', { volume: 0.28 });
  },
});
