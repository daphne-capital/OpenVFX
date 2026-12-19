import { clamp01, defineEffect, fall } from '../../core/index.ts';
import type { Fx, Role, SpritesSpec } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';

type Control = 'count' | 'spacing' | 'height' | 'flight' | 'stagger' | 'persistence' | 'width' | 'sparks' | 'scatter';

function launch(calm: boolean) {
  return function build(fx: Fx) {
    const { count, spacing, height, flight, stagger, persistence, width, sparks, scatter } = fx.p as Record<Control, number>;
    const lanes = Math.round(count);
    const weight = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const roles: Role[] = ['primary', 'accent', 'secondary'];
    const climb = calm ? 0.82 : flight;
    const after = calm ? 0.25 : persistence;
    const gauge = width * weight;
    const cinders: SpritesSpec[] = [];

    for (let i = 0; i < lanes; i++) {
      const lane = i - (lanes - 1) / 2;
      const edge = Math.floor(Math.abs(lane)) / Math.max(1, Math.floor((lanes - 1) / 2));
      const x = lane * spacing;
      const at = calm ? 0 : edge * stagger;
      const top = height * (1 - 0.11 * edge) * fx.rand.range(0.965, 1.02);
      const hue = roles[Math.round(Math.abs(lane)) % 3]!;
      const phase = fx.rand.range(0, Math.PI * 2);
      // Sample the same climb at two different times to leave a wake of cooling fuel.
      const altitude = (time: number) => {
        const t = clamp01(time / climb);
        return top * (calm ? 0.64 + 0.14 * t : t * (1.37 - 0.37 * t));
      };
      const wake = (s: number, u: number): [number, number] => {
        const t = u * (climb + after);
        const low = calm ? top * 0.24 : altitude(t - after);
        return [x, low + s * (altitude(t) - low)];
      };
      const burn = (u: number) => {
        const t = u * (climb + after);
        return Math.min(1, t / 0.07, (climb + after - t) / after);
      };
      fx.ribbon({
        name: 'trails', at, dur: climb + after, path: wake, segments: 12,
        width: u => gauge * burn(u) * (fx.look.theme.pixel > 0 ? 1.35 : 1), taper: s => 0.13 + 0.87 * s ** 0.72,
        color: ['secondary', hue, hue, 'primary', 'core'], glow: 0.72,
      });

      // Hot flecks detach along the flight rather than following the head in the wind.
      const knots = Math.round(sparks);
      for (let j = 0; j < knots; j++) {
        const t = (j + fx.rand.range(0.12, 0.88)) / knots;
        const y = calm ? top * (0.25 + 0.49 * t) : altitude(t * climb);
        cinders.push({
          name: 'cinders', at: at + t * climb, from: { shape: 'point', at: [x, y] },
          sprite: j % 2 ? 'spark' : 'mote', count: 3 * fx.intensity, emit: 0.04,
          speed: [0.62 * scatter, 1.35 * scatter], drag: 1.7, gravity: 5.8,
          life: [0.21, 0.35], size: flat ? [0.05, 0.084] : [0.065, 0.11], sizeOver: fall(0.32),
          aspect: j % 2 ? [1.15, 1.85] : 1, color: ['core', hue, 'accent'], glow: 0.85,
        });
      }

      if (!calm) {
        cinders.push({
          name: 'cinders', at: at + climb, from: { shape: 'point', at: [x, top] },
          sprite: 'spark', count: sparks * fx.intensity * (fx.look.theme.pixel > 0 ? 0.65 : 1), life: [0.2, 0.39],
          speed: [0.48 * scatter, 1.2 * scatter], gravity: 7, drag: 2.6,
          size: [0.067, 0.108], aspect: [1.2, 2.1], sizeOver: fall(0.24),
          color: ['core', 'accent', hue], glow: 0.85,
        });
      }
      const duration = climb + 0.14;
      const pos = (u: number): [number, number] => [x, altitude(u * duration)];
      const heat = (u: number) => gauge * Math.min(1, 0.4 + 12 * u, (1 - u) * duration / 0.14);
      fx.shape(burst, {
        name: 'flares', at, dur: duration, pos, color: hue, color2: 'core', glow: 0.85,
        size: u => heat(u) * (calm ? 1.35 : 1.95 + 0.24 * Math.sin(15 * u + phase)),
        p: { spikes: 6, inner: 0.38, sharp: 2.1, jitter: 0.22, radius: 0.82 },
      });
    }
    // Keep the loose sparks contiguous so all lanes share one sprite batch.
    for (const spray of cinders) fx.sprites(spray);
    fx.sound('whoosh', { volume: 0.46, pitch: 1.14 });
    fx.sound('sparkle', { at: flight, volume: 0.32, pitch: 1.26 });
  };
}

export default defineEffect({
  id: 'celebration.parallel-firework-trails',
  title: 'Parallel firework trails',
  category: 'celebration',
  use: 'Place the origin at the middle of a launch line to send a row of sparkling fireworks straight up on a victory cue.',
  find: {
    en: ['parallel firework trails shoot up', 'row of rising pyrotechnic comets', 'simultaneous vertical skyrocket launch', 'fireworks streaking upwards in formation'],
    zh: ['多道烟花平行升空', '一排礼花齐射', '烟火拖尾向上冲', '并排升起的焰火'],
  },
  events: ['victory'],
  timing: 'once', duration: 1.48, center: [0, 2.3], extent: 2.95, extentMax: 4.1,
  kind: 'trail', objects: [], elemental: true,
  params: {
    count: { default: 5, min: 2, max: 7, about: 'Number of parallel fireworks in the salvo.' },
    spacing: { default: 0.86, min: 0.58, max: 1.12, about: 'Distance between adjacent launch points.' },
    height: { default: 4.65, min: 3.4, max: 5.6, about: 'Height reached by the leading comet.' },
    flight: { default: 0.73, min: 0.52, max: 0.88, about: 'Seconds each firework spends climbing.' },
    stagger: { default: 0.105, min: 0, max: 0.17, about: 'Delay of the outermost pair in seconds, 0 for simultaneous ignition.' },
    persistence: { default: 0.34, min: 0.18, max: 0.4, about: 'Seconds a section of the trail remains alight.' },
    width: { default: 0.17, min: 0.12, max: 0.23, about: 'Width of the hot end of each tapering trail.' },
    sparks: { default: 10, min: 5, max: 15, about: 'Clusters of burning fragments shed by each firework.' },
    scatter: { default: 1.35, min: 0.55, max: 2.2, about: 'Speed at which sparks peel away from each trail.' },
  },
  variants: {
    goldenCurtain: { about: 'Seven close golden trails climb together for a festival opening.', colors: ['#ffbe30', '#f16619', '#fff09c'], params: { count: 7, spacing: 0.64, stagger: 0, sparks: 15, flight: 0.86 } },
    twinComets: { about: 'Two chunky ice blue comets race up from opposite sides of a podium.', colors: ['#29cdff', '#554cfc', '#9bfaff'], params: { count: 2, spacing: 1.12, width: 0.23, flight: 0.56, scatter: 2 } },
    roseVolley: { about: 'Four broad pink salutes rise in a quick ripple for a smaller win.', colors: ['#ff316d', '#b52398', '#ff9050'], params: { count: 4, height: 3.9, width: 0.22, stagger: 0.17, persistence: 0.39, sparks: 12 }, speed: 1.25 },
    saluteLadder: {
      about: 'Paired gold flashes climb in short steps and finish in a crown of sparks.',
      colors: ['#ffb02e', '#ff682c', '#ff9d31'],
      params: { count: 2, spacing: 0.64, height: 4.8, flight: 0.88, sparks: 5, scatter: 2.2 },
      parts: { trails: { off: true }, flares: { off: true }, cinders: { size: 1.9 } },
      intensity: 2,
    },
  },
  build: launch(false),
  reduced: launch(true),
});
