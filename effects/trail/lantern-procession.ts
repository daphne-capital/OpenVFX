import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { processionLamp, processionLight } from '../../shapes/trail-lantern-procession.ts';

function build(calm: boolean) {
  return function build(fx: Fx) {
    const { count, span, bend, radius, sway, trailWidth, halo, pace } = fx.p as Record<'count' | 'span' | 'bend' | 'radius' | 'sway' | 'trailWidth' | 'halo' | 'pace', number>;
    const number = Math.round(count);
    const power = Math.sqrt(fx.intensity);
    const phase = fx.rand.next();
    // Make room for the collars at the narrowest spacing on a crowded route.
    const spacing = Math.min(1, (2 * span * (1 - Math.abs(pace))) / (number * 1.43 * radius));
    const lampSize = radius * Math.pow(spacing, 0.78);
    const close = { size: keys([0, 1], [0.25, 0.88], [0.78, 0]) };
    const path = (s: number): [number, number] => [
      (2 * s - 1) * span,
      bend * (1.18 * (2 * s - 1) + Math.sin(TAU * s)),
    ];
    const taper = (s: number) => Math.sin(Math.PI * s) ** 0.65;
    fx.ribbon({
      name: 'wake', dur: fx.duration, path, head: 1, tail: 0, taper,
      width: u => trailWidth * power * (1 + (calm ? 0.06 : 0.26) * Math.sin(2 * TAU * u)),
      color: ['secondary', 'accent', 'primary', 'accent'], segments: 56, glow: 0.48,
      close: { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.32, 1], [0.52, 0]) },
    });

    for (let i = 0; i < number; i++) {
      const offset = (i + phase) / number;
      const angle = fx.rand.angle();
      const scale = fx.rand.range(0.91, 1.08);
      // Ease the passage through the two turns without changing the loop period.
      const travel = (u: number) => {
        const t = calm ? (i + 0.5) / number : (offset + u) % 1;
        return t - pace * Math.sin(2 * TAU * t) / (2 * TAU);
      };
      const swing = (u: number) => Math.sin(angle + TAU * u * (calm ? 1 : 3)) * sway * (calm ? 0.12 : 1);
      const pos = (u: number): [number, number] => {
        const [x, y] = path(travel(u));
        return [x, y + 0.38 * swing(u)];
      };
      const size = (u: number) => {
        const t = travel(u);
        const edge = Math.min(1, Math.min(t, 1 - t) * number * 1.4);
        return lampSize * scale * power * (0.79 + 0.27 * t) * edge * edge * (3 - 2 * edge);
      };
      const flicker = (u: number) => 0.84 + (calm ? 0.04 : 0.15) * Math.cos(angle + TAU * u * 4);
      fx.shape(processionLight, {
        name: 'radiance', pos, dur: fx.duration, size: u => size(u) * halo * (0.8 + 0.25 * flicker(u)),
        color: 'accent', color2: 'primary', alpha: fx.look.solid > 0 ? 1 : 0.42, glow: 0.5, close,
      });
      fx.shape(processionLamp, {
        name: 'lanterns', pos, dur: fx.duration, size, rot: swing, color: 'primary', color2: 'secondary',
        color3: i % 2 === 0 ? 'core' : 'accent', p: { flicker, swing: u => -0.65 * swing(u) }, close,
      });
    }
    fx.sound('sparkle', { volume: 0.28, pitch: 0.86 });
    fx.sound('rise', { at: 0.16, volume: 0.16, pitch: 0.78 });
  };
}

export default defineEffect({
  id: 'trail.lantern-procession',
  title: 'Lantern procession',
  category: 'trail',
  use: 'Place at the centre of a winding festival route to guide the player with a procession of swaying paper lanterns.',
  find: {
    en: ['curved trail of moving lanterns', 'paper lantern procession', 'winding string of floating lights', 'festival lantern parade'],
    zh: ['沿曲线移动的灯笼', '纸灯笼巡游', '蜿蜒的灯笼光轨', '花灯引路'],
  },
  events: ['checkpoint', 'spawn'],
  timing: 'loop', duration: 6, release: 0.58,
  extent: 3.15, extentMax: 4.25,
  kind: 'lamprow', objects: ['lanterns'], elemental: true,
  params: {
    count: { default: 6, min: 4, max: 7, about: 'Number of lanterns circulating on the route.' },
    span: { default: 2.75, min: 2.25, max: 3.5, about: 'Half the distance between the two ends of the route.' },
    bend: { default: 1.05, min: 0.48, max: 1.65, about: 'Height of the sweeping double bend.' },
    radius: { default: 0.49, min: 0.29, max: 0.56, about: 'Half the height of a lantern including its handle and tassel.' },
    sway: { default: 0.19, min: 0.05, max: 0.36, about: 'Swing of each lantern and the loose silk below it in radians.' },
    trailWidth: { default: 0.088, min: 0.034, max: 0.145, about: 'Width of the luminous thread between the lights.' },
    halo: { default: 1.68, min: 1.25, max: 2.1, about: 'Reach of each pool of light relative to the lantern.' },
    pace: { default: 0.18, min: -0.28, max: 0.38, about: 'How much the lanterns accelerate into the bends rather than between them.' },
  },
  variants: {
    festival: { about: 'A close parade of vermilion lanterns with golden centres for a festival street.', colors: ['#ff4926', '#9a1736', '#ffc23d', '#fff1a6'], params: { count: 7, radius: 0.36, span: 3.15, bend: 0.7 } },
    vigil: { about: 'Four large blue vigil lights drift slowly in a shallow arc without the thread.', colors: ['#6793ff', '#493699', '#6ee9f9'], speed: 0.6, params: { count: 4, radius: 0.51, bend: 0.55, sway: 0.07 }, parts: { wake: { off: true } } },
    switchback: { about: 'Small lights hurry up a steep switchback to mark a twisting path.', speed: 1.4, params: { radius: 0.31, bend: 1.6, span: 2.3, trailWidth: 0.085, sway: 0.31 } },
  },
  build: build(false),
  reduced: build(true),
});
