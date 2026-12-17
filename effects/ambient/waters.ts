import { clamp01, defineEffect, ease, keys, ramp } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { tapDrop } from '../../shapes/ambient-waters.ts';

type Params = 'size' | 'feed' | 'neck' | 'bead' | 'height' | 'ripple' | 'splash' | 'shine';

/** One drip, start to finish, in seconds: 12 thirds of a second, so the stepped themes loop exactly. */
const PERIOD = 4;
/** When the neck snaps. */
const SNAP = 2.6;
/** How long the drop takes to stretch from full size to the snap. */
const NECK = 0.42;
/** How long the thread left on the lip takes to climb back after the snap. */
const THREAD = 0.22;
/** How long the drop at the lip takes to gather again after the thread is gone. */
const REGROW = 0.35;
/** Gravity in units per second squared, before the game's own gravity multiplies it. */
const G = 16;
/** The drop resting at the lip, as a share of the full drop's size. */
const REST = 0.35;
/** Seconds the satellite bead leaves after the snap. */
const BEAD_AT = 0.06;
/** How long the ripples take to open. */
const RIPPLE = 0.7;

/** The size to give a sprite so it is drawn at `target` half-width whatever boost the theme gives small marks. */
function plain(fx: Fx<Params>, target: number): number {
  const chunk = fx.look.chunk;
  let s = target;
  for (let i = 0; i < 12; i += 1) s = target / (1 + (chunk - 1) * clamp01((0.8 - s) / 0.5));
  return s;
}

/** Seconds a thing started at depth `c` with speed `v` takes to fall to depth `h` under `g`; Infinity if it never does. */
function landing(c: number, v: number, g: number, h: number): number {
  const far = h - c;
  if (far <= 0) return 0;
  if (g <= 1e-6) return v > 1e-6 ? far / v : Infinity;
  return (-v + Math.sqrt(v * v + 2 * g * far)) / g;
}

export default defineEffect({
  id: 'ambient.waters',
  title: 'Dripping tap',
  category: 'ambient',
  kind: 'drops',
  objects: ['spout'],
  use: 'A tap, pipe or ceiling is dripping: play it at the lip the water hangs from and let it run; each drop swells, stretches, snaps and falls with a tiny bead behind it.',
  find: {
    en: ['dripping tap', 'drip', 'dripping water', 'water drop', 'leaking pipe', 'faucet', 'leak', 'water droplet', 'cave drip', 'last drop'],
    zh: ['滴水', '水龙头', '水滴', '漏水', '滴答', '水珠', '洞穴滴水'],
  },
  events: ['water.splash'],
  timing: 'loop',
  duration: PERIOD,
  release: 0.6,
  extent: 1.5,
  // Below the lip, from the top of the tap to the floor: the centre sits where the default drop falls to.
  center: [0, -1.2],
  // At floor depth 3.2 the drop's fall reaches 3.4 units below the lip, and the widest ripples span 2 units each side.
  extentMax: 3.1,
  source: 'waters/last-drop-on-the-tap',
  params: {
    size: { default: 0.4, min: 0.2, max: 0.6, about: 'Radius of the full drop in units: 0.2 a bead, 0.6 a fat drop.' },
    feed: { default: 1.6, min: 1, max: 3, about: 'How fast water feeds the drop: 1 swells slowly for over two seconds, 3 fills it in under a second.' },
    neck: { default: 1, min: 0.4, max: 1.6, about: 'How far the drop stretches before it snaps: 0.4 a short tug, 1.6 a long thin neck.' },
    bead: { default: 0.28, min: 0.1, max: 0.5, about: 'Size of the tiny second bead that follows the drop, as a share of the drop.' },
    height: { default: 2.2, min: 1.2, max: 3.2, about: 'How far below the lip the drops land, in units.' },
    ripple: { default: 1, min: 0, max: 2, about: 'Size of the ripples where the drops land; 0 for none.' },
    splash: { default: 6, min: 0, max: 14, about: 'Droplets thrown up when the drop lands; 0 for none.' },
    shine: { default: 1, min: 0.4, max: 1.8, about: 'Width of the bright reflection stripe in the hanging drop: 0.4 a hairline, 1.8 a broad window.' },
  },
  variants: {
    leaky: {
      about: 'A fast leak: small drops fed quickly, with short necks and a quick patter of ripples.',
      params: { size: 0.27, feed: 3, neck: 0.6, bead: 0.2, splash: 3 },
    },
    heavy: {
      about: 'One huge slow drop: it swells for ages, stretches into a long neck and lands with a big splash.',
      params: { size: 0.58, feed: 1, neck: 1.5, bead: 0.45, ripple: 1.6, splash: 12 },
    },
    toxic: {
      about: 'A glowing green drip for a sewer or a toxic spill.',
      colors: ['#8dff3a', '#2f9f2a', '#e6ff9a'], glow: 1.5, params: { neck: 1.2, ripple: 1.2 },
    },
    blood: {
      about: 'Slow dark red drips with a long neck and a thin ripple, for a crypt or a butcher\'s hook.',
      colors: ['#d2182b', '#6e0716', '#ff9a9a'], params: { feed: 1.1, neck: 1.4, splash: 2, ripple: 0.6 }, parts: { splash: { opacity: 0.6 } },
    },
    mini: {
      about: 'A tiny drip with no splash, for small props and tight spaces.',
      params: { size: 0.22, height: 1.4, ripple: 0.6, splash: 0 }, parts: { splash: { off: true } },
    },
    frost: {
      about: 'A slow freezing icy drop clinging to a frosted tap with a long glacial neck and minimal ripple.',
      colors: ['#c8f2ff', '#82c4e6', '#ffffff'], glow: 1.2, speed: 0.62,
      params: { size: 0.54, feed: 1, neck: 1.6, bead: 0.2, height: 1.5, ripple: 0.35, splash: 0, shine: 1.8 },
      parts: { splash: { off: true } },
    },
    iceRings: {
      about: 'Crisp meltwater drops falling onto ice and spreading wide pale frosty rings, with no spout.',
      colors: ['#7ae0ff', '#2e7ba8', '#eefaff'], glow: 1.35, speed: 0.88,
      params: { size: 0.25, feed: 2.5, neck: 0.6, bead: 0.22, height: 1.85, ripple: 1.85, splash: 4, shine: 1.5 },
      parts: { spout: { off: true }, ripples: { colors: ['#ffffff', '#8be4ff'] } },
    },
    cave: {
      about: 'A slow dark-teal stalactite drop falling from above into wide quiet ripples in a dark cave.',
      colors: ['#266f8f', '#0d2233', '#6bc0db'], glow: 0.55, speed: 0.85,
      params: { size: 0.34, feed: 1.25, neck: 1.1, height: 2.25, ripple: 1.5, splash: 2, shine: 0.65 },
      parts: { spout: { off: true }, splash: { opacity: 0.5 } },
    },
    shiningRings: {
      about: 'Clear sunlit water drips from a spigot landing in wide, gleaming ripples that shine brightly across the surface.',
      colors: ['#1ec8ff', '#155885', '#7ef4ff'], glow: 2, speed: 1.25,
      params: { size: 0.36, feed: 2.8, neck: 0.85, bead: 0.34, height: 1.75, ripple: 1.85, splash: 7, shine: 1.8 },
      parts: {
        ripples: { colors: ['#28dcff', '#0c7cd4', '#b8fbff'], brightness: 1.55, saturation: 1.25 },
        splash: { colors: ['#7ef4ff', '#1eb8ff', '#ffffff'], brightness: 1.5 },
      },
    },
    leafBead: {
      about: 'A small, glistening rain bead swelling cleanly with no spout and dripping off a leaf tip into a soft ripple.',
      colors: ['#6becc8', '#228c68', '#e8fff8'], glow: 1.15, speed: 0.94,
      params: { size: 0.24, feed: 1.45, neck: 1.05, bead: 0.3, height: 1.65, ripple: 0.85, splash: 3, shine: 1.05 },
      parts: {
        spout: { off: true },
        ripples: { colors: ['#d8fff4', '#4cd9b2'], opacity: 0.9 },
        splash: { colors: ['#ecfff9', '#6becc8'], opacity: 0.85 },
      },
    },
  },
  build(fx) {
    const R = fx.p.size;
    const lip = 0.75 * R;
    // How the game's gravity and an element's lift pull on the water, in units per second squared: the drop hangs and
    // stretches only as much as it is pulled, and falls under the same pull.
    const down = fx.look.gravity * G - fx.look.lift;
    const g = Math.max(0, down);
    const pull = Math.min(1, g / G);
    const wmin = Math.max(0.045, 0.1 * R);
    const swell = 2.2 / fx.p.feed;
    const tN = SNAP - NECK;
    const tS = tN - swell;
    // How far the lobe sinks while it stretches, and how long it gets, both only when something pulls it.
    const sink = fx.p.neck * 1.5 * R * pull;
    const stretch = 0.2 + 0.8 * pull;
    const lobeA = (tau: number): number => R * (1 - 0.14 * tau);
    const lobeB = (tau: number): number => R * (1.1 + 0.45 * stretch * tau);
    const lobeC = (tau: number): number => R * 1.012 + sink * tau * tau;
    // The drop at the moment it leaves, and the thread it leaves behind.
    const a1 = lobeA(1);
    const b1 = lobeB(1);
    const c1 = lobeC(1);
    const v1 = (2 * sink) / NECK;
    const top0 = c1 - 0.6 * b1;

    interface Geo { a: number; b: number; c: number; end: number; wn: number; st: number }
    const geo = (t: number): Geo => {
      if (t >= SNAP) {
        const t2 = (t - SNAP) / THREAD;
        if (t2 < 1) return { a: 0, b: 0, c: 0, end: top0 * (1 - ease.outCubic(t2)), wn: wmin * (1 - 0.4 * t2), st: 1 };
        // The water gathers at the lip again.
        const r = R * REST * ease.out(clamp01((t - SNAP - THREAD) / REGROW));
        return { a: r, b: r, c: r * 0.92, end: r * 0.3, wn: Math.min(lip, r * 0.95), st: 0 };
      }
      if (t >= tN) {
        const tau = (t - tN) / NECK;
        const b = lobeB(tau);
        return { a: lobeA(tau), b, c: lobeC(tau), end: lobeC(tau) - 0.6 * b, wn: lip + (wmin - lip) * tau ** 1.3, st: tau };
      }
      const s = clamp01((t - tS) / swell);
      const rho = R * (REST + (1 - REST) * s ** 0.85);
      const b = rho * (1 + 0.1 * s);
      const c = b * 0.92;
      return { a: rho, b, c, end: c - 0.6 * b, wn: Math.min(lip, rho * 0.95), st: 0 };
    };

    // The quad holds the lobe at its lowest, and a little room above the lip.
    const room = 0.25;
    const deepest = c1 + b1 + 0.1;
    const half = (deepest + room) / 2;
    const off = half - room;
    const over = (f: (g: Geo) => number) => (u: number): number => f(geo(u * PERIOD));
    const flat = fx.look.solid > 0;
    const soft = fx.look.edge > 0.2;

    // ---- The spout: the lip the water hangs from.
    const reach = lip + 0.12 + 0.12 * R;
    const ends = { size: keys([0, 1], [0.4, 0]), alpha: keys([0, 1], [0.4, 1], [0.8, 0]) };
    fx.ribbon({
      name: 'spout', path: (s) => [(s * 2 - 1) * reach, 0.07], width: 0.15 + 0.1 * R, color: 'secondary',
      taper: () => 1, glow: 0, close: ends,
    });
    // A wet glint slides along the lip once in a while.
    fx.ribbon({
      name: 'spout', path: (s) => [(s * 2 - 1) * reach, 0.1 + 0.05 * R], width: 0.05 + 0.03 * R, color: 'core', head: ramp(0.05, 1.3), tail: ramp(-0.2, 1.05),
      taper: () => 1, glow: 0.4, alpha: keys([0, 0], [0.15, 1], [0.85, 1], [1, 0]), close: ends,
    });

    // ---- The hanging drop: swelling, stretching its reflection into a stripe, snapping.
    fx.shape(tapDrop, {
      name: 'drop', dur: PERIOD, size: half, pos: [0, -off], color: 'primary', color2: 'core', color3: 'accent', glow: 0.55,
      close: { size: keys([0, 1], [0.5, 0]) },
      p: {
        off,
        a: over((q) => q.a), b: over((q) => q.b), c: over((q) => q.c), end: over((q) => q.end),
        wl: lip, wn: over((q) => q.wn), st: over((q) => q.st), shine: fx.p.shine, k: over((q) => 0.28 * Math.max(q.a, 0.1)),
      },
    });

    // ---- The drop falls under the game's gravity, then the bead.
    const floor = Math.max(fx.p.height, c1 + b1 + 0.3);
    const downMain = landing(c1, v1, g, floor);
    const upMain = Math.min(downMain, PERIOD - SNAP - 0.05);
    const aspect = 1.1;
    const shrink = (life: number) => keys([0, 1], [Math.max(0.5, 1 - 0.16 / life), 1], [1, 0.15]);
    // The drop leaves as stretched as the lobe, then settles toward round as it falls.
    const settle = (from: number) => (p: Particle): void => {
      p.aspect = 0.8 + (from - 0.8) * Math.exp(-p.age * 10);
    };
    const mainSize = plain(fx, 2 * a1);
    fx.sprites({
      name: 'falling', sprite: 'drop', at: SNAP, count: 1, life: upMain, from: { shape: 'point', at: [0, -c1] },
      dir: -Math.PI / 2, spread: 0, speed: v1, gravity: G, size: mainSize, aspect, rot: Math.PI / 2,
      sizeOver: shrink(upMain), alphaOver: 1, color: ['primary', 'primary', 'accent'], glow: 0.55, each: settle(aspect), close: { size: keys([0, 1], [0.4, 0]) },
    });

    // The thread pinches into a bead a moment after the snap, from the middle of the thread, and follows the drop.
    const beadTop = top0 * (1 - ease.outCubic(BEAD_AT / THREAD)) * 0.85;
    const beadV = v1 * 0.5 + 0.4;
    const downBead = landing(beadTop, beadV, g, floor);
    const upBead = Math.min(downBead, PERIOD - SNAP - BEAD_AT - 0.05);
    const beadSize = plain(fx, 2 * Math.max(0.05, fx.p.bead * R));
    fx.sprites({
      name: 'bead', sprite: 'drop', at: SNAP + BEAD_AT, count: 1, life: upBead, from: { shape: 'point', at: [0, -beadTop] },
      dir: -Math.PI / 2, spread: 0, speed: beadV, gravity: G, size: beadSize, aspect: 1, rot: Math.PI / 2,
      sizeOver: shrink(upBead), alphaOver: 1, color: ['primary', 'primary', 'accent'], glow: 0.55, each: settle(1), close: { size: keys([0, 1], [0.4, 0]) },
    });

    // ---- Where they land: ripples on the floor, droplets thrown up.
    const landMain = SNAP + downMain;
    const landBead = SNAP + BEAD_AT + downBead;
    const ripples = (land: number, scale: number, delay: number): void => {
      if (!(fx.p.ripple > 0) || !(land < Infinity)) return;
      const r = fx.p.ripple * scale;
      const at = land + delay;
      const prog = (u: number): number => clamp01((u * PERIOD) / RIPPLE);
      const shown = (u: number): boolean => u * PERIOD <= RIPPLE;
      const opts = {
        name: 'ripples', dur: PERIOD, at, space: 'ground' as const, pos: [0, -floor] as const, size: 0.5 * r, color: 'accent' as const,
        color2: 'primary' as const, close: { size: keys([0, 1], [0.4, 0]) },
      };
      if (flat) {
        fx.shape(solidRing, { ...opts, glow: 0, p: { radius: (u) => 0.3 + 0.65 * ease.outCubic(prog(u)), width: (u) => (shown(u) ? 0.17 * (1 - prog(u)) ** 1.2 : 0) } });
      } else {
        fx.shape(ring, {
          ...opts, glow: 0.8, alpha: (u) => (shown(u) ? (1 - prog(u)) ** 1.1 : 0),
          p: { radius: (u) => 0.3 + 0.65 * ease.outCubic(prog(u)), width: (u) => 0.16 * (1 - 0.6 * prog(u)) },
        });
      }
    };
    ripples(landMain, 1, 0);
    ripples(landMain, 0.6, 0.13);
    ripples(landBead, 0.4, 0);

    const drops = Math.round(fx.p.splash * fx.intensity);
    if (drops > 0 && landMain < Infinity) {
      fx.sprites({
        name: 'splash', sprite: 'mote', at: landMain, count: drops, life: [0.25, 0.4], from: { shape: 'point', at: [0, -floor] },
        dir: Math.PI / 2, spread: 1.1, speed: [1.2, 2.6], gravity: G, size: [0.04, 0.07], sizeOver: ramp(1, 0.3), alphaOver: 1,
        color: ['accent', 'primary'], glow: 0.7, close: { size: keys([0, 1], [0.4, 0]) },
      });
    }

    fx.sound('pop', { at: Math.min(PERIOD - 0.1, landMain), volume: 0.45, pitch: 1.4 });
    fx.sound('rain', { loop: true, volume: 0.12 });
    void soft;
  },
});
