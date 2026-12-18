import { clamp01, defineEffect, ease, type Fx } from '../../core/index.ts';
import { catWindow, windowCatShade } from '../../shapes/shadow-growing-window-cat.ts';

type Param = 'radius' | 'reach' | 'approach' | 'ears' | 'tail' | 'softness' | 'rail' | 'spokes';
const duration = 3;

function project(fx: Fx<Param>, calm: boolean) {
  const p = fx.p;
  const side = fx.rand.sign();
  const phase = fx.rand.range(-0.6, 0.6);
  const span = p.radius * Math.sqrt(fx.intensity);
  const smooth = (t: number) => ease.smooth(clamp01(t));
  const expand = (u: number) => smooth((u - 0.06) / p.approach);
  const open = (u: number) => smooth(u / 0.105) * smooth((0.985 - u) / 0.19);
  // Project from the sill, leaving room for a tilted ear beneath the fanlight.
  const projection = (p.reach / 1.13) * (1.34 - p.rail) / (1.083 + p.ears);
  const flat = fx.look.solid > 0;
  const size = (u: number) => span * (flat ? open(u) : 0.97 + 0.03 * open(u));
  const frame = { dur: duration, size, alpha: flat ? 1 : open, glow: 0 };
  const pane = { rail: p.rail, beams: Math.round(p.spokes), glint: (u: number) => (calm ? 0 : 0.22) * (expand(u) - 0.5) };
  fx.shape(catWindow, {
    ...frame, name: 'glass', color: 'primary', color2: 'secondary', color3: 'accent', p: pane,
  });
  fx.shape(windowCatShade, {
    ...frame, name: 'shadow', color: 'primary', color2: 'secondary',
    p: {
      side, ear: p.ears, blur: p.softness,
      growth: (u) => projection * (calm ? 0.78 + 0.22 * expand(u) : 0.29 + 0.71 * expand(u)),
      curl: (u) => p.tail * (calm ? 0.94 : 0.9 + 0.1 * Math.sin(u * 10 + phase)),
      tilt: (u) => calm ? 0 : 0.09 - 0.23 * smooth((u - p.approach + 0.06) / 0.19) + phase * 0.06,
    },
  });
  fx.shape(catWindow, {
    ...frame, name: 'frame', color: 'secondary', color2: 'primary', color3: 'core', p: { ...pane, trim: 1 },
  });
  fx.sound('whoosh', { at: p.approach * duration * 0.48, volume: 0.17, pitch: 0.63 });
}

export default defineEffect({
  id: 'shadow.growing-window-cat',
  title: 'Cat shadow growing on a window',
  category: 'shadow',
  use: 'Place at the centre of a window to foreshadow a visitor as a small cat silhouette grows up from the sill and cocks its head.',
  find: {
    en: ['cat shadow growing on window', 'looming kitten silhouette', 'backlit cat on a windowsill', 'feline shadow on frosted glass'],
    zh: ['窗户上逐渐变大的猫影', '窗台上的猫剪影', '玻璃后面的猫影', '猫咪影子放大'],
  },
  events: ['spawn'],
  timing: 'once', duration, extent: 2.2, extentMax: 3,
  kind: 'shadow', objects: ['glass', 'frame'],
  params: {
    radius: { default: 2.2, min: 1.45, max: 3, about: 'Half-size of the projection including the window ledge.' },
    reach: { default: 1.02, min: 0.65, max: 1.13, about: 'Final height of the silhouette relative to the pane.' },
    approach: { default: 0.61, min: 0.34, max: 0.73, about: 'Fraction of the play spent growing towards the glass.' },
    ears: { default: 0.27, min: 0.19, max: 0.335, about: 'Height of the pointed ears above the brow.' },
    tail: { default: 0.52, min: 0.28, max: 0.78, about: 'How high the tail curls beside the haunch.' },
    softness: { default: 0.032, min: 0.009, max: 0.084, about: 'Width of the penumbra around the projected cat.' },
    rail: { default: 0.034, min: 0.018, max: 0.058, about: 'Thickness of the arch and the bars between panes.' },
    spokes: { default: 3, min: 1, max: 7, about: 'Number of radiating bars in the upper fanlight.' },
  },
  variants: {
    attic: {
      about: 'A small kitten approaches a narrow amber attic light for a quiet discovery.',
      colors: ['#ffc95c', '#984732', '#fff6cb'], params: { radius: 1.66, reach: 0.73, ears: 0.32, spokes: 1, rail: 0.022 },
    },
    moonrise: {
      about: 'A slow blue shadow stretches tall across an ornate moonlit window.',
      colors: ['#7bbdf7', '#263880', '#cffbff'], speed: 0.78, params: { approach: 0.73, reach: 1.12, tail: 0.74, spokes: 7 },
    },
    alley: {
      about: 'A sharp silhouette springs into view behind heavy bars for a sudden encounter.',
      speed: 1.4, params: { approach: 0.34, rail: 0.056, tail: 0.31, softness: 0.009, spokes: 4 },
    },
  },
  build(fx) { project(fx, false); },
  reduced(fx) { project(fx, true); },
});
