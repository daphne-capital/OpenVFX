import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';

const turn = 2 * Math.PI;
const close = { size: (u: number) => Math.max(0, 1 - u / 0.58) ** 2, alpha: (u: number) => Math.max(0, 1 - (u / 0.58) ** 2) };
const untie = { size: (u: number) => Math.max(0, 1 - u / 0.72), alpha: (u: number) => Math.max(0, 1 - (u / 0.72) ** 2) };

export default defineEffect({
  id: 'ambient.pool-flags',
  title: 'Overhead pool flags',
  category: 'ambient',
  use: 'Place the midpoint of the two tie points above the swimming lanes to hang a gently breathing arc of backstroke flags.',
  find: {
    en: ['overhead pool flags breathing arc', 'swimming pool backstroke pennants', 'swaying triangular bunting', 'sagging swim lane flag line'],
    zh: ['泳池上方起伏的三角旗', '仰泳标志旗', '泳道上方的彩旗绳', '缓缓摆动的三角彩旗'],
  },
  events: ['level.start'],
  timing: 'loop', duration: 4, release: 0.45,
  extent: 3.55, extentMax: 4.45, center: [0, -0.95],
  kind: 'cord', objects: ['pennants', 'hems'],
  params: {
    count: { default: 7, min: 5, max: 11, about: 'Number of triangular flags threaded onto the cord.' },
    span: { default: 6.6, min: 5, max: 8.4, about: 'Distance between the two fixed ends.' },
    slack: { default: 0.95, min: 0.42, max: 1.45, about: 'Resting drop of the middle below the two ties.' },
    breath: { default: 0.32, min: 0.08, max: 0.62, about: 'Share of the sag lifted and released on each breath.' },
    length: { default: 1.02, min: 0.62, max: 1.38, about: 'Length from each folded hem to its free tip.' },
    width: { default: 0.85, min: 0.58, max: 0.94, about: 'Share of each space covered by fabric.' },
    thickness: { default: 0.058, min: 0.035, max: 0.11, about: 'Thickness of the suspended line.' },
    flutter: { default: 0.13, min: 0.03, max: 0.26, about: 'Sideways curl of each loose tip in the passing breeze.' },
    waves: { default: 2, min: 1, max: 4, about: 'Number of ripples passing along the hems during one breath.' },
  },
  variants: {
    raceDay: { about: 'A taut row of short red and white lane markers for a swim meet.', colors: ['#ed3446', '#f5fbff', '#204196'], params: { count: 11, slack: 0.45, breath: 0.12, length: 0.74 } },
    lazyAfternoon: { about: 'Five long warm pennants hang low and drift slowly over a quiet pool.', colors: ['#ff9e3c', '#f44361', '#f9d864'], speed: 0.67, params: { count: 5, slack: 1.35, length: 1.28, waves: 1 } },
    crossBreeze: { about: 'A close string of narrow flags flicks in a brisk gust.', speed: 1.24, params: { count: 9, span: 5.4, width: 0.68, waves: 3, flutter: 0.25, breath: 0.55 } },
  },
  build: makeLine(1),
  reduced: makeLine(0.12),
});

function makeLine(amplitude: number) {
  return function build(fx: Fx) {
    const { count, span, slack, breath, length, width, thickness, flutter, waves } = fx.p as Record<
      'count' | 'span' | 'slack' | 'breath' | 'length' | 'width' | 'thickness' | 'flutter' | 'waves', number>;
    const n = Math.round(count);
    const pitch = span / (n + 0.45);
    const phase = fx.rand.angle();
    const motion = amplitude * Math.min(1.25, Math.sqrt(fx.intensity));
    const drop = (u: number) => slack * (1 - motion * breath * Math.cos(turn * u + phase));
    const height = (x: number, u: number) => -drop(u) * (1 - 4 * x * x / (span * span));
    const cord = (s: number, u: number): [number, number] => {
      const x = (s - 0.5) * span;
      return [x, height(x, u)];
    };
    const line = thickness * (1 + 0.18 * fx.look.theme.pixel);
    fx.ribbon({ name: 'cord', path: cord, width: line * 1.95, taper: () => 1, color: 'secondary', head: 1, tail: 0, alpha: 1, close: untie });
    const cloth = ['primary', 'accent', 'secondary'] as const;
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * pitch;
      const shift = phase - i * 0.79 + 0.32 * fx.rand.next();
      const curl = (u: number) => motion * flutter * Math.sin(turn * Math.round(waves) * u + shift);
      const point = (s: number, u: number): [number, number] => {
        const slope = 8 * drop(u) * x / (span * span);
        const depth = length * s / Math.hypot(1, slope);
        return [x + depth * (slope * (1 - 0.48 * s) + s * curl(u)), height(x, u) - depth];
      };
      fx.ribbon({ name: 'pennants', path: point, width: pitch * width, taper: s => 1 - s,
        color: cloth[i % 3]!, head: 1, tail: 0, alpha: 1, close });
      fx.ribbon({ name: 'hems', path: point, width: pitch * width, taper: s => 1 - s,
        color: 'core', head: 0.315, tail: 0.19, alpha: 1, segments: 3, close });
    }
    fx.ribbon({ name: 'cord', path: cord, width: line * 0.86, taper: () => 1, color: 'core', head: 1, tail: 0, alpha: 1, close: untie });
    fx.sound('hit', { volume: 0.045 });
  };
}
