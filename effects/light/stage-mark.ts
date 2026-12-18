import { defineEffect } from '../../core/index.ts';
import { stageCross, stageLight } from '../../shapes/stage-mark.ts';

export default defineEffect({
  id: 'light.stage-mark',
  title: 'Spotlit floor X',
  category: 'light',
  use: 'Place at the performer’s feet to pick out a scuffed X on the floor as the spotlight opens and closes.',
  find: {
    en: ['scuffed floor x under spotlight', 'stage mark', 'worn painted cross', 'spotlight on floor', 'stand here', 'stage cue'],
    zh: ['聚光灯下磨损的地面叉号', '舞台站位标记', '地板上的叉', '舞台追光', '脚下光斑'],
  },
  events: ['ui.select'],
  timing: 'once',
  duration: 2.4,
  extent: 1.96,
  extentMax: 2.56,
  kind: 'glow',
  objects: [],
  params: {
    radius: { default: 1.92, min: 1.25, max: 2.5, about: 'Size of the lamp footprint and the mark it frames.' },
    depth: { default: 0.55, min: 0.38, max: 0.83, about: 'Foreshortening of the pool and the crossed brush strokes.' },
    span: { default: 0.84, min: 0.57, max: 0.98, about: 'Reach of the painted arms within the light.' },
    breadth: { default: 0.145, min: 0.085, max: 0.21, about: 'Width of each stripe of paint.' },
    wear: { default: 0.76, min: 0, max: 1, about: 'Amount of paint scraped away, with 0 for clean edges.' },
    lean: { default: 0.26, min: -0.46, max: 0.46, about: 'Side of the stage from which the light falls.' },
    opening: { default: 0.16, min: 0.08, max: 0.36, about: 'Fraction of the cue spent opening the iris.' },
  },
  variants: {
    shadow: {
      about: 'Cast a broad dark X shadow on a pale patch of floor without the paint or overhead beam.',
      parts: { paint: { off: true }, shaft: { off: true }, shadow: { colors: '#151322' } },
      colors: ['#b1a797', '#79707c', '#eee3c2'], params: { wear: 0, depth: 0.63, breadth: 0.18, span: 0.77 },
    },
    rehearsal: {
      about: 'A close amber work light catches a thin, heavily worn red tape mark at stage left.',
      colors: ['#ffd48d', '#cc7134', '#ba2920', '#fff3b5'],
      params: { radius: 1.48, lean: -0.43, wear: 0.93, breadth: 0.11, depth: 0.71 },
    },
    premiere: {
      about: 'Open a wide blue follow spot slowly over a fresh white cross for a grand entrance.',
      colors: ['#67c7ff', '#283aab', '#f2faff', '#ffffff'],
      params: { opening: 0.34, radius: 2.35, lean: 0, depth: 0.44, wear: 0.12, span: 0.68 },
    },
  },
  build(fx) {
    const { radius, depth, span, breadth, wear, lean, opening } = fx.p;
    const size = radius * Math.sqrt(fx.intensity);
    const skew = fx.rand.range(-0.11, 0.11);
    const iris = (u: number) => {
      const t = Math.max(0, Math.min(1, u / opening, (0.98 - u) / 0.26));
      return t * t * (3 - 2 * t);
    };
    const lit = (u: number) => size * iris(u);
    const mark = (u: number) => size * span * Math.max(0, (iris(u) - 0.12) / 0.88);
    fx.shape(stageLight, {
      name: 'shaft', size: lit, color: 'primary', color2: 'secondary', glow: 0.42,
      p: { shaft: 1, lean: u => lean * (1.12 - 0.24 * u), focus: u => 0.94 + 0.06 * iris(u) },
    });
    fx.shape(stageLight, {
      name: 'pool', space: 'ground', size: lit, color: 'primary', color2: 'secondary', color3: 'core',
      glow: 0.16, p: { depth, focus: u => 0.86 + 0.14 * iris(u) },
    });
    fx.shape(stageCross, {
      name: 'shadow', space: 'ground', size: mark, color: 'secondary', glow: 0,
      p: { shadow: 1, depth, skew, wear, breadth, shade: fx.recoloured('shadow') ? 1 : 0.24 },
    });
    fx.shape(stageCross, {
      name: 'paint', space: 'ground', size: mark, color: 'accent', color2: 'core', color3: 'accent', glow: 0,
      p: { depth, skew, wear, breadth },
    });
    fx.sound('click' as Parameters<typeof fx.sound>[0]);
  },
});
