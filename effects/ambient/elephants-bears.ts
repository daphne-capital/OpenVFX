import { bump, defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { shaft } from '../../shapes/ambient-elephants-bears.ts';
import { disc } from '../../shapes/basic.ts';

type Params = 'density' | 'lift' | 'spread' | 'beam' | 'motes' | 'puffSize' | 'coat';

// Three seconds: a whole number of drawings at 15 and at 12 a second, and twice the longest life of a puff.
const PERIOD = 3;
// Seconds the ending takes after stop().
const RELEASE = 0.8;
// Gravity on the dust while it drifts down, in units per second squared, and its drag.
const SINK = 0.9;
const DRAG = 0.55;

/** Both versions share one builder; `calm` is the reduced-motion one: the cloud rises less and holds a steadier column. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const lift = fx.p.lift;
  const spread = fx.p.spread;
  const size = fx.p.puffSize;
  // A puff thrown up at v with drag climbs about v / drag before gravity wins, so v is picked to reach `lift`.
  const v = lift * (calm ? 0.55 : 1) * 2.1;
  const area = spread / 1.2;
  // Soft themes draw many soft puffs; flat ones fewer, bolder ones.
  const crowd = flat ? 0.5 : 1;

  // ---- The coat: pale patches on the ground where the dust has settled. Three patches, a big one and two small,
  // each pale at the middle and dusty at the rim.
  const patch = (x: number, y: number, w: number, h: number, a: number): void => {
    fx.shape(disc, {
      name: 'coat', size: [w, h], pos: [x, y], space: 'ground', color: 'secondary', color2: 'core', glow: 0.1,
      alpha: a * fx.p.coat, close: { size: keys([0, 1], [0.8, 0.6], [1, 0]), alpha: fall(0.2) },
      p: { radius: 0.7, hole: -1, bloom: 0.2 },
    });
  };
  patch(0, 0, 1.15 * spread, 0.52 * spread, 0.6);
  patch(-0.55 * spread, 0.1 * spread, 0.5 * spread, 0.26 * spread, 0.55);
  patch(0.6 * spread, -0.08 * spread, 0.42 * spread, 0.22 * spread, 0.5);

  // ---- A slanted shaft of sun through the cloud, from high on the right down to the ground. In flat themes a
  // see-through band can only be a grey streak, so there it is a thin, solid, bright bar.
  const top: [number, number] = [1.5 + 0.35 * lift, lift + 1.2];
  if (fx.p.beam > 0) {
    // The shaft's box runs from just left of the dust bed to just past the top of the shaft's sway.
    const x0 = -0.7;
    const x1 = top[0] + 0.7;
    const hx = (x1 - x0) / 2;
    const cx = (x0 + x1) / 2;
    const sway = calm ? 0 : 0.18;
    fx.shape(shaft, {
      name: 'sunbeam', size: [hx, top[1] / 2], pos: [cx, top[1] / 2], color: 'accent', color2: 'core', glow: 1,
      alpha: flat ? 1 : 0.3 * Math.min(1, fx.p.beam), close: { alpha: keys([0, 1], [0.45, 0]), size: keys([0, 1], [0.45, 0]) },
      p: {
        bx: (-0.2 - cx) / hx, tx: (u: number): number => (top[0] + sway * Math.sin(TAU * u) - cx) / hx,
        w: (u: number): number => (flat ? 0.25 : 0.9) * fx.p.beam * (calm ? 1 : 1 + 0.12 * Math.sin(TAU * 2 * u)),
      },
    });
  }

  // ---- The cloud: heavy puffs thrown up from the ground that swell as they climb, then drift down and thin.
  const rise = {
    sprite: 'puff' as const, life: [1.1, 1.5] as [number, number], from: { shape: 'box' as const, w: 1.3 * spread, h: 0.25, at: [0, 0.1] as [number, number] },
    dir: Math.PI / 2, spread: 0.9, drag: DRAG, gravity: SINK, glow: 0.2, close: { size: keys([0, 1], [0.4, 0]) },
  };
  fx.sprites({
    ...rise, name: 'dust', rate: fx.p.density * crowd * area * fx.intensity, speed: [v * 0.45, v * 0.9],
    size: [0.2 * size, 0.36 * size], sizeOver: ramp(0.55, 1.4, ease.outCubic), aspect: [1, 1.3], rot: [-0.6, 0.6], spin: calm ? 0 : [-0.6, 0.6],
    alphaOver: flat ? undefined : keys([0, 0], [0.18, 0.75], [0.6, 0.5], [1, 0]),
    color: ['primary', 'secondary', 'accent'],
  });
  // The sunlit side: smaller, paler puffs that ride the same climb, but only in the light.
  fx.sprites({
    ...rise, name: 'lit', rate: fx.p.density * 0.35 * crowd * area * fx.intensity, speed: [v * 0.55, v * 1.0],
    size: [0.09 * size, 0.18 * size], sizeOver: ramp(0.6, 1.3, ease.outCubic), spin: calm ? 0 : [-0.8, 0.8], glow: 0.6,
    alphaOver: flat ? undefined : keys([0, 0], [0.2, 0.6], [0.65, 0.5], [1, 0]),
    color: ['core', 'accent'],
  });
  // ---- Fine motes caught in the shaft, drifting slowly down through it.
  fx.sprites({
    name: 'motes', sprite: 'mote', rate: fx.p.motes * fx.intensity, life: [1, 1.5], from: { shape: 'box', w: 1.6 * spread, h: lift * 0.9, at: [0.2, lift * 0.55] },
    dir: -Math.PI / 2, spread: 1.2, speed: calm ? 0 : [0.05, 0.25], gravity: 0.15, size: [0.03, 0.06], sizeOver: bump(0.5),
    alphaOver: bump(0.5), color: ['core', 'accent', 'primary'], glow: 1, close: { size: keys([0, 1], [0.4, 0]) },
  });

  fx.sound('whoosh', { volume: 0.35, pitch: 0.7 });
  fx.sound('whoosh', { when: 'stop', volume: 0.25, pitch: 0.55 });
}

export default defineEffect({
  id: 'ambient.elephants-bears',
  title: 'Dust bath',
  category: 'ambient',
  kind: 'vapour',
  objects: [],
  use: 'A heavy animal rolls in dust: a cloud climbs into the sunlight and settles in pale patches on the ground. Play it at the spot on the ground where the animal rolls and stop it when it gets up.',
  find: {
    en: ['dust bath', 'elephant', 'dust cloud', 'sun shaft', 'dust in sunlight', 'dusty ground', 'wallow', 'rolling in dust', 'savanna'],
    zh: ['沙浴', '大象', '尘土', '阳光尘埃', '灰尘云', '打滚'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.5,
  source: 'elephants-bears/elephant-dust-bath',
  extent: 2.4,
  center: [0, 1],
  // At the greatest lift and spread together, with the shaft reaching up to the top of the cloud.
  extentMax: 4.6,
  params: {
    density: { default: 26, min: 8, max: 60, about: 'Puffs of dust thrown up per second.' },
    lift: { default: 1.6, min: 0.8, max: 3, about: 'How high the cloud climbs, in units, before it drifts down.' },
    spread: { default: 1.2, min: 0.6, max: 2.2, about: 'Width of the dust bed and the pale patches it leaves on the ground.' },
    beam: { default: 1, min: 0, max: 1.5, about: 'Strength and width of the shaft of sunlight through the cloud; 0 for no shaft.' },
    motes: { default: 14, min: 0, max: 30, about: 'Fine specks of dust glittering in the sunlight each second; 0 for none.' },
    puffSize: { default: 1, min: 0.6, max: 1.8, about: 'Size of the dust puffs: small ones read as fine powder, big ones as heavy clods.' },
    coat: { default: 1, min: 0.3, max: 1.4, about: 'How strongly the settled dust pales the ground in patches.' },
  },
  variants: {
    redEarth: {
      about: 'Rust-red dust of dry red earth under a hot low sun.',
      colors: ['#c4572a', '#8f3a1e', '#e8a05a', '#ffe2b8'], params: { density: 36, puffSize: 1.2 },
    },
    snowPuff: {
      about: 'A light pale powder, like a bear shaking off snow, that climbs high and falls slowly.',
      colors: ['#dff3ff', '#a8c8e8', '#ffffff', '#ffffff'], params: { lift: 2.4, puffSize: 0.8, motes: 26, coat: 0.6 }, speed: 0.8,
    },
    stampede: {
      about: 'A wide, heavy cloud of big puffs kicked up all at once, with no shaft of sun, for a herd on the move.',
      params: { density: 56, spread: 2, puffSize: 1.5, lift: 2, beam: 0, motes: 4 }, shake: 0.5,
    },
    hush: {
      about: 'A tiny, quiet dust puff for a small animal, with a thin shaft and a faint patch on the ground.',
      params: { density: 10, lift: 0.9, spread: 0.7, puffSize: 0.7, coat: 0.5, motes: 6 }, volume: 0.5,
    },
    thunderhead: {
      about: 'A tall dark storm cloud billowing upward with sunlit cream-gold crests and a warm shaft of sun.',
      colors: ['#6b7fa3', '#42516e', '#ffe4a3', '#fff9e8'],
      params: { density: 60, lift: 2.05, spread: 0.9, beam: 1.1, motes: 0, puffSize: 1.75, coat: 0.3 },
      parts: {
        coat: { off: true },
        motes: { off: true },
        sunbeam: { colors: ['#ffe5a3', '#fffaf0'], alpha: 0.5, offset: [0.22, -0.2] },
        dust: { colors: ['#6c80a6', '#425270', '#92a4c2'], size: 1.5, offset: [0, -0.45] },
        lit: { colors: ['#fff9e8', '#ffe29e'], size: 1.9, alpha: 0.85, offset: [0.2, -0.1] },
      },
      density: 1.75,
      glow: 0.75,
      stretch: [0.78, 1.14],
      speed: 0.65,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
