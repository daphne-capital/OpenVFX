import { clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { dieFace, roundPad } from '../../shapes/ambient-tabletop-2.ts';

type Param = 'faces' | 'result' | 'bounceHeight' | 'bounces' | 'settleTime' | 'distance' | 'dieSize' | 'tumble' | 'glint' | 'shadow';

// The whole play, in seconds. The cube comes to rest between 0.6 s and 1.4 s, sits there showing its face, then every
// part shrinks away over the last EXIT seconds (flat themes have no see-through paint to fade into).
const DURATION = 2;
const EXIT = 0.32;
// The exit ends this long before the very end, so nothing is drawn in the last stepped drawing.
const TAIL = 0.06;
// The share of the settle time the cube spends in the air; the rest it slides to a stop.
const AIR = 0.82;
// Each bounce is this share as high as the one before.
const DECAY = 0.45;
// The cube drawn inside its quad: half-size as a share of the quad, which leaves room for the glow and the ink.
const FILL = 0.86;

/** Where the cube is at time `t`, as the build worked it out: everything is a pure function of the parameters. */
interface Roll {
  x(t: number): number;
  y(t: number): number;
  squash(t: number): number;
  phase(t: number): number;
  yaw(t: number): number;
  landings: readonly { t: number; x: number; h: number }[];
  settle: number;
}

function roll(fx: Fx<Param>, calm: boolean): Roll {
  const settle = fx.p.settleTime;
  const total = Math.round(fx.p.bounces);
  const top = fx.p.bounceHeight * (calm ? 0.4 : 1);
  const dist = fx.p.distance;
  const flips = Math.max(calm ? 2 : 3, Math.round(calm ? Math.min(fx.p.tumble, 5) : fx.p.tumble));
  const apex = (k: number): number => top * DECAY ** k;
  // Arc 0 is the second half of the first throw (from its high point down to the felt); arcs 1 to total - 1 are whole
  // bounces. An arc lasts as long as its fall takes, which grows with the square root of its height.
  const weights = Array.from({ length: total }, (_, k) => (k === 0 ? 1 : 2) * Math.sqrt(apex(k)));
  const sum = weights.reduce((a, b) => a + b, 0);
  const ends: number[] = [];
  weights.reduce((acc, w) => {
    ends.push(acc + (w / sum) * AIR);
    return acc + (w / sum) * AIR;
  }, 0);
  // How far along the felt the cube is: quick at first, slowing to a stop.
  const along = (tau: number): number => 1 - (1 - clamp01(tau)) ** 1.3;
  const landings = ends.map((e, k) => ({ t: e * settle, x: -dist * (1 - along(e)), h: apex(k) }));
  const yaw = fx.rand.sign() * (calm ? 0.12 : 0.45);
  return {
    settle,
    landings,
    x: (t) => -dist * (1 - along(t / settle)),
    y: (t) => {
      const tau = t / settle;
      if (tau >= AIR) return 0;
      let start = 0;
      for (let k = 0; k < total; k += 1) {
        const end = ends[k] ?? AIR;
        if (tau <= end) {
          const q = (tau - start) / (end - start);
          const s = k === 0 ? 0.5 + 0.5 * q : q;
          return 4 * apex(k) * s * (1 - s);
        }
        start = end;
      }
      return 0;
    },
    // How much the cube is squashed against the felt just after each landing.
    squash: (t) => landings.reduce((worst, l, k) => (t >= l.t ? Math.max(worst, (k === total - 1 ? 0.14 : 0.22) * Math.sqrt(l.h / Math.max(top, 0.01)) * clamp01(1 - (t - l.t) / 0.09)) : worst), 0),
    // How far the tumble has turned, in half turns. The face changes at each whole number, when the cube is edge-on.
    phase: (t) => 0.5 + flips * (1 - (1 - clamp01(t / (settle * AIR))) ** 2.2),
    yaw: (t) => {
      const a = clamp01(t / (settle * AIR));
      return yaw * (1 - a) * Math.sin(a * 9);
    },
  };
}

/** The numbers on each face the cube shows as it turns, and the one it lands on. */
function faceList(fx: Fx<Param>, flips: number): number[] {
  const faces = Math.round(fx.p.faces);
  const land = fx.p.result >= 1 ? Math.min(faces, Math.round(fx.p.result)) : 1 + fx.rand.int(faces);
  const seq: number[] = [];
  for (let i = 0; i < flips; i += 1) {
    let f = 1 + fx.rand.int(faces);
    if (i > 0 && f === seq[i - 1]) f = (f % faces) + 1;
    seq.push(f);
  }
  if (seq[flips - 1] === land) seq[flips - 1] = (land % faces) + 1;
  seq.push(land);
  return seq;
}

function tabletop(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const half = fx.p.dieSize;
  const dist = fx.p.distance;
  const flips = Math.max(calm ? 2 : 3, Math.round(calm ? Math.min(fx.p.tumble, 5) : fx.p.tumble));
  // Drawn first, so the numbers it asks the play's random stream for come in the same order every time.
  const faceAt = faceList(fx, flips);
  const r = roll(fx, calm);
  const S = r.settle;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const exitAt = DURATION - TAIL - EXIT;
  // Every part grows in over the first moments and shrinks away at the end, solid: a fade would be a ghost in flat themes.
  const life = (t: number): number => {
    const grow = 0.45 + 0.55 * ease.out(clamp01(t / 0.12));
    const gone = 1 - ease.in(clamp01((t - exitAt) / EXIT));
    return grow * gone;
  };
  // Unrecoloured, the mat is green felt; given colours, it takes the deeper shade, so the cube still stands out from it.
  const own = (part: string, role: Role): Role => (fx.recoloured(part) ? role : 'good');
  const feltPaint = own('felt', 'secondary');
  const dustPaint = own('dust', 'secondary');
  const glintValue = (t: number): number => {
    if (t >= S) return fx.p.glint * ease.out(clamp01(1 - (t - S) / 0.45));
    const ph = r.phase(t);
    return fx.p.glint * 0.75 * (1 - (ph - Math.floor(ph))) ** 3;
  };
  const faceNow = (t: number): number => faceAt[Math.min(flips, Math.floor(r.phase(t)))] ?? 1;

  // The felt the cube rolls across: a rounded mat that opens under the throw and is gone at the end.
  const reach = dist / 2 + half + 0.55;
  const gone = (t: number): number => 1 - ease.in(clamp01((t - exitAt) / EXIT));
  fx.shape(roundPad, {
    name: 'felt', dur: DURATION, pos: (u) => [(-dist / 2) * gone(u * DURATION), 0], space: 'ground',
    size: [(u) => reach * gone(u * DURATION) * (0.82 + 0.18 * ease.out(clamp01(u * DURATION / 0.2))), (u) => (0.95 + half * 1.2) * gone(u * DURATION)],
    color: feltPaint, color2: fx.recoloured() ? 'accent' : 'secondary', glow: 0, alpha: flat ? 1 : 0.42,
    p: { round: 0.22, trim: 0.12, grain: flat ? 0 : 0.22, soft: 0 },
  });

  // The shadow on the felt: wide and faint while the cube is high, shrinking to a tight square under it at rest.
  const near = (t: number): number => 1 - clamp01(r.y(t) / Math.max(0.2, fx.p.bounceHeight * (calm ? 0.4 : 1)));
  fx.shape(roundPad, {
    name: 'shadow', dur: DURATION, space: 'ground',
    pos: (u) => [r.x(u * DURATION), 0],
    size: (u) => {
      const t = u * DURATION;
      return half * (1 + 0.8 * (1 - near(t))) * life(t) * (0.8 + 0.2 * fx.p.shadow);
    },
    color: 'dark', color2: 'dark', glow: 0,
    alpha: (u) => {
      const t = u * DURATION;
      return clamp01((0.28 + 0.34 * near(t)) * fx.p.shadow);
    },
    p: { round: 0.12, trim: 0, grain: 0, soft: 0.5 },
  });

  // The cube. Its width pinches as it turns edge-on, and the face changes there; it ends square on, still, one face up.
  fx.shape(dieFace, {
    name: 'die', dur: DURATION,
    pos: (u) => {
      const t = u * DURATION;
      const sq = r.squash(t);
      return [r.x(t), half * (1 - sq) + r.y(t)];
    },
    size: [
      (u) => {
        const t = u * DURATION;
        const turn = 0.55 + 0.45 * Math.abs(Math.sin(Math.PI * r.phase(t)));
        return (half / FILL) * life(t) * turn * (1 + r.squash(t) * 0.6);
      },
      (u) => {
        const t = u * DURATION;
        return (half / FILL) * life(t) * (1 - r.squash(t));
      },
    ],
    rot: (u) => r.yaw(u * DURATION),
    color: 'primary', color2: 'core', color3: 'accent', glow: 0.5,
    p: { face: (u) => faceNow(u * DURATION), glint: (u) => glintValue(u * DURATION), half: FILL, round: 0.22, pip: 1 },
  });

  // A short streak of the cube's own path, so the throw reads as one motion.
  if (!calm) {
    const lag = 0.2;
    fx.ribbon({
      name: 'streak', dur: DURATION,
      path: (s, u) => {
        const t = Math.max(0, Math.min(S, u * DURATION - lag * (1 - s)));
        return [r.x(t), half + r.y(t)];
      },
      width: (u) => {
        const t = u * DURATION;
        return 0.9 * half * 2 * life(t) * (1 - ease.in(clamp01((t - S) / (lag * 0.8))));
      },
      taper: (s) => s ** 0.8,
      color: ['accent', 'primary'], alpha: (u) => (u * DURATION < DURATION - 0.1 ? (pix ? 1 : 0.6) : 0), glow: 0.7, segments: 24,
    });
  }

  // Each landing: a ring on the felt, a puff of fibres and a knock.
  r.landings.forEach((l, k) => {
    const strong = Math.sqrt(l.h / Math.max(0.01, fx.p.bounceHeight * (calm ? 0.4 : 1)));
    const w = 0.5 + 0.5 * strong;
    const at = Math.min(l.t, DURATION - 0.5);
    if (!calm) {
      if (flat) {
        fx.shape(solidRing, {
          name: 'dust', at, dur: 0.24, space: 'ground', pos: [l.x, 0], size: (0.7 + 0.5 * half) * (0.6 + 0.6 * w), color: 'primary', color2: 'core', glow: 0,
          p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.12 * chunk, 0) },
        });
      } else {
        fx.shape(ring, {
          name: 'dust', at, dur: 0.26, space: 'ground', pos: [l.x, 0], size: (0.7 + 0.5 * half) * (0.6 + 0.6 * w), color: 'primary', color2: 'core', glow: 0.7,
          alpha: fall(0.15, ease.out) , p: { radius: ramp(0.2, 0.92, ease.outCubic), width: ramp(0.14, 0.02, ease.out) },
        });
      }
    }
    fx.sprites({
      name: 'dust', at, sprite: 'puff', count: Math.round((4 + 6 * w) * n), emit: 0.04, life: [0.22, 0.4],
      from: { shape: 'box', w: half * 1.4, h: 0.05, at: [l.x, 0.06] }, dir: Math.PI / 2, spread: 2.6, speed: [0.5 + 0.8 * w, 1.2 + 1.6 * w],
      gravity: 5, drag: 3, size: [0.05 + 0.05 * half, 0.1 + 0.1 * half], sizeOver: fall(0.15), rot: [0, 6.28],
      color: [dustPaint, 'accent', 'core'], alphaOver: pix ? undefined : keys([0, 0.9], [0.7, 0.6], [1, 0]), glow: 0.25,
    });
    fx.sound('hit', { at, volume: 0.85 * 0.62 ** k, pitch: 1 + 0.18 * k });
  });

  // The pips flash as it settles: a few sparks off the face, a light and a bell.
  if (fx.p.glint > 0) {
    fx.sprites({
      name: 'glints', at: S, sprite: 'spark', count: Math.round(8 * fx.p.glint * n), emit: 0.06, life: [0.22, 0.42],
      from: { shape: 'ring', r: half * 1.05, at: [0, half] }, speed: [0.9, 1.8 + 0.8 * half], drag: 3.5,
      size: [0.05, 0.08], aspect: [1.8, 2.6], sizeOver: fall(0.3), color: ['core', 'accent', 'primary', 'core'], glow: 1,
    });
  }
  fx.light({ name: 'light', at: S, dur: 0.5, pos: [0, half], color: 'primary', intensity: keys([0, 0], [0.15, 0.9], [1, 0]), radius: 2 + 2 * half });
  fx.sound('sparkle', { at: Math.min(S, DURATION - 0.5), volume: 0.4 });
}

export default defineEffect({
  id: 'ambient.tabletop',
  title: 'Cards, dice and tabletop games',
  category: 'ambient',
  use: 'A die is thrown on a game table: it tumbles across the felt, flashes its pips, and stops with one face up. Play it where the die comes to rest, or with the rolling die in your own art on top.',
  find: {
    en: ['dice roll', 'die', 'tumbling cube', 'tabletop', 'board game', 'roll the dice', 'casino', 'craps', 'felt table', 'random result'],
    zh: ['掷骰子', '骰子', '桌游', '赌场', '桌面游戏', '滚动'],
  },
  events: ['item.drop', 'land'],
  timing: 'once',
  duration: DURATION,
  extent: 2.5,
  center: [-1.2, 0.8],
  extentMax: 4.4,
  source: 'tabletop/tumbling-cube-settles',
  params: {
    faces: { default: 6, min: 2, max: 6, about: 'How many different faces the cube flashes as it turns: 6 for an ordinary die, 2 for a coin-like flip. Rounded to a whole number.' },
    result: { default: 0, min: 0, max: 6, about: 'The face it stops on (never more than faces); 0 lets the play\'s seed choose. Rounded to a whole number.' },
    bounceHeight: { default: 1.1, min: 0.3, max: 2, about: 'How high the first throw arcs, in units; each bounce after it is lower.' },
    bounces: { default: 3, min: 1, max: 5, about: 'How many times it lands on the felt before it stops. Rounded to a whole number.' },
    settleTime: { default: 1, min: 0.6, max: 1.4, about: 'Seconds from the throw until the cube is at rest.' },
    distance: { default: 2.4, min: 1, max: 4, about: 'How far across the felt it travels, in units, ending at the play\'s point.' },
    dieSize: { default: 0.5, min: 0.3, max: 0.9, about: 'Half the width of the cube, in units.' },
    tumble: { default: 9, min: 3, max: 16, about: 'How many times its face changes on the way; more is a faster spin. Rounded to a whole number.' },
    glint: { default: 1, min: 0, max: 1.5, about: 'How brightly the pips flash as faces change and when it settles; 0 for none, and no sparks.' },
    shadow: { default: 1, min: 0.3, max: 1.5, about: 'How dark and how large the shadow under the cube is.' },
  },
  variants: {
    casino: {
      about: 'A red die with white pips and gold edges on deep green baize, thrown hard.',
      colors: ['#d8222c', '#0c6b3c', '#f2c24b', '#ffffff'], params: { bounces: 4, distance: 3, tumble: 12, settleTime: 1.1 },
    },
    bone: {
      about: 'An old ivory die with dark pips and a plain streak, tumbling on a worn dark-green mat.',
      colors: ['#efe3c2', '#2c5a3a', '#a38f5c', '#2a2118'], params: { dieSize: 0.62, tumble: 7, glint: 0.4 },
    },
    lazy: {
      about: 'A lazy roll: a low toss that rolls slowly to a stop, with few flips and a soft glint.',
      params: { bounceHeight: 0.5, bounces: 2, settleTime: 1.4, tumble: 5, glint: 0.5, distance: 1.8 }, parts: { streak: { off: true } },
    },
    hurl: {
      about: 'A wild throw: a high arc, many bounces, a blur of faces and a long slide.',
      colors: ['#ff8a1f', '#7a2d00', '#ffd23f', '#fff7d6'], params: { bounceHeight: 1.9, bounces: 5, distance: 3.8, tumble: 15, settleTime: 1.3, shadow: 1.4 },
    },
    lucky: {
      about: 'A golden die that always lands on six, with a strong flash and no streak.',
      colors: ['#ffcb3b', '#1f7a4a', '#fff0a0', '#ffffff'], params: { result: 6, glint: 1.5, dieSize: 0.7, bounceHeight: 0.8 }, parts: { streak: { off: true } },
    },
  },
  build(fx) {
    tabletop(fx, false);
  },
  reduced(fx) {
    tabletop(fx, true);
  },
});
