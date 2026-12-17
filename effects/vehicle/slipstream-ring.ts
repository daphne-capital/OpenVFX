import { defineEffect, ease, keys, lerp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';

type Params = 'radius' | 'distance' | 'tilt' | 'width' | 'count' | 'flare' | 'expansion';

function wake(fx: Fx<Params>, calm: boolean): void {
  const { radius, distance, tilt, width, count, flare, expansion } = fx.p;
  const flat = fx.look.solid > 0;
  const power = Math.sqrt(fx.intensity);
  const weight = width * power;
  const life = 0.74;
  const phase = fx.rand.angle();
  const grow = (u: number) => calm ? 0.6 + 0.22 * u : 1 - (1 - u) ** expansion;
  const span = (u: number) => radius * (0.16 + 0.84 * grow(u));
  const drift = (u: number) => -distance * (calm ? 0.46 + 0.11 * u : 0.1 + 0.9 * (1 - (1 - u) ** 1.45));
  const pressure = keys([0, 0.25], [0.15, 1], [0.54, 0.95], [0.78, 0.56], [0.96, 0], [1, 0]);
  const tip = (s: number) => Math.sin(Math.PI * s) ** 0.72;
  const rim = (a: number, u: number, scale = 1): Vec2 => {
    const flutter = calm ? 0 : u * u * (0.054 * Math.sin(5 * a + phase - 4 * u) + 0.03 * Math.sin(9 * a + phase));
    const r = span(u) * (scale + flutter);
    return [drift(u) + r * tilt * Math.cos(a), r * Math.sin(a)];
  };

  // Flow from the two shoulders of the car curls outwards as it meets the pressure front.
  for (const side of [-1, 1]) {
    fx.ribbon({
      name: 'slipstream', dur: life, segments: 24,
      path(s, u) {
        const bend = 1 - (1 - s) ** (1.12 + flare * 0.5);
        return [drift(u) * s, side * lerp(0.21, span(u), bend)];
      },
      tail: u => calm ? 0.3 : ease.outCubic(Math.max(0, (u - 0.46) / 0.54)),
      width: u => weight * 0.87 * pressure(u), taper: tip,
      color: ['primary', 'secondary', 'accent'],
    });
  }

  // Tangent streaks shear loose from the outer surface.
  const n = Math.max(2, Math.round(count * power * (calm ? 0.33 : 1)));
  for (let i = 0; i < n; i++) {
    const a = phase + TAU * (i + fx.rand.range(-0.25, 0.25)) / n;
    const start = fx.rand.range(0.07, 0.31);
    const length = fx.rand.range(0.29, 0.51) * distance * (calm ? 0.42 : 1);
    const thickness = fx.rand.range(0.34, 0.61) * weight;
    fx.ribbon({
      name: 'streaks', at: start * life, dur: 0.6 * life, segments: 7,
      path(s, t) {
        const u = start + t * 0.6;
        const [x, y] = rim(a, u, 1 + flare * 0.12 * t);
        return [x + length * (s - t * (0.46 + 0.38 * Math.cos(a))), y * (1.09 - 0.29 * s * s)];
      },
      width: t => thickness * Math.sin(Math.PI * t), taper: tip,
      color: i % 2 ? 'accent' : 'primary',
    });
  }

  fx.ribbon({
    name: 'ring', dur: life, segments: 64,
    path: (s, u) => rim(TAU * s, u),
    taper: s => 0.95 + 0.22 * Math.cos(2 * TAU * s),
    width: u => weight * pressure(u), color: ['primary', 'secondary', 'primary'],
    alpha: flat ? 1 : u => 1 - u ** 3,
  });

  // Spun-off arcs open into gaps at the end of the wake.
  for (let i = 0; i < 4; i++) {
    const angle = phase + i * TAU / 4;
    fx.ribbon({
      name: 'vapour', dur: life, segments: 18,
      path(s, u) {
        const a = angle + 1.36 * s + (calm ? 0 : u * 0.64);
        return rim(a, u, 1 + 0.22 * flare * (s - 0.15) * grow(u));
      },
      width: u => 0.86 * weight * pressure(u), taper: tip,
      color: ['primary', 'accent', 'accent'],
    });
    fx.ribbon({
      name: 'crest', dur: life, segments: 18,
      path: (s, u) => rim(angle + 1.45 * s, u, 0.93),
      width: u => 0.48 * weight * pressure(u), taper: tip,
      color: ['primary', 'core', 'primary'],
    });
  }

  fx.sound('whoosh', { pitch: 0.86, volume: 0.72 });
  if (!calm) fx.feel({ shake: 0.08 });
}

export default defineEffect({
  id: 'vehicle.slipstream-ring',
  title: 'Car slipstream ring',
  category: 'vehicle',
  use: 'Attach to the rear bumper with +x pointing forward when a car accelerates to shed an expanding ring of air behind it.',
  find: {
    en: ['air ring expanding behind car', 'racing slipstream', 'car wake', 'speed boost air ring', 'drafting pressure wave', 'vehicle sonic boom'],
    zh: ['赛车尾流气环', '车后扩散气圈', '加速气浪', '破风环', '汽车音爆'],
  },
  events: ['dash'],
  kind: 'trail',
  objects: [],
  timing: 'once',
  duration: 0.8,
  elemental: true,
  center: [-1.55, 0],
  extent: 2.15,
  extentMax: 3.75,
  params: {
    radius: { default: 1.6, min: 1, max: 2.15, about: 'Final vertical radius of the air ring.' },
    distance: { default: 2.45, min: 1.6, max: 3.2, about: 'Distance the wake falls behind the bumper.' },
    tilt: { default: 0.5, min: 0.32, max: 0.68, about: 'Horizontal radius as a fraction of the vertical radius.' },
    width: { default: 0.29, min: 0.2, max: 0.39, about: 'Thickness of the compressed air at peak pressure.' },
    count: { default: 10, min: 4, max: 17, about: 'Number of streaks peeling off the wake.' },
    flare: { default: 1.25, min: 0.5, max: 2, about: 'How far the vapour fans out at the rim.' },
    expansion: { default: 2.4, min: 1.25, max: 4, about: 'Higher values open the ring earlier in the boost.' },
  },
  variants: {
    draft: {
      about: 'A tight pale wake for a car tucked behind another racer.',
      colors: ['#8adfff', '#4180bc', '#d9faff'], params: { radius: 1.05, tilt: 0.34, count: 5, width: 0.21 },
    },
    overdrive: {
      about: 'A broad gold pressure wave breaks away at top speed.',
      colors: ['#ffb442', '#ff551a', '#fff1b3'], params: { expansion: 4, radius: 2, width: 0.38, count: 16 }, speed: 1.28,
    },
    coast: {
      about: 'A slow detached ring hangs in damp air after the car passes.',
      parts: { slipstream: { off: true } }, params: { tilt: 0.66, distance: 1.8, expansion: 1.35, flare: 1.9 }, speed: 0.75,
    },
    airTrail: {
      about: 'A pale fading air trail of wake ribbons and wind streaks streaming behind a vehicle.',
      colors: ['#d4eeff', '#6da9d4', '#eef8ff'],
      parts: {
        ring: { off: true },
        vapour: { off: true },
        crest: { off: true },
        streaks: { brightness: 0.78, size: 0.85 },
      },
      params: { radius: 1, distance: 2.95, tilt: 0.32, width: 0.22, count: 11, flare: 0.5, expansion: 1.35 },
      stretch: [1.12, 0.58],
      intensity: 0.85,
      glow: 0.45,
      speed: 0.85,
    },
  },
  build(fx) { wake(fx, false); },
  reduced(fx) { wake(fx, true); },
});
