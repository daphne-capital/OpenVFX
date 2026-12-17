import { defineEffect, ease, fall, hash01, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { burst, ring } from '../../shapes/basic.ts';

type Params = 'sparks' | 'scrapeLength' | 'scrapeWidth' | 'curve' | 'ringSize' | 'sparkSpeed' | 'sparkLength' | 'spread';

const DURATION = 0.25;
// Extra room on ring quads so soft glow never clips at the quad edge.
const ROOM = 1.3;

/** Shared builder for normal and reduced-motion versions so both stay in step. */
function make(fx: Fx<Params>, calm: boolean): void {
  const streak = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.edge < 0.25;
  const playSeed = fx.rand.int(1e9);

  // Rising graze streak (intensity) lengthens the scrape and shifts roles from cool light/primary toward warm gold.
  const len = fx.p.scrapeLength * (0.72 + 0.28 * streak);
  const halfLen = len * 0.5;
  const w = fx.p.scrapeWidth * (0.85 + 0.15 * streak) * (flat ? 0.92 : 1);
  const curve = fx.p.curve;
  const speed = fx.p.sparkSpeed * (calm ? 0.55 : 1);
  const sLen = fx.p.sparkLength;

  const isHighStreak = streak >= 2.05;
  const isMidStreak = streak >= 1.35;
  const mainRole: Role = isMidStreak ? 'gold' : 'primary';
  const tailRole: Role = isHighStreak ? 'gold' : isMidStreak ? 'primary' : 'secondary';
  const scrapeColors: readonly Role[] = [tailRole, tailRole, mainRole];
  const coreColors: readonly Role[] = [mainRole, 'core', 'core'];
  const sparkColors: readonly Role[] = isHighStreak
    ? ['core', 'gold', 'secondary']
    : isMidStreak
      ? ['core', 'gold', 'primary']
      : ['core', 'primary', 'secondary'];
  const moteColors: readonly Role[] = isMidStreak ? ['core', 'gold', 'secondary'] : ['core', 'secondary', 'secondary'];

  // Grazing arc passing across the closest point (0, 0) along +x and curving gently away from the hitbox rim below.
  const scrapeY = (x: number): number => {
    const nx = x / Math.max(halfLen, 0.01);
    return -curve * nx * nx;
  };
  const scrapePath = (s: number): readonly [number, number] => {
    const x = lerp(-len * 0.42, len * 0.58, s);
    return [x, scrapeY(x)];
  };

  // ---- 1. Grazing scrape ribbon + hot inner filament sweeping fast along +x across the hitbox edge.
  // Width shrinks to 0 and tail closes on head before the final stepped frame so flat themes leave zero ghost.
  const head = ramp(0, 1, ease.outExpo);
  const tail = keys([0, 0], [0.16, 0], [0.88, 1], [1, 1]);
  const bodyWidth = keys([0, w * 0.85], [0.22, w], [0.84, 0], [1, 0]);
  const coreWidth = keys([0, w * 0.34], [0.2, w * 0.38], [0.76, 0], [1, 0]);

  fx.ribbon({
    name: 'scrape', dur: 0.195, path: scrapePath, head, tail,
    width: bodyWidth, taper: (s) => Math.sin(s * Math.PI) ** 0.55,
    color: scrapeColors, alpha: 1, glow: 0.6, segments: 20,
  });
  fx.ribbon({
    name: 'scrape', dur: 0.16, path: scrapePath, head,
    tail: keys([0, 0], [0.22, 0], [0.9, 1], [1, 1]),
    width: coreWidth, taper: (s) => Math.sin(s * Math.PI) ** 0.7,
    color: coreColors, alpha: 1, glow: 1, segments: 16,
  });

  // ---- 2. Tiny crisp blink ring right at the closest point (0, 0).
  // Stays wide enough to avoid turning into an all-ink hairline in toon, and vanishes cleanly early.
  const ringQuad = fx.p.ringSize * ROOM * (0.88 + 0.12 * streak);
  fx.shape(ring, {
    name: 'ring', dur: 0.12, size: ringQuad, color: tailRole, color2: mainRole,
    alpha: soft ? fall(0.3, ease.out) : 1, glow: soft ? 0.75 : 0.3,
    p: {
      radius: ramp(0.22 / ROOM, 0.85 / ROOM, ease.outCubic),
      width: flat
        ? keys([0, 0.25 / ROOM], [0.55, 0.16 / ROOM], [0.76, 0], [1, 0])
        : ramp(0.22 / ROOM, 0.06 / ROOM, ease.out),
      bloom: soft ? 0.9 : 0,
    },
  });

  // ---- 3. Pinpoint diagonal 4-point grazing contact glint (X-star) at the closest point (0, 0).
  const glintMax = Math.max(0.24, fx.p.ringSize * 0.9) * (0.88 + 0.12 * streak);
  fx.shape(burst, {
    name: 'glint', dur: 0.115,
    size: keys([0, glintMax * 0.5], [0.22, glintMax], [0.9, 0], [1, 0]),
    rot: Math.PI / 4, color: mainRole, color2: 'core', alpha: 1, glow: 1,
    p: { spikes: 4, sharp: 3.6, inner: 0.08, jitter: 0 },
  });

  // ---- 4. Razor-thin grazing sparks flicking forward and slightly outward (+x, +y) off the hitbox rim.
  // Latest spark ends by 0.20 s, before pixel's final 12 fps step (0.208 s), preventing any stray single-pixel dot.
  fx.sprites({
    name: 'sparks', sprite: 'spark', count: Math.round(fx.p.sparks * streak),
    emit: 0.04, life: [0.095, 0.16], from: { shape: 'point' },
    dir: 0.26, spread: calm ? fx.p.spread * 0.55 : fx.p.spread,
    speed: [speed * 0.5, speed], drag: 3.0, gravity: 3.6,
    size: [0.036, 0.062], aspect: [3.4 * sLen, 6.2 * sLen],
    sizeOver: keys([0, 0.72], [0.14, 1], [0.7, 0.65], [0.92, 0], [1, 0]),
    alphaOver: fall(0.32),
    color: sparkColors, glow: 0.85,
    each(p) {
      // Born directly along the curved grazing edge while preserving real speed, drag, gravity and wind.
      const s = hash01(playSeed, p.i, 19);
      const x0 = lerp(-len * 0.28, len * 0.3, s);
      p.x += x0;
      p.y += scrapeY(x0);
    },
  });

  // ---- 5. Fine glittering wake motes twinkling in the wake after the bullet passes.
  const moteCount = Math.max(4, Math.round(fx.p.sparks * 0.45 * streak));
  fx.sprites({
    name: 'motes', sprite: 'mote', at: 0.025, count: moteCount,
    emit: 0.04, life: [0.08, 0.135], from: { shape: 'point' },
    dir: 0.28, spread: 0.85, speed: [0.7, 2.2], drag: 2.6, gravity: -2.4,
    size: [0.032, 0.054],
    sizeOver: keys([0, 0.35], [0.22, 1], [0.66, 0.6], [0.86, 0], [1, 0]),
    alphaOver: fall(0.28),
    color: moteColors, glow: 0.75,
    each(p) {
      const s = hash01(playSeed + 71, p.i, 37);
      const x0 = lerp(-len * 0.08, len * 0.48, s);
      p.x += x0;
      p.y += scrapeY(x0) + 0.04;
    },
  });

  // ---- 6. Brief contact light and crisp high graze tick sound (no shake: near misses should not jolt the player).
  fx.light({
    name: 'light', dur: 0.14, pos: [0, 0], color: mainRole,
    intensity: ramp(0.9, 0, ease.out), radius: len * 1.4 + 1.0,
  });

  const tickPitch = Math.min(3.2, 2.1 + 0.28 * (streak - 1));
  fx.sound('pop', { at: 0, pitch: tickPitch, volume: 0.28 });
  fx.sound('sparkle', { at: 0.02, pitch: Math.min(3.2, 1.75 + 0.25 * (streak - 1)), volume: 0.24 });
}

export default defineEffect({
  id: 'energy.graze-sparks',
  title: 'Graze sparks',
  category: 'energy',
  kind: 'spray',
  objects: [],
  use: 'A bullet passes very close to the player without hitting; place it at the closest point on the hitbox edge, pointing along the bullet\'s travel (+x), and pass a rising graze streak as intensity.',
  find: {
    en: ['graze', 'graze sparks', 'near miss', 'bullet graze', 'close call', 'hull scrape', 'skim sparks', 'bullet hell'],
    zh: ['擦弹', '擦弹火花', '近身擦过', '擦伤火花', '弹幕擦弹', '险些命中'],
  },
  events: [],
  timing: 'once',
  duration: DURATION,
  extent: 1.15,
  // With scrapeLength 2.8, sparkSpeed 14, sparkLength 1.9 and ringSize 0.75 together, furthest reach from center is ~1.6 units.
  extentMax: 2.0,
  center: [0.42, 0.05],
  elemental: true,
  params: {
    sparks: { default: 14, min: 4, max: 32, about: 'How many bright grazing sparks flick off the hitbox edge.' },
    scrapeLength: { default: 1.5, min: 0.6, max: 2.8, about: 'Length of the grazing scrape streak along +x, in units.' },
    scrapeWidth: { default: 0.16, min: 0.06, max: 0.34, about: 'Thickness of the grazing scrape streak at its peak, in units.' },
    curve: { default: 0.16, min: 0, max: 0.42, about: 'How far the scrape bends around the hitbox edge, in units: 0 is straight, 0.42 hugs a round hull.' },
    ringSize: { default: 0.4, min: 0.18, max: 0.75, about: 'Radius of the tiny blink ring at the closest point, in units.' },
    sparkSpeed: { default: 8.5, min: 3.5, max: 14, about: 'Top speed of the grazing sparks along the bullet path, in units per second.' },
    sparkLength: { default: 1.0, min: 0.5, max: 1.9, about: 'How long each spark needle stretches: 0.5 short flecks, 1.9 razor needles.' },
    spread: { default: 0.45, min: 0.12, max: 1.2, about: 'Angular fan of the grazing sparks in radians: 0.12 a tight laser skim, 1.2 a wild spray.' },
  },
  variants: {
    streak: {
      about: 'A high graze streak: hot gold sparks and a long blazing scrape with a bright contact ring.',
      colors: ['#ffd447', '#ff8c1a', '#fff9d6'],
      params: { sparks: 26, scrapeLength: 2.4, scrapeWidth: 0.24, ringSize: 0.55, sparkLength: 1.5 },
      pitch: 1.35,
    },
    whisper: {
      about: 'A feather-light skim for dense bullet curtains: a sleek, compact flick with no blink ring or contact glint.',
      colors: ['#24e098', '#0c6b6b', '#e8fff6'],
      params: { sparks: 12, scrapeLength: 1.28, scrapeWidth: 0.14, curve: 0.12, sparkSpeed: 7.2, sparkLength: 1.05, spread: 0.32 },
      parts: { ring: { off: true }, glint: { off: true } },
      volume: 0.55,
    },
    plasma: {
      about: 'An electric energy skim: crackling magenta-violet plasma ribbon hugging a curved hull with diamond motes.',
      colors: ['#ff38c8', '#7d2cff', '#ffe0ff'],
      shapes: { mote: 'diamond' },
      jitter: 0.45,
      params: { curve: 0.36, scrapeWidth: 0.24, spread: 0.75, sparks: 20 },
    },
    razor: {
      about: 'A razor-straight bullet skim: zero curve, needle-long sparks tightly aligned along the flight path.',
      colors: ['#4df7ff', '#0a6cff', '#ffffff'],
      params: { curve: 0, scrapeLength: 2.2, scrapeWidth: 0.09, sparkLength: 1.85, spread: 0.15, sparkSpeed: 13 },
      parts: { motes: { off: true } },
    },
    concreteCrawl: {
      about: 'Short amber sparks creep along a straight concrete lip and leave fine gray grit behind.',
      colors: ['#ffad36', '#d34912', '#fff3bf'],
      speed: 0.22,
      glow: 0.65,
      params: { curve: 0, scrapeLength: 1.85, scrapeWidth: 0.14, sparks: 15, sparkLength: 0.52, sparkSpeed: 4.8, spread: 0.18 },
      parts: {
        ring: { off: true }, glint: { off: true }, light: { off: true },
        sparks: { stretch: [1, 0.65] },
        scrape: { colors: ['#88857f', '#545355', '#c6c3ba'] },
        motes: { colors: ['#a19c93', '#76726d', '#ded8c9'] },
      },
    },
    heavy: {
      about: 'A heavy near miss from a huge shell: a thick curved arc, large blink ring and wide shower of slow sparks.',
      colors: ['#ff6a2b', '#9e1c0a', '#ffe380'],
      speed: 0.75,
      params: { scrapeLength: 2.0, scrapeWidth: 0.32, curve: 0.32, ringSize: 0.7, sparks: 28, spread: 1.05 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
