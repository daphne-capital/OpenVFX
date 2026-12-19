import { clamp01, defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { lcdMatrix } from '../../shapes/lcd-shimmer-clear.ts';

type Control = 'rows' | 'gap' | 'bands' | 'tilt' | 'drift' | 'softness' | 'hold';

function display(calm: boolean) {
  return function build(fx: Fx<Control>) {
    const { rows, gap, bands, tilt, drift, softness, hold } = fx.p as Record<Control, number>;
    const phase = fx.rand.next() * Math.PI * 2;
    const power = Math.min(1.25, Math.sqrt(fx.intensity)) * (calm ? 0.62 : 1);
    const settle = (u: number) => ease.smooth(clamp01((u - hold) / (0.96 - hold)));
    const fade = (u: number) => power * (1 - settle(u));
    const grid = {
      rows: rows / Math.sqrt(fx.look.chunk), gap, bands, tilt, phase, softness,
      travel: (u: number) => calm ? 0 : drift * u * (1 - 0.36 * u),
      front: (u: number) => calm ? -0.5 : -0.32 + 1.66 * settle(u),
    };
    fx.post(lcdMatrix, {
      name: 'subpixels', color: 'primary', color2: 'secondary', color3: 'accent',
      alpha: u => 0.57 * fade(u), p: { ...grid, layer: 0 },
    });
    fx.post(lcdMatrix, {
      name: 'shimmer', color: 'primary', color2: 'secondary', color3: 'accent',
      alpha: u => 0.52 * fade(u) * (1 - u * u), p: { ...grid, layer: 1 },
    });
    fx.post(lcdMatrix, {
      name: 'glints', color: 'primary', color2: 'secondary', color3: 'core',
      alpha: u => 0.72 * power * (1 - settle(u) ** 3),
      p: { ...grid, layer: 2, front: calm ? 0.55 : grid.front },
    });
    fx.sound('sweep', { volume: 0.23 });
    fx.sound('pop', { volume: 0.11, at: fx.duration * (hold + 0.69 * (0.96 - hold)) });
  };
}

export default defineEffect({
  id: 'screen.lcd-shimmer-clear', title: 'Clearing LCD screen shimmer', category: 'screen',
  use: 'Play over a waking display as bands of shimmer fade from its subpixel grid to reveal the picture.',
  find: {
    en: ['clearing lcd screen shimmer', 'lcd pixel grid fading', 'subpixel shimmer', 'display wakes up', 'liquid crystal screen clears', 'monitor interference fading'],
    zh: ['液晶屏闪烁消退', '液晶屏幕恢复清晰', '像素网格淡出', '显示器唤醒', '子像素波纹消散'],
  },
  events: ['level.start'], timing: 'once', duration: 1.6, extent: 1, kind: 'sweep', objects: [],
  params: {
    rows: { default: 32, min: 16, max: 54, about: 'Number of LCD cell rows across the screen height.' },
    gap: { default: 0.15, min: 0.06, max: 0.35, about: 'Fraction of each cell pitch left clear between neighbouring pixels.' },
    bands: { default: 3.2, min: 1.4, max: 5.5, about: 'Number of shimmering bands across the display.' },
    tilt: { default: 0.32, min: -0.65, max: 0.65, about: 'Horizontal slant of the bands from bottom to top in screen widths.' },
    drift: { default: 2.6, min: 0.6, max: 4, about: 'Initial drift in band spacings per play before the shimmer slows.' },
    softness: { default: 0.16, min: 0.07, max: 0.32, about: 'Width of the glinting recovery edge in screen widths.' },
    hold: { default: 0.16, min: 0.04, max: 0.4, about: 'Share of the play before the cells start clearing.' },
  },
  variants: {
    handheld: { about: 'Large green cells settle slowly on a small handheld display.', colors: ['#a9cf65', '#326448', '#dcf297'], params: { rows: 17, gap: 0.26, tilt: -0.08, bands: 1.7, drift: 1.2 }, speed: 0.82 },
    quickWake: { about: 'A fine, faint grid clears quickly when a monitor wakes from sleep.', speed: 1.45, opacity: 0.73, params: { rows: 49, hold: 0.05, softness: 0.09, bands: 4.7 } },
    pearlescent: { about: 'Broad lilac and gold waves linger on iridescent glass.', colors: ['#ad94ff', '#6353ae', '#ffd691'], params: { tilt: -0.6, softness: 0.3, bands: 2.1, hold: 0.35, gap: 0.08 } },
  },
  build: display(false),
  reduced: display(true),
});
