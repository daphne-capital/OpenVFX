import { bump, defineEffect, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { digitTubeDigits, digitTubeGlass, digitTubeGlow } from '../../shapes/ambient-digit-tubes.ts';

type Params =
  | 'tubes' | 'digitSpeed' | 'warmth' | 'height' | 'spacing' | 'thickness' | 'flicker' | 'ghost' | 'glass' | 'unlit' | 'motes';

// The tubes' own size in effect units. The row's quad is as wide as the row and as tall as a tube.
const TUBE_W = 0.34;
const TUBE_H = 0.95;
const PITCH = 0.9;
// One cycle of the loop: a multiple of 1/3 s, so the stepped styles draw whole pictures. Ticks are a whole number
// of ticks to the cycle, so the loop closes on a change.
const CYCLE = 3;

/** Both versions share one builder; `calm` is the reduced-motion one: the digits change without stuttering. */
function make(fx: Fx<Params>, calm: boolean): void {
  const tubes = Math.round(fx.p.tubes);
  const ticks = Math.max(1, Math.round(fx.p.digitSpeed));
  const pitch = PITCH * fx.p.spacing;
  const h = TUBE_H * fx.p.height;
  const halfW = (tubes * pitch) / 2 + 0.1;
  const halfH = h + 0.14;
  const modulus = 10 ** tubes;
  // The number the clock starts from is this play's own: a different room each time.
  const start = 10 + Math.floor(fx.rand.next() * (modulus - 20));
  const flick = calm ? 0.02 : fx.p.flicker;
  const warm = fx.p.warmth;

  const row = { tubes, pitch, hw: halfW, hh: halfH };
  const digits = {
    ...row, start, ticks, tickSec: CYCLE / ticks, flick, thick: fx.p.thickness, dh: 0.5 * fx.p.height, dw: 0.22,
    unlit: fx.p.unlit, ghost: fx.p.ghost,
  };
  // How the lit digits power down over the release: they stutter off, and in flat styles their strokes thin away.
  const off = { size: keys([0, 1], [0.5, 1], [0.8, 0]), p: { lit: keys([0, 1], [0.12, 0.35], [0.2, 0.9], [0.45, 0]) } };

  // ---- The warm light the tubes throw on the room: a soft glow behind them and a pool on the surface below. It
  // swells a little each time the number changes.
  const swell = (u: number): number => 0.8 + 0.2 * Math.exp(-5 * ((u * ticks) % 1));
  fx.shape(digitTubeGlow, {
    name: 'glow', size: [halfW * 1.25, halfH * 1.25], color: 'secondary', color2: 'primary',
    p: { power: Math.min(2, warm), pulse: calm ? 1 : swell, pool: (h + 0.12) / (halfH * 1.25) },
    close: { size: keys([0, 1], [0.5, 1], [1, 0]), alpha: fall(0) },
  });

  // ---- The glass: rim, faint body, a base cap each and a glint down one side.
  fx.shape(digitTubeGlass, {
    name: 'glass', size: [halfW, halfH], color: 'accent', color2: 'secondary', color3: 'core',
    p: { ...row, w: TUBE_W, h, glass: fx.p.glass },
    close: { size: keys([0, 1], [0.4, 1], [0.85, 0]) },
  });

  // ---- The ghost of the old number, flickering through the gaps while the new one settles; then the new digits.
  if (!calm) {
    fx.shape(digitTubeDigits, {
      name: 'ghost', size: [halfW, halfH], color: 'accent', color2: 'secondary',
      p: { ...digits, mode: 1, lit: 1 }, close: off,
    });
  }
  fx.shape(digitTubeDigits, {
    name: 'digits', size: [halfW, halfH], color: 'primary', color2: 'core',
    p: { ...digits, mode: 0, lit: 1, bloom: 0.6 + 0.4 * Math.min(2, warm) }, close: off,
  });

  // ---- Dust drifting up through the light. Its longest life is half the cycle, so the loop closes.
  if (!calm) {
    fx.sprites({
      name: 'motes', sprite: 'mote', rate: fx.p.motes * fx.intensity, life: [0.8, 1.5],
      from: { shape: 'box', w: halfW * 1.8, h: h * 1.4 }, speed: [0, 0.15], gravity: -0.3, drag: 1,
      size: [0.04, 0.08], sizeOver: bump(0.4), alphaOver: bump(0.4), color: ['primary', 'core', 'secondary', 'accent'],
      glow: 1, close: { size: fall(0) },
    });
  }

  fx.sound('charge', { loop: true, volume: 0.22, pitch: 1.6 });
  fx.sound('pop', { when: 'stop', volume: 0.3, pitch: 0.7 });
}

export default defineEffect({
  id: 'ambient.escape-rooms',
  title: 'Glass digit tubes',
  category: 'ambient',
  kind: 'hud',
  objects: ['glass'],
  source: 'escape-rooms/glass-digit-tubes',
  use: 'A countdown that hangs in a room: a row of glass tubes holding lit digits that tick down, each change flickering through a ghost of the old number. Place it on a wall or desk and stop it when the clock ends.',
  find: {
    en: ['countdown', 'digit tubes', 'nixie tubes', 'timer', 'clock', 'escape room', 'seven segment', 'bomb timer', 'glass tubes'],
    zh: ['倒计时', '数码管', '辉光管', '定时器', '密室逃脱', '时钟'],
  },
  events: ['objective'],
  timing: 'sustained',
  duration: CYCLE,
  release: 0.5,
  attack: 0.3,
  extent: 2.5,
  extentMax: 4.6,
  params: {
    tubes: { default: 4, min: 2, max: 6, about: 'Number of glass tubes in the row, one digit each. Rounded to a whole number.' },
    digitSpeed: {
      default: 3, min: 1, max: 6,
      about: 'How many times the number ticks down in each 3 s cycle; 1 is slow and heavy, 6 nearly a count a half second. Rounded to a whole number.',
    },
    warmth: { default: 1, min: 0.3, max: 2, about: 'How strongly the digits glow and light the room round them; 2 is a hot orange wash, 0.3 a faint glow.' },
    height: { default: 1, min: 0.7, max: 1.4, about: 'How tall the tubes and their digits stand; 0.7 is short and squat, 1.4 tall and slim.' },
    spacing: { default: 1, min: 0.85, max: 1.3, about: 'The gap between tubes; 0.85 packs them close, 1.3 spreads them out.' },
    thickness: { default: 1, min: 0.6, max: 1.6, about: 'How thick the strokes of the digits are; 1.6 is a bold face, 0.6 a fine wire.' },
    flicker: { default: 0.45, min: 0.15, max: 0.9, about: 'Seconds a changed digit stutters through its ghost before it settles.' },
    ghost: { default: 0.8, min: 0.2, max: 1, about: 'How bright the ghost of the old number is while it flickers away.' },
    glass: { default: 1, min: 0.4, max: 1.6, about: 'How visible the glass is: thickness of the rim and strength of its tint.' },
    unlit: { default: 0.12, min: 0, max: 0.5, about: 'How much of the unlit digit segments shows in the soft styles; 0 for none.' },
    motes: { default: 4, min: 0, max: 12, about: 'Specks of dust drifting up through the light each second; 0 for none.' },
  },
  variants: {
    amber: {
      about: 'The classic amber display: deep orange digits in a warm light.',
      colors: { primary: '#ff8a1c', secondary: '#ff4d00', accent: '#7ac8ff', core: '#ffe6b0' },
    },
    bomb: {
      about: 'A red, hurried timer: fast ticks, a long stutter and a hard glow, for the last minute of a room.',
      colors: ['#ff2a2a', '#ff7a00', '#ffd0a0'], params: { digitSpeed: 6, flicker: 0.6, warmth: 1.6, thickness: 1.3 },
    },
    steady: {
      about: 'A calm slow clock in cool green: heavy ticks, a short ghost and no dust.',
      colors: ['#6bffb0', '#1fb86d', '#d9fff0'],
      params: { digitSpeed: 1, flicker: 0.25, ghost: 0.4, motes: 0, warmth: 0.6 },
    },
    mini: {
      about: 'Two short, tight tubes with fine digits, for a small prop or a wrist display.',
      params: { tubes: 2, height: 0.75, spacing: 0.9, thickness: 0.7, motes: 0 }, volume: 0.6,
    },
    grand: {
      about: 'A long row of six tall tubes with bold digits and plenty of dust, for the room-sized clock on the wall.',
      params: { tubes: 6, height: 1.3, thickness: 1.4, motes: 10, warmth: 1.5 },
    },
    sevenSegment: {
      about: 'Glowing seven-segment digits rolling rapidly without glass tubes, with faint unlit segments and a bright digital glow.',
      colors: { primary: '#ff3b30', secondary: '#ff6b00', accent: '#ff9500', core: '#fff0d6' },
      speed: 1.5,
      glow: 1.4,
      params: { tubes: 5, digitSpeed: 6, warmth: 1.7, spacing: 0.85, thickness: 1.35, flicker: 0.25, ghost: 0.4, unlit: 0.25, motes: 0 },
      parts: { glass: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
