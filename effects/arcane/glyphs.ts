import { clamp01, defineEffect, ease, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { paintBead } from '../../shapes/arcane-glyphs.ts';

type Param = 'lineLength' | 'thickness' | 'dripLen' | 'hang' | 'beads' | 'gloss' | 'flecks' | 'wobble';

/** One drip cycle. 3 s is a whole number of drawings in the stepped themes (15 and 12 a second). */
const PERIOD = 3;
/** Seconds the line takes to be painted across. */
const OPEN = 0.6;
const RELEASE = 0.6;
/** Where in a cycle the bead reaches the end of its fall, and where it is gone. */
const END = 0.93;
const GONE = 0.97;
/** The bead's radius in its quad, as a share of the half-size. */
const BULB = 0.42;
/** Half-size of the bead's square quad, in units at thickness 1. */
const QUAD = 0.62;
/** How far the bead has crept down the wall when it lets go, in units. */
const CREEP = 0.38;

const phase = (v: number, a: number, b: number): number => clamp01((v - a) / (b - a));

export default defineEffect({
  id: 'arcane.glyphs',
  title: 'Wet paint drip',
  category: 'arcane',
  kind: 'drops',
  objects: [],
  use: 'A glossy line of paint, a sign or a glowing glyph on a wall that has just been painted. Play it at the middle of the line and stop it when the wall is done: beads gather, stretch, let go and run down in thin wet tails.',
  find: {
    en: ['paint drip', 'wet paint', 'graffiti', 'dripping paint', 'sign', 'glyph', 'dripping ink', 'blood drip', 'wall writing'],
    zh: ['滴漆', '油漆流淌', '涂鸦', '湿漆', '滴墨', '墙上的字'],
  },
  events: ['objective', 'ui.target'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.5,
  // The line sits at the top and the drips run down from it, so the square that holds it all sits below the origin.
  center: [0, -1.5],
  // The longest runs and the longest line with the thickest paint: the beads' squares reach past where they stop.
  extentMax: 5,
  source: 'glyphs/drip-before-dry',
  params: {
    lineLength: { default: 3, min: 1.5, max: 4, about: 'Length of the painted line, in units.' },
    thickness: { default: 1, min: 0.6, max: 1.8, about: 'How thick the paint is: the width of the line, the size of the beads and the thickness of the wet tails.' },
    dripLen: { default: 3.2, min: 2, max: 5, about: 'How far down the wall each bead runs, in units.' },
    hang: { default: 0.5, min: 0.35, max: 0.7, about: 'The share of each cycle a bead hangs and swells before it lets go: low drips quickly and runs fast, high hangs heavy and slow, then drops.' },
    beads: { default: 2, min: 1, max: 4, about: 'How many beads run from the line at once, spread along it. Rounded to a whole number.' },
    gloss: { default: 1, min: 0, max: 1.6, about: 'How strongly the streetlight catches the wet paint: the highlight on each bead and on the tails; 0 for none.' },
    flecks: { default: 8, min: 0, max: 24, about: 'Small flecks of paint that flick off each bead as it lets go; 0 for none.' },
    wobble: { default: 1, min: 0, max: 2, about: 'How much the line and the tails waver; 0 draws them ruler-straight.' },
  },
  variants: {
    tar: {
      about: 'Black tar: thick, heavy beads that hang long and drop slowly, with barely any shine and no flecks.',
      colors: ['#1c1c26', '#3a3a4c', '#7a7a96', '#c8c8e0'], params: { thickness: 1.7, hang: 0.7, gloss: 0.4, flecks: 0, wobble: 0.5, beads: 2 },
    },
    neonTag: {
      about: 'A neon tag: thin electric cyan and magenta paint with four quick beads and a strong shine.',
      colors: ['#2de2ff', '#ff2d95', '#a855ff', '#ffffff'], params: { thickness: 0.7, beads: 4, hang: 0.38, gloss: 1.5, flecks: 16, lineLength: 3.6 },
    },
    honey: {
      about: 'Golden honey: a slow, fat bead on a short line that stretches a long way before it lets go.',
      colors: ['#ffb629', '#d9780f', '#ffe9a0', '#ff9a1a'], params: { thickness: 1.5, hang: 0.7, dripLen: 4.4, beads: 1, flecks: 0, lineLength: 2.2, wobble: 0.3 },
    },
    runny: {
      about: 'Thin runny paint: a long line with many fine beads that run fast, with a spray of flecks and a trembling edge.',
      speed: 1.2, params: { thickness: 0.6, beads: 4, hang: 0.4, dripLen: 4.2, flecks: 22, wobble: 2, lineLength: 4 },
    },
    dustDrop: {
      about: 'A matte dusty drop that stretches slowly downward without a wall line, shedding fine dust motes as it falls.',
      colors: ['#9e9588', '#665e54', '#c8c0b2', '#e2dcd0'],
      speed: 0.5,
      glow: 0,
      params: { thickness: 1.8, beads: 1, hang: 0.62, dripLen: 4.5, gloss: 0, flecks: 24, wobble: 1.4, lineLength: 1.5 },
      parts: { line: { off: true }, lamp: { off: true }, gloss: { off: true } },
    },
    inkTail: {
      about: 'A dark indigo ink tail stretching down from a point and snapping off in a spray of ink flecks.',
      colors: ['#262f6b', '#5268c4', '#8ea2f5', '#e4eaff'],
      speed: 0.95,
      params: { thickness: 1.8, beads: 1, hang: 0.5, dripLen: 4.5, gloss: 1.2, flecks: 24, wobble: 1.7, lineLength: 1.5 },
      parts: { line: { off: true }, lamp: { off: true }, gloss: { off: true } },
    },
    climbingPaint: {
      about: 'Thick beads of glossy blue paint climb the wall from a brushstroke, leaving wet streaks above it.',
      colors: ['#198dfa', '#104ccc', '#1261d6', '#bbf4ff'],
      glow: 0,
      blend: 'normal',
      params: { lineLength: 3.6, thickness: 1.65, beads: 4, hang: 0.37, dripLen: 3.6, wobble: 1.1, gloss: 1.35, flecks: 0 },
      parts: {
        lamp: { off: true },
        line: { rotation: Math.PI, offset: [0, -3] },
        tail: { rotation: Math.PI, offset: [0, -3], size: 1.7 },
        gloss: { rotation: Math.PI, offset: [0, -3] },
        bead: { rotation: Math.PI, offset: [0, -3], size: 0.78 },
      },
    },
    milkyLime: {
      about: 'Slow milky lime drips streaming down and clouding into soft pale plumes.',
      colors: ['#dff4b4', '#9cd640', '#eef8da', '#f9fdee'],
      speed: 0.65,
      glow: 0.15,
      density: 2.5,
      params: { thickness: 1.1, beads: 4, hang: 0.42, dripLen: 3.6, gloss: 0.15, flecks: 24, wobble: 1.9, lineLength: 2.4 },
      parts: {
        line: { off: true },
        gloss: { off: true },
        lamp: { offset: [0, -1.5], stretch: [1.5, 1.6], blend: 'normal', colors: ['#c2e88a', '#e2f5be'] },
        flecks: { size: 5.5, stretch: [1.4, 1.1], speed: 0.85, offset: [0, -1.2], colors: ['#edf7d6', '#b0e250'] },
      },
    },
  },
  build(fx: Fx<Param>) {
    const n = fx.intensity;
    const { lineLength: L, thickness: T, dripLen: D, hang: rel, gloss, wobble } = fx.p;
    const beads = Math.round(fx.p.beads);
    const soft = fx.look.edge > 0.2;
    const shrink = { size: keys([0, 1], [0.7, 0]) };
    // A ribbon leaves by narrowing and by fading together: the gate counts a zero-width band that is still opaque.
    const leave = { size: keys([0, 1], [0.7, 0]), alpha: keys([0, 1], [0.7, 0]) };
    const wide = 0.18 * T;

    /** The painted line: a slightly uneven path from the left end to the right, at the top. */
    const linePath = (s: number): [number, number] => [-L / 2 + L * s, 0.035 * wobble * Math.sin(s * 7 + 1) - 0.01];

    // The wall behind the line catches a streetlight: a soft pool of the deeper colour warming to the accent, in soft themes.
    if (soft) {
      fx.shape(glow, {
        name: 'lamp', at: OPEN, pos: [0, -0.5], size: [L * 0.75 + 0.8, 1.6], color: 'secondary', color2: 'accent', glow: 1, alpha: 0.28,
        p: { radius: 1, power: 1.6 }, close: { size: keys([0, 1], [1, 0.8]), alpha: keys([0, 1], [1, 0]) },
      });
    }

    // ---- the line, painted from left to right (loop: false), then standing. Three layers make it glossy: a deeper edge,
    // the body and the highlight on top.
    const strokes = (opening: boolean): void => {
      const timing = opening ? { loop: false, dur: OPEN } : { at: OPEN, close: leave };
      const head = opening ? ramp(0, 1, ease.outCubic) : 1;
      fx.ribbon({ name: 'line', ...timing, path: linePath, head, tail: 0, width: wide * 1.7, color: 'accent', segments: 24 });
      fx.ribbon({ name: 'line', ...timing, path: linePath, head, tail: 0, width: wide, color: 'primary', segments: 24 });
      fx.ribbon({
        name: 'gloss', ...timing, path: (s) => { const [x, y] = linePath(s); return [x, y + 0.2 * wide]; }, head, tail: 0,
        width: 0.22 * wide * gloss, color: 'core', alpha: 0.9, segments: 24,
      });
    };
    strokes(true);
    strokes(false);

    // ---- one bead, its neck and tail, and its flecks, for each place along the line. Each runs the same cycle a little
    // behind the last, so they never drop together. The cycle is empty at both ends, so the offset wraps without a jump.
    for (let i = 0; i < beads; i += 1) {
      const x = -L / 2 + (L * (i + 1)) / (beads + 1);
      const offset = (i * 0.37) % 1;
      const wrap = (u: number): number => (u + offset) % 1;
      const yOf = (v: number): number => {
        if (v < rel) return -(0.1 + (CREEP - 0.1) * ease.in(v / rel));
        const f = phase(v, rel, END) ** 1.8;
        return -CREEP + (-D + CREEP) * f;
      };
      const radius = (v: number): number => {
        if (v < rel) return BULB * ease.outCubic(phase(v, 0, rel * 0.7));
        const fallen = phase(v, rel, END);
        return BULB * (1 - 0.4 * fallen) * (1 - ease.smooth(phase(v, END, GONE)));
      };
      const neck = (v: number): number => {
        if (v < rel) return 0.95 * ease.in(phase(v, rel * 0.55, rel));
        return 0.95 * (1 - ease.out(phase(v, rel, rel + 0.06)));
      };
      /** How far down the wall the bead is, as a share of the run, and where the dry end of its tail has got to. */
      const headAt = (u: number): number => clamp01(-yOf(wrap(u)) / D) * (wrap(u) < GONE ? 1 : 0);
      const tailAt = (u: number): number => {
        const v = wrap(u);
        return headAt(u) * ease.in(phase(v, rel + 0.1, GONE));
      };
      const tailPath = (s: number): [number, number] => [x + 0.05 * wobble * Math.sin(s * 11 + i * 2) * s, -D * s];
      const tailWidth = (u: number): number => (wrap(u) < GONE ? 0.085 * T : 0);

      fx.ribbon({
        name: 'tail', at: OPEN, path: tailPath, head: headAt, tail: tailAt, width: (u) => 1.6 * tailWidth(u), color: 'secondary', segments: 24, close: leave,
      });
      fx.ribbon({ name: 'tail', at: OPEN, path: tailPath, head: headAt, tail: tailAt, width: tailWidth, color: 'primary', segments: 24, close: leave });
      fx.ribbon({
        name: 'gloss', at: OPEN, path: (s) => { const [px, py] = tailPath(s); return [px - 0.012 * T, py]; }, head: headAt,
        tail: (u) => Math.max(tailAt(u), headAt(u) - 0.3), width: (u) => 0.45 * tailWidth(u) * gloss, color: 'core', alpha: 0.85, segments: 16, close: leave,
      });

      fx.shape(paintBead, {
        name: 'bead', at: OPEN, pos: (u) => [x, yOf(wrap(u))], size: QUAD * T, color: 'primary', color2: 'core', color3: 'secondary', glow: 0.3,
        p: { r: (u) => radius(wrap(u)), neck: (u) => neck(wrap(u)), thin: 0.4, gloss }, close: shrink,
      });

      // Flecks flick off the bead as it lets go, once each cycle.
      fx.sprites({
        name: 'flecks', at: OPEN + ((((rel - offset) % 1) + 1) % 1) * PERIOD, sprite: 'mote', count: Math.round((fx.p.flecks * n) / beads), emit: 0.05, life: [0.25, 0.5],
        from: { shape: 'disc', r: 0.12 * T, at: [x, -CREEP] }, dir: -Math.PI / 2, spread: 2.6, speed: [0.4, 1.6], gravity: 6, drag: 0.5,
        size: [0.03 * T + 0.01, 0.07 * T + 0.01], sizeOver: keys([0, 1], [0.7, 0.9], [1, 0]), color: ['accent', 'primary'], glow: 0.3,
      });
    }

    fx.sound('whoosh', { volume: 0.4 });
    fx.sound('pop', { when: 'stop', volume: 0.5 });
  },
});
