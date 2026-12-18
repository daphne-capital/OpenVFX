import { defineEffect, ease, fade, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { kettleFlame, smudgeKettle } from '../../shapes/fire-frost-smudge-pot-orchard-rows.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'emberCount'
  | 'flameHeight'
  | 'smokeThickness'
  | 'potSize'
  | 'flameSway'
  | 'warmthPool'
  | 'ashDrift'
  | 'flickerPulse';

// Two seconds: exact whole number of frames at 15 fps (toon) and 12 fps (pixel) so the burn loops cleanly.
const PERIOD = 2;
// Seconds for the paraffin wick to catch and bloom up into a steady fire.
const OPEN = 0.30;
// Seconds for the pot and flame to die down cleanly after stop().
const RELEASE = 0.55;
// Share of release when standing shapes finish shrinking away.
const GONE = 0.80;

/** Flame snuffs out FIRST over the first half of the release (so it never floats above the shrinking pot). */
function closeFlameCurve(e: number): number {
  if (e < 0.10) return 1 + 0.04 * ease.out(e / 0.10);
  const t = Math.min(1, (e - 0.10) / 0.44);
  return 1.04 * (1 - ease.in(t));
}

/** Kettle holds full size while the flame snuffs out on its lip, then retires cleanly by GONE. */
function closeKettleCurve(e: number): number {
  if (e < 0.38) return 1;
  const t = Math.min(1, (e - 0.38) / (GONE - 0.38));
  return 1 - ease.in(t);
}

function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const flameH = fx.p.flameHeight * (0.92 + 0.08 * k);
  const smokeThick = fx.p.smokeThickness;
  const potR = fx.p.potSize * (0.92 + 0.08 * k);
  const sway = calm ? 0.03 : fx.p.flameSway;
  const poolR = fx.p.warmthPool * (0.92 + 0.08 * k);
  const flicker = fx.p.flickerPulse;

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const lightBg = fx.look.backdrop === 'light';
  const hot: Role = lightBg ? 'accent' : 'core';
  const chunk = fx.look.chunk;

  const shutFlame = flat ? (e: number): number => {
    const s = closeFlameCurve(e);
    return s < 0.28 ? 0 : s;
  } : closeFlameCurve;
  const shutKettle = flat ? (e: number): number => {
    const s = closeKettleCurve(e);
    return s < 0.28 ? 0 : s;
  } : closeKettleCurve;

  // Vertical layout: squat pot rests near y = -0.38; flame is anchored directly at lipY so scaling hugs the lip.
  const potY = -0.38 * potR - 0.14;
  const lipY = potY + potR * 0.66;
  const flameHalfW = potR * 0.72 + flameH * 0.20;
  const flameQuadH = flameH * 1.18;
  const flameY = lipY;
  const breathe = pulse(2);

  // ---- 1. Warm orchard ground glow ring around the smudge pot base ----
  if (flat) {
    fx.shape(solidRing, {
      name: 'warmthRing', loop: false, dur: OPEN, space: 'ground', pos: [0, potY - potR * 0.60],
      size: (u) => poolR * (0.30 + 0.70 * ease.outCubic(u)),
      color: 'primary', color2: 'accent', color3: 'secondary', glow: 0,
      alpha: (u) => (u < 1 ? 1 : 0),
      p: { radius: 0.78, width: 0.095 * chunk },
    });
    fx.shape(solidRing, {
      name: 'warmthRing', at: OPEN, space: 'ground', pos: [0, potY - potR * 0.60],
      size: poolR,
      color: 'primary', color2: 'accent', color3: 'secondary', glow: 0,
      p: { radius: (u) => 0.78 + 0.03 * flicker * breathe(u), width: 0.095 * chunk },
      close: { size: shutKettle },
    });
  } else {
    fx.shape(ring, {
      name: 'warmthRing', loop: false, dur: OPEN, space: 'ground', pos: [0, potY - potR * 0.60],
      size: (u) => poolR * 1.18 * (0.30 + 0.70 * ease.outCubic(u)),
      color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.75,
      alpha: (u) => (u < 1 ? 0.75 * ease.out(u) : 0),
      p: { radius: 0.66, width: 0.10, bloom: 0.7 },
    });
    fx.shape(ring, {
      name: 'warmthRing', at: OPEN, space: 'ground', pos: [0, potY - potR * 0.60],
      size: poolR * 1.18,
      color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.75,
      alpha: (u) => 0.62 + 0.24 * flicker * breathe(u),
      p: { radius: (u) => 0.66 + 0.03 * flicker * breathe(u), width: 0.10, bloom: 0.75 },
      close: { size: shutKettle },
    });
  }

  // ---- 2. Rising smudge-pot smoke haze curling upward into the cold night air (smokeThickness) ----
  const shrinkOut = { size: keys([0, 1], [0.34, 0]) };
  const smokeRate = (8 + 14 * smokeThick) * fx.intensity * (calm ? 0.5 : 1);
  const smokeMinS = 0.14 * (0.65 + 0.45 * smokeThick);
  const smokeMaxS = 0.26 * (0.65 + 0.45 * smokeThick);
  fx.sprites({
    name: 'smokeHaze', sprite: 'puff', rate: smokeRate, life: [0.68, 1.0],
    from: { shape: 'box', w: potR * 0.72, h: 0.16, at: [0, lipY + flameH * 0.56] },
    dir: Math.PI / 2, spread: 0.48, speed: [0.62, 1.12], gravity: -1.15, drag: 0.42,
    wobble: calm ? undefined : { amp: 0.22 * (0.5 + sway), freq: 1.3 },
    size: [smokeMinS, smokeMaxS],
    sizeOver: pix
      ? keys([0, 0.45], [0.22, 1], [0.76, 0.9], [1, 0])
      : keys([0, 0.38], [0.32, 1], [0.80, 1.18], [1, 0.1]),
    alphaOver: flat ? undefined : fade(0.18, 0.42),
    color: ['secondary', 'primary', 'secondary'], glow: 0.25, close: shrinkOut,
  });

  // ---- 3. Paraffin flame bloom: catches low pilot flame right on the chimney lip, then burns in a seamless loop ----
  fx.shape(kettleFlame, {
    name: 'flame', loop: false, dur: OPEN,
    pos: (u) => [0, potY + potR * 0.66 * (0.35 + 0.65 * ease.outBack(u))],
    size: [
      (u) => flameHalfW * (0.35 + 0.65 * ease.outCubic(u)),
      (u) => flameQuadH * (0.30 + 0.70 * ease.outCubic(u)),
    ],
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.88,
    alpha: (u) => (u < 1 ? (flat ? 1 : Math.min(1, u / 0.22)) : 0),
    p: { sway: sway * 0.5, pilot: ramp(0.95, 0.25, ease.out), bloom: ramp(0.75, 1.1) },
  });
  fx.shape(kettleFlame, {
    name: 'flame', at: OPEN,
    pos: [0, flameY],
    size: [flameHalfW, flameQuadH],
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.88,
    alpha: 1,
    p: { sway, pilot: 0.25, bloom: 0.92 + 0.24 * flicker },
    close: { size: shutFlame },
  });

  // ---- 4. Squat cast-iron orchard smudge pot (drawn over the flame's very base lip for crisp grounding) ----
  fx.shape(smudgeKettle, {
    name: 'kettle', loop: false, dur: OPEN, pos: [0, potY],
    size: (u) => potR * (0.35 + 0.65 * ease.outBack(u)),
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.52,
    alpha: (u) => (u < 1 ? (flat ? 1 : Math.min(1, u / 0.18)) : 0),
    p: { heat: ramp(0.45, 1.0), potW: 1 },
  });
  fx.shape(smudgeKettle, {
    name: 'kettle', at: OPEN, pos: [0, potY],
    size: potR,
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.52,
    alpha: 1,
    p: { heat: 0.85 + 0.35 * flicker, potW: 1 },
    close: { size: shutKettle },
  });

  // ---- 5. Rising paraffin embers & sparks thrown upward (emberCount, longest life 1.0 s divides PERIOD = 2 s) ----
  const emberRate = fx.p.emberCount * fx.intensity * (calm ? 0.45 : 1);
  if (emberRate > 0) {
    fx.sprites({
      name: 'embers', sprite: 'spark', rate: emberRate, life: [0.45, 1.0],
      from: { shape: 'box', w: potR * 0.58, h: 0.16, at: [0, lipY + 0.10] },
      dir: Math.PI / 2, spread: 0.68, speed: [1.05, 2.05], gravity: -1.75, drag: 0.52,
      rot: 'velocity', wobble: calm ? undefined : { amp: 0.18, freq: 2.0 },
      size: [0.050, 0.092], aspect: [2.2, 3.8],
      sizeOver: pix ? keys([0, 0.45], [0.16, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.3], [0.15, 1], [1, 0.15]),
      alphaOver: flat ? undefined : fade(0.08, 0.32),
      color: [hot, 'accent', 'primary', 'secondary'], glow: 1, close: shrinkOut,
    });
    // Crisp wick-ignition spark pop on opening.
    fx.sprites({
      name: 'embers', loop: false, at: 0.06, sprite: 'spark', count: Math.max(4, Math.round(fx.p.emberCount * 0.45 * k)),
      emit: 0.12, life: [0.28, 0.48], from: { shape: 'point', at: [0, lipY] },
      dir: Math.PI / 2, spread: 1.05, speed: [1.0, 2.0], gravity: -1.1, drag: 1.4,
      rot: 'velocity', size: [0.045, 0.075], aspect: [2.2, 3.6],
      sizeOver: pix ? keys([0, 0.5], [0.2, 1], [0.75, 0.7], [1, 0]) : ramp(1, 0),
      alphaOver: flat ? undefined : fade(0.05, 0.4),
      color: [hot, 'accent', 'primary'], glow: 1,
    });
  }

  // ---- 6. Fine cooled cinders & orchard frost glints drifting downward (real positive gravity) ----
  const ashRate = fx.p.ashDrift * fx.intensity * (calm ? 0.45 : 1);
  if (ashRate > 0) {
    fx.sprites({
      name: 'frostAsh', sprite: 'mote', rate: ashRate, life: [0.5, 1.0],
      from: { shape: 'box', w: poolR * 1.45, h: 0.4, at: [0, lipY + flameH * 0.55] },
      dir: -Math.PI / 2, spread: 0.55, speed: [0.12, 0.35], gravity: 1.85, drag: 0.7,
      wobble: calm ? undefined : { amp: 0.12, freq: 1.5 },
      size: [0.044, 0.082],
      sizeOver: pix ? keys([0, 0.4], [0.18, 1], [0.74, 0.8], [1, 0]) : keys([0, 0.2], [0.2, 1], [1, 0]),
      alphaOver: flat ? undefined : fade(0.14, 0.36),
      color: ['accent', 'secondary', 'primary', hot], glow: 0.85, close: shrinkOut,
    });
  }

  // ---- 7. Warm flickering firelight illuminating the orchard trunk above the pot ----
  fx.light({
    name: 'light', at: OPEN, pos: [0, lipY + flameH * 0.45],
    color: 'primary', radius: poolR * 2.5 + flameH,
    intensity: (u) => (0.75 + 0.25 * flicker) * (0.82 + 0.18 * Math.cos(u * TAU * 2)),
    close: { alpha: keys([0, 1], [GONE, 0]) },
  });

  // Wick catch pop, quiet sustained paraffin burn hum, and snuff-out whoosh.
  fx.feel({ shake: 0.04 * k, at: 0 });
  fx.sound('pop', { at: 0, volume: 0.34, pitch: 0.84 });
  fx.sound('rain', { loop: true, volume: 0.22, pitch: 0.65 });
  fx.sound('whoosh', { when: 'stop', volume: 0.42, pitch: 0.82 });
}

export default defineEffect({
  id: 'fire.frost-smudge-pot-orchard-rows',
  title: 'Frost Smudge Pot Orchard Rows',
  category: 'fire',
  kind: 'flame',
  objects: ['kettle'],
  source: 'frost-smudge-pot-orchard-rows/paraffin-kettle-ember-bloom',
  use: 'A squat cast-iron orchard smudge pot catches with a low paraffin pilot flame and settles into a warm ember bloom with rising smoke haze and sparks; place along frosty paths or camp rows and stop to snuff out.',
  find: {
    en: ['smudge pot', 'orchard fire', 'paraffin kettle', 'brazier', 'frost heater', 'oil pot', 'ember bloom', 'smoke haze', 'fire pot'],
    zh: ['果园防霜炉', '煤油炉', '烟熏火盆', '火盆', '防霜火堆', '余烬烟雾'],
  },
  events: ['fire.burn', 'ambient.dust', 'ambient.fireflies'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  center: [0, 0.35],
  extent: 2.2,
  extentMax: 4.0,
  elemental: true,
  params: {
    emberCount: {
      default: 18, min: 0, max: 44,
      about: 'Rising paraffin sparks and embers thrown upward per second; 0 for none.',
    },
    flameHeight: {
      default: 1.15, min: 0.55, max: 1.85,
      about: 'Height of the undulating paraffin flame bloom above the smudge pot lip, in world units.',
    },
    smokeThickness: {
      default: 1, min: 0.25, max: 1.8,
      about: 'Volume and thickness of the rising orchard smudge smoke curling above the flame.',
    },
    potSize: {
      default: 0.62, min: 0.36, max: 0.92,
      about: 'Scale of the squat cast-iron smudge pot and its chimney lip, in world units.',
    },
    flameSway: {
      default: 0.24, min: 0.04, max: 0.48,
      about: 'How strongly the night orchard breeze bends and waves the burning flame plume.',
    },
    warmthPool: {
      default: 1.15, min: 0.6, max: 1.75,
      about: 'Radius of the warm firelight pool glowing across the frosted orchard ground, in world units.',
    },
    ashDrift: {
      default: 10, min: 0, max: 28,
      about: 'Fine cooled cinders and frost glints drifting down around the orchard pot per second; 0 for none.',
    },
    flickerPulse: {
      default: 0.85, min: 0.15, max: 1.5,
      about: 'Strength of the hearth heat pulse in the pot breather slots and warm ground glow.',
    },
  },
  variants: {
    orchardParaffin: {
      about: 'Classic cold-night orchard smudge pot with deep orange flame bloom, slate-iron kettle and steady embers.',
      colors: ['#ff7e1a', '#2e446e', '#ffe478'],
      params: { flameHeight: 1.25, emberCount: 22, smokeThickness: 1.1 },
    },
    bluePilot: {
      about: 'Fresh-lit paraffin wick burning a low hot cobalt-cyan pilot flame with wispy thin smoke.',
      colors: ['#24b8ff', '#1c2b66', '#d4f6ff'],
      params: { flameHeight: 0.68, emberCount: 10, smokeThickness: 0.4, flickerPulse: 1.25 },
    },
    heavySmudge: {
      about: 'Thick frost-protection burn throwing dense rolling smudge haze, tall crimson-amber flame and dense sparks.',
      colors: ['#ff4a1c', '#5c2418', '#ffd15c'],
      speed: 1.15,
      params: { flameHeight: 1.7, smokeThickness: 1.7, emberCount: 38, flameSway: 0.4 },
    },
    spentEmber: {
      about: 'Quiet pre-dawn smudge kettle dying down with a small steady flame, falling ash and no rising embers.',
      colors: ['#e85d24', '#382a3d', '#ffb866'],
      speed: 0.78,
      params: { flameHeight: 0.62, emberCount: 0, ashDrift: 22, smokeThickness: 0.65 },
      parts: { warmthRing: { off: true } },
    },
    copperEmber: {
      about: 'Copper-toned pot with a small low glow, thin smoke and embers slowly fading into ash.',
      colors: ['#c8692f', '#5a3320', '#ffb27a'],
      speed: 0.7,
      params: { flameHeight: 0.58, emberCount: 14, ashDrift: 20, smokeThickness: 0.5, flickerPulse: 0.4, flameSway: 0.1 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
