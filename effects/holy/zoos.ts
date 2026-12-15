import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx, Pen, RngLike, SimIo } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { bucketRow, spillRings } from '../../shapes/holy-buckets.ts';

type Params = 'bucketCount' | 'spillWidth' | 'rippleSpeed' | 'beat' | 'bucketSize' | 'tip' | 'feed' | 'dawn';

const DURATION = 3.6;
/** Seconds before the first bucket is lifted, how long one tips, holds, and rights itself. */
const LEAD = 0.3;
const RISE = 0.22;
const HOLD = 0.28;
const RETURN = 0.35;
/** Seconds from the start of a tip to the spill reaching the ground. */
const FALL = 0.3;
/** Most feed pieces thrown from one bucket. */
const MOST = 24;

interface Bit {
  /** Fixed random numbers: when in the pour it leaves, how hard and how high it is thrown. */
  at: number;
  fast: number;
  up: number;
  kind: number;
}

function build(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const n = Math.max(2, Math.round(p.bucketCount));
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;
  const bs = 1.25 * p.bucketSize;
  const gap = 0.8 * bs + 0.7 * p.spillWidth;
  const reach = 0.9 * p.spillWidth;
  const life = Math.min(1.2, Math.max(0.3, reach / p.rippleSpeed));
  // Every bucket tips in turn, spaced so the last ring has faded and the last bucket is upright before the end.
  const beat = Math.min(p.beat, (DURATION - 0.2 - LEAD - FALL - life - 0.1) / (n - 1), (DURATION - 0.35 - LEAD - RISE - HOLD - RETURN) / (n - 1));
  const ts = (k: number): number => LEAD + k * beat;
  const top = (calm ? 1.45 : 2) * p.tip;
  const wide = (n - 1) * gap;
  const reachX = wide / 2 + bs + 0.5;
  const off = 0.55 * bs + 0.3 * p.spillWidth;

  // How far bucket k is tipped at time t, in radians, clockwise; and whether it has been emptied.
  const tipAt = (k: number, t: number): number => {
    const s = ts(k);
    if (t < s) return 0;
    if (t < s + RISE) return top * ease.outCubic((t - s) / RISE);
    if (t < s + RISE + HOLD) return top;
    const r = (t - s - RISE - HOLD) / RETURN;
    return r < 1 ? top * (1 - ease.inOut(r)) : 0;
  };
  const emptied = (k: number, t: number): boolean => t >= ts(k) + RISE + HOLD;
  // The shape's number for a bucket: its angle, negative once it has been emptied.
  const tilt = (k: number) => (u: number): number => {
    if (k >= n) return 0;
    const t = u * DURATION;
    const a = tipAt(k, t);
    return emptied(k, t) ? -(a + 0.0001) : a;
  };
  const standing = (u: number): number => {
    const t = u * DURATION;
    return bs * ease.outBack(clamp01(t / 0.25)) * ease.smooth(clamp01((DURATION - t) / 0.3));
  };

  // ---- the dawn behind the row: a sun coming up over the yard, and a warm haze along the horizon
  if (p.dawn > 0) {
    fx.shape(disc, {
      name: 'dawn', pos: (u) => [0, 1.4 + 1.0 * ease.out(clamp01(u * 2.2))], size: (u) => 0.95 * p.dawn ** 0.5 * ease.smooth(clamp01((DURATION - u * DURATION) / 0.4)),
      color: 'primary', color2: 'core', glow: 0.9, alpha: soft ? 0.7 : 1, p: { radius: 0.72, hole: -1, bloom: 0.6 },
    });
    if (soft) {
      fx.shape(glow, {
        name: 'dawn', pos: [0, 1.6], size: [wide / 2 + 1.8, 2.4], color: 'accent', color2: 'core', glow: 1,
        alpha: (u) => 0.4 * Math.min(1, p.dawn) * ease.smooth(clamp01(u * 4)) * ease.smooth(clamp01((1 - u) * 6)), p: { power: 1.6 },
      });
    }
    fx.light({ name: 'dawn', color: 'primary', intensity: keys([0, 0], [0.2, 0.8], [0.85, 0.8], [1, 0]), radius: 7, pos: [0, 1.2] });
  }

  // ---- the rings each spill leaves on the ground
  const rings: Record<string, (u: number) => number> = {};
  for (let k = 0; k < 8; k += 1) {
    rings['r' + k] = (u) => {
      if (k >= n) return -1;
      const r = (u * DURATION - ts(k) - FALL) / life;
      return r >= 0 && r <= 1 ? r : -1;
    };
  }
  fx.shape(spillRings, {
    name: 'ripples', space: 'ground', pos: [0, 0], size: [reachX + reach, reach + 0.4], color: 'core', color2: 'primary', glow: 0.5,
    alpha: keys([0, 1], [0.985, 1], [1, 0]), p: { n, gap, off, reach, ...rings },
  });

  // ---- the buckets: one quad for each coat, holding every third bucket of the row
  const height = 0.7 * bs * 1.3 + bs * 1.6;
  const coats = ['accent', 'secondary', 'primary'] as const;
  const fills = ['secondary', 'accent', 'primary'] as const;
  for (let m = 0; m < Math.min(3, n); m += 1) {
    const lean = (j: number) => (m + 3 * j < n ? tilt(m + 3 * j) : () => 0);
    fx.shape(bucketRow, {
      name: 'buckets', pos: [0, height / 2 - 0.2], size: [reachX, height / 2], color: coats[m] ?? 'secondary', color2: 'core', color3: fills[m] ?? 'accent', glow: 0.3,
      alpha: keys([0, 1], [0.985, 1], [1, 0]),
      p: { n, m, gap, bs: standing, ground: -(height / 2 - 0.2), t0: lean(0), t1: lean(1), t2: lean(2) },
    });
  }

  // ---- the feed itself: fish, greens and crumbs thrown from each bucket's lip as it tips
  if (p.feed > 0) {
    fx.sim<Bit[][]>({
      name: 'feed',
      init: (rng: RngLike) => Array.from({ length: 8 }, () => Array.from({ length: MOST }, () => ({ at: rng.next(), fast: rng.next(), up: rng.next(), kind: rng.int(3) }))),
      step: () => {},
      draw: (bits, pen, lt, io) => drawFeed(bits, pen, lt, io),
    });
  }
  function drawFeed(bits: Bit[][], pen: Pen, lt: number, io: SimIo): void {
    const each = Math.min(MOST, Math.round(10 * p.feed * io.density * Math.sqrt(io.intensity)));
    const g = 9 * io.gravity;
    const floorY = io.floor ? io.floor.y : 0.02;
    for (let k = 0; k < n; k += 1) {
      const row = bits[k] ?? [];
      const pourFrom = ts(k) + 0.12;
      for (let i = 0; i < each; i += 1) {
        const b = row[i];
        const born = b ? pourFrom + b.at * (RISE + HOLD - 0.1) : 0;
        const tau = lt - born;
        if (b && tau >= 0 && tau <= 1.6) {
          // The lip's place and direction at the moment it left.
          const a = Math.max(0.3, tipAt(k, born));
          const px = (k - (n - 1) / 2) * gap + 0.25 * bs;
          const lift = 0.9 * bs * ease.smooth(clamp01(a / 1.4));
          const lipX = px + 0.07 * bs * Math.cos(a) + 0.7 * bs * Math.sin(a);
          const lipY = lift - 0.07 * bs * Math.sin(a) + 0.7 * bs * Math.cos(a);
          const speed = (1.5 + 2.4 * b.fast) * (0.6 + 0.5 * p.spillWidth);
          const vx = speed * Math.sin(a) + 0.4 * (b.up - 0.5);
          const vy = speed * Math.cos(a) + 1.2 * b.up;
          const x = lipX + vx * tau + 0.5 * io.wind * tau * tau;
          const y = lipY + vy * tau - 0.5 * g * tau * tau;
          const down = g > 0 ? (vy + Math.sqrt(vy * vy + 2 * g * Math.max(0, lipY - floorY))) / g : Infinity;
          const rest = Math.max(0, 1 - Math.max(0, tau - down) / 0.18);
          if (rest > 0) {
            const spin = tau * (4 + 6 * b.fast);
            const mark = { x, y: Math.max(floorY, y), alpha: soft ? 0.95 * rest : 1, glow: 0.5, rand: b.fast, rot: b.kind === 2 ? 0 : spin + vx * 0.2 };
            const shrink = flatShrink(rest);
            if (b.kind === 0) pen.mark({ ...mark, sprite: 'spark', size: (0.1 * shrink) / chunk, aspect: 2.6, color: 'core' });
            else if (b.kind === 1) pen.mark({ ...mark, sprite: 'shard', size: (0.12 * shrink) / chunk, aspect: 1.6, color: 'accent' });
            else pen.mark({ ...mark, sprite: 'mote', size: (0.09 * shrink) / chunk, aspect: 1, color: 'primary' });
          }
        }
      }
    }
  }
  function flatShrink(rest: number): number {
    return fx.look.solid > 0 ? rest : 1;
  }

  fx.sound('whoosh', { volume: 0.25, pitch: 1.1 });
  for (let k = 0; k < n; k += 1) {
    fx.sound('pop', { at: ts(k) + 0.1, pitch: 0.8 + 0.06 * k, volume: 0.3 });
    fx.sound('rain', { at: ts(k) + 0.2, volume: 0.15 });
  }
}

export default defineEffect({
  id: 'holy.zoos',
  title: 'Dawn feeding round',
  category: 'holy',
  use: 'Keepers feed the animals at first light: play it over the yard, centred on the row of buckets, and let it run once.',
  find: {
    en: ['feeding time', 'zoo', 'feed buckets', 'dawn', 'sanctuary', 'keeper', 'vet', 'fish bucket', 'morning feed', 'splash ripples'],
    zh: ['喂食', '动物园', '饲养员', '黎明', '水桶', '涟漪', '保护区'],
  },
  events: ['pickup.item'],
  timing: 'once',
  duration: DURATION,
  extent: 5.5,
  center: [0, 1.3],
  extentMax: 12,
  params: {
    bucketCount: { default: 5, min: 3, max: 8, about: 'How many feed buckets are tipped along the row, rounded to a whole number.' },
    spillWidth: { default: 0.9, min: 0.5, max: 1.5, about: 'How far each spill throws its feed and how wide its ring spreads on the ground, in units.' },
    rippleSpeed: { default: 2.2, min: 1, max: 4, about: 'How fast each ring spreads over the ground: low rings are slow and last, high ones snap out and are gone.' },
    beat: { default: 0.3, min: 0.2, max: 0.4, about: 'Seconds from one bucket tipping to the next; the round speeds up on its own for a long row so it always ends in time.' },
    bucketSize: { default: 1, min: 0.7, max: 1.5, about: 'Size of each bucket.' },
    tip: { default: 1, min: 0.7, max: 1.2, about: 'How far each bucket tips over: 0.7 a gentle lean, 1.2 turned fully over.' },
    feed: { default: 1, min: 0, max: 3, about: 'How much feed (fish, greens and crumbs) pours out of each bucket; 0 for none.' },
    dawn: { default: 1, min: 0, max: 2, about: 'How big and bright the rising sun and the warm haze behind the row are; 0 for none.' },
  },
  variants: {
    fishing: {
      about: 'A fish round at the seal pool: silver feed, a wide quick spill and cool light.',
      colors: ['#7fd4ff', '#2f78c8', '#d7f3ff', '#ffffff'], params: { spillWidth: 1.3, rippleSpeed: 3, feed: 2 },
    },
    greens: {
      about: 'Greens for the herd: a leafy green round with a gentle spill.',
      colors: ['#7bd85a', '#3f9a38', '#d9f08a', '#fff4c2'], params: { spillWidth: 0.7, rippleSpeed: 1.4, feed: 1.5, tip: 0.85 },
    },
    quick: {
      about: 'A hurried round: eight buckets tipped fast, small rings and little dawn.',
      params: { bucketCount: 8, beat: 0.2, rippleSpeed: 3.5, spillWidth: 0.6, dawn: 0.5 },
    },
    gentle: {
      about: 'A slow, calm round: a few big buckets, long soft rings and a bright dawn.',
      params: { bucketCount: 3, beat: 0.4, rippleSpeed: 1.1, bucketSize: 1.3, spillWidth: 1.3, dawn: 1.6, feed: 0.6 },
    },
  },
  build(fx) {
    build(fx, false);
  },
  // Reduced motion: the same round, but each bucket only leans.
  reduced(fx) {
    build(fx, true);
  },
});
