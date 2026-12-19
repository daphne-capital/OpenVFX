import { clamp01, defineEffect, type Fx } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';

function smooth(t: number) {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
}

function build(fx: Fx) {
  const { width, height, slope, midpoint, trace, stroke, samples, marker } = fx.p as Record<
    'width' | 'height' | 'slope' | 'midpoint' | 'trace' | 'stroke' | 'samples' | 'marker', number>;
  const calm = fx.reduced;
  const weight = Math.sqrt(fx.intensity);
  const left = -width / 2;
  const base = -height / 2;
  const dur = fx.duration;
  const centre = midpoint + (fx.rand.next() - 0.5) * 0.065;
  const logistic = (s: number) => 1 / (1 + Math.exp((centre - s) * slope));
  const lo = logistic(0);
  const range = logistic(1) - lo;
  // Normalise the two ends so even a shallow or late curve fills the plot.
  const x = (s: number) => left + width * (0.055 + 0.9 * s);
  const y = (s: number) => base + height * (0.12 + 0.78 * (logistic(s) - lo) / range);
  const start = 0.065;
  const head = (u: number) => calm ? 1 : clamp01((u - start) / trace);
  const exit = (u: number) => 1 - smooth((u - 0.79) / 0.185);
  const show = (u: number) => smooth((u - start) / 0.055) * exit(u);
  const line = stroke * weight * (fx.look.solid > 0 ? 1.15 : 1.08);
  const rule = (u: number) => 0.48 * line * smooth(u / 0.08) * exit(u);
  const open = (u: number) => calm ? 1 : 1 - (1 - clamp01(u / 0.16)) ** 3;
  const fade = (u: number) => 1 - smooth((u - 0.83) / 0.14);
  const even = () => 1;

  fx.ribbon({ name: 'axes', dur, segments: 2, path: s => [left, base + s * height],
    color: 'secondary', width: rule, head: open, alpha: fade, taper: even });
  fx.ribbon({ name: 'axes', dur, segments: 2, path: s => [left + width * s, base],
    color: 'secondary', width: rule, head: open, alpha: fade, taper: even });
  for (let i = 1; i <= 4; i++) {
    const t = i / 4;
    const tick = (u: number) => 1.35 * rule(u) * smooth((open(u) - t + 0.15) / 0.15);
    fx.ribbon({ name: 'ticks', dur, segments: 2, path: s => [left - 0.04 * height * s, base + height * t],
      width: tick, color: 'accent', alpha: fade, taper: even });
    fx.ribbon({ name: 'ticks', dur, segments: 2, path: s => [left + width * t, base - 0.04 * height * s],
      width: tick, color: 'accent', alpha: fade, taper: even });
  }

  const path = (s: number): [number, number] => [x(s), y(s)];
  fx.ribbon({ name: 'curve', dur, segments: 64, path, head, alpha: fade, taper: even,
    width: u => line * show(u), color: 'primary', glow: 0.26 });
  const n = Math.round(samples);
  const radius = marker * weight * Math.min(1, width / 4.8, height / 2.95, 1.4 * width / n);
  for (let i = 0; i < n; i++) {
    const s = i / n;
    const arrive = calm ? start : start + trace * (s + 1.8 * radius / width);
    fx.shape(disc, { name: 'samples', dur, pos: path(s), color: 'accent', color2: 'core',
      size: u => radius * 1.25 * smooth((u - arrive) / 0.05) * exit(u),
      p: { radius: 0.56, hole: -0.2, bloom: 0 } });
  }

  const tip = (u: number) => path(head(u));
  fx.shape(ring, { name: 'cursor', dur, pos: tip, color: 'accent', color2: 'primary',
    size: u => radius * (2.42 + (calm ? 0 : 0.61 * Math.sin(Math.PI * head(u)))) * show(u),
    p: { radius: 0.54, width: 0.175, bloom: 0.12 }, glow: 0.28 });
  fx.shape(disc, { name: 'cursor', dur, pos: tip, color: 'accent', color2: 'core',
    size: u => 1.45 * radius * show(u), p: { radius: 0.56, hole: -0.2, bloom: 0.15 }, glow: 0.4 });
  fx.sound('sparkle', { at: dur * start, pitch: 0.82, volume: 0.16 });
  fx.sound('sparkle', { at: dur * (start + trace), pitch: 1.26, volume: 0.23 });
}

export default defineEffect({
  id: 'ambient.diffusion-graph', title: 'Rising diffusion graph', category: 'ambient',
  use: 'Play at the centre of a results panel to trace how adoption accelerates and then levels off.',
  find: {
    en: ['animated rising diffusion graph', 'diffusion curve', 'S curve', 'sigmoid growth chart', 'adoption over time', 'rising line graph', 'logistic growth'],
    zh: ['扩散曲线动画', '上升折线图', 'S形增长曲线', '采纳率曲线', '逻辑斯蒂增长'],
  },
  events: ['level.complete'], kind: 'glyph', objects: ['axes', 'ticks'],
  timing: 'once', duration: 2.8, extent: 2.7, extentMax: 3.55,
  params: {
    width: { default: 4.8, min: 3.5, max: 6.2, about: 'Width of the time axis in units.' },
    height: { default: 3.1, min: 1.9, max: 4.4, about: 'Height of the vertical scale in units.' },
    slope: { default: 10, min: 5, max: 17, about: 'Steepness of the rise between the two plateaus.' },
    midpoint: { default: 0.48, min: 0.31, max: 0.69, about: 'Fraction of the time axis where growth is fastest.' },
    trace: { default: 0.61, min: 0.35, max: 0.7, about: 'Fraction of the play spent tracing the line.' },
    stroke: { default: 0.112, min: 0.075, max: 0.16, about: 'Line thickness in units, also setting the weight of the axes.' },
    samples: { default: 5, min: 2, max: 8, about: 'Number of dots left at equal time intervals before the final reading.' },
    marker: { default: 0.18, min: 0.12, max: 0.23, about: 'Size of the tracking point and its sample dots in units.' },
  },
  variants: {
    earlySurge: { about: 'A sharp early climb with a long plateau for a rapid rollout.', params: { midpoint: 0.32, slope: 16, trace: 0.42, samples: 4 } },
    lateBloom: { about: 'A tall chart with a slow lead-in and a late surge for delayed adoption.', params: { midpoint: 0.67, slope: 13, height: 4.2, width: 4, trace: 0.7 } },
    sparkline: { about: 'A broad, low curve without axes for a results banner.', objects: false, params: { width: 5.4, height: 2.45, slope: 6, samples: 4, stroke: 0.16, marker: 0.23, trace: 0.4 } },
  },
  build, reduced: build,
});
