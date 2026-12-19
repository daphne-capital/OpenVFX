import { defineEffect, keys, TAU, type Fx } from '../../core/index.ts';

type Controls = 'span' | 'height' | 'stays' | 'gauge' | 'swing' | 'beats' | 'gusts' | 'reach';
const period = 4;

function build(fx: Fx<Controls>) {
  const { span, height, stays, gauge, swing, beats, gusts, reach } = fx.p as Record<Controls, number>;
  const half = span / 2;
  const deck = -1.05;
  const count = Math.round(stays);
  const calm = fx.reduced;
  const strength = Math.sqrt(fx.intensity);
  const phase = fx.rand.range(0, TAU);
  const stroke = { dur: period, head: 1, tail: 0, taper: () => 1, segments: 4, glow: 0,
    close: { size: keys([0, 1], [0.22, 0.86], [0.76, 0], [1, 0]),
      alpha: keys([0, 1], [0.45, 1], [0.76, 0], [1, 0]) } };

  // The wind moves across the span behind the cables. Retract each wisp before wrapping it.
  const streams = Math.max(1, Math.round(gusts * strength));
  for (let i = 0; i < streams; i++) {
    const offset = (i + fx.rand.range(0.1, 0.9)) / streams;
    const level = deck + height * (0.38 + 0.81 * ((i * 0.618 + phase / TAU) % 1));
    const length = reach * fx.rand.range(0.68, 1.15);
    const drift = (u: number) => (offset + u * (calm ? 1 : 3)) % 1;
    fx.ribbon({ ...stroke, name: 'gusts', segments: 10, color: ['secondary', 'accent', 'core'],
      width: u => 0.135 * strength * Math.sin(Math.PI * drift(u)) ** 1.25,
      taper: s => Math.sin(Math.PI * s) ** 0.7,
      path: (s, u) => {
        const x = (span - length) * (drift(u) - 0.5) + length * (s - 0.5);
        return [x, level + 0.09 * Math.sin(2 * x + i + 3 * s) + 0.055 * x];
      } });
  }

  for (const side of [-1, 1]) {
    for (let i = 0; i < count; i++) {
      const f = i / (count - 1);
      const run = half * (0.28 + 0.65 * f);
      const rise = height * (0.54 + 0.44 * f);
      const hyp = Math.hypot(run, rise);
      const angle = phase + 0.87 * i + 1.4 * side + fx.rand.range(-0.24, 0.24);
      const cycles = calm ? 1 : Math.round(beats) + count - 1 - i;
      // Dense fans have less clearance between stays than a wide three-cable span.
      const clearance = Math.min(1, Math.hypot(half * 0.65, height * 0.44) / ((count - 1) * 0.79));
      const amplitude = swing * strength * clearance * (0.54 + 0.46 * f) * (calm ? 0.16 : 1);
      // A pair of standing modes and a passing gust share exactly the same fixed sockets.
      const cable = (s: number, u: number): [number, number] => {
        const t = TAU * u;
        const pulse = 0.76 + 0.24 * Math.cos(t - side * run * s + phase);
        const wave = Math.sin(cycles * t + angle) * Math.sin(TAU * s)
          + 0.45 * Math.sin((cycles + 1) * t - angle) * Math.sin(3 * Math.PI * s);
        const d = amplitude * pulse * wave - 0.046 * Math.sin(Math.PI * s);
        return [side * (s * run + d * rise / hyp), deck + rise * (1 - s) + d * run / hyp];
      };
      const width = gauge * (1 + 0.22 * f + 0.14 * fx.look.solid);
      fx.ribbon({ ...stroke, name: 'stays', segments: 20, path: cable, width,
        color: i % 2 ? 'accent' : 'primary' });
      fx.ribbon({ ...stroke, name: 'sockets', path: cable, tail: 1 - 0.23 / hyp, width: width * 1.85,
        color: ['secondary', 'accent', 'secondary'] });
    }
    // The two legs flare below the cable saddle, straddling the rigid road girder.
    fx.ribbon({ ...stroke, name: 'tower', width: 0.19, color: 'secondary',
      path: s => [side * (0.055 + 0.31 * s * s), deck + height * 0.55 * (1 - s) - 0.53 * s] });
    fx.ribbon({ ...stroke, name: 'tower', width: 0.067, color: 'accent',
      path: s => [side * (0.103 + 0.31 * s * s), deck + height * 0.55 * (1 - s) - 0.53 * s] });
  }
  fx.ribbon({ ...stroke, name: 'tower', width: 0.27, color: 'secondary',
    path: s => [0, deck + height * (0.5 + 0.54 * s)] });
  fx.ribbon({ ...stroke, name: 'tower', width: 0.095, color: 'accent',
    path: s => [-0.06, deck + height * (0.51 + 0.53 * s)] });
  fx.ribbon({ ...stroke, name: 'deck', width: 0.23, color: 'secondary',
    path: s => [span * (s - 0.5), deck - 0.1] });
  fx.ribbon({ ...stroke, name: 'deck', width: 0.085, color: 'primary',
    path: s => [span * (s - 0.5), deck + 0.015] });
  // Reflected light follows the wind without shifting the load-bearing structure.
  const shimmer = (u: number) => Math.sin(TAU * u + phase) * (calm ? 0.08 : 0.33);
  fx.ribbon({ ...stroke, name: 'tower', width: 0.073, color: 'core', taper: s => Math.sin(Math.PI * s),
    path: (s, u) => [-0.06, deck + height * (0.67 + 0.2 * s + 0.48 * shimmer(u))] });
  fx.ribbon({ ...stroke, name: 'deck', width: 0.075, color: 'core', taper: s => Math.sin(Math.PI * s),
    path: (s, u) => [span * (0.28 * (s - 0.5) + shimmer(u + 0.25)), deck + 0.015] });
  fx.sound('whoosh', { loop: true, volume: 0.2 });
}

export default defineEffect({
  id: 'wind.bridge-cable-flutter', title: 'Bridge cables vibrating in wind', category: 'wind',
  use: 'Centre on a bridge pylon just above the deck when a crosswind sets the stays humming, then stop as the wind drops.',
  find: {
    en: ['bridge cables vibrating in wind', 'cable stayed bridge', 'bridge stay flutter', 'wind driven cable oscillation', 'galloping cables', 'bridge wire resonance'],
    zh: ['桥梁拉索风振', '斜拉桥', '桥索在风中颤动', '拉索振动', '钢缆共振', '横风吹动桥索'],
  },
  events: ['weather.storm'], timing: 'loop', duration: period, release: 0.55,
  extent: 3.2, extentMax: 3.95, kind: 'cord', objects: ['deck', 'tower', 'sockets'],
  params: {
    span: { default: 6, min: 4.8, max: 7.5, about: 'Length of the road girder between the two ends.' },
    height: { default: 3, min: 2.4, max: 3.8, about: 'Height of the upper saddle above the road.' },
    stays: { default: 4, min: 3, max: 6, about: 'Number of cables in each fan, rounded to a whole number.' },
    gauge: { default: 0.09, min: 0.06, max: 0.13, about: 'Thickness of the cables and their anchor sleeves.' },
    swing: { default: 0.21, min: 0.055, max: 0.34, about: 'Sideways excursion of the longest stay in a gust.' },
    beats: { default: 7, min: 3, max: 10, about: 'Whole oscillations of the longest cable in four seconds.' },
    gusts: { default: 6, min: 2, max: 10, about: 'Number of wind strokes crossing the tower at normal intensity.' },
    reach: { default: 1.5, min: 0.75, max: 2.4, about: 'Length of an individual gust across the span.' },
  },
  variants: {
    gale: { about: 'Hard gusts drive broad, fast ripples through three heavy stays per side.',
      params: { stays: 3, swing: 0.34, beats: 9, gauge: 0.13, gusts: 10, reach: 2.3 } },
    harp: { about: 'A high pylon carries a dense fan of fine, tightly tensioned wires.',
      params: { height: 3.8, stays: 6, gauge: 0.066, swing: 0.09, span: 7.4 } },
    breeze: { about: 'A short low crossing shivers gently in an occasional puff of air.',
      params: { span: 4.8, height: 2.4, swing: 0.07, beats: 3, gusts: 2, reach: 0.9 }, speed: 0.8 },
  },
  build, reduced: build,
});
