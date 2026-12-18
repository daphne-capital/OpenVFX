import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { gongChargeRings, uppercutLightColumn } from '../../shapes/light-uppercut-rising-light-column.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'chargeRadius'
  | 'ringCount'
  | 'gongTone'
  | 'columnHeight'
  | 'columnWidth'
  | 'arcSweep'
  | 'sparks'
  | 'debris';

const UP = Math.PI / 2;
const DURATION = 1.45;
// Moment the gathered gong rings pinch tight and the rising uppercut light column erupts.
const STRIKE = 0.5;

function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.chargeRadius;
  const rings = Math.round(fx.p.ringCount);
  const tone = fx.p.gongTone;
  const H = fx.p.columnHeight;
  const W = fx.p.columnWidth;
  const sweep = fx.p.arcSweep;
  const k = fx.intensity;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // ---- 1. Gathered Charge: inward-spiraling lacquered gong rings (0.00 -> 0.56 s)
  const chargeDur = STRIKE + 0.06;
  const ringQuad = R / 0.84;
  // Bold lacquer band width that starts visible immediately on frame 1 and thins cleanly to 0 on exit (no ghosting).
  const ringWidth = (u: number): number => {
    const enter = 0.52 + 0.48 * ease.out(Math.min(1, u / 0.14));
    const exit = u > 0.86 ? 1 - ease.in((u - 0.86) / 0.14) : 1;
    const baseW = (0.054 + 0.028 * (chunk - 1)) * (1 - 0.18 * u);
    return baseW * enter * exit;
  };
  fx.shape(gongChargeRings, {
    name: 'gongRings',
    at: 0,
    dur: chargeDur,
    size: ringQuad,
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    glow: 0.8,
    alpha: flat ? 1 : keys([0, 0.72], [0.1, 1], [0.85, 1], [1, 0]),
    p: {
      progress: (u) => ease.inOut(Math.min(1, u / 0.92)),
      rings,
      tone,
      spin: calm ? 0 : (u) => u * TAU * (0.55 + 0.18 * tone),
      width: ringWidth,
      outer: 0.84,
      focal: 0.16,
    },
  });

  // Ground gong echo ring expanding across the arena floor as the strike connects.
  const echoSize = R * 1.12;
  if (flat) {
    fx.shape(solidRing, {
      name: 'gongRings',
      at: STRIKE,
      dur: 0.42,
      space: 'ground',
      size: echoSize,
      color: 'primary',
      color2: 'accent',
      glow: 0,
      p: {
        radius: ramp(0.14, 0.9, ease.outCubic),
        width: keys([0, 0.12 * chunk], [0.18, 0.11 * chunk], [0.9, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'gongRings',
      at: STRIKE,
      dur: 0.45,
      space: 'ground',
      size: echoSize * 1.14,
      color: 'primary',
      color2: 'accent',
      glow: 0.92,
      alpha: keys([0, 0], [0.1, 0.95], [1, 0]),
      p: {
        radius: ramp(0.12, 0.8, ease.outCubic),
        width: ramp(0.11, 0.03, ease.out),
        bloom: 0.82,
      },
    });
  }

  // ---- 2. Fist Focal Point & Contact Burst (0.02 -> 0.78 s)
  const coreCol = fx.recoloured('fistCore', true) ? 'primary' : 'accent';
  if (soft) {
    fx.shape(glow, {
      name: 'fistCore',
      at: 0.02,
      dur: STRIKE + 0.24,
      size: (u) => (0.3 + 0.62 * ease.in(Math.min(1, u / 0.7))) * (0.65 + 0.35 * (R / 1.6)),
      color: coreCol,
      color2: 'core',
      glow: 1,
      alpha: keys([0, 0.18], [0.55, 0.62], [0.68, 0.98], [1, 0]),
      p: { power: 1.75 },
    });
  }
  // Crisp contact starburst at the moment the charge completes and the uppercut launches.
  const burstSize = 0.56 + 0.26 * R;
  fx.shape(burst, {
    name: 'fistCore',
    at: STRIKE - 0.03,
    dur: 0.28,
    size: (u) => burstSize * (u < 0.28 ? 0.38 + 0.62 * ease.outBack(u / 0.28) : 1 - ease.in((u - 0.28) / 0.72)),
    rot: calm ? 0.35 : ramp(0.2, 0.78, ease.out),
    color: coreCol,
    color2: 'core',
    glow: 0.95,
    alpha: flat ? 1 : fall(0.35, ease.out),
    p: {
      radius: 0.86,
      spikes: Math.max(5, Math.min(10, rings + 3)),
      sharp: 1.9,
      inner: 0.26,
      jitter: 0.28,
    },
  });

  // ---- 3. Rising Light Column (0.48 -> 1.28 s)
  const colDur = 0.8;
  // Generous quad padding matches the shader's internal ySpan=0.84 and horizontal halo margin so edges never clip.
  const colQuadH = H * 0.62;
  const colQuadW = W * 1.95;
  const colCenterY = H * 0.48 - 0.14;

  if (soft) {
    fx.shape(glow, {
      name: 'column',
      at: STRIKE,
      dur: colDur,
      pos: [0, colCenterY],
      size: [colQuadW * 1.02, colQuadH * 0.96],
      color: 'secondary',
      color2: 'primary',
      glow: 0.95,
      alpha: keys([0, 0], [0.14, 0.42], [0.55, 0.3], [1, 0]),
      p: { power: 1.7 },
    });
  }

  fx.shape(uppercutLightColumn, {
    name: 'column',
    at: STRIKE - 0.02,
    dur: colDur,
    pos: [0, colCenterY],
    size: [colQuadW, colQuadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: 0.88,
    alpha: flat ? 1 : keys([0, 0.45], [0.1, 1], [0.68, 0.9], [1, 0]),
    p: {
      rise: (u) => ease.outExpo(Math.min(1, u / 0.3)),
      base: (u) => (u < 0.5 ? 0 : ease.in((u - 0.5) / 0.5) * 0.86),
      width: (u) => {
        const swell = u < 0.16 ? 0.34 + 0.66 * ease.outBack(u / 0.16) : 1;
        const thinOut = u > 0.38 ? 1 - ease.in(Math.min(1, (u - 0.38) / 0.56)) : 1;
        return 0.44 * swell * thinOut;
      },
      tone,
      scroll: calm ? 0.25 : (u) => u * (0.95 + 0.38 * tone),
      core: 0.34,
    },
  });

  // ---- 4. Rising Uppercut Arc Ribbons (drawn in front of the column, 0.44 -> 1.02 s)
  // Silky sweeping fighting-game uppercut crescent hooking wide around the column as it climbs.
  const arcX = (0.68 + 0.46 * sweep) * (0.72 + 0.28 * W);
  const arcH = H * (0.72 + 0.12 * sweep);
  const arcSign = fx.rand.sign();
  fx.ribbon({
    name: 'arc',
    at: STRIKE - 0.06,
    dur: 0.56,
    segments: 26,
    path: (s, u) => {
      const sway = calm ? 0.82 : 1 + 0.12 * Math.sin(u * Math.PI);
      const x = arcSign * Math.sin((s * 1.15 - 0.1) * Math.PI) * arcX * sway * (1 - 0.18 * s);
      const y = -0.24 + ease.outCubic(s) * arcH;
      return [x, y];
    },
    head: (u) => ease.outCubic(Math.min(1, u / 0.42)),
    tail: (u) => (u < 0.2 ? 0 : ease.inOut((u - 0.2) / 0.8)),
    width: (u) => (0.28 + 0.15 * sweep) * (u < 0.18 ? ease.out(u / 0.18) : 1 - ease.in((u - 0.18) / 0.82)),
    taper: (s) => Math.sin(s * Math.PI) ** 0.7,
    color: ['secondary', 'primary', 'core'],
    alpha: flat ? 1 : fall(0.55, ease.out),
    glow: 0.92,
  });

  // Counter-coiling secondary ribbon wrapping the opposite side of the rising pillar.
  fx.ribbon({
    name: 'arc',
    at: STRIKE,
    dur: 0.52,
    segments: 22,
    path: (s) => {
      const x = -arcSign * Math.sin((s * 1.25 - 0.06) * Math.PI) * arcX * 0.72 * (1 - 0.22 * s);
      const y = -0.12 + ease.outCubic(s) * arcH * 0.92;
      return [x, y];
    },
    head: (u) => ease.outCubic(Math.min(1, u / 0.44)),
    tail: (u) => (u < 0.22 ? 0 : ease.inOut((u - 0.22) / 0.78)),
    width: (u) => (0.19 + 0.09 * sweep) * (u < 0.2 ? ease.out(u / 0.2) : 1 - ease.in((u - 0.2) / 0.8)),
    taper: (s) => Math.sin(s * Math.PI) ** 0.75,
    color: ['accent', 'primary', 'core'],
    alpha: flat ? 1 : fall(0.5, ease.out),
    glow: 0.85,
  });

  // ---- 5. Rising Sparks & Gong Charge Motes (0.01 -> 1.38 s)
  const sparkCount = fx.p.sparks * k;
  const partSize = pix ? keys([0, 0.45], [0.14, 1], [0.72, 0.8], [1, 0]) : keys([0, 0.3], [0.15, 1], [0.75, 0.7], [1, 0.1]);
  const partAlpha = pix ? undefined : fade(0.08, 0.32);

  if (sparkCount > 0) {
    fx.sprites({
      name: 'sparks',
      sprite: 'spark',
      at: 0.01,
      count: Math.max(5, sparkCount * 0.35),
      emit: STRIKE * 0.55,
      life: [0.22, 0.35],
      from: { shape: 'ring', r: R * 0.9 },
      speed: 0,
      orbit: calm ? 0 : [3.2, 5.4],
      pull: { to: [0, 0], over: (u) => u ** 1.35 },
      rot: 'velocity',
      size: [0.06, 0.095],
      aspect: [2.2, 3.8],
      sizeOver: partSize,
      alphaOver: partAlpha,
      color: ['core', 'accent', 'primary'],
      glow: 1,
    });

    // Main rising fountain of sparks launching up the column and arcing outward & down under real gravity.
    fx.sprites({
      name: 'sparks',
      sprite: 'spark',
      at: STRIKE,
      count: sparkCount,
      emit: 0.16,
      life: [0.42, 0.72],
      from: { shape: 'box', w: W * 1.25, h: 0.4, at: [0, 0.15] },
      dir: UP,
      spread: 0.72,
      speed: [H * 1.15, H * 1.75],
      gravity: 8.2,
      drag: 1.0,
      rot: 'velocity',
      size: [0.065, 0.11],
      aspect: [2.4, 4.4],
      sizeOver: partSize,
      alphaOver: partAlpha,
      color: ['core', 'accent', 'primary'],
      glow: 1,
    });
  }

  // ---- 6. Lifted Arena Debris Shards (0.50 -> 1.36 s)
  const debrisCount = fx.p.debris * k;
  if (debrisCount > 0) {
    fx.sprites({
      name: 'debris',
      sprite: 'shard',
      at: STRIKE,
      count: debrisCount,
      emit: 0.12,
      life: [0.44, 0.74],
      from: { shape: 'ring', r: Math.min(R * 0.65, W * 1.3 + 0.35), at: [0, -0.1] },
      dir: UP,
      spread: 0.92,
      speed: [H * 0.82, H * 1.38],
      gravity: 10.8,
      drag: 0.65,
      size: [0.095, 0.165],
      aspect: [1.15, 1.85],
      rot: [-Math.PI, Math.PI],
      spin: calm ? [-1.5, 1.5] : [-8.5, 8.5],
      sizeOver: pix ? keys([0, 0.6], [0.12, 1], [0.76, 0.85], [1, 0]) : keys([0, 0.5], [0.12, 1], [0.78, 0.8], [1, 0.15]),
      alphaOver: pix ? undefined : fade(0.06, 0.28),
      color: ['accent', 'secondary'],
      glow: 0.35,
    });
  }

  // ---- 7. Dynamic Lighting, Camera Feel, Signal & Timed Sounds
  fx.light({
    name: 'light',
    at: 0,
    dur: DURATION - 0.08,
    pos: [0, H * 0.32],
    color: 'primary',
    intensity: keys([0, 0.3], [0.34, 0.95], [0.37, 2.3], [0.58, 1.4], [1, 0]),
    radius: Math.max(R * 2.4, H * 1.25),
  });

  fx.signal('strike', STRIKE);
  fx.feel({ at: STRIKE, shake: 0.42, hitstop: 42, zoom: 0.045 });

  const pitchBase = 0.74 + 0.065 * tone;
  fx.sound('charge', { at: 0, pitch: pitchBase * 0.86, volume: 0.68 });
  fx.sound('heavy', { at: STRIKE, pitch: pitchBase, volume: 0.92 });
  fx.sound('rise', { at: STRIKE + 0.02, pitch: pitchBase * 1.12, volume: 0.8 });
}

export default defineEffect({
  id: 'light.uppercut-rising-light-column',
  title: 'Uppercut Rising Light Column',
  category: 'light',
  kind: 'rings',
  objects: [],
  source: 'uppercut-rising-light-column/lacquer-gong-charge-ring',
  use: 'A fighting-game rising strike: inward-spiraling gong charge rings tighten to the fist point before unleashing a sweeping arc, a tall harmonic column of light and lifted arena debris.',
  find: {
    en: [
      'uppercut',
      'rising light column',
      'gong charge',
      'lacquer gong',
      'rising strike',
      'rising uppercut',
      'pillar of light',
      'charge ring',
      'fighting game uppercut',
    ],
    zh: ['升龙', '上升光柱', '铜锣蓄力', '蓄力环', '光柱', '升击', '格斗技能'],
  },
  events: ['attack.heavy', 'charge.release', 'hit.heavy'],
  timing: 'once',
  duration: DURATION,
  extent: 2.85,
  center: [0, 1.15],
  extentMax: 4.6,
  elemental: true,
  params: {
    chargeRadius: {
      default: 1.6,
      min: 0.8,
      max: 2.4,
      about: 'Starting radius of the inward-spiraling gong charge rings, in units.',
    },
    ringCount: {
      default: 4,
      min: 2,
      max: 7,
      about: 'Number of concentric gong rings tightening toward the strike point; rounded to a whole number.',
    },
    gongTone: {
      default: 3,
      min: 1,
      max: 6,
      about: 'Harmonic beat pulses rippling through the gong rings, rising column tiers and gong pitch.',
    },
    columnHeight: {
      default: 3.4,
      min: 2.3,
      max: 4.8,
      about: 'Height the rising light column reaches above the strike point, in units.',
    },
    columnWidth: {
      default: 0.72,
      min: 0.38,
      max: 1.05,
      about: 'Half-width of the rising light column at its peak, in units.',
    },
    arcSweep: {
      default: 1.0,
      min: 0.4,
      max: 1.6,
      about: 'Reach and boldness of the sweeping upward uppercut ribbons.',
    },
    sparks: {
      default: 26,
      min: 0,
      max: 56,
      about: 'Inward charge sparks and rising fountain sparks thrown along the column; 0 for none.',
    },
    debris: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Arena shards lifted off the ground by the rising column; 0 for none.',
    },
  },
  variants: {
    crimsonGong: {
      about: 'A heavy lacquered crimson-and-gold gong strike with a deep slow beat, wider charge rings and a broad pillar.',
      colors: ['#e62e3d', '#ffb732', '#fff0b3'],
      speed: 0.85,
      params: { chargeRadius: 2.0, gongTone: 1.5, columnWidth: 1.0, debris: 28 },
    },
    jadeDragon: {
      about: 'A soaring emerald uppercut with high harmonic chime tiers, sweeping twin arcs and dense rising sparks.',
      colors: ['#1ee8a0', '#0a7a8a', '#d4ff6b'],
      params: { columnHeight: 4.4, columnWidth: 0.5, gongTone: 5.5, arcSweep: 1.45, sparks: 46 },
    },
    quickJab: {
      about: 'A fast compact rising jab with two tight charge rings, a short snappy column and no lifted debris.',
      speed: 1.35,
      params: { chargeRadius: 0.95, ringCount: 2, columnHeight: 2.4, columnWidth: 0.45, sparks: 14, debris: 0 },
    },
    voidUppercut: {
      about: 'A shadow-violet rising column with six tight rings, magenta harmonic arcs and a shifted ribbon tone.',
      colors: ['#6b2cff', '#26125c', '#ff4fd8'],
      params: { ringCount: 6, gongTone: 4.5, columnWidth: 0.9, arcSweep: 1.35 },
      parts: { arc: { hue: 35 } },
    },
    solarPillar: {
      about: 'A radiant temple-bell pillar of pure rising light with wide charge rings and no side slash ribbons.',
      colors: ['#ffb81c', '#ff6a00', '#fff7cc'],
      speed: 0.8,
      params: { chargeRadius: 2.1, ringCount: 5, columnHeight: 4.5, columnWidth: 1.05 },
      parts: { arc: { off: true } },
    },
    risingSparkColumn: {
      about: 'Gold sparks gather at a point and shoot upward in a tall, narrow column.',
      colors: ['#ff6717', '#ffb830', '#ffdc61'],
      speed: 0.85,
      scale: 1.25,
      density: 2,
      params: { chargeRadius: 0.8, columnHeight: 4.8, columnWidth: 0.38, sparks: 56, debris: 36 },
      parts: {
        sparks: { size: 0.52 },
        debris: { size: 0.5 },
        gongRings: { off: true },
        fistCore: { off: true },
        column: { off: true },
        arc: { off: true },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
