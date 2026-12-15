import { bump, clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { dancerLine } from '../../shapes/ambient-dancer-line.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'dancers' | 'spacing' | 'waveTime' | 'beatDelay' | 'echo' | 'lift' | 'sparks' | 'size';

/** Whole length of the effect in seconds. The row stands the whole time and leaves in the last stretch. */
const LENGTH = 4;
/** Seconds the row takes to sink away at the end. */
const LEAVE = 0.5;
/** Seconds the downbeat comes after the start. */
const BEAT = 0.3;
/** The wave front runs 0 to 1.5 along the row: 1 is the last dancer, the rest is that arm coming back down. */
const REACH = 1.5;

function paint(fx: Fx<Params>): void {
  const n = Math.max(1, Math.round(fx.p.dancers));
  const gap = fx.p.spacing;
  const sc = fx.p.size;
  const W = fx.p.waveTime;
  const flat = fx.look.solid > 0;
  const k = fx.intensity;
  const start = BEAT + fx.p.beatDelay;
  // The wave reaches the last dancer when its front is 1; the echo leaves from there.
  const run = W / REACH;
  const back = start + run;
  const span = (n - 1) * gap;
  const hw = span / 2 + 0.6 * sc + 0.2;
  const hh = 0.65 * sc;
  const front = (u: number): number => Math.min(1.6, Math.max(0, (REACH * (u * LENGTH - start)) / W));
  const echoFront = (u: number): number => Math.min(1.6, Math.max(0, (REACH * (u * LENGTH - back)) / W));
  const leave = (u: number): number => clamp01((u * LENGTH - (LENGTH - LEAVE)) / LEAVE);
  const rise = (u: number): number => Math.max(0, Math.min(ease.outBack(clamp01((u * LENGTH) / 0.35)), 1 - 1.2 * ease.in(leave(u))));
  // Quads are dropped once the row has sunk away, so none is left at full strength under nothing.
  const gone = (u: number): number => clamp01(rise(u) * 10);

  // ---- The row of dancers: the wave lifts one arm after another, and the echo lifts the other arm back up the line.
  const row = { pos: [0, 0.04 * sc] as const, size: [hw, hh] as const, glow: 0.5, alpha: gone };
  const lines = { count: n, gap, scale: sc, rise, front, back: echoFront, lift: fx.p.lift, echo: fx.p.echo };
  // The costume (torsos) is a second layer in its own colour, so the row shows three colours, not two.
  fx.shape(dancerLine, { ...row, name: 'dancers', color: 'accent', color2: 'core', color3: 'secondary', p: { ...lines, only: 1 } });
  fx.shape(dancerLine, { ...row, name: 'dancers', color: 'primary', color2: 'core', color3: 'secondary', p: { ...lines, only: 0 } });

  // ---- A glow rides the wave down the row, and a dimmer one runs back with the echo.
  const x = (f: number): number => (clamp01(f) - 0.5) * span;
  // Flat themes have no soft light: a solid bead rides the front, swelling and shrinking instead of fading.
  const bead = (u: number): number => keys([0, 0], [0.12, 1], [0.85, 1], [1, 0])(u);
  if (flat) {
    fx.shape(disc, {
      name: 'wave', at: start, dur: run, pos: (u) => [x(u), 0.3 * sc], size: (u) => 0.2 * sc * bead(u), color: 'accent', color2: 'core', glow: 0,
      p: { radius: 0.8, bloom: 0 },
    });
    fx.shape(disc, {
      name: 'echo', at: back, dur: run, pos: (u) => [x(1 - u), 0.3 * sc], size: (u) => 0.16 * sc * bead(u) * fx.p.echo, color: 'secondary', color2: 'accent', glow: 0,
      p: { radius: 0.8, bloom: 0 },
    });
  } else {
    fx.shape(glow, {
      name: 'wave', at: start, dur: run, pos: (u) => [x(u), 0.28 * sc], size: 0.9 * sc, color: 'accent', color2: 'core', glow: 1,
      alpha: keys([0, 0], [0.1, 0.7], [0.85, 0.7], [1, 0]),
    });
    fx.shape(glow, {
      name: 'echo', at: back, dur: run, pos: (u) => [x(1 - u), 0.28 * sc], size: 0.8 * sc, color: 'secondary', color2: 'accent', glow: 0.8,
      alpha: (u) => keys([0, 0], [0.1, 1], [0.85, 1], [1, 0])(u) * 0.55 * fx.p.echo,
    });
  }

  // ---- The downbeat: a ring and a flash at the head of the line.
  const head: readonly [number, number] = [-span / 2, 0.1 * sc];
  if (flat) {
    fx.shape(solidRing, {
      name: 'beat', at: BEAT, dur: 0.4, pos: head, size: 1.1 * sc, color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.16, 0.03, ease.out) },
    });
  } else {
    fx.shape(ring, {
      name: 'beat', at: BEAT, dur: 0.4, pos: head, size: 1.1 * sc, color: 'primary', color2: 'core', glow: 0.9, alpha: fall(0.2, ease.out),
      p: { radius: ramp(0.2, 0.8, ease.outCubic), width: ramp(0.16, 0.03, ease.out) },
    });
    fx.shape(glow, {
      name: 'beat', at: BEAT, dur: 0.3, pos: head, size: 0.9 * sc, color: 'primary', color2: 'core', glow: 1, alpha: bump(0.2),
    });
  }

  // ---- Sparks fly off each raised hand as the front reaches it.
  for (let i = 0; i < n; i += 1) {
    const t = n > 1 ? i / (n - 1) : 0;
    fx.sprites({
      name: 'sparks', sprite: 'flare', at: start + t * run + 0.05 * W, count: fx.p.sparks * k, emit: 0.05, life: [0.3, 0.55],
      from: { shape: 'disc', r: 0.06 * sc, at: [(i - (n - 1) / 2) * gap + 0.17 * sc, 0.41 * sc] }, dir: Math.PI / 2, spread: 1.6, speed: [0.6, 1.8],
      drag: 2.5, size: [0.07, 0.13], sizeOver: bump(0.3), spin: [-3, 3], color: ['core', 'accent', 'primary'], glow: 1,
    });
  }
  fx.sound('pop', { at: BEAT, volume: 0.7 });
  fx.sound('sweep', { at: start, volume: 0.4 });
  fx.sound('sparkle', { at: back, volume: 0.3 });
}

export default defineEffect({
  id: 'ambient.idol-pop',
  title: 'Ripple down the line',
  category: 'ambient',
  use: 'A downbeat sends a wave down a row of dancers, each lifting an arm a moment after the last, and the gesture comes back as a faint echo. Play it on a stage, a chorus line or a crowd.',
  find: {
    en: ['wave', 'dance wave', 'chorus line', 'idol', 'crowd wave', 'mexican wave', 'stage show', 'ripple', 'row of dancers'],
    zh: ['人浪', '舞蹈', '偶像舞台', '波浪', '一排舞者', '回声'],
  },
  events: ['combo', 'level.start'],
  timing: 'once',
  duration: LENGTH,
  extent: 3.4,
  extentMax: 8.4,
  source: 'idol-pop/ripple-down-the-line',
  params: {
    dancers: { default: 7, min: 3, max: 12, about: 'Dancers in the row; a whole number.' },
    spacing: { default: 0.7, min: 0.5, max: 1.2, about: 'Distance between neighbouring dancers in units.' },
    waveTime: { default: 1.1, min: 0.5, max: 1.5, about: 'Seconds the wave takes to run down the row and its last arm to come down: short is a snap, long a slow ripple.' },
    beatDelay: { default: 0.2, min: 0, max: 0.6, about: 'Seconds between the downbeat and the first dancer lifting an arm; 0 sets the wave off with the beat.' },
    echo: { default: 0.45, min: 0, max: 1, about: 'How strongly the gesture returns up the line with the other arm; 0 for no echo.' },
    lift: { default: 1, min: 0.4, max: 1, about: 'How high each arm lifts: 0.4 a half-raised arm, 1 straight up.' },
    sparks: { default: 4, min: 0, max: 12, about: 'Sparks thrown off each hand as the wave reaches it; 0 for none.' },
    size: { default: 1, min: 0.7, max: 1.6, about: 'Size of each dancer; 1 is about one character tall, and the sparks and glows grow with them.' },
  },
  variants: {
    chorus: {
      about: 'A long, slow line of many dancers with a wide, gentle wave and a strong echo, for a big stage number.',
      params: { dancers: 11, spacing: 0.6, waveTime: 1.5, echo: 0.8, sparks: 2 },
    },
    snap: {
      about: 'A fast sharp wave with no wait, a small crew and a bold burst of sparks, for a hit on the beat.',
      params: { dancers: 5, waveTime: 0.5, beatDelay: 0, echo: 0.3, sparks: 9 }, shake: 0.3,
    },
    neonStage: {
      about: 'Hot pink and cyan dancers on a dark stage with a bright echo, for an idol concert.',
      colors: ['#ff2d95', '#7a1cff', '#2fe8ff'], params: { echo: 0.9, sparks: 7, size: 1.2 },
    },
    mini: {
      about: 'A tiny row of dancers for a menu or a small crowd.',
      scale: 0.8, params: { dancers: 5, waveTime: 0.8 }, volume: 0.6,
    },
  },
  build(fx) {
    paint(fx);
  },
});
