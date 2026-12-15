import { bump, defineEffect, ease, fade, fall, keys } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { arrowShaft, climbingFlame } from '../../shapes/ambient-hindu-epics.ts';

type Params = 'kindleSpeed' | 'emberCount' | 'trailLength' | 'syllables' | 'flameHeight' | 'tongues' | 'flicker' | 'emberRise';

const DURATION = 2.6;
// The arrow's point and tail in units (as in the shapes), and the quad's half-width.
const TIP = 1.45;
const TAIL = -1.5;
const W = 1.8;
// The flame's quad is taller than the arrow's and lifted so its flames have room above the shaft.
const FLAME_H = 1.5;
const FLAME_UP = 0.5;
// The flame catches at the point at this time, burns until it starts to die, and is out by END.
const CATCH = 0.15;
const DIE = 2.0;
const END = 2.35;

/** Both versions share one builder; `calm` is the reduced-motion one: the same flame, held steady, with few embers. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const syll = Math.round(fx.p.syllables);
  const length = TIP - TAIL;
  // Time the climb takes: one chanted syllable after another, each a quick jump and a pause.
  const climb = 1 / fx.p.kindleSpeed;
  const stepT = climb / syll;
  const at = (k: number): number => CATCH + k * stepT;
  /** Share of the shaft lit at time t: it jumps at each syllable and rests until the next. */
  const lit = (t: number): number => {
    if (t < CATCH) return 0;
    const k = Math.min(syll - 1, Math.floor((t - CATCH) / stepT));
    const into = (t - at(k)) / (0.4 * stepT);
    return (fx.p.trailLength * (k + ease.outCubic(Math.min(1, Math.max(0, into))))) / syll + 0.02;
  };
  const reach = (k: number): number => lit(at(k) + 0.4 * stepT);
  const grow = fx.p.flameHeight * 0.4;
  // The flame swells as it catches and shrinks out near the end.
  const height = (t: number): number => grow * ease.outCubic(Math.min(1, Math.max(0, (t - CATCH) / 0.2))) * (1 - ease.in(Math.min(1, Math.max(0, (t - DIE) / (END - DIE)))));
  // The wood is the second colour, the head and fletching take the accent and main colours of the flame.
  const wood: Role = 'secondary';

  fx.shape(arrowShaft, {
    name: 'arrow', size: [W, 0.4], color: wood, color2: 'accent', color3: 'primary', glow: 0, p: { base: 0 },
    // It is gone with the last of the flame, drawn thinner (flat themes) or fainter, never held to the last frame.
    alpha: fall(0.88, ease.in),
  });

  // The cool flame climbing the shaft.
  fx.shape(climbingFlame, {
    name: 'flame', size: [W, FLAME_H], pos: [0, FLAME_UP], color: 'primary', color2: 'core', color3: 'accent', glow: 0.7, alpha: fall(0.9, ease.in),
    p: {
      base: FLAME_UP, front: (u: number): number => lit(u * DURATION), height: (u: number): number => height(u * DURATION),
      tongues: Math.round(fx.p.tongues), flick: calm ? 0.3 : fx.p.flicker,
    },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'glow', pos: (u: number): [number, number] => [TIP - (lit(u * DURATION) * length) / 2, 0.2], size: (u: number): number => 0.5 + 0.9 * lit(u * DURATION) * fx.p.flameHeight * 0.9,
      color: 'primary', color2: 'core', glow: 1,
      alpha: (u: number): number => 0.35 * Math.min(1, height(u * DURATION) / Math.max(0.01, grow)) * Math.min(1, lit(u * DURATION) * 6), p: { power: 1.5 },
    });
  }

  // A burst of sparks off the flame's front as each syllable lands.
  for (let k = 0; k < syll; k += 1) {
    const x = TIP - reach(k) * length;
    fx.sprites({
      name: 'syllables', sprite: 'flare', at: at(k) + 0.04, count: (calm ? 2 : 3) * n, emit: 0.05, life: [0.3, 0.45],
      from: { shape: 'point', at: [x, 0.12] }, dir: Math.PI / 2, spread: 0.9, speed: [0.8, 1.6], drag: 2.2, size: [0.08, 0.14],
      sizeOver: bump(0.3), spin: calm ? 0 : [-4, 4], color: ['core', 'accent'], glow: 1,
    });
    fx.sound('sparkle', { at: at(k) + 0.02, volume: 0.25 });
  }

  // Embers rise off the lit part of the shaft, from the point back to the front, the longer the more of the shaft burns.
  const rise = fx.p.emberRise;
  const perSecond = (fx.p.emberCount * n * (calm ? 0.4 : 1)) / (DIE - CATCH);
  for (let k = 0; k < syll; k += 1) {
    const start = at(k);
    const stop = k === syll - 1 ? DIE : at(k + 1);
    const x = TIP - reach(k) * length;
    fx.sprites({
      name: 'embers', sprite: 'mote', at: start, count: perSecond * (stop - start), emit: stop - start, life: [0.35, 0.6],
      from: { shape: 'line', from: [x, 0.08], to: [TIP - 0.1, 0.08] }, dir: Math.PI / 2, spread: 0.7, speed: [0.5 * rise, 1.4 * rise], drag: 0.8,
      gravity: -1.2 * rise, size: [0.035, 0.07], sizeOver: pix ? keys([0, 0.6], [0.4, 1], [1, 0]) : keys([0, 0.6], [0.3, 1], [1, 0.2]),
      alphaOver: pix ? undefined : fade(0.1, 0.5), wobble: { amp: 0.06, freq: 2.5 }, color: ['core', 'primary', 'accent'], glow: 1,
    });
  }
  // A last gout of embers as the flame gutters out.
  fx.sprites({
    name: 'embers', sprite: 'mote', at: DIE, count: 8 * n * (fx.p.emberCount > 0 ? 1 : 0), emit: 0.2, life: [0.25, 0.4],
    from: { shape: 'line', from: [TIP - lit(DIE) * length, 0.08], to: [TIP - 0.1, 0.08] }, dir: Math.PI / 2, spread: 0.7, speed: [0.5, 1.2],
    drag: 1, gravity: -0.6, size: [0.035, 0.06], sizeOver: fall(0.3), color: ['core', 'primary'], glow: 1,
  });

  fx.light({
    name: 'light', pos: [0.6, 0.2], color: 'primary', intensity: (u: number): number => 1.4 * Math.min(1, height(u * DURATION) / Math.max(0.01, grow)), radius: 3,
  });
  fx.sound('rise', { volume: 0.4 });
  if (!calm) fx.feel({ shake: 0.01 });
}

export default defineEffect({
  id: 'ambient.hindu-epics',
  title: 'Invocation arrow',
  category: 'ambient',
  use: 'A wooden arrow is enchanted by a spoken invocation: a cool flame catches at its point and climbs the shaft one syllable at a time. Play it at the arrow\'s middle, the point toward +x, before it is shot.',
  find: {
    en: ['invocation', 'flaming arrow', 'enchanted arrow', 'blue flame', 'arrow ignite', 'chant', 'mantra', 'divine weapon', 'arrow of fire', 'ramayana'],
    zh: ['咒语', '火箭', '附魔箭', '蓝色火焰', '点燃箭', '吟诵', '神箭'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: DURATION,
  extent: 2.1,
  center: [0, 0.3],
  params: {
    kindleSpeed: { default: 1, min: 0.6, max: 2.5, about: 'How fast the flame climbs the shaft: 2.5 reaches the tail in under half a second, 0.6 takes about a second and a half.' },
    emberCount: { default: 26, min: 0, max: 60, about: 'Embers rising off the burning shaft; 0 for none.' },
    trailLength: { default: 0.85, min: 0.3, max: 1, about: 'How far down the shaft the flame climbs, from the point toward the tail: 1 burns the whole shaft.' },
    syllables: { default: 5, min: 3, max: 8, about: 'Steps the climb is made in, one chanted syllable each, with a spark burst at every step. Rounded to a whole number.' },
    flameHeight: { default: 1, min: 0.5, max: 1.8, about: 'How tall the flame tongues stand over the shaft.' },
    tongues: { default: 5, min: 2, max: 9, about: 'How many flame tongues stand along the shaft. Rounded to a whole number.' },
    flicker: { default: 1, min: 0, max: 2, about: 'How fast the flame dances; 0 holds the tongues still.' },
    emberRise: { default: 1, min: 0.5, max: 2, about: 'How fast and how high the embers climb.' },
  },
  variants: {
    ember: {
      about: 'A hot orange flame on dark wood with gold tips, for a fire weapon rather than a divine one.',
      colors: ['#ff7a18', '#6b3f1d', '#ffd23c', '#fff3c4'], params: { flameHeight: 1.3, emberCount: 40, flicker: 1.4 },
    },
    divine: {
      about: 'A white-gold blessing: a tall, slow flame climbing in eight steps in a shower of embers.',
      colors: ['#ffd54a', '#7a5a2a', '#ffffff', '#fff7d6'], params: { syllables: 8, kindleSpeed: 0.7, emberCount: 50, tongues: 7, trailLength: 1 },
    },
    swift: {
      about: 'A quick three-beat ignition that races up the whole shaft, for a fast spell.',
      params: { kindleSpeed: 2.4, syllables: 3, trailLength: 1, flicker: 1.6, emberCount: 14 },
    },
    whisper: {
      about: 'A small, calm flame creeping a short way down the arrow with only a few embers, for a quiet charm.',
      params: { trailLength: 0.4, flameHeight: 0.6, emberCount: 6, kindleSpeed: 0.7, flicker: 0.5 }, volume: 0.6, shake: 0,
      parts: { syllables: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
