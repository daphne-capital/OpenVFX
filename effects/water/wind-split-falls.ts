import { defineEffect, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';

type Controls = 'sheetWidth' | 'drop' | 'drift' | 'split' | 'gust' | 'spray' | 'foam';
const turn = Math.PI * 2;

function waterfall(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { sheetWidth, drop, drift, split, gust, spray, foam } = fx.p as Record<Controls, number>;
    const phase = fx.rand.angle();
    const width = sheetWidth * Math.pow(fx.intensity, 0.2);
    const movement = calm ? 0.14 : 1;
    const close = {
      size: keys([0, 1], [0.55, 0.22], [0.79, 0]),
      alpha: keys([0, 1], [0.48, 1], [0.79, 0]),
    };
    const settle = { size: keys([0, 1], [0.32, 0]) };
    const push = drift + 0.75 * Math.tanh(fx.look.wind / 16);
    const down = Math.sign(fx.look.gravity);
    const depth = drop * down;
    const gustAt = (s: number, u: number) => movement * gust * Math.sin(turn * (u - 0.58 * s) + phase);

    fx.ribbon({ name: 'crest', path: (s, u) => [-0.53 * width + 0.85 * width * s,
      down * (0.03 + width * (0.09 * Math.sin(Math.PI * s) - 0.15 * s * s + 0.025 * movement * Math.sin(13 * s - turn * u * 2)))],
      width: width * 0.32, taper: s => Math.sin(Math.PI * s) ** 0.48, segments: 20,
      color: ['secondary', 'primary', 'core', 'primary'], glow: 0.1, close });

    // Both banks roll over one lip. The thin sheet catches the gust earlier and
    // travels farther, but the largest displacement stays above the landing.
    for (const light of [true, false]) {
      const name = light ? 'windSheet' : 'torrent';
      const bank = light ? 0.29 : -0.19;
      const span = width * (light ? 0.46 : 0.69);
      const reach = push + split * (light ? 0.65 : -0.35);
      const start = fx.rand.angle();
      const point = (s: number, u: number, across: number): Vec2 => {
        const bow = s * (2 - s);
        const fork = Math.max(0, (s - 0.2) / 0.8);
        const billow = Math.sin(Math.PI * s) * gustAt(s, u);
        const ripple = Math.sin(29 * s - turn * (calm ? 1 : 4) * u + start);
        const open = Math.min(1, s / 0.45);
        const x = 0.39 * (1 - Math.exp(-17 * s)) + bank * width * (0.27 + 0.73 * open * open * (3 - 2 * open))
          + reach * fork * fork * (1.6 - 0.6 * fork)
          + (light ? 1 : 0.44) * billow * bow + span * (across + 0.058 * movement * ripple * Math.sin(Math.PI * s));
        return [x, -depth * s];
      };
      const thickness = (s: number) => (1 - 0.42 * s + 0.065 * Math.sin(23 * s + start)) * (1 + 0.38 * s ** 10);
      fx.ribbon({ name, path: (s, u) => point(s, u, 0), width: span, taper: thickness,
        color: ['primary', 'secondary', 'secondary', 'accent'], segments: 42, glow: 0.04, close });
      fx.ribbon({ name, path: (s, u) => point(s, u, -0.11 * thickness(s)), width: span * 0.61,
        taper: thickness, color: ['core', 'primary', 'primary', 'accent', 'primary'], segments: 42, glow: 0.08, close });

      // Short strokes race through the fork. Accelerate them as the water drops,
      // growing and shrinking the ends so the wrap is invisible.
      for (let i = 0; i < 7; ++i) {
        const offset = (i + fx.rand.next()) / 7;
        const lane = fx.rand.range(-0.36, 0.36);
        const length = fx.rand.range(0.105, 0.28);
        const progress = (u: number) => (offset + (calm ? 1 : 3) * u) % 1;
        fx.ribbon({ name: 'flecks', segments: 9,
          path: (s, u) => {
            const p = progress(u);
            const h = p * (0.64 + 0.36 * p) * (1 - length) + s * length;
            return point(h, u, lane * thickness(h));
          },
          width: u => span * (i % 3 === 0 ? 0.25 : 0.17) * Math.sin(Math.PI * progress(u)) ** 0.6,
          taper: s => Math.sin(Math.PI * s) ** 0.65, color: i % 3 === 0 ? 'accent' : 'core', glow: 0.24, close });
      }

      const [x, y] = point(1, 0, 0);
      const radius = foam * (light ? 0.73 : 1);
      for (let i = 0; i < 2; ++i) {
        const t = (u: number) => (u * (calm ? 1 : 3) + i * 0.5 + 0.1) % 1;
        fx.ribbon({ name: 'ripples', segments: 24, path: (s, u) => {
          const r = radius * (0.46 + 0.85 * t(u));
          return [x + r * Math.cos(turn * s), y + r * 0.17 * Math.sin(turn * s)];
        }, width: u => 0.075 * radius * Math.sin(Math.PI * t(u)), taper: () => 1,
        color: ['primary', 'accent', 'primary'], glow: 0.08, close });
      }
      fx.ribbon({ name: 'foam', segments: 22, path: (s, u) => [x + (s - 0.5) * 1.36 * radius,
        y + radius * (0.05 + 0.067 * Math.sin(Math.PI * s) + 0.034 * Math.sin(21 * s + turn * u * (calm ? 1 : 4)))],
        width: radius * 0.32, taper: s => Math.sin(Math.PI * s) ** 0.6,
        color: ['primary', 'core', 'accent', 'core', 'primary'], glow: 0.14, close });
      fx.sprites({ name: 'foam', sprite: 'puff', from: { shape: 'box', at: [x, y], w: radius * 1.12, h: 0.16 },
        rate: 37 * fx.intensity, life: [0.28, 0.5], dir: Math.PI / 2, spread: 1.4, speed: [0.35 * radius, 1.8 * radius],
        gravity: 3 * radius, size: [0.11 * radius, 0.26 * radius], sizeOver: keys([0, 0.45], [0.33, 1], [1, 0]),
        color: ['accent', 'core', 'primary'], glow: 0.13, close: settle });
      fx.sprites({ name: 'spray', sprite: 'mote', from: { shape: 'line', from: [x - span / 3, y], to: [x + span / 3, y] },
        rate: spray * fx.intensity, life: [0.27, 0.5], dir: 1.32, spread: 1.15, speed: [1.4, calm ? 1.9 : 3.8],
        gravity: 12, size: [0.035, 0.078], sizeOver: keys([0, 0.6], [0.22, 1], [1, 0]),
        color: ['core', 'primary', 'accent'], glow: 0.22, close: settle });
    }

    fx.sprites({ name: 'spindrift', sprite: 'spark', rate: spray * fx.intensity, life: [0.32, 0.5],
      from: { shape: 'line', from: [0.39 + 0.35 * width, -0.24 * depth], to: [0.48 + 0.42 * width, -0.39 * depth] },
      dir: -0.42 * down, spread: 0.4, speed: [push * 0.85, push * 2.3], gravity: 13,
      size: [0.03, 0.057], aspect: [1.6, 3.4], sizeOver: keys([0, 0], [0.25, 1], [0.69, 0.8], [1, 0]),
      color: ['primary', 'core', 'accent'], glow: 0.28, close: settle });
    fx.sound('rain', { loop: true, volume: 0.35 + 0.3 * sheetWidth });
  };
}

export default defineEffect({
  id: 'water.wind-split-falls', title: 'Waterfall splitting in the wind', category: 'water',
  use: 'Place at the lip of a cliff where a crosswind peels a smaller stream away from the main waterfall.',
  find: {
    en: ['waterfall stream splitting in wind', 'windswept waterfall', 'forked cascade', 'water blown sideways', 'waterfall spray', 'split waterfall'],
    zh: ['风吹瀑布分流', '被风吹散的瀑布', '双股瀑布', '飞瀑水雾', '悬崖落水'],
  },
  events: ['weather.storm'], kind: 'liquid', objects: [], elemental: true,
  timing: 'loop', duration: 2, attack: 0.18, release: 0.55,
  center: [1.2, -2.2], extent: 2.85, extentMax: 4.2,
  params: {
    sheetWidth: { default: 1, min: 0.58, max: 1.38, about: 'Thickness of the water rolling over the lip.' },
    drop: { default: 4.4, min: 3.3, max: 5.2, about: 'Vertical distance from the ledge to the pool.' },
    drift: { default: 1.13, min: 0.45, max: 1.85, about: 'How far the crosswind carries the falling water sideways.' },
    split: { default: 1.48, min: 0.82, max: 2.05, about: 'Extra separation between the two streams at the pool.' },
    gust: { default: 0.44, min: 0.11, max: 0.74, about: 'Amplitude of the gusts rippling along the exposed sheet.' },
    spray: { default: 32, min: 10, max: 61, about: 'Rate of loose droplets blown from the fork and the pool.' },
    foam: { default: 0.78, min: 0.5, max: 1.1, about: 'Spread of foam and rings at the two landings.' },
  },
  variants: {
    gale: { about: 'A fierce gust throws the thinner sheet far out from the cliff.', params: { drift: 1.85, split: 2, gust: 0.72, spray: 58 } },
    trickle: { about: 'Two narrow, quiet threads spill from a low ledge.', params: { sheetWidth: 0.58, drop: 3.3, foam: 0.5, spray: 11 }, speed: 0.78 },
    flood: { about: 'A broad torrent pounds the pool in two close columns of foam.', params: { sheetWidth: 1.38, split: 0.9, drift: 0.49, foam: 1.1 }, speed: 1.2 },
  },
  build: waterfall(false), reduced: waterfall(true),
});
