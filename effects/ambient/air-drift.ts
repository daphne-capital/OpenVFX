import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx, ShapeSpec } from '../../core/index.ts';
import { airDrift, airFolds } from '../../shapes/air-drift.ts';

type Controls = 'span' | 'height' | 'drift' | 'count' | 'strength' | 'curl' | 'cycles' | 'thickness';

function currents(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { span, height, drift, count, strength, curl, cycles, thickness } = fx.p as Record<Controls, number>;
    const folds = Math.round(count);
    const seed = fx.rand.angle();
    const power = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const motion = calm ? 0.13 : 1;
    const phase = (u: number) => seed + TAU * u * (calm ? 0 : Math.round(cycles));
    const offset = (u: number) => drift * motion * Math.sin(seed + TAU * u);
    const lift = (u: number) => height * 0.14 * motion * Math.sin(seed - TAU * u);
    const line = thickness * power * Math.min(1, Math.sqrt(5 / folds) * Math.sqrt(height));
    const substitute: ShapeSpec = {
      name: 'refraction', size: [span, height], pos: u => [offset(u), lift(u)],
      color: 'primary', color2: 'secondary', color3: 'accent',
      p: { phase, count: folds, strength, curl, width: 0.81 * line / Math.max(1, height) },
      alpha: flat ? 1 : 0.74, glow: flat ? 0 : 0.32,
      close: { size: keys([0, 1], [0.62, 0], [1, 0]) },
    };
    if (calm) {
      fx.shape(airFolds, substitute);
    } else {
      fx.post(airDrift, {
        name: 'refraction', anchored: true, fallback: { shape: airFolds, spec: substitute },
        p: { span, height, offset, lift, phase, curl, count: folds, strength: 0.125 * strength * power },
        close: { alpha: keys([0, 1], [0.76, 0]) },
      });
    }

    // Trace the two lips of a fold at slightly different depths. They also
    // describe the moving air on hosts without a picture to refract.
    const close = {
      size: flat ? keys([0, 1], [0.3, 0.6], [0.44, 0], [1, 0])
        : keys([0, 1], [0.38, 0.45], [0.65, 0], [1, 0]),
      alpha: flat ? keys([0, 1], [0.34, 1], [0.44, 0], [1, 0])
        : keys([0, 1], [0.25, 0.82], [0.65, 0], [1, 0]),
    };
    for (let i = 0; i < folds; i++) {
      const level = ((i + 0.5) / folds - 0.5) * 1.55;
      const reach = span * Math.sqrt(1 - level * level) * fx.rand.range(0.65, 0.93);
      const turn = fx.rand.angle();
      const weight = line * fx.rand.range(0.96, 1.22) * (flat ? 1.48 : 1.25);
      const bend = (t: number, u: number): [number, number] => {
        const a = phase(u);
        const x = (2 * t - 1) * reach + 0.16 * span * Math.sin(turn + a);
        const wave = 4.2 * x / span - a + 2.1 * level;
        const ripple = Math.sin(wave * 2 + turn - 2 * a) + 0.32 * Math.cos(wave * 4 + a);
        return [offset(u) + x, lift(u) + height * (level - 0.14 * curl * Math.sin(wave)
          + 0.048 * strength * ripple)];
      };
      const edge = (s: number) => Math.sin(Math.PI * s) ** 0.8;
      fx.ribbon({
        name: 'folds', segments: 40, path: bend, close,
        width: u => weight * (1 + 0.24 * Math.sin(turn + phase(u))),
        taper: s => edge(s) * (0.68 + 0.32 * Math.sin(turn + s * TAU * 2)),
        color: ['secondary', 'primary', 'accent', 'primary', 'secondary'],
        alpha: flat ? 1 : 0.59, glow: flat ? 0 : 0.26,
      });
      fx.ribbon({
        name: 'echoes', segments: 20, close,
        path: (s, u) => {
          const t = 0.28 + 0.44 * s + 0.24 * Math.sin(turn - phase(u));
          const [x, y] = bend(t, u);
          return [x, y + (i % 2 ? 1 : -1) * weight * (0.92 + 0.5 * edge(s))];
        },
        width: weight * 0.6, taper: edge, color: ['primary', 'secondary', 'accent'],
        alpha: flat ? 1 : 0.46, glow: flat ? 0 : 0.22,
      });
    }
    fx.sound('rain', { loop: true, volume: 0.08, pitch: 0.74 });
  };
}

export default defineEffect({
  id: 'ambient.air-drift', title: 'Trembling air drift', category: 'ambient', kind: 'shimmer', objects: [],
  use: 'Place in open air to send a drifting pocket of fine distortion across the view, then stop to let it settle.',
  find: {
    en: ['trembling air distortion drifts', 'floating heat shimmer', 'wavering air', 'drifting refraction', 'air quiver', 'midair mirage'],
    zh: ['空气颤动', '漂移的空气扭曲', '空气折射', '悬空热浪', '微微抖动的气流'],
  },
  events: ['ambient.dust'], needs: ['scene-image'], elemental: true,
  timing: 'loop', duration: 3, attack: 0.18, release: 0.68, extent: 2.05, extentMax: 3.05,
  params: {
    span: { default: 1.5, min: 0.85, max: 2.1, about: 'Half-width of the drifting pocket.' },
    height: { default: 1.05, min: 0.65, max: 1.55, about: 'Vertical reach of the air on either side of its centre.' },
    drift: { default: 0.38, min: 0.08, max: 0.68, about: 'Sideways travel from the centre of the current.' },
    count: { default: 5, min: 3, max: 8, about: 'Number of separate folds across the pocket.' },
    strength: { default: 1, min: 0.3, max: 1.65, about: 'How far the fine tremor displaces the picture and its reflected edges.' },
    curl: { default: 1, min: 0.35, max: 1.5, about: 'Bend of the slow wave carrying the finer ripples.' },
    cycles: { default: 2, min: 1, max: 4, about: 'Whole swells passing through in three seconds.' },
    thickness: { default: 0.083, min: 0.052, max: 0.13, about: 'Width of the highlights along a refracted edge.' },
  },
  variants: {
    stillAir: { about: 'A sparse, shallow tremor for almost still air.', params: { count: 3, drift: 0.1, curl: 0.45, strength: 0.45, cycles: 1 } },
    crosswind: { about: 'A broad, low ripple sliding quickly across an open space.', params: { span: 2.1, height: 0.72, drift: 0.65, cycles: 3, count: 4 } },
    turbulent: { about: 'A tall pocket of tightly folded, strongly refracting air.', params: { span: 1.12, height: 1.52, count: 8, curl: 1.36, strength: 1.5, cycles: 4 } },
  },
  build: currents(false),
  reduced: currents(true),
});
