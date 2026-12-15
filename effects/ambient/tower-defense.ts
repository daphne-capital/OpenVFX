import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { cellFrame, ghostTower, gridPatch } from '../../shapes/ambient-tower.ts';

type Params = 'ghostOpacity' | 'cell' | 'towerHeight' | 'range' | 'gridReach' | 'shimmer' | 'litStrength' | 'pulse';

/** One sweep of the demonstration cursor, in seconds: a whole number of drawings at 12 and 15 a second. */
const PERIOD = 6;
const RELEASE = 0.6;

const closing = keys([0, 1], [1, 0]);

/**
 * Where the cursor is: the game's aim point, set live with handle.aim, in the effect's own units; or, when the game has
 * given none, a slow sweep over a few squares so the effect shows what it does on its own.
 */
function cursorAt(fx: Fx<Params>, u: number): Vec2 {
  if (fx.target) return fx.target;
  const c = fx.p.cell;
  return [c * 1.4 * Math.sin(TAU * u), c * 0.75 * Math.sin(TAU * 2 * u + 0.8)];
}

/** The centre of the square the cursor is in: squares are `cell` wide and one has its centre on the effect's origin. */
function snapped(fx: Fx<Params>, u: number): Vec2 {
  const [x, y] = cursorAt(fx, u);
  const c = fx.p.cell;
  return [Math.round(x / c) * c, Math.round(y / c) * c];
}

/** How near the cursor is to leaving its square, 0 at the middle to 1 at an edge: the moment the next square lights. */
function nearEdge(fx: Fx<Params>, u: number): number {
  const [x, y] = cursorAt(fx, u);
  const [sx, sy] = snapped(fx, u);
  const half = fx.p.cell / 2;
  return Math.min(1, Math.max(Math.abs(x - sx), Math.abs(y - sy)) / half);
}

function ghost(fx: Fx<Params>): void {
  const c = fx.p.cell;
  const reach = fx.p.gridReach;
  const rise = 0.85 * c * fx.p.towerHeight;
  const smooth = (a: number, b: number, v: number): number => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const flat = fx.look.solid > 0;

  // The grid: faint lines round the square the cursor is in, moving with it.
  const patch = (reach + 1) * c;
  fx.shape(gridPatch, {
    name: 'grid', pos: (u) => snapped(fx, u), size: patch, color: 'accent', color2: 'secondary', alpha: flat ? 1 : 0.9,
    p: { cell: () => 1 / (reach + 1), reach: () => reach, width: () => (flat ? 0.03 : 0.1) },
    close: { size: closing },
  });

  // The square under the tower lights up, brightest when the cursor is about to cross into the next one.
  const frame = 0.62 * c;
  fx.shape(cellFrame, {
    name: 'cell', pos: (u) => snapped(fx, u), size: frame, color: 'primary', color2: 'core',
    alpha: (u) => Math.min(1, fx.p.litStrength * (0.4 + 0.6 * smooth(0.5, 1, nearEdge(fx, u)))
      * (1 + 0.25 * Math.sin(TAU * Math.round(fx.p.pulse) * u))),
    glow: 0.8, p: { half: () => (0.5 * c) / frame - 0.05, width: () => (flat ? 0.1 : 0.06), dot: () => 0.1 },
    close: { size: closing },
  });

  // A pool under it on the floor, and how far the tower would shoot.
  fx.shape(ring, {
    name: 'base', pos: (u) => snapped(fx, u), size: 0.6 * c, color: 'accent', color2: 'core', space: 'ground', alpha: 0.7, glow: 0.7,
    p: { radius: () => 0.62, width: () => (flat ? 0.14 : 0.09), bloom: () => 0.8 }, close: { size: closing },
  });
  const far = fx.p.range * 1.1 + 0.3;
  fx.shape(ring, {
    name: 'range', pos: (u) => snapped(fx, u), size: far, color: 'secondary', color2: 'primary', space: 'ground', alpha: flat ? 1 : 0.4,
    p: { radius: () => fx.p.range / far, width: () => (flat ? 0.02 : 0.012), bloom: () => 0.4 }, close: { size: closing },
  });

  // The tower itself, see-through by the game's own setting (handle.set('ghost', 0..1) changes it live).
  fx.shape(ghostTower, {
    name: 'tower', pos: (u) => {
      const [x, y] = snapped(fx, u);
      return [x, y + 0.85 * rise - 0.2 * c];
    },
    size: rise, color: 'primary', color2: 'core', color3: 'accent', alpha: () => Math.min(1, Math.max(0, fx.input('ghost', fx.p.ghostOpacity))),
    glow: 0.6, p: { shimmer: () => fx.p.shimmer, bands: () => 9 }, close: { size: closing },
  });

  fx.sound('sparkle', { volume: 0.25 });
}

export default defineEffect({
  id: 'ambient.tower-defense',
  title: 'Ghost tower cursor',
  category: 'ambient',
  use: 'A tower-defense game while the player picks where to build: play it centred on a grid square, point it with handle.aim and it snaps the see-through tower to the middle of each square.',
  find: {
    en: ['ghost tower', 'build cursor', 'placement preview', 'tower defense', 'snap to grid', 'build mode', 'hover tower', 'grid highlight'],
    zh: ['塔防', '幽灵塔', '建造预览', '网格吸附', '放置塔'],
  },
  events: ['ambient.dust'],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  extent: 5.5,
  // The cursor sweeps 1.4 squares to each side; at the widest squares and grid that is about 7.7 units out.
  extentMax: 11,
  source: 'tower-defense/ghost-tower-hover',
  params: {
    ghostOpacity: { default: 0.5, min: 0.15, max: 0.95, about: 'How see-through the tower is: 0.15 a faint hint, 0.95 almost solid. The game can drive it live with handle.set("ghost", n).' },
    cell: { default: 1.4, min: 0.8, max: 2.2, about: 'Width of a grid square in units; the tower snaps to the middle of squares this wide, one of them centred on the origin.' },
    towerHeight: { default: 1, min: 0.6, max: 1.6, about: 'How tall the tower stands over its square: 0.6 a squat turret, 1.6 a keep.' },
    range: { default: 2.2, min: 0, max: 4, about: 'Radius of the circle showing how far the tower reaches, in units; 0 for none.' },
    gridReach: { default: 1.5, min: 1, max: 3, about: 'How many squares out the grid lines show round the cursor before they fade away.' },
    shimmer: { default: 0.5, min: 0, max: 1, about: 'How strongly scan bands drift up the tower like a projection; 0 for a steady tower.' },
    litStrength: { default: 1, min: 0.3, max: 1.4, about: 'How bright the lit square is.' },
    pulse: { default: 1, min: 0, max: 3, about: 'How many times the lit square throbs in each six-second sweep, rounded to a whole number; 0 for steady.' },
  },
  variants: {
    blueprint: {
      about: 'A drafting-table look: cyan lines, a wide range circle and a strongly scanning tower.',
      colors: ['#4fd8ff', '#1b6fa8', '#e4fbff'], params: { shimmer: 1, range: 3.4, gridReach: 3, ghostOpacity: 0.4 },
    },
    stealth: {
      about: 'Barely there: a faint tower and a wide quiet grid with no range circle, for a quiet build mode.',
      params: { ghostOpacity: 0.3, range: 0, gridReach: 2, cell: 1.7, litStrength: 0.8 },
    },
    keep: {
      about: 'A big square and a tall tower for large defences, with a long reach.',
      params: { cell: 1.9, towerHeight: 1.4, range: 3.6 },
    },
    forbidden: {
      about: 'A blocked spot: a red, nearly solid tower with a hard pulse and no range.',
      colors: ['#ff4d4d', '#8a1f1f', '#ffd6d0'], params: { ghostOpacity: 0.75, pulse: 3, range: 0, shimmer: 0 },
    },
  },
  build(fx) {
    ghost(fx);
  },
  reduced(fx) {
    ghost(fx);
  },
});
