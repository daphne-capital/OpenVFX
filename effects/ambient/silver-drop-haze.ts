import type { Fx } from '../../core/types.ts';
import { defineEffect, keys } from '../../core/index.ts';
import { silverBead, silverVeil } from '../../shapes/silver-drop-haze.ts';

export default defineEffect({
  id: 'ambient.silver-drop-haze',
  title: 'Silver drops trailing through haze',
  category: 'ambient',
  use: 'Centre on a pocket of mist for a passing shower of liquid silver with fine curved tails.',
  find: {
    en: ['silver drops trailing through haze', 'quicksilver mist', 'liquid metal droplets', 'drifting silver beads', 'mercury streaks'],
    zh: ['银滴穿过薄雾', '水银拖尾', '雾中银珠', '液态金属水滴'],
  },
  events: ['spell.cast'],
  timing: 'once', duration: 1.8, extent: 2.35, extentMax: 3.15,
  kind: 'drops', objects: [],
  params: {
    count: { default: 5, min: 3, max: 6, about: 'Number of beads crossing the mist.' },
    dropSize: { default: 0.265, min: 0.15, max: 0.34, about: 'Radius of the largest bead.' },
    spread: { default: 1.15, min: 0.65, max: 1.55, about: 'Half height of the passing shower.' },
    travel: { default: 3.3, min: 2.2, max: 4.1, about: 'Distance each bead travels across the veil.' },
    tail: { default: 0.32, min: 0.14, max: 0.54, about: 'Fraction of the path held in each wake.' },
    shrink: { default: 0.32, min: 0.1, max: 0.92, about: 'How much size a bead loses as it flies.' },
    haze: { default: 1.85, min: 1.2, max: 2.4, about: 'Width of the wisps rolling behind the drops.' },
    curl: { default: 0.21, min: 0.06, max: 0.38, about: 'Depth of the ripples in the flight paths.' },
  },
  variants: {
    shrinkingTails: {
      about: 'Silver drops shrink to pinpoints as long tails stream behind them.',
      params: { shrink: 0.92, tail: 0.54, dropSize: 0.31, count: 5, haze: 1.2 },
    },
    moltenGold: {
      about: 'Heavy golden beads cross slowly in a narrow ribbon of amber steam.',
      colors: ['#ffbf44', '#ae4923', '#ffe396', '#fff4ca'], speed: 0.74,
      params: { count: 4, dropSize: 0.3, spread: 0.72, curl: 0.08 },
    },
    iceSpray: {
      about: 'A wide flurry of tiny ice blue drops with short wakes sweeps past.',
      colors: ['#a4faff', '#317baa', '#6486ff', '#e4ffff'], speed: 1.34,
      params: { count: 6, dropSize: 0.15, spread: 1.5, tail: 0.16, travel: 4 },
    },
  },
  build(fx) { shower(fx, false); },
  reduced(fx) { shower(fx, true); },
});

function shower(fx: Fx, calm: boolean) {
    const p = fx.p;
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const count = Math.min(6, Math.max(2, Math.round(p.count! * k)));
    const silver = (name: string) => fx.recoloured(name) ? 0 : 0.9;
    for (let j = 0; j < 3; j++) {
      const y = (j - 1) * p.spread! * 0.61;
      const swell = keys([0, 0], [0.25, 0.92], [0.56, 1], [0.78, 0.8], [1, 0]);
      fx.shape(silverVeil, {
        name: 'haze', at: j * 0.055, dur: 1.62, pos: [(j - 1) * 0.2, y],
        size: u => p.haze! * k * (flat ? swell(u) : 0.8 + 0.2 * swell(u)),
        rot: -0.3 + j * 0.17, color: 'secondary', color2: 'accent', glow: 0,
        alpha: u => flat ? 0.63 : 0.38 * swell(u),
        p: { silver: silver('haze') * 0.91, flow: calm ? 0.35 : 2.3 + j * 0.4 },
      });
    }
    for (let i = 0; i < count; i++) {
      const lane = (i * (count - 1) % count) / (count - 1) - 0.5;
      const phase = fx.rand.range(0, 1) * 6.28;
      const start = 0.05 + ((i * 0.618 + fx.rand.range(0, 1) * 0.11) % 1) * 0.52;
      const dur = 0.84 + fx.rand.range(0, 1) * 0.34;
      const r = p.dropSize! * k * (0.64 + 0.48 * fx.rand.range(0, 1));
      const track = (u: number) => (u - 0.5) * (calm ? 0.19 : 1) + (calm ? 0.28 * Math.cos(phase) : 0);
      const x = (u: number) => p.travel! * k * track(u);
      const y = (u: number) => k * (2 * lane * p.spread! - track(u) * 0.88 + p.curl! * Math.sin(phase + track(u) * 5));
      const form = keys([0, 0], [0.13, 1], [0.76, 1], [1, 0]);
      const size = (u: number) => r * form(u) * (1 - p.shrink! * u);
      fx.ribbon({
        name: 'tails', at: start, dur,
        path: (s, u) => {
          const t = u - Math.min(u, p.tail!) * (1 - s);
          return [x(t), y(t)];
        },
        width: u => size(u) * 0.83, taper: s => s * s * 0.8 + 0.2 * s,
        color: fx.recoloured('tails') ? ['secondary', 'accent', 'primary'] : ['secondary', 'accent', 'core'],
        glow: 0.16,
      });
      fx.shape(silverBead, {
        name: 'drops', at: start, dur, pos: u => [x(u), y(u)], size,
        rot: u => Math.atan2(y(u + 0.01) - y(u), x(u + 0.01) - x(u)),
        color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
        p: { silver: silver('drops') },
      });
    }
    fx.sound('whoosh', { volume: 0.24 });
}
