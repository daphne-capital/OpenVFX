import type { Fx } from '../../core/types.ts';
import { defineEffect, keys } from '../../core/index.ts';
import { skyBreak, shadowFlight } from '../../shapes/sky-blocking-silhouettes.ts';

export default defineEffect({
  id: 'shadow.sky-blocking-silhouettes',
  title: 'Black silhouettes blocking the sky',
  category: 'shadow',
  kind: 'flock',
  objects: ['sky'],
  use: 'Place over an opening in the sky as a flock passes overhead and blots out the sun.',
  find: {
    en: ['black silhouettes blocking sky', 'dark shapes passing overhead', 'birds blotting out the sun', 'backlit flock', 'wing shadows against the sky'],
    zh: ['黑色剪影遮天', '鸟群蔽日', '掠过天空的黑影', '逆光飞鸟'],
  },
  events: ['attack.warning'],
  timing: 'once',
  duration: 3.2,
  extent: 3.2,
  extentMax: 4.2,
  params: {
    radius: { default: 3.2, min: 2.2, max: 4.2, about: 'Half-width of the flight and its patch of sky.' },
    sun: { default: 0.35, min: 0.2, max: 0.52, about: 'Size of the sun behind the wings.' },
    count: { default: 12, min: 6, max: 15, about: 'Total number of silhouettes across all three flight depths.' },
    span: { default: 0.27, min: 0.19, max: 0.36, about: 'Wingspan relative to the width of the sky.' },
    spread: { default: 0.42, min: 0.24, max: 0.52, about: 'Vertical separation between flight paths.' },
    beats: { default: 5, min: 2, max: 8, about: 'Wing beats over the crossing.' },
    bank: { default: 0.13, min: -0.28, max: 0.28, about: 'Incline of the flock as it crosses the sun.' },
  },
  variants: {
    eclipse: { about: 'A tightly packed flight of broad wings covers a small sun.', params: { count: 15, span: 0.35, spread: 0.29, sun: 0.23 } },
    dusk: { about: 'Slow wings glide across a low amber sky at sunset.', parts: { sky: { colors: ['#ff9547', '#773560', '#fff2af'] } }, params: { beats: 2, sun: 0.45, bank: -0.18 }, speed: 0.76 },
    scouts: { about: 'A few small, fast silhouettes climb into the distance.', params: { count: 6, span: 0.2, bank: 0.28, beats: 7 }, speed: 1.3, scale: 0.8 },
  },
  build(fx) { crossing(fx, false); },
  reduced(fx) { crossing(fx, true); },
});

function crossing(fx: Fx, calm: boolean) {
  const { radius, sun, count, span, spread, beats, bank } = fx.p as Record<'radius' | 'sun' | 'count' | 'span' | 'spread' | 'beats' | 'bank', number>;
  const size = radius * Math.sqrt(fx.intensity);
  const open = keys([0, 0], [0.14, 1], [0.83, 1], [0.97, 0]);
  const crossingSize = keys([0, 0], [0.14, 1], [0.8, 1], [0.87, 0]);
  // Additive wings cannot darken the sky. Reserve light for their backlit edges.
  const additive = fx.look.blend === 'add';
  fx.shape(skyBreak, {
    name: 'sky', size: u => size * open(u), color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { sun, drift: u => (calm ? 0.25 : 1.7) * u, exposure: additive ? 0.55 : 1 },
  });
  for (const rank of [2, 1, 0]) {
    const name = ['nearWings', 'flock', 'farWings'][rank];
    const total = Math.floor((Math.round(count) + 2 - rank) / 3);
    const tone = fx.recoloured(name, true) ? 1 : (fx.recoloured(name) ? 0.23 : 0.012) + 0.065 * rank;
    for (let i = 0; i < total; i++) {
      const a = fx.rand.range(0, 1);
      const b = fx.rand.range(0, 1);
      const lane = ((0.5 + i * 0.618 + 0.29 * rank + 0.16 * (b - 0.5)) % 1) * 2 - 1;
      const delay = (0.5 - (i + 0.66 * a) / total) * (0.51 + 0.033 * rank) + 0.07 * rank;
      const pass = (u: number) => (calm ? 0.3 + 0.25 * u : u * 1.91 - 0.47) + delay;
      const beat = (u: number) => 6.283 * (b + u * beats * (0.85 + 0.31 * a) * (1 + rank * 0.15) * (calm ? 0.15 : 1));
      // Leave room for filtering around the tips without changing wingspan.
      const width = 1.22 * size * span * (1 - 0.29 * rank) * (0.69 + 0.34 * a);
      fx.shape(shadowFlight, {
        name, color: rank === 0 ? 'primary' : rank === 1 ? 'secondary' : 'accent', glow: 0,
        size: u => {
          const t = pass(u);
          const k = Math.max(0, Math.min(1, (Math.min(t, 1 - t) - 0.01) / 0.28));
          return width * k * k * (3 - 2 * k) * (calm ? open(u) : crossingSize(u));
        },
        pos: u => {
          const x = 1.64 * (Math.min(1, Math.max(0, pass(u))) - 0.5);
          const y = lane * spread + x * bank + 0.042 * Math.sin(beat(u) * 0.5 + i + rank * 9);
          const travel = calm ? size * open(u) : size;
          return [x * travel, y * travel];
        },
        rot: u => bank + 0.32 * Math.sin(4 * pass(u) + 5 * a),
        p: { beat, tone, rim: additive ? 0.12 + 0.045 * rank : 0 },
      });
    }
  }
  fx.sound('whoosh', { at: 0.82, volume: 0.32 });
}
