import { bump, clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { pyroFlare, pyroRow } from '../../shapes/ambient-pyro.ts';

type Param =
  | 'columns' | 'spacing' | 'height' | 'thickness' | 'sweep' | 'burn' | 'flicker' | 'flare' | 'sparks' | 'embers' | 'smoke' | 'depth';

/** The whole effect lasts this long. The last jet starts at `sweep` (0.9 at most) and burns for `burn` (0.65 at most). */
const DURATION = 1.6;
/** The sparks of the row are thrown from this many slices of it, each a little after the one before. */
const SLICES = 4;

/** Smoke: a puff's own painted colour turned greyer and darker by `t` (0 none, 1 full). */
const sooty = (p: Particle, t: number): void => {
  const l = 0.2126 * p.rgb[0] + 0.7152 * p.rgb[1] + 0.0722 * p.rgb[2];
  const k = 1 - 0.5 * t;
  p.rgb[0] = (p.rgb[0] + (l - p.rgb[0]) * 0.6 * t) * k;
  p.rgb[1] = (p.rgb[1] + (l - p.rgb[1]) * 0.6 * t) * k;
  p.rgb[2] = (p.rgb[2] + (l - p.rgb[2]) * 0.6 * t) * k;
};

/**
 * The row of fire. `calm` is the reduced-motion version: the same columns lighting in turn, steadier and without the
 * thrown sparks, and no camera shake.
 */
function pyro(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const cols = Math.round(fx.p.columns);
  const W = (cols * fx.p.spacing) / 2;
  const H = fx.p.height;
  const sweep = fx.p.sweep;
  const burn = fx.p.burn;
  const depth = fx.p.depth;
  // The quad holds the row: 0.4 units below the floor, and above it the tallest jet at its full flicker.
  const room = H * 0.56 + 0.3;
  const shapeP = { count: cols, sweep: sweep / DURATION, burn: burn / DURATION, persp: depth };

  // Light pooled over the stage, for soft themes; flat themes draw the flames alone.
  if (fx.look.edge > 0.2) {
    fx.shape(glow, {
      name: 'glow', size: [W + 1.2, H * 0.7 + 0.6], pos: [0, H * 0.3], color: 'secondary', color2: 'primary',
      alpha: keys([0, 0], [0.12, 0.5 * fx.look.edge], [0.6, 0.35 * fx.look.edge], [1, 0]), glow: 1, p: { power: 1.7 },
    });
  }

  // Smoke thrown from the tops of the jets as they burn, hanging and rising over the stage.
  if (fx.p.smoke >= 1) {
    const at = 0.25;
    const emit = sweep * 0.6 + 0.25;
    const L = DURATION - 0.05 - at - emit;
    fx.sprites({
      name: 'smoke', sprite: 'puff', at, count: fx.p.smoke * n, emit, life: [L * 0.6, L],
      from: { shape: 'line', from: [-W * 0.9, H * 0.75], to: [W * 0.9, H * 0.75] }, dir: Math.PI / 2, spread: 1.2,
      speed: [0.4, 1.1], drag: 1.2, gravity: -0.6, size: [0.5, 0.85], sizeOver: ramp(0.7, 1.4), rot: [0, 6.28], spin: [-0.5, 0.5],
      color: 'secondary', alpha: 0.55, alphaOver: bump(0.3), glow: 0.1, each: (p) => sooty(p, ease.smooth(clamp01(p.u / 0.5))),
    });
  }

  // The jets: one shape holds the whole row. A wide deep body with a hot tip, and a narrower bright core inside it, both
  // white-hot at the foot.
  const flick = calm ? fx.p.flicker * 0.3 : fx.p.flicker;
  fx.shape(pyroRow, {
    name: 'jets', size: [W, room], pos: [0, room - 0.4], color: 'core', color2: 'secondary', color3: 'accent',
    alpha: keys([0, 1], [0.96, 1], [1, 0]), glow: 0.8, p: { ...shapeP, height: H, width: fx.p.thickness, flicker: flick },
  });
  fx.shape(pyroRow, {
    name: 'jets', size: [W, room], pos: [0, room - 0.4], color: 'core', color2: 'primary', color3: 'primary',
    alpha: keys([0, 1], [0.96, 1], [1, 0]), glow: 0.9, p: { ...shapeP, height: H * 0.8, width: fx.p.thickness * 0.55, flicker: flick },
  });

  // A white flare at the foot of each jet as it lights.
  fx.shape(pyroFlare, {
    name: 'flare', size: [W, room], pos: [0, room - 0.4], color: 'core', color2: 'accent',
    alpha: keys([0, 1], [0.96, 1], [1, 0]), glow: 1, p: { ...shapeP, size: fx.p.flare },
  });

  // Sparks thrown up from the row, a slice of it at a time, in step with the sweep.
  if (!calm && fx.p.sparks >= 1) {
    for (let k = 0; k < SLICES; k++) {
      const x0 = -W + (2 * W * k) / SLICES;
      const x1 = x0 + (2 * W) / SLICES;
      fx.sprites({
        name: 'sparks', sprite: 'spark', at: (sweep * k) / SLICES, count: (fx.p.sparks * n) / SLICES, emit: sweep / SLICES + 0.1,
        life: [0.25, 0.5], from: { shape: 'line', from: [x0, 0.3], to: [x1, 0.3] }, dir: Math.PI / 2, spread: 0.9,
        speed: [3, 9], drag: 1.5, gravity: 8, size: [0.06, 0.1], aspect: [2.5, 4.5], sizeOver: fall(0.4), alphaOver: fall(0.5),
        color: ['core', 'accent', 'primary'], glow: 1,
      });
    }
  }

  // Embers that drift up over the stage after the jets.
  if (fx.p.embers >= 1) {
    const at = 0.1;
    const emit = sweep * 0.8 + 0.35;
    const L = DURATION - 0.05 - at - emit;
    fx.sprites({
      name: 'embers', sprite: 'mote', at, count: fx.p.embers * n, emit, life: [L * 0.5, L],
      from: { shape: 'line', from: [-W, 0.3], to: [W, 0.3] }, dir: Math.PI / 2, spread: 1.4, speed: [0.8, 2.6], drag: 1.2,
      gravity: -1.5, size: [0.07, 0.12], sizeOver: bump(0.25), color: ['primary', 'accent', 'secondary'], glow: 1,
    });
  }

  fx.light({
    name: 'light', dur: 1.5, pos: [0, H * 0.4], color: 'primary', radius: W + H + 2,
    intensity: keys([0, 0], [0.12, 2.2], [0.6, 1.6], [1, 0]),
  });
  fx.feel(calm ? {} : { shake: 0.25 });
  fx.sound('whoosh', { pitch: 0.7, volume: 0.9 });
  fx.sound('explosion', { at: 0.04, pitch: 0.8, volume: 0.6 });
}

export default defineEffect({
  id: 'ambient.metal',
  title: 'Ranked fire sweep',
  category: 'ambient',
  use: 'A heavy downbeat on a stage: a row of fire jets lights one after another across the row. Play it at the middle of the row, on the stage floor.',
  find: {
    en: ['pyro', 'fire jets', 'flame columns', 'stage fire', 'pyrotechnics', 'metal concert', 'flamethrower row', 'fire sweep', 'downbeat'],
    zh: ['舞台火焰', '火柱', '烟火', '火焰喷射', '重金属', '舞台特效'],
  },
  events: ['level.start', 'victory', 'reward.big', 'charge.release'],
  timing: 'once',
  duration: DURATION,
  extent: 5,
  center: [0, 2.3],
  // 12 jets 1.8 units apart are 10.8 units to a side; at height 6 their smoke and embers climb past 9.
  extentMax: 11.5,
  elemental: true,
  params: {
    columns: { default: 7, min: 3, max: 12, about: 'How many fire columns stand in the row. Rounded to a whole number.' },
    spacing: { default: 1.3, min: 0.8, max: 1.8, about: 'Distance between neighbouring columns, in units: tight is one wall of fire, wide leaves gaps.' },
    height: { default: 3.6, min: 2, max: 6, about: 'How high each jet shoots, in units.' },
    thickness: { default: 0.6, min: 0.3, max: 0.75, about: 'Width of each jet as a share of the room it has: thin tongues or fat plumes.' },
    sweep: { default: 0.5, min: 0.1, max: 0.9, about: 'Seconds the lighting takes to run across the row, back to front: a tiny number lights them nearly together.' },
    burn: { default: 0.6, min: 0.3, max: 0.65, about: 'Seconds each jet burns before it dies down.' },
    flicker: { default: 0.6, min: 0, max: 1, about: 'How much the flames sway and lick; 0 for steady columns.' },
    flare: { default: 1, min: 0.5, max: 1.3, about: 'Size of the white flare at the foot of each jet.' },
    sparks: { default: 18, min: 0, max: 40, about: 'How many sparks are thrown up from the row; 0 for none.' },
    embers: { default: 10, min: 0, max: 24, about: 'How many embers drift up over the stage; 0 for none.' },
    smoke: { default: 8, min: 0, max: 16, about: 'How many puffs of smoke hang above the jets; 0 for none.' },
    depth: { default: 0.5, min: 0, max: 1, about: 'How far back the first jets stand: 0 is a straight row, 1 makes the first ones small and high up the picture.' },
  },
  variants: {
    inferno: {
      about: 'A wall of fire: many tight, tall, fat columns lit almost at once.',
      params: { columns: 11, spacing: 0.9, height: 5, thickness: 0.65, sweep: 0.25, smoke: 14 }, shake: 1.5,
    },
    cold: {
      about: 'Cold fire: blue-white columns that light slowly and leave no smoke.',
      colors: ['#58c8ff', '#2f6bff', '#d6f6ff'], params: { sweep: 0.85, burn: 0.6, flicker: 0.3, smoke: 0 },
    },
    toxic: {
      about: 'Toxic green flame: thin, low, flickering jets with many embers.',
      colors: { primary: '#8dff3a', secondary: '#2f9f2a', accent: '#e6ff9a', core: '#f2ffd9' },
      params: { thickness: 0.3, height: 2.6, flicker: 1, embers: 22 },
    },
    quick: {
      about: 'A quick flash of a few tall columns lit almost together, with no smoke or embers.',
      params: { columns: 5, sweep: 0.15, burn: 0.5, height: 4.5, sparks: 8, smoke: 0, embers: 0 },
    },
  },
  build(fx) {
    pyro(fx, false);
  },
  reduced(fx) {
    pyro(fx, true);
  },
});
