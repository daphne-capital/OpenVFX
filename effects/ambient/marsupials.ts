import { clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { kangaroo, railFence } from '../../shapes/ambient-roo.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'size' | 'crouch' | 'angle' | 'reach' | 'tail' | 'fence' | 'dust' | 'trail';

const DURATION = 2.4;
// Seconds of crouching before the legs let go, and seconds the leap takes.
const LOAD = 0.9;
const FLIGHT = 1;
// The fence's length in units.
const FENCE_LENGTH = 1.8;

/** Both versions share one builder; `calm` is the reduced-motion one: it crouches and leaps the same, without the shake. */
function make(fx: Fx<Params>, calm: boolean): void {
  const Z = fx.p.size;
  const flat = fx.look.solid > 0;
  const k = Math.sqrt(fx.intensity);
  const R = fx.p.reach;
  const angle = (fx.p.angle * Math.PI) / 180;
  // One parabola from the take-off to the landing; its height follows from the launch angle and the reach.
  const H = (R * Math.tan(angle)) / 4;
  const arc = (s: number): [number, number] => [R * s, 4 * H * s * (1 - s)];
  // The roo's drawing is a square with its feet at 0.68 of the way down; its quad is a little larger than the animal.
  const quad = 1.15 * Z;
  const feet = 0.68 * quad;
  const leap = (t: number): number => clamp01((t - LOAD) / FLIGHT);
  const seconds = (u: number): number => u * DURATION;

  // It pops in, crouches low and holds, springs out and shrinks away as it clears the fence: out of frame.
  const scale = (u: number): number => {
    const t = seconds(u);
    if (t < 0.12) return ease.out(t / 0.12);
    const s = leap(t);
    if (t > LOAD + FLIGHT) return 0;
    if (s < 0.8) return 1 - 0.5 * s;
    return 0.6 * (1 - (s - 0.8) / 0.2);
  };
  const crouch = (u: number): number => {
    const t = seconds(u);
    const down = fx.p.crouch * ease.out(clamp01(t / (LOAD * 0.8)));
    return t < LOAD ? down : fx.p.crouch * (1 - clamp01((t - LOAD) / 0.08));
  };
  const air = (u: number): number => {
    const t = seconds(u);
    return t < LOAD ? 0 : clamp01((t - LOAD) / 0.1);
  };
  const turn = (u: number): number => {
    const t = seconds(u);
    if (t < LOAD) return 0;
    return 0.8 * Math.atan(Math.tan(angle) * (1 - 2 * leap(t)));
  };
  const place = (u: number): [number, number] => {
    const [x, y] = arc(leap(seconds(u)));
    return [x + 0.2 * quad * scale(u), y + feet];
  };
  // Everything on the stage grows in and leaves with the roo, so flat themes keep no ghost.
  const stage = keys([0, 0], [0.05, 1], [0.8, 1], [0.9, 0]);

  // ---- The fence it clears, half way along the leap and never taller than the arc's top.
  const fenceH = Math.min(fx.p.fence, 0.85 * H);
  fx.shape(railFence, {
    name: 'fence', dur: DURATION, loop: false, pos: [R / 2, fenceH / 2],
    size: [(u) => (FENCE_LENGTH / 2 + 0.12) * ease.out(stage(u)), (u) => (fenceH / 2 + 0.1) * ease.out(stage(u))],
    color: 'secondary', color2: 'accent', glow: 0.2, p: { posts: () => 4 },
  });

  // ---- Winding up: a ring of the ground's dust draws in under its feet as the legs load.
  const ringQuad = 1.6 * Z;
  if (flat) {
    fx.shape(solidRing, {
      name: 'load', dur: LOAD, loop: false, space: 'ground', pos: [0, 0], size: ringQuad, color: 'accent', color2: 'core', glow: 0,
      p: { radius: ramp(0.8, 0.3, ease.outCubic), width: keys([0, 0.05], [0.8, 0.12], [1, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'load', dur: LOAD, loop: false, space: 'ground', pos: [0, 0], size: ringQuad, color: 'accent', color2: 'core', glow: 0.8,
      alpha: keys([0, 0], [0.5, 0.7], [1, 0]), p: { radius: ramp(0.8, 0.3, ease.outCubic), width: ramp(0.05, 0.1) },
    });
  }
  fx.sprites({
    name: 'dust', loop: false, at: 0.05, sprite: 'puff', count: fx.p.dust * 0.4 * k, emit: LOAD * 0.8, life: [0.4, 0.8],
    from: { shape: 'box', w: 0.8 * Z, h: 0.05, at: [-0.5 * Z, 0.08] }, dir: Math.PI, spread: 1.2, speed: [0.3, 1], drag: 2,
    size: [0.1 * Z, 0.2 * Z], sizeOver: keys([0, 0.3], [0.35, 1], [1, 0]), alphaOver: keys([0, 0], [0.3, 0.6], [1, 0]),
    color: ['accent', 'secondary'], glow: 0.1,
  });

  // ---- The roo: crouched with its tail pressed down, then released in one long arc, tail flung back as a counterweight.
  fx.shape(kangaroo, {
    name: 'roo', dur: DURATION, loop: false, pos: place, rot: turn, size: (u) => quad * scale(u),
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.3,
    p: { crouch, air, tail: () => fx.p.tail },
  });

  // ---- The path it takes, drawn behind it and drawn in as it lands.
  const flightShare = FLIGHT / (FLIGHT + 0.4);
  fx.ribbon({
    name: 'trail', at: LOAD, dur: FLIGHT + 0.4, loop: false, path: (s) => {
      const [x, y] = arc(s);
      return [x, y + feet];
    },
    head: (u) => clamp01(u / flightShare), tail: (u) => clamp01((u / flightShare - 0.4) / 0.6),
    width: () => 0.28 * fx.p.trail, color: ['accent', 'core'], glow: 0.9,
  });

  // ---- The spring: a flash of dust and sparks off the ground as the legs let go, and again where it lands.
  if (flat) {
    fx.shape(solidRing, {
      name: 'launch', at: LOAD, dur: 0.3, loop: false, space: 'ground', pos: [0, 0], size: ringQuad, color: 'core', color2: 'accent', glow: 0,
      p: { radius: ramp(0.25, 0.9, ease.outCubic), width: ramp(0.14, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'launch', at: LOAD, dur: 0.3, loop: false, space: 'ground', pos: [0, 0], size: ringQuad, color: 'core', color2: 'accent', glow: 1,
      alpha: fall(0.2, ease.out), p: { radius: ramp(0.25, 0.9, ease.outCubic), width: ramp(0.12, 0.03, ease.outCubic) },
    });
  }
  fx.sprites({
    name: 'launch', loop: false, at: LOAD, sprite: 'spark', count: 10 * k, life: [0.2, 0.4], from: { shape: 'point', at: [0, 0.1] },
    dir: Math.PI / 2, spread: 2.6, speed: [3, 6], drag: 4, gravity: 6, size: [0.05, 0.09], aspect: [2.5, 4], sizeOver: fall(0.3),
    color: ['core', 'accent'], glow: 1,
  });
  fx.sprites({
    name: 'dust', loop: false, at: LOAD, sprite: 'puff', count: fx.p.dust * k, life: [0.35, 0.75], from: { shape: 'box', w: 0.6 * Z, h: 0.05, at: [-0.2 * Z, 0.08] },
    dir: Math.PI, spread: 1.4, speed: [1.5, 4], drag: 3, size: [0.12 * Z, 0.24 * Z], sizeOver: keys([0, 0.4], [0.3, 1], [1, 0]),
    alphaOver: keys([0, 0.8], [1, 0]), color: ['accent', 'secondary'], glow: 0.1,
  });
  fx.sprites({
    name: 'dust', loop: false, at: LOAD + FLIGHT - 0.05, sprite: 'puff', count: fx.p.dust * 0.8 * k, life: [0.3, 0.6],
    from: { shape: 'box', w: 0.5, h: 0.05, at: [R, 0.08] }, dir: Math.PI / 2, spread: 2.4, speed: [0.8, 2.5], drag: 3,
    size: [0.1 * Z, 0.2 * Z], sizeOver: keys([0, 0.4], [0.3, 1], [1, 0]), alphaOver: keys([0, 0.8], [1, 0]),
    color: ['accent', 'secondary'], glow: 0.1,
  });

  fx.sound('charge', { volume: 0.4 });
  fx.sound('whoosh', { at: LOAD, volume: 0.8 });
  if (!calm) fx.feel({ at: LOAD, shake: 0.08 });
}

export default defineEffect({
  id: 'ambient.marsupials',
  title: 'Kangaroo leap',
  category: 'ambient',
  use: 'A kangaroo or wallaby crouches, tail pressed to the ground, then springs in one long arc over a fence and out of sight. Play it at the animal\'s feet, facing right, as a wildlife moment or a spooked-animal event.',
  find: {
    en: ['kangaroo', 'kangaroo jump', 'wallaby', 'marsupial', 'leap', 'hop', 'jump over fence', 'outback', 'australia', 'animal jump'],
    zh: ['袋鼠', '袋鼠跳', '跳跃', '跳过栅栏', '有袋动物', '澳大利亚'],
  },
  events: ['jump', 'dash'],
  source: 'marsupials/spring-load',
  timing: 'once',
  duration: DURATION,
  extent: 3.8,
  center: [2.4, 0.9],
  extentMax: 5.6,
  params: {
    size: { default: 1.2, min: 0.7, max: 1.6, about: 'Size of the animal; 1 is about a unit and a quarter tall when standing.' },
    crouch: { default: 0.85, min: 0.3, max: 1, about: 'How deep it drops before the leap: 0.3 a slight bend, 1 flat to the ground with the tail pressed down.' },
    angle: { default: 50, min: 35, max: 60, about: 'Launch angle in degrees: 35 a low long bound, 60 a high lofted leap.' },
    reach: { default: 4.5, min: 4, max: 6, about: 'How far the leap carries, in units, from take-off to landing.' },
    tail: { default: 1, min: 0.5, max: 1.2, about: 'Length of the tail, which is the counterweight swung back in the air: 0.5 stubby, 1.2 long.' },
    fence: { default: 0.9, min: 0.5, max: 1.2, about: 'Height of the fence it clears, in units; never taller than the top of the arc.' },
    dust: { default: 14, min: 0, max: 30, about: 'Puffs of dust kicked up at take-off and landing; 0 for none.' },
    trail: { default: 1, min: 0.4, max: 2, about: 'Width of the streak that traces its path through the air.' },
  },
  variants: {
    joey: {
      about: 'A small, quick hop of a young animal: a short low arc, a stubby tail and little dust.',
      params: { size: 0.7, angle: 35, reach: 4, tail: 0.6, fence: 0.5, dust: 6 }, volume: 0.6,
    },
    boomer: {
      about: 'A huge red male clearing a tall fence in a high, long bound, with a great plume of dust.',
      colors: ['#c95a2a', '#6e2c14', '#ffb26b', '#fff0d6'], params: { size: 1.6, angle: 60, reach: 6, fence: 1.2, dust: 30, crouch: 1 }, shake: 2,
    },
    glide: {
      about: 'A low, flat, long-reaching bound with a shallow crouch and a long tail, for a fast escape across open ground.',
      params: { angle: 35, reach: 6, crouch: 0.4, tail: 1.2, trail: 1.6 }, speed: 1.2,
    },
    moonlit: {
      about: 'A pale blue night leap with no dust or fence, only a bright streak through the dark.',
      colors: ['#9fc4ff', '#3a4f8f', '#d6e6ff', '#ffffff'], params: { dust: 0, trail: 1.8 }, parts: { fence: { off: true }, dust: { off: true } }, volume: 0.5,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
