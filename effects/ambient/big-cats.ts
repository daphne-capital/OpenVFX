import { clamp01, defineEffect, ease, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';

type Params = 'length' | 'bend' | 'stride' | 'wave' | 'thickness' | 'dust' | 'sparks' | 'streaks' | 'shock';

/** Strides in one loop of 1 s: two, so the loop closes on whole drawings in the stepped themes. */
const STRIDE_DUR = 0.5;
/** Where the stride's moments fall, as shares of one stride, which starts at the snap: the snap ends, the glide ends. */
const SNAP = 0.14;
const GLIDE = 0.42;
/** How much a full coil shortens the spine, as a share of its length. */
const SQUEEZE = 0.32;
/** How far under the spine the ground is, in units: the paws push off from there. */
const GROUND = 0.95;
/** How far the snap straightens the spine past straight, as a share of the coil. */
const OVER = 0.22;

/** The coil at a moment of the stride: 1 a tight arc, 0 straight, below 0 thrown past straight. */
function coil(phi: number): number {
  if (phi < SNAP) return lerp(1, -OVER, ease.outCubic(phi / SNAP));
  if (phi < GLIDE) return -OVER * (1 - ease.smooth((phi - SNAP) / (GLIDE - SNAP)));
  return ease.smooth((phi - GLIDE) / (1 - GLIDE)) ** 1.3;
}

/** Where the bend sits along the spine, 0 at the hips and 1 at the shoulders: it gathers back from the shoulders, then the snap runs forward through it. */
function centre(phi: number): number {
  if (phi < SNAP) return lerp(0.3, 1.08, ease.outCubic(phi / SNAP));
  if (phi < GLIDE) return 1.08;
  return lerp(0.9, 0.3, ease.smooth((phi - GLIDE) / (1 - GLIDE)));
}

/** How far forward the body has been thrown, as a share of the stride: it jumps at the snap and settles back as the next coil starts. */
function thrown(phi: number): number {
  if (phi < SNAP) return ease.smooth(phi / SNAP) - 0.4;
  return 0.6 * (1 - ease.smooth((phi - SNAP) / (1 - SNAP))) - 0.4;
}

/** The spine's point at place s (0 hips, 1 shoulders) and moment phi of the stride. */
function spine(fx: Fx<Params>, calm: boolean) {
  const length = fx.p.length;
  const bend = fx.p.bend * (calm ? 0.55 : 1);
  const stride = fx.p.stride * (calm ? 0.25 : 1);
  const mix = clamp01(fx.p.wave);
  return (s: number, phi: number): [number, number] => {
    const g = coil(phi);
    const arch = Math.sin(Math.PI * clamp01(s)) ** 0.9;
    const bump = Math.exp(-(((s - centre(phi)) / 0.36) ** 2));
    // A dome whose two ends curl down toward the ground: a tight arc, not a tent.
    const curl = 0.45 * (2 * s - 1) ** 2;
    const y = bend * g * ((1 - 0.7 * mix) * arch + 0.7 * mix * 1.1 * bump - curl + 0.3);
    const x = stride * thrown(phi) + (s - 0.5) * length * (1 - SQUEEZE * g);
    return [x, y];
  };
}

function body(fx: Fx<Params>, calm: boolean): void {
  const { length, thickness } = fx.p;
  const at = spine(fx, calm);
  const pos = (phi: number): number => at(0.5, phi)[0];
  // The spine, hips to shoulders: the thick body of the stride, fatter as it bunches and thinner as it throws.
  const ending = { size: ramp(1, 0, ease.in), alpha: keys([0, 1], [0.7, 1], [1, 0]) };
  const taper = (s: number): number => 0.3 + 0.7 * Math.sin(Math.PI * clamp01(s)) ** 0.6;
  fx.ribbon({
    name: 'spine', dur: STRIDE_DUR, path: at, head: 1, tail: 0,
    width: (u) => thickness * (1 + 0.28 * coil(u)), taper,
    color: ['secondary', 'primary', 'primary', 'accent'], alpha: 1, glow: 0.7, segments: 36, close: ending,
  });
  // The bend as a bright band that rides the back: it gathers back from the shoulders, then runs forward at the snap.
  const visible = (phi: number): number => {
    if (phi < SNAP) return 1;
    if (phi < GLIDE) return 1 - ease.smooth(clamp01((phi - SNAP) / 0.12));
    return clamp01(coil(phi) * 2.4);
  };
  fx.ribbon({
    name: 'wave', dur: STRIDE_DUR, path: at,
    head: (u) => clamp01(centre(u) + 0.13), tail: (u) => clamp01(centre(u) - 0.13),
    width: (u) => thickness * 0.6 * visible(u), taper: (s) => 0.35 + 0.65 * Math.sin(Math.PI * clamp01(s)) ** 0.5,
    color: ['accent', 'core'], alpha: 1, glow: 1, segments: 24, close: ending,
  });
  // The shadow on the ground under the body: it narrows as the cat coils and runs long as it throws itself.
  fx.shape(disc, {
    name: 'shadow', dur: STRIDE_DUR, pos: (u) => [pos(u), -GROUND],
    size: [(u) => 0.5 * length * (1 - 0.55 * SQUEEZE * coil(u)) + 0.3, 0.2],
    color: 'accent', color2: 'primary', alpha: 0.4, glow: 0, p: { radius: 0.9, hole: -1, bloom: 0.5 },
    close: { size: ramp(1, 0, ease.in), alpha: ramp(1, 0, ease.in) },
  });
  if (!calm) {
    // A ring of force that leaves the arch as the spine snaps straight.
    fx.shape(ring, {
      name: 'shock', dur: STRIDE_DUR, pos: (u) => [at(0.4, 0)[0] + length * 0.25 * u, at(0.4, 0)[1] + 0.1],
      size: (u) => fx.p.shock * (0.3 + 0.95 * ease.outCubic(clamp01(u / 0.4))),
      color: 'primary', color2: 'core', alpha: (u) => Math.min(clamp01(u / 0.08 + 0.05), clamp01(1 - u / 0.4)), glow: 0.8,
      p: { radius: ramp(0.3, 0.92, ease.outCubic), width: ramp(0.2, 0.03, ease.out) },
      close: { size: ramp(1, 0, ease.in) },
    });
    // Ground kicked up behind the hind paws as they push off at the snap.
    const hip = at(0, 0)[0];
    fx.sprites({
      name: 'dust', sprite: 'puff', dur: STRIDE_DUR, count: fx.p.dust, emit: 0.05, life: [0.3, 0.46],
      from: { shape: 'box', w: 0.5, h: 0.12, at: [hip, -GROUND] }, dir: 2.7, spread: 0.8, speed: [1.5, 4], drag: 2.5, gravity: -0.8,
      size: [0.16, 0.3], sizeOver: ramp(0.6, 1.5), color: ['accent', 'secondary'], alpha: 0.6, alphaOver: fade0(), glow: 0.2,
      close: { size: ramp(1, 0, ease.in) },
    });
    // Sparks thrown off the arch as it straightens.
    fx.sprites({
      name: 'sparks', sprite: 'spark', dur: STRIDE_DUR, count: fx.p.sparks, emit: 0.08, life: [0.25, 0.45],
      from: { shape: 'box', w: length * 0.5, h: 0.2, at: [pos(0), fx.p.bend * 0.7] }, dir: 0.6, spread: 1.1, speed: [3, 8], drag: 3, gravity: 4,
      size: [0.05, 0.1], aspect: [2, 4], sizeOver: fall(0.3), alphaOver: keys([0, 0.1], [0.12, 1], [0.6, 1], [1, 0]), color: ['core', 'primary', 'accent'], glow: 1,
      close: { size: ramp(1, 0, ease.in) },
    });
    // Air tearing past the back, streaming the other way from the run.
    fx.sprites({
      name: 'streaks', sprite: 'spark', rate: fx.p.streaks, life: 0.25,
      from: { shape: 'box', w: length * 0.7, h: fx.p.bend + 1.1, at: [pos(0.5) + length * 0.4, fx.p.bend * 0.1] },
      dir: Math.PI, spread: 0.06, speed: [6, 10], size: [0.035, 0.06], aspect: [6, 10], color: ['primary', 'accent'],
      alpha: 0.65, alphaOver: fade0(), glow: 0.6, rot: 'velocity', close: { size: ramp(1, 0, ease.in) },
      each: (p: Particle): void => { p.alpha *= 1 - clamp01(Math.abs(p.x) / (length * 1.5)) * 0.5; },
    });
  }
  fx.sound('whoosh', { loop: true, volume: calm ? 0.15 : 0.3 });
}

/** A particle's fade that is full for most of its life and gone at the end. */
function fade0(): (u: number) => number {
  return keys([0, 0.2], [0.2, 1], [0.7, 0.8], [1, 0]);
}

export default defineEffect({
  id: 'ambient.big-cats',
  title: 'Big cat spine coil',
  category: 'ambient',
  use: 'A big cat is in a sprint. Play it on the cat, centred on its back and pointing the way it runs; each stride the spine coils into an arc and snaps straight.',
  find: {
    en: ['big cat', 'cheetah', 'sprint', 'spine', 'stride', 'gallop', 'pounce', 'predator run', 'body wave', 'animal run'],
    zh: ['大猫', '猎豹', '冲刺', '脊柱', '奔跑', '步伐', '猫科动物'],
  },
  events: ['buff.speed'],
  timing: 'loop',
  duration: 1,
  release: 0.5,
  extent: 2.8,
  extentMax: 5.2,
  elemental: true,
  params: {
    length: { default: 3, min: 1.8, max: 4.4, about: 'Length of the spine in units, from hips to shoulders when straight.' },
    bend: { default: 0.9, min: 0.2, max: 1.5, about: 'How high the back arches at the tightest point of the coil: 0.2 a shallow flex, 1.5 a tight arc.' },
    stride: { default: 0.8, min: 0, max: 1.8, about: 'How far the snap throws the body forward each stride, in units: 0 holds it in place.' },
    wave: { default: 0.55, min: 0, max: 1, about: 'How much of the bend is a wave travelling along the back: 0 is one whole arch, 1 a hump that runs hips to shoulders and back.' },
    thickness: { default: 0.42, min: 0.14, max: 0.7, about: 'Width of the body at its middle, in units.' },
    dust: { default: 7, min: 0, max: 20, about: 'Puffs of ground kicked up by the hind paws at each push-off: 0 for none.' },
    sparks: { default: 9, min: 0, max: 28, about: 'Sparks thrown off the arch as it snaps straight: 0 for none.' },
    streaks: { default: 7, min: 0, max: 18, about: 'Streaks of air per second tearing back past the cat: 0 for none.' },
    shock: { default: 1, min: 0.4, max: 1.7, about: 'Size of the ring of force that leaves the arch at the snap.' },
  },
  variants: {
    sprint: { about: 'A flat-out sprint: faster strides, a long throw, a tight arch and many streaks.', speed: 1.35, params: { stride: 1.5, bend: 1.2, streaks: 16, dust: 12 } },
    stalk: { about: 'A low, slow stalk: a shallow smooth wave with no dust, sparks or streaks.', speed: 0.6, params: { bend: 0.4, stride: 0.2, wave: 1, thickness: 0.28, dust: 0, sparks: 0, streaks: 0, shock: 0.5 } },
    ember: { about: 'A fire-coloured cat shedding a heavy shower of sparks.', colors: ['#ff7a1a', '#c2260a', '#ffd36b'], glow: 1.4, params: { sparks: 26, shock: 1.4 } },
    frost: { about: 'A snow cat in pale blue, kicking up thick clouds of powder and no sparks.', colors: ['#bfe6ff', '#4f93d8', '#ffffff'], params: { dust: 20, sparks: 0, length: 3.4 } },
    coil: { about: 'A short, thick, tightly coiled body that arches high and barely moves forward.', params: { length: 2, bend: 1.5, thickness: 0.62, stride: 0.2, wave: 0.2, streaks: 0 } },
  },
  source: 'big-cats/spine-coil-pulse',
  build(fx) {
    body(fx, false);
  },
  reduced(fx) {
    body(fx, true);
  },
});
