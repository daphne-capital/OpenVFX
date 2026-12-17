import { bump, defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { flameRow, glowRow, waxRow } from '../../shapes/ambient-candle.ts';

type Param = 'candles' | 'spacing' | 'draft' | 'settle' | 'glowRadius' | 'flameHeight' | 'flicker' | 'smoke' | 'motes';

/** One draft cycle, in seconds. Every particle life divides it, so the loop closes. */
const D = 4;

/** Height of the wax stub in units. */
const WAX = 0.8;

/** A wisp's colour turned greyer and darker by `t`. */
const dim = (p: Particle, t: number): void => {
  const l = 0.2126 * p.rgb[0] + 0.7152 * p.rgb[1] + 0.0722 * p.rgb[2];
  const k = 1 - 0.4 * t;
  p.rgb[0] = (p.rgb[0] + (l - p.rgb[0]) * 0.6 * t) * k;
  p.rgb[1] = (p.rgb[1] + (l - p.rgb[1]) * 0.6 * t) * k;
  p.rgb[2] = (p.rgb[2] + (l - p.rgb[2]) * 0.6 * t) * k;
};

/**
 * A row of votive candles. Every period a door opens: a pale draft sweeps along the row, every flame leans the same
 * way at once and then straightens one by one, nearest the door first, as the air settles. `calm` is the
 * reduced-motion version: the flames stand still, lean a little and settle, with no sway and no draft streaks.
 */
function row(fx: Fx<Param>, calm: boolean): void {
  const n = Math.round(fx.p.candles);
  const gap = fx.p.spacing;
  const h = fx.p.flameHeight;
  const soft = fx.look.edge > 0.2;
  const half = ((n - 1) * gap) / 2;
  const flick = calm ? 0 : fx.p.flicker;
  const hot = WAX + 0.6 * h;
  const lean = calm ? fx.p.draft * 0.5 : fx.p.draft;
  const spread = fx.p.settle / D;
  // Half the width of the quads that draw the row: the candles, the pool of light at each end and room for a leaning tip.
  const Wq = half + gap / 2 + 0.8 * fx.p.glowRadius + 0.4 + 0.8 * h;

  const flameY = WAX + 0.75 * h - 0.03;
  const row = { n, gap, wq: Wq };

  // The wax: one stub under every flame, and a pool of warm light round each.
  fx.shape(waxRow, {
    name: 'wax', pos: [0, WAX / 2], size: [Wq, WAX / 2], color: 'accent', color2: 'secondary', color3: 'primary',
    close: { size: keys([0, 1], [0.6, 1], [1, 0]) }, p: { ...row, hq: WAX / 2, warm: 0.6 },
  });
  if (soft) {
    const r = 1.1 * fx.p.glowRadius;
    fx.shape(glowRow, {
      name: 'halo', pos: [0, hot], size: [Wq, r], color: 'primary', color2: 'accent', glow: 1, alpha: 0.5, close: { alpha: fall(0.6) },
      p: { ...row, hq: r, r, power: 1.8 },
    });
  }

  // The flames. Every flame leans at the moment the door opens and straightens a little later than the one before it.
  fx.shape(flameRow, {
    name: 'flame', pos: [0, flameY], size: [Wq, 0.82 * h], color: 'primary', color2: 'core', color3: 'secondary', glow: 1,
    close: { size: keys([0, 1], [0.35, 0.8], [1, 0]) },
    p: { ...row, h, lean, flicker: flick, spread },
  });

  fx.light({
    name: 'halo', color: 'primary', radius: (half + 3) * fx.p.glowRadius, pos: [0, hot], close: { alpha: fall(0.5) },
    intensity: keys([0, 0.8], [0.17, 1.1], [0.5, 0.9], [1, 0.8]),
  });

  // The draft: pale streaks of moving air that sweep along the row from the door as it opens.
  if (!calm) {
    const reach = half + 1.4;
    [0.35, 0.85, 1.35].forEach((y, k) => {
      fx.ribbon({
        name: 'draft', at: 0.04 * k, color: ['accent', 'core'], glow: 0.3,
        path: (sx, u) => [-reach + 2 * reach * sx, y + 0.12 * Math.sin(sx * 7 + k * 2 + u * 6)],
        head: keys([0, 0], [0.08, 0], [0.3, 1], [1, 1]), tail: keys([0, 0], [0.18, 0], [0.42, 1], [1, 1]),
        width: 0.05, alpha: keys([0, 0], [0.1, 0.45], [0.35, 0.45], [0.42, 0]), taper: (sx) => 0.3 + 0.7 * Math.sin(Math.PI * sx),
        close: { size: keys([0, 1], [0.3, 0]), alpha: keys([0, 1], [0.3, 0]) },
      });
    });
  }

  // A wisp of smoke thread from every wick, rising and thinning: the row at rest.
  fx.sprites({
    name: 'smoke', sprite: 'puff', rate: fx.p.smoke * n * fx.intensity, life: [0.6, 1],
    from: { shape: 'line', from: [-half, WAX + 0.85 * h], to: [half, WAX + 0.85 * h] }, dir: Math.PI / 2, spread: 0.5,
    speed: [0.2, 0.45], drag: 0.6, gravity: -0.3, size: [0.04, 0.08], sizeOver: ramp(0.8, 2), rot: [0, 6.28],
    wobble: { amp: 0.06, freq: 2 }, color: 'secondary', alpha: 0.5, alphaOver: bump(0.3), glow: 0.1, each: (p) => dim(p, 0.6),
    close: { size: fall(0.4) },
  });
  // Motes of dust hanging in the warm light, drifting up.
  fx.sprites({
    name: 'motes', sprite: 'mote', rate: fx.p.motes * fx.intensity, life: [0.8, 1],
    from: { shape: 'box', w: half * 2 + 1.5, h: 1.6, at: [0, hot + 0.2] }, dir: Math.PI / 2, spread: 2.5, speed: [0.05, 0.2],
    gravity: -0.15, size: [0.035, 0.06], sizeOver: bump(0.5), color: ['accent', 'core', 'primary'], glow: 1,
    wobble: { amp: 0.1, freq: 1.5 }, close: { size: fall(0.4) },
  });
  // Snuffed: every flame goes out at once in a puff of grey thread.
  fx.sprites({
    name: 'smoke', sprite: 'puff', when: 'stop', count: n * 3 * fx.intensity, emit: 0.15, dur: 0.8, life: [0.35, 0.55],
    from: { shape: 'line', from: [-half, WAX + 0.5 * h], to: [half, WAX + 0.5 * h] }, dir: Math.PI / 2, spread: 0.6,
    speed: [0.4, 0.9], drag: 1, gravity: -0.4, size: [0.06, 0.11], sizeOver: ramp(0.8, 2.2), rot: [0, 6.28],
    color: 'secondary', alpha: 0.55, alphaOver: bump(0.25), glow: 0.1, each: (p) => dim(p, 0.7),
  });

  fx.sound('sparkle', { volume: 0.25, loop: true });
  fx.sound('pop', { when: 'stop', volume: 0.4 });
}

export default defineEffect({
  id: 'ambient.grief',
  title: 'Row of remembering',
  category: 'ambient',
  kind: 'flame',
  objects: ['wax'],
  use: 'A row of memorial candles for a quiet hallway, shrine or vigil; a door opening leans every flame, then they settle. Play it where the row begins and stop it to snuff them out.',
  find: {
    en: ['candles', 'votive', 'vigil', 'memorial', 'remembrance', 'grief', 'candlelight', 'shrine', 'draft', 'flames'],
    zh: ['蜡烛', '烛光', '纪念', '守夜', '悼念', '烛台'],
  },
  events: ['fire.burn'],
  source: 'grief/row-of-remembering',
  timing: 'sustained',
  duration: D,
  release: 1,
  attack: 0.3,
  extent: 4.4,
  center: [0, 1],
  extentMax: 11.5,
  params: {
    candles: { default: 6, min: 3, max: 10, about: 'How many candles stand in the row.' },
    spacing: { default: 1.1, min: 0.6, max: 1.6, about: 'Distance between neighbouring candles, in units.' },
    draft: { default: 0.9, min: 0.2, max: 1.5, about: 'How hard the draft pushes: how far every flame leans when the door opens.' },
    settle: { default: 1, min: 0.4, max: 1.4, about: 'Seconds the row takes to straighten, flame by flame, after the draft.' },
    glowRadius: { default: 1, min: 0.5, max: 2, about: 'How far the warm light of the flames spreads, a multiple of the usual size.' },
    flameHeight: { default: 1, min: 0.6, max: 1.6, about: 'Size of every flame, a multiple of the usual size.' },
    flicker: { default: 1, min: 0, max: 2, about: 'How much each flame sways and flutters by itself; 0 for steady flames.' },
    smoke: { default: 1.5, min: 0, max: 4, about: 'Wisps of smoke rising off each wick per second; 0 for none.' },
    motes: { default: 8, min: 0, max: 24, about: 'Specks of dust drifting through the warm light per second; 0 for none.' },
  },
  variants: {
    ghostly: {
      about: 'Cold blue spirit flames that sway more and leave no smoke, for a haunted hall.',
      colors: { primary: '#6fb8ff', secondary: '#2a4fd6', accent: '#cfe8ff', core: '#ffffff' }, params: { flicker: 1.6, smoke: 0 },
    },
    stormy: {
      about: 'A hard gale through the door: flames lie nearly flat and straighten slowly, one by one.',
      params: { draft: 1.5, settle: 1.4, flicker: 1.7 },
    },
    vigil: {
      about: 'Three tall steady candles with a wide warm glow, for a single quiet vigil.',
      params: { candles: 3, spacing: 1.6, flameHeight: 1.4, glowRadius: 1.6, flicker: 0.4, draft: 0.5 }, speed: 0.8,
    },
    mini: {
      about: 'A tight row of tiny tea lights, close together with a small glow.',
      params: { candles: 9, spacing: 0.7, flameHeight: 0.7, glowRadius: 0.6, smoke: 0.6 }, scale: 0.8,
    },
    candlelit: {
      about: 'A few close candles with restless, flickering flames and a wide amber glow that warms the page like old paper.',
      colors: { primary: '#ffa93a', secondary: '#8a5a2b', accent: '#f6e2b3', core: '#fff6d8' },
      params: { candles: 3, spacing: 0.9, flicker: 2, draft: 0.2, glowRadius: 1.8, motes: 14, smoke: 0.5 },
    },
  },
  build(fx) {
    row(fx, false);
  },
  reduced(fx) {
    row(fx, true);
  },
});
