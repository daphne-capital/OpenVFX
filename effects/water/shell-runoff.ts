import { clamp01, defineEffect, ease } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/types.ts';
import { runoffValve, runoffBead } from '../../shapes/water-shell-runoff.ts';

type Control = 'count' | 'span' | 'ribs' | 'radius' | 'slide' | 'trail' | 'fall' | 'bend';
const smooth = (x: number) => ease.smooth(clamp01(x));

function runoff(calm: boolean) {
  return function build(fx: Fx<Control>) {
    const { count, span, ribs, radius, slide, trail, fall, bend } = fx.p as Record<Control, number>;
    const k = span * Math.sqrt(fx.intensity);
    const height = 0.23 * k;
    const open = (u: number) => k * smooth(u / 0.095) * smooth((0.97 - u) / 0.22);
    fx.shape(runoffValve, {
      name: 'shell', pos: [0, height], size: [u => 1.5 * open(u), open], glow: 0,
      color: 'accent', color2: 'secondary', color3: 'primary',
      p: { ribs: Math.round(ribs), phase: fx.rand.range(-0.12, 0.12) },
    });

    const n = Math.max(1, Math.min(6, Math.round(count * Math.sqrt(fx.intensity))));
    const mirror = fx.rand.range(0, 1) < 0.5 ? -1 : 1;
    for (let i = 0; i < n; i++) {
      const lane = n === 1 ? 0.36 : 1.42 * (i / (n - 1) - 0.5);
      const start = mirror * (lane + fx.rand.range(-0.057, 0.057));
      const spacing = Math.min(1, Math.sqrt(2.5 / n));
      const r = radius * k * spacing * fx.rand.range(0.92, 1.07) * (i % 2 ? 0.78 : 1);
      const delay = 0.18 + (n === 1 ? 0 : 0.30 * i / (n - 1));
      const time = slide * fx.rand.range(0.94, 1.01);
      const release = delay + time;
      const life = 0.62;
      const length = time + life;
      const lip = height - 0.66 * k;
      const endX = start * 0.36 * k;
      const top = height + (calm ? 0.09 : 0.54 - 0.21 * Math.abs(start)) * k;
      // The grooves converge on the hinge. Surface tension holds the lens there for a beat.
      const path = (s: number): Vec2 => [
        endX + k * (start * 0.72 * (1 - s) + mirror * bend * Math.sin(Math.PI * s)),
        top + (lip - top) * s,
      ];
      const progress = (t: number) => smooth((t / time - 0.08) / 0.82);
      const swell = (t: number) => r * smooth(t / 0.19) * smooth((length - t) / 0.18);
      const stretch = (t: number) => smooth((t / time - 0.70) / 0.30) * smooth((release - delay + 0.19 - t) / 0.19);
      const gravity = 2 * fall * k * (calm ? 0.35 : 1) / (life * life);
      const center = (t: number): Vec2 => {
        const dt = Math.max(0, t - time);
        const [x, y] = path(progress(t));
        const base = y - r * 0.56 * smooth((t / time - 0.86) / 0.14);
        if (dt === 0) return [x, base];
        const travel = dt * dt * 0.5;
        const dy = (fx.look.lift - gravity * fx.look.gravity) * travel;
        const floor = fx.look.floor;
        return [x + fx.look.wind * travel, floor && base >= floor.y ? Math.max(floor.y, base + dy) : base + dy];
      };

      const wetTime = time + 0.19;
      fx.ribbon({
        name: 'slick', at: delay, dur: wetTime, segments: 20, glow: 0.06,
        width: u => trail * r * smooth(u / 0.31) * smooth((1 - u) / 0.29),
        head: u => progress(u * wetTime), tail: u => progress(u * wetTime - time * 0.42),
        path: s => path(s), taper: s => 0.28 + 0.72 * s, color: ['primary', 'core', 'primary'],
      });
      fx.shape(runoffBead, {
        name: 'water', at: delay, dur: length, pos: u => center(u * length),
        size: [u => swell(u * length) * (1.2 - 0.24 * stretch(u * length)),
          u => swell(u * length) * (1.26 + 0.64 * stretch(u * length))],
        color: 'primary', color2: 'secondary', color3: 'core', glow: 0.04,
        p: { pinch: u => 0.12 + 0.78 * stretch(u * length), glint: u => 0.13 * Math.sin(6 * u) },
      });
      fx.sound('pop', { at: release, pitch: 1.48 - 1.8 * radius + 0.05 * i, volume: 0.19 / Math.sqrt(n) });
    }
  };
}

export default defineEffect({
  id: 'water.shell-runoff', title: 'Water drop sliding off shell', category: 'water',
  use: 'Place at a wet scallop shell to show a water bead sliding down its bare ridges and dripping from the hinge.',
  find: {
    en: ['water drop sliding off shell', 'dew slipping off a seashell', 'scallop shell drip', 'water bead rolling down shell'],
    zh: ['水滴从贝壳滑落', '扇贝壳上的水珠', '贝壳滴水'],
  },
  events: ['water.splash'], kind: 'drops', objects: ['shell'],
  timing: 'once', duration: 2.4, extent: 1.52, extentMax: 2.15,
  params: {
    count: { default: 1, min: 1, max: 5, about: 'Number of drops sliding along separate grooves.' },
    span: { default: 1, min: 0.72, max: 1.2, about: 'Scale of the shell and the water on it.' },
    ribs: { default: 11, min: 7, max: 15, about: 'Number of flutes around the scalloped lip.' },
    radius: { default: 0.193, min: 0.105, max: 0.22, about: 'Radius of a bead relative to the shell.' },
    slide: { default: 1.14, min: 0.76, max: 1.22, about: 'Seconds to slide and stretch at the hinge.' },
    trail: { default: 0.58, min: 0.28, max: 0.94, about: 'Width of the wet track in bead radii.' },
    fall: { default: 0.94, min: 0.5, max: 1.15, about: 'Distance below the hinge at normal gravity in shell units.' },
    bend: { default: 0.09, min: -0.12, max: 0.19, about: 'Sideways bow in the path across the flutes.' },
  },
  variants: {
    droplets: { about: 'Three smaller droplets run down the bare shell one after another.', params: { count: 3, radius: 0.134, slide: 1.05, bend: 0.035 } },
    pearl: { about: 'A heavy pearl of water hangs low on broad rose flutes.', params: { radius: 0.22, ribs: 7, slide: 1.22, trail: 0.83 }, parts: { shell: { colors: ['#ffe2ac', '#763355', '#ed8876'] } } },
    quickDrip: { about: 'A small bead slips quickly off a finely ribbed shell.', speed: 1.24, params: { ribs: 15, slide: 0.78, radius: 0.12, bend: -0.11, fall: 1.13 } },
  },
  build: runoff(false), reduced: runoff(true),
});
