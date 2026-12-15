import { clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { cellDivide } from '../../shapes/ambient-cell.ts';
import { glow, ring } from '../../shapes/basic.ts';

/** Seconds of the whole play: the pinch, the snap and the roll apart. */
const DURATION = 2.6;
// Each daughter takes half the parent's area, so its radius is the parent's over the square root of two.
const DAUGHTER = 0.72;
// Where the lobes stand when the thread breaks, in daughter radii from the middle: a hair apart, not yet separate.
const TOUCH = 1.05;
// The play share where the daughters have come to rest and start to shrink away.
const SETTLED = 0.93;
const SHRINK = 0.9;

export default defineEffect({
  id: 'ambient.microcosm',
  title: 'Dividing cell',
  category: 'ambient',
  use: 'A cell, slime or living blob splits in two: a furrow tightens round its middle, the thread snaps and two spheres roll apart. Play it where the creature stands.',
  find: {
    en: ['cell division', 'mitosis', 'dividing cell', 'cell splits', 'pinch', 'slime split', 'clone', 'microscope', 'biology'],
    zh: ['细胞分裂', '有丝分裂', '分裂', '史莱姆分裂', '显微镜', '细胞'],
  },
  events: ['spawn', 'spawn.enemy'],
  timing: 'once',
  duration: DURATION,
  extent: 2,
  // The daughters stand clear of each other by the full gap and each is a lobe wide on its far side.
  extentMax: 4.1,
  source: 'microcosm/pinch-point',
  params: {
    radius: { default: 0.8, min: 0.5, max: 1.4, about: 'Radius of the cell before it divides, in units; the daughters are about seven tenths of it.' },
    gap: { default: 1, min: 0.2, max: 3, about: 'Clear space left between the two daughters when they come to rest, in units.' },
    furrowWidth: { default: 1, min: 0.5, max: 1.8, about: 'Width of the furrow: 0.5 a sharp notch, 1.8 a broad waist that tapers in.' },
    pinchSpeed: { default: 1, min: 0.7, max: 1.6, about: 'How fast the ring tightens: higher snaps the thread sooner and leaves more time to roll apart.' },
    linger: { default: 0.25, min: 0.1, max: 0.5, about: 'Share of the pinch spent as a thin thread before it snaps.' },
    roll: { default: 1, min: 0, max: 2.5, about: 'How far the daughters turn as they part: 1 rolls without slipping, 0 holds the nuclei still.' },
    nucleus: { default: 0.3, min: 0.15, max: 0.5, about: 'Size of each nucleus, as a share of its daughter.' },
    granules: { default: 16, min: 0, max: 40, about: 'Specks of cytoplasm streaming toward the two ends before the split; 0 for none.' },
    droplets: { default: 12, min: 0, max: 30, about: 'Droplets thrown off when the thread snaps; 0 for none.' },
  },
  variants: {
    toxic: {
      about: 'A sickly green culture: a thin, sharp furrow and a spray of droplets with plenty of granules.',
      colors: ['#8dff2a', '#2f9d2a', '#e8ff6a', '#ffd23a'],
      params: { furrowWidth: 0.6, granules: 32, droplets: 26, nucleus: 0.4 },
    },
    mini: {
      about: 'A tiny germ: a small cell that splits quickly with few specks.',
      scale: 0.55, params: { pinchSpeed: 1.5, granules: 6, droplets: 6 },
    },
    slow: {
      about: 'Slow motion: the ring takes its time and a long, thin thread hangs on before it breaks.',
      speed: 0.6, params: { linger: 0.5, pinchSpeed: 0.8, roll: 1.8 },
    },
    giant: {
      about: 'A huge cell with a broad furrow, parting wide with big nuclei and a thick spray.',
      params: { radius: 1.4, gap: 2.2, furrowWidth: 1.6, nucleus: 0.42, droplets: 28 },
    },
    frost: {
      about: 'A cold, glassy cell: no specks, no droplets, and the daughters barely turn.',
      colors: ['#9fd8ff', '#3a7bd8', '#e6f6ff'], params: { granules: 0, droplets: 0, roll: 0.2 },
      parts: { snap: { hue: 20 } },
    },
  },
  build(fx) {
    const k = Math.sqrt(fx.intensity);
    const n = fx.intensity;
    const R = fx.p.radius * k;
    const rl1 = R * DAUGHTER;
    const sepSnap = rl1 * TOUCH;
    const sepEnd = rl1 + (fx.p.gap * k) / 2;
    // Share of the play where the thread breaks, and that moment in seconds.
    const sU = clamp01(0.5 / fx.p.pinchSpeed);
    const snapT = sU * DURATION;
    // The square that holds both daughters at rest, in units. The shape's own numbers are shares of its half-size.
    const Q = Math.max(sepEnd + rl1 * 1.55, R * 1.45);
    const tilt = fx.rand.range(-0.45, 0.45);
    const soft = fx.look.edge > 0.2;
    const pix = fx.look.theme.pixel > 0;
    const smoothing = 0.22 * R;
    const fw = (0.4 * R * fx.p.furrowWidth) / Q;
    const linger = fx.p.linger;

    // ---- the shape of the cell at age u: every number in units, turned into shares of Q where it is handed on

    const grow = (u: number): number => ease.smooth(clamp01(u / sU));
    const sepAt = (u: number): number => {
      if (u < sU) {
        const t = u / sU;
        return sepSnap * (0.2 * t + 0.8 * t * t);
      }
      return sepSnap + (sepEnd - sepSnap) * ease.outCubic(clamp01((u - sU) / (SETTLED - sU)));
    };
    const shrink = (u: number): number => 1 - ease.smooth(clamp01((u - SHRINK) / 0.08));
    const lobeAt = (u: number): number => (u < sU ? R + (rl1 - R) * grow(u) : rl1) * shrink(u);
    const meltAt = (u: number): number => (u < sU ? smoothing : smoothing * (1 - clamp01((u - sU) / 0.04)));
    // The lobes' outline across the middle line, with no furrow yet: negative inside.
    const across = (u: number, y: number): number => Math.hypot(sepAt(u), y) - lobeAt(u) - meltAt(u) / 4;
    // Half-height of the body at the middle line before the furrow cuts it.
    const waist = (u: number): number => {
      if (across(u, 0) >= 0) return 0;
      let lo = 0;
      let hi = lobeAt(u) * 1.6;
      for (let i = 0; i < 14; i += 1) {
        const mid = (lo + hi) / 2;
        if (across(u, mid) < 0) lo = mid;
        else hi = mid;
      }
      return lo;
    };
    // How much of its waist is left as the ring tightens: a shallow ring first, then the squeeze, then a thread.
    const a = 1 - linger;
    const left = keys([0, 1], [0.3 * a, 0.8], [a, 0.36], [1, 0.2]);
    const depthAt = (u: number): number => {
      if (u < sU) return Math.max(0, -across(u, left(u / sU) * waist(u)));
      return Math.max(0, -across(u, 0)) + 0.003;
    };
    const rollAt = (u: number): number => -0.6 + (fx.p.roll * Math.max(0, sepAt(u) - sepSnap)) / rl1;
    // The band across the waist draws itself in from the rim, then holds until the thread breaks.
    const prog = (u: number): number => ease.smooth(clamp01((u / sU - 0.03) / 0.35));
    const bandAt = (u: number): number => (u < sU ? 0.06 * R * ease.out(clamp01((u / sU - 0.03) / 0.2)) : 0);
    const reachAt = (u: number): number => (u < sU ? waist(u) * (1 - prog(u)) : 0);

    // The shapes are empty well before the end; this closes the layer itself so nothing is held at the last frame.
    const gone = (u: number): number => (u < 0.97 ? 1 : (1 - u) / 0.03);

    const cell = (mode: number): Record<string, (u: number) => number> => ({
      r: (u) => lobeAt(u) / Q,
      sep: (u) => sepAt(u) / Q,
      k: (u) => meltAt(u) / Q,
      depth: (u) => depthAt(u) / Q,
      fw: () => fw,
      roll: rollAt,
      mode: () => mode,
      tilt: () => tilt,
      bloom: () => 1,
    });

    fx.shape(cellDivide, {
      name: 'cell', size: Q, alpha: gone, color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.7,
      p: cell(0),
    });
    fx.shape(cellDivide, {
      name: 'nucleus', size: Q, alpha: gone, color: 'secondary', color2: 'core', glow: 0.5,
      p: { ...cell(1), mark: (u) => (lobeAt(u) * fx.p.nucleus) / Q },
    });
    fx.shape(cellDivide, {
      name: 'furrow', size: Q, alpha: gone, color: 'accent', color2: 'core', glow: 0.9,
      p: { ...cell(2), band: (u) => bandAt(u) / Q, reach: (u) => reachAt(u) / Q },
    });

    // ---- cytoplasm streaming toward the two ends while the ring tightens

    const streamEnd = snapT * 0.7;
    const sizeOver = keys([0, 0.4], [0.2, 1], [0.75, 0.9], [1, 0]);
    for (const dir of [tilt, tilt + Math.PI]) {
      fx.sprites({
        name: 'granules', sprite: 'mote', count: fx.p.granules * 0.5 * n, emit: streamEnd, at: 0.1, life: [0.5, 0.8],
        from: { shape: 'disc', r: 0.5 * R }, dir, spread: 0.7, speed: [0.2, 0.6], drag: 0.4,
        size: [0.035, 0.07], sizeOver, alphaOver: pix ? undefined : keys([0, 0], [0.15, 1], [0.7, 1], [1, 0]),
        color: ['accent', 'core'], glow: 0.8,
      });
    }

    // ---- the break: a tall ring across the gap, a flash, sparks off the ends of the thread and droplets

    fx.shape(ring, {
      name: 'snap', at: snapT, dur: 0.4, rot: tilt, size: [ramp(0.3 * R, 0.6 * R, ease.outCubic), ramp(0.5 * R, 1.4 * R, ease.outCubic)],
      color: 'accent', color2: 'core', alpha: fall(0.15, ease.out), glow: 0.9,
      p: { radius: ramp(0.2, 0.88, ease.outCubic), width: ramp(0.16, 0.03, ease.out), bloom: 0.8 },
    });
    if (soft) {
      fx.shape(glow, {
        name: 'snap', at: snapT, dur: 0.3, size: ramp(0.5 * R, 1.2 * R, ease.outCubic), color: 'primary', color2: 'core',
        alpha: keys([0, 0], [0.15, 0.55], [1, 0]), glow: 1, p: { power: 1.8 },
      });
    }
    for (const side of [1, -1]) {
      fx.sprites({
        name: 'snap', sprite: 'spark', count: 4 * n, at: snapT, emit: 0.03, life: [0.14, 0.28],
        from: { shape: 'point' }, dir: tilt + (side * Math.PI) / 2, spread: 0.8, speed: [2, 4.5], drag: 5,
        size: [0.05, 0.08], aspect: [2.5, 5], rot: 'velocity', sizeOver: fall(0.3), color: ['core', 'accent'], glow: 1,
      });
    }
    fx.sprites({
      name: 'droplets', sprite: 'mote', count: fx.p.droplets * n, at: snapT, emit: 0.06, life: [0.5, 0.9],
      from: { shape: 'disc', r: 0.12 * R }, speed: [0.8, 2.4], drag: 2.6,
      size: [0.05, 0.1], sizeOver: keys([0, 0.6], [0.15, 1], [0.7, 0.9], [1, 0]), alphaOver: pix ? undefined : keys([0, 0], [0.1, 1], [0.7, 1], [1, 0]),
      color: ['core', 'primary', 'secondary'], glow: 0.9,
    });
    fx.light({
      name: 'light', at: Math.max(0, snapT - 0.15), dur: 0.9, pos: [0, 0], color: 'primary', intensity: keys([0, 0.3], [0.25, 1.3], [1, 0]),
      radius: 3 * R + 1,
    });

    fx.sound('charge', { volume: 0.35 });
    fx.sound('pop', { at: snapT });
  },
});
