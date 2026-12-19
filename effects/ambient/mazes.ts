import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { hedgeMaze } from '../../shapes/ambient-mazes.ts';

const TAU = Math.PI * 2;
/** One slow turn of the light. 3 s is a whole number of frames at 12 and 15 fps, so stepped themes loop exactly. */
const PERIOD = 3;
const RELEASE = 0.7;
/** Seconds the maze takes to fade in. The sun's climb starts as it does and lasts a little longer. */
const ATTACK = 0.4;
const CLIMB = 1.8;

/** The ending: the whole maze shrinks away, solid, over the release (0 at the stop, 1 at its end). */
const shrink = { size: keys([0, 1], [0.7, 0.55], [1, 0]) };

export default defineEffect({
  id: 'ambient.mazes',
  title: 'Hedge maze at dawn',
  category: 'ambient',
  kind: 'shadow',
  objects: ['ground', 'hedges', 'topiary'],
  use: 'A hedge maze seen from above in low morning light, its walls throwing long shadows toward the middle. Play it on a map, a puzzle board or a goal area, and stop it when the maze is solved.',
  find: {
    en: ['hedge maze', 'labyrinth', 'maze', 'topiary', 'garden maze', 'dawn shadows', 'puzzle board', 'maze goal'],
    zh: ['迷宫', '树篱迷宫', '黎明', '花园', '树篱', '长影', '迷路'],
  },
  events: ['objective', 'ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  extent: 2.9,
  // The biggest maze with the biggest courtyard topiary: the maze itself reaches 0.9 of its quad, the dew drifts a little past.
  extentMax: 4.3,
  params: {
    size: { default: 2.4, min: 1.4, max: 3.4, about: 'Half the width of the maze in units, edge to edge.' },
    cells: { default: 6, min: 4, max: 9, about: 'Corridors across the maze: more makes a tighter, busier maze. Rounded to a whole number.' },
    paths: { default: 0.5, min: 0.25, max: 0.8, about: 'How open the maze is: the share of inner walls left out, so 0.8 has wide open paths and 0.25 a dense tangle.' },
    hedge: { default: 0.34, min: 0.14, max: 0.45, about: 'How thick the clipped hedges are, in corridor widths.' },
    shadow: { default: 0.7, min: 0, max: 2.4, about: 'How far each hedge throws its shadow toward the centre, in corridor widths; 0 for no shadows.' },
    layout: { default: 3, min: 0, max: 9, about: 'Which maze pattern is laid out; each number is a different maze. Rounded to a whole number.' },
    topiary: { default: 1, min: 0.4, max: 1.4, about: 'Size of the spiral topiary standing in the middle courtyard.' },
    sway: { default: 1, min: 0, max: 2, about: 'How much the light drifts: the sun\'s glow wandering and the shadows breathing; 0 holds them still.' },
    dew: { default: 12, min: 0, max: 30, about: 'Specks of dew and pollen drifting in the morning light per second; 0 for none.' },
  },
  variants: {
    dusk: {
      about: 'A red evening: long shadows, deep orange light and a tighter, denser maze.',
      colors: ['#7aa83a', '#f2a24a', '#ff6a3d', '#ffe0a0'], params: { shadow: 2.2, paths: 0.35, sway: 0.5 },
    },
    frost: {
      about: 'A frozen winter maze: pale blue hedges, long thin shadows and drifting white flecks.',
      colors: ['#9fd8ff', '#e8f6ff', '#5aa0e0', '#ffffff'], params: { shadow: 1.8, hedge: 0.2, dew: 26 },
    },
    grand: {
      about: 'A grand palace maze: a big, wide pattern of many corridors with a large topiary.',
      params: { size: 3.2, cells: 9, topiary: 1.4, hedge: 0.2, shadow: 0.8 },
    },
    sunrisePath: {
      about: 'Long hedge shadows draw back at sunrise, revealing golden gravel paths through a small garden.',
      speed: 0.55, glow: 0.35,
      parts: {
        ground: { colors: ['#ffe6a3', '#ff993d', '#ffc156', '#fff1cf'] },
        hedges: { colors: ['#0c402b', '#247341', '#155f3a', '#74aa47'] },
        shadows: { colors: ['#101635', '#101635', '#101635'] },
        topiary: { colors: ['#2f6043', '#83a845', '#316439', '#f0cf69'] },
        sun: { off: true },
      },
      params: { cells: 6, paths: 0.65, layout: 7, hedge: 0.39, shadow: 0.36, topiary: 0.55, sway: 0.15, dew: 5 },
    },
    open: {
      about: 'A simple garden: wide open paths and short soft shadows, with no dew.',
      params: { paths: 0.8, cells: 4, shadow: 0.5, dew: 0, hedge: 0.2 },
    },
  },
  source: 'mazes/topiary-spiral',
  build(fx) {
    const n = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const pix = fx.look.theme.pixel > 0;
    const R = fx.p.size;
    const L = fx.p.shadow;
    const sway = fx.p.sway;
    // Unrecoloured, a hedge maze is green hedges on sandy gravel with a sunlit crown: the roles that keep their meaning.
    // Given colours, the hedges take the main colour, the crown the second, the topiary the third and its tip the fourth.
    const own = (part: string, plain: Role, given: Role): Role => (fx.recoloured(part) ? given : plain);
    const maze = {
      cells: fx.p.cells, open: fx.p.paths, thick: fx.p.hedge, layout: fx.p.layout, topiary: fx.p.topiary, bloom: soft ? 0.5 : 0,
    };

    fx.shape(hedgeMaze, {
      name: 'ground', size: R, color: own('ground', 'gold', 'secondary'), color2: own('ground', 'gold', 'accent'), color3: 'core', glow: 0.1, close: shrink,
      p: { ...maze, mode: 0 },
    });
    fx.shape(hedgeMaze, {
      name: 'hedges', size: R, color: 'good', color2: own('hedges', 'gold', 'accent'), color3: 'core', glow: 0.3, close: shrink,
      p: { ...maze, mode: 1 },
    });

    // The shadows: long as the sun comes up (the opening), then they breathe a little round their usual length.
    // The opening ends exactly where the standing shadows begin, so nothing jumps.
    if (L > 0) {
      fx.shape(hedgeMaze, {
        name: 'shadows', loop: false, at: ATTACK, dur: CLIMB - ATTACK, size: R, color: own('shadows', 'dark', 'accent'), glow: 0, alpha: keys([0, 0], [0.12, 1]),
        p: { ...maze, mode: 2, sun: (u) => L * (1 + 1.3 * (1 - ease.out(u))) },
      });
      fx.shape(hedgeMaze, {
        name: 'shadows', at: CLIMB, size: R, color: own('shadows', 'dark', 'accent'), glow: 0, close: shrink,
        p: { ...maze, mode: 2, sun: (u) => L * (1 + 0.07 * sway * Math.sin(TAU * u)) },
      });
    }

    fx.shape(hedgeMaze, {
      name: 'topiary', size: R, color: own('topiary', 'good', 'accent'), color2: own('topiary', 'gold', 'secondary'), color3: 'core', glow: 0.4, close: shrink,
      p: { ...maze, mode: 3 },
    });

    // A wash of low sun that wanders slowly across the maze: soft light only, since flat styles have no see-through paint.
    if (soft) {
      fx.shape(glow, {
        name: 'sun', size: R, pos: (u) => [0.1 * R * sway * Math.sin(TAU * u), 0.08 * R * sway * Math.cos(TAU * u)],
        color: 'gold', color2: 'core', glow: 1, alpha: 0.2, close: { size: keys([0, 1], [1, 0.4]), alpha: keys([0, 1], [1, 0]) }, p: { power: 1.4 },
      });
    }

    // Dew and pollen drifting up through the light; a stream repeats every longest life, which is one period.
    fx.sprites({
      name: 'dew', sprite: 'mote', rate: fx.p.dew * n, life: [1.5, PERIOD],
      from: { shape: 'box', w: 1.8 * R, h: 1.8 * R }, dir: Math.PI / 2, spread: 3, speed: [0.05, 0.25], gravity: -0.1, drag: 0.5,
      size: [0.04, 0.08], sizeOver: pix ? keys([0, 0], [0.2, 1], [0.8, 1], [1, 0]) : keys([0, 0.2], [0.25, 1], [0.8, 0.9], [1, 0.2]),
      alphaOver: pix ? undefined : keys([0, 0], [0.2, 1], [0.8, 1], [1, 0]), wobble: { amp: 0.1, freq: 0.7 },
      color: ['core', 'gold'], glow: 1, close: { size: keys([0, 1], [0.4, 0]) },
    });

    fx.light({ name: 'light', pos: [0, 0], color: 'gold', intensity: (u) => 0.6 + 0.15 * sway * Math.sin(TAU * u), radius: 2.2 * R });
    fx.sound('sparkle', { volume: 0.5 });
    fx.sound('sweep', { when: 'stop', volume: 0.4 });
  },
});
