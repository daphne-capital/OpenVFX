import { clamp01, defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { warpSheet, wovenCloth } from '../../shapes/ambient-loom.ts';

type Params = 'length' | 'spread' | 'threads' | 'threadWidth' | 'angle' | 'passes' | 'slack' | 'cloth' | 'shuttleSize' | 'fibres';

/** One loop. 2 s is a whole number of drawings at both 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 2;
const RELEASE = 0.5;
/** Where the cloth begins, in units from the strap. */
const CLOTH_FROM = 0.15;
/** Distance between weft rows in the cloth, in units. */
const PITCH = 0.32;

// One pass of the weft is one lean back and forward. q is the share of a pass, 0..1.
/** How taut the warp is: drawn tight at the start of a pass, eased off while the shuttle goes through, drawn tight again at the end. */
const tension = keys([0, 1], [0.12, 1], [0.38, 0.25], [0.66, 0.25], [0.92, 1], [1, 1]);
/** How far the shed is open: every second thread lifted so the shuttle can go through. */
const shedOpen = keys([0, 0], [0.2, 0], [0.34, 1], [0.66, 1], [0.78, 0], [1, 0]);
/** How far the shuttle has crossed the sheet. */
const crossed = (q: number): number => ease.inOut(clamp01((q - 0.3) / 0.4));
/** How far the weft has been beaten in toward the cloth. */
const beaten = (q: number): number => ease.outCubic(clamp01((q - 0.7) / 0.2));
/** How thick the weft is: it appears with the shuttle and is gone as it lands in the cloth. */
const weftShare = keys([0, 0], [0.3, 0], [0.34, 1], [0.88, 1], [0.95, 0], [1, 0]);
/** The shuttle is only drawn while it is going through the shed. */
const shuttleShare = keys([0, 0], [0.28, 0], [0.34, 1], [0.66, 1], [0.72, 0], [1, 0]);

/** Both versions share one builder; `calm` is the reduced-motion one, where the sheet holds still and slack. */
function make(fx: Fx<Params>, calm: boolean): void {
  const L = fx.p.length;
  const S = fx.p.spread;
  const N = Math.max(2, Math.round(fx.p.threads));
  const passes = Math.max(1, Math.round(fx.p.passes));
  const a = (fx.p.angle * Math.PI) / 180;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const rot = (x: number, y: number): Vec2 => [x * ca - y * sa, x * sa + y * ca];
  const edge = CLOTH_FROM + fx.p.cloth;
  // Where the shuttle goes through, between the cloth and the post.
  const through = edge + (L - edge) * 0.42;
  const tw = fx.p.threadWidth;
  const chunk = fx.look.chunk;
  // Thread widths in units: hard-edged themes draw chunkier lines, so they get thicker threads.
  const thread = 0.065 * tw * (chunk > 1 ? 1.25 : 1);
  const lifted = calm ? 0.5 : 1;

  // The pass the layer is in and the share of that pass, from the loop's time.
  const phase = (u: number): { q: number; k: number; dir: number } => {
    const g = u * passes;
    const k = Math.floor(g + 1e-9);
    return { q: Math.min(1, g - k), k, dir: k % 2 === 0 ? 1 : -1 };
  };
  const tauOf = (u: number): number => (calm ? 0.7 : tension(phase(u).q));
  const spreadOf = (u: number): number => S * (0.72 + 0.28 * tauOf(u));
  const frame = { pos: rot(L / 2, 0), size: [L / 2 + 0.25, S + 0.12 + 0.3 * fx.p.slack] as [number, number], rot: () => a };

  // ---- The cloth already woven, at the weaver's end, its weft rows sliding toward her with every beat.
  fx.shape(wovenCloth, {
    name: 'cloth', ...frame, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.3,
    close: { alpha: fall(0.2, ease.out), p: { spread: keys([0, 1], [0.8, 0.15], [1, 0]) } },
    p: {
      length: L, spread: spreadOf, count: N, from: CLOTH_FROM, edge, pitch: PITCH, row: 0.16,
      scroll: (u) => { const { q, k } = phase(u); return PITCH * (k + beaten(q)); },
    },
  });
  // ---- The warp: a flat sheet of straight threads, drawn taut as she leans back, easing as the shed opens.
  fx.shape(warpSheet, {
    name: 'warp', ...frame, color: 'primary', color2: 'secondary', glow: 0.7,
    close: { alpha: fall(0.2, ease.out), p: { spread: keys([0, 1], [0.8, 0.15], [1, 0]), width: keys([0, 1], [0.6, 0.6], [1, 0]) } },
    p: {
      length: L, spread: spreadOf, count: N, width: thread, stripe: 1,
      slack: (u) => (calm ? 0 : fx.p.slack * 0.14 * (1 - tauOf(u))),
      shed: (u) => lifted * shedOpen(phase(u).q), shedAt: through,
    },
  });

  // ---- The backstrap round her back and the post it is tied to, one on each end of the sheet.
  fx.ribbon({
    name: 'strap', width: (u) => 0.2 + 0.1 * tauOf(u), color: ['accent', 'secondary'], glow: 0.6, segments: 14,
    taper: () => 1,
    path: (s, u) => {
      const t = 2 * s - 1;
      const h = spreadOf(u) + 0.2;
      return rot(-0.08 - (0.7 - 0.35 * tauOf(u)) * (1 - t * t), t * h);
    },
    close: { size: fall(0.4, ease.out), alpha: fall(0.2, ease.out) },
  });
  fx.ribbon({
    name: 'post', width: 0.16, color: ['secondary', 'accent'], glow: 0.6, segments: 6, taper: () => 1,
    path: (s, u) => rot(L + 0.06, (2 * s - 1) * (spreadOf(u) + 0.2)),
    close: { size: fall(0.4, ease.out), alpha: fall(0.2, ease.out) },
  });

  // ---- The weft: the shuttle pulls a bright thread through the shed, then it is beaten in against the cloth.
  fx.ribbon({
    name: 'weft', width: (u) => 0.12 * tw * weftShare(phase(u).q) * (chunk > 1 ? 1.3 : 1), color: ['core', 'accent'], glow: 0.9, segments: 12,
    taper: () => 1,
    head: (u) => crossed(phase(u).q), tail: 0,
    path: (s, u) => {
      const { q, dir } = phase(u);
      const y = dir * (2 * s - 1) * (spreadOf(u) + 0.12);
      const x = through + (edge - through) * beaten(q) + 0.1 * Math.sin(Math.PI * s) * (1 - crossed(q)) * (1 - beaten(q));
      return rot(x, y);
    },
    close: { size: fall(0.4, ease.out), alpha: fall(0.2, ease.out) },
  });
  fx.shape(disc, {
    name: 'shuttle', rot: () => a, glow: 0.9, color: 'core', color2: 'accent',
    pos: (u) => {
      const { q, dir } = phase(u);
      return rot(through, dir * (2 * crossed(q) - 1) * (spreadOf(u) + 0.12));
    },
    size: [
      (u) => 0.16 * fx.p.shuttleSize * shuttleShare(phase(u).q),
      (u) => 0.48 * fx.p.shuttleSize * shuttleShare(phase(u).q),
    ],
    p: { radius: 0.5, hole: -1, bloom: 1 },
    close: { size: fall(0.3, ease.out), alpha: fall(0.2, ease.out) },
  });

  // ---- Lint and fibres lifting off the cloth edge as each row is beaten in.
  const [x0, y0] = rot(edge, -S);
  const [x1, y1] = rot(edge, S);
  fx.sprites({
    name: 'fibres', sprite: 'mote', rate: fx.p.fibres * fx.intensity, life: [0.4, 1], from: { shape: 'line', from: [x0, y0], to: [x1, y1] },
    dir: Math.PI / 2 + a, spread: 0.8, speed: [0.05, 0.3], gravity: -0.25, drag: 1.2,
    size: [0.04, 0.075], sizeOver: fall(0.3), alphaOver: keys([0, 0], [0.2, 1], [1, 0]),
    color: ['core', 'accent', 'primary'], glow: 0.8, close: { size: keys([0, 1], [0.4, 0]) },
  });

  fx.sound('sweep', { loop: true, volume: 0.28 });
  fx.sound('pop', { when: 'stop', volume: 0.4 });
}

export default defineEffect({
  id: 'ambient.central-american',
  title: 'Backstrap loom warp',
  category: 'ambient',
  use: 'A weaver at a backstrap loom: the warp is drawn into a flat sheet of threads and a shuttle carries a bright weft through it. Play it where the loom hangs and stop it when the weaving ends.',
  find: {
    en: ['backstrap loom', 'weaving', 'weaver', 'warp threads', 'shuttle', 'loom', 'textile', 'woven cloth', 'central american craft'],
    zh: ['腰机', '织布', '织工', '经线', '梭子', '纺织', '手工织物'],
  },
  events: ['ambient.fireflies', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  extent: 2.2,
  center: [1.3, 0.2],
  extentMax: 4,
  source: 'central-american/warp-tension-at-the-waist',
  params: {
    length: { default: 3, min: 2.4, max: 4.5, about: 'Distance from the strap at the weaver\'s waist to the post, in units.' },
    spread: { default: 0.8, min: 0.4, max: 1.4, about: 'Half the width of the warp when drawn taut, in units: how far the strap spreads the threads.' },
    threads: { default: 10, min: 5, max: 18, about: 'Warp threads across the sheet. Rounded to a whole number.' },
    threadWidth: { default: 1, min: 0.5, max: 2, about: 'Thickness of the threads and the weft: 0.5 is fine yarn, 2 is heavy cord.' },
    angle: { default: 8, min: -30, max: 30, about: 'Tilt of the whole sheet in degrees, set by how high the strap sits; negative tips it down.' },
    passes: { default: 2, min: 1, max: 4, about: 'Weft passes of the shuttle in every 2 s loop, so 4 is a fast weaver. Rounded to a whole number.' },
    slack: { default: 1, min: 0, max: 2, about: 'How much the threads ripple when she eases forward; 0 keeps them dead straight.' },
    cloth: { default: 0.9, min: 0.3, max: 1.6, about: 'Length of finished cloth at the strap end, in units.' },
    shuttleSize: { default: 1, min: 0.6, max: 1.8, about: 'Size of the shuttle that carries the weft.' },
    fibres: { default: 8, min: 0, max: 24, about: 'Lint motes lifting off the cloth each second; 0 for none.' },
  },
  variants: {
    festival: {
      about: 'A feast-day cloth in hot pink, orange and yellow with many fine threads and a quick shuttle.',
      colors: ['#ff2d95', '#ff8a1f', '#ffe14a'], params: { threads: 16, threadWidth: 0.7, passes: 3, fibres: 16 },
    },
    indigo: {
      about: 'A deep indigo-dyed warp with a pale weft, wide and heavy.',
      colors: ['#3a4fd6', '#16206b', '#9fb4ff'], params: { threadWidth: 1.5, spread: 1.2, threads: 8, passes: 1 },
    },
    slack: {
      about: 'A loose, unfinished warp that ripples and sags, with a few fibres and a lazy shuttle.',
      params: { slack: 2, passes: 1, spread: 0.6, cloth: 0.4, angle: -12 }, speed: 0.8,
    },
    mini: {
      about: 'A small belt loom for a sidebar or inventory icon: short, few threads and no loose lint.',
      params: { length: 2.4, spread: 0.5, threads: 6, cloth: 0.4, fibres: 0 }, scale: 0.8,
    },
    bare: {
      about: 'Just the threads and the shuttle: no cloth, strap or post, for laying over a character.',
      parts: { cloth: { off: true }, strap: { off: true }, post: { off: true }, fibres: { off: true } }, params: { threads: 12 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
