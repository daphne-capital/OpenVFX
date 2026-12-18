import { defineEffect } from '../../core/index.ts';
import type { ShapeSpec } from '../../core/types.ts';
import { benchSlats } from '../../shapes/bench-wave.ts';

function reflections(rows: number, span: number, gap: number, breadth: number, delay: number,
  stagger: number, rake: number, intensity: number, phase: number, calm: boolean): ShapeSpec[] {
  const layers: ShapeSpec[] = [];
  const n = Math.round(rows);
  const k = Math.sqrt(intensity);
  const reveal = (u: number) => calm ? Math.min(1, u * 6, (1 - u) * 5) : u;
  for (let i = 0; i < n; i++) {
    const depth = i / (n - 1);
    const perspective = 0.82 + 0.18 * depth;
    const shift = (depth - 0.5) * stagger;
    const lag = depth * delay;
    const row = {
      dur: 1.96,
      pos: [shift * k, ((n - 1) / 2 - i) * gap * k] as const,
      // Leave room for the soft reflection beyond the ends of the boards.
      size: [1.16 * span * k * perspective, 0.71 * 1.24 * k * perspective] as const,
    };
    const front = (u: number) => {
      const t = (u - 0.075 - lag) / (0.78 - delay);
      return calm ? 0.15 * Math.sin(3.14 * u + phase) : 2.46 * (t - 0.5) + 0.04 * Math.sin(phase + 5 * t);
    };
    const power = (u: number) => calm ? Math.sin(Math.PI * u) ** 2 : Math.min(1, u * 6, (1 - u) * 6);
    const shutter = { reveal, rake, still: calm ? 1 : 0, lag };
    const band = { ...shutter, front, power, breadth: breadth * (calm ? 1.8 : 1) };
    layers.push(
      { ...row, name: 'benches', color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
        p: shutter },
      { ...row, name: 'wash', color: 'primary', color2: 'accent', glow: 0.38,
        p: { ...band, layer: 1 } },
      { ...row, name: 'reflections', color: 'core', color2: 'primary', glow: 0.56,
        p: { ...band, layer: 2 } },
    );
  }
  return layers;
}

export default defineEffect({
  id: 'light.bench-wave',
  title: 'Faint light wave across benches',
  category: 'light',
  use: 'Place at the centre of a seating area as a passing light catches the backs and lips of successive benches.',
  find: {
    en: ['faint light wave across benches', 'soft light sweeping over rows of seats', 'glimmer along pews', 'passing reflection on bench slats'],
    zh: ['微弱光波扫过长椅', '座椅间流动的微光', '长凳上的反光', '掠过教堂长椅的光'],
  },
  events: ['spell.cast'],
  timing: 'once', duration: 2.08, extent: 3.08, extentMax: 3.91,
  kind: 'sweep', objects: ['benches'],
  params: {
    rows: { default: 3, min: 2, max: 4, about: 'Number of parallel benches catching the wave.' },
    span: { default: 2.42, min: 1.74, max: 3, about: 'Half length of the closest row including the light spill.' },
    gap: { default: 1.34, min: 1.2, max: 1.72, about: 'Distance from one seat to the next.' },
    breadth: { default: 0.43, min: 0.22, max: 0.75, about: 'Width of the illuminated section on each slat.' },
    delay: { default: 0.17, min: 0.04, max: 0.32, about: 'Fraction of the sweep between the first and last row starting.' },
    stagger: { default: 0.54, min: -0.85, max: 0.85, about: 'Sideways offset of the front row from the rear one.' },
    rake: { default: 0.18, min: -0.24, max: 0.24, about: 'Slope of the seating across the view.' },
  },
  variants: {
    chapel: { about: 'A slow warm gleam along four long ranks of pews.', speed: 0.73, colors: ['#ffce77', '#805036', '#f4ac61'], params: { rows: 4, span: 2.94, delay: 0.29, stagger: 0.1 } },
    moonlit: { about: 'A cloud parts over a pair of short garden benches.', colors: ['#92d8ff', '#365095', '#ad9cff'], params: { rows: 2, span: 1.94, gap: 1.65, breadth: 0.73, rake: -0.18 } },
    aisle: { about: 'A quick narrow glint cuts diagonally through staggered seats.', speed: 1.35, params: { stagger: -0.84, breadth: 0.23, delay: 0.31, gap: 1.51, rake: -0.22 } },
  },
  build(fx) {
    const { rows, span, gap, breadth, delay, stagger, rake } = fx.p;
    for (const layer of reflections(rows, span, gap, breadth, delay, stagger, rake, fx.intensity, fx.rand.angle(), false)) {
      fx.shape(benchSlats, layer);
    }
    fx.sound('sweep', { at: 0.17, volume: 0.18, pitch: 0.86 });
  },
  reduced(fx) {
    const { rows, span, gap, breadth, delay, stagger, rake } = fx.p;
    for (const layer of reflections(rows, span, gap, breadth, delay, stagger, rake, fx.intensity, fx.rand.angle(), true)) {
      fx.shape(benchSlats, layer);
    }
    fx.sound('sweep', { at: 0.17, volume: 0.18, pitch: 0.86 });
  },
});
