import { clamp01, defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { drumStar } from '../../shapes/drum-hit-star.ts';

type Knob = 'height' | 'slant' | 'flight' | 'radius' | 'tail' | 'bars' | 'pulse' | 'sparks';

// One play is one drum onset. Overlapping notes get independent tails, even on a roll.
function build(fx: Fx<Knob>) {
  const { height, slant, flight, radius, tail, bars, pulse, sparks } = fx.p as Record<Knob, number>;
  const k = Math.sqrt(fx.intensity);
  const calm = fx.reduced;
  const travel = calm ? 0.23 : 1;
  const size = radius * k;
  const tilt = fx.rand.range(-0.32, 0.32);
  const drift = slant * travel * fx.rand.range(0.86, 1.12);
  const h = height * travel;
  const path = (t: number): Vec2 => [drift * (t - 1), h * (1 - t * (0.4 + 0.6 * t))];
  fx.sound('hit', { pitch: 0.66, volume: 0.52 });
  fx.signal('land', flight);

  // A hot centre stripe and two outriders close up on the same moving point.
  const span = flight + 0.11;
  for (const side of [-1, 0, 1]) {
    fx.ribbon({
      name: 'streamers', dur: span, segments: 18,
      path: (s, u) => {
        const now = span * u / flight;
        const head = Math.min(1, now);
        const end = Math.max(0, head - tail * clamp01((span - span * u) / 0.11));
        const [x, y] = path(end + (head - end) * s);
        return [x + side * size * (0.78 - 0.47 * s) * clamp01(now * 4) * travel, y];
      },
      taper: s => Math.sqrt(s), width: u => size * (side ? 0.19 : 0.59) * fall(flight / span)(u),
      color: side ? ['secondary', 'accent'] : ['secondary', 'primary', 'core'], glow: 0.44,
    });
  }

  // The landing plays out like a level meter: each pair kicks up and then collapses into the baseline.
  const pairs = Math.round(bars);
  const reach = k * pulse * (calm ? 0.58 : 1);
  for (let i = 1; i <= pairs; i++) {
    const lane = i / pairs;
    const peak = reach * (1.17 - 0.76 * lane) * fx.rand.range(0.74, 1.19);
    for (const side of [-1, 1]) {
      const x = side * reach * (0.27 + 1.13 * lane);
      const level = (u: number) => ease.outCubic(clamp01(u / 0.23)) * fall(0.23, ease.out)(u);
      fx.ribbon({
        name: 'beatBars', at: flight + 0.075 * lane, dur: 0.31, segments: 4,
        path: (s, u) => [x, (s - 0.19) * peak * level(u)], taper: () => 1,
        width: u => 0.76 * reach / pairs * fall(0.56)(u),
        color: i % 2 ? ['secondary', 'primary', 'accent'] : ['primary', 'accent', 'core'], glow: 0.26,
      });
    }
  }

  fx.sprites({
    name: 'sparks', at: flight, sprite: 'spark', count: sparks * fx.intensity,
    life: [0.24, 0.4], speed: [3.6 * reach, 6.9 * reach], dir: Math.PI / 2, spread: 2.54,
    drag: 3, gravity: 8 * travel, size: [0.05 * k, 0.078 * k], sizeOver: fall(0.18),
    aspect: [1.25, 2.6], color: ['core', 'primary', 'accent'], glow: 0.72,
  });

  const life = flight + 0.32;
  const hit = flight / life;
  fx.shape(drumStar, {
    name: 'star', dur: life, pos: u => path(Math.min(1, u / hit)),
    size: keys([0, size * 0.74], [0.085, size * 1.14], [hit - 0.06, size],
      [hit + 0.04, size * (calm ? 1.04 : 1.42)], [hit + 0.23, size * 0.98], [1, 0]),
    rot: u => tilt + travel * (Math.min(1, u / hit) - 1) * 1.14,
    color: 'accent', color2: 'secondary', color3: 'core', glow: 0.22,
  });
}

export default defineEffect({
  id: 'cosmic.drum-hit-star', title: 'Falling star on a drum hit', category: 'cosmic',
  use: 'Play once per drum hit at the landing point to drop a single star, muting the built-in hit with volume: 0 for a live drum track.',
  find: {
    en: ['falling stars synced to drums', 'one falling star per drum hit', 'shooting star on the beat', 'kick drum star drop', 'rhythm game star notes'],
    zh: ['跟随鼓点坠落的星星', '每次敲鼓落下一颗星', '节奏游戏星形音符', '鼓点流星'],
  },
  events: ['hit.light'], timing: 'once', duration: 0.9, elemental: true,
  extent: 2.36, center: [0, 1.34], extentMax: 3.48, kind: 'trail', objects: [],
  params: {
    height: { default: 2.84, min: 1.6, max: 3.7, about: 'Height of the star above its landing point at the drum hit.' },
    slant: { default: 1.14, min: -1.65, max: 1.65, about: 'Horizontal distance covered during the drop, negative for leftward travel.' },
    flight: { default: 0.38, min: 0.24, max: 0.47, about: 'Seconds from the drum onset to the star touching down.' },
    radius: { default: 0.58, min: 0.36, max: 0.78, about: 'Tip radius of the star in flight.' },
    tail: { default: 0.74, min: 0.28, max: 1, about: 'Fraction of the descent traced by the streamers.' },
    bars: { default: 6, min: 3, max: 10, about: 'Level meter columns on each side of the landing.' },
    pulse: { default: 1.14, min: 0.72, max: 1.58, about: 'Reach of the landing pulse and spark fan.' },
    sparks: { default: 14, min: 5, max: 29, about: 'Number of sparks thrown up at touchdown.' },
  },
  variants: {
    kick: { about: 'A broad, heavy star drops straight down and drives a wide bass pulse.',
      params: { radius: 0.76, slant: 0, pulse: 1.55, bars: 4 }, pitch: 0.72 },
    snare: { about: 'A quick leftward cut lands in a dense spray of bright sparks.',
      params: { flight: 0.25, slant: -1.54, sparks: 28, bars: 9 }, colors: ['#ff8759', '#dc316f', '#ffda79'] },
    hiHat: { about: 'A small cyan note with a clipped tail keeps fast top-line rhythms clear.',
      params: { radius: 0.38, height: 2.12, flight: 0.26, tail: 0.3, pulse: 0.8, sparks: 5 },
      colors: ['#3eeaf7', '#4165df', '#bcfff4'], pitch: 1.5 },
  },
  build, reduced: build,
});
