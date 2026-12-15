import { clamp01, defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { stairColumn, stairTread } from '../../shapes/tech-illusions.ts';

type Param = 'steps' | 'climb' | 'turns' | 'fold' | 'rise' | 'radius' | 'breadth' | 'glimmer';

/** One flight of the loop, in seconds. 4 s is a whole number of drawings at 12 and 15 a second, so stepped themes loop exactly. */
const D = 4;
const UP = Math.PI / 2;
/** Seconds the ending takes after stop(). */
const RELEASE = 0.6;
/** Tread thickness, in units. */
const THICK = 0.2;

/**
 * The endless stair. Treads spiral round a column, each rising as it turns, and the top tread melts away exactly as a
 * new one grows at the bottom, so the climb never reaches a landing. A tread behind the column is drawn under it and
 * one in front over it, so each step is drawn twice, once visible at each side of the column. `calm` is the
 * reduced-motion version: one slow flight per loop and no sparks.
 */
function stair(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const N = Math.round(fx.p.steps);
  const k = calm ? 1 : Math.round(fx.p.climb);
  const R = fx.p.radius;
  const H = fx.p.rise;
  const tilt = fx.p.fold;
  const flat = fx.look.solid > 0;
  const rc = 0.72 * R;
  const hl = 0.45 * R;
  const hw = 0.26 * R * fx.p.breadth;
  // A tread's quad: the plank can lie any way round, foreshortened by the fold.
  const hx = hl + hw + 0.05;
  const hy = tilt * (hl + hw) + THICK + 0.05;
  const base = 0.12;

  // Where tread i is, at a share `phi` (0 at the bottom, 1 at the top) of its climb.
  const turn = (phi: number): number => -UP * 2 + fx.p.turns * TAU * phi;
  const place = (phi: number): [number, number] => {
    const t = turn(phi);
    return [rc * Math.cos(t), base + H * phi + rc * tilt * Math.sin(t)];
  };
  // A tread grows from the bottom of the column and melts away at its top; behind the column or in front of it.
  const seen = (phi: number, front: boolean): number => {
    const back = Math.sin(turn(phi)) > 0;
    if (back === front) return 0;
    return ease.smooth(clamp01(phi / 0.12)) * ease.smooth(clamp01((1 - phi) / 0.12));
  };
  const treads = (front: boolean): void => {
    for (let i = 0; i < N; i += 1) {
      const phi = (u: number): number => (k * u + i / N) % 1;
      fx.shape(stairTread, {
        name: 'steps', pos: (u) => place(phi(u)),
        size: [(u) => hx * seen(phi(u), front) * (1 - 0.12 * Math.sin(turn(phi(u)))), (u) => hy * seen(phi(u), front) * (1 - 0.12 * Math.sin(turn(phi(u))))],
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.35,
        p: { hx, hy, theta: (u) => turn(phi(u)), tilt, hl, hw, th: THICK, shade: (u) => 0.75 + 0.35 * Math.cos(turn(phi(u)) + 0.8) },
        close: { size: keys([0, 1], [0.7, 0]) },
      });
    }
  };

  // ---- the floor the column stands on
  if (flat) {
    fx.shape(solidRing, {
      name: 'floor', space: 'ground', size: 1.15 * R, color: 'secondary', color2: 'accent', p: { radius: 0.8, width: 0.08 * fx.look.chunk },
      close: { size: keys([0, 1], [0.6, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'floor', space: 'ground', size: 1.2 * R, color: 'secondary', color2: 'accent', glow: 0.7, alpha: 0.7,
      p: { radius: 0.7, width: 0.07, bloom: 0.8 }, close: { size: keys([0, 1], [0.6, 0]) },
    });
  }
  if (fx.look.edge > 0.2) {
    fx.shape(glow, {
      name: 'halo', pos: [0, base + H * 0.6], size: [1.1 * R + 0.4, 0.6 * H + 0.6], color: 'secondary', color2: 'primary', glow: 1,
      alpha: (u) => 0.16 + 0.07 * Math.sin(u * TAU), p: { power: 1.6 },
    });
  }

  // ---- treads behind the column, the column, treads in front of it
  treads(false);
  const ph = (H + 0.9) / 2;
  fx.shape(stairColumn, {
    name: 'column', pos: [0, ph - 0.3], size: [0.5, ph + 0.1], color: 'secondary', color2: 'primary', color3: 'accent',
    p: { hx: 0.5, hy: ph + 0.1, pw: 0.18 + 0.1 * R, ph, ring: 0.9 }, close: { size: keys([0, 1], [0.7, 0]) },
  });
  treads(true);

  // ---- sparks drifting up the stair
  if (!calm && fx.p.glimmer > 0) {
    fx.sprites({
      name: 'sparks', sprite: 'mote', rate: fx.p.glimmer * n, life: [1.4, 2],
      from: { shape: 'box', w: 1.7 * R, h: 0.4, at: [0, 0.25] }, dir: UP, spread: 0.5, speed: [0.5, 1.1], gravity: -0.5, drag: 0.4,
      size: [0.04, 0.08], sizeOver: keys([0, 0.4], [0.2, 1], [0.8, 0.8], [1, 0]), alphaOver: flat ? undefined : keys([0, 0], [0.2, 0.9], [0.7, 0.8], [1, 0]),
      wobble: { amp: 0.15, freq: 0.7 }, color: ['core', 'accent', 'primary'], glow: 0.9, close: { size: keys([0, 1], [0.35, 0]) },
    });
  }
  fx.light({ name: 'light', pos: [0, base + H * 0.6], color: 'primary', intensity: (u) => 0.6 + 0.2 * Math.sin(u * TAU), radius: 2.4 * R + 1 });
  fx.sound('rise', { loop: true, volume: 0.3 });
}

export default defineEffect({
  id: 'tech.illusions',
  title: 'Endless stair',
  category: 'tech',
  use: 'A staircase that climbs forever: a puzzle level, a dream or a mind-bending shrine. Play it where the column stands and stop it when the puzzle is solved.',
  find: {
    en: ['endless stair', 'impossible staircase', 'penrose stairs', 'optical illusion', 'infinite staircase', 'spiral stair', 'never ending steps', 'escher stairs', 'puzzle illusion'],
    zh: ['无尽阶梯', '不可能的楼梯', '视错觉', '螺旋楼梯', '彭罗斯阶梯', '永无止境的台阶'],
  },
  events: ['objective', 'ui.target'],
  timing: 'loop',
  duration: D,
  release: RELEASE,
  extent: 2.8,
  center: [0, 1.5],
  extentMax: 3.8,
  params: {
    steps: { default: 9, min: 5, max: 11, about: 'How many treads are on the stair at once. Rounded to a whole number.' },
    climb: { default: 1, min: 1, max: 3, about: 'How many times each tread climbs the full stair in one loop: 1 is a slow climb, 3 a fast one. Rounded to a whole number so the loop has no jump.' },
    turns: { default: 1.5, min: 0.75, max: 2.5, about: 'How many times the stair winds round the column from bottom to top.' },
    fold: { default: 0.45, min: 0.25, max: 0.75, about: 'How steeply the camera looks down on the stair: low is nearly side-on, high is looking down the column.' },
    rise: { default: 3, min: 2, max: 4.2, about: 'Height of the stair, in units.' },
    radius: { default: 1.2, min: 0.8, max: 1.6, about: 'How wide the stair winds round the column, in units.' },
    breadth: { default: 1, min: 0.6, max: 1.6, about: 'How broad each tread is, as a share of the usual width.' },
    glimmer: { default: 10, min: 0, max: 28, about: 'Sparks a second drifting up the stair; 0 for none.' },
  },
  variants: {
    stone: {
      about: 'Old grey stone treads round a dark pillar, with no sparks: a quiet ruin.',
      colors: ['#a9a49a', '#5d5a55', '#d8d2c0', '#f2eee2'], params: { glimmer: 0, breadth: 1.3, climb: 1 },
    },
    gold: {
      about: 'A golden stair, steep and tall, with plenty of sparks, for a treasure or a heaven.',
      colors: ['#ffc93c', '#b8741a', '#fff0a0', '#fffbe0'], params: { rise: 3.8, turns: 2.2, steps: 11, glimmer: 24 },
    },
    swift: {
      about: 'A fast, flat spiral: treads race up the column seen from nearly side-on.',
      params: { climb: 3, fold: 0.3, turns: 1, steps: 7 },
    },
    void: {
      about: 'A cold violet staircase into the dark, narrow, many treads and drifting sparks.',
      colors: ['#8a5bff', '#3a1f9a', '#7dfcff', '#e8e0ff'], params: { steps: 11, radius: 0.9, breadth: 0.7, glimmer: 18 },
    },
  },
  build(fx) {
    stair(fx, false);
  },
  reduced(fx) {
    stair(fx, true);
  },
});
