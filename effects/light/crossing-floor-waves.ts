import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';

type Params = 'reach' | 'depth' | 'waves' | 'width' | 'speed' | 'wake' | 'glint' | 'grass';

function weave(fx: Fx<Params>, calm: boolean) {
  const { reach, depth, waves, width, speed, wake, glint, grass } = fx.p;
  const close = { size: keys([0, 1], [0.55, 0]), alpha: keys([0, 1], [0.34, 1], [0.55, 0]) };
  const floor = { space: 'ground' as const, close };
  const start = fx.rand.next();
  const travel = (u: number) => start + (calm ? 0.045 * Math.sin(TAU * u) : u * Math.round(speed));
  const weight = width * Math.sqrt(fx.intensity) * (1.15 + 0.22 * fx.look.solid);
  const taper = (s: number) => Math.sqrt(Math.max(0, Math.sin(Math.PI * s)));
  const centre = (s: number, u: number) => depth * (0.42 * (2 * s - 1) + 0.18 * Math.sin(TAU * (s + travel(u))));
  const x = (s: number) => reach * (2 * s - 1);

  // Small fans of pointed blades mark the ground under the moving light.
  const tufts = Math.round(grass * Math.sqrt(fx.intensity));
  for (let i = 0; i < tufts; i++) {
    const s = 0.06 + 0.88 * (i + fx.rand.next()) / tufts;
    const y = depth * ((i % 2 ? 1 : -1) * (0.38 + fx.rand.next() * 1.18) + 0.38 * (s - 0.5)) - 0.28;
    const h = 0.39 + 0.42 * fx.rand.next();
    const lean = 0.58 * (fx.rand.next() - 0.5);
    for (const side of [-1, 0, 1]) {
      fx.ribbon({
        ...floor, name: 'grass', segments: 2, width: 0.17, taper: t => (1 - t) * (1 + t),
        path: (t, u) => [x(s) + h * t * t * (lean + side * 0.58 + 0.2 * Math.sin(TAU * (s - travel(u)))),
          y + h * t * (1 - 0.36 * Math.abs(side))],
        color: ['secondary', 'primary', 'accent'], glow: 0,
      });
    }
  }

  for (const side of [-1, 1]) {
    const path = (s: number, u: number, lag = 0): [number, number] => [
      x(s), centre(s, u) + side * depth * Math.sin(TAU * (waves * s - travel(u) + lag)),
    ];
    const band = { ...floor, segments: Math.ceil(16 * waves), taper };
    fx.ribbon({
      ...band, name: 'wake', path: (s, u) => path(s, u, wake), width: weight * 0.53,
      color: ['accent', 'secondary', 'primary'], glow: 0.5,
    });
    fx.ribbon({
      ...band, name: side === 1 ? 'crest' : 'trough', path: (s, u) => path(s, u),
      width: weight, color: side === 1 ? ['secondary', 'primary', 'primary', 'secondary']
        : ['primary', 'accent', 'accent', 'primary'], glow: 0.68,
    });
    fx.ribbon({
      ...band, name: 'filament', path: (s, u) => path(s, u), width: weight * 0.28,
      color: ['primary', 'core', 'core', 'accent'], glow: 0.95,
    });
  }

  // The two paths meet at half-period intervals. Pin each glint to its moving crossing.
  for (let i = 0; i < Math.ceil(2 * waves); i++) {
    const crossing = (u: number) => Math.min(1, ((travel(u) + 1) % 0.5 + i * 0.5) / waves);
    const peak = (u: number) => glint * Math.sqrt(fx.intensity) * Math.sin(Math.PI * crossing(u));
    for (const vertical of [false, true]) {
      fx.ribbon({
        ...floor, name: 'glints', segments: 4, width: u => peak(u) * 0.58,
        path(s, u) {
          const a = crossing(u);
          const d = (s * 2 - 1) * peak(u);
          return [x(a) + (vertical ? 0 : d), centre(a, u) + (vertical ? 1.36 * d : 0)];
        },
        taper: s => taper(s) ** 3, color: ['accent', 'core', 'accent'], glow: 1,
      });
    }
  }
  fx.sound('sweep', { pitch: 0.85 });
}

export default defineEffect({
  id: 'light.crossing-floor-waves',
  title: 'Crossing floor light waves',
  category: 'light',
  use: 'Place at the centre of a path or stage to send interwoven waves of light along the ground.',
  find: {
    en: ['crossing floor light waves', 'woven light ribbons', 'glowing ground wave', 'intersecting energy strands'],
    zh: ['地面交错光波', '编织光带', '流动光纹'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop',
  duration: 3,
  release: 0.5,
  extent: 3.5,
  extentMax: 4.8,
  elemental: true,
  kind: 'trail',
  objects: ['grass'],
  params: {
    reach: { default: 3.2, min: 2.5, max: 4.3, about: 'Half the distance lit along the floor.' },
    depth: { default: 1.04, min: 0.55, max: 1.42, about: 'How far each wave bends from the centre line.' },
    waves: { default: 1.85, min: 1.1, max: 2.7, about: 'Number of wave cycles along the path.' },
    width: { default: 0.25, min: 0.14, max: 0.36, about: 'Thickness of each luminous band.' },
    speed: { default: 2, min: 1, max: 3, about: 'Whole wavelengths carried past a point in three seconds.' },
    wake: { default: 0.075, min: 0.04, max: 0.15, about: 'Distance to the trailing thread in wavelengths.' },
    glint: { default: 0.47, min: 0.25, max: 0.64, about: 'Length of the rays where waves cross.' },
    grass: { default: 4, min: 0, max: 12, about: 'Number of grass tufts beneath the light, 0 for none.' },
  },
  variants: {
    meadow: {
      about: 'Bright gold and mint waves weave through tufts of green grass on an enchanted path.',
      params: { grass: 12, waves: 2.2, width: 0.21, speed: 1 },
      colors: ['#26e8cb', '#098477', '#ffac21', '#fffabc'],
      parts: { grass: { colors: ['#7dce4d', '#207849', '#daf863'] } },
    },
    tide: {
      about: 'Wide blue swells roll slowly over the floor of a flooded hall.',
      colors: ['#33afff', '#424adc', '#73f7ff'], params: { waves: 1.2, speed: 1, depth: 1.32, width: 0.35 },
      parts: { glints: { off: true }, grass: { off: true } },
    },
    timberGlow: {
      about: 'A faint amber wave drifts along the grain of floor timbers.',
      colors: ['#b7844e', '#734120', '#edbd81'], intensity: 0.64, glow: 0.7,
      params: { reach: 3.45, depth: 0.55, waves: 1.2, speed: 1, width: 0.34, grass: 0 },
      parts: { trough: { off: true }, filament: { off: true }, wake: { off: true }, glints: { off: true } },
    },
    rush: {
      about: 'A tight red and amber braid races along a boost lane.',
      colors: ['#ff4730', '#b22567', '#ffae1e'], params: { waves: 2.65, speed: 3, depth: 0.58, reach: 4.2, grass: 0 },
    },
  },
  build(fx) { weave(fx, false); },
  reduced(fx) { weave(fx, true); },
});
