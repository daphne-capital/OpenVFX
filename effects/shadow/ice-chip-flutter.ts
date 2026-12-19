import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { iceChip } from '../../shapes/ice-chip-flutter.ts';

// A broken seam with large flakes near its centre and smaller splinters at its ends.
const scatter = [
  [-0.08, 0.08, 1.13], [0.7, 0.4, 0.9], [-0.79, -0.34, 0.78],
  [0.5, -0.58, 0.93], [-0.6, 0.71, 0.7],
] as const;

export default defineEffect({
  id: 'shadow.ice-chip-flutter', title: 'Fluttering shadows under ice chips', category: 'shadow',
  use: 'Place on a frozen surface where loose chips rock in a draft and cast quivering patches of shade.',
  find: {
    en: ['fluttering shadows under ice chips', 'ice flakes casting shadows', 'shivering ice splinters', 'flickering shade beneath frozen shards'],
    zh: ['冰屑下颤动的阴影', '碎冰投影', '冰片下摇曳的影子', '冰晶折光'],
  },
  events: ['debuff.freeze', 'weather.snow'], elemental: true,
  timing: 'loop', duration: 3, release: 0.6, extent: 1.92, extentMax: 2.55,
  kind: 'shadow', objects: ['chips'],
  params: {
    count: { default: 5, min: 3, max: 5, about: 'Number of chips along the broken seam.' },
    spread: { default: 1.43, min: 1.18, max: 1.75, about: 'Distance from the centre to the outer splinters.' },
    size: { default: 0.54, min: 0.37, max: 0.67, about: 'Half width of a typical ice chip before cutting its edges.' },
    height: { default: 0.43, min: 0.22, max: 0.63, about: 'Separation between the chips and their shadows.' },
    flutter: { default: 5, min: 2, max: 8, about: 'Rocking beats per three-second cycle, rounded to whole beats.' },
    sway: { default: 0.23, min: 0.07, max: 0.35, about: 'Sideways excursion of the shadow as the ice rocks.' },
    fringe: { default: 1.24, min: 1.1, max: 1.48, about: 'Width of the refracted light relative to the dark cast.' },
  },
  variants: {
    slivers: { about: 'A spray of tiny slivers casts quick shadows in a cold draft.', params: { count: 5, size: 0.37, flutter: 8, height: 0.28, spread: 1.62 } },
    floes: { about: 'Three thick plates rock slowly above wide pools of blue light.', colors: ['#81daff', '#3369ac', '#d0faff', '#faffff'], params: { count: 3, size: 0.67, flutter: 2, fringe: 1.46 }, speed: 0.75 },
    lowSun: { about: 'Low amber light throws long, restless shadows past the broken edge.', colors: ['#f1bf72', '#77427d', '#fff2c3', '#ffffff'], params: { sway: 0.35, height: 0.63, count: 5, spread: 1.3 } },
  },
  build(fx) {
    const { count, spread, size, height, flutter, sway, fringe } = fx.p as Record<
      'count' | 'spread' | 'size' | 'height' | 'flutter' | 'sway' | 'fringe', number>;
    const close = { size: keys([0, 1], [0.22, 0.83], [0.69, 0], [1, 0]) };
    const k = Math.sqrt(fx.intensity);
    const calm = fx.reduced;
    const motion = calm ? 0.16 : 1;
    const flakes = scatter.slice(0, Math.round(count)).map(([dx, dy, weight]) => {
      const x = spread * (dx + fx.rand.range(-0.05, 0.05));
      const y = spread * (dy + fx.rand.range(-0.06, 0.06));
      const r = size * weight * fx.rand.range(0.94, 1.05) * k;
      const angle = fx.rand.range(-0.8, 0.8), cut = fx.rand.next(), phase = fx.rand.angle();
      const turns = calm ? 1 : Math.round(flutter * fx.rand.range(0.84, 1.16));
      const tilt = (u: number) => motion * (0.76 * Math.sin(phase + TAU * turns * u)
        + 0.24 * Math.sin(2 * phase + TAU * (turns + 1) * u));
      const light = (u: number) => 0.5 + 0.5 * tilt(u);
      const rock = (u: number) => angle + 0.24 * tilt(u);
      const gap = height * (0.46 + 0.41 * weight);
      const chip = (u: number): Vec2 => [x - 0.04 * tilt(u), y + gap * (0.43 + 0.09 * tilt(u))];
      const cast = (u: number): Vec2 => [x + gap * 0.18 + sway * weight * tilt(u), y - gap * (0.57 + 0.12 * tilt(u))];
      const projection = (u: number) => 0.42 * rock(u) - 0.17 * tilt(u);
      const width = (u: number) => r * (1.01 + 0.21 * tilt(u));
      const depth = (u: number) => r * (0.57 - 0.17 * tilt(u));
      return { r, cut, tilt, light, rock, projection, chip, cast, width, depth };
    });
    for (const f of flakes) {
      fx.shape(iceChip, {
        name: 'refraction', space: 'ground', pos: f.cast, rot: f.projection, close,
        size: [u => f.width(u) * fringe, u => f.depth(u) * fringe],
        color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
        p: { pass: 0, cut: f.cut, tilt: f.tilt, shine: f.light },
      });
    }
    for (const f of flakes) {
      fx.shape(iceChip, {
        name: 'shadows', space: 'ground', pos: f.cast, rot: f.projection, close,
        size: [f.width, f.depth], color: 'secondary', color2: 'primary', glow: 0,
        p: { pass: 1, cut: f.cut },
      });
    }
    for (const f of flakes) {
      fx.shape(iceChip, {
        name: 'chips', space: 'ground', pos: f.chip, rot: f.rock, close,
        size: [f.r, u => f.r * (0.88 + 0.22 * f.tilt(u))],
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
        p: { pass: 2, cut: f.cut, tilt: f.tilt, shine: f.light },
      });
    }
    fx.sound('charge', { loop: true, pitch: 1.85, volume: 0.055 });
  },
});
