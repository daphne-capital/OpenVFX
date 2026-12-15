import { bump, clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';

type Param = 'dishSize' | 'pinchDepth' | 'rimHeight' | 'thumbSize' | 'crumbs' | 'glints' | 'dryTime';

/** Seconds the whole making takes. Every part of the dish shares this clock. */
const D = 1.8;
/** The dish shrinks away over its last stretch, so nothing is left to pop at the end. */
const EXIT = 1.52;

/** One moment of the making as a share of the whole. */
const T = (s: number): number => s / D;

/**
 * A damp clay disc seen from above. A thumb presses a dent into its middle, a tool then runs once round the edge and
 * leaves a lip, and the damp (the deeper shade) dries away from the edge inward to the dry clay colour. `calm` is
 * the reduced-motion version: the same dish forming in place, with no thumb or tool travelling and no crumbs.
 */
function dish(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const R = fx.p.dishSize;
  const dry = fx.p.dryTime;
  const soft = fx.look.edge > 0.2;

  // The size every dish layer shares: it settles in over the first moment and shrinks away at the very end.
  const settle = (u: number): number => {
    const grow = 0.55 + 0.45 * ease.outBack(clamp01(u / T(0.28)));
    const leave = 1 - ease.smooth(clamp01((u - T(EXIT)) / (1 - T(EXIT))));
    return grow * leave;
  };

  // The dry clay: the body of the dish, lighter at its middle.
  fx.shape(disc, {
    name: 'clay', dur: D, size: (u) => 1.1 * R * settle(u), color: 'primary', color2: 'accent',
    alpha: soft ? fall(T(EXIT)) : 1, glow: 0.3, p: { radius: 0.78, bloom: 0.1 },
  });

  // The damp: the deeper shade over it, drying from the edge in. It dries between 0.45 s and `dryTime` later.
  const start = 0.45;
  fx.shape(disc, {
    name: 'damp', dur: D, size: (u) => 1.1 * R * settle(u), color: 'secondary', color2: 'secondary',
    alpha: soft ? fall(T(EXIT)) : 1, glow: 0.2,
    p: { radius: (u) => 0.78 * (1 - ease.smooth(clamp01((u * D - start) / dry))), bloom: 0 },
  });

  // The dent: the thumb's print, pressed in over a moment and left in the middle of the dish.
  const press = (u: number): number => ease.outCubic(clamp01((u * D - 0.45) / 0.3));
  fx.shape(disc, {
    name: 'dent', dur: D, size: (u) => 0.55 * R * fx.p.pinchDepth * press(u) * settle(u), color: 'accent', color2: 'secondary',
    alpha: soft ? keys([0, 0], [T(0.45), 0.6], [T(0.75), 0.9], [T(EXIT), 0.9], [1, 0]) : 1, glow: 0.2, p: { radius: 0.78, bloom: 0 },
  });

  // The thumb comes in from the side, presses and goes. It is drawn only where it is.
  if (!calm) {
    const away: [number, number] = [1.15 * R, 0.95 * R];
    fx.shape(disc, {
      name: 'thumb', at: 0.1, dur: 0.75, color: 'accent', color2: 'core', glow: 0,
      pos: (u) => {
        const k = u < 0.55 ? ease.outCubic(u / 0.55) : 1 - ease.inCubic((u - 0.55) / 0.45);
        return [away[0] * (1 - k), away[1] * (1 - k)];
      },
      size: (u) => {
        const k = u < 0.55 ? ease.outCubic(u / 0.55) : 1 - ease.inCubic((u - 0.55) / 0.45);
        return 0.34 * R * fx.p.thumbSize * (1.25 - 0.25 * k) * (1 - ease.smooth(clamp01((u - 0.85) / 0.15)));
      },
      p: { radius: 0.85, bloom: 0 },
    });
  }

  // The lip: a tool runs once round the edge, drawing a ridge of light behind it that stays. The ridge is as wide
  // as `rimHeight` says. The tool is the bright point at its head.
  const rimR = 0.82 * R;
  const lap = calm ? 0.3 : 0.6;
  fx.ribbon({
    name: 'rim', at: 0.78, dur: D - 0.78, color: ['core', 'accent', 'primary'], glow: 0.8, segments: 48,
    path: (s, u) => {
      const a = Math.PI / 2 - s * 2 * Math.PI * 0.999;
      const k = 1 - ease.smooth(clamp01((0.78 + u * (D - 0.78) - EXIT + 0.2) / (D - EXIT - 0.1)));
      return [rimR * k * Math.cos(a), rimR * k * Math.sin(a)];
    },
    head: (u) => ease.outCubic(clamp01((u * (D - 0.78)) / lap)),
    tail: (u) => ease.smooth(clamp01((0.78 + u * (D - 0.78) - 1.4) / 0.35)),
    width: (u) => 0.13 * R * fx.p.rimHeight * ease.smooth(clamp01((u * (D - 0.78)) / 0.2)) * (1 - ease.smooth(clamp01((u * (D - 0.78) - (EXIT - 0.78) + 0.2) / (D - EXIT - 0.1)))),
    taper: () => 1, alpha: keys([0, 1], [0.7, 1], [1, 0]),
  });
  if (!calm) {
    fx.shape(disc, {
      name: 'tool', at: 0.78, dur: lap + 0.1, color: 'core', color2: 'primary', glow: 0.9,
      pos: (u) => {
        const a = Math.PI / 2 - ease.outCubic(clamp01(u * (lap + 0.1) / lap)) * 2 * Math.PI;
        return [rimR * Math.cos(a), rimR * Math.sin(a)];
      },
      size: (u) => 0.13 * R * (1 - ease.smooth(clamp01((u - 0.8) / 0.2))), p: { radius: 0.6, bloom: 0.5 },
    });
  }
  // The ridge catches a ring of soft light as it closes.
  fx.shape(ring, {
    name: 'rim', at: 1.15, dur: 0.5, size: (u) => R * (0.95 + 0.15 * u) * (1 - ease.smooth(clamp01((1.15 + u * 0.5 - EXIT) / (D - EXIT)))), color: 'core', color2: 'accent',
    alpha: keys([0, 0], [0.25, 0.7], [1, 0]), glow: 0.7, p: { radius: 0.86, width: ramp(0.1, 0.03) },
  });

  // Crumbs flicked off the edge by the tool.
  if (!calm && fx.p.crumbs >= 1) {
    fx.sprites({
      name: 'crumbs', sprite: 'mote', at: 0.8, count: fx.p.crumbs * n, emit: 0.5, life: [0.3, 0.5],
      from: { shape: 'ring', r: rimR }, speed: [0.8, 2.2], gravity: 7, drag: 1,
      size: [0.05, 0.09], sizeOver: bump(0.2), color: ['secondary', 'primary', 'accent'], glow: 0.2,
    });
  }

  // Sparkles on the finished lip.
  if (fx.p.glints >= 1) {
    fx.sprites({
      name: 'glints', sprite: 'flare', at: 1.2, count: fx.p.glints * n, emit: 0.3, life: [0.15, 0.3],
      from: { shape: 'ring', r: rimR }, speed: [0, 0.3], size: [0.08, 0.15], sizeOver: bump(0.4), rot: [0, 1.2],
      color: ['core', 'accent', 'core', 'primary'], glow: 1,
    });
  }

  fx.light({ name: 'clay', at: 1.1, dur: 0.6, color: 'accent', radius: 2.2 * R, intensity: keys([0, 0], [0.3, 0.7], [1, 0]) });
  fx.sound('pop', { at: 0.45, volume: 0.6 });
  fx.sound('sparkle', { at: 1.2, volume: 0.6 });
}

export default defineEffect({
  id: 'ambient.diwali',
  title: 'Clay dish',
  category: 'ambient',
  use: 'A potter makes a diya lamp: a damp clay disc is pinched into a dish, a lip is pressed round its rim and the clay dries. Play it where the dish is made, seen from above.',
  find: {
    en: ['clay dish', 'diya', 'pottery', 'pinch pot', 'terracotta', 'diwali', 'craft', 'crafting', 'clay'],
    zh: ['陶盘', '陶土', '油灯', '排灯节', '制陶', '手工'],
  },
  events: ['item.drop'],
  timing: 'once',
  duration: D,
  extent: 2.1,
  extentMax: 3.3,
  params: {
    dishSize: { default: 1.2, min: 0.7, max: 1.8, about: 'Size of the clay disc: its radius in units.' },
    pinchDepth: { default: 1, min: 0.5, max: 1.6, about: 'How big and deep the thumb dent in the middle is; 1.6 is a deep bowl, 0.5 a shallow pinch.' },
    rimHeight: { default: 1, min: 0.4, max: 1.8, about: 'How high and wide the lip pressed round the rim is.' },
    thumbSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the thumb that presses the dent.' },
    crumbs: { default: 12, min: 0, max: 30, about: 'How many crumbs of clay the tool flicks off the rim; 0 for none.' },
    glints: { default: 6, min: 0, max: 16, about: 'How many sparkles catch on the finished lip; 0 for none.' },
    dryTime: { default: 0.7, min: 0.3, max: 1, about: 'How long the damp takes to dry from the edge inward, in seconds.' },
  },
  variants: {
    bowl: {
      about: 'A deep bowl with a tall lip: a big thumb dent and a high rim for a larger vessel.',
      params: { pinchDepth: 1.55, rimHeight: 1.7, dishSize: 1.5, thumbSize: 1.4 },
    },
    saucer: {
      about: 'A shallow saucer: a light pinch, a thin lip and a quick dry, for a small lamp dish.',
      params: { pinchDepth: 0.55, rimHeight: 0.5, dishSize: 0.9, dryTime: 0.4, crumbs: 4 }, speed: 1.2,
    },
    festival: {
      about: 'A festive dish in marigold and gold, with many sparkles on its lip.',
      colors: { primary: '#ff9a1f', secondary: '#c2410c', accent: '#ffd23f', core: '#fff3c4' },
      params: { glints: 16, rimHeight: 1.3 },
    },
    glazed: {
      about: 'A blue glazed dish that dries slowly, with no crumbs.',
      colors: { primary: '#2f7bff', secondary: '#14307a', accent: '#8fd0ff', core: '#eaf6ff' },
      params: { dryTime: 1, crumbs: 0 }, parts: { thumb: { off: true } },
    },
  },
  build(fx) {
    dish(fx, false);
  },
  reduced(fx) {
    dish(fx, true);
  },
});
