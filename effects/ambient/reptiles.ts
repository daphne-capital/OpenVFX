import { defineEffect, fall } from '../../core/index.ts';
import type { Curve } from '../../core/index.ts';
import { mottleWave } from '../../shapes/ambient-flush.ts';
import { disc, glow } from '../../shapes/basic.ts';

type Params = 'ripple' | 'spread' | 'depth' | 'length' | 'girth' | 'blotch' | 'hold' | 'crest' | 'flecks' | 'rim';

/** Whole length of the play, seconds. The slowest ripple has drained away well before it. */
const DURATION = 2.4;
/** Seconds before the ripple leaves the shoulder. */
const START = 0.1;
/** Pieces the body is cut into for the flecks that rise behind the front. */
const PIECES = 8;
/** How far past either end of the body the two fronts run, so every blotch has fully bloomed and drained by then. */
const OVER = 1.25;
/** The body shape's half-height as a share of the quad's, and its half-length as a share of the quad's (see shapes/ambient-flush.ts). */
const FILL = 0.7;
const SPAN = 0.93;

export default defineEffect({
  id: 'ambient.reptiles',
  title: 'Skin flush',
  category: 'ambient',
  use: 'A chameleon, lizard or frog changes colour. Play it at its shoulder, pointing along its body toward the tail: a ripple of mottled colour runs down the body and drains away behind itself.',
  find: {
    en: ['chameleon', 'colour change', 'camouflage', 'skin ripple', 'lizard flush', 'mottled skin', 'colour wave', 'reptile'],
    zh: ['变色龙', '变色', '伪装', '皮肤波纹', '蜥蜴', '斑纹', '爬行动物'],
  },
  events: ['spawn'],
  timing: 'once',
  duration: DURATION,
  extent: 2.1,
  center: [1.7, 0],
  extentMax: 3.9,
  source: 'reptiles/mottled-wave-recolour',
  params: {
    ripple: { default: 1, min: 0.5, max: 1.4, about: 'Seconds the ripple takes to run from the shoulder to the tail; 0.5 is a quick flush, 1.4 a slow wave.' },
    spread: { default: 0.5, min: 0, max: 1, about: 'How much of a second colour is mixed into the blotches; 0 is one colour, 1 is mostly the second colour.' },
    depth: { default: 0.6, min: 0, max: 1, about: 'How dark the blotches are toward their centres; 0 is flat, 1 is a deep core in the shade colour.' },
    length: { default: 3.2, min: 1.8, max: 5, about: 'Length of the body the ripple runs down, in units, from the shoulder.' },
    girth: { default: 0.5, min: 0.3, max: 0.8, about: 'Half the body\'s width at the shoulder, in units; it narrows toward the tail.' },
    blotch: { default: 0.32, min: 0.2, max: 0.6, about: 'Size of a blotch in units: 0.2 is a fine speckle, 0.6 a few big patches.' },
    hold: { default: 0.5, min: 0.2, max: 0.6, about: 'Seconds the colour stays before it starts to drain away again behind the ripple.' },
    crest: { default: 1, min: 0.4, max: 2, about: 'Size of the bright swell that rides the front of the ripple; 2 is twice as big.' },
    flecks: { default: 14, min: 0, max: 30, about: 'Bright flecks that lift off the skin behind the front; 0 for none.' },
    rim: { default: 1, min: 0, max: 2, about: 'How strongly the outline of the body lights up round the front; 0 for none, 2 a thick bright line.' },
  },
  variants: {
    jungle: {
      about: 'Leaf greens to a deep teal, with a wide mix of the second colour, for a chameleon on a branch.',
      colors: ['#2fb89a', '#0f5a52', '#c8e84a'], params: { spread: 0.7, depth: 0.8 },
    },
    ember: {
      about: 'A hot orange and red flush that runs fast and leaves bright flecks, for an angry or threatened lizard.',
      colors: ['#ff7a2b', '#a3190f', '#ffd24a'], params: { ripple: 0.6, flecks: 26, rim: 1.6, crest: 1.4 },
    },
    camo: {
      about: 'Many small, dull blotches over a long body with no crest or flecks, for a lizard blending into the bark.',
      colors: ['#7a8a4a', '#3a3f22', '#b8a66a'], params: { blotch: 0.22, spread: 0.9, length: 4.2, depth: 0.5 }, parts: { crest: { off: true }, flecks: { off: true } },
    },
    frog: {
      about: 'A short, stout body with a few big, bright blotches that flush quickly, for a poison frog.',
      colors: ['#3cf0a0', '#0a6b47', '#ffe44a'], params: { length: 2, girth: 0.75, blotch: 0.55, ripple: 0.6, spread: 0.4 },
    },
  },
  build(fx) {
    const { ripple, hold, length: L, girth } = fx.p;
    const soft = fx.look.edge > 0.2;
    const k = Math.sqrt(fx.intensity);
    const half = girth / FILL;
    const reach = (t: number, delay: number): number => Math.min(OVER, Math.max(-0.2, (t - START - delay) / ripple));
    const tt = (u: number): number => u * DURATION;
    const pos = (f: number): [number, number] => [L * f, 0];

    // ---- The blotches: round marks that swell behind the front as it runs down the body, stay a moment, and shrink away
    // in the same order. Marks that grow and shrink read the same in every theme, so nothing here fades.
    // The box shrinks to nothing at the very end, when every blotch has long drained away, so no empty box is left drawn.
    const gone = (u: number): number => Math.min(1, (1 - u) / 0.03);
    const body = {
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.6, pos: [L / 2, 0], size: [(u: number) => (L / 2 / SPAN) * gone(u), (u: number) => half * gone(u)],
    } as const;
    const bodyP = (rim: number, spots: number): Record<string, Curve> => ({
      f1: (u) => reach(tt(u), 0), f2: (u) => reach(tt(u), hold), spread: fx.p.spread, contrast: fx.p.depth,
      cells: half / fx.p.blotch, spots, rim,
    });
    fx.shape(mottleWave, { name: 'blotches', ...body, p: bodyP(0, 1) });
    // The body's outline, lit for a stretch round the front. Its own part, so it can be recoloured or switched off.
    fx.shape(mottleWave, { name: 'rim', ...body, glow: 0.9, color: 'accent', color2: 'accent', p: bodyP(fx.p.rim, 0) });

    // ---- The swell riding the front: a bright upright bulge that rises and drops away at the two ends of the body.
    const swell = (u: number): number => Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, reach(tt(u), 0)))));
    fx.shape(soft ? glow : disc, {
      name: 'crest', pos: (u) => pos(Math.min(1, Math.max(0, reach(tt(u), 0)))), color: 'core', color2: 'primary', glow: 1,
      size: [(u) => fx.p.crest * (0.12 + 0.16 * swell(u)), (u) => half * (0.5 + 0.6 * swell(u))], alpha: swell,
      p: soft ? { power: 1.4, radius: 0.8 } : { radius: 0.9, bloom: 0 },
    });

    // ---- Flecks rise off the skin behind the front: the body is cut into pieces, and each lets go of its share as the
    // front passes it.
    for (let i = 0; i < PIECES; i++) {
      const total = fx.p.flecks * k;
      const share = Math.round((total * (i + 1)) / PIECES) - Math.round((total * i) / PIECES);
      fx.sprites({
        name: 'flecks', at: START + (ripple * i) / PIECES, loop: false, sprite: 'mote', count: share, emit: ripple / PIECES, life: [0.5, 0.9],
        from: { shape: 'box', w: L / PIECES, h: girth * 1.4, at: [(L * (i + 0.5)) / PIECES, 0] }, dir: Math.PI / 2, spread: 1.6,
        speed: [0.3, 0.9], drag: 1.5, gravity: -0.4, size: [0.04, 0.09], sizeOver: fall(0.2), color: ['core', 'accent', 'primary'], glow: 1,
      });
    }

    fx.sound('sweep', { volume: 0.5 });
  },
});
