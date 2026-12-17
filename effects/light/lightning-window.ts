import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { stormProjection } from '../../shapes/lightning-window.ts';

type Controls = 'span' | 'lean' | 'rows' | 'bars' | 'forkWidth' | 'echo' | 'linger';
const duration = 1.05;

function project(fx: Fx<Controls>, calm: boolean) {
  const { span, lean, rows, bars, forkWidth, echo, linger } = fx.p;
  const size = span * Math.sqrt(fx.intensity);
  const strike = fx.rand.range(-0.18, 0.18);
  const peak = calm ? keys([0, 0.28], [0.28, 0.68], [linger, 0.15], [1, 0])
    : keys([0, 0.4], [0.055, 1], [0.22, 0.17], [echo, 0.91], [linger, 0.14], [1, 0]);
  const fade = keys([0, 1], [linger - 0.12, 1], [0.94, 0], [1, 0]);
  // In a flat style, let darkness reclaim each pane from its edges.
  const close = (u: number) => fx.look.solid * 0.31 * (1 - fade(u));
  const alpha = (u: number) => fx.look.solid > 0 ? (fade(u) > 0 ? 1 : 0) : (0.45 + 0.55 * peak(u)) * fade(u);
  const p = { lean, rows: Math.round(rows), bars, strike, width: forkWidth, power: peak, close };
  fx.shape(stormProjection, {
    name: 'shadow', dur: duration, size, color: 'dark', alpha, glow: 0, p: { ...p, layer: 0 },
  });
  fx.shape(stormProjection, {
    name: 'panes', dur: duration, size, color: 'primary', color2: 'secondary', color3: 'accent',
    alpha, glow: 0.16, p: { ...p, layer: 1 },
  });
  fx.shape(stormProjection, {
    name: 'lightning', dur: duration, size, color: 'core', color2: 'secondary',
    alpha, glow: 0.12, p: { ...p, layer: 2 },
  });
  fx.sound('thunder', { at: echo * duration, volume: 0.52, pitch: fx.rand.range(0.82, 1.08) });
}

export default defineEffect({
  id: 'light.lightning-window',
  title: 'Lightning-lit window shadow',
  category: 'light',
  kind: 'lightcast',
  objects: [],
  use: 'Place on an interior wall where lightning casts the shadow of window bars before the thunder rolls.',
  find: {
    en: ['lightning lit window shadow', 'storm light through glass', 'lightning flash indoors', 'window pane shadows', 'thunderstorm window reflection'],
    zh: ['闪电照亮的窗影', '雷雨窗影', '窗格投影', '室内闪电'],
  },
  events: ['weather.thunder'],
  timing: 'once',
  duration,
  extent: 2.6,
  extentMax: 3.4,
  params: {
    span: { default: 2.6, min: 1.7, max: 3.4, about: 'Half the size of the projected light field in units.' },
    lean: { default: 0.29, min: -0.36, max: 0.36, about: 'Direction and slope of the shadow on the wall.' },
    rows: { default: 3, min: 2, max: 5, about: 'Number of horizontal rows of panes.' },
    bars: { default: 0.035, min: 0.018, max: 0.067, about: 'Width of the dark divisions between panes.' },
    forkWidth: { default: 0.027, min: 0.012, max: 0.055, about: 'Thickness of the lightning reflected in the light.' },
    echo: { default: 0.36, min: 0.27, max: 0.47, about: 'Fraction of the play before the return stroke and thunder.' },
    linger: { default: 0.69, min: 0.56, max: 0.83, about: 'How long the afterglow holds as a fraction of the play.' },
  },
  variants: {
    attic: {
      about: 'A small, low window throws a violet cross shadow.',
      colors: ['#b9a0ff', '#4d49b9', '#e88ffd'], params: { rows: 2, lean: -0.28, span: 1.85, bars: 0.057 },
    },
    factory: {
      about: 'A high factory window cuts a green flash into ten thin panes.',
      colors: ['#7bffdf', '#2b718d', '#b6efcd'], params: { rows: 5, lean: 0.02, bars: 0.022, span: 3.12 },
    },
    heatLightning: {
      about: 'A broad amber fork lights up heavy bars and lingers in the room.',
      colors: ['#ffc471', '#da535a', '#ff883f'], params: { forkWidth: 0.053, bars: 0.063, linger: 0.82, echo: 0.45 },
    },
  },
  build(fx) { project(fx, false); },
  reduced(fx) { project(fx, true); },
});
