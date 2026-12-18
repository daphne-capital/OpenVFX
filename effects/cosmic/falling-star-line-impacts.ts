import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, SpritesSpec, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { fallingStarGem } from '../../shapes/falling-star-line-impacts.ts';

type Params = 'count' | 'span' | 'height' | 'slant' | 'sweepTime' | 'starSize' | 'tail' | 'shock' | 'sparks';

function volley(calm: boolean) {
  return function build(fx: Fx<Params>) {
    const { count, span, height, slant, sweepTime, starSize, tail, shock, sparks } = fx.p;
    const n = Math.round(count);
    const weight = Math.sqrt(fx.intensity);
    // Keep a quick volley legible: the next few beats replace the previous impacts.
    const beat = sweepTime / (n - 1);
    const flight = Math.min(0.42, 3.5 * beat);
    const linger = Math.min(1, beat / 0.15);
    const flat = fx.look.solid > 0;
    const range = calm ? 0.28 : 1;
    fx.sound('whoosh', { volume: 0.38, pitch: 1.3 });

    const debris: SpritesSpec[] = [];
    for (let i = 0; i < n; i++) {
      const lane = i / (n - 1);
      const launch = lane * sweepTime;
      const hit = launch + flight;
      const x = (lane - 0.5) * span;
      const ground: Vec2 = [x, 0];
      const radius = starSize * weight * fx.rand.range(0.92, 1.08);
      const h = height * range;
      const drift = slant * range;
      const roll = fx.rand.range(-0.3, 0.3);
      const reach = shock * weight * (calm ? 0.72 : 1);
      // The tail follows the same accelerating path back from the gem, then runs into the hit.
      const left = (u: number) => 1 - u * (0.45 + 0.55 * u);
      const path = (t: number): Vec2 => [x - drift * t, h * t];
      const chase = Math.min(0.105, 0.82 * sweepTime / (n - 1));
      const trailTime = flight + chase;
      const follow = (s: number, u: number) => {
        const t = left(Math.min(1, u * trailTime / flight));
        const length = Math.min(1 - t, tail * Math.min(1, (1 - u) * trailTime / chase));
        return t + (1 - s) * length;
      };
      fx.ribbon({
        name: 'tails', at: launch, dur: trailTime, segments: 12,
        path: (s, u) => path(follow(s, u)), taper: s => Math.sqrt(s),
        width: keys([0, radius * 0.82], [0.76, radius * 0.82], [1, 0]),
        color: ['secondary', 'primary', 'accent', 'core'], glow: 0.52,
      });
      fx.shape(fallingStarGem, {
        name: 'stars', at: launch, dur: flight, pos: u => path(left(u)),
        size: keys([0, 0], [0.18, radius], [0.86, radius * 1.09], [1, radius * 0.84]),
        rot: u => roll + range * (u - 0.5) * 1.5,
        color: 'accent', color2: 'secondary', color3: 'core', glow: 0.28,
      });
      const ripple = Math.min(reach, 0.58 * span / (n - 1));
      fx.shape(ring, {
        name: 'ripples', at: hit, dur: 0.36 * linger, pos: ground, space: 'ground',
        size: [ripple * 1.36, ripple * 0.74], color: 'secondary', color2: 'primary', glow: 0.42,
        p: { radius: ramp(0.09, 0.63, ease.outCubic), width: ramp(0.23, 0, ease.in), bloom: 0.36 },
        alpha: fall(0.44),
      });
      fx.shape(fallingStarGem, {
        name: 'impacts', at: hit, dur: 0.34 * linger, pos: ground, rot: roll,
        size: keys([0, radius * 1.4], [0.14, reach * 1.14], [0.54, radius * 0.91], [1, 0]),
        color: 'accent', color2: 'primary', color3: 'core', glow: 0.32,
        p: { rays: fall(0.22, ease.outCubic), notch: ramp(0.25, 0.42, ease.outCubic) },
      });
      debris.push({
        name: 'sparks', at: hit, from: { shape: 'point', at: ground }, sprite: 'spark',
        count: sparks * fx.intensity, life: [0.24, 0.46], dir: Math.PI / 2, spread: 1.24,
        speed: [reach * 3.4, reach * 6.8], gravity: 12, drag: 2.4,
        size: [0.047 * weight, 0.087 * weight], sizeOver: fall(0.36), aspect: [1.3, 2.4],
        color: ['core', 'accent', 'primary'], glow: 0.8, alphaOver: flat ? 1 : fall(0.45),
      });
      fx.sound('sparkle', { at: hit, pitch: 0.85 + lane * 0.56, volume: 0.32 });
      fx.sound('hit', { at: hit, pitch: 1.22, volume: 0.24 });
    }
    for (const fan of debris) fx.sprites(fan);
    fx.feel({ at: flight + sweepTime, shake: 0.12 });
  };
}

export default defineEffect({
  id: 'cosmic.falling-star-line-impacts',
  title: 'Falling star line impacts',
  category: 'cosmic',
  use: 'Place at the midpoint of a ground line to send a volley of shooting stars striking along it from left to right.',
  find: {
    en: ['falling star line impacts', 'starfall barrage', 'shooting stars strike in a row', 'sequential meteor hits', 'star shower along a line'],
    zh: ['流星直线冲击', '群星坠落', '流星雨连续打击', '一排星星砸地', '星落连击'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.58, elemental: true,
  extent: 3.55, extentMax: 4.85, center: [-0.32, 1.55],
  kind: 'trail', objects: [],
  params: {
    count: { default: 5, min: 3, max: 7, about: 'Number of stars striking the line.' },
    span: { default: 4.4, min: 3.1, max: 5.6, about: 'Distance between the first and last hits.' },
    height: { default: 4, min: 2.6, max: 5.2, about: 'Height where the stars appear.' },
    slant: { default: 0.95, min: 0, max: 1.75, about: 'Horizontal travel during descent; 0 drops straight down.' },
    sweepTime: { default: 0.52, min: 0.28, max: 0.64, about: 'Seconds from the first strike to the last.' },
    starSize: { default: 0.45, min: 0.28, max: 0.56, about: 'Radius of each faceted star.' },
    tail: { default: 0.59, min: 0.28, max: 0.92, about: 'Fraction of the descent traced by each luminous tail.' },
    shock: { default: 0.79, min: 0.52, max: 1.05, about: 'Reach of the ground ripples and impact bursts.' },
    sparks: { default: 7, min: 3, max: 13, about: 'Sparks thrown up by each landing.' },
  },
  variants: {
    sunLances: { about: 'Three broad golden stars spear straight down for a heavy strike.', colors: ['#ffaa28', '#e34518', '#fff380'], params: { count: 3, slant: 0, starSize: 0.49, shock: 1.05, tail: 0.9 } },
    frostRain: { about: 'Seven blue ice stars sweep across a wide front in quick succession.', colors: ['#199fd6', '#283093', '#49d3ea'], params: { count: 7, span: 5.6, sweepTime: 0.56, starSize: 0.4, shock: 0.74, tail: 0.82 }, speed: 1.2 },
    wishingStars: { about: 'Short pink trails land softly in a compact row without throwing sparks.', colors: ['#ee76d2', '#864cff', '#ffde88'], parts: { sparks: { off: true } }, params: { span: 3.2, height: 2.8, tail: 0.32, sweepTime: 0.64 }, speed: 0.8 },
  },
  build: volley(false),
  reduced: volley(true),
});
