import { clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'radius' | 'turns' | 'width' | 'direction' | 'follow' | 'sparks' | 'sparkSpeed' | 'dust';

const DURATION = 0.45;
// Extra room around the ground wind ring so its soft glow never touches the quad border.
const ROOM = 1.25;

/** Both normal and reduced-motion versions share one builder. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const turns = calm ? 1 : Math.max(1, Math.round(fx.p.turns));
  const w = fx.p.width;
  const dirSign = fx.p.direction < 0 ? -1 : 1;
  const followRatio = fx.p.follow;
  const sparkCount = fx.p.sparks;
  const topSpeed = fx.p.sparkSpeed;
  const dustCount = fx.p.dust;
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;

  // ---- 1. Flat ring of dust and wind pushed outward along the floor (drawn under the blade).
  const floorSize = R * 1.44 * ROOM;
  if (flat) {
    fx.shape(solidRing, {
      name: 'dust', space: 'ground', at: 0.04, dur: 0.27, size: floorSize,
      color: 'secondary', color2: 'primary', glow: 0,
      p: { radius: ramp(0.45 / ROOM, 0.9 / ROOM, ease.outCubic), width: ramp(0.14 / ROOM, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'dust', space: 'ground', at: 0.04, dur: 0.28, size: floorSize,
      color: 'secondary', color2: 'primary', glow: 0.52,
      alpha: keys([0, 0], [0.18, 0.7], [0.55, 0.45], [1, 0]),
      p: { radius: ramp(0.44 / ROOM, 0.9 / ROOM, ease.outCubic), width: ramp(0.16 / ROOM, 0.025 / ROOM, ease.out) },
    });
  }

  if (dustCount >= 1) {
    const P = Math.sqrt(R / 1.4) / Math.sqrt(chunk);
    fx.sprites({
      name: 'dust', space: 'ground', sprite: 'puff', at: 0.03,
      count: Math.round(dustCount * n), emit: 0.12, life: [0.16, 0.23],
      from: { shape: 'ring', r: R * 0.74 },
      spread: 0.35, speed: calm ? [1.2 * R, 2.1 * R] : [2.0 * R, 3.8 * R], drag: 4.0,
      size: [0.19 * P, 0.34 * P],
      sizeOver: keys([0, 0.45], [0.28, 1.15], [0.72, 0.92], [1, 0]),
      rot: [0, TAU], spin: [-2.5, 2.5],
      color: flat ? ['secondary', 'dark', 'dark'] : ['primary', 'secondary', 'dark'],
      alpha: flat ? 0.92 : 0.48,
      alphaOver: fade(0.12, 0.45),
      glow: 0.1,
    });
  }

  // ---- 2. Main full-circle blade light: sweeps from +x counter-clockwise (or flipped) in 0.2 s for 1 turn,
  // bright at the head and tapering/fading toward the tail.
  const BODY_DUR = 0.36;
  const sweepEnd = Math.min(0.76, 0.2 / BODY_DUR + (turns - 1) * 0.1);
  const headCurve = (u: number): number => (calm ? ease.smooth(clamp01(u / 0.65)) : ease.out(clamp01(u / sweepEnd)));
  const tailCurve = (u: number): number => {
    if (turns <= 1) {
      if (calm) return u <= 0.42 ? 0 : ease.smooth(clamp01((u - 0.42) / 0.52));
      if (u <= 0.34) return 0;
      return ease.inOut(clamp01((u - 0.34) / 0.6));
    }
    const maxSpan = 0.96 / turns;
    const chase = Math.max(0, headCurve(u) - maxSpan);
    if (u <= sweepEnd) return chase;
    return lerp(chase, 1, ease.inOut(clamp01((u - sweepEnd) / (0.94 - sweepEnd))));
  };

  // Smooth wedge taper: bold bright head tapering cleanly down toward the fading tail.
  const bladeTaper = (q: number): number => Math.sin(Math.PI * q) ** 0.48 * (0.24 + 0.76 * q);
  const bodyWidth = keys([0, w * 0.95], [0.48, w], [0.68, w * 0.78], [0.9, 0]);
  const ringPath = (radFn: (u: number) => number, angleOffset = 0, totalTurns = turns) =>
    (s: number, u: number): [number, number] => {
      const a = angleOffset + dirSign * s * totalTurns * TAU;
      const r = radFn(u);
      return [Math.cos(a) * r, Math.sin(a) * r];
    };

  fx.ribbon({
    name: 'blade', dur: BODY_DUR, segments: 44,
    path: ringPath(() => R),
    head: headCurve,
    tail: tailCurve,
    width: bodyWidth,
    taper: bladeTaper,
    color: ['secondary', 'primary', 'core'],
    alpha: keys([0, 1], [0.88, 1], [0.96, 0]),
    glow: 0.8,
  });

  // ---- 3. Razor-bright hot cutting edge riding the outer perimeter of the main blade.
  const EDGE_DUR = 0.34;
  const edgeWidth = keys([0, w * 0.28], [0.5, w * 0.25], [0.88, 0]);
  fx.ribbon({
    name: 'edge', dur: EDGE_DUR, segments: 44,
    path: ringPath((u) => R + 0.3 * bodyWidth(Math.min(1, (u * EDGE_DUR) / BODY_DUR))),
    head: (u) => headCurve(Math.min(1, (u * EDGE_DUR) / BODY_DUR)),
    tail: (u) => {
      const t = Math.min(1, (u * EDGE_DUR) / BODY_DUR);
      return turns <= 1 ? ease.inOut(clamp01((t - 0.38) / 0.56)) : tailCurve(t);
    },
    width: edgeWidth,
    taper: bladeTaper,
    color: ['primary', 'core', 'core'],
    alpha: keys([0, 1], [0.86, 1], [0.95, 0]),
    glow: 1,
  });

  // ---- 4. Second, thinner ring following half a turn behind the main blade.
  if (followRatio > 0.02) {
    const FOLLOW_AT = 0.075;
    const FOLLOW_DUR = 0.31;
    const fw = w * followRatio;
    const followHead = (u: number): number => ease.out(clamp01(u / Math.min(0.75, 0.58 + (turns - 1) * 0.08)));
    const followTail = (u: number): number => {
      if (turns <= 1) return ease.inOut(clamp01((u - 0.32) / 0.6));
      const maxSpan = 0.9 / turns;
      const chase = Math.max(0, followHead(u) - maxSpan);
      const end = Math.min(0.75, 0.58 + (turns - 1) * 0.08);
      return u <= end ? chase : lerp(chase, 1, ease.inOut(clamp01((u - end) / (0.94 - end))));
    };
    fx.ribbon({
      name: 'follow', at: FOLLOW_AT, dur: FOLLOW_DUR, segments: 40,
      path: ringPath(() => R * 0.76),
      head: followHead,
      tail: followTail,
      width: keys([0, fw], [0.5, fw * 0.85], [0.9, 0]),
      taper: bladeTaper,
      color: ['secondary', 'accent', 'core'],
      alpha: keys([0, 0.92], [0.88, 0.92], [0.96, 0]),
      glow: 0.86,
    });
  }

  // ---- 5. Sparks flying off along the tangent as the blade sweeps round the circle.
  // Eight staggered arc sectors fire in sweep order so each spark launches along the true
  // tangent (flipped automatically with `direction`) and arcs naturally under gravity.
  const sectors = 8;
  const perSector = Math.max(1, Math.round((sparkCount * n) / sectors));
  const speedScale = Math.sqrt(R / 1.4);
  const top = topSpeed * speedScale * (calm ? 0.35 : 1);
  for (let i = 0; i < sectors; i += 1) {
    const a0 = dirSign * (i / sectors) * TAU;
    const a1 = dirSign * ((i + 1) / sectors) * TAU;
    const mid = (a0 + a1) * 0.5;
    const tangent = mid + dirSign * (Math.PI / 2);
    const launchAt = (i / sectors) * 0.16;
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: launchAt, count: perSector, emit: 0.02,
      life: [0.12, 0.19],
      from: { shape: 'arc', r: R * 1.04, a0, a1 },
      dir: tangent, spread: 0.24,
      speed: [top * 0.6, top], drag: 2.8, gravity: calm ? 1.6 : 4.2,
      size: [0.054, 0.09], aspect: calm ? [1.8, 2.8] : [3.2, 5.4],
      sizeOver: keys([0, 1], [0.65, 0.8], [1, 0]), alphaOver: fall(0.45),
      color: ['accent', 'core', 'primary'], glow: 1,
    });
  }

  // ---- 6. Light, camera feel, and sound.
  fx.light({
    name: 'light', dur: 0.3, color: 'primary',
    intensity: keys([0, 0.8], [0.28, 1.5], [1, 0]),
    radius: R * 2.8 + 1,
  });

  if (!calm) {
    fx.feel({ at: 0.03, shake: 0.14, zoom: 0.025, hitstop: 35 });
  }
  fx.sound('slash', { pitch: 1.05, volume: 0.8 });
  fx.sound('whoosh', { at: 0.06, pitch: 1.18, volume: 0.65 });
}

export default defineEffect({
  id: 'slash.spin',
  title: 'Spin attack',
  category: 'slash',
  use: 'A whirlwind swing all the way round the character: a full closed ring of blade light sweeps 360 degrees with a trailing ring, floor dust and tangential sparks. Place it on the attacker.',
  find: {
    en: ['spin attack', 'whirlwind', 'spin slash', '360 slash', 'cyclone slash', 'roundhouse slash', 'blade spin', 'circular slash'],
    zh: ['旋风斩', '回旋斩', '旋转攻击', '环形刀光', '大风车', '360度斩击'],
  },
  events: ['attack.melee', 'attack.heavy'],
  timing: 'once',
  duration: DURATION,
  extent: 2.7,
  extentMax: 5.5,
  elemental: true,
  params: {
    radius: { default: 1.4, min: 0.7, max: 2.8, about: 'Radius of the whirlwind blade ring in units.' },
    turns: { default: 1, min: 1, max: 3, about: 'Number of full revolutions the blade sweeps; rounded to a whole number.' },
    width: { default: 0.48, min: 0.18, max: 0.9, about: 'Thickness of the main blade ring in units.' },
    direction: { default: 1, min: -1, max: 1, about: 'Spin direction: positive sweeps counter-clockwise from +x, negative sweeps clockwise.' },
    follow: { default: 0.45, min: 0, max: 0.9, about: 'Thickness of the second trailing ring half a turn behind, as a share of the main blade; 0 hides it.' },
    sparks: { default: 28, min: 4, max: 48, about: 'Sparks flying off along the tangent around the swing.' },
    sparkSpeed: { default: 10.5, min: 4.5, max: 16, about: 'Top launch speed of the tangential sparks in units per second.' },
    dust: { default: 18, min: 0, max: 36, about: 'Floor dust puffs pushed outward along the ground; 0 leaves only the wind ring.' },
  },
  variants: {
    cyclone: {
      about: 'A triple-turn whirlwind spin: three fast revolutions with emerald wind blades and heavy floor dust.',
      colors: ['#52ffb8', '#0c8f68', '#e6fff5'],
      params: { turns: 3, width: 0.36, dust: 30, sparks: 36 },
    },
    greatsword: {
      about: 'A heavy two-handed cleave all round: wide, slow, massive reach with crimson-gold blade light and stronger shake.',
      colors: ['#ff5a36', '#9e1320', '#ffe8a3'],
      speed: 0.75,
      params: { radius: 2.2, width: 0.78, sparks: 36, sparkSpeed: 12 },
      shake: 1.8,
      pitch: 0.75,
    },
    reverse: {
      about: 'A tight clockwise back-spin slash with a bright cyan razor edge and dense tangential sparks.',
      colors: ['#38e8ff', '#1c58d9', '#ffffff'],
      params: { direction: -1, radius: 1.15, width: 0.26, sparks: 42, sparkSpeed: 13 },
    },
    spectral: {
      about: 'A ghostly violet double-spin blade ring with no floor dust or sparks.',
      colors: ['#c084fc', '#581c87', '#f5e8ff'],
      opacity: 0.88,
      params: { turns: 2, width: 0.52, dust: 0 },
      parts: { dust: { off: true }, sparks: { off: true } },
    },
    quick: {
      about: 'A crisp, compact light-weapon spin: small radius, narrow ring and snappy speed.',
      speed: 1.3,
      params: { radius: 0.85, width: 0.24, follow: 0.25, sparks: 14, dust: 6 },
      shake: 0.5,
      volume: 0.75,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
