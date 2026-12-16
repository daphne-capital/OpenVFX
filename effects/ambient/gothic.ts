import { clamp01, defineEffect, ease, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Curve, Fx, Role, Vec2 } from '../../core/index.ts';
import { glassCrack, moonPool } from '../../shapes/ambient-gothic.ts';

type Params = 'vineSpeed' | 'crackWidth' | 'lightSlant' | 'vines' | 'leaves' | 'leafSize' | 'coins' | 'coinSize' | 'dust' | 'reach';

/** One cycle: the ivy comes in, holds the hall, withers away and leaves the moonlight whole. A whole number of seconds, a multiple of 1/3. */
const PERIOD = 9;
/** Half-size of the square every shape in the hall is drawn in, in units. */
const ROOM = 4.2;
/** Half-width and half-height of the pool of moonlight, in units. */
const POOL_W = 2;
const POOL_H = 2.4;
/** Seconds the whole thing takes to close after stop(). */
const RELEASE = 0.9;

/** A tendril: where it is at each share `a` of its length, from the crack (0) to its tip (1). */
interface Vine {
  id: number;
  at(a: number): Vec2;
  /** The share of its length that has grown by layer time u, and the share that has withered back. */
  head(u: number): number;
  tail(u: number): number;
}

/** Both versions share one builder; `calm` is the reduced-motion one: the ivy stands grown and nothing creeps. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = Math.round(fx.p.vines);
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const slant = fx.p.lightSlant;
  const speed = fx.p.vineSpeed;
  const reach = fx.p.reach;
  const leavesPer = Math.round(fx.p.leaves);

  // ---- When things happen, as shares of the period. The tendrils start one after another and grow for 0.34 / speed
  // of it; the hall then holds, and the ivy withers back to the crack from 0.84 on (later when growing slowly).
  const START = 0.05;
  const LAG = 0.03;
  const span = 0.34 / speed;
  const grownBy = START + LAG * (n - 1) + span;
  const witherAt = Math.max(0.84, grownBy + 0.04);
  const WITHER = 0.09;
  const start = (i: number): number => START + LAG * i;
  const head = (i: number) => (u: number): number => (calm ? 1 : ease.smooth(clamp01((u - start(i)) / span)));
  const tail = (i: number) => (u: number): number => (calm ? 0 : ease.smooth(clamp01((u - witherAt - 0.012 * i) / WITHER)));
  // How far the leaves have covered the light: from the first leaves to every patch, held, and back as they wither.
  const covered = (u: number): number =>
    calm ? 1 : ease.smooth(clamp01((u - 0.12) / (grownBy - 0.1))) * (1 - ease.smooth(clamp01((u - witherAt - 0.012) / (WITHER * 0.9))));

  // ---- The crack, at the top of the pool, and the root the tendrils come from, a little way down it.
  const crackY = POOL_H - 0.58;
  const crackX = slant * crackY;
  const crackSize = 1.1;
  const rootY = crackY - 0.2;
  const rootX = crackX + 0.03;

  // ---- The tendrils: organic curves arching out from the crack across the slanted floor pool, with a natural wobble.
  const vines: Vine[] = [];
  for (let i = 0; i < n; i += 1) {
    const t = n > 1 ? i / (n - 1) : 0.5;
    const side = t - 0.5;
    const ex = rootX + side * 2 * 2.75 * reach - slant * 0.95 + (fx.rand.next() - 0.5) * 0.45;
    const ey = -0.3 - (2.15 - Math.abs(side) * 1.25) * reach * (0.85 + 0.25 * fx.rand.next());
    const dx = ex - rootX;
    const dy = rootY - ey;
    const arch = 0.28 + 0.2 * Math.abs(side) + (fx.rand.next() - 0.5) * 0.08;
    const p1: Vec2 = [rootX + dx * arch, rootY - dy * (0.32 + 0.2 * (1 - Math.abs(side)))];
    const p2: Vec2 = [ex - dx * 0.42, ey + dy * (0.16 + 0.12 * fx.rand.next())];
    const amp = 0.22 + 0.14 * fx.rand.next();
    const turns = 1.4 + 1.1 * fx.rand.next();
    const phase = fx.rand.next() * TAU;
    const along = (a: number): Vec2 => {
      const b = 1 - a;
      return [
        b * b * b * rootX + 3 * b * b * a * p1[0] + 3 * b * a * a * p2[0] + a * a * a * ex,
        b * b * b * rootY + 3 * b * b * a * p1[1] + 3 * b * a * a * p2[1] + a * a * a * ey,
      ];
    };
    const at = (a: number): Vec2 => {
      const [x, y] = along(a);
      const [x2, y2] = along(Math.min(1, a + 0.01));
      const [x1, y1] = along(Math.max(0, a - 0.01));
      const len = Math.hypot(x2 - x1, y2 - y1) || 1;
      // Sideways by the wobble: nothing at the crack, most in the middle, a curl at the tip.
      const w = amp * Math.sin(a * turns * TAU + phase) * Math.sin(Math.PI * a) ** 0.7;
      return [x - ((y2 - y1) / len) * w, y + ((x2 - x1) / len) * w];
    };
    vines.push({ id: i, at, head: head(i), tail: tail(i) });
  }

  // ---- The moonlight: a slanted pool cut into panes, and the leaf patches that grow over it.
  const curves = (mode: number, coinsOn: number): Record<string, Curve> => ({
    mode, w: POOL_W / ROOM, h: POOL_H / ROOM, slant, cover: covered, coins: Math.round(fx.p.coins) * coinsOn,
    coinR: (0.09 * fx.p.coinSize * 4.2) / ROOM, bars: 1, flat: flat ? 1 : 0, gain: 1,
  });
  // The light and the coins end as one: shrinking cleanly to nothing in the first half of the release.
  const shut = { size: keys([0, 1], [0.55, 0]), alpha: keys([0, 1], [0.55, 0]) };
  fx.shape(moonPool, {
    name: 'moonlight', size: ROOM, color: 'core', color2: fx.recoloured('moonlight') ? 'secondary' : 'primary', color3: fx.recoloured('moonlight') ? 'accent' : 'secondary', glow: 0.5, close: shut, p: curves(0, 0),
  });
  fx.shape(moonPool, {
    name: 'coins', size: ROOM, color: fx.recoloured('coins') ? 'accent' : 'primary', color2: 'core', color3: fx.recoloured('coins') ? 'secondary' : 'accent', glow: 0.85, close: shut, p: curves(1, 1),
  });

  // ---- The crack the ivy comes through: bright where the glass has split, with a glow behind it.
  fx.shape(glassCrack, {
    name: 'crack', pos: [crackX, crackY], size: crackSize, color: 'core', color2: fx.recoloured('crack') ? 'secondary' : 'primary', glow: 0.6,
    close: { size: keys([0, 1], [0.45, 0]), alpha: keys([0, 1], [0.45, 0]) },
    p: { width: 0.09 * fx.p.crackWidth, open: ramp(0.7, 1, ease.out), jag: 1 },
  });

  // ---- The tendrils: one ribbon each, from the crack to a tip, thick at the root. Each grows from its start in turn.
  for (const v of vines) {
    const stem = 0.25 * (0.9 + 0.18 * ((v.id * 3) % 3) * 0.5) * (0.85 + 0.15 * chunk);
    fx.ribbon({
      name: 'vines', path: (s) => v.at(s), head: v.head, tail: v.tail, segments: 36,
      width: stem, taper: (s) => 1 - 0.76 * s,
      color: fx.recoloured('vines') ? ['secondary', 'good'] : 'good', alpha: 1, glow: 0.3,
      close: { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.5, 0]) },
    });
  }

  // ---- The leaves: a petal on alternate sides along each tendril, opening when the tip passes and closing as the
  // root withers or the play stops. The sim only draws: where a leaf stands is worked out from the tendril and time.
  const own = fx.recoloured('leaves');
  const size = fx.p.leafSize * (flat ? 1.35 : 1.5);
  fx.sim<null>({
    name: 'leaves',
    init: () => null,
    step: () => undefined,
    draw: (_s, pen, t, io) => {
      const u = (t % PERIOD) / PERIOD;
      const arrive = calm ? ease.smooth(clamp01(t / 0.6)) : 1;
      const closing = io.stopped ? 1 - ease.smooth(clamp01(io.sinceStop / (RELEASE * 0.45))) : 1;
      if (closing <= 0.001) return;
      const g = Math.max(-2, Math.min(2, io.gravity));
      const wPush = Math.max(-6, Math.min(6, io.wind));
      const droopY = -0.055 * (g - 1);
      vines.forEach((v) => {
        const h = v.head(u);
        const w = v.tail(u);
        for (let k = 0; k < leavesPer; k += 1) {
          const a = 0.1 + (0.88 * (k + 0.5)) / leavesPer;
          const open = ease.smooth(clamp01((h - a) / 0.06)) * ease.smooth(clamp01((a - w) / 0.07)) * arrive * closing;
          const [x, y] = v.at(a);
          const [x2, y2] = v.at(Math.min(1, a + 0.02));
          const [x1, y1] = v.at(Math.max(0, a - 0.02));
          const side = k % 2 === 0 ? 1 : -1;
          const grain = ((k * 7 + v.id * 3) % 5) / 5;
          const sway = calm ? 0 : Math.sin(u * TAU * 3 + v.id * 1.7 + k * 0.9) * 0.045;
          const dir = Math.atan2(y2 - y1, x2 - x1) + side * (0.95 + 0.3 * grain) + (g - 1) * side * 0.18 + wPush * 0.04 + sway;
          const big = (0.2 + 0.1 * grain) * size * lerp(1.15, 0.68, a) * open;
          const out = 0.095 * size * open;
          const role: Role = own ? (['good', 'secondary', 'accent'] as const)[k % 3] ?? 'good' : 'good';
          if (open > 0.001) {
            const lx = x + Math.cos(dir) * out + wPush * 0.025 * a * open;
            const rawY = y + Math.sin(dir) * out + droopY * (0.4 + 0.6 * a) * open;
            const floorY = io.floor ? io.floor.y : null;
            const onFloor = floorY !== null && rawY < floorY;
            pen.mark({
              x: lx, y: onFloor ? floorY : rawY, size: big, aspect: 1.55, sprite: 'petal',
              color: role, rot: onFloor ? (side > 0 ? 0 : Math.PI) : dir, glow: 0.4, rand: grain,
            });
          }
        }
      });
    },
  });

  // ---- Dust turning slowly in the light.
  if (!calm) {
    fx.sprites({
      name: 'dust', sprite: 'mote', rate: fx.p.dust * fx.intensity, life: [1.5, 3], from: { shape: 'box', w: POOL_W * 1.6, h: POOL_H * 1.7, at: [slant * 0.2, 0] },
      speed: [0, 0.12], gravity: -0.08, size: [0.045, 0.08], sizeOver: fall(0.5), alphaOver: keys([0, 0], [0.3, 1], [0.7, 1], [1, 0]),
      color: ['core', fx.recoloured('dust') ? 'accent' : 'primary'], glow: 1, wobble: { amp: 0.05, freq: 1.2 },
      close: { size: keys([0, 1], [0.4, 0]) },
    });
  }

  fx.sound('rise', { loop: true, volume: 0.25 });
}

export default defineEffect({
  id: 'ambient.gothic',
  title: 'Ivy through the hall',
  category: 'ambient',
  kind: 'growth',
  objects: [],
  use: 'A ruined hall is slowly taken back by ivy: play it over a stone floor or a hall interior and stop it when the scene ends.',
  find: {
    en: ['ivy', 'overgrown hall', 'creeping vines', 'moonlight through skylight', 'gothic ruin', 'haunted manor', 'vines growing', 'cracked skylight', 'overgrowth'],
    zh: ['常春藤', '藤蔓生长', '月光天窗', '哥特废墟', '荒废大厅', '鬼屋'],
  },
  events: ['ambient.dust'],
  source: 'gothic/ivy-through-the-hall',
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 4.2,
  extentMax: 4.8,
  params: {
    vineSpeed: { default: 1, min: 0.6, max: 2.5, about: 'How fast the tendrils creep: 2 grows them twice as fast and leaves the hall longer in its green dapple.' },
    crackWidth: { default: 1, min: 0.5, max: 2.5, about: 'Width of the crack in the skylight the ivy comes through; 2.5 is a wide split.' },
    lightSlant: { default: 0.4, min: -0.8, max: 0.8, about: 'How far the pool of moonlight leans: 0 is straight down, negative leans it the other way.' },
    vines: { default: 3, min: 2, max: 5, about: 'Tendrils that creep out of the crack. Rounded to a whole number.' },
    leaves: { default: 9, min: 4, max: 14, about: 'Leaves on each tendril. Rounded to a whole number.' },
    leafSize: { default: 1, min: 0.6, max: 1.8, about: 'Size of the leaves; 1.8 is broad ivy leaves, 0.6 small young ones.' },
    coins: { default: 4, min: 1, max: 8, about: 'Round coins of light left in the leaves at the end: 1 leaves a single one, 8 almost a ring of them. Rounded to a whole number.' },
    coinSize: { default: 1, min: 0.6, max: 1.8, about: 'Size of the coins of light the leaves leave.' },
    dust: { default: 10, min: 0, max: 30, about: 'Specks of dust turning in the moonlight each second; 0 for none.' },
    reach: { default: 1, min: 0.6, max: 1.15, about: 'How far the tendrils fan across the floor, as a share of the usual reach.' },
  },
  variants: {
    overgrown: {
      about: 'A hall given up to the ivy: five fast tendrils with big leaves, and a single coin of light left.',
      params: { vines: 5, vineSpeed: 1.8, leafSize: 1.5, leaves: 13, coins: 1 },
    },
    blight: {
      about: 'A sickly yellow-green creep with a wide crack, small leaves and many pale coins, for a poisoned manor.',
      colors: ['#b8e04a', '#6f8a1c', '#f4ffb0', '#d8f06a'], params: { crackWidth: 2, leafSize: 0.7, coins: 7, vineSpeed: 0.8 },
    },
    cold: {
      about: 'Blue-white moonlight on a straight shaft, with fewer, slower tendrils and no dust, for a cold crypt.',
      colors: ['#9fc8ff', '#2f5aa8', '#e8f2ff', '#6fe0d0'], params: { lightSlant: 0, vines: 2, vineSpeed: 0.7, dust: 0, coins: 3 },
    },
    quiet: {
      about: 'Only the light and the slow green dapple, with no crack, no dust and thin tendrils, for a background hall.',
      params: { vines: 2, dust: 0 }, parts: { crack: { off: true }, dust: { off: true } }, volume: 0.5,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
