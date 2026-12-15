import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { cinderChar, cinderSeed } from '../../shapes/buff-burn-status-ember-tick.ts';

type Param =
  | 'seedCount'
  | 'landingSpread'
  | 'seedGlow'
  | 'approachReach'
  | 'charRadius'
  | 'tickSparks'
  | 'emberDrift'
  | 'tickPulse';

const UP = Math.PI / 2;
const DURATION = 1.05;
const TICK_TIME = 0.56;

interface SeedPlan {
  sx: number;
  sy: number;
  mx: number;
  my: number;
  ax: number;
  ay: number;
  at: number;
  flight: number;
  dur: number;
  rot: number;
  sizeMul: number;
}

/** Darken cooling embers slightly without overriding the game's recoloured rgb. */
function coolEmber(p: Particle, amount: number): void {
  const t = ease.in(clamp01((p.u - 0.55) / 0.45)) * amount;
  const lum = 0.2126 * p.rgb[0] + 0.7152 * p.rgb[1] + 0.0722 * p.rgb[2];
  const k = 1 - 0.32 * t;
  p.rgb[0] = (p.rgb[0] + (lum - p.rgb[0]) * 0.35 * t) * k;
  p.rgb[1] = (p.rgb[1] + (lum - p.rgb[1]) * 0.35 * t) * k;
  p.rgb[2] = (p.rgb[2] + (lum - p.rgb[2]) * 0.35 * t) * k;
}

/** Quadratic Bezier point along a seed's curved drift-in path. */
function driftPoint(seed: SeedPlan, t: number): readonly [number, number] {
  const omt = 1 - t;
  return [
    omt * omt * seed.sx + 2 * omt * t * seed.mx + t * t * seed.ax,
    omt * omt * seed.sy + 2 * omt * t * seed.my + t * t * seed.ay,
  ];
}

/** Shared builder for both normal and reduced-motion (`calm`) plays. */
function buildBurnTick(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;

  const seedCount = Math.round(fx.p.seedCount);
  const spread = fx.p.landingSpread * k;
  const glowScale = fx.p.seedGlow;
  const reach = (calm ? fx.p.approachReach * 0.28 : fx.p.approachReach) * k;
  const charR = fx.p.charRadius * k;
  const pulseAmt = fx.p.tickPulse;

  // Deterministic constellation of anchor points and curved incoming drift paths.
  const basePhase = fx.rand.angle();
  const seeds: SeedPlan[] = [];
  for (let i = 0; i < seedCount; i += 1) {
    const ang = basePhase + (i / seedCount) * TAU + fx.rand.range(-0.28, 0.28);
    // Mix inner and outer anchor points so the embers read as an organic clinging constellation.
    const ringBand = i % 3 === 0 ? fx.rand.range(0.24, 0.54) : fx.rand.range(0.58, 1.0);
    const anchorR = spread * ringBand;
    const ax = Math.cos(ang) * anchorR;
    const ay = Math.sin(ang) * anchorR;

    const driftAng = ang + fx.rand.range(-0.42, 0.42);
    const startR = anchorR + reach * fx.rand.range(0.84, 1.1);
    const sx = Math.cos(driftAng) * startR;
    const sy = Math.sin(driftAng) * startR;

    // Perpendicular curve bow for organic drifting motion.
    const dx = ax - sx;
    const dy = ay - sy;
    const dist = Math.max(0.01, Math.hypot(dx, dy));
    const bow = (i % 2 === 0 ? 1 : -1) * (calm ? 0.08 : 0.28) * dist * fx.rand.range(0.6, 1.15);
    const mx = (sx + ax) * 0.5 + (-dy / dist) * bow;
    const my = (sy + ay) * 0.5 + (dx / dist) * bow;

    // Launch the first pair immediately at t=0 so the very first frames read clearly.
    const at = i < 2 ? 0 : ((i - 1) / Math.max(1, seedCount - 1)) * (calm ? 0.04 : 0.085);
    const flight = calm ? 0.14 : 0.19;
    // Stagger cooling times so anchored embers wink out organically one by one.
    const coolOff = 0.74 + (i % 3) * 0.065 + fx.rand.range(-0.02, 0.03);
    const dur = Math.min(coolOff, DURATION - 0.05 - at);
    seeds.push({
      sx,
      sy,
      mx,
      my,
      ax,
      ay,
      at,
      flight,
      dur,
      rot: pix ? 0 : fx.rand.range(-0.35, 0.35),
      sizeMul: fx.rand.range(0.8, 1.24),
    });
  }

  // ---- 1. Char glow: subtle asymmetric scorch-ember fissures behind the anchored seeds.
  const charAt = 0.11;
  const charDur = 0.77;
  const charTickU = clamp01((TICK_TIME - charAt) / charDur);
  const pulseCurve = (u: number): number => {
    if (calm) return 0.32 * pulseAmt * bump(0.38)(u);
    const landBeat = Math.exp(-(((u - 0.18) / 0.11) ** 2)) * 0.85;
    const tickBeat = Math.exp(-(((u - charTickU) / 0.1) ** 2)) * 1.0;
    return clamp01((0.15 + 0.65 * Math.max(landBeat, tickBeat)) * Math.min(1.45, 0.55 + 0.45 * pulseAmt));
  };
  const charWidth = (u: number): number => {
    const base = (flat ? 0.115 + 0.04 * pulseAmt : 0.085 + 0.034 * pulseAmt) * (flat ? Math.min(1.25, Math.sqrt(fx.look.chunk)) : 1);
    const env = flat
      ? keys([0, 0.08], [0.16, 0.96], [0.56, 1.06], [0.76, 0.68], [0.86, 0])(u)
      : keys([0, 0.04], [0.16, 0.95], [0.56, 1.05], [0.84, 0.45], [0.98, 0])(u);
    return Math.min(0.24, base * env * (1 + 0.25 * pulseCurve(u)));
  };
  const charRadiusCurve = (u: number): number => {
    const open = 0.36 + 0.25 * ease.outCubic(clamp01(u / 0.22));
    const swell = 0.05 * pulseAmt * pulseCurve(u);
    const cool = 0.09 * ease.in(clamp01((u - 0.68) / 0.32));
    return Math.min(0.7, Math.max(0.24, open + swell - cool));
  };

  if (soft) {
    fx.shape(glow, {
      name: 'charGlow',
      at: charAt,
      dur: charDur,
      size: charR * 1.32,
      color: 'secondary',
      color2: 'primary',
      glow: 0.72,
      alpha: (u) => {
        const env = keys([0, 0], [0.18, 0.34], [0.56, 0.42], [0.95, 0])(u);
        return env * (0.72 + 0.38 * pulseCurve(u));
      },
      p: { radius: 0.86, power: 1.9 },
    });
  }

  fx.shape(cinderChar, {
    name: 'charGlow',
    at: charAt,
    dur: charDur,
    size: charR * 1.3,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.78 : 0,
    alpha: flat ? 1 : keys([0, 0], [0.14, 0.88], [0.56, 0.96], [0.8, 0.68], [0.98, 0]),
    p: {
      radius: charRadiusCurve,
      width: charWidth,
      pulse: pulseCurve,
      arcs: Math.max(4, Math.min(6, Math.round(seedCount * 0.75))),
      phase: basePhase / TAU,
    },
  });

  // ---- 2. Drift trails: bold curved incoming streaks tracing each hot speck as it sweeps onto the target.
  const trailWidth = (0.068 + 0.036 * glowScale) * k * (flat ? Math.min(1.25, Math.sqrt(fx.look.chunk)) : 1);
  for (const s of seeds) {
    const tDur = s.flight + 0.1;
    fx.ribbon({
      name: 'driftTrails',
      at: s.at,
      dur: tDur,
      segments: 10,
      path: (t) => driftPoint(s, t),
      head: ramp(0.12, 1, ease.outCubic),
      tail: keys([0, 0], [0.24, 0.04], [0.76, 0.66], [1, 1]),
      width: keys([0, trailWidth * 0.7], [0.25, trailWidth], [0.78, trailWidth * 0.7], [1, 0]),
      taper: (t) => 0.25 + 0.75 * t,
      color: ['secondary', 'secondary', 'primary', 'accent'],
      alpha: flat ? 1 : keys([0, 0.55], [0.14, 0.96], [0.8, 0.72], [1, 0]),
      glow: soft ? 0.92 : 0,
    });
  }

  // ---- 3. Anchored cinderwick seeds: drift in, snap with crisp star-glint ticks, hold steady, then dim cleanly.
  const seedBaseSize = 0.36 * glowScale * k * (flat ? Math.min(1.18, Math.sqrt(fx.look.chunk)) : 1);
  for (const s of seeds) {
    const landU = clamp01(s.flight / s.dur);
    const tickU = clamp01((TICK_TIME - s.at) / s.dur);
    const fullSize = seedBaseSize * s.sizeMul;

    const posFn = (u: number): readonly [number, number] => {
      if (u >= landU) return [s.ax, s.ay];
      return driftPoint(s, ease.outCubic(u / Math.max(0.01, landU)));
    };

    const flashFn = (u: number): number => {
      if (calm) {
        return clamp01(0.28 * glowScale * keys([0, 0.12], [landU, 0.75], [0.68, 0.45], [0.92, 0])(u));
      }
      const landPeak = Math.exp(-(((u - landU) / 0.085) ** 2));
      const tickPeak = Math.exp(-(((u - tickU) / 0.09) ** 2)) * clamp01(0.5 + 0.55 * (pulseAmt / 1.4));
      const idle = u > landU && u < 0.84 ? 0.14 : 0.08;
      const tailOff = keys([0, 1], [0.78, 1], [0.92, 0])(u);
      return clamp01(Math.max(idle, landPeak, tickPeak) * tailOff);
    };

    const sizeFn = (u: number): number => {
      const enter = u < landU ? 0.58 + 0.38 * ease.out(u / Math.max(0.01, landU)) : 0.92;
      const landPop = calm ? 0 : 0.38 * Math.exp(-(((u - landU) / 0.08) ** 2));
      const tickPop = calm ? 0 : 0.36 * pulseAmt * Math.exp(-(((u - tickU) / 0.085) ** 2));
      const cool = flat
        ? keys([0, 1], [0.74, 0.9], [0.86, 0.5], [0.89, 0])(u)
        : keys([0, 1], [0.72, 0.9], [0.95, 0.25], [1, 0])(u);
      const scale = (enter + landPop + tickPop) * cool;
      if (flat && u > 0.85 && scale < 0.44) return 0;
      return fullSize * scale;
    };

    const coreFn = (u: number): number => {
      const fl = flashFn(u);
      return clamp01((0.24 + 0.1 * fl) * keys([0, 0.84], [landU, 1], [0.78, 0.84], [0.94, 0.18])(u));
    };

    fx.shape(cinderSeed, {
      name: 'seeds',
      at: s.at,
      dur: s.dur,
      pos: posFn,
      size: sizeFn,
      color: 'primary',
      color2: 'core',
      color3: 'accent',
      glow: soft ? 0.95 : 0,
      alpha: flat ? 1 : keys([0, 0.45], [0.08, 1], [0.76, 0.95], [0.98, 0]),
      p: {
        core: coreFn,
        flash: flashFn,
        rot: s.rot,
      },
    });
  }

  // ---- 4. Flickering tick sparks: crisp sparks bursting visibly beyond the char aura on landing and burn tick.
  const sparkTotal = fx.p.tickSparks * n;
  if (sparkTotal >= 0.5) {
    const sparkSizeOver = flat ? keys([0, 0.5], [0.16, 1], [0.68, 0.55], [0.72, 0]) : fall(0.32);
    const sparkAlphaOver = flat ? fade(0, 0) : fade(0.05, 0.42);
    const burstOne = Math.max(1, sparkTotal * 0.55);
    const burstTwo = Math.max(1, sparkTotal * 0.45);

    fx.sprites({
      name: 'sparks',
      sprite: 'spark',
      at: 0.16,
      emit: calm ? 0.16 : 0.1,
      count: burstOne,
      life: [0.24, 0.38],
      from: { shape: 'ring', r: Math.max(0.24, spread * 0.82) },
      speed: calm ? [1.2 * k, 2.2 * k] : [2.4 * k, 4.6 * k],
      drag: 3.4,
      gravity: 4.8 * k,
      size: [0.065 * k, 0.105 * k],
      aspect: [2.4, 4.2],
      rot: 'velocity',
      sizeOver: sparkSizeOver,
      alphaOver: sparkAlphaOver,
      color: ['core', 'accent', 'primary'],
      glow: 1,
    });

    fx.sprites({
      name: 'sparks',
      sprite: 'spark',
      at: TICK_TIME - 0.02,
      emit: 0.07,
      count: burstTwo,
      life: [0.22, 0.36],
      from: { shape: 'ring', r: Math.max(0.26, spread * 0.88) },
      speed: calm ? [1.0 * k, 1.8 * k] : [2.2 * k * (0.7 + 0.3 * pulseAmt), 4.2 * k * (0.7 + 0.3 * pulseAmt)],
      drag: 3.5,
      gravity: 4.4 * k,
      size: [0.06 * k, 0.1 * k],
      aspect: [2.2, 4.0],
      rot: 'velocity',
      sizeOver: sparkSizeOver,
      alphaOver: sparkAlphaOver,
      color: ['accent', 'secondary', 'secondary'],
      glow: 1,
    });
  }

  // ---- 5. Buoyant rising embers: glowing specks lifting visibly above the target with real negative gravity.
  const emberTotal = fx.p.emberDrift * n;
  if (emberTotal >= 0.5) {
    const emberSizeOver = flat
      ? keys([0, 0.5], [0.15, 1], [0.68, 0.8], [0.8, 0.5], [0.82, 0])
      : bump(0.24);
    const emberAlphaOver = flat ? fade(0, 0) : fade(0.08, 0.35);

    fx.sprites({
      name: 'embers',
      sprite: 'mote',
      at: 0.2,
      emit: 0.28,
      count: emberTotal,
      life: [0.38, 0.53],
      from: { shape: 'disc', r: Math.max(0.24, spread * 0.9) },
      dir: UP,
      spread: 0.95,
      speed: [0.75 * k, 1.5 * k],
      gravity: -3.6 * k,
      drag: 1.15,
      wobble: { amp: calm ? 0.05 : 0.16, freq: 2.8 },
      size: [0.076 * k, 0.125 * k],
      sizeOver: emberSizeOver,
      alphaOver: emberAlphaOver,
      color: ['primary', 'secondary', 'secondary'],
      glow: 0.95,
      each: (p) => coolEmber(p, 0.45),
    });
  }

  // ---- 6. Dynamic light, feel and sounds.
  fx.light({
    name: 'light',
    at: 0.08,
    dur: 0.88,
    color: 'primary',
    radius: (2.4 + 1.2 * charR) * k,
    intensity: (u) => {
      const env = keys([0, 0], [0.18, 1.15], [0.38, 0.65], [0.54, 1.3], [0.76, 0.45], [1, 0])(u);
      return env * (0.65 + 0.35 * glowScale) * (0.7 + 0.3 * pulseAmt);
    },
  });

  if (!calm) {
    fx.feel({ at: 0.18, shake: 0.1 });
    fx.feel({ at: TICK_TIME, shake: 0.08 });
  }

  fx.sound('whoosh', { at: 0.02, volume: 0.35, pitch: 1.35 });
  fx.sound('sparkle', { at: 0.18, volume: 0.6, pitch: 0.88 });
  fx.sound('hit', { at: TICK_TIME, volume: 0.45, pitch: 1.45 });
}

export default defineEffect({
  id: 'buff.burn-status-ember-tick',
  title: 'Burn Status Ember Tick',
  category: 'buff',
  use: 'Hot ember specks drift in and anchor onto a burning target with crisp flash ticks, flickering sparks and subtle char glow before dimming cleanly.',
  find: {
    en: ['burn status', 'ember tick', 'burn tick', 'damage over time', 'ignite', 'cinderwick', 'scorch', 'fire debuff', 'char glow'],
    zh: ['灼烧状态', '余烬跳伤', '燃烧跳字', '持续灼烧', '火星附着', '焦痕微光'],
  },
  events: ['player.hurt', 'hit.light'],
  timing: 'once',
  duration: DURATION,
  extent: 1.9,
  extentMax: 3.2,
  elemental: true,
  source: 'burn-status-ember-tick/cinderwick-seed-landing',
  params: {
    seedCount: { default: 6, min: 3, max: 12, about: 'Number of hot ember seeds that drift in and anchor onto the target; rounded to a whole number.' },
    landingSpread: { default: 0.78, min: 0.35, max: 1.4, about: 'Radius in units over which the anchored ember seeds scatter across the target.' },
    seedGlow: { default: 1, min: 0.5, max: 1.8, about: 'Size and flare strength of each anchored ember seed and its flash ticks.' },
    approachReach: { default: 0.82, min: 0.35, max: 1.7, about: 'Extra distance in units from which the hot ember specks drift in before anchoring.' },
    charRadius: { default: 0.98, min: 0.5, max: 1.8, about: 'Radius of the charred ember scorch arcs around the target, in units.' },
    tickSparks: { default: 12, min: 0, max: 30, about: 'How many flickering sparks pop off on seed landing and the burn tick; 0 for none.' },
    emberDrift: { default: 10, min: 0, max: 24, about: 'How many buoyant glowing embers drift upward off the target; 0 for none.' },
    tickPulse: { default: 1, min: 0.3, max: 2, about: 'How sharply the anchored seeds and char glow flare on the burn damage tick.' },
  },
  variants: {
    searing: {
      about: 'A high-heat white-gold burn tick with ten seeds, wider char glow and a fierce spray of sparks.',
      colors: ['#ff8a1f', '#d92a0a', '#ffd94a', '#fff5cc'],
      params: { seedCount: 10, seedGlow: 1.5, tickPulse: 1.8, tickSparks: 24, charRadius: 1.35 },
      shake: 1.6,
    },
    smolder: {
      about: 'A quiet, slow-cooling coal tick with four tight seeds, no flying sparks or trails and gentle rising embers.',
      colors: ['#d94a1a', '#7a1c0e', '#ff9b3d'],
      speed: 0.7,
      params: { seedCount: 4, landingSpread: 0.5, tickSparks: 0, emberDrift: 14, tickPulse: 0.5 },
      parts: { driftTrails: { off: true } },
    },
    venomTick: {
      about: 'A sharp acid status tick in toxic green and violet with brisk seed pulses and venomous droplets.',
      colors: ['#9ef01a', '#6a1fd0', '#e2ff66'],
      speed: 1.25,
      shapes: { mote: 'disc', spark: 'drop' },
      params: { seedCount: 7, landingSpread: 0.85, seedGlow: 1.25, tickPulse: 1.4, emberDrift: 12 },
      sounds: { hit: 'pop', sparkle: 'whoosh' },
    },
    frostbite: {
      about: 'A biting cold burn tick in icy cyan with diamond shards and chilled crystals sinking downward.',
      colors: ['#4fd8ff', '#1c6be0', '#d4f6ff'],
      shapes: { spark: 'diamond', mote: 'diamond' },
      gravity: -1,
      params: { seedCount: 6, seedGlow: 1.3, tickSparks: 16, approachReach: 1.3 },
      parts: { charGlow: { hue: 15 } },
    },
  },
  build(fx) {
    buildBurnTick(fx, false);
  },
  reduced(fx) {
    buildBurnTick(fx, true);
  },
});
