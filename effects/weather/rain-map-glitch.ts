import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { rainChart, rainDropout, rainPlayback, rainTransport } from '../../shapes/rain-map-glitch.ts';

type Control = 'radius' | 'grid' | 'coverage' | 'detail' | 'skip' | 'tear' | 'frames' | 'handle';

function playback(calm: boolean) {
  return function build(fx: Fx<Control>) {
    const { radius, grid, coverage, detail, skip, tear, frames, handle } = fx.p as Record<Control, number>;
    const seed = fx.rand.range(0.2, 6.5);
    const row = fx.rand.range(0.14, 0.34);
    // Two lost packets: repeat a previous frame, hold it, then catch up.
    const fault = keys([0, 0], [0.29, 0], [0.31, 1], [0.38, 1], [0.43, 0],
      [0.59, 0], [0.61, -0.85], [0.71, -0.85], [0.76, 0], [1, 0]);
    const shift = (u: number) => tear * (calm ? 0.22 : fault(u));
    const phase = (u: number) => {
      if (calm) return 0.39 + 0.22 * u;
      const t = Math.min(1, Math.max(0, (u - 0.08) / 0.79));
      const steps = Math.round(frames);
      return Math.floor(Math.max(0, t - skip * Math.abs(fault(u))) * steps) / steps;
    };
    const open = keys([0, 0], [0.045, 0.8], [0.10, 1], [0.85, 1], [0.91, 0.77], [0.97, 0]);
    const size = (u: number) => radius * open(u);
    const band = (u: number) => calm || u < 0.5 ? row : 0.48 - row;
    const distortion = { shift, row: band };
    fx.shape(rainChart, {
      name: 'coast', size, color: 'secondary', color2: 'primary', color3: 'core', glow: 0,
      p: { ...distortion, grid, relief: seed },
    });
    fx.shape(rainPlayback, {
      name: 'rain', size, color: 'primary', color2: 'accent', color3: 'core', glow: 0.08,
      p: { ...distortion, phase, seed, detail, spread: coverage * (0.76 + 0.24 * Math.sqrt(fx.intensity)) },
    });
    fx.shape(rainDropout, {
      name: 'static', size, color: 'accent', color2: 'core', glow: 0.16,
      alpha: u => calm || Math.abs(fault(u)) > 0.19 ? 1 : 0, p: { ...distortion, grain: detail },
    });
    fx.shape(rainTransport, {
      name: 'playhead', size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.12,
      p: { phase, weight: handle, ticks: Math.round(frames) },
    });
    fx.sound('sweep', { volume: 0.16, pitch: 1.35 });
    fx.sound('pop', { at: 0.74, volume: 0.24, pitch: 0.84 });
    fx.sound('pop', { at: 1.46, volume: 0.19, pitch: 1.13 });
  };
}

export default defineEffect({
  id: 'weather.rain-map-glitch',
  title: 'Rain map playback glitch',
  category: 'weather',
  use: 'Place at the centre of a forecast display when the rain animation skips back and strips of the map slip out of register.',
  find: {
    en: ['rain map playback glitch', 'weather radar stutter', 'forecast scrubber skips', 'precipitation map tearing', 'corrupt storm replay', 'rainfall time lapse'],
    zh: ['降雨地图回放故障', '天气雷达卡顿', '雨量图花屏', '降水预报时间轴', '雷达回波倒跳'],
  },
  events: ['ui.error'],
  timing: 'once', duration: 2.4,
  extent: 2.4, extentMax: 3.2,
  kind: 'hud', objects: ['coast', 'playhead'],
  params: {
    radius: { default: 2.4, min: 1.5, max: 3.2, about: 'Half-width of the playback display in effect units.' },
    grid: { default: 7, min: 4, max: 12, about: 'Number of chart divisions across the display.' },
    coverage: { default: 1, min: 0.65, max: 1.32, about: 'Breadth of the rain front and its satellite showers.' },
    detail: { default: 1, min: 0.5, max: 1.8, about: 'Frequency of the broken rain contours and static blocks.' },
    skip: { default: 0.18, min: 0.06, max: 0.3, about: 'Fraction of the recording lost at the first playback error.' },
    tear: { default: 0.35, min: 0.13, max: 0.54, about: 'Sideways displacement of each corrupted strip in half-widths.' },
    frames: { default: 15, min: 6, max: 24, about: 'Number of forecast steps on the playback rail, rounded to whole frames.' },
    handle: { default: 1, min: 0.72, max: 1.48, about: 'Weight of the time slider, its knob and the precipitation key.' },
  },
  variants: {
    downpour: { about: 'Use broad green, gold and scarlet returns for a severe storm warning.',
      colors: ['#3cd79d', '#1c426a', '#ffcf41', '#fa4851'], params: { coverage: 1.29, detail: 1.5, grid: 9 } },
    badSignal: { about: 'A low frame rate and deep jumps mark an unreliable weather feed.',
      params: { frames: 7, skip: 0.29, tear: 0.53, handle: 1.4 }, speed: 1.23, colors: ['#53f6e8', '#364698', '#ff5187'] },
    drizzle: { about: 'Use a slow, fine blue replay for a sparse line of showers.',
      params: { coverage: 0.68, grid: 5, detail: 0.65, frames: 22, tear: 0.18 }, speed: 0.78, colors: ['#40b6ed', '#23407b', '#79f4de'] },
  },
  build: playback(false),
  reduced: playback(true),
});
