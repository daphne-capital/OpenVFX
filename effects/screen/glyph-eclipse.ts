import { defineEffect, ease, type Fx } from '../../core/index.ts';
import { eclipseScript, eclipseSeal, eclipseShade } from '../../shapes/glyph-eclipse.ts';

type Param = 'count' | 'height' | 'bend' | 'turn' | 'darkness' | 'weight' | 'seal';

function inscription(calm: boolean) {
  return function build(fx: Fx<Param>) {
    const { count, height, bend, turn, darkness, weight, seal } = fx.p as Record<Param, number>;
    const seed = fx.rand.next();
    const start = fx.rand.next();
    const strength = Math.sqrt(fx.intensity);
    const pen = weight * (0.82 + 0.18 * strength) * (1 + 0.19 * fx.look.solid);
    const phase = (u: number) => start * 6.28 + (calm ? 0 : 5.4 * u);
    const travel = (u: number) => calm ? 0 : turn * (0.68 * ease.outCubic(u) + 0.32 * u);
    const close = (u: number) => calm ? 0 : 0.12 * (1 - ease.outCubic(Math.min(1, u * 2.6))) - 0.06 * u ** 3;
    const innerRadius = 0.65 + Math.max(0, height - 0.17) * 0.48 + 0.038 * (bend - 0.94);
    const show = (u: number) => ease.smooth(Math.min(1, u * (calm ? 3 : 5))) * ease.smooth(Math.min(1, (1 - u) * 2.6));
    const ink = Math.min(1, strength);

    fx.post(eclipseShade, {
      name: 'shadow', color: 'secondary', color2: 'primary', color3: 'accent',
      alpha: u => show(u) * Math.min(0.98, darkness * strength),
      p: { phase, depth: u => 1.12 - close(u) * 2, tinted: fx.recoloured('shadow') ? 1 : 0 },
    });
    fx.post(eclipseScript, {
      name: 'outerRunes', color: 'secondary', color2: 'accent', color3: 'primary',
      dur: 1.48, alpha: u => 0.71 * ink * show(u),
      p: { seed, count: Math.round(count * 1.64), height: height * 0.56, weight: pen * 1.16,
        radius: u => 0.94 + close(u) * 0.5, turn: u => start - travel(u) * 0.67, phase, bend },
    });
    fx.post(eclipseScript, {
      name: 'glyphs', color: 'primary', color2: 'accent', color3: 'secondary',
      at: 0.065, dur: 1.42, alpha: u => ink * show(u),
      p: { seed: start, count: Math.round(count), height, weight: pen,
        radius: u => innerRadius + close(u), turn: u => seed + travel(u), phase, bend },
    });
    fx.post(eclipseSeal, {
      name: 'seal', color: 'accent', color2: 'primary', color3: 'core',
      at: 0.19, dur: 1.16, alpha: u => ink * show(u),
      p: { size: u => seal * (1 - Math.max(0, close(u)) * 1.5) * (1 - 2 * Math.max(0, height - 0.16)),
        weight: pen * 0.75, bend, phase },
    });
    fx.sound('sweep', { pitch: 0.62, volume: 0.5 });
    fx.sound('hit', { at: 0.27, pitch: 0.54, volume: 0.32 });
  };
}

export default defineEffect({
  id: 'screen.glyph-eclipse', title: 'Glyph eclipse', category: 'screen',
  use: 'Darken the whole view as a curse takes hold, bending two rows of runes around a central seal.',
  find: {
    en: ['warped glyphs darken screen', 'distorted rune overlay', 'blindness curse', 'twisting sigils', 'arcane darkness'],
    zh: ['扭曲符文使屏幕变暗', '诅咒遮屏', '黑暗法印', '致盲符咒', '变形符文'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.6, extent: 4, kind: 'glyph', objects: [], elemental: true,
  params: {
    count: { default: 12, min: 7, max: 18, about: 'Number of letters in the inner inscription.' },
    height: { default: 0.17, min: 0.12, max: 0.21, about: 'Height of the letters as a share of the view.' },
    bend: { default: 0.94, min: 0.18, max: 1.45, about: 'How deeply the baseline and the strokes buckle.' },
    turn: { default: 0.14, min: 0.035, max: 0.28, about: 'Revolutions the inner inscription makes as the curse settles.' },
    darkness: { default: 0.9, min: 0.48, max: 0.98, about: 'Peak opacity of the shadow at the edges.' },
    weight: { default: 0.089, min: 0.065, max: 0.13, about: 'Width of the pen used for each rune.' },
    seal: { default: 0.31, min: 0.19, max: 0.38, about: 'Size of the central mark relative to the screen.' },
  },
  variants: {
    binding: { about: 'A few heavy marks close slowly around a large seal for a binding spell.',
      speed: 0.78, params: { count: 7, height: 0.2, weight: 0.124, turn: 0.045, seal: 0.37 } },
    delirium: { about: 'Many fine letters writhe quickly across a shallower shadow for confusion.',
      speed: 1.18, params: { count: 18, height: 0.135, bend: 1.45, turn: 0.26, darkness: 0.57 } },
    silence: { about: 'A single row of hushed violet symbols marks a silencing curse.',
      colors: ['#b995ff', '#7048cb', '#ffc5e7'], parts: { outerRunes: { off: true } },
      params: { count: 9, bend: 0.28, seal: 0.2, darkness: 0.98 } },
  },
  build: inscription(false), reduced: inscription(true),
});
