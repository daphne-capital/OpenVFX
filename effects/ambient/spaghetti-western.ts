import { defineEffect, ease, fade, keys, pulse } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { eyeball, eyeLight, eyelids, hatBrim } from '../../shapes/ambient-eye.ts';

/** One slow lift and settle of the lid. 3 s is a whole number of frames at 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 3;
const RELEASE = 0.7;
/** The eye's quad is this many units across per unit of `eyeSize`: the almond is 0.86 of its half-width each side. */
const EYE = 2.6;

/** How far the eye has shut over the release (e is 0 at the stop, 1 at the end): the lid drops, then it is gone. */
const shutting = (e: number): number => 1 - ease.in(Math.min(1, e / 0.75));

export default defineEffect({
  id: 'ambient.spaghetti-western',
  title: 'Squint under the brim',
  category: 'ambient',
  use: 'A standoff close-up: play it over a face while two gunslingers measure each other, and stop it when the draw comes or the scene cuts away.',
  find: {
    en: ['squinting eye', 'hat brim shadow', 'spaghetti western', 'western standoff', 'gunslinger eye close-up', 'eyes under hat', 'tense stare', 'duel stare', 'sun slit', 'cowboy squint'],
    zh: ['眯眼', '帽檐阴影', '西部片', '西部对决', '牛仔特写', '决斗对视', '紧张对峙'],
  },
  events: ['ui.target', 'charge.gather'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.6,
  extent: 2.8,
  center: [0, 0.9],
  extentMax: 5.9,
  source: 'spaghetti-western/iris-under-brim',
  params: {
    eyeSize: { default: 1, min: 0.6, max: 1.4, about: 'Size of the eye and its hat, as a share of the usual size.' },
    squint: { default: 0.65, min: 0.35, max: 1, about: 'How far the lid stands open: 0.35 a hard squint, 1 a wide, watchful eye. It lifts and settles a little on top of this.' },
    brimShade: { default: 0.8, min: 0.3, max: 1, about: 'How dark the hat brim\'s shadow lies on the eye: 0.3 a pale shade, 1 nearly black.' },
    brimDrop: { default: 0.45, min: 0.15, max: 0.8, about: 'How far down the eye the shadow\'s hard edge falls: 0.15 only the lid, 0.8 most of the eye.' },
    tilt: { default: 0.12, min: -0.3, max: 0.3, about: 'How the brim and its shadow lean: negative rises to the left, 0 is level.' },
    warmth: { default: 0.8, min: 0, max: 1, about: 'How strongly the light warms one side of the iris; 0 leaves the iris its plain colour.' },
    lightSide: { default: 0.7, min: -1, max: 1, about: 'Which side of the iris the warm light comes from: -1 the left, 1 the right, 0 even.' },
    slit: { default: 0.07, min: 0.035, max: 0.16, about: 'Thickness of the thin band of light under the shadow\'s edge.' },
    lashCount: { default: 9, min: 3, max: 16, about: 'Lashes along the upper lid. Rounded to a whole number.' },
    dust: { default: 9, min: 0, max: 30, about: 'Specks of grit hanging in the light per second; 0 for none.' },
    drift: { default: 0.25, min: 0.05, max: 0.9, about: 'How fast the grit drifts across the eye, in units a second.' },
  },
  variants: {
    noon: {
      about: 'High white sun: a near-black shadow, a wide thin glare under the brim and pale bleached colours.',
      colors: ['#f3e3b8', '#e0b25a', '#ffffff', '#fff6d6'], params: { brimShade: 1, slit: 0.13, warmth: 1, squint: 0.45, brimDrop: 0.6 },
    },
    dusk: {
      about: 'Low red sun: a long shadow leaning across the eye and a deep orange light on the iris.',
      colors: ['#c9501c', '#6b1d2e', '#ffb04a', '#ffe2a8'], params: { tilt: -0.25, lightSide: -0.9, brimDrop: 0.6, warmth: 1, dust: 20 },
    },
    cold: {
      about: 'A pale dawn: a cool grey-blue eye with a faint light and almost no grit.',
      colors: ['#7fa6c9', '#2c3e57', '#c9e6ff', '#f2fbff'], params: { warmth: 0.35, slit: 0.045, dust: 0, brimShade: 0.55, squint: 0.8 },
      parts: { glow: { off: true } },
    },
    mini: {
      about: 'A small, tight close-up: a little eye with few lashes under a level brim, quick grit.',
      params: { eyeSize: 0.6, lashCount: 5, tilt: 0, drift: 0.6, dust: 14 },
    },
    slowBurn: {
      about: 'A long slow stare: a narrow squint, a thin light, a tilted brim and a very slow drift of grit.',
      params: { squint: 0.4, slit: 0.05, drift: 0.07, tilt: 0.22 }, speed: 0.6,
    },
  },
  build(fx) {
    const S = fx.p.eyeSize;
    const n = fx.intensity;
    const flat = fx.look.solid > 0;
    // The lid lifts through each period and settles again: the loop closes because the pulse is 0 at both ends.
    const lift = pulse(1);
    const open = (u: number): number => Math.min(1, fx.p.squint * (0.85 + 0.25 * lift(u)));
    // Where the shadow's edge lands at the middle of the eye, in the eye's own -1..1: for the pool of light below it.
    const edgeMid = (u: number): number => {
      const o = open(u);
      const top = 0.34 * o;
      const bottom = -0.19 * (0.35 + 0.65 * o);
      return top + (bottom - top) * fx.p.brimDrop;
    };
    const lean = fx.p.tilt;
    const eyeShut = { size: keys([0, 1], [0.8, 1], [1, 0]), p: { open: shutting } };
    // The brim's lower edge sits a little above the eye's top lid.
    const brimY = 1.17 * S;

    // A warm pool of light on the face under the brim's edge; soft themes only, flat themes draw only the band.
    if (!flat) {
      fx.shape(glow, {
        name: 'glow', pos: (u) => [0, EYE * S * edgeMid(u)], size: [3 * S, 0.9 * S], color: 'accent', color2: 'core', glow: 1,
        alpha: (u) => 0.22 + 0.1 * lift(u), p: { power: 1.7 }, close: { size: keys([0, 1], [0.5, 0.6], [1, 0]), alpha: fade(0, 0.7) },
      });
    }

    fx.shape(eyeball, {
      name: 'eye', size: EYE * S, color: 'core', color2: 'primary', color3: 'accent', glow: 0.35,
      p: { open, drop: fx.p.brimDrop, tilt: lean, shade: fx.p.brimShade, warm: fx.p.warmth, side: fx.p.lightSide, gaze: (u) => 0.03 + 0.03 * lift(u) },
      close: eyeShut,
    });

    fx.shape(eyelids, {
      name: 'lids', size: EYE * S, color: 'secondary', color2: 'primary', color3: 'secondary', glow: 0,
      p: { open, drop: fx.p.brimDrop, tilt: lean, lashes: Math.round(fx.p.lashCount) },
      close: eyeShut,
    });

    fx.shape(eyeLight, {
      name: 'slit', size: EYE * S, color: 'accent', color2: 'core', color3: 'accent', glow: 0.5,
      alpha: (u) => (flat ? 0.9 : 0.6) + 0.1 * lift(u),
      p: { open, drop: fx.p.brimDrop, tilt: lean, slit: fx.p.slit },
      close: { size: keys([0, 1], [0.8, 1], [1, 0]), p: { open: shutting, slit: shutting } },
    });

    // Grit hanging in the light: slow, small, drifting across the slit. It settles a little, as dust does.
    fx.sprites({
      name: 'dust', sprite: 'mote', rate: fx.p.dust * n, life: [1.2, PERIOD],
      from: { shape: 'box', w: 3.6 * S, h: 1.5 * S, at: [0, 0.3 * S] }, dir: 0, spread: 0.5,
      speed: [0.6 * fx.p.drift, 1.6 * fx.p.drift], gravity: 0.1, drag: 0.1,
      size: [0.04, 0.085], sizeOver: keys([0, 0], [0.2, 1], [0.8, 0.9], [1, 0]), alphaOver: flat ? undefined : fade(0.2, 0.3),
      wobble: { amp: 0.06, freq: 0.7 }, color: ['accent', 'core', 'primary'], glow: 1,
      close: { size: keys([0, 1], [0.4, 0]) },
    });

    fx.shape(hatBrim, {
      name: 'brim', pos: [0, brimY], size: [3.0 * S, 1.0 * S], rot: Math.atan(lean),
      color: 'secondary', color2: 'accent', color3: 'primary', glow: 0.2,
      p: { lift: 0.2, rim: 0.4 + 0.6 * fx.p.brimShade },
      close: { size: keys([0, 1], [0.85, 1], [1, 0]) },
    });

    fx.light({ name: 'light', pos: [0, 0.4 * S], color: 'accent', intensity: (u) => 0.35 + 0.15 * lift(u), radius: 3 * S + 1 });

    fx.sound('rise', { volume: 0.3 });
    fx.sound('sweep', { when: 'stop', volume: 0.35 });
  },
});
