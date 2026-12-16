import { defineEffect, ease, fall } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { dholHead, dholRipples } from '../../shapes/ambient-punjabi.ts';

type Params = 'power' | 'tension' | 'spread' | 'drumSize' | 'laces' | 'rings' | 'decay' | 'beats' | 'sparks';

/** One bar of the rhythm. 2 s is a whole number of frames at both 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 2;
const RELEASE = 0.5;
/** When each strike lands in the bar, how hard it is struck compared with the first, and where on the skin (shares of the radius). */
const HITS: readonly { at: number; weight: number; spot: readonly [number, number] }[] = [
  { at: 0, weight: 1, spot: [0.12, 0.2] },
  { at: 0.75, weight: 0.85, spot: [-0.26, -0.14] },
  { at: 1.35, weight: 0.75, spot: [0.22, -0.24] },
  { at: 0.35, weight: 0.6, spot: [-0.14, 0.28] },
];
/** The drumhead's own radius inside its quad. The rest holds the laces. */
const HEAD = 0.74;

/** Both versions share one builder; `calm` is the reduced-motion one: the rings still spread but the skin holds still and nothing is thrown. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.drumSize;
  const quad = R / HEAD;
  const beats = Math.round(fx.p.beats);
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const k = fx.intensity;
  // How hard the player is playing, live: the game sets it with handle.set('power', n) as its drummer plays harder or softer.
  const power = (): number => fx.input('power', fx.p.power);

  // The skin gives a little under each strike, a quick dip that rebounds.
  const dip = (u: number): number => {
    const t = u * PERIOD;
    let sum = 0;
    for (let i = 0; i < beats; i += 1) {
      const h = HITS[i]!;
      const age = (t - h.at + PERIOD) % PERIOD;
      sum += h.weight * Math.exp(-age / 0.1) * (1 - Math.exp(-age / 0.012));
    }
    return Math.min(1.2, sum) * Math.min(1.2, power());
  };
  const skinSize = calm ? quad : (u: number): number => quad * (1 - 0.03 * dip(u));
  // Soft themes fade a layer out when stopped; flat ones have no see-through paint, so it shrinks shut before release ends.
  const closing = flat
    ? { size: (u: number): number => (u >= 0.55 ? 0 : 1 - ease.in(u / 0.55)) }
    : { alpha: (u: number): number => (u >= 0.78 ? 0 : 1 - ease.out(u / 0.78)) };

  fx.shape(dholHead, {
    name: 'skin', size: skinSize, color: 'secondary', color2: 'accent', color3: 'primary', glow: 0.45, close: closing,
    p: {
      radius: HEAD, hoop: 0.066 * chunk, lace: 0.18, laces: Math.round(fx.p.laces), slant: 0.35 + 0.35 * fx.p.tension,
      fill: 0.45, line: 0.034 * chunk,
    },
  });
  fx.shape(dholRipples, {
    name: 'ripples', size: quad, color: 'primary', color2: 'core', color3: 'accent', glow: 1, close: closing,
    p: {
      radius: HEAD, power, speed: fx.p.tension, spread: fx.p.spread, decay: fx.p.decay, rings: Math.round(fx.p.rings), beats, period: PERIOD,
    },
  });

  // ---- sparks thrown off the skin where each stick lands
  for (let i = 0; i < beats; i += 1) {
    const h = HITS[i]!;
    if (!calm) {
      fx.sprites({
        name: 'sparks', at: h.at, sprite: 'spark', count: fx.p.sparks * h.weight * k, emit: 0.02, life: [0.2, 0.42],
        from: { shape: 'disc', r: 0.1 * R, at: [h.spot[0] * R, h.spot[1] * R] }, speed: [0.8 * h.weight + 0.4, 2.2 * h.weight + 0.6], drag: 3.5,
        size: [0.055, 0.11], aspect: [1.5, 3], sizeOver: fall(0.3), color: ['core', 'primary', 'accent'], glow: 1,
        close: { size: (u: number): number => (u >= 0.33 ? 0 : 1 - u * 3) },
      });
    }
    fx.sound('hit', { at: h.at, volume: 0.25 + 0.4 * h.weight });
  }
  if (!calm) fx.feel({ shake: 0.03 });
}

export default defineEffect({
  id: 'ambient.punjabi',
  title: 'Dhol head ripple',
  category: 'ambient',
  kind: 'rings',
  objects: ['skin'],
  use: 'A dhol drum being played, seen from above: every stick strike sends a bright ring across the skin. Place it on the drum and set its power live with handle.set.',
  find: {
    en: ['dhol', 'drum', 'drumhead', 'drum hit', 'ripple', 'bhangra', 'vaisakhi', 'beat', 'rhythm', 'percussion'],
    zh: ['手鼓', '鼓面', '鼓点', '涟漪', '节奏', '旁遮普', '打击乐'],
  },
  events: ['ambient.dust'],
  source: 'punjabi/dhol-head-ripple',
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  extent: 1.9,
  extentMax: 3.4,
  params: {
    power: { default: 1, min: 0.3, max: 1.5, about: 'How hard the sticks strike: soft taps make small rings that stay near the rim, hard ones cross the whole skin. The game can drive this live with handle.set("power", n).' },
    tension: { default: 1, min: 0.5, max: 2, about: 'How tight the skin is: a tight skin sends rings out fast and its laces lean steeply; a loose one is slow and sagging.' },
    spread: { default: 1, min: 0.5, max: 1.3, about: 'How far a ring travels across the skin, as a share of the drum radius at full power.' },
    drumSize: { default: 1.1, min: 0.8, max: 1.6, about: 'Radius of the drumhead in units.' },
    laces: { default: 16, min: 8, max: 28, about: 'Stitches of lacing round the rim. Rounded to a whole number.' },
    rings: { default: 2, min: 1, max: 3, about: 'Rings each strike sends out, one inside the other. Rounded to a whole number.' },
    decay: { default: 0.45, min: 0.2, max: 0.9, about: 'Seconds a ring takes to fade away, as the sound of the drum does.' },
    beats: { default: 3, min: 1, max: 4, about: 'Strikes in each two-second bar: 1 a single stroke, 4 the full rhythm. Rounded to a whole number.' },
    sparks: { default: 6, min: 0, max: 16, about: 'Sparks thrown off the skin by a full-strength strike; 0 for none.' },
  },
  variants: {
    bass: {
      about: 'A big bass head: a wide skin, slow rings that ring on, and only two heavy strokes a bar.',
      params: { drumSize: 1.6, tension: 0.6, decay: 0.85, beats: 2, power: 1.3 }, volume: 1.2, pitch: 0.8,
    },
    festival: {
      about: 'A festival bar: the full four-stroke rhythm in saffron and crimson, with a shower of sparks.',
      colors: ['#ff9f1c', '#c1121f', '#ffd166', '#fff3b0'], params: { beats: 4, sparks: 14, rings: 3, laces: 22 },
    },
    tabla: {
      about: 'A small, tight head: quick single rings that die fast, with no sparks.',
      params: { drumSize: 0.85, tension: 2, decay: 0.25, rings: 1, laces: 12, sparks: 0 }, speed: 1.2,
    },
    whisper: {
      about: 'Soft brush-taps: tiny rings that stay near the rim and no sparks.',
      params: { power: 0.35, spread: 0.6, sparks: 0 }, volume: 0.5,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
