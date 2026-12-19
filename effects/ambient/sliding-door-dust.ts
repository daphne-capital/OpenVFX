import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';

export default defineEffect({
  id: 'ambient.sliding-door-dust',
  title: 'Dust falling from a sliding door',
  category: 'ambient',
  use: 'Place at door mid-height under the center of the full track when a panel slides right and sheds dust into the opening.',
  find: {
    en: ['dust falling from sliding door', 'sliding barn door sheds dust', 'dust raining from the door track', 'grit dropping from a moving door'],
    zh: ['推拉门滑开落灰', '移门轨道掉落灰尘', '拉开仓门抖落尘土', '门框落尘'],
  },
  events: ['level.start', 'chest.open'],
  timing: 'once', duration: 2.4, extent: 2.2, extentMax: 2.85,
  kind: 'vapour', objects: ['track', 'door'],
  params: {
    width: { default: 1.72, min: 1.35, max: 2.15, about: 'Width of the sliding panel in units.' },
    travel: { default: 1.82, min: 1.1, max: 2.4, about: 'Distance the panel travels along the rail.' },
    slideTime: { default: 1, min: 0.7, max: 1.18, about: 'Seconds from the first tug to the end stop.' },
    count: { default: 115, min: 50, max: 190, about: 'Number of grains shaken off the track.' },
    grain: { default: 0.055, min: 0.037, max: 0.084, about: 'Size of the coarser flecks among the powder.' },
    fall: { default: 1, min: 0.62, max: 1.22, about: 'Gravity multiplier for the falling dust and grit.' },
    spread: { default: 0.46, min: 0.16, max: 0.85, about: 'Sideways drift speed as the dust breaks apart.' },
    haze: { default: 0.18, min: 0.1, max: 0.28, about: 'Radius of the soft clumps trailing the grains.' },
  },
  variants: {
    stuck: { about: 'A jammed panel inches open and drops a heavy curtain of grit.', params: { travel: 1.1, slideTime: 1.18, grain: 0.08, count: 180, fall: 1.2 } },
    powder: { about: 'Fine powder hangs in a broad drifting veil behind a quick slide.', params: { fall: 0.65, haze: 0.27, spread: 0.82, grain: 0.04, slideTime: 0.72 } },
    warehouse: { about: 'A wide warehouse door rolls fully open with a sparse trail of crumbs.', params: { width: 2.12, travel: 2.38, count: 58, haze: 0.11, spread: 0.22 } },
  },
  build(fx) {
    const { width, travel, slideTime, count, grain, fall, spread, haze } = fx.p as Record<
      'width' | 'travel' | 'slideTime' | 'count' | 'grain' | 'fall' | 'spread' | 'haze', number>;
    const flat = fx.look.solid > 0;
    const span = travel * (fx.reduced ? 0.67 : 1);
    const half = (width + span) / 2;
    const begin = 0.16;
    const stop = begin + slideTime;
    const duration = 2.24;
    const slide = (t: number) => span * ease.inOut(clamp01((t - begin) / slideTime));
    const scale = keys([0, 0.92], [0.06, 1], [0.78, 1], [0.87, 0.84], [1, 0]);
    const board = (moving: boolean, x: number, y: number, dx: number, dy: number, thickness: number, color: Role | Role[]) => {
      fx.ribbon({
        name: moving ? 'door' : 'track', dur: duration, segments: 4,
        path: (s, u) => [scale(u) * (x + dx * s + (moving ? slide(u * duration) - half : 0)), scale(u) * (y + dy * s)],
        width: u => thickness * scale(u), taper: () => 1, color, glow: 0,
        alpha: flat ? 1 : fade(0.06, 0.22),
      });
    };

    // The jamb stays put. The space vacated by the boards is transparent to the game.
    board(false, -half, -1.49, 0, 2.95, 0.115, ['secondary', 'primary', 'secondary']);
    board(false, -half - 0.07, -1.5, width + 0.14, 0, 0.085, 'secondary');
    board(false, -half - 0.13, 1.54, 2 * half + 0.26, 0, 0.19, 'secondary');
    board(false, -half - 0.13, 1.61, 2 * half + 0.26, 0, 0.055, 'accent');
    board(false, -half - 0.08, 1.45, 2 * half + 0.16, 0, 0.045, 'primary');
    board(true, width / 2, -1.47, 0, 2.8, width, 'secondary');
    const step = (width - 0.14) / 5;
    for (let i = 0; i < 5; i++) {
      const x = 0.07 + (i + 0.5) * step;
      board(true, x, -1.36, 0, 2.58, step - 0.027, ['secondary', 'primary', 'secondary']);
      board(true, x - step * 0.39, -1.24 + fx.rand.next() * 0.6, 0, 0.4 + fx.rand.next() * 0.74, 0.021, 'secondary');
    }
    board(true, 0.1, -1.31, width - 0.2, 2.48, 0.21, 'secondary');
    board(true, 0.09, -1.27, width - 0.2, 2.48, 0.145, 'accent');
    for (const y of [-1.35, 1.2]) board(true, 0.04, y, width - 0.08, 0, 0.14, 'accent');
    for (const x of [0.18, width - 0.18]) {
      board(true, x, 1.12, 0, 0.49, 0.125, 'accent');
      board(true, x - 0.12, 1.54, 0.24, 0, 0.19, 'primary');
      board(true, x - 0.045, 1.54, 0.09, 0, 0.08, 'secondary');
    }
    board(true, 0.2, -0.35, 0, 0.56, 0.17, 'secondary');
    board(true, 0.19, -0.29, 0, 0.44, 0.068, 'core');

    // Sample the moving edge at release, not during flight: loose dirt lags behind the panel.
    const gravity = fall * (fx.reduced ? 0.75 : 1);
    const fleck = grain * (flat ? 1.08 : 1.54);
    const cloud = haze * (flat ? 0.76 : 1.55);
    for (let i = 0; i < 10; i++) {
      const t = i === 9 ? stop : begin + slideTime * (i + fx.rand.next() * 0.48) / 9;
      const x = -half + slide(t) + (i === 9 ? -0.32 : 0.04);
      const from = { shape: 'box' as const, at: [x, 1.36] as const, w: 0.14 + 0.15 * fx.rand.next(), h: 0.065 };
      const load = fx.intensity * (0.68 + 0.64 * fx.rand.next());
      const dir = i % 3 === 0 ? 0 : Math.PI;
      // Some powder sticks in the groove after the roller has passed.
      const lag = Math.min(stop - t, 0.06 + 0.26 * fx.rand.next());
      const release = 0.08 + Math.min(0.21, stop - t - lag);
      fx.sprites({
        name: 'powder', from, sprite: 'puff', count: 5 * load, at: t + lag, emit: release,
        life: [0.65, 0.94], dir, spread: 0.32, speed: [0.16 * spread, spread], gravity: 7.8 * gravity, drag: 1.1,
        size: [cloud * 0.56, cloud * 1.16], sizeOver: keys([0, 0.36], [0.56, 1.25], [0.78, 1.05], [1, 0]),
        color: ['accent', 'primary', 'secondary'], alpha: flat ? 0.46 : 0.65, alphaOver: fade(0.1, 0.37), glow: 0,
      });
      fx.sprites({
        name: 'dust', from, sprite: 'mote', count: count * load / 10, at: t, emit: release + lag,
        life: [0.61, 0.93], dir, spread: 0.42, speed: [0.05, spread * 1.18], gravity: 8.2 * gravity, drag: 0.88,
        size: [fleck * 0.46, fleck], sizeOver: keys([0, 0.55], [0.25, 1], [0.74, 0.96], [1, 0]),
        color: ['core', 'accent', 'primary'], alphaOver: fade(0.06, 0.32), glow: 0.08,
      });
      fx.sprites({
        name: 'grit', from, sprite: 'shard', count: count * load / 38, at: t, emit: 0.05,
        life: [0.52, 0.73], dir, spread: 0.18, speed: [0.1, spread], gravity: 11 * gravity,
        size: [grain * 0.68, grain * 1.15], aspect: [1, 1.5], spin: [-5, 5],
        color: ['primary', 'secondary', 'accent'], alphaOver: fade(0.05, 0.34), glow: 0,
      });
    }
    fx.sound('sweep', { at: begin, pitch: 0.72 / slideTime, volume: 0.26 });
    fx.sound('heavy', { at: stop, volume: 0.19, pitch: 0.79 });
  },
});
