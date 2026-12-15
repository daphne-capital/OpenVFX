import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { iceSlab } from '../../shapes/ambient-glaciers.ts';

type Param = 'height' | 'width' | 'crack' | 'split' | 'hang' | 'tilt' | 'spray' | 'wave' | 'chips' | 'grain';

const DURATION = 3.2;
/** The fissure runs across the wall from here, and the upper block starts to lean when it has crossed. */
const CRACK_AT = 0.1;
const LEAN_AT = 0.6;
/** Seconds between the lean's end and the fall's start are the `hang`; the fall itself takes FALL seconds. */
const FALL = 0.4;
const SINK = 0.4;
/** The block's turn when it lands, radians, a little short of lying flat. */
const LANDED = 1.4;
/** Where the wall's own light goes out: it fades over the last stretch. */
const WALL_FADE = 2.45;
/** How high the quad centre ends, above the water, when the block has settled. */
const FLOAT = 0.3;

/**
 * Calving face collapse. A wall of ice stands at the water's edge. A fissure runs across it along a sloping line
 * (`crack`, at the share `split` of the height); the block above it leans out over its front-bottom corner, hangs for
 * `hang` seconds, tips over and plunges into the sea in front of the wall, throwing a ring of water, spray, ice chips
 * and foam. The block sinks, and the wall left behind fades. One slab shape draws both halves from the same quad, so
 * the block starts exactly where the wall's upper half is: its quad turns about the front corner of the fracture.
 * `calm` is the reduced-motion version: the block slides down in front of the wall without turning, and the water
 * only rings.
 */
function calve(fx: Fx<Param>, calm: boolean): void {
  const D = fx.duration;
  const k = Math.sqrt(fx.intensity);
  const W = fx.p.width;
  const H = fx.p.height;
  const Hc = fx.p.split * H;
  const s = fx.p.crack;
  const tFall = LEAN_AT + 0.45 + fx.p.hang;
  const tPlunge = tFall + FALL;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const lean = calm ? 0 : fx.p.tilt;
  // The pivot is the front-bottom corner of the block; its centre of turning moves on as the block slips off the wall.
  const px = W;
  const py = Hc - s * W;
  const rx = -W;
  const ry = H / 2 - py;
  const landedY = py + W * Math.sin(LANDED) + ry * Math.cos(LANDED);
  /** The turn at time t, radians, clockwise seen from the front. */
  const theta = (t: number): number => {
    if (calm || t < LEAN_AT) return 0;
    if (t < tFall) return lean * ease.inOut((t - LEAN_AT) / (tFall - LEAN_AT)) + 0.012 * Math.sin(t * 60) * ease.smooth(Math.min(1, (t - LEAN_AT) / 0.3));
    return lean + (LANDED - lean) * ease.in(Math.min(1, (t - tFall) / FALL));
  };
  /** Where the quad's centre is at t: the lean about the corner, then the slip down and forward into the sea. */
  const centre = (t: number): [number, number] => {
    const a = theta(t);
    const tau = t < tFall ? 0 : Math.min(1, (t - tFall) / FALL);
    const sink = t < tPlunge ? 0 : Math.min(1, (t - tPlunge) / SINK);
    const x = calm ? W * 1.5 * ease.in(tau) : px + rx * Math.cos(a) + ry * Math.sin(a) + 0.5 * tau * tau;
    const turned = py - rx * Math.sin(a) + ry * Math.cos(a);
    const y = calm ? H / 2 + (FLOAT - H / 2) * ease.in(tau) : turned + (FLOAT - landedY) * ease.in(tau);
    return [x, y - 0.9 * ease.out(sink)];
  };
  const xp = centre(tPlunge)[0];
  const shrink = (t: number): number => (t < tPlunge ? 1 : 1 - 0.35 * ease.in(Math.min(1, (t - tPlunge) / SINK)));
  const q = [W + 0.15, H / 2 + 0.15] as const;
  const slab = (side: number, name: string, moving: boolean) => {
    const sk = (u: number): number => (moving ? shrink(u * D) : flat ? keys([0, 1], [WALL_FADE / D, 1], [0.97, 0])(u) : 1);
    fx.shape(iceSlab, {
      name, size: [(u) => q[0] * sk(u), (u) => q[1] * sk(u)], color: 'primary', color2: 'core', color3: moving ? 'secondary' : 'accent',
      pos: moving ? (u) => centre(u * D) : [0, H / 2], rot: moving ? (u) => -theta(u * D) : undefined, glow: 0.12,
      alpha: moving ? keys([0, 1], [(tPlunge + 0.05) / D, 1], [(tPlunge + SINK) / D, 0], [1, 0]) : keys([0, 1], [WALL_FADE / D, 1], [1, 0]),
      p: {
        hw: (u) => W * sk(u), hh: (u) => (H / 2) * sk(u), cut: (u) => (Hc - H / 2) * sk(u), slope: s, side, grain: fx.p.grain,
      },
    });
  };
  slab(1, 'wall', false);
  slab(-1, 'block', true);

  // The fissure runs across the face, along the line the block will leave by.
  fx.ribbon({
    name: 'fissure', at: CRACK_AT, dur: LEAN_AT + 0.1 - CRACK_AT,
    path: (t) => {
      const x = -W + 2 * W * t;
      return [x, Hc - s * x + 0.035 * Math.sin(t * 17)];
    },
    head: keys([0, 0], [0.75, 1], [1, 1]), tail: 0,
    width: keys([0, 0.06], [0.75, 0.1], [1, 0.16]), color: 'accent', alpha: keys([0, 1], [0.85, 1], [1, 0]), glow: 0.4,
  });
  if (!calm) {
    // Chips of ice shaken off the fracture while the block leans and hangs, then thrown up where it lands.
    fx.sprites({
      name: 'chips', sprite: 'shard', count: fx.p.chips * fx.intensity, at: LEAN_AT, emit: tFall - LEAN_AT + 0.1, life: [0.5, 0.9],
      from: { shape: 'line', from: [-W, Hc + s * W], to: [W, Hc - s * W] }, speed: [0.2, 1.2], gravity: 8, spin: [-6, 6],
      size: [0.05, 0.1], sizeOver: fall(0.35), color: ['core', 'primary', 'secondary'], glow: 0.2,
    });
    fx.sprites({
      name: 'chips', sprite: 'shard', count: fx.p.chips * 0.8 * fx.intensity, at: tPlunge, emit: 0.05, life: [0.5, 0.9],
      from: { shape: 'point', at: [xp, 0.3] }, dir: Math.PI / 2, spread: 1.7, speed: [3, 7.5], gravity: 12, drag: 0.3, spin: [-8, 8],
      size: [0.06, 0.13], sizeOver: fall(0.3), color: ['core', 'primary', 'secondary'], glow: 0.2,
    });
    fx.sprites({
      name: 'spray', sprite: 'drop', count: fx.p.spray * fx.intensity, at: tPlunge + 0.02, emit: 0.1, life: [0.6, 1],
      from: { shape: 'line', from: [xp - 0.9, 0.05], to: [xp + 0.9, 0.05] }, dir: Math.PI / 2, spread: 0.9, speed: [4, 9.5], gravity: 14, drag: 0.2,
      size: [0.09, 0.18], sizeOver: fall(0.3), color: ['core', 'primary', 'accent'], glow: 0.4,
    });
  }
  // Foam hangs where the block went in and drifts apart.
  fx.sprites({
    name: 'foam', sprite: 'puff', count: 5 * fx.intensity, at: tPlunge + 0.03, emit: 0.2, life: [0.6, 1],
    from: { shape: 'line', from: [xp - 1.2, 0.1], to: [xp + 1.2, 0.1] }, dir: Math.PI / 2, spread: 3.14, speed: [0.3, 1.4], drag: 1.2,
    size: [0.14, 0.3], sizeOver: pix || flat ? keys([0, 0.5], [0.2, 1], [1, 0]) : ramp(0.7, 1.3),
    alphaOver: pix ? undefined : fade(0.12, 0.6), color: ['core', 'secondary', 'accent'], glow: 0.3,
  });
  // The ring of water that spreads from the plunge, on the water's surface.
  const R = 2.6 * fx.p.wave;
  if (flat) {
    fx.shape(solidRing, {
      name: 'wave', space: 'ground', at: tPlunge, dur: 0.8, size: R, pos: [xp, 0], color: 'secondary', color2: 'core', glow: 0,
      p: { radius: ramp(0.12, 0.9, ease.outCubic), width: ramp(0.2, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'wave', space: 'ground', at: tPlunge, dur: 0.8, size: R, pos: [xp, 0], color: 'secondary', color2: 'core', glow: 0.8,
      alpha: keys([0, 0], [0.1, 0.7], [1, 0]), p: { radius: ramp(0.12, 0.9, ease.outCubic), width: ramp(0.2, 0.05, ease.out) },
    });
  }
  fx.light({ name: 'spray', color: 'primary', at: tPlunge, dur: 0.5, pos: [xp, 0.5], radius: 3.5 * k, intensity: ramp(1.8, 0, ease.out) });
  if (!calm) {
    fx.feel({ at: LEAN_AT, shake: 0.1 });
    fx.feel({ at: tPlunge, shake: 0.55, zoom: 0.03 });
  }
  fx.sound('rise', { at: CRACK_AT, volume: 0.4, pitch: 0.6 });
  fx.sound('whoosh', { at: tFall, volume: 0.5, pitch: 0.6 });
  fx.sound('explosion', { at: tPlunge, pitch: 0.55 });
  fx.signal('plunge', tPlunge);
}

export default defineEffect({
  id: 'ambient.glaciers',
  title: 'Glacier calving',
  category: 'ambient',
  use: 'A wall of ice at the water\'s edge splits, the upper block leans, hangs and plunges into the sea: place it at the waterline in front of the face, for a glacier level, an arctic cutscene or a cliff collapse.',
  find: {
    en: ['glacier', 'calving', 'ice collapse', 'iceberg', 'ice wall', 'ice cliff', 'arctic', 'ice fall', 'splash'],
    zh: ['冰川', '崩解', '冰崩', '冰山', '冰壁', '北极', '落水'],
  },
  events: ['land.heavy', 'break.stone'],
  timing: 'once',
  duration: DURATION,
  extent: 4.2,
  center: [1, 1.5],
  extentMax: 6.2,
  params: {
    height: { default: 3.2, min: 2.2, max: 4.5, about: 'Height of the ice wall in effect units; a taller wall drops a bigger block.' },
    width: { default: 1.2, min: 0.9, max: 1.8, about: 'Half the width of the wall in effect units, seen from the side: the thickness of the block.' },
    crack: { default: 0.3, min: 0.1, max: 0.6, about: 'How steeply the fracture drops toward the front, as a slope: 0.1 nearly level, 0.6 a steep cut.' },
    split: { default: 0.5, min: 0.35, max: 0.65, about: 'Where the fracture lies, as a share of the wall\'s height: low leaves a short stump and a tall block.' },
    hang: { default: 0.3, min: 0.1, max: 0.6, about: 'Seconds the block hangs leaning before it tips over: 0.1 falls almost at once, 0.6 a long, tense wait.' },
    tilt: { default: 0.22, min: 0.1, max: 0.4, about: 'How far in radians the block leans out before it falls.' },
    spray: { default: 30, min: 10, max: 60, about: 'Drops of water thrown up where the block lands.' },
    wave: { default: 1, min: 0.6, max: 1.6, about: 'Size of the ring of water that spreads from the plunge.' },
    chips: { default: 14, min: 6, max: 30, about: 'Chips of ice shaken loose and thrown up.' },
    grain: { default: 5, min: 3, max: 9, about: 'How many layers of old snow show in the ice, as a frequency: 3 broad bands, 9 fine banding.' },
  },
  variants: {
    iceberg: { about: 'A huge, slow collapse: a tall wall, a long hang and a big ring of water.', params: { height: 4.5, width: 1.7, hang: 0.6, wave: 1.5, spray: 50 }, speed: 0.85 },
    arctic: { about: 'Blue-white arctic ice under a cold light, with a steep fracture.', colors: ['#9fd8ff', '#1d4f8f', '#eaffff'], params: { crack: 0.5, chips: 22 } },
    shelf: { about: 'A low, wide shelf edge that shears off in one broad slab with a heavy splash.', params: { height: 2.4, width: 1.8, crack: 0.15, split: 0.45, spray: 55, wave: 1.4 } },
    mini: { about: 'A small, quick chunk dropping off a floe.', params: { height: 2.2, width: 0.9, hang: 0.1, spray: 14, wave: 0.7, chips: 8 }, speed: 1.3 },
    dirty: { about: 'Dark moraine-streaked ice that grinds off with a lot of debris and little spray.', colors: ['#7a8a96', '#2c3640', '#d9c9a8'], params: { chips: 30, spray: 14, grain: 9 } },
  },
  source: 'glaciers/calving-face-collapse',
  build(fx) {
    calve(fx, false);
  },
  reduced(fx) {
    calve(fx, true);
  },
});
