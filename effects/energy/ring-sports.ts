import { TAU, clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { ringApron } from '../../shapes/energy-ring.ts';

type Params = 'tension' | 'waveSpeed' | 'sag' | 'size' | 'ropeWidth' | 'shiver' | 'tape' | 'leanSpot' | 'crests';

/** One lean and its snap back. 3 s is a whole number of drawings at 12 and 15 a second. */
const PERIOD = 3;
const RELEASE = 0.5;
/** The wrestler starts to lean, lets go, and the rope has this long to shiver out before the next lean. */
const LEAN_AT = 0.2;
const LET_GO = 1.35;
/** How tightly the superellipse of the rope squares off: 2 is a circle, 6 a rounded square. */
const SQUARE = 5;
const UP = Math.PI / 2;
/** The apron's half-size over the ropes' (the ropes stand on the apron). */
const APRON = 1.18;

const smooth = (a: number, b: number, x: number): number => ease.smooth(clamp01((x - a) / (b - a)));
/** Shortest way round a ring between two places given in turns, 0 to 0.5. */
const around = (a: number, b: number): number => {
  const d = Math.abs(a - b) % 1;
  return d > 0.5 ? 1 - d : d;
};

function scene(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.size;
  const G = W * APRON;
  const soft = fx.look.edge > 0.2;
  const T = fx.p.tension;
  const perimeter = 7.4 * W;
  // Faster and tighter with tension; the dent is shallower.
  const speed = 3.6 * fx.p.waveSpeed * Math.sqrt(T);
  const lambda = (perimeter / Math.max(1, fx.p.crests)) / 3.2 / Math.sqrt(T);
  const freq = speed / lambda;
  const dent = fx.p.sag / (0.55 + 0.45 * T);
  const amp = 0.46 * Math.min(1.4, 0.5 + 0.5 * fx.p.sag);
  const s0 = fx.p.leanSpot;
  // The wrestler leans harder or softer as the game sets: `lean` live, 1 by default.
  const lean = (): number => Math.max(0, Math.min(2, fx.input('lean', 1)));

  /** A wave running out from the lean point both ways round the ring, dying away with time and with distance. */
  const wave = (dist: number, tt: number, a: number): number => {
    if (tt <= 0) return 0;
    const front = smooth(0, 0.35, speed * tt - dist);
    return -a * Math.exp(-tt / fx.p.shiver) * Math.exp(-dist / (1.6 * W)) * front * Math.sin(TAU * (dist / lambda - freq * tt));
  };
  /** How far the rope at place s (in turns) stands out of its square, in units, at time t; negative is pushed in. */
  const out = (s: number, t: number, k: number): number => {
    const dist = around(s, s0) * perimeter;
    const pressed = smooth(LEAN_AT, 1.1, t) * (1 - smooth(LET_GO, LET_GO + 0.1, t));
    const pushed = -dent * k * pressed * Math.exp(-((dist / (0.9 + 0.12 * W)) ** 2));
    return pushed + k * (wave(dist, t - LEAN_AT - 0.2, 0.35 * amp) + wave(dist, t - LET_GO, amp * 1.4));
  };
  /** One rope: the rounded square at distance `inset` inside the top rope, waving by `share` of the top rope's wave. */
  const rope = (inset: number, share: number, lag: number) => (s: number, u: number): [number, number] => {
    const th = TAU * s;
    const c = Math.cos(th);
    const sn = Math.sin(th);
    const x = Math.sign(c) * Math.abs(c) ** (2 / SQUARE);
    const y = Math.sign(sn) * Math.abs(sn) ** (2 / SQUARE);
    const nx = Math.sign(x) * Math.abs(x) ** (SQUARE - 1);
    const ny = Math.sign(y) * Math.abs(y) ** (SQUARE - 1);
    const len = Math.hypot(nx, ny) || 1;
    const t = u * PERIOD;
    const gone = 1 - smooth(0.88, 1, u);
    const d = (inset > 0 ? -inset : 0) + share * out(s, t - lag, lean() * (calm ? 0.5 : 1)) * gone;
    const r = W - (inset > 0 ? inset : 0);
    return [x * r + (nx / len) * d, y * r + (ny / len) * d];
  };
  const shut = { size: (e: number): number => 1 - ease.smooth(clamp01(e / 0.85)) };
  const shutRope = { ...shut, alpha: (e: number): number => 1 - ease.smooth(clamp01(e / 0.85)) };

  fx.shape(ringApron, {
    name: 'apron', space: 'ground', size: G, color: 'secondary', color2: 'primary', color3: 'accent', alpha: soft ? 0.6 : 1,
    p: { half: 0.92, round: 0.12, lip: 0.07, mark: 0.4 }, close: shut,
  });
  const corner = (sx: number, sy: number): void => {
    fx.shape(disc, {
      name: 'posts', space: 'ground', pos: [sx * W * 0.96, sy * W * 0.96], size: 0.3, color: 'accent', color2: 'core', glow: 0.5,
      p: { radius: 0.8, hole: 0, bloom: 0.8 }, close: shut,
    });
  };
  corner(-1, -1); corner(1, -1); corner(-1, 1); corner(1, 1);
  fx.ribbon({
    name: 'lowRope', space: 'ground', path: rope(0.16 + 0.04 * W, 0.7, 0.07), width: fx.p.ropeWidth * 0.8, color: 'accent', alpha: 1,
    segments: 96, close: shutRope,
  });
  fx.ribbon({
    name: 'rope', space: 'ground', path: rope(0, 1, 0), width: fx.p.ropeWidth, color: 'primary', alpha: 1, glow: 0.5,
    segments: 96, close: shutRope,
  });
  // A hot spot where the wrestler's weight is on the rope.
  const spot = (u: number): [number, number] => {
    const r = rope(0, 1, 0)(s0, u);
    return [r[0], r[1]];
  };
  fx.shape(glow, {
    name: 'press', space: 'ground', pos: spot, size: 0.55 + 0.1 * W, color: 'core', color2: 'primary', glow: 1,
    alpha: (u) => 0.7 * smooth(LEAN_AT / PERIOD, 1.1 / PERIOD, u) * (1 - smooth(LET_GO / PERIOD, (LET_GO + 0.25) / PERIOD, u)),
    p: { radius: 1, power: 1.8 }, close: shut,
  });
  if (!calm && fx.p.tape > 0) {
    // Loose tape lifts off the apron as the rope snaps back, and drifts down again.
    fx.sprites({
      name: 'tape', sprite: 'shard', at: LET_GO, dur: PERIOD, count: fx.p.tape * fx.intensity, emit: 0.3, life: [0.6, 1],
      from: { shape: 'ring', r: W * 1.02 }, dir: UP, spread: 1.4, speed: [1.2, 2.8], gravity: 5, drag: 0.4,
      size: [0.07, 0.12], aspect: [2.5, 4], spin: [-6, 6], alphaOver: fade(0, 0.35), color: ['core', 'accent', 'primary'], glow: 0.6,
      close: { size: keys([0, 1], [0.35, 0]) },
    });
  }
  fx.sound('whoosh', { at: LET_GO, volume: calm ? 0.25 : 0.4, pitch: 0.7 });
}

export default defineEffect({
  id: 'energy.ring-sports',
  title: 'Rope ripple',
  category: 'energy',
  kind: 'cord',
  objects: ['apron', 'posts'],
  use: 'A wrestler or boxer leans on the ropes of a ring: play it at the ring\'s centre, set `lean` live, and stop it when the fighter lets go.',
  find: {
    en: ['ring ropes', 'rope ripple', 'boxing ring', 'wrestling ring', 'rope shiver', 'wave along a cable', 'tight rope vibration'],
    zh: ['拳击台围绳', '绳索波纹', '摔角围绳', '绳子震动'],
  },
  events: ['ambient.dust'],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  extent: 3.2,
  extentMax: 5.2,
  params: {
    tension: { default: 1, min: 0.3, max: 2, about: 'How tight the ropes are: slack ropes sag deep and wobble slowly, tight ones barely give and snap fast.' },
    waveSpeed: { default: 1, min: 0.5, max: 2, about: 'How fast the wave runs round the ring.' },
    sag: { default: 0.6, min: 0.1, max: 1.5, about: 'How far the rope is pushed in where the fighter leans, in units; it also sets how big the ripple is.' },
    size: { default: 2.4, min: 1.5, max: 4, about: 'Half the width of the ring, from the middle to the ropes, in units.' },
    ropeWidth: { default: 0.17, min: 0.06, max: 0.3, about: 'Thickness of the rope in units.' },
    shiver: { default: 0.5, min: 0.2, max: 1.1, about: 'How long the shiver lasts after the snap, in seconds: 0.2 dies at once, 1.1 rings on.' },
    tape: { default: 14, min: 0, max: 30, about: 'Strips of loose tape that jump off the apron when the rope snaps back; 0 for none.' },
    leanSpot: { default: 0.75, min: 0, max: 1, about: 'Where round the ring the fighter leans, as a turn: 0 the right side, 0.25 the far side, 0.5 left, 0.75 the near side.' },
    crests: { default: 1, min: 1, max: 3, about: 'How many crests fit round the ring: 1 long slow waves, 3 short quick ripples.' },
  },
  variants: {
    taut: {
      about: 'Tight steel cable: a thin rope that barely sags and shivers fast and short.',
      params: { tension: 2, sag: 0.25, ropeWidth: 0.09, shiver: 0.3, crests: 3 },
    },
    cablePulse: {
      about: 'A faint vibration runs in both directions along a thin steel cable and quickly fades.',
      colors: ['#78929e', '#354754', '#536877', '#c1d7df'], glow: 0.18,
      params: { tension: 1.8, sag: 0.12, waveSpeed: 1.28, ropeWidth: 0.1, shiver: 0.31, crests: 3, tape: 0 },
      parts: { apron: { off: true }, posts: { off: true }, lowRope: { off: true }, press: { size: 0.24 } },
    },
    cableSnap: {
      about: 'A single steel ring cable snaps back from a deep pull and sends ripples racing in both directions.',
      colors: ['#a3d9f8', '#18283c', '#b66235', '#fff3ce'],
      params: { size: 2.12, tension: 1.55, waveSpeed: 1.5, sag: 1, ropeWidth: 0.16, shiver: 1, crests: 2, tape: 0 },
      parts: { lowRope: { off: true } },
    },
    slack: {
      about: 'Loose old ropes: a deep sag and a slow, long wobble that rings on.',
      params: { tension: 0.4, sag: 1.2, waveSpeed: 0.7, shiver: 1, ropeWidth: 0.26 },
    },
    arena: {
      about: 'A big stage ring in red and gold with plenty of tape flying.',
      colors: ['#d62a2a', '#7a1010', '#ffc93c', '#fff1c0'], params: { size: 3, tape: 30 },
    },
    mini: {
      about: 'A small tabletop ring with no tape.',
      scale: 0.7, params: { size: 1.8, tape: 0 }, parts: { posts: { off: true } },
    },
  },
  build(fx) {
    scene(fx, false);
  },
  // Reduced motion: half the lean, no tape in the air.
  reduced(fx) {
    scene(fx, true);
  },
});
