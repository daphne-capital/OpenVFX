import { bump, defineEffect, fade, keys, pulse } from '../../core/index.ts';

/** One sweep of the eraser. 3 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon). */
const T = 3;
// Seconds the ending takes after stop().
const RELEASE = 0.6;
/** The eraser's line across the board, and the middle of the beam's path: height above the origin, in units. */
const BOARD_Y = 0.6;
const BEAM_Y = 1.4;
/** The beam runs from this height down to the desks below this one. */
const TOP = 3.4;
const BOTTOM = -1.2;
/** Pieces the board is cut into: each lets go its own share of dust as the eraser passes it. */
const PIECES = 6;
/** Share of the board the eraser block covers at once. */
const BLOCK = 0.14;
/** The longest a stream's particle lives: it divides the period, so the stream closes its loop. */
const LONGEST = T;

const clamp = (x: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, x));

export default defineEffect({
  id: 'ambient.school',
  title: 'Chalk dust in a sunbeam',
  category: 'ambient',
  kind: 'motes',
  objects: ['eraser'],
  use: 'A classroom or study scene comes alive: an eraser wipes a board and the chalk dust drifts into a window\'s sunbeam, glitters there and sinks. Place it at the middle of the foot of the board; the beam falls to the right.',
  find: {
    en: ['chalk dust', 'sunbeam', 'classroom', 'school', 'blackboard', 'light shaft', 'dust motes', 'eraser', 'library', 'god rays'],
    zh: ['粉笔灰', '阳光', '教室', '黑板', '光束', '尘埃', '丁达尔效应', '学校'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: T,
  release: RELEASE,
  extent: 2.8,
  center: [0.9, 1.1],
  extentMax: 4.2,
  params: {
    dust: { default: 14, min: 4, max: 30, about: 'Puffs of chalk dust each wipe of the eraser lets go, over the whole board.' },
    glitter: { default: 14, min: 6, max: 40, about: 'Glints per second that sparkle in the beam.' },
    motes: { default: 8, min: 0, max: 20, about: 'Tiny specks per second sinking through the beam toward the desks; 0 for none.' },
    draftSpeed: { default: 1, min: 0.4, max: 2, about: 'How fast the dust is carried toward the beam: 0.4 a lazy drift, 2 a brisk draft.' },
    lightAngle: { default: 0.3, min: 0.15, max: 0.75, about: 'How far the beam leans to the right of straight down, in radians.' },
    beamWidth: { default: 1, min: 0.5, max: 1.6, about: 'How wide the shaft of light is, as a share of the usual width.' },
    board: { default: 2.8, min: 1.8, max: 4, about: 'How wide the board the eraser sweeps is, in units; the beam stays beside it.' },
    sweep: { default: 0.6, min: 0.3, max: 0.85, about: 'How much of each beat the eraser spends sweeping: 0.3 a quick flick, 0.85 a long, slow wipe.' },
    sink: { default: 0.3, min: 0.1, max: 0.8, about: 'How fast the glints and specks sink in the beam, as a pull downward in units per second squared.' },
  },
  variants: {
    dusty: {
      about: 'An old, dusty schoolroom: thick clouds and a lot of specks in a broad beam.',
      params: { dust: 28, motes: 18, beamWidth: 1.4, glitter: 30 }, colors: ['#e8d9b0', '#b59a5a', '#fff7dc', '#f2c77a'],
    },
    morning: {
      about: 'A cool early morning: a narrow, steep, bluish beam with a few slow glints.',
      params: { lightAngle: 0.2, beamWidth: 0.6, glitter: 8, motes: 4, draftSpeed: 0.5 }, colors: ['#bfe3ff', '#7cb6ff', '#ffffff', '#9fd0ff'],
    },
    sunset: {
      about: 'A low golden afternoon: a slanting orange beam and a slow, long wipe.',
      params: { lightAngle: 0.7, beamWidth: 1.3, sweep: 0.8, draftSpeed: 0.6 }, colors: ['#ff9a3d', '#e0572b', '#ffe9b0', '#ffc15a'],
    },
    cleanup: {
      about: 'Chalk everywhere: a wide board wiped fast, with no specks sinking in the beam.',
      params: { board: 4, sweep: 0.35, dust: 30, draftSpeed: 1.6 }, parts: { motes: { off: true } }, speed: 1.2,
    },
    shadedDust: {
      about: 'Cool grey dust motes settle slowly in a shaded corner.',
      colors: ['#b9bec7', '#758899', '#9eaac1', '#8798ad'], speed: 0.45, glow: 0, blend: 'normal',
      params: { motes: 15, beamWidth: 1.6, lightAngle: 0.34, sink: 0.5, board: 2.4, dust: 20, draftSpeed: 0.5, sweep: 0.85 },
      parts: {
        eraser: { off: true }, glitter: { off: true }, beam: { off: true },
        dust: { rotation: -1.5, size: 1.8, offset: [0.95, 0.7] },
      },
      sounds: { sweep: {}, sparkle: {} },
    },
    sunlitGravelDust: {
      about: 'Warm orange gravel dust haze and settling grit suspended in low sunlight.',
      colors: ['#ff8800', '#d4631c', '#ffd07a', '#ff9d2e'], speed: 0.85, glow: 0.55, intensity: 1.4, blend: 'normal',
      params: { dust: 30, motes: 20, glitter: 24, beamWidth: 1.6, lightAngle: 0.75, sink: 0.65, board: 2.6, draftSpeed: 0.75, sweep: 0.45 },
      parts: {
        eraser: { off: true }, beam: { off: true },
        dust: { size: 2.0, stretch: [1.25, 0.75], offset: [0.4, 0.4] },
        motes: { size: 1.35, rotation: 0.72, stretch: [0.75, 0.75], offset: [0.25, -0.6] },
        glitter: { size: 0.9, rotation: 0.72, stretch: [0.75, 0.75], offset: [0.25, -0.6] },
      },
      sounds: { sweep: {}, sparkle: {} },
    },
    fanDraft: {
      about: 'A fan blows a tight stream of dust motes sideways through a shaft of light.',
      colors: ['#ffedbf', '#e8b96e', '#fffaf0', '#fff4d6'], speed: 1.45, wind: 2.6, gravity: 0.1, glow: 0.7,
      params: { board: 1.8, lightAngle: 0.18, beamWidth: 0.85, motes: 20, glitter: 18, sink: 0.1, draftSpeed: 2, dust: 28, sweep: 0.8 },
      parts: {
        eraser: { off: true },
        beam: { offset: [-0.55, 0], brightness: 0.8 },
        dust: { size: 0.55, stretch: [0.8, 0.42], offset: [-0.95, 0.72] },
        motes: { size: 1.85, stretch: [1, 0.32], offset: [-2.12, 0.75] },
        glitter: { size: 1.4, stretch: [0.8, 0.35], offset: [-0.47, 0.72] },
      },
      sounds: { sweep: {}, sparkle: {} },
    },
    windblownSparkle: {
      about: 'Windblown grit and dust particles swept across a low golden sunbeam, sparkling brightly in the sunlight.',
      colors: ['#ffdf80', '#e09a2b', '#fffef2', '#ffec9e'], speed: 1.3, glow: 1.2, intensity: 1.25, gravity: 0.05, wind: 2.2,
      params: { dust: 4, motes: 20, glitter: 40, beamWidth: 1.6, lightAngle: 0.72, sink: 0.1, board: 1.8, draftSpeed: 2, sweep: 0.85 },
      parts: {
        eraser: { off: true },
        dust: { off: true },
        beam: { offset: [-1.2, 0], brightness: 0.75 },
        glitter: { size: 1.35, offset: [-1.25, 0.1], brightness: 1.25 },
        motes: { size: 1.25, offset: [-1.4, 0.15] },
      },
      sounds: { sweep: {} },
    },
  },
  source: 'school/chalk-dust-sunbeam',
  build(fx) {
    const { board, lightAngle: ang, beamWidth, sink, draftSpeed: draft, sweep } = fx.p;
    const k = fx.intensity;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const beamX = board / 2 + 0.5;
    // The beam is a slanted line through a fixed point beside the board; its angle swings it about that point.
    const lean = Math.tan(ang);
    const p0: [number, number] = [beamX - lean * (TOP - BEAM_Y), TOP];
    const p1: [number, number] = [beamX + lean * (BEAM_Y - BOTTOM), BOTTOM];
    const perp: [number, number] = [Math.cos(ang), Math.sin(ang)];
    const breathe = pulse(1);

    // ---- the beam: a shaft of light, three nested bands that pinch to a point at each end. Flat themes cannot draw a
    // see-through shaft (a grey ghost), so there it is three thin solid shafts.
    const bands: readonly { off: number; w: number; a: number }[] = flat
      ? [{ off: 0, w: 0.5, a: 0.55 }, { off: -0.62, w: 0.14, a: 0.8 }, { off: 0.62, w: 0.14, a: 0.8 }]
      : [{ off: 0, w: 1.6, a: 0.16 }, { off: -0.1, w: 0.9, a: 0.2 }, { off: 0.12, w: 0.4, a: 0.3 }];
    const beamPaint = flat ? ([['primary', 'primary'], ['accent', 'accent'], ['secondary', 'secondary']] as const) : ([['primary', 'secondary'], ['accent', 'core'], ['core', 'secondary']] as const);
    bands.forEach((b, i) => {
      const w = b.w * beamWidth * Math.max(1, flat ? chunk * 0.7 : 1);
      fx.ribbon({
        name: 'beam',
        path: (s) => [p0[0] + (p1[0] - p0[0]) * s + perp[0] * b.off * beamWidth, p0[1] + (p1[1] - p0[1]) * s + perp[1] * b.off * beamWidth],
        head: 1, tail: 0, width: (u) => w * (0.88 + 0.12 * breathe(u)), taper: (s) => Math.sin(Math.PI * clamp(s * 0.94 + 0.03)) ** 0.7,
        color: [...(beamPaint[i] ?? beamPaint[0])], alpha: b.a, glow: 0.8, segments: 10, close: { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.7, 0]) },
      });
    });
    fx.light({ name: 'beam', pos: [beamX, BEAM_Y], color: 'core', intensity: (u) => 0.45 + 0.1 * breathe(u), radius: 3.2 });

    // ---- the eraser: a block that wipes across the board once a beat
    const half = board / 2;
    const run = (u: number): number => clamp(u / sweep) * (1 + BLOCK);
    const front = (u: number): number => clamp(run(u));
    const back = (u: number): number => clamp(run(u) - BLOCK);
    fx.ribbon({
      name: 'eraser',
      path: (s) => [-half + board * s, BOARD_Y],
      head: front, tail: back, taper: () => 1,
      // A block that has only just started, or is about to leave, thins to nothing rather than show as a dot.
      width: (u) => 0.3 * Math.max(1, chunk * 0.7) * clamp((front(u) - back(u)) / 0.05),
      color: ['accent', 'accent', 'core'], glow: 0.5, segments: 4, close: { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.7, 0]) },
    });

    // ---- the chalk dust: as the eraser passes each piece of the board, that piece lets go its puffs, which drift up
    // toward the beam and thin out as they get there
    for (let i = 0; i < PIECES; i += 1) {
      const x0 = -half + (board * i) / PIECES;
      const x1 = -half + (board * (i + 1)) / PIECES;
      const mid = (x0 + x1) / 2;
      fx.sprites({
        name: 'dust', sprite: 'puff', count: (fx.p.dust / PIECES) * k, at: (sweep * T * (i + 0.5)) / PIECES, emit: 0.25, life: [1.2, 2.4],
        from: { shape: 'line', from: [x0, BOARD_Y], to: [x1, BOARD_Y] }, dir: Math.atan2(BEAM_Y - BOARD_Y, beamX - mid), spread: 0.9,
        speed: [0.5 * draft, 1 * draft], drag: 0.6, gravity: -0.12,
        pull: { to: [beamX, BEAM_Y], over: keys([0, 0], [0.3, 0.05], [1, Math.min(0.9, 0.5 * draft)]) },
        size: pix ? [0.18, 0.3] : [0.2, 0.4], sizeOver: bump(0.4), alphaOver: pix ? undefined : fade(0.25, 0.55), color: ['core', 'secondary'], glow: 0.2,
        close: { size: keys([0, 1], [0.4, 0]) },
      });
    }

    // ---- glints that sparkle in the beam, and tiny specks sinking through it toward the desks below
    const along = { shape: 'line' as const, from: [p0[0], p0[1] - 0.4] as [number, number], to: [p1[0], p1[1] + 0.4] as [number, number] };
    fx.sprites({
      name: 'glitter', sprite: 'flare', rate: fx.p.glitter * beamWidth * k, life: [0.75, LONGEST / 2], from: along, spread: 6.3,
      speed: [0.05, 0.2], gravity: sink * 0.6, drag: 0.5, wobble: { amp: 0.25 * beamWidth, freq: 0.9 },
      size: pix ? [0.08, 0.12] : [0.09, 0.18], sizeOver: keys([0, 0], [0.15, 1], [0.3, 0.3], [0.5, 1], [0.7, 0.2], [0.85, 0.9], [1, 0]),
      color: ['core', 'primary', 'accent'], glow: 0.9, close: { size: keys([0, 1], [0.4, 0]) },
    });
    if (fx.p.motes > 0) {
      fx.sprites({
        name: 'motes', sprite: 'mote', rate: fx.p.motes * beamWidth * k, life: [1.5, LONGEST], from: along, spread: 6.3,
        speed: [0.03, 0.12], gravity: sink, drag: 0.9, wobble: { amp: 0.3 * beamWidth, freq: 0.6 },
        size: [0.06, 0.1], sizeOver: bump(0.3), alphaOver: pix ? undefined : fade(0.2, 0.4), color: ['secondary', 'primary'], glow: 0.4,
        close: { size: keys([0, 1], [0.4, 0]) },
      });
    }

    fx.sound('sweep', { volume: 0.35 });
    fx.sound('sparkle', { at: 0.5, volume: 0.25 });
  },
});
