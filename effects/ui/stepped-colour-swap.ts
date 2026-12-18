import { defineEffect } from '../../core/index.ts';
import { swatches, swapArrows, swapIndex } from '../../shapes/stepped-colour-swap.ts';

export default defineEffect({
  id: 'ui.stepped-colour-swap',
  title: 'Hard stepped colour swap',
  category: 'ui',
  use: 'Play over a palette selector when its swatches jump between colours without blending.',
  find: {
    en: ['hard stepped colour swap', 'stepped color change', 'instant palette swap', 'discrete colour cycle', 'no crossfade', 'swatch switch'],
    zh: ['阶梯式换色', '调色板切换', '颜色跳变', '色块轮换', '无渐变换色'],
  },
  events: ['ui.select', 'ui.confirm'],
  timing: 'once',
  duration: 1.32,
  extent: 1.4,
  extentMax: 1.95,
  kind: 'hud',
  objects: [],
  params: {
    radius: { default: 1.35, min: 0.85, max: 1.85, about: 'Half-size of the palette and its arrows.' },
    steps: { default: 3, min: 2, max: 4, about: 'Number of held palettes, including the initial one.' },
    lean: { default: 0.22, min: -0.32, max: 0.32, about: 'Slant of the colour strips and arrow alignment.' },
    gap: { default: 0.06, min: 0.04, max: 0.14, about: 'Clear space between neighbouring samples.' },
    cut: { default: 0.09, min: 0.018, max: 0.16, about: 'Depth of the clipped corners on each strip.' },
    weight: { default: 0.052, min: 0.032, max: 0.092, about: 'Thickness of the two exchange arrows.' },
    marker: { default: 0.13, min: 0.085, max: 0.165, about: 'Size of the diamond that tracks the first colour.' },
  },
  variants: {
    toggle: { about: 'Two straight, wide samples of the palette in time for a single toggle.', params: { steps: 2, lean: 0, cut: 0.025, weight: 0.085 }, colors: ['#f56440', '#303786', '#ffc942'] },
    reverse: { about: 'Back-slanted strips with a wide gutter for a reverse selection.', params: { lean: -0.31, gap: 0.13, cut: 0.15 }, colors: ['#00cba0', '#553d9c', '#fb6492'] },
    compact: { about: 'A small four-beat palette without arrows for a crowded toolbar.', params: { radius: 0.95, steps: 4, marker: 0.16 }, parts: { arrows: { off: true } } },
  },
  build(fx) {
    const { radius, steps, lean, gap, cut, weight, marker } = fx.p as Record<'radius' | 'steps' | 'lean' | 'gap' | 'cut' | 'weight' | 'marker', number>;
    const count = Math.round(steps);
    const r = radius * Math.sqrt(fx.intensity);
    const palette = ['primary', 'secondary', 'accent'] as const;
    const reach = fx.rand.range(0.52, 0.66);
    const span = fx.duration / count;
    // A beat owns its entire interval. No colour curve or fading layer between beats.
    for (let i = 0; i < count; i++) {
      const at = i * span;
      const slot = i % 3;
      const color = palette[(3 - slot) % 3]!;
      const color2 = palette[(4 - slot) % 3]!;
      const color3 = palette[(5 - slot) % 3]!;
      const size = (u: number) => {
        const t = (i + u) / count;
        const open = 1 - Math.max(0, 1 - t / 0.12) ** 3;
        const close = Math.max(0, 1 - Math.max(0, (t - 0.78) / 0.17) ** 2);
        return r * open * close;
      };
      fx.shape(swatches, { name: 'swatches', at, dur: span, size, color, color2, color3, glow: 0, p: { lean, gap, cut } });
      fx.shape(swapArrows, { name: 'arrows', at, dur: span, size, color: color3, color2: color, glow: 0,
        p: { weight, lean, reach: u => reach + 0.095 * (1 - u) ** 3 } });
      fx.shape(swapIndex, { name: 'marker', at, dur: span, size, color: 'core', color2: 'secondary', glow: 0,
        p: { slot: slot - 1, radius: marker * (1 - gap) } });
      fx.sound('hit', { at, volume: 0.16, pitch: 1.3 + 0.14 * i });
    }
  },
});
