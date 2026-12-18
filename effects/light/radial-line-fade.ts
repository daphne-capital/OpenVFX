import { defineEffect, ease } from '../../core/index.ts';

// A rounded attack and a long, soft release; the same envelope erases flat paint by area.
function smooth(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

export default defineEffect({
  id: 'light.radial-line-fade',
  title: 'Fading radial pattern lines',
  category: 'light',
  use: 'Centre a fading rosette of alternating rays on a reward or a newly revealed badge, leaving the middle clear.',
  find: {
    en: ['fading radial pattern lines', 'sunburst line fade', 'graduated spokes', 'radiating lines around a reward', 'vanishing ray pattern'],
    zh: ['渐隐放射线图案', '放射状线条淡出', '太阳光芒纹', '奖励周围的光线'],
  },
  events: ['pickup.coin'],
  timing: 'once', duration: 1.1, extent: 2.2, extentMax: 3,
  kind: 'glyph', objects: [], elemental: true,
  params: {
    count: { default: 12, min: 6, max: 18, about: 'Number of long spokes, each paired with a shorter line.' },
    radius: { default: 2, min: 1.3, max: 2.8, about: 'Distance to the outer ends of the longest rays.' },
    opening: { default: 0.23, min: 0.13, max: 0.42, about: 'Share of the radius left clear around the subject.' },
    width: { default: 0.127, min: 0.09, max: 0.175, about: 'Stroke width as a share of half the radius.' },
    reach: { default: 0.64, min: 0.43, max: 0.87, about: 'How far the interleaved short strokes extend along the long ones.' },
    fade: { default: 0.31, min: 0.16, max: 0.52, about: 'Fraction of the drawing time before the lines start to dissolve.' },
    tip: { default: 0.1, min: 0.055, max: 0.17, about: 'Length of the diamond tips as a share of the open span.' },
  },
  variants: {
    compass: { about: 'Eight strong gold points frame a newly discovered location.', colors: ['#ffb323', '#dc5124', '#ffef92'], params: { count: 8, width: 0.135, tip: 0.16, reach: 0.47 } },
    fineHalo: { about: 'A wide opening and tightly spaced fine strokes surround a large portrait.', params: { count: 18, opening: 0.41, width: 0.09, reach: 0.83 }, parts: { tips: { off: true } }, speed: 0.79 },
    quickPing: { about: 'A compact violet six-point flick marks a quick pickup.', colors: ['#9944ef', '#5223bc', '#149bd5'], params: { count: 6, radius: 1.7, width: 0.16, opening: 0.16, fade: 0.23 }, speed: 1.45 },
  },
  build(fx) {
    const { count, radius, opening, width, reach, fade, tip } = fx.p;
    const n = Math.round(count);
    const r = radius * Math.sqrt(fx.intensity);
    const span = r * (1 - opening);
    const stroke = r * width * (0.5 + 0.14 * fx.look.solid);
    const step = 2 * Math.PI / n;
    const phase = fx.rand.range(0, step);
    const flat = fx.look.solid > 0;
    const retreat = flat ? 0.94 : 0.52;
    const dim = (u: number) => smooth((u - fade) / (1 - fade));
    const weight = (u: number) => smooth(u / 0.115) * (1 - dim(u));
    const alpha = (u: number) => flat ? 1 : weight(u);
    const line = (u: number) => stroke * Math.sqrt(weight(u));
    const end = r - span * (tip + 0.052);
    const base = r * opening;
    for (let i = 0; i < n; i++) {
      const angle = phase + step * i;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const sx = Math.cos(angle + step / 2), sy = Math.sin(angle + step / 2);
      const lag = (i % 2) * 0.055;
      fx.ribbon({
        name: 'spokes', at: lag, dur: 0.97, color: ['core', 'primary', 'secondary'],
        segments: 8, path: (s, u) => {
          const length = end - base;
          const erase = retreat * dim(u);
          const d = base + length * (erase + s * (1 - erase) * ease.outCubic(Math.min(1, u / 0.25)));
          return [dx * d, dy * d];
        },
        width: line, taper: s => 0.26 + 0.74 * Math.sin(Math.PI * s), alpha, glow: 0.48,
      });
      fx.ribbon({
        name: 'inlays', at: 0.07 + lag, dur: 0.75, color: ['secondary', 'accent', 'accent'],
        segments: 8, path: (s, u) => {
          const d = base + (end - base) * (0.125 + (reach - 0.125) * (s + (1 - s) * retreat * dim(u)));
          return [sx * d, sy * d];
        },
        width: u => line(u) * 0.79, taper: s => 0.18 + 0.82 * Math.sin(Math.PI * s), alpha, glow: 0.32,
      });
      fx.ribbon({
        name: 'tips', at: 0.13 + lag, dur: 0.83, color: ['primary', 'core', 'accent'],
        segments: 8, path: (s, u) => {
          const d = r + span * tip * ((s - 0.5) * Math.sqrt(weight(u)) - 0.5);
          return [dx * d, dy * d];
        },
        width: u => line(u) * 1.35, taper: s => 1 - Math.abs(2 * s - 1), alpha, glow: 0.52,
      });
    }
    fx.sound('sweep');
  },
});
