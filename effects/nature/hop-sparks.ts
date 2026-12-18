import { defineEffect, ease, fall } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { burst } from '../../shapes/basic.ts';
import { hopFinch, hopPerch } from '../../shapes/hop-sparks.ts';

const clamp = (u: number) => Math.max(0, Math.min(1, u));
const arc = (u: number) => 4 * u * (1 - u);

function flock(fx: Fx, calm: boolean) {
  const p = fx.p;
  const step = p.spacing!;
  const hop = p.airtime!;
  const start = 0.14;
  const last = start + 2 * p.stagger! + hop;
  const settle = Math.max(1.5, last + 0.36);
  const k = Math.sqrt(fx.intensity);
  const base = (i: number) => (i - 1.5) * step;
  const appear = (t: number) => ease.outCubic(clamp(t / 0.135)) * ease.outCubic(clamp((settle - t) / 0.25));

  const fence = 1.5 * step + 0.35;
  fx.shape(hopPerch, {
    name: 'posts', dur: settle, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
    pos: u => [0, -p.postHeight! * 0.9 * appear(u * settle)],
    size: [fence, u => p.postHeight! * appear(u * settle)],
    p: { pitch: step / fence, breadth: u => 0.39 * appear(u * settle) / fence },
  });
  const showers: { time: number; tap: number; strength: number; count: number }[] = [];

  // The leading bird clears each perch before its neighbour takes it.
  for (let i = 2; i >= 0; i--) {
    const at = start + (2 - i) * p.stagger!;
    const x = base(i);
    const height = p.height! * (calm ? 0.32 : 1) * (0.90 + 0.10 * i);
    const radius = p.birdSize! * (i === 1 ? 0.87 : 1);
    const phase = (t: number) => clamp((t - at) / hop);
    const lift = (t: number) => arc(phase(t));
    const foot = (t: number) => height * lift(t);
    const stretch = (t: number) => 1 + lift(t) * 0.10 - 0.22 * arc(clamp((t - at - hop) / 0.145));
    const sy = (t: number) => radius * appear(t) * stretch(t);
    const jitter = fx.rand.angle();

    // A short broken filament follows the toes. In the relay it runs back along
    // the same arc, from the rightmost cap down the line to the left.
    const path = (s: number) => {
      const f = p.reverse! > 0.5 ? 1 - s : s;
      const tooth = Math.sin(s * Math.PI * 11 + jitter) * arc(s) * p.kink!;
      return [x + f * step, height * arc(f) + tooth] as const;
    };
    fx.ribbon({
      name: 'charge', at, dur: hop * 1.6, segments: 28, path,
      head: u => clamp(u * 1.6), tail: u => clamp(u * 1.6 - 0.6),
      width: u => p.strand! * k * arc(u), taper: s => 0.65 + 0.35 * arc(s),
      color: ['secondary', 'primary', 'accent'], glow: 0.8,
    });
    fx.shape(burst, {
      name: 'charge', at, dur: hop, pos: path, size: u => k * 2.5 * p.strand! * arc(u),
      rot: u => jitter + u * 1.6, color: 'accent', color2: 'core', glow: 0.85,
      p: { spikes: 4, inner: 0.22, sharp: 1.9, jitter: 0.08 },
    });
    fx.shape(hopFinch, {
      name: 'birds', dur: settle, glow: 0, color: 'primary', color2: 'secondary', color3: 'accent',
      pos: u => [x + step * phase(u * settle), foot(u * settle) + 0.72 * sy(u * settle)],
      size: [u => radius * appear(u * settle) / stretch(u * settle), u => sy(u * settle)],
      rot: u => (calm ? 0 : 0.14) * Math.sin(phase(u * settle) * Math.PI * 2),
      p: { lift: u => lift(u * settle) * (calm ? 0.22 : 1) },
    });

    for (let beat = 0; beat < 2; beat++) {
      const time = at + hop * beat;
      const tap = x + (p.reverse! > 0.5 ? 1 - beat : beat) * step;
      const strength = (beat ? 1 : 0.93) * (calm ? 0.6 : 1);
      fx.shape(burst, {
        name: 'contact', at: time, dur: 0.19, pos: [tap, 0],
        size: u => 0.43 * strength * k * Math.pow(arc(u), 0.75),
        rot: fx.rand.angle(), color: 'accent', color2: 'core', glow: 0.7,
        p: { spikes: 7, inner: 0.24, sharp: 1.6, jitter: 0.32 },
      });
      showers.push({ time, tap, strength, count: p.sparks! * fx.intensity * (beat ? 1 : 0.8) });
    }
    fx.sound('sparkle', { at: at + hop, pitch: 1.02 + (2 - i) * 0.14, volume: 0.32 });
  }
  // Keep the flying sparks together in front of the flock.
  for (const { time, tap, strength, count } of showers) {
    fx.sprites({
      name: 'sparks', at: time, from: { shape: 'point', at: [tap, 0] }, sprite: 'spark',
      count, life: [0.23, 0.38], dir: Math.PI / 2, spread: 3.65,
      speed: [p.speed! * 0.66 * strength, p.speed! * strength], drag: 3.8, gravity: 9,
      size: [0.068, 0.102], aspect: [2.3, 3.9], sizeOver: fall(0.4),
      color: ['core', 'accent', 'primary'], glow: 0.9,
    });
  }
}

export default defineEffect({
  id: 'nature.hop-sparks',
  title: 'Sparks from hopping birds',
  category: 'nature',
  use: 'Place at the middle of a fence line to send three little birds hopping along it, scattering sparks from their feet.',
  find: {
    en: ['sparks from hopping birds', 'sparrows jumping between fence posts', 'songbird foot sparks', 'flock hopping on perches'],
    zh: ['小鸟跳跃溅出火花', '麻雀沿栅栏蹦跳', '鸟爪电火花', '小鸟跳上木桩'],
  },
  events: ['jump', 'land'],
  timing: 'once', duration: 1.66, extent: 3, extentMax: 3.8, center: [0, 0.4],
  elemental: true, kind: 'spray', objects: ['birds', 'posts'],
  params: {
    spacing: { default: 1.32, min: 1.14, max: 1.62, about: 'Distance between consecutive post caps.' },
    postHeight: { default: 0.54, min: 0.28, max: 0.88, about: 'Half the height of each fence post.' },
    birdSize: { default: 0.56, min: 0.4, max: 0.65, about: 'Size of each finch from its feet to its crown.' },
    height: { default: 0.94, min: 0.44, max: 1.37, about: 'Height of the hop above the post caps.' },
    airtime: { default: 0.42, min: 0.26, max: 0.5, about: 'Seconds in the air for a single hop.' },
    stagger: { default: 0.2, min: 0.08, max: 0.3, about: 'Seconds between neighbouring takeoffs.' },
    sparks: { default: 10, min: 4, max: 18, about: 'Number of streaks scattered by a landing.' },
    speed: { default: 5.1, min: 3.4, max: 6.6, about: 'Launch speed of the fastest spark at each landing.' },
    strand: { default: 0.095, min: 0.045, max: 0.15, about: 'Thickness of the trailing filament and its leading star.' },
    kink: { default: 0.038, min: 0.01, max: 0.15, about: 'Depth of each zigzag in the charged trail.' },
    reverse: { default: 0, min: 0, max: 1, about: 'Above half, send the charge back towards the previous post instead of following the birds.' },
  },
  variants: {
    electricPosts: {
      about: 'A blue electric spark leaps from post to post, leaving a zigzag of charge in its wake.',
      colors: ['#27cbff', '#5745cd', '#cefdff', '#ffffff'], parts: { birds: { off: true } },
      params: { reverse: 1, airtime: 0.29, stagger: 0.29, height: 0.62, strand: 0.14, kink: 0.14, sparks: 7, postHeight: 0.78 },
    },
    firetails: {
      about: 'Fast red finches kick up showers of gold embers with low, quick hops.',
      colors: ['#f35430', '#872554', '#ffc638'], params: { sparks: 17, speed: 6.4, height: 0.55, airtime: 0.29, stagger: 0.12 },
    },
    moonlit: {
      about: 'Small lilac birds bound high in a quiet procession with just a few stars and no visible fence.',
      colors: ['#b19afe', '#4948aa', '#8fffe4'], parts: { posts: { off: true } },
      params: { birdSize: 0.45, sparks: 5, height: 1.31, airtime: 0.49, stagger: 0.29, strand: 0.095 },
    },
  },
  build(fx) { flock(fx, false); },
  reduced(fx) { flock(fx, true); },
});
