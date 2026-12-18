import { defineEffect, ease } from '../../core/index.ts';
import { uncurl } from '../../shapes/paper-uncurl.ts';

type Controls = Record<'size' | 'span' | 'roll' | 'unwind' | 'lines' | 'nib' | 'bleach', number>;

function layers(size: number, span: number, roll: number, unwind: number, lines: number,
  nib: number, bleach: number, intensity: number, lean: number, calm: boolean) {
  const smooth = (t: number) => ease.smooth(Math.min(1, Math.max(0, t)));
  const open = (u: number) => (calm ? 0.64 : 0) + (calm ? 0.36 : 1) * smooth(u / unwind);
  const radius = (u: number) => roll * Math.sqrt(Math.max(0, 1 - open(u)));
  const fade = (u: number) => smooth((u - bleach) / (0.79 - bleach));
  const scale = size * Math.pow(intensity, 0.28);
  const common = {
    size: (u: number) => scale * (0.78 + 0.22 * smooth(u / 0.12)) * (1 - smooth((u - 0.68 - 0.14 * bleach) / 0.215)),
    rot: (u: number) => lean + (calm ? 0 : 0.12 * (1 - open(u))),
    glow: 0,
  };
  const p = { span, open, radius, lines: Math.round(lines), nib, fade };
  return [
    { ...common, name: 'paper', color: 'primary', color2: 'core', color3: 'secondary', p: { ...p, pass: 0 } },
    { ...common, name: 'border', color: 'accent', color2: 'secondary', p: { ...p, pass: 3 } },
    { ...common, name: 'writing', color: 'secondary', color2: 'accent', p: { ...p, pass: 1 } },
    { ...common, name: 'curl', color: 'accent', color2: 'secondary', color3: 'core', p: { ...p, pass: 2 } },
  ] as const;
}

export default defineEffect({
  id: 'ambient.paper-uncurl',
  title: 'Paper uncurling with fading ink',
  category: 'ambient',
  use: 'Place over a completed objective to unroll a handwritten note whose ink vanishes line by line.',
  find: {
    en: ['paper uncurling with fading ink', 'scroll unrolling', 'disappearing handwriting', 'parchment unfurling', 'vanishing message'],
    zh: ['纸张展开墨迹渐隐', '卷轴展开', '字迹消失', '褪色的信纸', '羊皮纸展开'],
  },
  events: ['level.complete'],
  timing: 'once', duration: 2.4,
  extent: 2.15, extentMax: 2.85,
  kind: 'peel', objects: ['paper', 'border', 'curl'],
  params: {
    size: { default: 2, min: 1.25, max: 2.65, about: 'Half-size of the frame around the open note in units.' },
    span: { default: 0.64, min: 0.44, max: 0.78, about: 'Half-width of the sheet relative to its frame.' },
    roll: { default: 0.18, min: 0.1, max: 0.24, about: 'Initial radius of the rolled lip relative to the frame.' },
    unwind: { default: 0.55, min: 0.32, max: 0.67, about: 'Fraction of the play until the last curl lies flat.' },
    lines: { default: 5, min: 3, max: 7, about: 'Number of lines of handwriting across the sheet.' },
    nib: { default: 1, min: 0.65, max: 1.55, about: 'Thickness of the pen strokes.' },
    bleach: { default: 0.38, min: 0.23, max: 0.57, about: 'Fraction of the play before the ink begins to fade.' },
  },
  variants: {
    parchment: {
      about: 'A broad amber scroll unrolls slowly to reveal dense brown script.',
      colors: { primary: '#dda34a', secondary: '#753821', core: '#ffefba', accent: '#bd611c' },
      params: { span: 0.76, roll: 0.23, lines: 7, unwind: 0.65, bleach: 0.55 }, speed: 0.84,
    },
    slip: {
      about: 'A narrow slip opens quickly and loses its three bold lines almost at once.',
      params: { size: 1.52, span: 0.45, lines: 3, nib: 1.48, unwind: 0.33, bleach: 0.25 }, speed: 1.35,
    },
    blueprint: {
      about: 'A wide blue plan flattens early and holds its delicate lettering until the last moment.',
      colors: { primary: '#5aaeff', secondary: '#142858', core: '#b6e9ff', accent: '#3676ce' },
      params: { span: 0.77, roll: 0.12, nib: 0.78, unwind: 0.39, bleach: 0.57 },
    },
  },
  build(fx) {
    const { size, span, roll, unwind, lines, nib, bleach } = fx.p as Controls;
    for (const layer of layers(size, span, roll, unwind, lines, nib, bleach, fx.intensity, fx.rand.range(-0.16, 0.04), false)) {
      fx.shape(uncurl, layer);
    }
    fx.sound('sweep', { volume: 0.23, pitch: 1.24 });
  },
  reduced(fx) {
    const { size, span, roll, unwind, lines, nib, bleach } = fx.p as Controls;
    for (const layer of layers(size, span, roll, unwind, lines, nib, bleach, fx.intensity, fx.rand.range(-0.16, 0.04), true)) {
      fx.shape(uncurl, layer);
    }
    fx.sound('sweep', { volume: 0.23, pitch: 1.24 });
  },
});
