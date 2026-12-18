import { defineEffect } from '../../core/index.ts';

const tau = 2 * Math.PI;
const duration = 1.25;
const clamp = (x: number) => Math.max(0, Math.min(x, 1));
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const release = (u: number) => smooth((0.915 - u) / 0.17);
const weight = (u: number) => smooth(u / 0.08) * release(u);

// The ends stay pinned. A narrow leading crest pulls a softer trough and a small aftershock behind it.
function line(span: number, sag: number, height: number, wavelength: number, travel: number, phase: number) {
  const front = (u: number) => -0.09 + 1.23 * u / travel;
  const bend = (s: number, u: number) => {
    const d = (s - front(u)) / wavelength;
    const packet = Math.exp(-(d * d) * (d > 0 ? 6 : 2.1));
    const pin = smooth((s - 0.056) / 0.115) * smooth((0.944 - s) / 0.115);
    return -4 * sag * s * (1 - s) + height * pin * (1 - 0.33 * s) * packet * Math.cos(tau * d + phase);
  };
  const point = (s: number, u: number, offset = 0): [number, number] => {
    const slope = (bend(s + 0.002, u) - bend(s - 0.002, u)) / (0.004 * span);
    const normal = offset / Math.sqrt(1 + slope * slope);
    return [(s - 0.5) * span - slope * normal, bend(s, u) + normal];
  };
  return { front, point };
}

export default defineEffect({
  id: 'impact.rope-tremor',
  title: 'Rope tremor',
  category: 'impact',
  use: 'Center on a rope between two anchors when a sudden tug sends a transverse wave from left to right.',
  find: {
    en: ['tremor rippling down rope', 'wave traveling along a rope', 'shaking tether', 'rope snap vibration', 'cable twang', 'pluck a cord'],
    zh: ['绳索震颤', '绳子上的行波', '绳索抖动', '绳波传播', '拉绳振动', '缆绳颤动'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration,
  extent: 2.55, extentMax: 3.15,
  kind: 'cord', objects: ['bindings'],
  params: {
    span: { default: 4.6, min: 3.6, max: 5.8, about: 'Distance between the two tied ends.' },
    gauge: { default: 0.19, min: 0.12, max: 0.25, about: 'Thickness of the twisted rope.' },
    height: { default: 0.86, min: 0.32, max: 1.15, about: 'Height of the first transverse kick.' },
    sag: { default: 0.26, min: 0.03, max: 0.55, about: 'Drop at the midpoint of the resting line.' },
    wavelength: { default: 0.39, min: 0.29, max: 0.6, about: 'Length of a complete wave as a fraction of the span.' },
    travel: { default: 0.83, min: 0.6, max: 0.98, about: 'Share of the play spent carrying the pulse to the far end.' },
    twists: { default: 13, min: 8, max: 19, about: 'Number of turns in each strand of the braid.' },
  },
  variants: {
    tightWire: { about: 'A quick, small shiver along a thin cable pulled tight.', speed: 1.25, params: { gauge: 0.125, sag: 0.035, height: 0.42, travel: 0.66, wavelength: 0.29, twists: 18 } },
    mooring: { about: 'A heavy slack hawser swings in a long, slow swell.', speed: 0.78, params: { gauge: 0.25, span: 5.6, sag: 0.52, wavelength: 0.56, height: 1.08, twists: 10 } },
    whipCrack: { about: 'A tall, sharp kink snaps along a short piece of cord.', params: { height: 1.13, span: 3.8, gauge: 0.15, travel: 0.61, wavelength: 0.33, twists: 8 } },
  },
  build(fx) {
    const { span, gauge, height, sag, wavelength, travel, twists } = fx.p as Record<'span' | 'gauge' | 'height' | 'sag' | 'wavelength' | 'travel' | 'twists', number>;
    const phase = fx.rand.range(-0.42, 0.42);
    const turn = fx.rand.range(0, tau);
    const force = Math.sqrt(fx.intensity);
    const { front, point } = line(span, sag, height * force, wavelength, travel, phase);
    const width = (u: number) => weight(u) * gauge;
    const strand = (s: number) => tau * twists * s + turn;
    fx.ribbon({ name: 'rope', dur: duration, segments: 120, head: 1, tail: 0, alpha: release,
      path: (s, u) => point(s, u), width, taper: () => 1, color: 'secondary' });
    for (const side of [-1, 1]) {
      fx.ribbon({ name: side > 0 ? 'braid' : 'twine', dur: duration, segments: 150, head: 1, tail: 0, alpha: release,
        path: (s, u) => point(s, u, side * width(u) * 0.23 * Math.sin(strand(s))),
        width: u => width(u) * 0.52, taper: s => 0.76 + 0.24 * side * Math.cos(strand(s)),
        color: side > 0 ? 'primary' : 'accent' });
    }
    for (const end of [0, 1]) {
      const sign = end === 0 ? 1 : -1;
      fx.ribbon({ name: 'bindings', dur: duration, segments: 10, head: 1, tail: 0, alpha: release,
        path: (s, u) => point(end + sign * s * 0.058, u), width: u => width(u) * 1.42,
        taper: s => 0.84 + 0.16 * Math.sin(Math.PI * s), color: 'secondary' });
      for (const band of [0.014, 0.039]) {
        fx.ribbon({ name: 'bindings', dur: duration, segments: 4, head: 1, tail: 0, alpha: release,
          path: (s, u) => point(end + sign * (band + 0.01 * s), u, (s - 0.5) * width(u) * 1.24),
          width: u => width(u) * 0.31, taper: () => 1, color: 'accent' });
      }
    }
    for (const side of [-1, 1]) {
      const crest = (u: number) => front(u) - wavelength * (phase / (tau + (side < 0 ? 0.65 : 1.45)) + (side < 0 ? 0.455 : 0));
      fx.ribbon({ name: 'motionLines', dur: duration, segments: 16, head: 1, tail: 0, alpha: release,
        path: (s, u) => {
          const c = clamp(crest(u));
          const [x, y] = point(c, u);
          return [x + (s - 0.5) * span * wavelength * 0.34, y + side * gauge * (0.84 + 0.42 * Math.sin(Math.PI * s))];
        },
        width: u => width(u) * 0.41 * smooth((crest(u) - 0.08) / 0.13) * smooth((0.93 - crest(u)) / 0.13),
        taper: s => Math.sin(Math.PI * s), color: 'core', glow: 0.28 });
    }
    fx.sound('hit', { volume: 0.38 });
  },
  reduced(fx) {
    const { span, gauge, height, sag, wavelength, twists } = fx.p as Record<'span' | 'gauge' | 'height' | 'sag' | 'wavelength' | 'twists', number>;
    const phase = fx.rand.range(-0.42, 0.42);
    const turn = fx.rand.range(0, tau);
    const { point } = line(span, sag, height * 0.32, wavelength, 1, phase);
    const width = (u: number) => weight(u) * gauge;
    fx.ribbon({ name: 'rope', dur: duration, segments: 100, head: 1, tail: 0, alpha: release,
      path: s => point(s, 0.51), width, taper: () => 1, color: 'secondary' });
    for (const side of [-1, 1]) {
      fx.ribbon({ name: side > 0 ? 'braid' : 'twine', dur: duration, segments: 150, head: 1, tail: 0, alpha: release,
        path: (s, u) => point(s, 0.51, side * width(u) * 0.23 * Math.sin(tau * twists * s + turn)),
        width: u => width(u) * 0.48, color: side > 0 ? 'primary' : 'accent' });
    }
    fx.sound('hit', { volume: 0.38 });
  },
});
