import { defineEffect, ease, keys, pulse } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { facet } from '../../shapes/ambient-facet.ts';

/** One turn of the head, then it holds as one face. 6 s is a whole number of drawings in toon (15 a second) and pixel (12). */
const PERIOD = 6;
/** Seconds the ending takes: the planes close up and shrink away. */
const RELEASE = 0.9;
/** The head in the quad's own units (-1..1): half-width and half-height of the ellipse. */
const RX = 0.6;
const RY = 0.88;
/** How far the quad reaches from the head's middle, in units, at size 1. The head is then 0.9 wide and 1.32 tall each way. */
const REACH = 1.5;
/** Roles the planes are painted with in turn. */
const FACES: readonly Role[] = ['primary', 'secondary', 'accent'];

export default defineEffect({
  id: 'ambient.cubism',
  title: 'Turning head planes',
  category: 'ambient',
  use: 'A portrait comes alive in the Cubist manner: a head built of flat planes turns, showing profile, front and three-quarter at once, then locks into one face. Play it behind a character card, a dialogue portrait or a gallery scene.',
  find: {
    en: ['cubism', 'cubist head', 'turning head', 'faceted face', 'planes', 'picasso style', 'fractured portrait', 'futurism', 'portrait turn', 'multiple viewpoints'],
    zh: ['立体主义', '转头', '面部平面', '破碎肖像', '多视角', '未来主义', '分面'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.4,
  extent: 2.4,
  extentMax: 5.2,
  source: 'cubism/turning-head-planes',
  params: {
    planes: { default: 6, min: 3, max: 9, about: 'Plane count: how many flat planes the head is cut into. Rounded to a whole number.' },
    turn: { default: 0.8, min: 0.2, max: 1.4, about: 'How far the planes slide apart at the height of the turn, as a share of the head\'s width.' },
    pace: { default: 0.55, min: 0.25, max: 0.85, about: 'Turn rate: the share of each cycle the head spends turning; low is a quick flick and a long hold, high a slow, continuous turn.' },
    sharp: { default: 0.04, min: 0.01, max: 0.1, about: 'Contour sharpness: the thickness of the lines that draw each plane\'s edge and the nose, in units; thin is a crisp etching, thick a heavy woodcut.' },
    size: { default: 1, min: 0.6, max: 1.5, about: 'Size of the head; 1 is about 2.6 units tall.' },
    shards: { default: 10, min: 0, max: 30, about: 'Chips shed from the planes as they slide; 0 for none.' },
    skew: { default: 0.35, min: 0, max: 1, about: 'How steeply the planes lean along the line of the nose, and slide along it as they move; 0 leaves them upright.' },
    stagger: { default: 0.5, min: 0, max: 1, about: 'How late each plane starts after the one before it: 0 slides them all as one, 1 one after another.' },
  },
  variants: {
    mask: {
      about: 'A mask carved from only three broad planes, turning slowly with heavy contours.',
      params: { planes: 3, pace: 0.8, sharp: 0.09, turn: 1.1 },
    },
    shattered: {
      about: 'A shattered portrait: nine thin planes flung wide, shedding chips, in cold glass colours.',
      colors: ['#7fd8ff', '#3a5cff', '#d9f4ff', '#ffffff'], params: { planes: 9, turn: 1.4, shards: 30, sharp: 0.02, stagger: 1 },
    },
    bronze: {
      about: 'A bronze bust: warm metal planes with a small, steady turn and no chips.',
      colors: ['#c98a3c', '#6e4217', '#f2cf8a', '#ffe9b8'], params: { turn: 0.35, pace: 0.4, shards: 0, skew: 0.15 }, parts: { glow: { off: true } },
    },
    futurist: {
      about: 'A Futurist head caught in motion: sharply slanted planes that rush far across and leave a trail of chips.',
      params: { skew: 1, turn: 1.4, stagger: 0.9, shards: 24, pace: 0.4 }, speed: 1.4,
    },
  },
  build(fx) {
    const n = Math.max(3, Math.round(fx.p.planes));
    const Q = REACH * fx.p.size;
    const { turn, pace, sharp, skew, stagger } = fx.p;
    const soft = fx.look.edge > 0.2;
    const chunk = fx.look.chunk;
    const pix = fx.look.theme.pixel > 0;
    const D = fx.duration;
    const slant = 0.1 + 0.5 * skew;
    const ending = { size: keys([0, 1], [0.6, 0]), alpha: keys([0, 1], [0.7, 0]) };
    const breathe = pulse(1);

    /** Where plane i is, as -1 (the left plane) to 1 (the right): the outer planes slide further. */
    const rank = (i: number): number => (n === 1 ? 0 : (2 * i) / (n - 1) - 1);
    /** The share of the turn plane i has done at the share u of the cycle: it starts late by `stagger` and slides out and back. */
    const span = (i: number) => {
      const a = 0.12 + stagger * 0.22 * (i / (n - 1));
      return { a, b: a + 0.55 * pace };
    };
    const slide = (i: number) => {
      const { a, b } = span(i);
      return (u: number): number => (u <= a || u >= b ? 0 : Math.sin(Math.PI * ease.smooth((u - a) / (b - a))) ** 1.2);
    };
    // How far plane i moves along the yard at the height of the turn, and how far up the line of the nose as it does.
    const reach = (i: number): number => turn * Q * 0.9 * (0.4 + 0.6 * rank(i));
    const moveX = (i: number) => { const s = slide(i); return (u: number): number => reach(i) * s(u); };
    const moveY = (i: number) => { const s = slide(i); return (u: number): number => reach(i) * 0.5 * skew * s(u); };

    // Edges of band i at the head's middle, in uv.
    const edge = (k: number): number => -RX + (2 * RX * k) / n;
    /** The two ends of the line a band edge makes across the head, in effect units, or null when it misses the head. */
    const edgeEnds = (k: number): [number, number][] | null => {
      const ex = edge(k);
      const a = slant * slant / (RX * RX) + 1 / (RY * RY);
      const b = (2 * ex * slant) / (RX * RX);
      const c = (ex * ex) / (RX * RX) - 1;
      const disc = b * b - 4 * a * c;
      if (disc <= 0) return null;
      const r = Math.sqrt(disc);
      return [(-b - r) / (2 * a), (-b + r) / (2 * a)].map((y): [number, number] => [(ex + slant * y) * Q, y * Q]) as [number, number][];
    };

    // The glow behind the head, in soft themes, swelling as it turns.
    if (soft) {
      fx.shape(glow, {
        name: 'glow', size: [Q * 1.1, Q * 1.15], color: 'secondary', color2: 'primary', glow: 1,
        alpha: (u) => 0.16 + 0.12 * breathe(u), p: { power: 1.7 }, close: ending,
      });
    }

    // The planes. Flat and solid in every theme; each is a band of the head in its own colour, sliding along the nose line.
    for (let i = 0; i < n; i += 1) {
      const x = moveX(i);
      const y = moveY(i);
      fx.shape(facet, {
        name: 'planes', pos: (u) => [x(u), y(u)], size: Q, color: FACES[i % FACES.length] ?? 'primary', color2: 'core', glow: 0.5, alpha: 1,
        p: { x0: i === 0 ? -9 : edge(i) - 0.004, x1: i === n - 1 ? 9 : edge(i + 1) + 0.004, slant, rx: RX, ry: RY, light: 0.12 + 0.3 * ((i * 5) % 7) / 6 }, close: ending,
      });
    }

    // Contours: each plane's two sides and the line of the nose, drawn in the hot colour so they ride the planes.
    const line = sharp * Math.sqrt(chunk);
    for (let i = 0; i < n; i += 1) {
      for (const k of [i, i + 1]) {
        const ends = (i === 0 && k === 0) || (i === n - 1 && k === n) ? null : edgeEnds(k);
        if (ends !== null) {
          const [p0, p1] = ends as [[number, number], [number, number]];
          const x = moveX(i);
          const y = moveY(i);
          fx.ribbon({
            name: 'contours', path: (s, u) => [p0[0] + (p1[0] - p0[0]) * s + x(u), p0[1] + (p1[1] - p0[1]) * s + y(u)], head: 1, tail: 0,
            width: line, taper: () => 1, color: 'core', alpha: 1, glow: 0.5, segments: 2, close: ending,
          });
        }
      }
    }
    // The nose: a hooked line down the middle plane, from the brow to the tip.
    const mid = Math.floor(n / 2);
    const nx = (edge(mid) + edge(mid + 1)) / 2;
    const nose: readonly [number, number][] = [[nx, 0.62], [nx + 0.03, 0.2], [nx + 0.17, -0.1], [nx + 0.02, -0.17]];
    fx.ribbon({
      name: 'nose', path: (s, u) => {
        const f = Math.min(2.999, s * 3);
        const k = Math.floor(f);
        const a = nose[k] ?? [0, 0];
        const b = nose[k + 1] ?? a;
        const t = f - k;
        return [(a[0] + (b[0] - a[0]) * t) * Q + moveX(mid)(u), (a[1] + (b[1] - a[1]) * t) * Q + moveY(mid)(u)];
      }, head: 1, tail: 0, width: line * 2, taper: () => 1, color: 'core', alpha: 1, glow: 0.7, segments: 12, close: ending,
    });

    // The mouth: a short line across the middle plane, below the nose.
    fx.ribbon({
      name: 'mouth', path: (s, u) => [(nx - 0.16 + 0.34 * s) * Q + moveX(mid)(u), -0.42 * Q + 0.05 * Q * Math.sin(Math.PI * s) + moveY(mid)(u)], head: 1, tail: 0,
      width: line * 1.6, taper: () => 1, color: 'accent', alpha: 1, glow: 0.5, segments: 6, close: ending,
    });

    // The eyes: a ring on three of the planes, so the face looks three ways at once.
    const seen = [Math.round(n * 0.18), mid, Math.min(n - 1, Math.round(n * 0.82))].filter((v, k, all) => all.indexOf(v) === k);
    const rise = [0.36, 0.26, 0.31];
    for (const [at, i] of seen.entries()) {
      const cx = (edge(i) + edge(i + 1)) / 2;
      const x = moveX(i);
      const y = moveY(i);
      fx.shape(ring, {
        name: 'eyes', pos: (u) => [cx * Q + x(u), (rise[at] ?? 0.3) * Q + y(u)], size: (at === 1 ? 0.2 : 0.16) * Q * Math.sqrt(chunk), color: 'core', color2: 'accent', glow: 0.8,
        p: { radius: 0.45, width: 0.24, bloom: 0.4 }, close: ending,
      });
    }

    // Chips shed from the planes as they slide: they fall.
    const start = span(0).a * D;
    const length = (span(n - 1).b - span(0).a) * D;
    fx.sprites({
      name: 'shards', sprite: 'shard', count: fx.p.shards * fx.intensity, at: start, emit: length * 0.8, life: [0.5, 1.2],
      from: { shape: 'box', w: RX * Q * 1.2, h: RY * Q * 1.1 }, speed: [0.3, 1.2], drag: 1.5, gravity: 1.1,
      size: pix ? [0.07, 0.12] : [0.05, 0.11], sizeOver: keys([0, 0.4], [0.15, 1], [0.7, 0.9], [1, 0]), rot: [0, 6.28],
      color: ['primary', 'secondary', 'accent', 'core'], glow: 0.6, close: { size: keys([0, 1], [0.4, 0]) },
    });

    fx.sound('sweep', { at: start, volume: 0.3, pitch: 0.9 });
    fx.sound('pop', { at: span(n - 1).b * D, volume: 0.3, pitch: 1.2 });
  },
});
