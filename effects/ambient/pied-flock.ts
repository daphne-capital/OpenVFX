import { defineEffect, keys } from '../../core/index.ts';
import { piedCloud, piedFlyer } from '../../shapes/pied-flock.ts';

function overflight(calm: boolean): Parameters<typeof defineEffect>[0]['build'] {
  return function build(fx) {
    const { radius, count, span, spread, beats, patch, shadow, bank } = fx.p as Record<
      'radius' | 'count' | 'span' | 'spread' | 'beats' | 'patch' | 'shadow' | 'bank', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const open = keys([0, 0], [0.16, 1], [0.79, 1], [0.97, 0]);
    const flight = keys([0, 0], [0.16, 1], [0.77, 1], [0.9, 0]);
    const drift = fx.rand.range(1, 17);
    fx.shape(piedCloud, {
      name: 'sky', color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      size: u => r * open(u),
      p: { grain: drift, shadow: shadow * (calm ? 0.55 : 1), flow: u => -u * (calm ? 0.08 : 0.62) },
    });

    // Two broken chevrons. The nearest pair clear the cloud last.
    const n = Math.max(4, Math.min(14, Math.round(count * Math.sqrt(fx.intensity))));
    const names = ['farFlight', 'outriders', 'nearFlight'] as const;
    const colours = ['accent', 'secondary', 'primary'] as const;
    const formation = [
      [0, -0.36], [-0.56, -0.15], [0.56, -0.11], [-0.94, 0.07], [0.95, 0.11],
      [-0.25, 0.14], [0.25, 0.17], [-0.67, 0.34], [0.68, 0.39], [0, 0.43],
      [-0.35, 0.57], [0.36, 0.62], [0.84, 0.67], [-0.8, 0.7],
    ] as const;
    for (let i = n - 1; i >= 0; --i) {
      const depth = i < 3 ? 2 : i < 5 ? 1 : 0;
      const name = names[depth]!;
      const [lane, lead] = formation[i]!;
      const x = lane * spread + fx.rand.range(-0.026, 0.026);
      const y = lead + fx.rand.range(-0.034, 0.034);
      const phase = fx.rand.range(0, Math.PI * 2);
      const rate = beats * fx.rand.range(0.87, 1.14) * (calm ? 0.14 : 1);
      const size = r * span * (0.51 + depth * 0.25) * fx.rand.range(0.91, 1.08);
      const stroke = (u: number) => phase + rate * u * Math.PI * 2;
      const track = (u: number) => (u - 0.5) * (calm ? 0.18 : 2.55) + y * (calm ? 0.67 : 1);
      const turn = (u: number) => bank + (calm ? 0.03 : 0.14) * Math.sin(phase + u * 5);
      const own = fx.recoloured(name, true);
      const painted = fx.recoloured(name);
      fx.shape(piedFlyer, {
        name, color: own ? 'primary' : colours[depth]!, color2: depth === 1 ? 'primary' : 'secondary',
        color3: painted ? 'core' : 'light', glow: 0,
        pos: u => {
          const h = Math.max(-0.84, Math.min(0.84, track(u)));
          const a = (calm ? 0.008 : 0.033) * Math.sin(phase + 7 * u);
          return [r * (x + a - bank * h), r * (h + x * bank)];
        },
        rot: turn,
        size: u => {
          const t = Math.min(1, Math.max(0, (0.83 - Math.abs(track(u))) / 0.33));
          return size * flight(u) * t * t * (3 - 2 * t);
        },
        p: { patch, shade: painted ? 1 : 0.095 + (2 - depth) * 0.09,
          fold: u => (calm ? 0.09 : 0.34) * (1 + Math.sin(stroke(u))),
          roll: u => 0.12 * Math.cos(stroke(u) + phase) },
      });
    }
    fx.sound('whoosh', { at: 0.87, volume: 0.29 });
    fx.sound('whoosh', { at: 1.72, volume: 0.42 });
  };
}

export default defineEffect({
  id: 'ambient.pied-flock', title: 'White wing patches in a darkening sky', category: 'ambient',
  use: 'Place overhead as a flock banks past, showing white wing panels while its shadow sweeps across the clouds.',
  find: {
    en: ['white wing patches darkening sky', 'pied birds overhead', 'flock with white wing bars', 'black and white birds flying past', 'flock shadow on clouds'],
    zh: ['白斑翅膀遮天', '黑白鸟群飞过', '鸟群掠过云层', '白色翼斑', '鸟群遮蔽天空'],
  },
  events: ['attack.warning'], timing: 'once', duration: 3.6, kind: 'flock', objects: ['sky'],
  extent: 3.6, extentMax: 5.2,
  params: {
    radius: { default: 3.4, min: 2.4, max: 4.3, about: 'Half-width of the cloud and the route overhead.' },
    count: { default: 11, min: 6, max: 14, about: 'Number of birds in the two flights.' },
    span: { default: 0.32, min: 0.23, max: 0.4, about: 'Wing reach of the closest birds relative to the sky.' },
    spread: { default: 0.6, min: 0.42, max: 0.68, about: 'Distance from the middle to the outer flight lanes.' },
    beats: { default: 5, min: 2, max: 7, about: 'Wing strokes over the passage before individual variation.' },
    patch: { default: 0.175, min: 0.095, max: 0.235, about: 'Width of the white panel on each wing.' },
    shadow: { default: 0.68, min: 0.25, max: 0.85, about: 'Depth of the moving shadow across the clouds.' },
    bank: { default: -0.16, min: -0.32, max: 0.32, about: 'Angle of the crossing in radians from vertical.' },
  },
  variants: {
    dusk: { about: 'Cross an amber and violet cloud bank in slow evening light.', speed: 0.78, parts: { sky: { colors: ['#ffbe76', '#4a3975', '#ff917a'] } }, params: { beats: 2.5, shadow: 0.5 } },
    closePass: { about: 'A handful of broad wings bank left just above the viewer.', params: { count: 6, span: 0.4, bank: 0.32, patch: 0.23 } },
    highFlight: { about: 'A dense, fast flight of smaller birds crosses high overhead.', speed: 1.25, params: { count: 14, span: 0.23, spread: 0.48, beats: 7, shadow: 0.82 } },
  },
  build: overflight(false), reduced: overflight(true),
});
