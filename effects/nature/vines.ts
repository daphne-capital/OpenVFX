import { clamp01, defineEffect, ease, fade, fall, hash01, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Rgb, Role, Vec2 } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';

type Params = 'vines' | 'height' | 'radius' | 'thickness' | 'curl' | 'flex' | 'leaves' | 'soil';

const UP = Math.PI / 2;
/** Two seconds: a whole number of frames at both 15 fps (toon) and 12 fps (pixel), matching the 2 s flex cycle. */
const PERIOD = 2;
/** Seconds the vines take to shoot out of the floor and curl round the legs. */
const OPEN = 0.3;
/** Seconds after stop() for the vines to wither, crack and drop as debris. */
const RELEASE = 0.72;
/** Margin on ground rings so their soft glow fades inside the quad. */
const ROOM = 1.22;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Periodic cinch curve over each 2 s hold: zero at u = 0 and u = 1 so the opening hands off seamlessly. */
function flexCurve(u: number): number {
  if (u <= 0.16 || u >= 0.84) return 0;
  if (u < 0.34) return ease.outCubic((u - 0.16) / 0.18);
  if (u < 0.54) return 1 - 0.12 * ((u - 0.34) / 0.2);
  return 0.88 * (1 - ease.inOut((u - 0.54) / 0.3));
}

interface VineSpec {
  baseAngle: number;
  dir: number;
  baseR: number;
  wrapR: number;
  heightMul: number;
  curlMul: number;
  swayPhase: number;
}

/** Deterministic geometry for one vine out of `count`, seeded per play. */
function vineSpec(seed: number, i: number, count: number, radius: number, curl: number): VineSpec {
  const h = (ch: number): number => hash01(seed, i + 1, ch);
  const spreadAngle = (i / count) * TAU + (h(1) - 0.5) * (TAU / count) * 0.45;
  return {
    baseAngle: spreadAngle,
    dir: i % 2 === 0 ? 1 : -1,
    baseR: radius * (0.86 + 0.26 * h(2)),
    wrapR: radius * (0.44 + 0.16 * h(3)),
    heightMul: 0.82 + 0.32 * h(4),
    curlMul: curl * (0.85 + 0.32 * h(5)),
    swayPhase: h(6) * TAU,
  };
}

/** Point along vine `v` at arc parameter `s` (0 ground .. 1 curled tip) and flex tension `cinch` (0..1). */
function vinePoint(v: VineSpec, s: number, height: number, cinch: number, swayU: number, calm: boolean): Vec2 {
  const tighten = 1 - 0.24 * cinch;
  const r = lerp(v.baseR, v.wrapR * tighten, ease.outCubic(s));
  const ang = v.baseAngle + v.dir * v.curlMul * TAU * (s ** 1.12) + v.dir * 0.22 * cinch * s;
  const sway = calm ? 0 : Math.sin(swayU * TAU + v.swayPhase + s * 4.5) * 0.045 * s * (1 + 0.5 * cinch);
  // Subtle inward tip hook at the end of the stem so the vine looks alive and grasping.
  const hook = s > 0.78 ? ((s - 0.78) / 0.22) ** 2 * 0.12 * v.baseR : 0;
  const x = Math.cos(ang) * Math.max(0.08, r - hook) + sway;
  const yBase = Math.sin(v.baseAngle) * v.baseR * 0.22;
  const climb = height * v.heightMul * (s ** 0.86) * (1 + 0.04 * cinch);
  const waveY = Math.sin(ang) * r * 0.14 * s;
  return [x, Math.max(-0.28 * v.baseR, yBase + climb + waveY)];
}

/** Shared builder for full and reduced-motion versions so both stay in sync. */
function make(fx: Fx<Params>, calm: boolean): void {
  const count = Math.round(fx.p.vines);
  const H = fx.p.height;
  const R = fx.p.radius;
  const W = fx.p.thickness;
  const curl = fx.p.curl;
  const flexAmt = calm ? 0 : fx.p.flex;
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;
  const k = Math.sqrt(fx.intensity);
  const playSeed = Math.floor(fx.rand.next() * 0x7fffffff) + 1;

  // Use core for luminous shoot tips on dark backdrops; on light backdrops core turns blue or yellow-orange.
  const hot: Role = fx.look.backdrop === 'dark' && lum(fx.look.rgb.core) > lum(fx.look.rgb.good) ? 'core' : 'good';
  const vinePaint: readonly Role[] = ['good', 'good', hot];
  const leafPaint: readonly Role[] = [hot, 'good', 'good'];

  const specs: VineSpec[] = [];
  for (let i = 0; i < count; i += 1) {
    specs.push(vineSpec(playSeed, i, count, R, curl));
  }

  // Stem taper: sturdy at the ground, gently swelling mid-coil, tapering cleanly into a grasping tendril tip.
  const stemTaper = (s: number): number => {
    const base = 1.05 - 0.65 * (s ** 1.15);
    const tip = s > 0.85 ? 1 - 0.65 * ((s - 0.85) / 0.15) : 1;
    return Math.max(0.16, base * tip);
  };

  // Close curves for standing layers: shrink cleanly to 0 before the release ends so flat themes leave no ghost;
  // vines also drop alpha to 0 once width hits 0 so no 0-width ribbon vertices remain submitted at the end.
  const vineClose = { size: keys([0, 1], [0.16, 0.92], [0.54, 0]), alpha: keys([0, 1], [0.54, 1], [0.56, 0]) };
  const rootClose = { size: keys([0, 1], [0.14, 1.06], [0.52, 0]) };
  const leafClose = { size: keys([0, 1], [0.38, 0]) };

  // ---- 1. Flattened floor root ring & soft mossy glow sitting right around the vine bases.
  if (soft) {
    fx.shape(glow, {
      name: 'roots', pos: [0, -0.02], size: [R * 1.22, R * 0.48], color: 'good', color2: hot, glow: 0.85,
      alpha: (u) => 0.24 + 0.16 * flexAmt * flexCurve(u), p: { power: 1.7 },
      close: { alpha: keys([0, 1], [0.52, 0]) },
    });
  }
  fx.shape(ring, {
    name: 'roots', loop: false, dur: 0.34, pos: [0, -0.02], size: [R * 1.25 * ROOM, R * 0.46 * ROOM],
    color: 'good', color2: hot, glow: 0.75, alpha: soft ? fall(0.2, ease.out) : 1,
    p: { radius: ramp(0.22 / ROOM, 0.92 / ROOM, ease.outCubic), width: ramp(0.16 / ROOM, 0, ease.out) },
  });
  fx.shape(ring, {
    name: 'roots', at: 0.08, pos: [0, -0.02], size: [R * 1.06 * ROOM, R * 0.38 * ROOM],
    color: 'good', color2: hot, glow: 0.55, alpha: soft ? 0.74 : 1,
    p: {
      radius: (u) => (0.84 - 0.07 * flexAmt * flexCurve(u)) / ROOM,
      width: (u) => ((0.08 * Math.sqrt(chunk)) * (1 + 0.22 * flexAmt * flexCurve(u))) / ROOM,
      bloom: soft ? 0.85 : 0.2,
    },
    close: rootClose,
  });

  // ---- 2. Opening burst of soil clods & puffs as the vines erupt from the floor in 0.3 s.
  if (fx.p.soil >= 1) {
    fx.sprites({
      name: 'soil', loop: false, sprite: 'shard', count: fx.p.soil * k, emit: 0.08, life: [0.28, 0.48],
      from: { shape: 'box', w: R * 1.75, h: R * 0.34, at: [0, 0] }, dir: UP, spread: 1.35, speed: [2.6, 5.2], drag: 2.2, gravity: 11,
      size: soft ? [0.075, 0.125] : [0.052, 0.088], aspect: [1.1, 1.8], rot: [0, TAU], spin: [-8, 8],
      sizeOver: keys([0, 0.5], [0.15, 1], [0.76, 0.75], [1, 0]), alphaOver: fade(0.04, 0.3),
      color: ['good', 'dark'], glow: soft ? 0.45 : 0.15,
    });
    fx.sprites({
      name: 'soil', loop: false, sprite: 'puff', count: Math.max(4, Math.round(fx.p.soil * 0.6)) * k, emit: 0.1,
      life: [0.28, 0.5], from: { shape: 'box', w: R * 1.65, h: R * 0.3, at: [0, 0] }, dir: UP, spread: 1.6, speed: [1.3, 3.0],
      drag: 4.0, gravity: 1.8, size: soft ? [0.13, 0.22] : [0.085, 0.14], sizeOver: keys([0, 0.35], [0.2, 1], [0.74, 0.8], [1, 0]),
      rot: [0, TAU], spin: [-2.5, 2.5], alpha: soft ? 0.68 : 0.9, alphaOver: fade(0.08, 0.45),
      color: ['good', 'dark'], glow: soft ? 0.35 : 0.1,
    });
  }

  // ---- 3. The grasping vines: shoot up & curl inward in 0.3 s, then hold and flex every 2 s.
  const ribbonW = W * (soft ? 1.05 : Math.sqrt(chunk));
  for (let i = 0; i < count; i += 1) {
    const v = specs[i];
    if (v) {
      // Opening shoot-up: head races from 0 to 1 in 0.3 s, arriving at the exact standing start pose.
      fx.ribbon({
        name: 'vines', loop: false, dur: OPEN, segments: 20,
        path: (s, u) => vinePoint(v, s, H, 0, (u - 1) * (OPEN / PERIOD), calm),
        head: ramp(0.04, 1, ease.outCubic), tail: 0,
        width: (u) => ribbonW * (0.75 + 0.25 * ease.outCubic(u)), taper: stemTaper,
        color: vinePaint, alpha: 1, glow: soft ? 0.55 : 0.15,
      });
    }
  }
  for (let i = 0; i < count; i += 1) {
    const v = specs[i];
    if (v) {
      // Standing hold: flexes and tightens inward once every 2 s, withering shut on stop.
      fx.ribbon({
        name: 'vines', at: OPEN, segments: 20,
        path: (s, u) => vinePoint(v, s, H, clamp01(flexAmt * flexCurve(u)), u, calm),
        head: 1, tail: 0,
        width: (u) => ribbonW * (1 + 0.14 * flexAmt * flexCurve(u)), taper: stemTaper,
        color: vinePaint, alpha: 1, glow: soft ? 0.55 : 0.15, close: vineClose,
      });
    }
  }

  // ---- 4. Sprouted leaves growing along the vines and flexing with them, plus small falling leaves.
  const sproutCount = Math.round(fx.p.leaves * k);
  const sproutSize: readonly [number, number] = soft ? [0.095, 0.145] : [0.056, 0.088];
  const fallLeafSize: readonly [number, number] = soft ? [0.072, 0.11] : [0.048, 0.074];
  if (sproutCount >= 1) {
    // Opening pop-in of leaves along the freshly grown vines.
    fx.sprites({
      name: 'sprouts', loop: false, at: OPEN * 0.45, dur: OPEN * 0.55, sprite: 'petal',
      count: sproutCount, life: OPEN * 0.55, from: { shape: 'point' }, speed: 0,
      size: sproutSize, aspect: [1.45, 2.0], alphaOver: 1, color: [hot, 'good'], glow: soft ? 0.75 : 0.15,
      each(p) {
        const v = specs[p.i % count];
        if (!v) return;
        const sNode = 0.2 + 0.68 * hash01(playSeed, p.i + 100, 1);
        const side = hash01(playSeed, p.i + 100, 2) < 0.5 ? -1 : 1;
        const swayU = (p.u - 1) * ((OPEN * 0.55) / PERIOD);
        const pt = vinePoint(v, sNode, H, 0, swayU, calm);
        p.x += pt[0] + side * (W * 0.68);
        p.y += pt[1];
        p.rot = side * (0.45 + 0.6 * hash01(playSeed, p.i + 100, 3));
        p.size *= ease.outBack(clamp01(p.u));
      },
    });

    // Standing leaves pinned to the vine stems: steady role colour so they never flash when the 2 s period wraps.
    fx.sprites({
      name: 'sprouts', at: OPEN, sprite: 'petal', count: sproutCount, life: PERIOD,
      from: { shape: 'point' }, speed: 0, size: sproutSize, aspect: [1.45, 2.0],
      alphaOver: 1, color: 'good', glow: soft ? 0.75 : 0.15, close: leafClose,
      each(p) {
        const v = specs[p.i % count];
        if (!v) return;
        const sNode = 0.2 + 0.68 * hash01(playSeed, p.i + 100, 1);
        const side = hash01(playSeed, p.i + 100, 2) < 0.5 ? -1 : 1;
        const cinch = clamp01(flexAmt * flexCurve(p.u));
        const pt = vinePoint(v, sNode, H, cinch, p.u, calm);
        p.x += pt[0] + side * (W * 0.68);
        p.y += pt[1];
        const flutter = calm ? 0 : Math.sin(p.u * TAU * 2 + p.i * 1.7) * 0.18 + cinch * side * 0.25;
        p.rot = side * (0.45 + 0.6 * hash01(playSeed, p.i + 100, 3)) + flutter;
      },
    });

    // Small leaves detaching and drifting down under real gravity while the vines hold.
    fx.sprites({
      name: 'leaves', at: OPEN, sprite: 'petal', rate: Math.max(3, fx.p.leaves * 0.55) * fx.intensity,
      life: [0.7, 1], from: { shape: 'box', w: R * 1.55, h: H * 0.65, at: [0, H * 0.66] },
      dir: -UP, spread: 1.35, speed: [0.25, 0.78], drag: 2.5, gravity: 2.2,
      wobble: calm ? { amp: 0.05, freq: 1.6 } : { amp: 0.26, freq: 2.8 },
      size: fallLeafSize, aspect: [1.45, 2.0], rot: [0, TAU], spin: calm ? [-1, 1] : [-4.5, 4.5],
      sizeOver: keys([0, 0.3], [0.15, 1], [0.76, 0.85], [1, 0]), alphaOver: fade(0.1, 0.32),
      color: leafPaint, glow: soft ? 0.7 : 0.15, close: leafClose,
    });
  }

  // ---- 5. Stop ending: the vines wither, crack and drop as woody shards and withered leaves.
  const debrisCount = Math.max(8, Math.round((count * 2.4 + fx.p.soil * 0.5) * k));
  fx.sprites({
    name: 'debris', when: 'stop', sprite: 'shard', count: debrisCount, emit: 0.07, life: [0.26, 0.52],
    from: { shape: 'box', w: R * 1.35, h: H * 0.85, at: [0, H * 0.48] },
    dir: UP, spread: 2.8, speed: calm ? [0.6, 1.4] : [1.2, 2.8], drag: 1.8, gravity: 9.5,
    size: soft ? [0.068, 0.12] : [0.048, 0.084], aspect: [1.4, 2.4], rot: [0, TAU], spin: calm ? [-2, 2] : [-9, 9],
    sizeOver: keys([0, 1], [0.74, 0.85], [1, 0]), alphaOver: fade(0.04, 0.28),
    color: ['good', 'dark'], glow: 0.3,
  });
  if (fx.p.leaves >= 1) {
    fx.sprites({
      name: 'debris', when: 'stop', sprite: 'petal', count: Math.max(5, Math.round(fx.p.leaves * 0.7 * k)),
      emit: 0.08, life: [0.3, 0.55], from: { shape: 'box', w: R * 1.4, h: H * 0.85, at: [0, H * 0.52] },
      dir: UP, spread: 3.1, speed: calm ? [0.4, 1.0] : [0.8, 2.0], drag: 3.0, gravity: 3.6,
      wobble: calm ? { amp: 0.05, freq: 1.8 } : { amp: 0.22, freq: 3.2 },
      size: fallLeafSize, aspect: [1.45, 2.1], rot: [0, TAU], spin: calm ? [-1.5, 1.5] : [-6, 6],
      sizeOver: keys([0, 1], [0.72, 0.82], [1, 0]), alphaOver: fade(0.05, 0.3),
      color: leafPaint, glow: 0.45,
    });
  }

  // ---- 6. Ambient floor light, tactile ground-burst feel, and living plant audio.
  fx.light({
    name: 'light', pos: [0, H * 0.35], color: 'good',
    intensity: (u) => 0.48 + 0.22 * flexAmt * flexCurve(u), radius: R * 2.8 + 1.2,
    close: { alpha: keys([0, 1], [0.5, 0]) },
  });
  fx.feel({ shake: 0.1, zoom: 0.015 });
  fx.feel({ when: 'stop', shake: 0.07 });
  fx.sound('rise', { pitch: 0.88, volume: 0.62 });
  fx.sound('whoosh', { at: 0.1, pitch: 1.05, volume: 0.45 });
  fx.sound('hit', { when: 'stop', pitch: 0.78, volume: 0.55 });
  fx.sound('pop', { when: 'stop', at: 0.06, pitch: 1.15, volume: 0.35 });
}

export default defineEffect({
  id: 'nature.vines',
  title: 'Grasping vines',
  category: 'nature',
  use: 'Living vines burst from the floor and wrap round a target\'s legs to bind or slow them; play it at their feet and stop it when the root ends.',
  find: {
    en: ['vines', 'grasping vines', 'entangle', 'root', 'snare', 'brambles', 'thorns', 'nature bind', 'plant trap', 'ivy'],
    zh: ['藤蔓', '缠绕', '荆棘', '植物束缚', '树根', '定身', '自然法术'],
  },
  events: ['debuff.slow'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.12,
  // Origin is at the target's feet; vines climb to height 1.65, so centre halfway up the legs.
  center: [0, 0.9],
  extent: 1.7,
  // At height 2.8, radius 1.6 and soil/debris max, vines and ground scatter reach ~3.1 units from center.
  extentMax: 3.4,
  params: {
    vines: { default: 5, min: 3, max: 8, about: 'Number of vines bursting from the ground to bind the target; rounded to a whole number.' },
    height: { default: 1.65, min: 0.8, max: 2.8, about: 'How high the vines climb up the target\'s legs, in units.' },
    radius: { default: 0.9, min: 0.45, max: 1.6, about: 'Spread of the root circle where the vines burst from the floor, in units.' },
    thickness: { default: 0.14, min: 0.07, max: 0.26, about: 'Width of each vine stem at its base, in units.' },
    curl: { default: 0.85, min: 0.3, max: 1.5, about: 'How tightly the vines spiral round the legs: 0.3 gentle arches, 1.5 tight coils.' },
    flex: { default: 1, min: 0, max: 2, about: 'How strongly the vines cinch inward every 2 s; 0 holds them still.' },
    leaves: { default: 14, min: 0, max: 32, about: 'Sprouted leaves clinging to the vines and small leaves drifting down; 0 leaves bare stems.' },
    soil: { default: 14, min: 0, max: 32, about: 'Soil clods thrown up as the vines burst out of the floor, and cracked debris dropped on stop.' },
  },
  variants: {
    briar: {
      about: 'Thorny dark-crimson brambles: eight thick, tightly coiled vines with dense soil and no leaves.',
      colors: ['#c93b5b', '#4d1324', '#ffb8c6'],
      params: { vines: 8, thickness: 0.19, curl: 1.35, leaves: 0, soil: 24, flex: 1.5 },
    },
    blossom: {
      about: 'Blooming sakura-pink vines: slender, graceful coils rich with drifting pink petals and light soil.',
      colors: ['#ff85c0', '#b83d78', '#fff0f7'],
      params: { vines: 4, thickness: 0.1, curl: 0.65, leaves: 30, soil: 6, height: 2.1 },
    },
    snare: {
      about: 'A low ankle snare: compact, fast-cinching golden-green shoots binding just the feet.',
      colors: ['#a8e038', '#4e7814', '#f2ffb0'],
      params: { vines: 4, height: 0.9, radius: 0.65, curl: 1.2, flex: 1.8 },
      parts: { roots: { off: true } },
    },
    giant: {
      about: 'Towering ancient roots: thick, tall, heavily flexing mossy trunks erupting with a shower of earth.',
      params: { vines: 6, height: 2.6, radius: 1.4, thickness: 0.24, leaves: 22, soil: 28, flex: 1.4 },
      shake: 1.8,
    },
    poison: {
      about: 'Venomous swamp ivy: sickly chartreuse-lime tendrils with bright toxic foliage and wide roots.',
      colors: ['#9dff2e', '#326b00', '#eaff99'],
      glow: 1.6,
      params: { vines: 6, curl: 1.15, radius: 1.15, leaves: 20, flex: 1.6 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
