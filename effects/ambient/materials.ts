import { bump, defineEffect, ease, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';

/** Straight up, in radians: the crack comes in from above, and the splinters hang below the knot. */
const DOWN = -Math.PI / 2;

/** Where the knot's rim sits, in knot radii, so the peeling halves and the splinters start on its edge. */
const RIM = 1.05;

/** Most splinters and grain lines a take can ask for; the loops below never go past these. */
const MOST = 12;

export default defineEffect({
  id: 'ambient.materials',
  title: 'Knot in the split',
  category: 'ambient',
  kind: 'branch',
  objects: [],
  use: 'Wood splits along its grain and meets a knot: a plank cracking, a log being cleaved, a wooden door giving way. Play it on the knot, with the plank standing up, the crack coming from above.',
  find: {
    en: ['wood split', 'knot', 'plank splitting', 'wood grain', 'splinters', 'cleaving a log', 'timber crack', 'wood breaking', 'peeling wood'],
    zh: ['木头开裂', '木节', '木板裂开', '木纹', '木刺', '劈木头', '木材断裂'],
  },
  events: ['break.wood'],
  timing: 'once',
  duration: 1.6,
  extent: 4.2,
  // The crack at its longest comes in from 4 units, the fibres hang 4.5 units below a knot of 1.7, and the halves bow out to a
  // little under 4 at their widest.
  extentMax: 7,
  center: [0, -0.1],
  params: {
    knotWidth: { default: 1, min: 0.5, max: 1.7, about: 'Radius of the knot in units: a small hard eye or a big dark burl.' },
    grainSlope: { default: 0.18, min: -0.5, max: 0.5, about: 'How much the grain leans: 0 runs it dead straight, a negative number tilts it the other way.' },
    fiberLength: { default: 2.8, min: 1, max: 4, about: 'How long the splinters left hanging on the knot are, in units.' },
    splinters: { default: 6, min: 2, max: 10, about: 'How many long splinters stay attached to the knot. Rounded to a whole number.' },
    grainLines: { default: 5, min: 2, max: 9, about: 'How many lines of grain run down the plank on each side of the split. Rounded to a whole number.' },
    crack: { default: 2.6, min: 1.4, max: 4, about: 'How far above the knot the split starts, in units: how long a run it makes before it meets the knot.' },
    peel: { default: 1, min: 0.5, max: 1.8, about: 'How wide the two halves peel round the knot, and how far they bow out from it.' },
    chips: { default: 14, min: 0, max: 36, about: 'How many wood chips and flecks of dust fly off at the knot; 0 for none.' },
  },
  variants: {
    oak: {
      about: 'Dry oak: tan and brown, a few long splinters and a bold knot.',
      colors: { primary: '#b9854a', secondary: '#6b4423', accent: '#d9a766', core: '#f3dfb4' },
      params: { splinters: 4, fiberLength: 2.8, knotWidth: 1.3 },
    },
    charred: {
      about: 'A burnt beam: black and ember red, with sparks and chips flying and the grain tilted hard.',
      colors: { primary: '#2d2622', secondary: '#7a2412', accent: '#ff7a1a', core: '#ffc45a' },
      params: { chips: 30, grainSlope: -0.35 },
    },
    brittle: {
      about: 'Dry, brittle wood: many short, sharp splinters and a narrow split, in pale colours.',
      colors: ['#e8d7a8', '#a88b55', '#fff3d1'],
      params: { splinters: 10, fiberLength: 1.2, peel: 0.6, knotWidth: 0.7 },
    },
    cleaved: {
      about: 'A log cleaved by an axe: a very long split, a wide peel and a heavy shower of chips.',
      scale: 1.3, params: { crack: 3.6, peel: 1.6, chips: 34, fiberLength: 3 }, shake: 1.5,
    },
    bare: {
      about: 'Only the plank and its grain: no chips and no peeling halves, just the crack and the splinters.',
      params: { chips: 0 }, parts: { peel: { off: true } },
    },
    redKnot: {
      about: 'A dull red wood knot with muted crimson growth rings and bowing wood grain, without splitting or splinters.',
      colors: { primary: '#96282e', secondary: '#52171b', accent: '#751f24', core: '#b5464c' },
      glow: 0.18,
      shake: 0,
      params: { knotWidth: 1.25, grainLines: 8, grainSlope: 0.08, chips: 0 },
      parts: {
        knot: { size: 1.22 },
        grain: { colors: { primary: '#943439', secondary: '#5c1e22' } },
        peel: { off: true },
        crack: { off: true },
        splinters: { off: true },
      },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const R = fx.p.knotWidth;
    const slope = fx.p.grainSlope;
    const long = fx.p.fiberLength;
    const crackLen = fx.p.crack;
    const peel = fx.p.peel;
    const splinters = Math.max(2, Math.round(fx.p.splinters));
    const lines = Math.max(2, Math.round(fx.p.grainLines));
    // Flat styles draw no see-through paint: they are given solid bands that thin away to nothing at the end, and
    // marks and chips that are a little bigger so they read; soft styles can fade.
    const soft = fx.look.edge > 0.2;
    const chunk = Math.sqrt(fx.look.chunk);
    // Each long band thins to nothing over the end of its life (late and quick), so nothing is left as a ghost.
    const thin = (w: number, from = 0.7): ((u: number) => number) => keys([0, w], [from, w], [1, 0]);
    // Every band is drawn from its tail to its head with `head` sweeping on, and `tail` closing in late.
    const closeUp = (from: number) => keys([0, 0], [from, 0], [1, 1]);

    // --- the grain: long lines down the plank that bow round the knot and lean by `grainSlope`.
    // Each line keeps to its own distance from the split and is pushed away from the knot where it passes it.
    const reach = Math.max(crackLen, 2.2) + 1.1;
    for (let i = 0; i < Math.min(lines, MOST) * 2; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const k = Math.floor(i / 2);
      const x0 = side * (0.45 + (k + 0.5 * fx.rand.next()) * (0.5 + 0.06 * (9 - lines)) * 0.55 + R * 0.4);
      const wob = fx.rand.range(0.4, 1.4);
      const ph = fx.rand.angle();
      const down = fx.rand.range(0.5, 0.9) * reach;
      const up = fx.rand.range(0.8, 1.1) * reach;
      const path = (s: number): Vec2 => {
        const y = lerp(up, -down, s);
        // Pushed away from the knot, most at its height and by less the further the line is from it.
        const push = (R * 1.5 * Math.exp(-(y * y) / (R * R * 2.2))) / (1 + Math.abs(x0) * 0.5);
        return [x0 + side * push + slope * y * 0.5 + 0.05 * wob * Math.sin(y * 2.2 + ph), y];
      };
      fx.ribbon({
        name: 'grain', at: 0.02 + 0.03 * k, dur: 1.2, path, head: keys([0, 0], [0.3, 1], [1, 1], ), tail: closeUp(0.72), width: thin(0.1 * chunk, 0.5),
        color: ['secondary', 'primary'], alpha: soft ? 0.55 : 1, glow: 0, segments: 12,
      });
    }

    // --- the knot: a dark eye with its growth rings, popping open as the split reaches it.
    const T = 0.34;
    const KD = 1.2;
    const knotSize = (u: number): number => R * (0.55 + 0.45 * ease.outBack(Math.min(1, u / 0.18))) * (u > 0.62 ? Math.max(0, 1 - (u - 0.62) / 0.3) : 1);
    fx.shape(disc, { name: 'knot', at: T, dur: KD, size: knotSize, color: 'secondary', color2: 'accent', alpha: 1, glow: 0.3, p: { radius: 0.82, bloom: 0.6 } });
    fx.shape(ring, {
      name: 'knot', at: T, dur: KD, size: knotSize, color: 'core', color2: 'accent', glow: 0.5,
      p: { radius: 0.56, width: 0.1 * chunk, bloom: 0.5 },
    });
    fx.shape(ring, {
      name: 'knot', at: T + 0.03, dur: KD - 0.03, size: knotSize, color: 'primary', color2: 'core', glow: 0.5,
      p: { radius: 0.3, width: 0.12 * chunk, bloom: 0.5 },
    });
    // A burst ring as the split lands, so the hit reads.
    fx.shape(ring, {
      name: 'knot', at: T, dur: 0.3, size: 2.3 * R + 0.3, color: 'primary', color2: 'core', alpha: fall(0.2, ease.out), glow: 0.8,
      p: { radius: ramp(0.2, 0.95, ease.outCubic), width: ramp(0.14, 0.02, ease.out) },
    });

    // --- the halves, peeling away round the two sides of the knot: a broad band that starts wide beside the split
    // and runs round the knot to a point under it, its radius growing as it lifts.
    for (const side of [1, -1]) {
      const sweep = Math.PI * 0.74;
      const path = (s: number, u: number): Vec2 => {
        const a = Math.PI / 2 - side * sweep * s;
        const r = R * RIM + 0.25 + peel * (0.35 + 0.75 * Math.pow(s, 0.7)) * (0.55 + 0.7 * ease.outCubic(Math.min(1, u * 2.2)));
        // The band opens up a little at the top, where the split leaves the plank.
        return [Math.cos(a) * r * (0.8 + 0.4 * (1 - s)) + side * 0.05, Math.sin(a) * r * 0.95 + 0.25 * (1 - s)];
      };
      fx.ribbon({
        name: 'peel', at: T + 0.03, dur: 1.1, path, head: keys([0, 0], [0.4, 1], [1, 1]), tail: closeUp(0.62),
        width: thin(0.95 * peel * chunk, 0.62), taper: (s) => Math.pow(Math.max(0, 1 - s), 0.7) * 0.9 + 0.1 * (1 - s),
        color: ['accent', 'primary', 'secondary'], glow: 0.5, segments: 20,
      });
      // The torn edge of the half: a fine bright line along it.
      fx.ribbon({
        name: 'peel', at: T + 0.05, dur: 1.05, path: (s, u) => path(s, u), head: keys([0, 0], [0.4, 1], [1, 1]), tail: closeUp(0.55),
        width: thin(0.1 * chunk, 0.5), taper: (s) => 1 - s * 0.9, color: ['core', 'accent'], glow: 1, segments: 20,
      });
    }

    // --- the split: a thin jagged crack that runs straight down to the knot, hot along its edge.
    const jag = (s: number): number => 0.05 * Math.sin(s * 17) + 0.03 * Math.sin(s * 41 + 1);
    const crackPath = (s: number): Vec2 => [jag(s) + slope * crackLen * (1 - s) * 0.15, crackLen * (1 - s)];
    fx.ribbon({
      name: 'crack', dur: 1.25, path: crackPath, head: keys([0, 0], [0.27, 1], [1, 1]), tail: closeUp(0.7),
      width: thin(0.3 * chunk, 0.6), taper: (s) => 0.5 + 0.5 * s, color: ['secondary', 'primary'], glow: 0.4, segments: 18,
    });
    fx.ribbon({
      name: 'crack', dur: 1.25, path: crackPath, head: keys([0, 0], [0.27, 1], [1, 1]), tail: closeUp(0.55),
      width: thin(0.12 * chunk, 0.45), taper: (s) => 0.5 + 0.5 * s, color: ['core', 'accent'], glow: 1, segments: 18,
    });

    // --- the splinters: long fibres left hanging off the underside of the knot, each reaching a different way and
    // curling at the tip.
    for (let i = 0; i < Math.min(splinters, MOST); i++) {
      const f = splinters === 1 ? 0.5 : i / (splinters - 1);
      const a = DOWN + (f - 0.5) * 2.1 + fx.rand.range(-0.1, 0.1);
      const len = long * fx.rand.range(0.65, 1.15) * (1 - 0.3 * Math.abs(f - 0.5));
      const curl = fx.rand.range(0.2, 0.55) * (f < 0.5 ? -1 : 1) * 0.6 + (f - 0.5) * 0.5;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      const ph = fx.rand.angle();
      const path = (s: number, u: number): Vec2 => {
        const grow = ease.outCubic(Math.min(1, u * 2.4));
        const l = len * s * (0.3 + 0.7 * grow);
        const bend = curl * s * s * len * 0.5 * (0.5 + 0.5 * grow) + 0.05 * Math.sin(s * 6 + ph + u * 5) * s;
        return [dx * (R * RIM * 0.9 + l) - dy * bend, dy * (R * RIM * 0.9 + l) + dx * bend];
      };
      fx.ribbon({
        name: 'splinters', at: T + 0.07 + 0.015 * i, dur: 1.05, path, head: keys([0, 0], [0.3, 1], [1, 1]), tail: closeUp(0.68),
        width: thin(0.26 * chunk * (0.8 + 0.4 * fx.rand.next()), 0.62), taper: (s) => Math.pow(1 - s, 0.8),
        color: ['accent', 'primary', 'core'], glow: 0.5, segments: 12,
      });
    }

    // --- chips and dust thrown off where the split lands.
    if (fx.p.chips >= 1) {
      fx.sprites({
        name: 'chips', sprite: 'shard', at: T, count: fx.p.chips * 0.6 * n, emit: 0.1, life: [0.45, 0.85],
        from: { shape: 'ring', r: R * RIM }, speed: [2.5, 6.5], drag: 2.5, gravity: 9, size: [0.07 * chunk, 0.13 * chunk], aspect: [1.5, 3],
        sizeOver: keys([0, 1], [0.7, 1], [1, 0]), spin: [-8, 8], color: ['primary', 'accent', 'secondary'], glow: 0.3,
      });
      fx.sprites({
        name: 'dust', sprite: 'mote', at: T + 0.02, count: fx.p.chips * 0.4 * n, emit: 0.15, life: [0.5, 0.9],
        from: { shape: 'disc', r: R }, speed: [0.8, 2.6], drag: 2, gravity: -0.5, size: [0.06 * chunk, 0.1 * chunk],
        sizeOver: bump(0.25), color: ['core', 'accent'], glow: 1,
      });
    }

    fx.light({ name: 'light', at: T, dur: 0.6, color: 'primary', radius: 2.5 * R + 1.5, intensity: keys([0, 1.2], [0.3, 0.6], [1, 0]) });
    fx.feel({ at: T, shake: 0.25, hitstop: 30 });
    fx.sound('slash', { volume: 0.5 });
    fx.sound('hit', { at: T, volume: 0.8 });
  },
});
