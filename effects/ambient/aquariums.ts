import { bump, defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { causticNet } from '../../shapes/ambient-caustics.ts';

type Params = 'width' | 'depth' | 'cell' | 'speed' | 'chop' | 'waves' | 'bright' | 'line' | 'fine' | 'motes';

// Three seconds: a whole number of drawings in the stepped themes (45 at 15 a second, 36 at 12), so the loop never stutters.
const PERIOD = 3;

function make(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.width;
  const D = fx.p.depth;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  // Whole orbits per period only, so a loop closes. A calm version lets the seeds drift a little less far.
  const turns = Math.max(1, Math.round(fx.p.speed));
  const chop = calm ? fx.p.chop * 0.4 : fx.p.chop;
  const waves = Math.round(fx.p.waves);
  const phase = fx.rand.next();
  const cells = { sx: (2 * W) / fx.p.cell, sy: (2 * D) / fx.p.cell, amp: calm ? 0.2 : 0.32, chop, bright: fx.p.bright, waves, phase };
  // Brightness lifts both the opacity and the width of the net; flat themes have only the width.
  const level = Math.min(1, 0.45 + 0.4 * fx.p.bright);
  // The release: the lines thin to nothing, which reads in every theme (a fade is a ghost in the flat ones).
  const close = { size: keys([0, 1], [0.5, 0]), p: { line: keys([0, 1], [0.55, 0]) }, alpha: keys([0, 1], [0.6, 0]) };

  // A pool of daylight under the net, for soft-light themes.
  if (soft) {
    fx.shape(glow, {
      name: 'glow', space: 'ground', size: [W * 0.95, D * 0.95], color: 'accent', color2: 'core', glow: 1,
      alpha: (u) => 0.16 * Math.min(1.4, fx.p.bright) * (0.8 + 0.2 * Math.sin(TAU * u)), p: { power: 1.4 }, close: { alpha: keys([0, 1], [0.6, 0]) },
    });
  }
  // The net itself.
  fx.shape(causticNet, {
    name: 'net', space: 'ground', size: [W, D], color: 'primary', color2: 'core', color3: 'accent', glow: 0.9, alpha: level,
    p: { ...cells, turns, line: 0.075 * fx.p.line }, close,
  });
  const finer = fx.look.theme.pixel > 0 ? 1.5 : 2.2;
  // A finer net sliding the other way over it: the small bright cells between the large ones.
  if (fx.p.fine > 0) {
    fx.shape(causticNet, {
      name: 'ripples', space: 'ground', size: [W, D], color: 'secondary', color2: 'core', color3: 'secondary', glow: 0.9, alpha: Math.min(1, level * fx.p.fine),
      p: { ...cells, sx: cells.sx * finer, sy: cells.sy * finer, amp: 0.28, turns: -turns, line: 0.06 * fx.p.line, bright: fx.p.bright * 0.6, phase: phase + 0.37, chop: chop * 0.8 },
      close,
    });
  }
  // Specks hanging in the water, lit as they drift up through the light. Their life divides the period.
  fx.sprites({
    name: 'motes', sprite: 'mote', rate: fx.p.motes * k, life: [0.6, 1], from: { shape: 'box', w: W * 1.8, h: D * 0.6, at: [0, 0.1] },
    speed: [0.02, 0.1], gravity: -0.12, size: [0.025, 0.06], sizeOver: bump(0.5), alphaOver: bump(0.5), color: ['core', 'accent', 'primary'], glow: 1,
    close: { size: keys([0, 1], [0.35, 0]) },
  });
  fx.light({ name: 'glow', color: 'primary', radius: W + 0.5, intensity: (u) => 0.45 * (0.85 + 0.15 * Math.sin(TAU * u)) });
  fx.sound('sparkle', { volume: 0.12, loop: true });
}

export default defineEffect({
  id: 'ambient.aquariums',
  title: 'Tank floor caustics',
  category: 'ambient',
  kind: 'lightcast',
  objects: [],
  use: 'The wavering net of sunlight on the floor of an aquarium or a pool; lay it on the ground under water scenes and stop it when the scene leaves the water.',
  find: {
    en: ['caustics', 'aquarium', 'fish tank', 'pool light', 'underwater light', 'water ripple light', 'sunlight on water', 'light net', 'water floor'],
    zh: ['焦散', '水族箱', '鱼缸', '水底光影', '水波光', '泳池光', '水下光网'],
  },
  events: ['ambient.dust', 'weather.fog'],
  timing: 'loop',
  duration: PERIOD,
  release: 0.6,
  attack: 0.4,
  extent: 2.4,
  extentMax: 3.4,
  params: {
    width: { default: 2.2, min: 1, max: 3.2, about: 'Half the width of the lit floor, in units.' },
    depth: { default: 1.4, min: 0.6, max: 2.4, about: 'Half the depth of the lit floor, in units; a side view squashes it.' },
    cell: { default: 0.7, min: 0.4, max: 1.2, about: 'Size of the net\'s cells in units: small cells make a fine mesh, large ones a few big loops.' },
    speed: { default: 1, min: 1, max: 3, about: 'How fast the net slides, as whole turns of its cells per 3 s loop. Rounded to a whole number.' },
    chop: { default: 0.5, min: 0, max: 1, about: 'How choppy the surface is: how much the net is bent and rippled; 0 for a calm surface.' },
    waves: { default: 1, min: 0, max: 3, about: 'Waves of light that pass over the floor per loop; 0 for none. Rounded to a whole number.' },
    bright: { default: 1, min: 0.3, max: 2, about: 'Brightness of the net and its glow.' },
    line: { default: 1, min: 0.5, max: 2.2, about: 'Thickness of the net\'s lines.' },
    fine: { default: 0.7, min: 0, max: 1.4, about: 'Strength of the finer net sliding over the large one; 0 for none.' },
    motes: { default: 6, min: 0, max: 20, about: 'Specks drifting up through the light each second; 0 for none.' },
  },
  variants: {
    pool: {
      about: 'A bright swimming-pool floor: a fine, fast net of clear blue light and a lively surface.',
      colors: ['#37c8ff', '#9be8ff', '#ffffff'], params: { cell: 0.4, speed: 2, chop: 0.8, waves: 2, bright: 1.4 },
    },
    deep: {
      about: 'The floor of a deep tank: a dim, slow net of large cells and few specks.',
      colors: ['#2a64d8', '#7ad7c9', '#a8ecff'], params: { cell: 0.85, chop: 0.2, bright: 0.5, fine: 0.3, motes: 3 },
    },
    golden: {
      about: 'Late sun on a shallow bed: a warm gold net with wide lines and many glinting specks.',
      colors: ['#ffb43a', '#fff0b0', '#ff8a3a'], params: { line: 1.6, motes: 14, chop: 0.6 },
    },
    storm: {
      about: 'A rough, choppy surface that tears the net into a fast, jagged mesh with waves sweeping over it.',
      params: { chop: 1, speed: 3, waves: 3, cell: 0.4, line: 0.8 },
    },
    still: {
      about: 'A glassy surface: slow, large, gentle cells with no finer net and no waves.',
      params: { chop: 0, waves: 0, fine: 0, speed: 1, cell: 0.8, motes: 2 },
    },
    silkNet: {
      about: 'A shimmering sticky silk net of delicate pale threads studded with glistening dewdrop beads.',
      colors: ['#dfe8ee', '#f6e7b8', '#ffffff'],
      speed: 0.4,
      glow: 0.7,
      density: 1.4,
      params: { cell: 0.62, speed: 1, chop: 0.22, waves: 1, bright: 1.2, line: 0.52, fine: 0.55, motes: 18 },
      parts: {
        glow: { off: true },
        motes: { colors: ['#ffe896', '#fff9e0', '#ffffff'], size: 1.7, speed: 0.3 },
      },
    },
    bubbleNet: {
      about: 'A swaying underwater shimmer net filled with bright suspended rising bubbles.',
      colors: ['#1cc4c8', '#7cf4e8', '#d8fcff'],
      speed: 0.75,
      density: 2.2,
      params: { cell: 0.7, speed: 1, chop: 0.4, waves: 2, bright: 0.95, line: 0.72, fine: 0.35, motes: 20 },
      parts: {
        motes: { colors: ['#ffffff', '#c8faff', '#6aeaff'], size: 2.8, brightness: 1.3 },
      },
    },
    prismLattice: {
      about: 'A swaying rainbow prism lattice on the floor with counter-drifting spectral light facets and glinting crystal motes.',
      colors: ['#ff3355', '#00d4ff', '#ffd629'],
      speed: 0.75,
      glow: 1.2,
      params: { width: 2.1, depth: 1.35, cell: 0.72, speed: 1, chop: 0, waves: 2, bright: 1.15, line: 0.95, fine: 1.4, motes: 14 },
      parts: {
        glow: { colors: ['#9d4dff', '#4df0ff'], brightness: 0.7 },
        net: { colors: ['#ff2e55', '#ffd426', '#c84dff'] },
        ripples: { colors: ['#00e5ff', '#38ff7a'], brightness: 1.7, offset: [0.06, -0.03] },
        motes: { colors: ['#ff477e', '#ffea47', '#00f0ff'], size: 1.6, brightness: 1.3 },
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
