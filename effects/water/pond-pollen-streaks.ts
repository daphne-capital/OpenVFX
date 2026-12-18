import { defineEffect } from '../../core/index.ts';

const tau = Math.PI * 2;
const close = {
  size: (u: number) => Math.pow(Math.max(0, 1 - u * 1.3), 2),
  alpha: (u: number) => Math.max(0, Math.min(1, 2 - 3 * u)),
};

// Each windrow rides a broad swell. The smaller travelling wave breaks its edge.
function stream(x: number, y: number, half: number, bend: number, drift: number, phase: number) {
  const frequency = 3.45 + 1.15 * Math.cos(phase);
  return (s: number, u: number): [number, number] => {
    const a = tau * u + phase;
    const t = 2 * s - 1;
    return [x + half * t + drift * Math.sin(a), y + bend * (
      0.6 * Math.sin(t * frequency - a) + 0.24 * Math.cos(t * 8 + a * 2) + 0.5 * Math.sin(a))];
  };
}

const band = { space: 'ground', head: 1, tail: 0, segments: 12, close } as const;

function fringe(s: number) {
  return Math.sin(Math.PI * s) ** 0.55 * (0.82 + 0.18 * Math.sin(s * 27));
}

export default defineEffect({
  id: 'water.pond-pollen-streaks',
  title: 'Yellow pollen streaks on a pond',
  category: 'water',
  use: 'Place on still pond water where a breeze gathers loose pollen into drifting yellow streaks.',
  find: {
    en: ['floating yellow streaks on pond', 'pollen slick on water', 'golden pollen windrows', 'yellow dust drifting on lake ripples'],
    zh: ['池塘水面漂浮的黄色条纹', '湖面花粉带', '随波漂动的金黄花粉', '水面花粉浮尘'],
  },
  events: ['ambient.dust'],
  timing: 'loop', duration: 6, release: 0.85,
  extent: 2.6, extentMax: 3.45,
  kind: 'reflect', objects: [],
  params: {
    count: { default: 6, min: 3, max: 9, about: 'Number of separate pollen bands on the water.' },
    length: { default: 1.52, min: 0.95, max: 2, about: 'Half length of the longest windrow.' },
    width: { default: 0.18, min: 0.09, max: 0.24, about: 'Thickness of the collected pollen.' },
    spread: { default: 1.16, min: 0.8, max: 1.65, about: 'Depth of the patch across the pond.' },
    drift: { default: 0.29, min: 0.07, max: 0.48, about: 'Sideways travel of each floating streak.' },
    bend: { default: 0.11, min: 0.04, max: 0.18, about: 'Height of the ripples bending the streaks.' },
    wake: { default: 0.12, min: 0.07, max: 0.18, about: 'Width of the water catching light along each streak.' },
  },
  variants: {
    backwater: { about: 'A few thick bands barely move in a sheltered inlet.', params: { count: 3, width: 0.2, drift: 0.09, bend: 0.045, spread: 0.83 }, speed: 0.65 },
    gust: { about: 'A gust pulls the pollen into many narrow, curling lines.', params: { count: 9, width: 0.095, spread: 1.6, drift: 0.46, bend: 0.16 }, speed: 1.45 },
    algae: { about: 'Short green rafts of algae collect on dark teal water.', colors: ['#c8ec54', '#14737e', '#e8ffc7'], params: { length: 1.03, width: 0.19, spread: 0.9, wake: 0.16 } },
  },
  build(fx) {
    const { count, length, width, spread, drift, bend, wake } = fx.p;
    const n = Math.round(count);
    const k = Math.sqrt(fx.intensity);
    for (let i = 0; i < n; i++) {
      const row = 2 * (i + fx.rand.range(-0.22, 0.22)) / (n - 1) - 1;
      const phase = fx.rand.angle();
      const x = 0.51 * Math.cos(2.45 * i + phase * 0.25);
      const y = row * spread;
      const half = length * (0.86 + 0.14 * Math.sin(phase) - 0.24 * row * row);
      const path = stream(x, y, half, bend, drift, phase);
      const w = width * k * (0.95 + 0.19 * Math.cos(phase));
      fx.ribbon({
        name: 'wake', ...band, path: stream(x, y - w * 0.62, half * 1.08, bend, drift, phase),
        width: wake * k * 1.4, taper: fringe, color: ['primary', 'secondary', 'primary'], glow: 0, close,
      });
      fx.ribbon({
        name: 'pollen', ...band, path, color: 'gold', glow: 0.08, close,
        width: u => w * (1 + 0.15 * Math.sin(tau * u * 2 + phase)), taper: fringe,
      });
      fx.ribbon({
        name: 'crest', ...band, path: stream(x, y + w * 0.29, half, bend, drift, phase),
        tail: u => 0.2 + 0.15 * Math.sin(phase + tau * u), head: u => 0.76 + 0.15 * Math.sin(phase + tau * u),
        color: 'core', width: w * 0.57, taper: s => Math.sin(Math.PI * s) ** 0.7, glow: 0.1,
      });
      fx.ribbon({
        name: 'flecks', ...band, path: stream(x + half * 0.56 * Math.cos(phase), y + w * 0.84, half * (0.32 + 0.1 * Math.sin(phase)), bend * 0.55, drift, phase),
        color: ['gold', 'gold', 'core'], width: w * 0.69, taper: s => Math.sin(5 * Math.PI * s) ** 2 * (0.75 + 0.25 * Math.sin(s * 17 + phase)), glow: 0,
      });
    }
    fx.sound('rain', { loop: true, volume: 0.12 });
  },
  reduced(fx) {
    const { count, length, width, spread, drift, bend, wake } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const n = Math.round(count);
    for (let i = 0; i < n; i++) {
      const row = 2 * (i + fx.rand.range(-0.22, 0.22)) / (n - 1) - 1;
      const phase = fx.rand.angle();
      const x = 0.51 * Math.cos(2.45 * i + phase * 0.25);
      const half = length * (0.86 + 0.14 * Math.sin(phase) - 0.24 * row * row);
      const path = stream(x, row * spread, half, bend * 0.28, drift * 0.15, phase);
      fx.ribbon({ name: 'wake', ...band, path, width: (width + wake) * k, taper: fringe, color: ['primary', 'secondary', 'primary'], glow: 0, close });
      fx.ribbon({ name: 'pollen', ...band, path, width: width * k, taper: fringe, color: 'gold', glow: 0, close });
      fx.ribbon({ name: 'crest', ...band, path, tail: 0.23, head: 0.63, width: width * k * 0.4, taper: fringe, color: 'core', glow: 0, close });
    }
    fx.sound('rain', { loop: true, volume: 0.12 });
  },
});
