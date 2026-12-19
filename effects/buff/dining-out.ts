import { clamp01, defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { cressLeaf } from '../../shapes/buff-cress.ts';

const UP = Math.PI / 2;
const DURATION = 2.6;
// Seconds: the tweezers arrive at the leaf, close on it, carry it, and the length of one lowering and one retreat.
const ARRIVE = 0.4;
const GRIP = 0.15;
const CARRY = 0.6;
const LOWER = 0.25;
const RETREAT = 0.45;
const TAU = Math.PI * 2;

type V = readonly [number, number];
const mixV = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

export default defineEffect({
  id: 'buff.dining-out',
  title: 'Tweezer garnish',
  category: 'buff',
  kind: 'jolt',
  objects: ['leaf', 'tweezers'],
  use: 'A dish is finished by hand: a tool lifts one small herb leaf and sets it down on the plate. Play it with the origin at the spot where the leaf lands.',
  find: {
    en: ['garnish', 'tweezers', 'plating', 'fine dining', 'cress', 'herb leaf', 'cooking finish', 'restaurant', 'place item'],
    zh: ['摆盘', '镊子', '香草', '精致餐饮', '点缀', '放置'],
  },
  events: ['ui.confirm', 'item.drop', 'pickup.item'],
  source: 'dining-out/tweezer-garnish',
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  center: [0.2, 1],
  // At the highest lift the tweezers arc up to 2.2 units and stand 2.4 above the leaf; the longest tweezers reach 3.5.
  extentMax: 4.9,
  params: {
    placementDelay: { default: 0.15, min: 0, max: 0.6, about: 'Seconds the leaf hovers over its place before the tweezers lower it; 0 sets it down at once.' },
    herbs: { default: 4, min: 0, max: 12, about: 'How many tiny herb flecks fall with the leaf as it is set down; 0 for none.' },
    lightAngle: { default: 50, min: 0, max: 360, about: 'Where the light comes from, in degrees: the oily shine sits on that side of the leaf and tip.' },
    leafSize: { default: 1, min: 0.6, max: 1.8, about: 'Size of the leaf; 1 is about half a unit across.' },
    leafAngle: { default: 35, min: -70, max: 70, about: 'How far the leaf is turned, in degrees, when it is set down: 0 stands it upright.' },
    liftHeight: { default: 0.9, min: 0.3, max: 1.6, about: 'How high the tweezers carry the leaf above the plate, in units.' },
    reach: { default: 1, min: 0.6, max: 1.6, about: 'Length of the tweezers and how far apart the pick-up and the set-down spots are.' },
    shine: { default: 1, min: 0, max: 1, about: 'Strength of the oil film shine on the leaf and the tweezer tip; 0 for none.' },
  },
  variants: {
    micro: {
      about: 'A small ruby-red micro leaf placed quickly with the tweezers close in, for a small plate or a crowded dish.',
      speed: 1.3, colors: ['#d4357a', '#7a1245', '#ffd23c', '#ffffff'], params: { leafSize: 0.9, herbs: 2, reach: 0.7, liftHeight: 0.5 },
    },
    slow: {
      about: 'A slow, deliberate placement: the leaf hovers a long beat before it is set down.',
      params: { placementDelay: 0.6, liftHeight: 1.3, herbs: 8 }, speed: 0.8,
    },
    truffle: {
      about: 'A dark, glossy garnish for a rich dish: a violet leaf under a strong oil shine, with a wide, low carry.',
      colors: ['#6b3fa0', '#2a1445', '#e8c8ff', '#fff4ff'], params: { shine: 1, liftHeight: 0.5, leafAngle: -45, herbs: 6 },
    },
    herbShower: {
      about: 'A shower of chopped green herbs falls onto the plate to finish a dish.',
      colors: ['#58b72a', '#23732b', '#a3d83a', '#fff6d9'], density: 2.5, glow: 0.15,
      params: { placementDelay: 0, herbs: 12, leafSize: 1.65, reach: 0.6, shine: 0 },
      parts: {
        leaf: { off: true }, tweezers: { off: true }, oil: { off: true }, light: { off: true },
        herbs: { size: 3.5, speed: 0.55, delay: -0.7 },
        plate: { delay: -0.3, speed: 0.45, size: 1, colors: ['#eedbb3', '#fff3cd', '#fff8e9', '#ffffff'] },
      },
    },
    gold: {
      about: 'A gold-leaf finish: a bright golden leaf with a hot shine and fine flecks.',
      colors: ['#ffc83c', '#c27d12', '#fff0a8', '#ffffff'], params: { herbs: 10, leafSize: 1.2, leafAngle: 20 },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const R = fx.p.reach;
    const delay = fx.p.placementDelay;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const chunk = fx.look.chunk;
    const S = 0.62 * fx.p.leafSize;
    const lightRad = (fx.p.lightAngle * Math.PI) / 180;
    const tilt = (fx.p.leafAngle * Math.PI) / 180;
    // Where the leaf lies, where it is set down, how high it is carried and how the tweezers lie along their length.
    const A: V = [-0.95 * R, 0.1];
    const B: V = [0.4 * R, 0.1];
    const arm: V = [0.45 * R, 1.55 * R];
    const armLen = Math.hypot(arm[0], arm[1]);
    const lift = fx.p.liftHeight;
    // Times, in seconds: the tweezers reach the leaf, close, carry it over the plate, hover, lower it, let go, leave.
    const tGrip = ARRIVE;
    const tCarry = tGrip + GRIP;
    const tOver = tCarry + CARRY;
    const tLower = tOver + delay;
    const tDown = tLower + LOWER;
    const tAway = tDown + RETREAT;
    const FAR: V = [B[0] + 0.9 * R, B[1] + 1.8 * R];
    const START: V = [A[0] + 0.9 * R, A[1] + 1.8 * R];

    /** Where the tip of the tweezers is at time t. */
    const tip = (t: number): V => {
      if (t < tGrip) return mixV(START, A, ease.outCubic(clamp01(t / tGrip)));
      if (t < tCarry) return A;
      if (t < tOver) {
        const k = ease.inOut((t - tCarry) / CARRY);
        const p = mixV(A, [B[0], B[1] + 0.35], k);
        return [p[0], p[1] + lift * Math.sin(Math.PI * k)];
      }
      if (t < tLower) return [B[0], B[1] + 0.35];
      if (t < tDown) return mixV([B[0], B[1] + 0.35], B, ease.inOut((t - tLower) / LOWER));
      return mixV(B, FAR, ease.in(clamp01((t - tDown) / RETREAT)));
    };
    /** How far open the tweezers are at the tips, in units. */
    const gap = (t: number): number => {
      if (t < tGrip) return 0.5 * R * ease.out(clamp01(t / (tGrip * 0.7)));
      if (t < tCarry) return 0.5 * R * (1 - ease.out((t - tGrip) / GRIP)) + 0.03;
      if (t < tDown) return 0.03;
      return 0.03 + 0.4 * R * ease.out(clamp01((t - tDown) / 0.2));
    };
    /** Whether the leaf rides the tips (1) or lies where it was put. */
    const held = (t: number): number => (t >= tCarry && t < tDown ? 1 : 0);
    const leafPos = (t: number): V => {
      if (t < tCarry) return [A[0], A[1] + 0.3 * S * 2];
      if (held(t) > 0) {
        const p = tip(t);
        return [p[0], p[1] + 0.3 * S * 2 - 0.12];
      }
      return [B[0], B[1] + 0.3 * S * 2];
    };
    const leafRot = (t: number): number => {
      const a0 = 0.15;
      if (t < tCarry) return a0;
      if (t < tOver) return a0 + (tilt - a0) * ease.inOut((t - tCarry) / CARRY);
      return tilt;
    };
    const u2t = (u: number): number => u * DURATION;

    // The painting: unrecoloured a cress leaf is green, as its meaning asks; given colours of its own the leaf takes the
    // main colour, the veins and tweezers the second and the oil shine the third, so a list shows all of its colours.
    const leafPaint: Role = fx.recoloured('leaf') ? 'primary' : 'good';
    const shineLevel = fx.p.shine;

    // The leaf, flat on the plate first, then lifted, carried and set down at its angle.
    fx.shape(cressLeaf, {
      name: 'leaf', pos: (u) => leafPos(u2t(u)), size: (u) => S * ease.outBack(clamp01(u * DURATION / 0.3)) * (1 - 0.7 * ease.in(clamp01((u * DURATION - 2.2) / 0.4))),
      rot: (u) => leafRot(u2t(u)), color: leafPaint, color2: 'secondary', color3: 'accent', glow: 0.5,
      alpha: keys([0, 0], [0.04, 1], [0.84, 1], [1, 0]),
      p: { light: lightRad - leafRot(0) + UP * 0, glint: (u) => shineLevel * keys([0, 0.3], [0.3, 0.45], [0.55, 0.8], [0.7, 1])(u), curl: 0.4, bloom: 1 },
    });

    // The tweezers: two thin steel arms joined at the top, opening at the tips.
    const armPath = (side: number) => (s: number, u: number): [number, number] => {
      const t = u2t(u);
      const p = tip(t);
      const g = gap(t) * 0.5 * side;
      const k = 1 - s;
      // Perpendicular to the arm, so the arms open about their own line.
      const px = -arm[1] / armLen;
      const py = arm[0] / armLen;
      return [p[0] + arm[0] * k + px * g * s, p[1] + arm[1] * k + py * g * s];
    };
    const fadeIn = keys([0, 0], [0.1, 1], [0.9, 1], [1, 0]);
    for (const side of [-1, 1]) {
      fx.ribbon({
        name: 'tweezers', path: armPath(side), width: (u) => 0.13 * fadeIn(u) * (flat ? 1 : 0.9), taper: (s) => 0.5 + 0.5 * s,
        color: ['secondary', 'accent', 'core'], alpha: fadeIn, glow: 0.4, segments: 20,
      });
    }

    // The oil film: a glint at the tip of the tweezers as they lift the leaf, flaring again as the leaf settles.
    const glintAt = (t: number): V => {
      const p = leafPos(t);
      return [p[0] + 0.22 * S * 2 * Math.cos(lightRad), p[1] + 0.3 * S * 2 + 0.22 * S * 2 * Math.sin(lightRad)];
    };
    const pulse = (t: number): number => {
      const a = clamp01(1 - Math.abs(t - (tDown + 0.12)) / 0.28);
      const b = clamp01(1 - Math.abs(t - (tCarry + 0.1)) / 0.2) * 0.6;
      return Math.max(a, b);
    };
    fx.shape(burst, {
      name: 'oil', pos: (u) => glintAt(u2t(u)), size: (u) => (0.12 + 0.4 * pulse(u2t(u))) * (0.6 + 0.8 * shineLevel) * fx.p.leafSize,
      rot: (u) => u * 2, color: 'core', color2: 'accent', alpha: (u) => (shineLevel > 0 ? clamp01(pulse(u2t(u)) * 1.6) : 0),
      glow: 1, p: { radius: 0.9, spikes: 4, sharp: 2.2, inner: 0.12, jitter: 0 },
    });
    if (soft) {
      fx.shape(glow, {
        name: 'oil', pos: (u) => glintAt(u2t(u)), size: (u) => (0.2 + 0.5 * pulse(u2t(u))) * fx.p.leafSize,
        color: 'accent', color2: 'core', alpha: (u) => 0.55 * shineLevel * pulse(u2t(u)), glow: 1, p: { power: 1.8 },
      });
    }

    // A ring spreads on the plate where the leaf comes to rest, solid in the flat themes.
    if (flat) {
      fx.shape(solidRing, {
        name: 'plate', space: 'ground', at: tDown, dur: 0.45, pos: [B[0], B[1] - 0.05], size: 0.9 * fx.p.leafSize, color: 'secondary', color2: 'core', glow: 0,
        p: { radius: (u) => 0.25 + 0.65 * ease.outCubic(u), width: (u) => 0.08 * chunk * (1 - u) },
      });
    } else {
      fx.shape(ring, {
        name: 'plate', space: 'ground', at: tDown, dur: 0.5, pos: [B[0], B[1] - 0.05], size: 0.9 * fx.p.leafSize, color: 'secondary', color2: 'core',
        alpha: fall(0.15, ease.out), glow: 0.7, p: { radius: (u) => 0.2 + 0.7 * ease.outCubic(u), width: (u) => 0.12 * (1 - 0.8 * u) },
      });
    }

    // Tiny herb flecks that shake loose and settle onto the plate round the leaf.
    fx.sprites({
      name: 'herbs', sprite: 'shard', at: tDown - 0.05, count: fx.p.herbs * n, emit: 0.1, life: [0.4, 0.8],
      from: { shape: 'disc', r: 0.2 * fx.p.leafSize, at: [B[0], B[1] + 0.35] }, dir: UP, spread: 2.4, speed: [0.4, 1.3], gravity: 5, drag: 1.5,
      size: [0.04, 0.075], sizeOver: keys([0, 0.8], [0.7, 1], [1, 0]), rot: [0, TAU], spin: [-5, 5], color: [leafPaint, leafPaint, 'accent', 'secondary'], glow: 0.3,
    });

    fx.light({ name: 'light', at: tCarry, dur: 1.5, pos: [B[0], 0.9], color: 'accent', intensity: keys([0, 0.2], [0.5, 0.6], [1, 0]), radius: 2.5 });
    fx.sound('pop', { at: tCarry, volume: 0.3, pitch: 1.4 });
    fx.sound('pop', { at: tDown, volume: 0.5 });
    fx.sound('sparkle', { at: tDown + 0.05, volume: 0.5 });
  },
});
