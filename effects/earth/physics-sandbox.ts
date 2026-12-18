import { bump, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { mannequinPart, stepLadder } from '../../shapes/earth-mannequin.ts';
import { solidRing } from '../../shapes/solid.ts';

/** The whole play, in seconds. */
const D = 2.6;
// When the mannequin is let go.
const RELEASE = 0.25;
// The last seconds, in which the heap shrinks away.
const VANISH = 0.4;
// The pieces, in the order the pose is kept: the torso, the head, then the arms (upper and fore, left then right),
// then the legs the same way.
const NAMES = ['torso', 'head', 'armLU', 'armLF', 'armRU', 'armRF', 'legLU', 'legLF', 'legRU', 'legRF'] as const;
type Piece = (typeof NAMES)[number];
// Standing, each piece's angle in the world, in radians (up is pi/2): not quite straight, so the pose is not a statue.
const STIFF = [Math.PI / 2, Math.PI / 2, -1.64, -1.62, -1.5, -1.52, -1.63, -1.61, -1.51, -1.53];
// Length of the straight part between joints (units at size 1), and the radius, of each piece.
const LEN = [0.55, 0, 0.36, 0.34, 0.36, 0.34, 0.45, 0.45, 0.45, 0.45];
const RAD = [0.16, 0.15, 0.07, 0.065, 0.07, 0.065, 0.09, 0.08, 0.09, 0.08];
// The part each piece belongs to, and the colours of that part.
const PART: Record<Piece, string> = {
  torso: 'torso', head: 'head', armLU: 'arms', armLF: 'arms', armRU: 'arms', armRF: 'arms', legLU: 'legs', legLF: 'legs', legRU: 'legs', legRF: 'legs',
};
// Standing height of the pelvis above the feet, and the height it settles to in the heap.
const HIP = 0.98;
const HEAP = 0.2;
// Frequency of a joint's swing as it folds, in radians a second.
const SWING = 11;

/** How far a joint has come, from 1 (still stiff) to 0 (settled), `x` seconds after it was let go: a damped swing. */
function loosen(x: number, damp: number): number {
  return x <= 0 ? 1 : Math.exp(-damp * x) * Math.cos(SWING * x);
}

export default defineEffect({
  id: 'earth.physics-sandbox',
  title: 'Limp drop test',
  category: 'earth',
  kind: 'figure',
  objects: ['ladder', 'torso', 'head', 'arms', 'legs'],
  use: 'A stiff wooden mannequin is let go from a stepladder and collapses into a loose heap. Play it where a physics toy lands a ragdoll, or as a funny fail; place it at the foot of the ladder.',
  find: {
    en: ['ragdoll', 'mannequin drop', 'drop test', 'physics sandbox', 'floppy fall', 'collapse', 'limp body', 'toy game', 'crash test dummy', 'wooden doll'],
    zh: ['布娃娃', '假人坠落', '物理沙盒', '摔倒', '软绵绵', '玩具游戏'],
  },
  events: ['land.heavy'],
  source: 'physics-sandbox/limp-drop-test',
  timing: 'once',
  duration: D,
  // The tall stack of ladder and figure stands above the foot of the ladder.
  extent: 2.6,
  center: [0, 1.5],
  extentMax: 4.9,
  params: {
    dropHeight: { default: 1.4, min: 0.6, max: 3, about: 'Height of the ladder platform the mannequin falls from, in units.' },
    limbSlack: { default: 1, min: 0.3, max: 1.8, about: 'How loose the joints are: low folds stiffly and settles fast, high flops far and swings on.' },
    size: { default: 1, min: 0.6, max: 1.6, about: 'Size of the mannequin, as a share of the usual size.' },
    sprawl: { default: 1, min: 0.4, max: 1.6, about: 'How far the limbs spread in the heap and how far it slides.' },
    stagger: { default: 1, min: 0.3, max: 2.2, about: 'How far apart the joints fold: low is nearly at once, high one by one.' },
    bounce: { default: 0.4, min: 0, max: 1, about: 'How much the heap hops on landing; 0 for none.' },
    tumble: { default: 0.4, min: -1, max: 1, about: 'How far the mannequin tips as it falls and which way: negative to the left, 0 straight down.' },
    dust: { default: 10, min: 0, max: 24, about: 'Puffs of dust the landing kicks up; 0 for none.' },
  },
  variants: {
    crashTest: {
      about: 'A yellow crash-test dummy from a high platform, landing hard and bouncing.',
      colors: ['#f2c230', '#e3452b', '#1d1d1d', '#fff1c0'], params: { dropHeight: 2.6, bounce: 0.9, limbSlack: 0.7, dust: 18 },
    },
    rag: {
      about: 'A floppy rag doll: very loose joints that swing a long while, no bounce.',
      colors: ['#d9708a', '#6a3d8f', '#ffd36b'], params: { limbSlack: 1.7, stagger: 1.8, bounce: 0, sprawl: 1.4 },
    },
    puppetShake: {
      about: 'A painted puppet hits the floor and its loose limbs shake before settling.',
      colors: ['#e24636', '#315da6', '#f6a735', '#ffe0a3'], speed: 2.25,
      parts: { ladder: { off: true } },
      params: { dropHeight: 0.6, size: 1.5, limbSlack: 1.8, stagger: 1.75, bounce: 1, sprawl: 0.65, tumble: 0, dust: 0 },
    },
    mini: {
      about: 'A small toy figure dropped from a short step, with no dust and no bounce.',
      params: { size: 0.8, dropHeight: 0.9, dust: 0, bounce: 0 },
    },
    stiff: {
      about: 'A stiff figure that tips straight over and clatters down almost in one piece.',
      params: { limbSlack: 0.35, stagger: 0.3, tumble: 0, sprawl: 0.5, bounce: 0.7 },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const k = fx.p.size;
    const H = fx.p.dropHeight;
    const slack = fx.p.limbSlack;
    // The fall: the game's gravity sets how long it takes, held to a range that suits the play.
    const g = 16 * Math.min(3, Math.max(0.15, Math.abs(fx.look.gravity)));
    const fallTime = Math.min(0.9, Math.sqrt((2 * H) / g));
    const land = RELEASE + fallTime;

    // Choices made once per play, in a fixed order, so every parameter can move without changing them.
    const roll = fx.rand.sign();
    const targets: number[] = [];
    const torsoRest = roll > 0 ? fx.rand.range(0.05, 0.4) : Math.PI - fx.rand.range(0.05, 0.4);
    targets.push(torsoRest, torsoRest + fx.rand.range(-0.9, 0.9));
    // In the heap the limbs lie more or less along the floor: arms any way, legs mostly away from the head.
    const away = torsoRest < Math.PI / 2 ? Math.PI : 0;
    for (let i = 2; i < 6; i++) targets.push(i % 2 === 0 ? (fx.rand.sign() > 0 ? 0 : Math.PI) + fx.rand.range(-1, 1) : 0);
    for (let i = 6; i < 10; i++) targets.push(i % 2 === 0 ? away + fx.rand.range(-0.9, 0.9) : 0);
    for (let i = 3; i < 10; i += 2) targets[i] = (targets[i - 1] ?? 0) + fx.rand.range(-1.3, 1.3);
    const keysRand = NAMES.map(() => fx.rand.next());
    const order = NAMES.map((_, i) => keysRand.filter((v) => v < (keysRand[i] ?? 0)).length);
    const side = Math.abs(fx.p.tumble) > 0.05 ? Math.sign(fx.p.tumble) : roll;
    // The final tilt of the fall, and the amount each piece goes to its resting angle, by how loose the joints are.
    const tilt = -side * Math.abs(fx.p.tumble) * 0.5;
    const reach = Math.min(1, Math.max(0.3, 0.9 * slack * fx.p.sprawl));
    const damp = 7 / (0.4 + 0.6 * slack);
    const rest = STIFF.map((s, i) => {
      const amount = i < 2 ? Math.min(1, Math.max(0.35, 0.9 * slack)) : reach;
      // Turn the short way round to the resting angle.
      const turn = (((((targets[i] ?? s) - s) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
      return s + turn * amount;
    });
    const delay = (i: number): number => ((order[i] ?? 0) / NAMES.length) * 0.3 * fx.p.stagger;

    // The figure at time t: for each piece, its middle and its angle.
    const pose = (t: number): { x: number; y: number; a: number }[] => {
      const flight = t < RELEASE ? 0 : Math.min(1, (t - RELEASE) / fallTime);
      const tipping = tilt * ease.in(flight);
      const tau = t - land;
      const feet = t < land ? H * (1 - flight * flight) : 0;
      const stand = feet + HIP * k;
      let px = 0;
      let py = stand;
      if (tau > 0) {
        const hop = fx.p.bounce * 0.6 * Math.sqrt(H) * Math.abs(Math.sin(8 * tau)) * Math.exp(-3.5 * tau) * k;
        py = HEAP * k + (HIP * k - HEAP * k) * loosen(tau, damp) + hop;
        px = side * 0.8 * k * fx.p.sprawl * (1 - Math.exp(-4 * tau));
      }
      const ang = STIFF.map((s, i) => {
        const from = s + tilt * ease.in(1) * (t >= land ? 1 : 0) + (t < land ? tipping : 0);
        return tau > 0 ? (rest[i] ?? s) + (from - (rest[i] ?? s)) * loosen(tau - delay(i), damp) : from;
      });
      const a = (i: number): number => ang[i] ?? 0;
      const L = (i: number): number => (LEN[i] ?? 0) * k;
      const dir = (i: number): [number, number] => [Math.cos(a(i)), Math.sin(a(i))];
      const [dx, dy] = dir(0);
      const perp: [number, number] = [dy, -dx];
      const out: { x: number; y: number; a: number }[] = [];
      out[0] = { x: px + (dx * L(0)) / 2, y: py + (dy * L(0)) / 2, a: a(0) };
      const neck: [number, number] = [px + dx * L(0), py + dy * L(0)];
      const [hx, hy] = dir(1);
      out[1] = { x: neck[0] + hx * 0.2 * k, y: neck[1] + hy * 0.2 * k, a: a(1) };
      const chain = (i: number, sx: number, sy: number): void => {
        const [ux, uy] = dir(i);
        const [fx2, fy2] = dir(i + 1);
        out[i] = { x: sx + (ux * L(i)) / 2, y: sy + (uy * L(i)) / 2, a: a(i) };
        const ex = sx + ux * L(i);
        const ey = sy + uy * L(i);
        out[i + 1] = { x: ex + (fx2 * L(i + 1)) / 2, y: ey + (fy2 * L(i + 1)) / 2, a: a(i + 1) };
      };
      const shoulderX = neck[0] - dx * 0.07 * k;
      const shoulderY = neck[1] - dy * 0.07 * k;
      chain(2, shoulderX - perp[0] * 0.2 * k, shoulderY - perp[1] * 0.2 * k);
      chain(4, shoulderX + perp[0] * 0.2 * k, shoulderY + perp[1] * 0.2 * k);
      chain(6, px - perp[0] * 0.1 * k, py - perp[1] * 0.1 * k);
      chain(8, px + perp[0] * 0.1 * k, py + perp[1] * 0.1 * k);
      // Nothing goes under the floor: the heap rests on whatever of it is lowest.
      let low = 0;
      out.forEach((q, i) => {
        const reachY = Math.abs(Math.sin(q.a)) * (L(i) / 2);
        low = Math.min(low, q.y - reachY - (RAD[i] ?? 0) * k);
      });
      return out.map((q) => ({ x: q.x, y: q.y - low, a: q.a }));
    };

    // How much of its size a piece has: it grows in at the start and the heap shrinks away at the end.
    const present = keys([0, 0], [0.04, 1], [1 - VANISH / D, 1], [1 - 0.02 / D, 0]);
    const gone = (u: number): number => present(u);
    const colours: Record<string, { color: 'primary' | 'secondary' | 'accent' | 'core'; color2: 'primary' | 'secondary' | 'accent' | 'core' }> = {
      torso: { color: 'primary', color2: 'core' },
      head: { color: 'core', color2: 'primary' },
      arms: { color: 'accent', color2: 'core' },
      legs: { color: 'secondary', color2: 'core' },
    };

    // ---- the stepladder, the platform at the drop height
    const Q = Math.max(H / 2 + 0.15, 0.7);
    fx.shape(stepLadder, {
      name: 'ladder', pos: [0, H / 2], size: (u) => Q * gone(u), color: 'accent', color2: 'primary', glow: 0,
      p: { top: H / 2 / Q, bottom: -H / 2 / Q, wt: 0.32 / Q, wb: 0.62 / Q, rails: 0.1 / Q },
    });

    // ---- the mannequin, one capsule a piece
    NAMES.forEach((name, i) => {
      const half = ((LEN[i] ?? 0) * k) / 2;
      const r = (RAD[i] ?? 0.1) * k;
      const S = half + r + 0.05;
      const c = colours[PART[name]];
      if (!c) return;
      fx.shape(mannequinPart, {
        name: PART[name], size: (u) => S * gone(u), pos: (u) => {
          const q = pose(u * D)[i];
          return [q?.x ?? 0, q?.y ?? 0];
        },
        rot: (u) => pose(u * D)[i]?.a ?? 0, color: c.color, color2: c.color2, glow: 0.3,
        p: { len: half / S, r: r / S, joint: i === 1 ? 0 : 1 },
      });
    });

    // ---- the landing: a ring along the floor, a kick of dust and a thud
    if (fx.look.solid > 0) {
      fx.shape(solidRing, {
        name: 'dust', at: land, dur: 0.4, space: 'ground', size: (1.1 + 0.25 * H) * k, color: 'secondary', color2: 'primary', glow: 0,
        p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.12, 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'dust', at: land, dur: 0.4, space: 'ground', size: (1.1 + 0.25 * H) * k, color: 'secondary', color2: 'primary', glow: 0.5,
        alpha: keys([0, 0.7], [1, 0]), p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.12, 0.02), bloom: 0.5 },
      });
    }
    const pix = fx.look.theme.pixel > 0;
    fx.sprites({
      name: 'dust', at: land, sprite: 'puff', count: fx.p.dust * n, emit: 0.06, life: [0.4, 0.8],
      from: { shape: 'box', w: 1.2 * k, h: 0.05 }, dir: Math.PI / 2, spread: 1.7, speed: [0.8, 2.6], drag: 3,
      size: [0.14, 0.26], sizeOver: bump(0.3), alphaOver: pix ? undefined : fade(0.1, 0.5), color: ['accent', 'secondary'], glow: 0.2,
    });
    // The heap puffs away as it shrinks.
    fx.sprites({
      name: 'dust', at: D - VANISH, sprite: 'puff', count: fx.p.dust * 0.8 * n, emit: 0.1, life: [0.2, 0.35],
      from: { shape: 'box', w: 1.4 * k, h: 0.2 * k, at: [side * 0.7 * k * fx.p.sprawl, 0.15] }, dir: Math.PI / 2, spread: 1.4, speed: [0.5, 1.6], drag: 3,
      size: [0.12, 0.22], sizeOver: keys([0, 0.8], [0.3, 1], [1, 0]), alphaOver: pix ? undefined : fade(0.05, 0.3), color: ['primary', 'accent'], glow: 0.2,
    });

    fx.feel({ at: land, shake: Math.min(1, 0.1 + 0.06 * H), hitstop: 30 });
    fx.sound('heavy', { at: land, volume: Math.min(1, 0.5 + 0.15 * H) });
    fx.sound('pop', { at: D - VANISH, volume: 0.4 });
  },
});
