import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import { formBoards, formFace, pourSeam } from '../../shapes/ambient-formwork.ts';

const UP = Math.PI / 2;
/** Seconds the whole play takes: the pour stands, the boards come away, the raking light finds the grain, the wall goes. */
const DURATION = 4.2;
// Where the beats fall, as a share of the play.
const RISE = 0.1;
const STRIP_FROM = 0.2;
const STRIP_TO = 0.5;
const BEAM_FROM = 0.46;
const BEAM_TO = 0.84;
const GONE_FROM = 0.87;
const GONE_TO = 0.975;

/** A share of the way from `a` to `b`, held at 0 before and at 1 after. */
const between = (a: number, b: number) => (u: number): number => clamp01((u - a) / (b - a));

export default defineEffect({
  id: 'ambient.brutalism',
  title: 'Plank grain print',
  category: 'ambient',
  use: 'A raw concrete wall cast against timber boards: the boards are stripped and every knot and saw line stays printed in the face. Place it on a wall section or a backdrop.',
  find: {
    en: ['concrete wall', 'brutalism', 'brutalist', 'board marked concrete', 'formwork', 'plank grain', 'timber boards', 'raw concrete', 'wall reveal', 'strip the forms', 'pour line'],
    zh: ['混凝土墙', '粗野主义', '清水混凝土', '模板木纹', '木板拆模', '浇筑缝', '建筑墙面'],
  },
  events: ['break.wood', 'break.stone'],
  timing: 'once',
  duration: DURATION,
  extent: 2.6,
  // Rubble falls below the wall and the boards are hoisted away above it.
  center: [0, -0.25],
  extentMax: 4.2,
  params: {
    boards: { default: 5, min: 3, max: 8, about: 'How many timber boards stand across the wall; fewer are wider. Rounded to a whole number.' },
    uneven: { default: 0.5, min: 0, max: 1, about: 'How much the boards differ in width: 0 for even boards, 1 for a wide spread of narrow and wide ones.' },
    depth: { default: 1, min: 0.3, max: 1.6, about: 'How deeply the grain, knots and saw lines are pressed into the concrete, and how heavy the pour line is.' },
    lines: { default: 4, min: 2, max: 8, about: 'How many grain lines run down each board.' },
    knots: { default: 1, min: 0, max: 3, about: 'Knots per board, which bend the grain round them; 0 for clear boards. Rounded to a whole number.' },
    pour: { default: 0.5, min: 0.15, max: 0.85, about: 'Height of the pour line across the wall, from the foot (0) to the top (1).' },
    stagger: { default: 0.6, min: 0, max: 1, about: 'How much the boards come away one after another: 0 all together, 1 a slow ripple.' },
    shine: { default: 1, min: 0.2, max: 1.6, about: 'Strength of the low light that sweeps across the face and catches the pressed grain.' },
    debris: { default: 18, min: 0, max: 40, about: 'Splinters, crumbs and dust shaken loose as the boards come away; 0 for none.' },
    span: { default: 1.8, min: 1.2, max: 2.6, about: 'Half the width of the wall, in units.' },
    height: { default: 1.4, min: 1, max: 1.8, about: 'Half the height of the wall, in units.' },
  },
  variants: {
    concrete: {
      about: 'Honest materials: pale timber against grey cast concrete with dark graphite grain.',
      colors: ['#d8b88a', '#9a9ca0', '#3f4348', '#f6f1e6'],
    },
    rough: {
      about: 'Seven uneven, knotty boards with deep grain and a shower of splinters.',
      params: { boards: 7, uneven: 0.95, depth: 1.5, lines: 7, knots: 3, debris: 34 },
    },
    smooth: {
      about: 'Three wide, clear boards and a shallow imprint, as from fresh plywood.',
      params: { boards: 3, uneven: 0, depth: 0.45, lines: 2, knots: 0, debris: 5, shine: 1.4 },
    },
    bunker: {
      about: 'A long low wall whose boards all come off together, with a low pour line.',
      params: { span: 2.6, height: 1, boards: 7, stagger: 0.1, pour: 0.3 },
    },
    quick: {
      about: 'A fast site hoist: the boards are gone in a moment and the light barely lingers.',
      speed: 1.6, params: { stagger: 0.2, debris: 8, shine: 0.6 },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const boards = Math.round(fx.p.boards);
    const knots = Math.round(fx.p.knots);
    const W = fx.p.span;
    const H = fx.p.height;
    const D = fx.duration;
    // The quad is a little bigger than the wall (the shapes fill 0.94 of it), so the wall's edge keeps its ink outline.
    const size: [number, number] = [W / 0.94, H / 0.94];
    // The raking light enters from the left of the wall and leaves past the right.
    const beam = (u: number): number => -1.3 + 2.6 * ease.smooth(between(BEAM_FROM, BEAM_TO)(u));
    const born = (u: number): number => ease.outCubic(between(0, RISE)(u));
    const gone = (u: number): number => ease.in(between(GONE_FROM, GONE_TO)(u));
    // Shared by the three shapes so their boards line up; each alpha is solid until the last instant.
    const wall = { boards, uneven: fx.p.uneven, born, gone };
    const alpha = keys([0, 1], [0.985, 1], [1, 0]);
    // The pour line sits at fx.p.pour of the wall's height, in the shapes' own coordinates.
    const seamY = -0.94 + fx.p.pour * 1.88;

    // The concrete face with everything pressed into it.
    fx.shape(formFace, {
      name: 'wall', size, color: 'secondary', color2: 'accent', color3: 'core', alpha, glow: 0,
      p: { ...wall, depth: fx.p.depth, lines: fx.p.lines, knots, beam, shine: fx.p.shine },
    });
    // The cold joint where one pour met the next.
    fx.shape(pourSeam, {
      name: 'pourLine', size, color: 'core', color2: 'primary', color3: 'accent', alpha, glow: 0,
      p: { born, gone, y: seamY, depth: fx.p.depth, wob: 1 },
    });
    // The boards, over both, until they are hoisted away.
    fx.shape(formBoards, {
      name: 'boards', size, color: 'primary', color2: 'accent', color3: 'core', alpha, glow: 0,
      p: { ...wall, lines: fx.p.lines, knots, stagger: fx.p.stagger, strip: (u) => ease.inOut(between(STRIP_FROM, STRIP_TO)(u)) },
    });

    // What shakes loose as the boards come away: splinters of timber, grit, and a breath of dust.
    const t0 = STRIP_FROM * D;
    const t1 = STRIP_TO * D;
    const amount = fx.p.debris * n;
    const shrink = keys([0, 0.4], [0.12, 1], [0.7, 0.85], [1, 0]);
    fx.sprites({
      name: 'splinters', sprite: 'shard', count: amount * 0.7, at: t0, emit: t1 - t0, life: [0.35, 0.7],
      from: { shape: 'box', w: 2 * W, h: 2 * H }, dir: UP, spread: Math.PI * 1.4, speed: [0.3, 1.4], gravity: 5, drag: 0.4,
      size: [0.05, 0.1], aspect: [2, 4], sizeOver: shrink, alphaOver: fade(0.05, 0.3), rot: 'velocity', spin: [-6, 6], color: ['primary', 'secondary'],
    });
    fx.sprites({
      name: 'crumbs', sprite: 'mote', count: amount * 1.1, at: t0, emit: t1 - t0 + 0.2, life: [0.3, 0.6],
      from: { shape: 'box', w: 2 * W, h: 1.4 * H }, dir: UP, spread: Math.PI * 1.6, speed: [0.1, 0.7], gravity: 3.5, drag: 0.8,
      size: [0.03, 0.06], sizeOver: shrink, alphaOver: fade(0.05, 0.4), color: ['accent', 'secondary'],
    });
    fx.sprites({
      name: 'dust', sprite: 'puff', count: amount * 0.35, at: t0, emit: t1 - t0 + 0.3, life: [1, 1.6],
      from: { shape: 'box', w: 2 * W, h: 0.25, at: [0, -H] }, dir: UP, spread: 1.2, speed: [0.2, 0.8], gravity: -0.25, drag: 1.2,
      size: [0.1, 0.2], sizeOver: keys([0, 0.3], [0.3, 1], [0.7, 0.9], [1, 0]), alphaOver: fade(0.15, 0.6), color: ['secondary', 'primary'], glow: 0.2,
    });

    // The low sun that rakes the face.
    fx.light({ name: 'light', at: BEAM_FROM * D, dur: (BEAM_TO - BEAM_FROM) * D, pos: [0, 0.2], color: 'core', intensity: keys([0, 0], [0.25, 0.8], [0.75, 0.8], [1, 0]), radius: 2.5 * W });

    fx.sound('heavy', { at: 0.05, volume: 0.45 });
    fx.sound('whoosh', { at: t0 + 0.05, volume: 0.5 });
    fx.sound('hit', { at: t0 + 0.55 * (t1 - t0), volume: 0.5, pitch: 0.7 });
    fx.feel({ at: t0 + 0.4 * (t1 - t0), shake: 0.1 });
  },
});
