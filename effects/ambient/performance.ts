import { bump, defineEffect, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';

type Param = 'amount' | 'tumble' | 'curl' | 'updraft' | 'strips' | 'fall' | 'paper' | 'spread';

const TAU = Math.PI * 2;
const UP = Math.PI / 2;

/**
 * How much of its face a tumbling paper shows at one moment, 0 edge-on to 1 face-on. Every paper turns about its own
 * long axis at its own pace and phase (the particle's four random numbers), so a handful never flips together. `curl`
 * is how deep the flip goes: 0 keeps the paper flat to the viewer, 1 turns it fully edge-on.
 */
function face(p: Particle, rate: number, curl: number): number {
  const turn = p.age * rate * (0.65 + 0.7 * p.r[1]) + p.r[0];
  const f = Math.abs(Math.cos(turn * TAU * 0.5));
  return 1 - curl * (1 - f);
}

function confetti(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const W = fx.p.spread;
  const P = fx.p.paper;
  const curl = fx.p.curl;
  // A calm version tumbles slowly and shallowly, and drifts down instead of flapping.
  const rate = fx.p.tumble * (calm ? 0.4 : 1);
  const depth = calm ? Math.min(curl, 0.45) : curl;
  const ownMix = fx.look.blend === undefined;
  const drop = fx.p.fall;
  // Sparks of light off papers turning face-on: soft-light themes only; flat themes show the papers alone.
  const warm = fx.look.edge > 0.2;
  // The warm air: its middle lifts the hero strips, so its width is the spread of where they start and how far
  // they wander before they settle.
  const U = fx.p.updraft;

  // The handful: thrown up a hand's height, then tumbling straight down, each flipping edge to face. Pieces are
  // long thin rectangles; the theme picks the mark.
  fx.sprites({
    name: 'confetti', sprite: 'square', count: fx.p.amount * n, emit: calm ? 0.7 : 0.5, life: [1.5, 1.95],
    from: { shape: 'box', w: 2 * W, h: 1, at: [0, 2.0] }, dir: -UP, spread: 0.5, speed: [0.3, 1.1],
    gravity: drop * 1.2, drag: 0.6, size: [0.17 * P, 0.26 * P], aspect: [1.5, 2.1],
    rot: [0, TAU], spin: calm ? [-1, 1] : [-3, 3], wobble: { amp: 0.25 * (0.4 + curl), freq: 0.9 },
    sizeOver: keys([0, 0.4], [0.1, 1], [0.8, 1], [1, 0]),
    color: ['primary', 'accent', 'secondary', 'core', 'primary', 'accent', 'secondary'], glow: 0.5,
    each: (p) => {
      const f = face(p, rate, depth);
      p.size *= 0.2 + 0.8 * f;
      if (ownMix) p.glow *= 0.3 + 0.7 * f * f;
    },
  });

  // The warm air above the crowd: motes rising in a column as wide as `updraft` says.
  fx.sprites({
    name: 'updraft', sprite: 'mote', at: 0.2, count: 9 * U * n, emit: 0.9, life: [0.8, 1.2],
    from: { shape: 'box', w: 0.6 * U, h: 0.3, at: [0, -1.8] }, dir: UP, spread: 0.2, speed: [1.5, 2.6], gravity: -0.6, drag: 0.6,
    size: [0.07, 0.12], sizeOver: bump(0.3), alphaOver: fade(0.2, 0.5), wobble: { amp: 0.1, freq: 1.2 }, color: ['accent', 'core', 'primary'], glow: 1,
  });
  if (warm) {
    fx.shape(glow, {
      name: 'updraft', at: 0.15, dur: 1.5, pos: [0, -0.2], size: [0.5 * U + 0.4, 2.2],
      color: 'primary', color2: 'accent', glow: 1, alpha: keys([0, 0], [0.3, 0.22], [1, 0]), p: { power: 1.7 },
    });
  }

  // The strips that catch the air: each leaves the crowd's heads, climbs, turns fast, flashing edge to face, and then
  // settles down again, small, on a hat. Their sway is wider than the rest. A few at most, so each can be followed.
  if (fx.p.strips >= 1) {
    fx.sprites({
      name: 'strip', sprite: 'square', at: 0.35, count: Math.round(fx.p.strips), emit: 0.25, life: [1.5, 1.8],
      from: { shape: 'box', w: 1.2 * U, h: 0.3, at: [0, -1.6] }, dir: UP, spread: 0.4, speed: [3.6, 4.4],
      gravity: 0.95 * drop, drag: 0.5, size: [0.2 * P, 0.26 * P], aspect: [1.9, 2.4],
      rot: [0, TAU], spin: calm ? [-1.5, 1.5] : [-4, 4], wobble: { amp: 0.4 * (0.4 + curl), freq: 0.8 },
      sizeOver: keys([0, 0.3], [0.1, 1], [0.8, 1], [1, 0]),
      color: ['core', 'accent', 'primary'], glow: 0.8,
      each: (p) => {
        const f = face(p, rate * 1.9, Math.max(depth, 0.5));
        p.size *= 0.2 + 0.8 * f;
        if (ownMix) p.glow = 0.25 + 0.75 * f * f * f;
      },
    });
  }

  // A few specks of light where papers turn face-on, high above the crowd.
  fx.sprites({
    name: 'glints', sprite: 'flare', at: 0.2, count: 7 * n, emit: 1, life: [0.18, 0.3],
    from: { shape: 'box', w: W, h: 3, at: [0, 0.6] }, speed: 0, size: [0.12, 0.2], sizeOver: bump(0.35),
    rot: [0, TAU], color: ['core', 'accent', 'primary'], glow: 1,
  });

  fx.light({ name: 'light', at: 0.1, dur: 1.4, pos: [0, 0.4], color: 'primary', radius: 3 + 0.6 * W, intensity: keys([0, 0], [0.3, 0.5], [1, 0]) });
  fx.sound('pop', { volume: 0.5 });
  fx.sound('sparkle', { at: 0.5, volume: 0.35 });
}

export default defineEffect({
  id: 'ambient.performance',
  title: 'Confetti',
  category: 'ambient',
  kind: 'spray',
  objects: [],
  use: 'A handful of confetti thrown over a crowd at a celebration; one strip catches the warm air and flashes edge to face before it settles. Play it above the heads of the crowd.',
  find: {
    en: ['confetti', 'paper strips', 'celebration', 'party', 'cheer', 'parade', 'tumbling paper', 'streamers', 'festival'],
    zh: ['彩纸', '彩带', '庆典', '庆祝', '撒花', '派对'],
  },
  events: ['victory', 'level.complete'],
  source: 'performance/the-last-confetti',
  timing: 'once',
  duration: 2.4,
  extent: 3.6,
  // At fall 4.5 with the widest crowd the papers fall about 6.6 units from the origin.
  extentMax: 6.8,
  center: [0, 0],
  params: {
    amount: { default: 26, min: 8, max: 60, about: 'How many papers are thrown in the first handful.' },
    tumble: { default: 2, min: 0.6, max: 5, about: 'How fast the papers turn edge to face, in half turns a second; low drifts, high flutters.' },
    curl: { default: 0.8, min: 0.2, max: 1, about: 'How deep the flip goes: 0.2 papers lie almost flat, 1 turns each fully edge-on and swings it wider.' },
    updraft: { default: 1, min: 0.4, max: 2.2, about: 'Width of the warm air above the crowd that lifts the strips, and of the glow and motes that show it.' },
    strips: { default: 2, min: 0, max: 5, about: 'How many strips catch the warm air and climb before settling; 0 for none.' },
    fall: { default: 3, min: 1, max: 4.5, about: 'How hard the papers drop in units a second squared before the air slows them: low floats, high plummets.' },
    paper: { default: 1, min: 0.6, max: 1.8, about: 'Size of each piece of paper, as a share of the usual size.' },
    spread: { default: 2.2, min: 1, max: 4, about: 'Half-width in units of the crowd the confetti is thrown over.' },
  },
  variants: {
    gala: {
      about: 'A golden gala: fewer, larger gold and cream papers falling slowly through a wide updraft.',
      colors: ['#ffc93c', '#fff2c2', '#ffa726', '#ffffff'], params: { amount: 16, paper: 1.5, fall: 1.4, updraft: 1.8 },
    },
    carnival: {
      about: 'A carnival shower: a dense, fast flutter of bright pink, blue and yellow papers.',
      colors: ['#ff2d95', '#3fa9ff', '#ffe135', '#ffffff'], params: { amount: 56, tumble: 4, paper: 0.8, strips: 4 },
    },
    snowfall: {
      about: 'Slow white papers drifting down in cold air like snow, with no single strip.',
      colors: ['#d9f1ff', '#9ad7ff', '#ffffff'], speed: 0.7, params: { amount: 34, fall: 1.1, tumble: 1, curl: 0.5, strips: 0 },
      parts: { glints: { hue: 20 } },
    },
    ember: {
      about: 'Burnt-orange paper ash thrown up and swept down hard, a spent firework.',
      colors: ['#ff6a00', '#d9381e', '#a8240c', '#ffc66b'], params: { fall: 3.6, paper: 1.1, tumble: 3.4, curl: 1, amount: 40 }, parts: { updraft: { off: true } },
    },
    windblownScraps: {
      about: 'Matte paper scraps swept sideways by a brisk wind, tumbling and fluttering as they drift.',
      colors: ['#f0e2c8', '#c9a97c', '#d8d2c7', '#b08f65'], glow: 0, wind: 3.8,
      params: { amount: 24, tumble: 3.8, curl: 0.95, fall: 1.05, paper: 1.15, strips: 3, spread: 2.4, updraft: 0.8 },
      parts: { updraft: { off: true }, glints: { off: true }, light: { off: true }, strip: { offset: [-1.0, 0.5] } },
    },
    glowingStrips: {
      about: 'Luminous golden-ivory and ember-edged paper strips rising and fluttering with a bright glow.',
      colors: ['#fff099', '#ff5733', '#ffd23f', '#ffffff'], glow: 1.8,
      params: { amount: 12, tumble: 3.5, curl: 0.95, updraft: 2.2, strips: 5, fall: 1.1, paper: 1.4, spread: 2.0 },
      parts: { strip: { size: 1.25, brightness: 1.25 }, confetti: { size: 1.1, brightness: 1.3 }, glints: { size: 1.3 } },
    },
    crumblingStrips: {
      about: 'Dense matte paper strips crumbling loose and tumbling straight down in a heavy cascade.',
      colors: ['#ede4d3', '#b89c78', '#7a6b5b', '#d6ccbc'], glow: 0,
      params: { amount: 42, tumble: 3.4, curl: 0.98, fall: 3.4, paper: 1.1, strips: 0, spread: 2.1 },
      parts: { updraft: { off: true }, glints: { off: true }, light: { off: true } },
    },
    mothPaper: {
      about: 'Loose parchment papers lifting and fluttering rapidly through the air like moths.',
      colors: ['#d4b483', '#8c683e', '#e8d3b0', '#5c4123'], glow: 0, speed: 0.85,
      params: { amount: 8, tumble: 4.8, curl: 1, updraft: 1.6, strips: 4, fall: 1.0, paper: 1.45, spread: 1.8 },
      parts: { updraft: { off: true }, glints: { off: true }, light: { off: true }, strip: { size: 1.3 }, confetti: { size: 0.85 } },
    },
    paperScrap: {
      about: 'A single pink scrap of paper flutters down toward the grass in a light breeze.',
      colors: ['#e64178', '#fb6994', '#c92761', '#ff91b5'], glow: 0, density: 0.125, speed: 0.75, wind: 0.5,
      params: { amount: 8, paper: 1.8, spread: 1, tumble: 2.7, curl: 0.62, fall: 1.95, strips: 0 },
      parts: { updraft: { off: true }, glints: { off: true }, light: { off: true }, confetti: { size: 3.2 } },
    },
    ticketStub: {
      about: 'A single cream ticket stub flutters down the aisle, tipping from face to edge as it falls.',
      colors: ['#e3b469', '#af7b42', '#ecc987', '#f7dba1'], glow: 0, density: 0.125, speed: 0.8, wind: 1.1,
      params: { amount: 8, paper: 1.8, spread: 1, tumble: 2.1, curl: 0.58, fall: 2.5, strips: 0 },
      parts: { updraft: { off: true }, glints: { off: true }, light: { off: true }, confetti: { size: 2.25 } },
    },
  },
  build(fx) {
    confetti(fx, false);
  },
  reduced(fx) {
    confetti(fx, true);
  },
});
