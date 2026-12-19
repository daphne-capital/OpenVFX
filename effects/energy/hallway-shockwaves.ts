import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';

const tau = 2 * Math.PI;

// Project the same cross-section at different depths. The four flats squeeze
// the advancing front against the walls before it curls around the corners.
function section(angle: number, roundness: number): number {
  const x = Math.abs(Math.cos(angle));
  const y = Math.abs(Math.sin(angle));
  return (x ** roundness + y ** roundness) ** (-1 / roundness);
}

function envelope(u: number): number {
  return Math.min(1, u * 9, (1 - u) * 4) ** 2;
}

function train(calm: boolean) {
  return (fx: Fx) => {
    const { count, radius, height, width, passage, roundness, streaks } = fx.p as Record<
      'count' | 'radius' | 'height' | 'width' | 'passage' | 'roundness' | 'streaks', number>;
    const n = Math.round(count);
    const weight = Math.sqrt(fx.intensity);
    const rise = 0.16 * radius;
    const duration = 0.82 + passage;
    const flat = fx.look.solid > 0;
    const rim = width * weight * (flat ? 1.1 : 1);
    const project = (x: number, y: number, z: number): [number, number] =>
      [radius * x * z, rise * (1 - z) + radius * height * y * z];

    const hallWeight = (u: number) => rim * Math.min(1, u * 22, (1 - u) * 3.5) ** 2;
    // Perspective seams on the ceiling and floor, tapering into the distance.
    for (const side of [-1, 1]) {
      for (const level of [-1, 1]) {
        fx.ribbon({ name: 'hall', dur: duration, segments: 1,
          path: s => project(side, level, 0.11 + 0.92 * s),
          width: u => hallWeight(u) * 0.57, taper: s => 0.28 + s * 0.72,
          color: 'secondary', glow: 0.22 });
      }
      for (const z of [0.24, 0.49, 0.85]) {
        fx.ribbon({ name: 'hall', dur: duration, segments: 1,
          path: s => project(side, -1 + 2 * s, z),
          width: u => hallWeight(u) * 0.51 * Math.sqrt(z), taper: () => 1,
          color: 'secondary', glow: 0.18 });
      }
    }

    for (let i = 0; i < n; i++) {
      const at = 0.82 * i / (n - 1);
      const phase = fx.rand.angle();
      const depth = (u: number) => calm ? 0.76 - 0.48 * i / (n - 1) - 0.05 * u
        : 0.095 + 0.91 * (1 - u) ** 1.7;
      const point = (s: number, u: number, lag: number): [number, number] => {
        const a = s * tau;
        const flutter = Math.sin(7 * a + phase + (calm ? 0 : 5 * u)) * 0.021
          + Math.sin(13 * a - phase) * 0.014;
        const z = (depth(u) + lag * (1 - u)) * section(a, roundness) * (1 + flutter);
        return project(Math.cos(a), Math.sin(a), z);
      };
      const thickness = (u: number) => rim * (0.28 + 0.86 * depth(u)) * envelope(u);
      fx.ribbon({ name: 'backwash', at, dur: passage, segments: 24,
        path: (s, u) => point(s, u, 0.105), width: u => thickness(u) * 0.6,
        taper: s => 0.62 + 0.38 * Math.cos(6 * tau * s + phase), color: 'accent', glow: 0.65 });
      fx.ribbon({ name: 'front', at, dur: passage, segments: 24,
        path: (s, u) => point(s, u, 0), width: thickness,
        taper: s => 1 + 0.16 * Math.cos(8 * tau * s + phase), color: 'primary', glow: 0.68 });
      fx.ribbon({ name: 'lip', at, dur: passage, segments: 24,
        path: (s, u) => point(s, u, -0.024), width: u => thickness(u) * 0.38,
        taper: s => 0.68 + 0.32 * Math.sin(4 * tau * s + phase), color: 'core', glow: 0.86 });

      // Flecks peel back along the same perspective rays as the shock.
      const marks = Math.max(3, Math.round(streaks * weight * (calm ? 0.45 : 1)));
      for (let j = 0; j < marks; j++) {
        const angle = (j + fx.rand.next()) / marks;
        const length = fx.rand.range(0.2, 0.44) * (calm ? 0.25 : 1);
        fx.ribbon({ name: 'streaks', at, dur: passage, segments: 1,
          path: (s, u) => point(angle, u, 0.055 + length * s * Math.min(1, 4 * u)),
          width: u => thickness(u) * 0.82, taper: s => 1 - s,
          color: ['accent', 'accent', 'secondary'], glow: 0.65 });
      }
      fx.sound('hit', { at, pitch: 0.68 + 0.06 * i, volume: 0.46 - 0.05 * i });
    }
    if (!calm) fx.feel({ shake: 0.1 });
  };
}

export default defineEffect({
  id: 'energy.hallway-shockwaves',
  title: 'Hallway shockwaves',
  category: 'energy',
  use: 'Place at the near opening of a corridor to send successive pressure waves racing away toward its far end.',
  find: {
    en: ['repeating shockwave down hall', 'pressure waves down a corridor', 'receding sonic boom rings', 'tunnel blast echoes'],
    zh: ['走廊连续冲击波', '沿通道远去的气浪', '隧道音爆回声', '走廊震荡波'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 2, extent: 3.15, extentMax: 4.2, elemental: true,
  kind: 'rings', objects: ['hall'],
  params: {
    count: { default: 3, min: 2, max: 5, about: 'Number of pressure fronts in the burst.' },
    radius: { default: 2.6, min: 1.8, max: 3.3, about: 'Half the width of the near end of the hall.' },
    height: { default: 0.81, min: 0.55, max: 1, about: 'Height of the passage relative to its width.' },
    width: { default: 0.19, min: 0.12, max: 0.27, about: 'Thickness of the pressure crest at the entrance.' },
    passage: { default: 1.02, min: 0.72, max: 1.16, about: 'Seconds for one front to reach the far end.' },
    roundness: { default: 3.8, min: 2, max: 7, about: 'How tightly the front fits into rectangular corners rather than a circular tunnel.' },
    streaks: { default: 11, min: 5, max: 16, about: 'Number of trailing pressure streaks per front.' },
  },
  variants: {
    subway: { about: 'A low tunnel carries a fast volley of tightly spaced shocks.', params: { count: 5, height: 0.56, passage: 0.76, roundness: 6.5 } },
    pipe: { about: 'Round blue ripples echo through an unlit pipe without visible wall seams.', colors: ['#3faaff', '#2958cd', '#62ffec'], params: { roundness: 2, height: 1, streaks: 6 }, parts: { hall: { off: true } } },
    concussion: { about: 'Two thick amber blast fronts lumber down a broad passage.', colors: ['#ff903b', '#c4382a', '#ffdc54'], params: { count: 2, width: 0.27, passage: 1.16, streaks: 16 }, speed: 0.8 },
    airBands: {
      about: 'Five pale bands of compressed air travel down a round tube.',
      colors: ['#b8e5ed', '#698fbc', '#79bfd6'], speed: 0.78, glow: 0.45,
      params: { count: 5, roundness: 2, height: 1, width: 0.24, passage: 1.16, streaks: 14 },
      parts: { hall: { off: true }, streaks: { size: 0.32 }, front: { size: 1.55 }, backwash: { off: true } },
    },
  },
  build: train(false),
  reduced: train(true),
});
