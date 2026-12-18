import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { splitPost } from '../../shapes/split-post.ts';

type Param = 'radius' | 'height' | 'depth' | 'strain' | 'turn' | 'splinters' | 'speed' | 'dust';
const duration = 1.12;
const teeth = [-0.45, 0.08, -0.83, 0.87, -0.17, 0.4, -0.55, 0.74, 0.34];

function postMotion(calm: boolean) {
  return function build(fx: Fx<Param>) {
    const { radius, height, depth, strain, turn, splinters, speed, dust } = fx.p as Record<Param, number>;
    const k = Math.sqrt(fx.intensity);
    const knot = Math.sin(fx.rand.angle()) * 0.31;
    const throwSpeed = speed * (calm ? 0.52 : 1) * k;
    const snap = strain / duration;
    const split = (u: number) => ease.out(Math.min(1, Math.max(0, (u - snap) / 0.13)));
    const swing = (u: number) => turn * (calm ? 0.35 : 1) * ease.out(Math.max(0, Math.min(1, (u - snap) / 0.46)));
    const shrink = keys([0, 1], [0.65, 1], [0.79, 0.76], [0.93, 0]);

    // The top rotates out around the fracture, not around the middle of its bounding box.
    for (const side of [-1, 1]) {
      const upper = side > 0;
      const weight = upper ? shrink : keys([0, 1], [0.69, 1], [0.88, 0.5], [0.96, 0]);
      fx.shape(splitPost, {
        name: upper ? 'timber' : 'stump', dur: duration,
        size: [u => radius * weight(u) / 0.86, u => height * weight(u)],
        pos: u => {
          const arm = 0.54 * height * weight(u);
          if (!upper) return [0, -arm - height * 1.32 * (1 - weight(u))];
          const angle = swing(u);
          const flight = Math.max(0, u * duration - strain - 0.08);
          const drop = (calm ? 0.65 : 2.35) * fx.look.gravity * flight * flight;
          const drift = (calm ? 0.32 : 0.95) * flight + 0.5 * fx.look.wind * flight * flight;
          return [arm * Math.sin(angle) + radius * 1.16 * split(u) + drift, arm * Math.cos(angle) + depth * height * split(u) - drop];
        },
        rot: u => upper ? -swing(u) : 0,
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
        p: { side, depth, knot: upper ? knot : -knot - 0.12, open: split },
      });
    }

    // The dark fissure advances tooth by tooth, with a sliver of exposed fibre on its lip.
    const trace = keys([0, 0], [0.23, 0.26], [0.38, 0.29], [0.6, 0.67], [0.71, 0.71], [1, 1]);
    for (const rim of [false, true]) {
      fx.ribbon({
        name: 'crack', dur: strain + 0.055, segments: 48, head: u => trace(u * (strain + 0.055) / strain),
        path: s => {
          const j = Math.min(7, Math.floor(s * 8));
          const y = teeth[j]! + (teeth[j + 1]! - teeth[j]!) * (s * 8 - j);
          return [(2*s - 1) * radius, height * depth * y + (rim ? 0.024 : 0)];
        },
        width: u => (rim ? 0.038 : 0.087) * (0.6 + u) * fall(0.84)(u),
        color: rim ? 'core' : 'ink', glow: 0,
      });
    }

    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'splinters', at: strain, count: Math.ceil(splinters * fx.intensity / 2), emit: 0.054,
        from: { shape: 'point', at: [side * radius * 0.65, 0] },
        sprite: 'shard', dir: side > 0 ? 0.38 : Math.PI - 0.38, spread: 1.9,
        speed: [throwSpeed * 0.46, throwSpeed], gravity: 8, drag: 2.25, life: [0.31, 0.56],
        size: [0.061, 0.115], aspect: [2.1, 3.7], spin: calm ? [-2, 2] : [-9, 9],
        sizeOver: fall(0.38, ease.in), color: ['accent', 'primary', 'secondary'], glow: 0,
      });
    }
    fx.sprites({
      name: 'sawdust', at: strain * 0.82, emit: 0.17, count: Math.round(dust * fx.intensity),
      from: { shape: 'line', from: [-radius, -0.06], to: [radius, 0.06] },
      sprite: 'mote', life: [0.28, 0.56], dir: Math.PI * 0.5, spread: 5.7,
      speed: [0.22 * throwSpeed, 0.75 * throwSpeed], drag: 3.1, gravity: 4.6,
      size: [0.027, 0.062], sizeOver: ramp(1, 0, ease.in), color: ['core', 'accent', 'secondary'], glow: 0.16,
    });
    fx.signal('snap', strain);
    fx.sound('pop', { at: strain * 0.35, pitch: 1.42, volume: 0.32 });
    fx.sound('hit', { at: strain, pitch: 0.81, volume: 0.92 });
    fx.feel({ at: strain, shake: 0.11, hitstop: 24 });
  };
}

export default defineEffect({
  id: 'destruction.wooden-post-snap',
  title: 'Wooden post snap',
  category: 'destruction',
  use: 'Place at the break in an upright wooden post as a crack runs across the grain and the top snaps sideways.',
  find: {
    en: ['wooden post cracking and snapping', 'splintering fence post', 'wood pole snaps in half', 'timber support breaking', 'cracked wooden stake'],
    zh: ['木柱开裂折断', '栅栏木桩断裂', '木杆折断', '木屑飞溅', '支柱断成两截'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration, extent: 2.35, extentMax: 3.1,
  kind: 'debris', objects: ['stump', 'timber'],
  params: {
    radius: { default: 0.41, min: 0.26, max: 0.58, about: 'Half the thickness of the upright post.' },
    height: { default: 1.21, min: 0.86, max: 1.48, about: 'Length scale of the two pieces on either side of the break.' },
    depth: { default: 0.24, min: 0.12, max: 0.36, about: 'How far the torn fibres project into the other half.' },
    strain: { default: 0.29, min: 0.18, max: 0.38, about: 'Seconds for the crack to reach the far side and snap.' },
    turn: { default: 1.64, min: 0.8, max: 2.36, about: 'Angle in radians through which the upper section swings.' },
    splinters: { default: 16, min: 6, max: 32, about: 'Number of long wood slivers released at the snap.' },
    speed: { default: 5.9, min: 3.6, max: 7.6, about: 'Launch speed of the fastest splinters in units per second.' },
    dust: { default: 23, min: 8, max: 48, about: 'Number of fine sawdust grains shaken free.' },
  },
  variants: {
    oak: {
      about: 'A stout oak beam strains slowly before shedding thick honey-coloured chips.',
      colors: ['#bb773d', '#582f1d', '#ffcf85', '#fff0ce'], params: { radius: 0.57, strain: 0.38, turn: 1.08, depth: 0.32, dust: 38 },
    },
    stake: {
      about: 'A slim pale fence stake breaks quickly and pitches far over with a few long slivers.',
      colors: ['#e4be82', '#81533c', '#ffe9af'], speed: 1.22, params: { radius: 0.26, strain: 0.2, turn: 2.27, splinters: 8, dust: 9 },
    },
    rotten: {
      about: 'A short weathered piling disintegrates into a dense, close cloud of grey driftwood flakes.',
      colors: ['#958477', '#433f48', '#ddcfaa'], params: { height: 0.9, depth: 0.35, speed: 3.7, splinters: 32, dust: 48 },
    },
  },
  build: postMotion(false), reduced: postMotion(true),
});
