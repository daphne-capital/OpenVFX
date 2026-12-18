// Source: street-food/flame-scales-the-wok-wall
import { clamp01, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { wokFlame, wokWall } from '../../shapes/nature-wok.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param =
  | 'wok' | 'depth' | 'height' | 'thick' | 'tongues' | 'ragged' | 'glow' | 'toss' | 'greens' | 'sparks' | 'burner' | 'rush';

const DURATION = 1.5;
// The flame's own clock: it starts a hair after the greens hit and runs to just before the end.
const FLAME_AT = 0.04;
const FLAME_DUR = 1.2;
// Share of the flame's life it takes to reach the rim (`rush` moves it), where it hangs, and where it sinks back from.
const HOLD_END = 0.6;
// Gravity on the tossed greens, units a second squared.
const G = 15;

/** Both versions share this builder; `calm` is the reduced-motion one: the same climb, with the flicker held still. */
function wok(fx: Fx<Param>, calm: boolean): void {
  const Rb = fx.p.wok;
  const k = fx.intensity;
  const rimA = fx.p.depth;
  const rimX = Rb * Math.sin(rimA);
  const rimY = Rb * (1 - Math.cos(rimA));
  const top = fx.p.height;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // One square quad holds the bowl, the flame over its rim and the glow round them.
  const yMin = -0.3;
  const yMax = rimY + 1.45 * top + 0.4;
  const Q = Math.max((yMax - yMin) / 2, 1.25 * Rb + 0.3);
  const qy = (yMax + yMin) / 2;
  const bowl = { rb: Rb / Q, cy: (Rb - qy) / Q, rim: rimA };

  // The flame climbs in the first part of its life (`rush` is how fast), hangs at the rim and sinks back.
  const reach = Math.min(0.45, 0.5 / fx.p.rush);
  const sinkAt = Math.max(reach + 0.1, HOLD_END);
  const front = (u: number): number => {
    if (u < reach) return ease.outCubic(u / reach);
    if (u < sinkAt) return 1;
    return 1 - ease.inOut((u - sinkAt) / (1 - sinkAt));
  };
  const thickness = (u: number): number => {
    const grow = 0.4 + 0.6 * ease.smooth(clamp01(u / reach));
    const sink = 1 - ease.smooth(clamp01((u - sinkAt) / (1 - sinkAt)));
    return (fx.p.thick / Q) * grow * sink;
  };
  // Tongues leap over the rim once the flame has got there, and fall away as it sinks.
  const leap = (u: number): number => ease.smooth(clamp01((u - reach * 0.7) / 0.14)) * (1 - ease.smooth(clamp01((u - sinkAt + 0.04) / 0.2)));
  // The white-hot flicker at the rim.
  const white = (u: number): number => {
    const win = ease.smooth(clamp01((u - reach) / 0.08)) * (1 - ease.smooth(clamp01((u - sinkAt) / 0.2)));
    return calm ? 0.7 * win : win * (0.7 + 0.3 * Math.sin(u * TAU * 7));
  };
  const buzz = calm ? 1.5 : 9;

  // The steel wall, heating from the bottom up with the flame and cooling as it sinks.
  const heat = (u: number): number => fx.p.glow * (0.35 + 0.65 * ease.smooth(clamp01(u / reach))) * (1 - 0.85 * ease.smooth(clamp01((u - sinkAt) / (1 - sinkAt))));
  const wallW = 0.05 / Q;
  fx.shape(wokWall, {
    name: 'wall', at: FLAME_AT, dur: FLAME_DUR, size: Q, pos: [0, qy], color: 'accent', color2: 'core', color3: 'secondary', glow: 0.8,
    alpha: flat ? 1 : fade(0.06, 0.15),
    p: { ...bowl, front, heat, w: keys([0, 0], [0.06, wallW], [0.9, wallW], [1, 0]) },
  });

  // The ring of blue flame under the pan: burning steadily from the first moment, then flaring as the flame sinks into it.
  const burner = fx.p.burner;
  const flare = (u: number): number => ease.smooth(clamp01((u - 0.5) / 0.2)) * (1 - ease.smooth(clamp01((u - 0.8) / 0.18)));
  if (flat) {
    fx.shape(solidRing, {
      name: 'ring', space: 'ground', pos: [0, -0.04], size: Rb * burner, color: 'accent', color2: 'secondary', glow: 0,
      p: { radius: 0.8, width: (u) => (u > 0.97 ? 0 : (0.09 + 0.05 * flare(u)) * Math.min(1, u / 0.05)) },
    });
  } else {
    fx.shape(ring, {
      name: 'ring', space: 'ground', pos: [0, -0.04], size: Rb * burner * 1.15, color: 'accent', color2: 'secondary', glow: 0.9,
      alpha: (u) => (0.55 + 0.45 * flare(u)) * fade(0.04, 0.2)(u), p: { radius: 0.7, width: (u) => 0.09 + 0.05 * flare(u), bloom: 1 },
    });
  }

  // The flame itself.
  fx.shape(wokFlame, {
    name: 'flame', at: FLAME_AT, dur: FLAME_DUR, size: Q, pos: [0, qy], color: 'primary', color2: 'core', color3: 'secondary', glow: 0.9,
    p: {
      ...bowl, front, thick: thickness, top: top / Q, leap, white, ragged: fx.p.ragged, tongues: fx.p.tongues, buzz,
    },
    alpha: flat ? 1 : fade(0.05, 0.1),
  });

  // The greens, thrown up off the hot steel and falling back in. Fewer fall wide of the wok in a bigger throw.
  const v = fx.p.toss;
  const wide = Math.max(0.15, Math.min(1.2, (13.3 * Rb) / (v * v)));
  fx.sprites({
    name: 'greens', sprite: 'shard', count: fx.p.greens * k, emit: 0.06, life: [0.8 * 1.7 * v / G, 0.95 * 2 * v / G],
    from: { shape: 'arc', r: 0.75 * Rb, a0: -Math.PI / 2 - 0.55, a1: -Math.PI / 2 + 0.55, at: [0, Rb] }, dir: Math.PI / 2, spread: wide,
    speed: [0.85 * v, v], gravity: G, drag: 0.15, size: [0.07, 0.13], aspect: [1, 1.8], rot: [0, TAU], spin: [-9, 9],
    sizeOver: keys([0, 0.6], [0.08, 1], [0.8, 1], [1, 0]), color: pix ? 'good' : ['good', 'good', 'core'], glow: 0.3,
  });

  // Sparks off the hot steel as the flame climbs, and embers that float up from the rim.
  if (fx.p.sparks >= 1) {
    const wall = { shape: 'arc', r: Rb, a0: -Math.PI / 2 - rimA * 0.9, a1: -Math.PI / 2 + rimA * 0.9, at: [0, Rb] } as const;
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: FLAME_AT + 0.04, count: fx.p.sparks * k, emit: 0.55, life: [0.3, 0.7], from: wall,
      dir: Math.PI / 2, spread: 1.7, speed: [1.5 + top, 4 + 2.5 * top], gravity: 6, drag: 1.2, size: [0.05, 0.09], aspect: [2, 4],
      sizeOver: ramp(1, 0.2), alphaOver: fade(0.02, 0.5), color: ['core', 'primary', 'secondary'], glow: 1,
    });
    fx.sprites({
      name: 'sparks', sprite: 'mote', at: FLAME_AT + 0.25, count: fx.p.sparks * 0.45 * k, emit: 0.5, life: [0.5, 0.95], from: wall,
      dir: Math.PI / 2, spread: 0.9, speed: [0.6, 1.8], gravity: -2.2, drag: 1.5, size: [0.06, 0.1], sizeOver: keys([0, 1], [0.6, 0.9], [1, 0]),
      color: ['primary', 'accent', 'core'], glow: 1,
    });
  }

  fx.light({
    name: 'glow', dur: 1.3, color: 'primary', radius: 3.5 * Rb + top,
    intensity: keys([0, 0.3], [0.3, 1.5], [0.62, 1.2], [1, 0]),
  });
  fx.feel(calm ? {} : { shake: 0.1 });
  fx.sound('whoosh', { at: 0.04, volume: 0.9 });
  fx.sound('pop', { at: 0, volume: 0.5 });
}

export default defineEffect({
  id: 'nature.street-food',
  title: 'Wok flame',
  category: 'nature',
  kind: 'flame',
  objects: ['wall'],
  use: 'Greens hit a hot wok and a sheet of flame climbs its curved wall to the rim, flickers white and sinks back into the burner ring. Play it at the bottom of the wok.',
  find: {
    en: ['wok', 'wok hei', 'stir fry', 'street food', 'flame', 'cooking fire', 'kitchen', 'burner', 'flambe'],
    zh: ['炒锅', '锅气', '爆炒', '街头小吃', '火焰', '灶火'],
  },
  events: ['spell.cast', 'reward.big'],
  timing: 'once',
  duration: DURATION,
  extent: 2.05,
  center: [0, 0.85],
  // Largest wok, deepest bowl, tallest flame: the tongues reach 3.3 units above the floor.
  extentMax: 2.9,
  elemental: true,
  params: {
    wok: { default: 1.1, min: 0.7, max: 1.5, about: 'Radius of the wok in units: a small pan or a big street-stall wok.' },
    depth: { default: 1.15, min: 0.85, max: 1.4, about: 'How deep the bowl is, as the angle of its rim: low is a shallow pan, high a deep round wok.' },
    height: { default: 0.8, min: 0.25, max: 1.3, about: 'How high the flame leaps above the rim, in units.' },
    thick: { default: 0.4, min: 0.15, max: 0.65, about: 'How deep the sheet of flame lies on the wall, in units: a thin film or a thick curtain.' },
    tongues: { default: 5, min: 2, max: 9, about: 'How many tongues the sheet breaks into along the wall: few is broad, many is ragged.' },
    ragged: { default: 0.6, min: 0, max: 1, about: 'How uneven the flame is: 0 is a smooth even sheet, 1 is torn and licking.' },
    glow: { default: 0.8, min: 0.25, max: 1, about: 'How hot the steel wall glows as the flame climbs it.' },
    toss: { default: 6, min: 3, max: 9, about: 'How fast the greens are thrown up, in units a second: a lazy shake or a hard toss.' },
    greens: { default: 9, min: 3, max: 20, about: 'How many bits of greens are tossed.' },
    sparks: { default: 14, min: 0, max: 40, about: 'How many sparks and embers fly off the hot wall; 0 for none.' },
    burner: { default: 0.8, min: 0.5, max: 1.2, about: 'Size of the blue burner ring under the pan, as a share of the wok.' },
    rush: { default: 1.2, min: 0.8, max: 2.2, about: 'How fast the flame races up the wall: low climbs slowly, high is one breath.' },
  },
  variants: {
    gas: {
      about: 'A gas burner: orange flame over a wide ring of blue.',
      colors: { primary: '#ff9a2a', secondary: '#ff4d1a', accent: '#3d8bff', core: '#fff1c8' },
      params: { burner: 1.15, glow: 1 },
    },
    inferno: {
      about: 'A roaring flame that leaps far past the rim, thick and torn, with a storm of sparks.',
      params: { height: 1.3, thick: 0.5, ragged: 1, sparks: 36, rush: 2 }, shake: 1.5,
    },
    mini: {
      about: 'A small pan on a camping stove: a low, calm flame and a few greens.',
      scale: 0.6, params: { height: 0.35, greens: 5, sparks: 6, ragged: 0.3 },
    },
    kilnIgnition: {
      about: 'Twin amber flames flare white at the base as a kiln burner lights up.',
      colors: { primary: '#ff9220', secondary: '#ff4015', accent: '#359aff', core: '#fffbd8' },
      params: { wok: 0.85, depth: 0.85, burner: 0.95, height: 1.2, thick: 0.44, tongues: 7, ragged: 0.52, sparks: 4, rush: 2.2 },
      parts: { wall: { off: true }, greens: { off: true } },
    },
    slow: {
      about: 'Slow motion: the flame climbs, hangs at the rim and sinks in a long breath.',
      speed: 0.55, params: { ragged: 0.8 },
    },
  },
  build(fx) {
    wok(fx, false);
  },
  reduced(fx) {
    wok(fx, true);
  },
});
