import { defineEffect } from '../../core/index.ts';
import { cartNocturne } from '../../shapes/under-cart-flicker.ts';

const period = 4;
const close = { size: (u: number) => Math.pow(Math.max(0, 1 - u * 1.2), 2) };

function layers(size: number, count: number, reach: number, depth: number, wheel: number, height: number,
  flutter: number, beats: number, runs: number, shade: number) {
  const common = {
    dur: period, size, close, glow: 0,
    p: {
      count: Math.round(count), reach, depth, wheel, height, flutter, shade,
      beat: (u: number) => u * Math.PI * 2 * Math.round(beats),
      step: (u: number) => u * Math.PI * 2 * Math.round(runs),
    },
  };
  return [
    { ...common, name: 'lamplight', color: 'primary', color2: 'accent', color3: 'core', p: { ...common.p, layer: 0 } },
    { ...common, name: 'shadows', color: 'secondary', color2: 'primary', color3: 'accent', p: { ...common.p, layer: 1 } },
    { ...common, name: 'cart', color: 'primary', color2: 'secondary', color3: 'accent', p: { ...common.p, layer: 2 } },
  ] as const;
}

export default defineEffect({
  id: 'shadow.under-cart-flicker',
  title: 'Flickering shadows under a cart',
  category: 'shadow',
  use: 'Place at the middle of a handcart to show tiny long-tailed silhouettes slipping between its wheels in unsteady lamplight.',
  find: {
    en: ['flickering dark silhouettes under cart', 'shadows scurrying beneath a wagon', 'mice under handcart', 'cart wheel shadows in lamplight'],
    zh: ['手推车下闪烁的黑影', '车轮之间窜动的鼠影', '灯光下的板车阴影'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop', duration: period, release: 0.48,
  extent: 2.2, extentMax: 2.55,
  kind: 'shadow', objects: ['cart'],
  params: {
    size: { default: 2.2, min: 1.65, max: 2.55, about: 'Half span of the handcart and its patch of light.' },
    count: { default: 3, min: 1, max: 4, about: 'Number of long-tailed shadows in the light.' },
    reach: { default: 0.87, min: 0.7, max: 0.94, about: 'How far the light spills beyond the wheels.' },
    depth: { default: 0.31, min: 0.22, max: 0.44, about: 'Depth of the light pool and spread of the tracks across it.' },
    wheel: { default: 0.218, min: 0.17, max: 0.255, about: 'Wheel radius and clearance under the cart.' },
    height: { default: 0.36, min: 0.24, max: 0.52, about: 'Height of the slatted sides above the bed.' },
    flutter: { default: 0.74, min: 0.18, max: 1, about: 'How sharply the shadows stretch when the lamp flickers.' },
    beats: { default: 7, min: 3, max: 10, about: 'Light fluctuations in one four-second cycle.' },
    runs: { default: 2, min: 1, max: 3, about: 'Side-to-side scurries in one cycle.' },
  },
  variants: {
    stray: { about: 'A single large shadow creeps under a low barrow in a quiet alley.', params: { count: 1, wheel: 0.17, height: 0.24, runs: 1, flutter: 0.32 }, speed: 0.76 },
    torchlit: { about: 'Four quick shadows crowd under a tall wagon in a broad amber torch beam.', colors: ['#ffb947', '#923f39', '#ffe39c'], params: { height: 0.51, count: 4, depth: 0.42, runs: 3, beats: 9 } },
    moonlit: { about: 'A pair of shadows moves through a thin strip of cool moonlight between tall wheels.', colors: ['#83c8f7', '#383862', '#c4ebfd'], params: { count: 2, wheel: 0.25, depth: 0.225, beats: 3, reach: 0.73 } },
  },
  build(fx) {
    const p = fx.p;
    for (const layer of layers(p.size * Math.sqrt(fx.intensity), p.count, p.reach, p.depth, p.wheel, p.height,
      p.flutter, p.beats, p.runs, fx.recoloured('shadows', true) ? 0.65 : 0.085)) fx.shape(cartNocturne, layer);
    fx.sound('hit', { volume: 0.08, pitch: 1.35 });
  },
  reduced(fx) {
    const p = fx.p;
    for (const layer of layers(p.size * Math.sqrt(fx.intensity), p.count, p.reach, p.depth, p.wheel, p.height,
      p.flutter * 0.12, 1, 1, fx.recoloured('shadows', true) ? 0.65 : 0.085)) fx.shape(cartNocturne, layer);
    fx.sound('hit', { volume: 0.08, pitch: 1.35 });
  },
});
