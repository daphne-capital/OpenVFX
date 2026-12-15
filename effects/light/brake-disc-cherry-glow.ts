import { clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { brakeCaliper, heatHalo, rotorDisc } from '../../shapes/light-brake-disc-cherry-glow.ts';

type Params =
  | 'bloomSpread'
  | 'cherryDepth'
  | 'ventCount'
  | 'rotorRadius'
  | 'stopSpin'
  | 'haloGlow'
  | 'sparkCount'
  | 'heatMotes';

const DUR = 1.95;
const UP = Math.PI / 2;

function snapZero(v: number, flat: boolean, cut = 0.25): number {
  return flat && v < cut ? 0 : v;
}

function make(fx: Fx<Params>, calm: boolean): void {
  const bloomSp = fx.p.bloomSpread;
  const cherry = fx.p.cherryDepth;
  const vents = Math.round(fx.p.ventCount);
  const R = fx.p.rotorRadius;
  const spinTurns = fx.p.stopSpin;
  const hGlow = fx.p.haloGlow;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const phase = fx.rand.next();

  // Rotor quad size: outer steel rim sits at 0.76 inside the quad so soft cherry bloom never clips the quad edge.
  const rotorQuad = R / 0.76;
  const haloQuad = rotorQuad * (1.06 + 0.1 * Math.min(1.5, hGlow));

  // Shared timing phases across the 1.95 s hard-stop & vent-by-vent cooldown.
  const stopDur = 0.44;
  const bodyDur = 1.76;
  const bodyScale = (u: number): number => {
    if (u < 0.09) return 0.48 + 0.52 * ease.outBack(u / 0.09);
    if (u > 0.94) return 0;
    if (u > 0.82) return snapZero(1 - ease.in((u - 0.82) / 0.12), flat);
    return 1;
  };
  const spinAngle = (u: number): number => {
    if (calm) return phase * TAU;
    const t = u * bodyDur;
    const decel = ease.outCubic(clamp01(t / stopDur));
    return phase * TAU - spinTurns * TAU * decel;
  };
  const bloomCurve = (u: number): number => {
    const t = u * bodyDur;
    const rise = ease.outCubic(clamp01((t - 0.06) / Math.max(0.28, 0.72 / Math.sqrt(bloomSp))));
    return rise * (0.65 + 0.45 * bloomSp);
  };
  const coolCurve = (u: number): number => {
    const t = u * bodyDur;
    if (t < 0.84) return 0;
    return ease.inOut(clamp01((t - 0.84) / 0.74));
  };

  // ---- 1. Radiant thermal heat bloom aura expanding behind the hot rotor ring (fades cleanly before cooled disc shrinks)
  const haloDur = 1.38;
  const haloScale = (u: number): number => {
    if (!flat) return 0.85 + 0.18 * ease.out(u);
    if (u < 0.16) return 0.4 + 0.6 * ease.out(u / 0.16);
    if (u > 0.92) return 0;
    if (u > 0.72) return snapZero(1 - ease.in((u - 0.72) / 0.2), flat, 0.28);
    return 1;
  };
  fx.shape(heatHalo, {
    name: 'heatBloom',
    at: 0.1,
    dur: haloDur,
    size: (u) => haloQuad * haloScale(u),
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: 0.88,
    alpha: flat ? 0.9 : keys([0, 0], [0.22, 0.86], [0.58, 0.76], [0.88, 0.08], [1, 0]),
    p: {
      spread: (u) => ease.outCubic(clamp01(u * 1.4)) * Math.min(1.4, bloomSp),
      strength: hGlow,
      solid: flat ? 1 : 0,
    },
  });
  fx.light({
    name: 'heatBloom',
    at: 0.06,
    dur: 1.66,
    pos: [0, 0],
    color: 'primary',
    intensity: keys([0, 0.15], [0.35, 0.95 * Math.min(1.5, hGlow)], [0.62, 0.82 * Math.min(1.5, hGlow)], [1, 0]),
    radius: R * 2.2 + 1,
  });

  // ---- 2. Vented steel brake rotor spinning to a stop, blooming cherry-hot inside out, then cooling vent by vent
  fx.shape(rotorDisc, {
    name: 'rotorDisc',
    at: 0,
    dur: bodyDur,
    size: (u) => rotorQuad * bodyScale(u),
    rot: spinAngle,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.62,
    p: {
      vents,
      bloom: bloomCurve,
      cherry,
      cool: coolCurve,
      phase,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 3. Performance brake caliper clamped firmly over the right-hand rotor arc
  fx.shape(brakeCaliper, {
    name: 'brakeCaliper',
    at: 0,
    dur: bodyDur,
    pos: (u) => {
      const t = u * bodyDur;
      // Subtle clamping bite vibration during the hard stop, settling dead still once stopped.
      const bite = !calm && t < stopDur ? -0.025 * (1 - t / stopDur) : 0;
      return [bite, 0];
    },
    size: (u) => rotorQuad * bodyScale(u),
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: 0.42,
    p: {
      heat: (u) => {
        const b = clamp01(bloomCurve(u));
        const c = coolCurve(u);
        return clamp01(0.25 + 0.85 * b * (1 - 0.78 * c));
      },
      solid: flat ? 1 : 0,
    },
  });

  // ---- 4. Tangential friction sparks flung downward from the brake caliper mouth during the hard stop
  if (fx.p.sparkCount > 0) {
    fx.sprites({
      name: 'brakeSparks',
      at: 0.04,
      sprite: 'spark',
      count: fx.p.sparkCount * k,
      emit: 0.36,
      life: [0.24, 0.52],
      from: { shape: 'arc', r: R * 0.86, a0: -0.68, a1: -0.22 },
      dir: -Math.PI * 0.56,
      spread: 0.68,
      speed: calm ? [0.7 * R, 1.35 * R] : [1.55 * R, 3.1 * R],
      gravity: 3.6,
      drag: 1.45,
      size: [0.052 * Math.sqrt(R), 0.09 * Math.sqrt(R)],
      aspect: [2.1, 3.5],
      sizeOver: pix ? keys([0, 0.6], [0.15, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.6], [0.15, 1], [0.75, 0.8], [1, 0.1]),
      alphaOver: pix ? undefined : fade(0.06, 0.35),
      color: ['core', 'primary', 'accent'],
      glow: 1,
    });
  }

  // ---- 5. Buoyant thermal heat motes and thin heated pad vapour rising off the glowing rotor
  if (fx.p.heatMotes > 0) {
    fx.sprites({
      name: 'heatMotes',
      at: 0.28,
      sprite: 'mote',
      count: fx.p.heatMotes * k,
      emit: 0.72,
      life: [0.38, 0.68],
      from: { shape: 'ring', r: R * 0.68 },
      dir: UP,
      spread: 0.55,
      speed: calm ? [0.14, 0.32] : [0.22, 0.56],
      gravity: -(1.15 + 0.45 * bloomSp),
      drag: 1.35,
      size: [0.05, 0.088],
      sizeOver: pix ? keys([0, 0.35], [0.2, 1], [0.74, 0.8], [1, 0]) : keys([0, 0.35], [0.2, 1], [0.74, 0.8], [1, 0.15]),
      alphaOver: pix ? undefined : fade(0.14, 0.38),
      wobble: calm ? undefined : { amp: 0.08, freq: 1.6 },
      color: ['core', 'accent', 'primary'],
      glow: 0.95,
    });
    fx.sprites({
      name: 'heatMotes',
      at: 0.22,
      sprite: 'puff',
      count: Math.max(3, Math.round(fx.p.heatMotes * 0.45 * k)),
      emit: 0.62,
      life: [0.4, 0.66],
      from: { shape: 'box', w: R * 0.35, h: R * 0.35, at: [R * 0.72, R * 0.24] },
      dir: UP,
      spread: 0.65,
      speed: calm ? [0.18, 0.36] : [0.3, 0.65],
      gravity: -0.95,
      drag: 1.5,
      size: flat ? [0.085, 0.14] : [0.13, 0.22],
      sizeOver: pix ? keys([0, 0.3], [0.25, 0.95], [0.72, 1], [1, 0]) : keys([0, 0.3], [0.25, 0.95], [0.75, 1.15], [1, 0.2]),
      alpha: flat ? 0.82 : 0.42,
      alphaOver: pix ? undefined : fade(0.16, 0.44),
      wobble: calm ? undefined : { amp: 0.09, freq: 1.2 },
      color: ['accent', 'secondary', 'primary'],
      glow: 0.42,
    });
  }

  // ---- Sound and tactile braking feel
  fx.sound('sweep', { at: 0.02, volume: 0.55, pitch: 0.75 + 0.18 * spinTurns });
  fx.sound('heavy', { at: stopDur - 0.04, volume: 0.42, pitch: 0.85 });
  fx.sound('rise', { at: 0.32, volume: 0.32, pitch: 1.15 });
  if (!calm) {
    fx.feel({ at: 0.06, shake: 0.055, zoom: 0.015 });
    fx.feel({ at: stopDur, shake: 0.035 });
  }
}

export default defineEffect({
  id: 'light.brake-disc-cherry-glow',
  title: 'Brake Disc Cherry Glow',
  category: 'light',
  source: 'brake-disc-cherry-glow/vented-rotor-cherry-bloom',
  use: 'A vented steel brake rotor spins to a hard stop, catches an incandescent cherry-red bloom from the inside out, and cools dark vent by vent.',
  find: {
    en: ['brake disc', 'cherry glow', 'vented rotor', 'hot brakes', 'brake caliper', 'glowing rotor', 'hard stop', 'racing brakes'],
    zh: ['刹车盘红热', '通风制动盘', '刹车卡钳', '金属热辉', '制动散热'],
  },
  events: ['land.heavy'],
  timing: 'once',
  duration: DUR,
  extent: 2.15,
  extentMax: 3.45,
  center: [0.04, 0.05],
  elemental: true,
  params: {
    bloomSpread: {
      default: 1,
      min: 0.45,
      max: 1.75,
      about: 'How wide and fast the incandescent thermal bloom spreads from the inner vent roots across the rotor ring.',
    },
    cherryDepth: {
      default: 0.85,
      min: 0.25,
      max: 1,
      about: 'Richness and depth of the glowing cherry-red heat saturating the rotor ribs and vents.',
    },
    ventCount: {
      default: 10,
      min: 6,
      max: 16,
      about: 'Number of radial vent slots and cooling ribs around the steel brake rotor; rounded to a whole number.',
    },
    rotorRadius: {
      default: 1.25,
      min: 0.75,
      max: 1.8,
      about: 'Outer radius of the vented steel brake disc in units.',
    },
    stopSpin: {
      default: 1,
      min: 0.2,
      max: 2.2,
      about: 'Turns the rotor spins through as it decelerates to a hard stop.',
    },
    haloGlow: {
      default: 1,
      min: 0.3,
      max: 1.85,
      about: 'Reach and brightness of the radiant heat halo blooming around the hot rotor.',
    },
    sparkCount: {
      default: 20,
      min: 0,
      max: 44,
      about: 'Friction sparks flung tangentially from the brake caliper during the stop; 0 for none.',
    },
    heatMotes: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Buoyant heat motes and pad vapour wisps rising off the glowing disc; 0 for none.',
    },
  },
  variants: {
    enduranceRed: {
      about: 'A race-car steel rotor glowing incandescent cherry-red after a heavy hairpin stop with fierce caliper sparks.',
      colors: ['#ff3b1f', '#591616', '#f2b824', '#fff2b0'],
      params: { cherryDepth: 1, bloomSpread: 1.45, sparkCount: 38, haloGlow: 1.45, ventCount: 12 },
      intensity: 1.2,
    },
    ceramicBlue: {
      about: 'A carbon-ceramic performance disc burning superheated plasma-violet under a cyan racing caliper.',
      colors: ['#b84dff', '#2c1f4d', '#2ee6ff', '#f0e8ff'],
      params: { ventCount: 14, bloomSpread: 1.3, stopSpin: 1.7, heatMotes: 24 },
      pitch: 1.2,
    },
    aircraftGear: {
      about: 'A heavy, wide landing-gear steel disc with sixteen thick cooling ribs glowing deep ember-amber.',
      colors: ['#ff7a1a', '#522c19', '#8798a8', '#ffe69e'],
      params: { rotorRadius: 1.65, ventCount: 16, stopSpin: 0.65, sparkCount: 28, heatMotes: 26 },
      pitch: 0.8,
    },
    quietCool: {
      about: 'A compact street rotor cooling cleanly vent by vent with no friction sparks or rising heat motes.',
      params: { rotorRadius: 0.9, ventCount: 8, sparkCount: 0, heatMotes: 0, haloGlow: 0.65 },
      parts: { brakeSparks: { off: true }, heatMotes: { off: true } },
      volume: 0.6,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
