import { bump, clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { dhow } from '../../shapes/ambient-spice-trade.ts';

type Params = 'sailSwing' | 'turn' | 'sailHeight' | 'hullLength' | 'reflection' | 'slide' | 'wakeLength' | 'flutter' | 'foam' | 'glitter';

const DURATION = 3.4;
/** World height of the waterline; the dhow stands on it and its reflection hangs below. */
const WATER = -0.4;

/** Both versions share one builder; `calm` is the reduced-motion one: the sail swings gently and no foam is thrown. */
function make(fx: Fx<Params>, calm: boolean): void {
  const L = 1.1 * fx.p.hullLength;
  const H = fx.p.sailHeight;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const k = fx.intensity;

  // Unrecoloured the sail is the theme's gold, as a spice dhow's would be; given colours of its own it takes the main one.
  const sailPaint: Role = fx.recoloured('ship') ? 'primary' : 'gold';

  // The swing of the sail round its mast, 0 to its share of half a turn, and the hull's turn onto the new heading.
  const swing = (u: number): number => fx.p.sailSwing * Math.PI * ease.inOut(clamp01((u - 0.12) / 0.5));
  const yaw = (u: number): number => fx.p.turn * ease.inOut(clamp01((u - 0.2) / 0.6));
  const squash = (u: number): number => Math.cos(yaw(u));
  const calmSwing = (u: number): number => 0.5 * Math.PI * 0.5 * (1 - Math.cos(TAU * u));
  const sw = calm ? calmSwing : swing;
  const roll = (u: number): number => 0.045 * Math.sin(sw(u));
  const slide = (u: number): number => fx.p.slide * Math.sin(sw(u));

  // The quad holds the hull, its sail and, below the waterline, the reflection of both.
  const sx = 1.3 * L + 0.5;
  const sy = 0.55 + 1.55 * H;
  const present = fade(0.08, 0.2);
  // Soft themes fade the whole boat in and out; flat ones have no see-through paint, so they grow and shrink it.
  const boat = flat ? { size: [(u: number) => (present(u) < 0.2 ? 0 : sx * present(u)), (u: number) => (present(u) < 0.2 ? 0 : sy * present(u))] as const } : { size: [sx, sy] as const, alpha: present };
  const common = { pos: [0, WATER] as [number, number], rot: roll, glow: 0.3, ...boat };

  fx.shape(dhow, {
    name: 'ship', ...common, color: sailPaint, color2: 'secondary', color3: 'accent',
    p: { len: L, fs: squash, swing: sw, height: H, flutter: fx.p.flutter, mirror: 0 },
  });
  fx.shape(dhow, {
    name: 'reflection', ...common, color: sailPaint, color2: 'secondary', color3: 'accent',
    ...(soft ? { alpha: (u: number) => present(u) * 0.8 } : {}),
    p: { len: L, fs: squash, swing: sw, height: H, flutter: fx.p.flutter, mirror: 1, refl: fx.p.reflection, slide, ripple: 0.5 + 0.5 * fx.p.flutter },
  });

  // ---- the wind that swings round: two long streamers curling over the mast
  if (!calm) {
    for (const off of [0, 0.35]) {
      fx.ribbon({
        name: 'gust', dur: 1.7, at: 0.05 + off * 0.2,
        path: (s, u) => {
          const a = lerp(-0.3, 0.35, ease.inOut(u));
          const x = (s - 0.5) * 5;
          return [x * Math.cos(a), 1.1 + off + x * Math.sin(a) + 0.22 * Math.sin(s * 9 + u * 6)];
        },
        head: ramp(0, 1, ease.outCubic), tail: keys([0, 0], [0.3, 0], [1, 1]),
        width: (u) => 0.1 * bump(0.35)(u) + 0.01, color: ['core', 'accent'], alpha: fade(0.15, 0.4), glow: 0.8, segments: 24,
      });
    }
  }

  // ---- the wake: two arms streaming back from the stern, bending as the hull turns, and ripples spreading from it
  const sternX = (g: number): number => -L * Math.cos(yaw(g)) - 0.05;
  const wakeAt = 0.45;
  const wakeDur = 2.7 * (0.6 + 0.4 * fx.p.wakeLength);
  const wakeLen = 1.6 * fx.p.wakeLength;
  for (const arm of [1, -1]) {
    fx.ribbon({
      name: 'wake', at: wakeAt, dur: wakeDur,
      path: (s, u) => {
        const g = clamp01((wakeAt + u * wakeDur) / DURATION);
        const back = (1 - s) * wakeLen;
        return [sternX(g) - back, WATER - 0.02 + arm * 0.1 * (1 - s) ** 1.5 + 0.3 * Math.sin(yaw(g)) * (1 - s) ** 2 - 0.12 * (1 - s)];
      },
      head: 1, tail: keys([0, 0.97], [0.3, 0], [0.55, 0], [1, 0.98], ),
      width: ramp(0.22, 0.04), color: ['core', 'primary', 'accent'], alpha: fall(0.4), glow: 0.7, segments: 22,
    });
  }
  const ripple = (i: number): void => {
    const at = 0.7 + i * 0.7;
    const w = 0.7 + 0.5 * i;
    if (flat) {
      fx.shape(solidRing, {
        name: 'wake', at, dur: 1.5, pos: [-L * 0.8, WATER - 0.1], size: [w * 1.2, 0.45 * w], color: 'primary', color2: 'core', glow: 0,
        p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.1 * chunk, 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'wake', at, dur: 1.5, pos: [-L * 0.8, WATER - 0.1], size: [w * 1.3, 0.5 * w], color: 'primary', color2: 'core', glow: 0.8,
        alpha: keys([0, 0], [0.15, 0.7], [1, 0]), p: { radius: ramp(0.2 / 1.3, 0.9 / 1.3, ease.outCubic), width: ramp(0.1, 0.025) },
      });
    }
  };
  ripple(0);
  ripple(1);

  // ---- foam thrown off the hull, and sunlight glittering on the water behind
  if (!calm) {
    fx.sprites({
      name: 'foam', at: 0.5, sprite: 'mote', count: fx.p.foam * k, emit: 1.9, life: [0.35, 0.7],
      from: { shape: 'line', from: [-L * 0.9, WATER], to: [L * 0.95, WATER] }, dir: Math.PI / 2, spread: 0.9, speed: [0.8, 1.9], gravity: 4, drag: 0.6,
      size: [0.05, 0.1], sizeOver: fall01(), alphaOver: flat ? undefined : fade(0.1, 0.5), color: ['core', 'primary'], glow: 0.9,
    });
    fx.sprites({
      name: 'glitter', at: 0.4, sprite: 'spark', count: fx.p.glitter * k, emit: 2.2, life: [0.3, 0.7],
      from: { shape: 'box', w: 3.4, h: 0.5, at: [-0.6, WATER - 0.5] }, dir: 0, spread: 0.3, speed: [0, 0.3],
      size: [0.05, 0.1], sizeOver: bump(0.4), alphaOver: flat ? undefined : bump(0.4), color: ['core', 'accent'], glow: 1,
    });
  }

  fx.sound('whoosh', { volume: 0.5 });
  fx.sound('sweep', { at: 0.5, volume: 0.4 });
}

const fall01 = (): ((u: number) => number) => keys([0, 1], [0.7, 0.8], [1, 0]);

export default defineEffect({
  id: 'ambient.spice-trade',
  title: 'Lateen swing',
  category: 'ambient',
  kind: 'jolt',
  objects: ['ship', 'reflection'],
  use: 'A dhow on open water as the monsoon wind swings round: its long triangular sail swings over to the other side and the hull turns onto a new heading.',
  find: {
    en: ['dhow', 'lateen sail', 'sailing ship', 'monsoon', 'sail swing', 'boat turns', 'ship wake', 'trade ship', 'spice trade'],
    zh: ['三角帆', '阿拉伯帆船', '季风', '帆船转向', '船尾波', '香料贸易'],
  },
  events: ['spawn'],
  source: 'spice-trade/lateen-swing',
  timing: 'once',
  duration: DURATION,
  extent: 3,
  center: [0, WATER],
  extentMax: 5,
  params: {
    sailSwing: { default: 1, min: 0.3, max: 1, about: 'How far the sail swings round its mast, as a share of half a turn: 1 takes it over to the other side, 0.3 only part of the way.' },
    turn: { default: 0.8, min: 0.3, max: 1.2, about: 'How far the hull turns onto its new heading, in radians; the longer the turn, the shorter the boat looks side-on.' },
    sailHeight: { default: 1, min: 0.6, max: 1.4, about: 'Height of the mast and the sail, as a share of the usual height.' },
    hullLength: { default: 1, min: 0.7, max: 1.5, about: 'Length of the hull, as a share of the usual length.' },
    reflection: { default: 0.5, min: 0, max: 1, about: 'How strong the broken reflection on the water is; 0 for none.' },
    slide: { default: 0.5, min: 0, max: 1, about: 'How far the reflection slides sideways across the water while the sail swings.' },
    wakeLength: { default: 1, min: 0.5, max: 2, about: 'How long the wake streams behind the stern, and how long it lasts.' },
    flutter: { default: 0.4, min: 0, max: 1, about: 'How much the sail ripples as it swings, and how much the reflection shimmers; 0 for a stiff sail.' },
    foam: { default: 10, min: 0, max: 30, about: 'Foam and spray thrown off the hull; 0 for none.' },
    glitter: { default: 8, min: 0, max: 24, about: 'Glints of light on the water behind the boat; 0 for none.' },
  },
  variants: {
    calm: {
      about: 'A gentle breeze: the sail eases only part way round, the turn is slight and the water glitters.',
      params: { sailSwing: 0.5, turn: 0.4, foam: 3, glitter: 18, flutter: 0.2 }, speed: 0.8,
    },
    squall: {
      about: 'A hard squall: the sail snaps round, the hull heels into a sharp turn and spray flies.',
      colors: ['#e8f1ff', '#3a5a8f', '#8fb4ff', '#ffffff'], params: { turn: 1.2, foam: 28, flutter: 1, wakeLength: 1.7 }, speed: 1.4,
    },
    midnight: {
      about: 'A moonlit crossing: a pale sail over a strong, long reflection on still water.',
      colors: ['#cfd8ff', '#4a4f9a', '#9fb0ff', '#ffffff'], params: { reflection: 1, slide: 0.9, flutter: 0.1, foam: 2, glitter: 20 },
    },
    mini: {
      about: 'A small coastal boat with a short hull and a low sail, for a distant sea lane.',
      params: { hullLength: 0.7, sailHeight: 0.6, foam: 5, glitter: 4 }, scale: 0.8,
    },
    sailShadow: {
      about: 'Only the dark, rippled shadow of the sailboat gliding across sunlit water with its wake and surface glints.',
      colors: ['#324b6e', '#263c59', '#6ba6cc', '#eef8ff'],
      glow: 0.12,
      speed: 0.85,
      params: { reflection: 1, slide: 1, sailSwing: 0.9, turn: 0.35, sailHeight: 1.35, hullLength: 1.15, flutter: 0.5, wakeLength: 0.85, foam: 0, glitter: 18 },
      parts: {
        ship: { off: true },
        gust: { off: true },
        foam: { off: true },
        reflection: { offset: [0, 0.55], stretch: [1.15, 0.92], colors: ['#334d70', '#273c59', '#3d5a82'] },
        wake: { offset: [0, 0.55], colors: ['#6ba6cc', '#4b7fa3', '#a8d6f0'] },
        glitter: { offset: [0, 0.55], colors: ['#ffeeb5', '#9bd4f2', '#ffffff'] },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
