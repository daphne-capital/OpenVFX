import { bump, defineEffect, ease, keys, pulse } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { tickColumn, woodBoard } from '../../shapes/ambient-life-stages.ts';

/** One slow breath. 2 s is a whole number of drawings at 12 and 15 a second, so stepped themes loop exactly. */
const PERIOD = 2;
const RELEASE = 0.6;
/** Seconds the ticks take to climb the board. The standing loop starts there. */
const GROW = 0.9;

export default defineEffect({
  id: 'ambient.life-stages',
  title: 'Doorframe growth marks',
  category: 'ambient',
  kind: 'trace',
  objects: ['frame'],
  use: 'A growth chart: pencil ticks climb a wooden doorframe, each with a handwritten year. Play it beside a character who is growing up, and stop it when the scene moves on.',
  find: {
    en: ['growth chart', 'height marks', 'doorframe notches', 'growing up', 'life stages', 'aging', 'pencil marks on wall', 'family memories'],
    zh: ['身高刻度', '门框刻痕', '成长', '成长记录', '岁月'],
  },
  events: ['objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: GROW,
  extent: 2.1,
  center: [0, 1.75],
  // Eight ticks at the widest spacing on the widest board, with the board standing taller than its top tick.
  extentMax: 3.6,
  params: {
    ticks: { default: 6, min: 3, max: 8, about: 'How many pencil ticks climb the board. Rounded to a whole number.' },
    spacing: { default: 0.5, min: 0.35, max: 0.6, about: 'Height between one tick and the next, in units; a character about one unit wide is about two units tall.' },
    width: { default: 1, min: 0.8, max: 1.5, about: 'Width of the board, as a share of the usual 1.5 units.' },
    tickLength: { default: 0.55, min: 0.35, max: 0.9, about: 'Length of each pencil tick, in units.' },
    pencil: { default: 1, min: 0.6, max: 2, about: 'Thickness of the pencil line; 2 is twice as thick.' },
    grain: { default: 1, min: 0, max: 1.6, about: 'How many grain lines run down the wood; 0 for plain wood.' },
    age: { default: 0.4, min: 0, max: 1, about: 'How old the wood looks: 0 pale with faint grain, 1 dark with thick grain.' },
    years: { default: 1, min: 0, max: 1.5, about: 'Size of the handwritten years beside the ticks; 0 for none.' },
    dust: { default: 5, min: 0, max: 14, about: 'Pencil dust drifting down from the highest tick, per second; 0 for none.' },
  },
  variants: {
    attic: {
      about: 'Old dark wood with thick grain and soft golden marks, for a long-lost family home.',
      colors: ['#c99a5b', '#7a4a22', '#ffd488', '#fff2cf'], params: { age: 1, grain: 1.4, dust: 9 },
    },
    fresh: {
      about: 'Pale new wood with bold ticks and no dust, for the first marks on a new frame.',
      colors: ['#ffe6bf', '#e0b27a', '#6bb7ff', '#ffffff'], params: { age: 0, ticks: 3, pencil: 1.5, dust: 0 },
    },
    tall: {
      about: 'A tall chart of many close ticks, for a whole childhood at once.',
      params: { ticks: 8, spacing: 0.35, tickLength: 0.45, years: 0.7 }, speed: 1.2,
    },
    bare: {
      about: 'Ticks on plain wood with no years and no dust, a quiet marker for a small moment.',
      params: { grain: 0, years: 0, dust: 0 }, parts: { glow: { off: true } }, volume: 0.6,
    },
    climbingFlashes: {
      about: 'Broad gold flashes race up a narrow wooden frame and flare at the top.',
      colors: ['#ffac30', '#633220', '#a45c2d', '#ffdd91'], speed: 1.65, glow: 2.2,
      params: { width: 0.88, ticks: 7, spacing: 0.48, tickLength: 0.85, pencil: 1.7, age: 0.85, years: 0, dust: 8 },
      parts: { notches: { offset: [0.115, 0] }, glow: { offset: [0.115, 0] }, dust: { offset: [0.115, 0] } },
    },
    glowingPost: {
      about: 'Short blue marks light up one by one along a dark wooden post.',
      colors: ['#37cdff', '#512d21', '#a8683f', '#b7ffff'], speed: 0.65, glow: 1.65,
      params: { width: 0.9, ticks: 6, spacing: 0.58, tickLength: 0.42, pencil: 1.45, grain: 1.45, age: 1, years: 0, dust: 0 },
      parts: { notches: { offset: [0.345, 0] }, glow: { offset: [0.345, 0] } },
    },
  },
  build(fx) {
    const N = Math.round(fx.p.ticks);
    const sp = fx.p.spacing;
    const hw = 0.75 * fx.p.width;
    const y0 = 0.4;
    const top = y0 + (N - 1) * sp;
    const H = (top + 0.6) / 2;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const breathe = pulse(1);
    const x0 = -hw + 0.12;
    const len = fx.p.tickLength;
    const lx = x0 + len + 0.1;
    const ls = Math.max(0.06, Math.min(0.17, (hw - 0.1 - lx) / 3.4));
    const thick = 0.045 * fx.p.pencil * (pix ? 1.2 : 1);
    const yearT = fx.p.years;
    // Flat themes draw smaller marks bigger; the years need the room.
    const yearThick = 0.03 * (0.6 + 0.4 * yearT) * (pix ? 1.4 : 1);

    // The quad every board layer shares, so ticks, years and wood line up.
    const quad = { pos: [0, H] as [number, number], size: [hw + 0.06, H] as [number, number] };
    const board = { hw, hh: H, grain: fx.p.grain, corner: 0.08, sx: hw + 0.06, sy: H };
    const ticks = { n: N, sp, y0, cy: H, sx: hw + 0.06, sy: H, x0, len, thick };
    const rim = (e: number): number => 1 - ease.in(Math.min(1, e / 0.85));
    const erase = (e: number): number => Math.max(0, 1 - e / 0.7);

    // The doorframe: the board pops up, its grain a little paler at first, then standing, darkened by age.
    fx.shape(woodBoard, {
      name: 'frame', loop: false, dur: GROW, ...quad, color: 'secondary', color2: 'accent', color3: 'primary', glow: 0,
      size: [(u) => (hw + 0.06) * ease.outBack(Math.min(1, u * 4)), (u) => H * ease.outBack(Math.min(1, u * 4))],
      p: { ...board, age: (u) => fx.p.age * ease.smooth(u) },
    });
    fx.shape(woodBoard, {
      name: 'frame', at: GROW, ...quad, color: 'secondary', color2: 'accent', color3: 'primary', glow: 0,
      p: { ...board, age: fx.p.age }, close: { size: rim },
    });

    // The pencil ticks climb the board one by one; the newest is the thickest and the brightest.
    fx.shape(tickColumn, {
      name: 'notches', loop: false, dur: GROW, ...quad, color: 'core', color2: 'primary', glow: 0.3,
      p: { ...ticks, reveal: ease.inOut, mode: 0 },
    });
    fx.shape(tickColumn, {
      name: 'notches', at: GROW, ...quad, color: 'core', color2: 'primary', glow: 0.3,
      p: { ...ticks, reveal: 1, mode: 0 }, close: { size: rim, p: { reveal: erase } },
    });

    // Each tick gets its small handwritten year as the pencil leaves it.
    if (yearT > 0) {
      const yr = { ...ticks, lx, ls, thick: yearThick / 0.55, ysc: Math.max(0.4, yearT), mode: 1 };
      fx.shape(tickColumn, {
        name: 'years', loop: false, dur: GROW, ...quad, color: 'accent', color2: 'accent', color3: 'accent', glow: 0.2,
        p: { ...yr, reveal: ease.inOut },
      });
      fx.shape(tickColumn, {
        name: 'years', at: GROW, ...quad, color: 'accent', color2: 'accent', color3: 'accent', glow: 0.2,
        p: { ...yr, reveal: 1 }, close: { size: rim, p: { reveal: erase } },
      });
    }

    // A warm halo on the newest tick, breathing; flat themes have no soft light, so they go without.
    if (soft) {
      fx.shape(glow, {
        name: 'glow', at: GROW, pos: [x0 + len / 2, top], size: [len * 0.9 + 0.3, 0.38], color: 'primary', color2: 'core', glow: 1,
        alpha: (u) => 0.2 + 0.22 * breathe(u), p: { power: 1.6 }, close: { size: rim },
      });
      fx.shape(glow, {
        name: 'glow', loop: false, dur: 0.5, at: GROW - 0.2, pos: [x0 + len / 2, top], size: [len * 0.9 + 0.3, 0.38], color: 'primary', color2: 'core', glow: 1,
        alpha: keys([0, 0], [0.3, 0.5], [1, 0.2]), p: { power: 1.6 },
      });
    }

    // Pencil dust drifting down from the newest tick.
    fx.sprites({
      name: 'dust', sprite: 'mote', at: GROW, rate: fx.p.dust * fx.intensity, life: [0.9, 1.6],
      from: { shape: 'box', w: len, h: 0.1, at: [x0 + len / 2, top] }, dir: -Math.PI / 2, spread: 1.4, speed: [0.05, 0.25], drag: 1, gravity: 0.7,
      size: [0.03, 0.06], sizeOver: flat ? keys([0, 1], [0.7, 0.8], [1, 0]) : bump(0.3), color: ['core', 'secondary'], glow: 0.6,
      alphaOver: flat ? undefined : keys([0, 0], [0.15, 0.8], [1, 0]), close: { size: keys([0, 1], [0.35, 0]) },
    });

    fx.light({ name: 'glow', at: GROW, pos: [x0 + len / 2, top], color: 'primary', intensity: (u) => 0.35 + 0.15 * breathe(u), radius: 2.2 });
    fx.sound('sweep', { volume: 0.3, pitch: 1.3 });
    fx.sound('pop', { at: GROW * 0.9, volume: 0.35 });
    fx.sound('sparkle', { when: 'stop', volume: 0.3 });
  },
});
