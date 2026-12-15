import { bump, clamp01, defineEffect, ease, fall, keys } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { lootChest, lootSpill } from '../../shapes/pickup-chest.ts';

/** The whole play, in seconds. */
const D = 1.85;
/** When the brass latch clicks, and when the lid starts to rise. */
const LATCH = 0.04;
const T0 = 0.2;
/** Seconds the chest and its light take to thin away once their hold is over. */
const LEAVE = 0.3;

/**
 * A treasure chest opening. A brass latch clicks, then the lid rises in ratcheted steps, each step a small jump with
 * a click and a few sparks at the hinge. As it opens, a warm wedge of light spills across the floor toward the viewer
 * and glints and dust rise through it. The chest and the light hold a moment, then thin away.
 */
export default defineEffect({
  id: 'pickup.loot',
  title: 'Chest opening',
  category: 'pickup',
  use: 'A chest, crate or loot box is opened. Play it where the chest stands, seen from the side, with the viewer below it.',
  find: {
    en: ['chest opening', 'treasure chest', 'loot', 'open chest', 'lid', 'loot box', 'treasure', 'light spill', 'latch click', 'ratchet'],
    zh: ['开宝箱', '宝箱', '战利品', '打开箱子', '箱盖', '宝物'],
  },
  events: ['chest.open'],
  source: 'loot/lid-hinge-ratchet',
  timing: 'once',
  duration: D,
  extent: 2.6,
  extentMax: 5.6,
  elemental: true,
  params: {
    chestSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the chest: 1 is about one and a quarter units wide.' },
    hingeCount: { default: 4, min: 2, max: 8, about: 'How many ratchet steps the lid rises in. Rounded to a whole number.' },
    lidAngle: { default: 100, min: 40, max: 112, about: 'How far the lid opens, in degrees: 40 barely cracked, 112 thrown back.' },
    stepTime: { default: 0.1, min: 0.05, max: 0.11, about: 'Seconds each ratchet step takes: small is a snappy ratchet, large a slow one.' },
    spill: { default: 1, min: 0.4, max: 1.3, about: 'How far the wedge of light reaches across the floor.' },
    spillWidth: { default: 1, min: 0.5, max: 1.6, about: 'How wide the wedge of light fans out.' },
    sparks: { default: 3, min: 0, max: 8, about: 'How many sparks each click throws off the hinge; 0 for none.' },
    glints: { default: 12, min: 0, max: 30, about: 'How many bright glints rise out of the open chest; 0 for none.' },
    dust: { default: 8, min: 0, max: 24, about: 'How many motes of dust float in the light; 0 for none.' },
    hold: { default: 0.4, min: 0.2, max: 0.45, about: 'Seconds the open chest and its light stay before they thin away.' },
  },
  variants: {
    royal: {
      about: 'A golden royal chest: warm gold light, a wide wedge and a shower of glints.',
      colors: { primary: '#ffcf4a', secondary: '#8a5a1c', accent: '#fff0a0', core: '#fffbe6' },
      params: { spill: 1.25, spillWidth: 1.4, glints: 26, dust: 14 },
    },
    cursed: {
      about: 'A cursed chest: a sickly green glow, a narrow wedge and slow dust, with no glints.',
      colors: { primary: '#6cff5a', secondary: '#2a4a2e', accent: '#c4ff7a', core: '#eaffd8' },
      params: { spillWidth: 0.6, glints: 0, dust: 20, stepTime: 0.11, lidAngle: 70 }, parts: { glints: { off: true } },
    },
    frost: {
      about: 'An ice-blue chest cracked only a little: a pale cold wedge and a few fine glints.',
      colors: ['#8fd6ff', '#2f5c9e', '#e6f8ff'], params: { lidAngle: 55, hingeCount: 3, spill: 0.8, glints: 20, sparks: 5 },
    },
    jackpot: {
      about: 'A big treasure: a large chest flung wide on many ratchet steps, a long wedge and a storm of glints.',
      params: { chestSize: 1.4, hingeCount: 8, lidAngle: 110, spill: 1.3, glints: 30, dust: 20, sparks: 6 }, glow: 1.3,
    },
    mini: {
      about: 'A small box, quick and light: a few steps, a short wedge and a puff of glints.',
      scale: 0.75, speed: 1.3, params: { hingeCount: 3, spill: 0.7, glints: 8, dust: 4, sparks: 2 },
    },
  },
  build(fx) {
    const C = fx.p.chestSize;
    const n = fx.intensity;
    const N = Math.round(fx.p.hingeCount);
    const st = fx.p.stepTime;
    const ang = (fx.p.lidAngle * Math.PI) / 180;
    const S = 0.9 * C;
    const openEnd = T0 + N * st;
    const leaveAt = openEnd + fx.p.hold;
    const flat = fx.look.solid > 0;
    // Seconds into the play -> a curve over a layer that starts at `at` and lasts to the end.
    const over = (at: number, f: (t: number) => number) => (u: number): number => f(at + u * (D - at));
    const leave = (t: number): number => 1 - ease.smooth(clamp01((t - leaveAt) / LEAVE));
    // The lid's rise as a share of its full angle: each step jumps in the first part of its time and holds, so the
    // lid climbs by ratchet clicks rather than smoothly.
    const lidAt = (t: number): number => {
      const x = (t - T0) / st;
      if (x <= 0) return 0;
      if (x >= N) return 1;
      const k = Math.floor(x);
      return (k + ease.outCubic(clamp01((x - k) / 0.5))) / N;
    };
    // Where the light reaches: it follows the lid, then keeps creeping out after the last step.
    const reachAt = (t: number): number => 0.4 * lidAt(t) + 0.6 * ease.outCubic(clamp01((t - T0) / (N * st + 0.3)));
    const hinge: [number, number] = [0.42 * S, 0.03 * S];
    const latch: [number, number] = [-0.52 * S, -0.1 * S];
    const mouth: [number, number] = [0, -0.1 * S];

    // The wedge of light on the floor, widening toward the viewer.
    fx.shape(lootSpill, {
      name: 'spill', space: 'ground', at: T0, dur: D - T0, pos: [0, -0.1 * S - 1.26 * C * fx.p.spill], size: 1.4 * C * fx.p.spill,
      color: 'primary', color2: 'accent', glow: 0.9, alpha: over(T0, (t) => 0.9 * leave(t) * clamp01((t - T0) / 0.12)),
      p: { reach: over(T0, reachAt), width: 0.18 * fx.p.spillWidth * (flat ? 0.75 : 1), slope: 0.2 * fx.p.spillWidth * (flat ? 0.75 : 1) },
    });

    // The chest: body, lid on its hinge, brass latch and clasp.
    fx.shape(lootChest, {
      name: 'chest', dur: D, size: 1.18 * S, color: 'secondary', color2: 'primary', color3: 'accent', alpha: over(0, leave),
      p: { open: over(0, (t) => ang * lidAt(t)), lid: 0.9 },
    });

    // The latch clicks open: a small ring and a few sparks.
    fx.shape(ring, {
      name: 'clicks', at: LATCH, dur: 0.16, pos: latch, size: 0.5 * S, color: 'accent', color2: 'core', alpha: fall(0.2, ease.out), glow: 0.8,
      p: { radius: (u) => 0.2 + 0.7 * ease.outCubic(u), width: (u) => 0.2 * (1 - u) + 0.03 },
    });
    if (fx.p.sparks >= 1) {
      fx.sprites({
        name: 'clicks', sprite: 'spark', at: LATCH, count: Math.ceil(fx.p.sparks * 1.3) * n, emit: 0.02, life: [0.15, 0.3], from: { shape: 'disc', r: 0.05, at: latch },
        dir: Math.PI * 0.6, spread: 1.1, speed: [1.5, 3.2], drag: 3, gravity: 7,
        size: [0.05, 0.09], aspect: [2, 3.5], sizeOver: fall(0.4), color: ['core', 'accent'], glow: 1,
      });
      // One click for each ratchet step: a few sparks off the hinge as the lid jumps.
      for (let k = 0; k < N; k++) {
        fx.sprites({
          name: 'clicks', sprite: 'spark', at: T0 + k * st, count: fx.p.sparks * n, emit: 0.02, life: [0.15, 0.3], from: { shape: 'disc', r: 0.05, at: hinge },
          dir: Math.PI * 0.35, spread: 1, speed: [1.5, 3.4], drag: 3, gravity: 7,
          size: [0.05, 0.09], aspect: [2, 3.5], sizeOver: fall(0.4), color: ['core', 'accent', 'primary'], glow: 1,
        });
      }
    }

    // Glints rising out of the open chest, buoyant, through the light.
    if (fx.p.glints >= 1) {
      fx.sprites({
        name: 'glints', sprite: 'flare', at: T0, count: fx.p.glints * n, emit: N * st + 0.15, life: [0.5, 0.9],
        from: { shape: 'box', w: 0.9 * S, h: 0.1 * S, at: mouth }, dir: Math.PI / 2, spread: 0.9, speed: [1.2, 2.8], drag: 1.2, gravity: -0.6,
        size: [0.07, 0.14], sizeOver: bump(0.3), rot: [0, 6.28], spin: [-3, 3], color: ['core', 'accent', 'primary'], glow: 1,
      });
    }

    // Dust floating in the light, drifting up.
    if (fx.p.dust >= 1) {
      fx.sprites({
        name: 'dust', sprite: 'mote', at: T0 + 0.1, count: fx.p.dust * n, emit: 0.5, life: [0.7, 1.1],
        from: { shape: 'box', w: 1.1 * C, h: 0.7 * C, at: [0, -0.5 * S] }, dir: Math.PI / 2, spread: 3, speed: [0.1, 0.4], drag: 0.8, gravity: -0.25,
        size: [0.06, 0.1], sizeOver: keys([0, 0.4], [0.3, 1], [0.8, 1], [1, flat ? 0 : 0.3]), alphaOver: flat ? undefined : keys([0, 0], [0.25, 1], [1, 0]),
        color: ['core', 'primary', 'accent'], glow: 0.8,
      });
    }

    fx.light({
      name: 'spill', at: T0, dur: D - T0, pos: [0, -0.1 * S], color: 'primary', radius: 4 * C,
      intensity: over(T0, (t) => 1.6 * clamp01((t - T0) / 0.3) * leave(t)),
    });
    fx.sound('pop', { volume: 0.4 });
    fx.sound('sparkle', { at: openEnd, volume: 0.6 });
    fx.sound('coin', { at: openEnd + 0.05, volume: 0.35 });
  },
});
