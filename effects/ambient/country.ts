import { defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';

type Params = 'letters' | 'bends' | 'flicker' | 'pool' | 'thickness' | 'hum' | 'height' | 'stagger';

/** One cycle of the sign: it hums on a letter at a time, buzzes, then goes out. 3 s is a whole number of frames in every stepped theme. */
const PERIOD = 3;
/** Where the sign hangs above the counter, and how wide one letter and its gap are, in units. */
const SIGN_Y = 1.7;
const CELL = 1.0;
/** The colours the letters are glassed in, one after another, as a real tube sign is. */
const TUBES: readonly Role[] = ['primary', 'secondary', 'accent', 'secondary'];
const smooth = (a: number, b: number, x: number): number => ease.smooth(Math.min(1, Math.max(0, (x - a) / (b - a))));

/** Both versions share one builder; `calm` is the reduced-motion one: the tubes come on and stay steady, no stutter. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = Math.round(fx.p.letters);
  const bends = fx.p.bends;
  const rate = Math.max(1, Math.round(fx.p.flicker));
  const H = fx.p.height;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const width = 0.12 * fx.p.thickness * Math.sqrt(chunk);
  // The letters strike on one by one; the first is on by 0.18 and the last by 0.18 + 0.3 x stagger.
  const strike = (k: number): number => 0.06 + (k * 0.34 * fx.p.stagger) / Math.max(1, n - 1);
  const gone = 0.86;
  // The glow each letter throws: its strike, a stutter, then the steady buzz with its dips. 0 at both ends of the cycle.
  const lit = (k: number) => (u: number): number => {
    const t0 = strike(k);
    if (u < t0) return 0;
    const on = u - t0;
    let a = 1;
    if (!calm) {
      if (on < 0.09) a = [0.2, 1, 0.1, 1, 0.3, 1][Math.floor(on / 0.015)] ?? 1;
      else {
        const v = Math.sin(TAU * rate * u + k * 2.1) * Math.sin(TAU * Math.round(rate * 1.7) * u + k * 0.9);
        a = 1 - 0.45 * smooth(0.55, 0.85, v);
      }
    }
    return a * (1 - smooth(gone - 0.04, gone + 0.04, u + (calm ? 0 : 0.03 * Math.sin(TAU * 5 * u + k))));
  };

  // A letter is a smooth bent line, drawn with `bends` swings, inside its cell. Each letter turns a little differently.
  const letter = (k: number) => (s: number): [number, number] => {
    const cx = (k - (n - 1) / 2) * CELL;
    const swing = Math.sin(Math.PI * bends * s + k * 1.3);
    const x = cx + 0.42 * swing * (0.7 + 0.3 * Math.cos(k * 2.3));
    const y = SIGN_Y + H * (0.5 - s) * 0.95 + 0.16 * H * Math.cos(Math.PI * (bends + 1) * s * 0.9 + k);
    return [x, y];
  };

  for (let k = 0; k < n; k += 1) {
    const t0 = strike(k);
    const head = (u: number): number => ease.outCubic(Math.min(1, Math.max(0, (u - t0) / 0.07)));
    const tail = (u: number): number => ease.in(Math.min(1, Math.max(0, (u - (gone - 0.06 + 0.012 * k)) / 0.07)));
    const on = lit(k);
    const alpha = (u: number): number => Math.max(0, on(u));
    const tube: Role = TUBES[k % TUBES.length] ?? 'primary';
    // The glass: wide, in the letter's own colour, with the hot filament running down its middle.
    fx.ribbon({
      name: 'tubes', segments: 40, path: letter(k), head, tail, width, color: tube, alpha, glow: 0.9,
      close: { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.6, 1], [0.9, 0]) },
    });
    fx.ribbon({
      name: 'filament', segments: 40, path: letter(k), head, tail, width: width * 0.38, color: 'core', alpha, glow: 1,
      close: { size: keys([0, 1], [0.4, 0]), alpha: keys([0, 1], [0.6, 1], [0.9, 0]) },
    });
  }

  // ---- The pool each stroke throws onto the counter below it: the brighter the tubes, the brighter the pool.
  const total = (u: number): number => {
    let sum = 0;
    for (let k = 0; k < n; k += 1) sum += lit(k)(u);
    return sum / n;
  };
  const poolW = (0.5 * n + 0.7) * fx.p.pool;
  const lvl = (u: number): number => (total(u) > 0.15 ? Math.min(1, 0.3 + total(u)) : 0);
  if (flat) {
    // Flat themes have no soft light, so the pool is a solid ellipse on the counter that shrinks as the sign dims.
    fx.shape(disc, {
      name: 'pool', space: 'ground', size: [(u) => lvl(u) * poolW * 0.7 + 1e-4, (u) => lvl(u) * 0.4 * fx.p.pool + 1e-4],
      color: 'accent', color2: 'secondary', glow: 0, p: { radius: 0.9, hole: 0.55 },
      close: { size: keys([0, 1], [0.5, 0]) },
    });
  } else {
    fx.shape(glow, {
      name: 'pool', space: 'ground', pos: [0, -0.1], size: [poolW, 0.7 * fx.p.pool], color: 'secondary', color2: 'accent', glow: 1,
      alpha: (u) => 0.75 * total(u), p: { power: 1.5 },
    });
  }
  fx.light({ name: 'light', pos: [0, SIGN_Y], color: 'primary', intensity: (u) => 1.2 * total(u), radius: 3 * fx.p.pool + n * 0.5 });

  // ---- The hum: tiny sparks that jump from the tubes now and then while they buzz.
  if (!calm) {
    fx.sprites({
      name: 'sparks', sprite: 'spark', rate: fx.p.hum * fx.intensity, life: [0.15, 0.3],
      from: { shape: 'box', w: n * CELL * 0.9, h: H, at: [0, SIGN_Y] }, speed: [0.2, 0.7], drag: 3, gravity: 1.2,
      size: [0.035, 0.06], aspect: [1.5, 3], sizeOver: keys([0, 1], [0.7, 0.8], [1, 0]), color: ['accent', 'core', 'primary'], glow: 1,
      alphaOver: (u) => (u < 0.9 ? 1 : (1 - u) * 10),
    });
  }
  fx.sound('zap', { at: strike(0) * PERIOD, volume: 0.2 });
  fx.sound('charge', { at: 0.1, volume: 0.15 });
}

export default defineEffect({
  id: 'ambient.country',
  title: 'Buzzing tube sign',
  category: 'ambient',
  use: 'A bent-glass neon sign over a bar counter hums on one letter at a time, buzzes and flickers while pools of light fall on the counter below; place it on the counter and stop it to switch the sign off.',
  find: {
    en: ['neon sign', 'tube sign', 'bar sign', 'honky tonk', 'flickering neon', 'glass tube', 'buzzing sign', 'saloon', 'diner sign', 'bar light'],
    zh: ['霓虹灯', '酒吧招牌', '灯管', '闪烁霓虹', '乡村酒吧', '招牌灯'],
  },
  events: ['objective'],
  timing: 'loop',
  duration: PERIOD,
  release: 0.45,
  extent: 2.3,
  center: [0, 1.2],
  extentMax: 5,
  params: {
    letters: { default: 4, min: 2, max: 5, about: 'Letters (tube strokes) on the sign. Rounded to a whole number.' },
    bends: { default: 3, min: 1, max: 4, about: 'How many bends each tube makes: 1 a lazy curve, 4 a tight cursive loop.' },
    flicker: { default: 5, min: 2, max: 12, about: 'How often the tubes dip and stutter while they buzz, per cycle. Rounded to a whole number.' },
    pool: { default: 1, min: 0.6, max: 1.5, about: 'Size and reach of the pool of light each stroke throws on the counter.' },
    thickness: { default: 1, min: 0.6, max: 1.8, about: 'Thickness of the glass tube: 0.6 thin, 1.8 fat.' },
    hum: { default: 5, min: 0, max: 16, about: 'Sparks that jump off the tubes each second while they buzz; 0 for none.' },
    height: { default: 1.1, min: 0.7, max: 1.6, about: 'Height of the letters, in units.' },
    stagger: { default: 1, min: 0.4, max: 2, about: 'Time between one letter coming on and the next: 0.4 almost together, 2 a slow, one-by-one start.' },
  },
  variants: {
    saloon: {
      about: 'A warm honky-tonk sign in amber and red, with fat tubes and a wide pool of light on the counter.',
      colors: ['#ff9a1f', '#d62f1c', '#ffd27a'], params: { thickness: 1.5, pool: 1.3, letters: 5 },
    },
    faulty: {
      about: 'A dying sign that buzzes and stutters constantly, spitting sparks and coming on slowly.',
      params: { flicker: 12, hum: 14, stagger: 1.8, bends: 3 },
    },
    cool: {
      about: 'A cool blue and white sign for a late-night diner: thin, steady tubes and a small pool of light.',
      colors: ['#4fd1ff', '#5a7bff', '#ffffff'], params: { thickness: 0.7, flicker: 2, hum: 1, pool: 0.8 },
    },
    script: {
      about: 'A tall cursive sign: two big looping letters on slim tubes.',
      params: { letters: 2, bends: 4, height: 1.6, thickness: 0.8 },
    },
    glowOnly: {
      about: 'Only the pool of light on the counter: the sign itself hangs in shadow, with no tubes or sparks.',
      parts: { tubes: { off: true }, filament: { off: true }, sparks: { off: true } },
    },
  },
  source: 'country/buzzing-tube-sign',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
