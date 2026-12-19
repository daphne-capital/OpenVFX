import { defineEffect, ease } from '../../core/index.ts';
import { gustFir } from '../../shapes/snow-shedding-grove.ts';

const duration = 3.8;
const smooth = (x: number) => ease.smooth(Math.max(0, Math.min(1, x)));

export default defineEffect({
  id: 'ice.snow-shedding-grove',
  title: 'Trees swaying and shedding snow',
  category: 'ice',
  use: 'Place at the foot of a stand of firs when a gust shakes loose the snow on their branches.',
  find: {
    en: ['trees swaying shedding snow', 'wind shaking snow off trees', 'swaying winter firs', 'snow falling from branches', 'snowy forest gust'],
    zh: ['树木摇晃抖落积雪', '风吹松林落雪', '松枝洒雪', '冬日树林随风摇摆'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration,
  center: [0, 1.85], extent: 3.55, extentMax: 4.35,
  kind: 'jolt', objects: ['firs', 'snowcaps'],
  params: {
    height: { default: 4.4, min: 3.6, max: 5.1, about: 'Height of the tallest fir in units.' },
    spacing: { default: 1.65, min: 1.3, max: 1.98, about: 'Spacing between neighbouring trunks.' },
    width: { default: 0.53, min: 0.42, max: 0.63, about: 'Span of the lowest branches relative to tree height.' },
    bend: { default: 0.29, min: 0.13, max: 0.42, about: 'Sideways flex at the crown in half heights.' },
    lag: { default: 0.24, min: 0.09, max: 0.38, about: 'Seconds for the gust to pass from one tree to the next.' },
    depth: { default: 0.15, min: 0.09, max: 0.21, about: 'Thickness of snow on the boughs in half heights.' },
    count: { default: 15, min: 7, max: 26, about: 'Loose crystals shaken off each side of a tree.' },
    flake: { default: 0.078, min: 0.053, max: 0.106, about: 'Radius of a large snowflake in units.' },
    drift: { default: 1.1, min: 0.55, max: 1.55, about: 'Outward speed of powder leaving the branches.' },
  },
  variants: {
    squall: { about: 'A fast gust flings thick caps of snow from a tightly packed forest.', speed: 1.3,
      params: { spacing: 1.36, bend: 0.41, lag: 0.12, depth: 0.2, count: 25, drift: 1.52 } },
    moonlight: { about: 'A slow ripple of glittering frost crosses tall narrow firs at night.', speed: 0.82,
      colors: ['#416893', '#132944', '#94c8ed', '#f5ffff'], params: { height: 5, width: 0.43, lag: 0.36, flake: 0.06 } },
    saplings: { about: 'Low young evergreens shrug off a few soft clumps of fresh snow.',
      colors: ['#348e78', '#17474a', '#afe2e8', '#fffdf5'], params: { height: 3.6, width: 0.62, count: 8, flake: 0.1, bend: 0.19 } },
  },
  build(fx) {
    const { height, spacing, width, bend, lag, depth, count, flake, drift } = fx.p as Record<
      'height' | 'spacing' | 'width' | 'bend' | 'lag' | 'depth' | 'count' | 'flake' | 'drift', number>;
    const k = Math.sqrt(fx.intensity);
    const calm = fx.reduced ? 0.32 : 1;
    const appear = (u: number) => smooth(u / 0.085) * (1 - smooth((u - 0.83) / 0.155));
    // The nearer, taller tree occludes the inner branches of the two behind it.
    for (const index of [-1, 1, 0]) {
      const x = index * spacing * k;
      const radius = height * k / 1.8 * (index === 0 ? 1 : fx.rand.range(0.68, 0.82));
      const phase = fx.rand.angle();
      const start = 0.32 + lag * (index + 1) + fx.rand.range(-0.035, 0.035);
      const lean = fx.rand.range(-0.045, 0.045);
      const flex = (t: number) => {
        const s = Math.max(0, t - start);
        return lean + bend * calm * smooth(s / 0.32) * Math.sin(4.8 * s) * Math.exp(-0.97 * Math.max(0, s - 0.64));
      };
      const size = (u: number) => radius * appear(u);
      const y = index === 0 ? 0 : 0.14 * k;
      const pos = (u: number): [number, number] => [x, y + 0.92 * size(u)];
      const tree = { span: width, phase, bend: (u: number) => flex(u * duration) };
      fx.shape(gustFir, { name: 'firs', size, pos, dur: duration, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0, p: tree });
      const shed = (t: number) => (u: number) => (u * duration - t) / 0.65;
      fx.shape(gustFir, { name: 'snowcaps', size, pos, dur: duration, color: 'accent', color2: 'core', color3: 'primary', glow: 0,
        p: { ...tree, snow: 1, depth, right: shed(start + 0.32), left: shed(start + 0.97) } });

      // Release at each reversal, top to bottom, from the bent branch's actual position.
      for (const side of [1, -1]) {
        for (let i = 0; i < 4; i++) {
          const at = start + (side > 0 ? 0.32 : 0.97) + 0.104 * i + 0.065;
          const span = width * (0.49 + 0.17 * i) * (1 + 0.055 * Math.sin(phase + 2.6 * i + (side > 0 ? 1.7 : 0)));
          const h = 1.8 - 0.315 * i - (0.43 + 0.032 * i) * 0.87;
          const bx = x + radius * (flex(at) * (h / 1.8) ** 2 + side * span * 0.84);
          const by = y + radius * h;
          const dir = side > 0 ? 0 : Math.PI;
          const speed = k * drift * calm;
          const r = flake * k;
          fx.sprites({ name: 'powder', at, sprite: 'mote', count: count * fx.intensity / 4, emit: 0.09,
            from: { shape: 'disc', at: [bx, by], r: r * 1.3 }, dir, speed: [0.32 * speed, speed], spread: 1.3,
            gravity: 5.2 * k * calm, drag: 0.68, life: [0.55, 1.02], size: [0.55 * r, r],
            sizeOver: u => 1 - smooth((u - 0.54) / 0.46), color: ['core', 'core', 'accent'], glow: 0.18 });
          fx.sprites({ name: 'clumps', at, sprite: 'disc', count: 2 * fx.intensity, emit: 0.065, from: { shape: 'point', at: [bx, by] },
            dir, speed: [speed * 0.37, speed * 0.95], spread: 0.68, gravity: 7.2 * k * calm, life: [0.5, 0.79],
            size: [0.86 * r, 1.43 * r], aspect: [0.73, 1.22], rot: [-1.6, 1.6], sizeOver: u => 1 - smooth((u - 0.28) / 0.72),
            color: ['core', 'core', 'accent'], glow: 0.08 });
        }
      }
    }
    fx.sound('whoosh', { at: 0.29, volume: 0.32 });
    fx.sound('whoosh', { at: 0.94 + lag, volume: 0.16 });
  },
});
