import { bump, defineEffect, ease, fade, keys } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { hull } from '../../shapes/ambient-hull.ts';

/** Seconds the whole play takes: 2.2 s is a whole number of drawings at 15 fps (toon). */
const DUR = 2.2;
// Where the lashing starts to leave, as a share of the play.
const LEAVE_AT = 0.8;
// The hull shape fills 0.92 of its quad; quads are this much bigger so a hull keeps its stated size.
const PAD = 1 / 0.92;

/** Triangle wave: 1 at 0, -1 at 1, 1 at 2, and so on. */
function tri(phase: number): number {
  const m = ((phase % 2) + 2) % 2;
  return Math.abs(m - 1) * 2 - 1;
}

export default defineEffect({
  id: 'ambient.polynesian',
  title: 'Lashing cord',
  category: 'ambient',
  kind: 'cord',
  objects: ['hulls'],
  use: 'Two long hulls are bound into one craft: play it centred between them, seen from above, as the lashings go on and draw them together.',
  find: {
    en: ['lashing', 'lashing cord', 'canoe lashing', 'catamaran', 'binding hulls', 'rope wrap', 'cord binding', 'knotted rope', 'outrigger'],
    zh: ['绑绳', '捆绑', '双体船', '独木舟', '绳结', '缠绕绳索', '船体绑扎'],
  },
  events: ['item.drop', 'chest.open'],
  timing: 'once',
  duration: DUR,
  extent: 1.9,
  // Hulls 2.2 units long (half), pulled from a 1.8 gap: the cord's turns reach 1.7 up and the hulls 2.2 along.
  extentMax: 2.8,
  source: 'polynesian/lashing-cord-spiral',
  params: {
    hullGap: { default: 0.9, min: 0.3, max: 1.8, about: 'Space between the two hulls before they are drawn together, in units.' },
    tension: { default: 1, min: 0.4, max: 1, about: 'How far the cord pulls the hulls together: 1 until they touch, 0.4 a little over a third of the way.' },
    spacing: { default: 0.6, min: 0.35, max: 1.2, about: 'Distance along the hulls between one turn of cord and the next, in units.' },
    length: { default: 1.5, min: 0.9, max: 2.2, about: 'Half the length of each hull, in units.' },
    thickness: { default: 0.22, min: 0.12, max: 0.4, about: 'Half the width of each hull, in units.' },
    windTime: { default: 0.9, min: 0.5, max: 1.2, about: 'Seconds the cord takes to wind the whole length: 0.5 quick, 1.2 slow and careful.' },
    cordWidth: { default: 1, min: 0.5, max: 2, about: 'Thickness of the cord and its knots, as a share of the usual.' },
    bow: { default: 3.6, min: 2, max: 6, about: 'Shape of the hulls\' ends: 2 sharply pointed canoe ends, 6 nearly square ends.' },
    chips: { default: 8, min: 0, max: 20, about: 'Wood chips shaken loose where the hulls meet; 0 for none.' },
  },
  variants: {
    tight: {
      about: 'Lashed down hard: a fine cord in close turns that pulls the hulls hard together.',
      params: { spacing: 0.35, cordWidth: 0.6, windTime: 0.6, chips: 14 }, shake: 1.5,
    },
    sennit: {
      about: 'Braided coconut sennit: thick golden cord in wide, slow turns over dark wood.',
      colors: ['#e0b35a', '#5b3416', '#f3d490', '#fff1c8'], params: { spacing: 1, cordWidth: 1.8, windTime: 1.2 },
    },
    raft: {
      about: 'A broad raft of two fat hulls with blunt ends, set well apart and bound slowly.',
      params: { thickness: 0.4, bow: 5.5, hullGap: 1.5, length: 2, windTime: 1.1 },
    },
    toy: {
      about: 'A small toy boat: short narrow hulls with a few quick turns of cord.',
      scale: 0.6, params: { length: 0.9, thickness: 0.14, spacing: 0.45, windTime: 0.5, chips: 3 },
    },
    loose: {
      about: 'Loosely tied: the cord only draws the hulls partway together and shakes no chips loose.',
      params: { tension: 0.4, windTime: 1.2, chips: 0 },
    },
    parcelCinch: {
      about: 'A wrapped brown parcel cinched tight by criss-crossing hemp cord and neat knots.',
      colors: ['#e6cd96', '#9e7040', '#d4b476', '#f7e9c6'],
      glow: 0.25,
      shake: 1.2,
      params: { length: 0.9, thickness: 0.4, bow: 6, hullGap: 0.3, tension: 1, spacing: 0.4, cordWidth: 0.85, windTime: 0.6, chips: 0 },
      parts: {
        hulls: { colors: ['#a67948', '#9c7041', '#b08352'], glow: 0 },
        seam: { colors: ['#664422'], alpha: 0.35, glow: 0 },
        knots: { colors: ['#dec186', '#f2dfb3'], size: 0.72, glow: 0.1 },
      },
    },
  },
  build(fx) {
    const L = fx.p.length;
    const Wh = fx.p.thickness;
    const n = fx.intensity;
    const g0 = fx.p.hullGap;
    const wind = fx.p.windTime;
    const tension = fx.p.tension;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    // Turns of cord along the hulls: one leg across the gap and back round the other hull per `spacing`.
    const span = 1.7 * L;
    const turns = Math.max(2, Math.round(span / fx.p.spacing));
    // How far the cord has wound by second t (0 to 1) and how far the hulls have been drawn together by then (a beat behind).
    const wound = (t: number): number => ease.inOut(Math.min(1, t / wind));
    const closed = (t: number): number => tension * ease.inOut(Math.min(1, Math.max(0, (t - 0.05) / wind)));
    const gapAt = (t: number): number => g0 * (1 - closed(t));
    // Centre line of a hull is its half-width plus half the gap from the middle; the cord crosses between their outer sides.
    const offset = (t: number): number => Wh + gapAt(t) / 2;
    const reach = (t: number): number => offset(t) + 0.55 * Wh;
    // Everything leaves at the end: a fade, or a shrink in flat styles.
    const leave = (u: number): number => 1 - ease.inOut(Math.min(1, Math.max(0, (u - LEAVE_AT) / (1 - LEAVE_AT))));

    for (const side of [1, -1]) {
      fx.shape(hull, {
        name: 'hulls', space: 'ground', size: [L * PAD, Wh * PAD], color: 'secondary', color2: 'accent', color3: 'primary', glow: 0.1, alpha: leave,
        pos: (u) => [0, side * offset(u * DUR)], rot: side > 0 ? 0 : Math.PI,
        p: { bow: fx.p.bow, grain: pix ? 3 : 5, lit: 0.6 },
      });
    }

    // The seam of light where the hulls meet, growing along them as they close.
    fx.shape(hull, {
      name: 'seam', space: 'ground', size: [(u) => Math.max(0.01, L * 0.95 * closed(u * DUR) * PAD), 0.05 * chunk * PAD], color: 'core', color2: 'core', color3: 'core', glow: 0.8,
      alpha: leave, p: { bow: 6, grain: 0, lit: 0 },
    });

    // The cord: one band that zigzags across both hulls, wound on from one end to the other. At the end the tail
    // runs up to the head, so it draws itself in.
    const x0 = -span / 2;
    const cordWidth = 0.11 * fx.p.cordWidth * chunk;
    fx.ribbon({
      name: 'cord', segments: 64, glow: 0.4,
      path: (s, u) => [x0 + span * s, reach(u * DUR) * tri(s * turns)],
      head: (u) => wound(u * DUR), tail: (u) => ease.inOut(Math.min(1, Math.max(0, (u - LEAVE_AT) / (1 - LEAVE_AT)))),
      width: cordWidth, taper: () => 1, color: ['primary', 'accent', 'primary'], alpha: 1,
    });

    // A knot at each turn, tied as the cord reaches it, riding the hull's outer edge as the hulls close.
    for (let i = 0; i <= turns; i += 1) {
      const top = i % 2 === 0 ? 1 : -1;
      const x = x0 + (span * i) / turns;
      const arrive = Math.max(0.02, invert(i / turns) * wind);
      fx.shape(disc, {
        name: 'knots', space: 'ground', at: arrive, dur: DUR - arrive, size: 0.13 * fx.p.cordWidth * chunk + 0.1, color: 'accent', color2: 'core', glow: 0.5,
        pos: (u) => [x, top * reach(arrive + u * (DUR - arrive))], alpha: (u) => leave((u * (DUR - arrive) + arrive) / DUR), p: { radius: 0.55, hole: 0, bloom: 0.3 },
      });
    }

    // Chips of wood shaken loose where the hulls meet.
    if (fx.p.chips > 0) {
      fx.sprites({
        name: 'chips', sprite: 'shard', at: wind * 0.8, count: fx.p.chips * n, emit: 0.3, life: [0.25, 0.5],
        from: { shape: 'line', from: [-L * 0.9, 0], to: [L * 0.9, 0] }, speed: [0.4, 1.4], spread: 6.28, gravity: 3, drag: 1,
        size: [0.04, 0.08], sizeOver: pix ? keys([0, 1], [1, 0]) : bump(0.2), alphaOver: pix ? undefined : fade(0.1, 0.5), color: ['secondary', 'primary'], glow: 0,
      });
    }
    fx.feel({ at: wind * 0.85, shake: 0.06 });
    fx.sound('slash', { pitch: 0.5, volume: 0.5 });
    fx.sound('pop', { at: wind * 0.85, pitch: 0.45, volume: 0.6 });
  },
});

/** The share of the winding time at which the cord has reached place p along the hulls (the inverse of ease.inOut). */
function invert(p: number): number {
  return p < 0.5 ? Math.sqrt(p / 2) : 1 - Math.sqrt((1 - p) / 2);
}
