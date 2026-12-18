import { clamp01, defineEffect, ease, fade, keys, lerp, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { courtyardPuddle, stretchingStudent } from '../../shapes/water-courtyard-rain-training-puddles.ts';

type Param =
  | 'breathDensity'
  | 'steamRise'
  | 'coolLight'
  | 'stretchDepth'
  | 'puddleSize'
  | 'rainRate'
  | 'figureScale'
  | 'splashDrops';

const PERIOD = 2.0;
const OPEN = 0.24;

/**
 * Shared builder for normal and reduced-motion plays.
 * In `calm`, the student holds a gentler stretch with steady calm breath steam and light drizzle, keeping all parts and sounds.
 */
function buildCourtyardRain(fx: Fx<Param>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);
  const own = (part: string): boolean => fx.recoloured(part, true);

  const breathDens = fx.p.breathDensity;
  const steamRise = fx.p.steamRise * k;
  const coolLight = fx.p.coolLight;
  const stretchD = fx.p.stretchDepth;
  const puddleW = fx.p.puddleSize * k;
  const rainRate = fx.p.rainRate * fx.intensity;
  const figScale = fx.p.figureScale * k;
  const splashRate = fx.p.splashDrops * fx.intensity;

  // Per-play variation: subtle rain ripple offset and student facing right (+1) or left (-1).
  const rippleSeed = fx.rand.next();
  const facing = fx.rand.sign();

  // Seamless 2.0 s breathing stretch cycle (0 at u=0 -> peaks at u=0.55 deep forward exhale -> 0 at u=1).
  const stretchCurve = (u: number): number => {
    const wave = 0.5 - 0.5 * Math.cos(u * TAU);
    return clamp01((calm ? 0.35 + 0.35 * wave : wave) * Math.min(1.0, 0.55 + 0.45 * stretchD));
  };

  // Student figure placement: feet planted firmly on the courtyard puddle at y = 0.
  const figQuad = 1.48 * figScale;
  const figMidY = 0.55 * figQuad;

  // Mouth world position at cycle time u (matches stretchingStudent's head/shoulder coordinates!).
  const mouthAt = (u: number): Vec2 => {
    const b = stretchCurve(u);
    const bendAng = lerp(0.28, 1.02, b);
    const hipX = -0.08 - 0.05 * b;
    const hipY = -0.02 - 0.05 * b;
    const shX = hipX + Math.sin(bendAng) * 0.44;
    const shY = hipY + Math.cos(bendAng) * 0.44;
    const headX = shX + Math.sin(bendAng + 0.25) * 0.17 + 0.12;
    const headY = shY + Math.cos(bendAng + 0.25) * 0.17 - 0.05;
    const scaleUv = figQuad / 1.18;
    return [headX * scaleUv * facing, figMidY + headY * scaleUv];
  };

  // Clean release curves for flat vs soft themes (zero ghosts, zero pops; student stays grounded on its feet!).
  const puddleClose = flat
    ? { size: keys([0, 1], [0.46, 0.42], [0.47, 0], [1, 0]) }
    : { size: keys([0, 1], [0.75, 0.65]), alpha: keys([0, 1], [0.75, 0]) };
  const studentClose = flat
    ? {
      size: keys([0, 1], [0.47, 1], [0.58, 0], [1, 0]),
      p: { reveal: keys([0, 1], [0.46, 0.42], [0.47, 0], [1, 0]) },
    }
    : { alpha: keys([0, 1], [0.75, 0]), p: { reveal: keys([0, 1], [0.75, 0.68]) } };
  const ribbonClose = {
    size: keys([0, 1], [0.34, 0], [1, 0]),
    alpha: keys([0, 1], [0.34, 0], [1, 0]),
  };
  const spriteClose = { size: keys([0, 1], [0.35, 0], [1, 0]) };

  // 1. Rain-slicked courtyard flagstone puddle beneath the student.
  const puddleSizeXY: readonly [number, number] = [puddleW, puddleW * 0.42];
  const puddleParams = {
    reveal: 1,
    light: coolLight,
    phase: (u: number) => (u + rippleSeed) % 1,
  };
  if (flat) {
    fx.shape(courtyardPuddle, {
      name: 'puddleStone',
      loop: false,
      dur: OPEN,
      pos: [0, -0.04],
      size: puddleSizeXY,
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: 0,
      close: puddleClose,
      p: { ...puddleParams, reveal: (u) => 0.35 + 0.65 * ease.outCubic(u) },
    });
  }
  fx.shape(courtyardPuddle, {
    name: 'puddleStone',
    at: flat ? OPEN : 0,
    dur: PERIOD,
    pos: [0, -0.04],
    size: puddleSizeXY,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.26 * Math.min(1.35, 0.7 + 0.3 * coolLight) : 0,
    close: puddleClose,
    p: puddleParams,
  });

  // 2. Martial-arts student performing the slow rhythmic forward stretch.
  const studentParams = {
    reveal: 1,
    bend: stretchCurve,
    facing,
    light: coolLight,
  };
  if (flat) {
    fx.shape(stretchingStudent, {
      name: 'studentForm',
      loop: false,
      dur: OPEN,
      pos: [0, figMidY],
      size: figQuad,
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: 0,
      close: studentClose,
      p: { ...studentParams, reveal: (u) => 0.35 + 0.65 * ease.outCubic(u) },
    });
  }
  fx.shape(stretchingStudent, {
    name: 'studentForm',
    at: flat ? OPEN : 0,
    dur: PERIOD,
    pos: [0, figMidY],
    size: figQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.28 * Math.min(1.35, 0.7 + 0.3 * coolLight) : 0,
    close: studentClose,
    p: studentParams,
  });

  // 3. Soft billowing horizontal-drifting breath-steam wisps that hang in the drizzle and thin sideways into the rain.
  const plumeColor: Role[] = own('breathPlume')
    ? ['primary', 'accent', 'secondary']
    : soft
      ? ['core', 'accent', 'primary']
      : ['accent', 'primary'];

  const addBreathRibbon = (yShift: number, wMul: number, driftMul: number, phaseShift: number): void => {
    const baseW = (0.16 + 0.11 * breathDens) * wMul * (pixel ? 1.12 : 1);
    const driftX = (0.78 + 0.46 * steamRise) * driftMul * facing;
    const liftY = (0.18 + 0.24 * steamRise) * driftMul;

    fx.ribbon({
      name: 'breathPlume',
      dur: PERIOD,
      path: (sPos, u) => {
        const [mx, my] = mouthAt(u);
        const reach = ease.out(sPos);
        // Gentle billowing sideways S-curl: hangs forward from the mouth, lifts softly, and curves horizontally into the drizzle.
        const swayY = Math.sin(sPos * 4.8 - u * TAU + phaseShift) * (calm ? 0.08 : 0.18) * (0.25 + 0.75 * sPos);
        const billowX = Math.cos(sPos * 3.2 - u * TAU + phaseShift) * 0.08 * sPos * facing;
        return [
          mx + (reach * driftX + billowX) * (0.62 + 0.38 * stretchCurve(u)),
          my + yShift + Math.sqrt(reach) * liftY + swayY,
        ];
      },
      // Exhale drifts out cleanly as the bend deepens, hangs in the rain, and thins out smoothly before the next breath.
      head: keys([0, 0], [0.10, 0], [0.56, 1], [1, 1]),
      tail: keys([0, 0], [0.36, 0], [0.92, 1], [1, 1]),
      width: flat
        ? keys([0, 0], [0.12, 0], [0.36, baseW], [0.68, baseW * 0.78], [0.88, 0], [1, 0])
        : keys([0, 0], [0.10, 0], [0.36, baseW], [0.70, baseW * 0.72], [0.92, 0], [1, 0]),
      taper: (sPos) => Math.sin(sPos * Math.PI) * (0.65 + 0.55 * sPos),
      color: plumeColor,
      alpha: flat ? 1 : keys([0, 0], [0.12, 0], [0.34, Math.min(0.82, 0.48 + 0.22 * breathDens)], [0.72, 0.44], [0.92, 0], [1, 0]),
      glow: soft ? 0.48 : 0,
      close: ribbonClose,
      segments: 24,
    });
  };

  addBreathRibbon(0.03, 1.0, 1.0, 0.0);
  addBreathRibbon(-0.08, 0.82, 1.15, 2.3);

  // 4. Soft billowing breath-steam cloud puffs hanging & drifting sideways into the falling rain (max life 1.0 divides PERIOD 2.0!).
  const [midMx, midMy] = mouthAt(0.5);
  const steamRate = Math.max(5, Math.round(11 * breathDens * fx.intensity));
  const steamSizeOver = flat
    ? keys([0, 0.40], [0.28, 1], [0.70, 0.55], [0.701, 0])
    : keys([0, 0.35], [0.32, 1.15], [0.75, 0.92], [1, 0]);
  fx.sprites({
    name: 'steamCloud',
    sprite: 'puff',
    rate: steamRate,
    life: [0.5, 1.0],
    from: { shape: 'disc', r: 0.14, at: [midMx + 0.18 * facing, midMy + 0.04] },
    dir: facing > 0 ? 0.22 : Math.PI - 0.22,
    spread: calm ? 0.50 : 0.85,
    speed: [0.55 * steamRise, 1.25 * steamRise],
    drag: 2.0,
    gravity: -1.15 * steamRise,
    size: pixel ? [0.14, 0.22] : [0.16, 0.28],
    sizeOver: steamSizeOver,
    color: own('steamCloud') ? ['primary', 'accent'] : soft ? ['core', 'accent', 'primary'] : ['accent', 'primary'],
    alpha: soft ? 0.65 : 1,
    alphaOver: flat ? fade(0, 0) : fade(0.18, 0.48),
    glow: soft ? 0.42 : 0,
    close: spriteClose,
  });

  // 5. Steady courtyard drizzle falling diagonally across the frame under real downward gravity (max life 0.5 divides PERIOD 2.0!).
  const drizzleSizeOver = flat
    ? keys([0, 0.7], [0.15, 1], [0.76, 0.6], [0.761, 0])
    : keys([0, 0.5], [0.15, 1], [0.80, 0.85], [1, 0]);
  fx.sprites({
    name: 'drizzle',
    sprite: 'spark',
    rate: rainRate,
    life: [0.3, 0.5],
    from: { shape: 'line', from: [-puddleW * 1.02, 2.20], to: [puddleW * 1.02, 2.20] },
    dir: -Math.PI * 0.5 + 0.16 * facing,
    spread: 0.08,
    speed: [2.8, 4.2],
    drag: 0.2,
    gravity: 9.8,
    size: pixel ? [0.05, 0.07] : [0.048, 0.072],
    aspect: pixel ? 1 : [3.8, 6.2],
    sizeOver: drizzleSizeOver,
    color: own('drizzle') ? ['primary', 'accent'] : ['accent', 'primary', 'secondary'],
    alphaOver: flat ? fade(0, 0) : fade(0.12, 0.30),
    glow: soft ? 0.58 * Math.min(1.3, 0.7 + 0.3 * coolLight) : 0,
    close: spriteClose,
  });

  // 6. Tiny rain-puddle splash droplets popping off the flagstones under real gravity (max life 0.5 divides PERIOD 2.0!).
  if (splashRate >= 1) {
    const splashSizeOver = flat
      ? keys([0, 0.5], [0.16, 1], [0.70, 0.55], [0.701, 0])
      : keys([0, 0.45], [0.16, 1], [0.70, 0.75], [1, 0]);
    fx.sprites({
      name: 'puddleSplashes',
      sprite: 'mote',
      rate: splashRate,
      life: [0.25, 0.5],
      from: { shape: 'line', from: [-puddleW * 0.60, 0.02], to: [puddleW * 0.60, 0.02] },
      dir: Math.PI * 0.5,
      spread: 1.6,
      speed: [0.75, 1.65],
      drag: 1.6,
      gravity: 7.4,
      size: pixel ? [0.055, 0.08] : [0.055, 0.085],
      sizeOver: splashSizeOver,
      color: own('puddleSplashes') ? ['primary', 'accent'] : ['accent', 'primary', 'secondary'],
      alphaOver: flat ? fade(0, 0) : fade(0.08, 0.40),
      glow: soft ? 0.68 : 0,
      close: spriteClose,
    });
  }

  // Cool dawn light reflecting off the rain-soaked courtyard puddle.
  fx.light({
    name: 'puddleStone',
    dur: PERIOD,
    pos: [0, 0.45],
    color: 'primary',
    intensity: (u) => (0.65 + 0.30 * Math.sin(u * TAU)) * Math.min(1.4, 0.6 + 0.4 * coolLight),
    radius: 3.4,
    close: { alpha: keys([0, 1], [0.75, 0]) },
  });

  // Looping courtyard rain ambience plus gentle breath opening and calm stop chime.
  fx.sound('rain', { loop: true, volume: 0.44 });
  fx.sound('whoosh', { at: 0.08, pitch: 0.85, volume: 0.34 });
  fx.sound('heal', { when: 'stop', pitch: 1.1, volume: 0.36 });
}

export default defineEffect({
  id: 'water.courtyard-rain-training-puddles',
  title: 'Courtyard Rain Training Puddles',
  category: 'water',
  kind: 'drops',
  objects: ['puddleStone', 'studentForm'],
  use: 'A student bends into a slow rhythmic forward stretch over rain-soaked courtyard flagstones while each exhale sends a thin cloud of steam drifting sideways into the falling drizzle; hold during training, meditation or rain-soaked recovery.',
  find: {
    en: [
      'courtyard rain training puddles', 'breath steam', 'martial arts stretch', 'rain puddle', 'dojo drizzle',
      'cold breath mist', 'wet flagstones', 'rain warm up', 'training courtyard', 'exhale steam',
    ],
    zh: ['庭院雨天训练水洼', '呼吸白气', '雨中拉伸', '武馆雨景', '雨滴水洼', '清晨雾气'],
  },
  events: ['weather.rain', 'buff.regen', 'charge.gather'],
  timing: 'sustained',
  duration: PERIOD,
  release: 0.6,
  attack: 0.2,
  extent: 2.65,
  extentMax: 3.85,
  center: [0, 0.90],
  source: 'courtyard-rain-training-puddles/courtyard-breath-steam-stretch',
  params: {
    breathDensity: { default: 1.0, min: 0.35, max: 1.85, about: 'Richness and volume of the warm breath steam hanging in the courtyard drizzle.' },
    steamRise: { default: 1.0, min: 0.45, max: 1.75, about: 'How high and far the exhaled steam drifts upward and sideways into the rain.' },
    coolLight: { default: 1.0, min: 0.35, max: 1.80, about: 'Strength of the cool dawn light catching the wet flagstones and stretching figure.' },
    stretchDepth: { default: 1.0, min: 0.40, max: 1.50, about: 'How deeply the student bends forward on each rhythmic exhale.' },
    puddleSize: { default: 1.85, min: 1.15, max: 2.35, about: 'Width of the rain-soaked courtyard flagstone puddle beneath the student, in units.' },
    rainRate: { default: 26, min: 8, max: 44, about: 'Number of falling courtyard drizzle streaks per second.' },
    figureScale: { default: 1.0, min: 0.68, max: 1.38, about: 'Height and presence of the stretching student silhouette.' },
    splashDrops: { default: 12, min: 0, max: 26, about: 'Rate of tiny raindrop splashes hopping off the wet puddle per second; 0 for none.' },
  },
  variants: {
    waterMistPuffs: {
      about: 'Small silver mist puffs drift slowly over a rippling blue puddle.',
      colors: ['#72b4ce', '#265775', '#c4e7ef', '#f1fbff'],
      speed: 0.68,
      glow: 0.38,
      params: { figureScale: 0.68, puddleSize: 2.35, steamRise: 1.45, breathDensity: 1, coolLight: 0.8, splashDrops: 0 },
      parts: {
        puddleStone: { size: 1.36 }, steamCloud: { size: 1.95 },
        studentForm: { off: true }, breathPlume: { off: true },
        drizzle: { off: true }, puddleSplashes: { off: true },
      },
    },
    coldMorningBreath: {
      about: 'A pale puff of breath curls upward in two fine wisps and fades into the cold morning air.',
      colors: ['#7196b5', '#4a6984', '#c6dfef', '#f3f9fc'],
      speed: 0.77,
      scale: 1.5,
      glow: 0.54,
      params: { breathDensity: 1.38, steamRise: 0.86, figureScale: 0.68, stretchDepth: 0.4, splashDrops: 0 },
      parts: {
        steamCloud: { size: 1.65 },
        puddleStone: { off: true }, studentForm: { off: true },
        drizzle: { off: true }, puddleSplashes: { off: true },
      },
    },
    mistyDawn: {
      about: 'Pale blue-silver dawn drizzle with thick rising breath steam and bright wet stone reflections.',
      colors: ['#7ec8ff', '#2a4a6e', '#d6f5ff', '#f2fbff'],
      params: { breathDensity: 1.65, steamRise: 1.5, coolLight: 1.65, rainRate: 30 },
    },
    lanternDusk: {
      about: 'Warm amber courtyard lantern light mirrored in wide evening puddles with gentle mist.',
      colors: ['#f0a454', '#4d3224', '#ffe28a', '#fff8e0'],
      params: { puddleSize: 2.15, coolLight: 1.5, rainRate: 18, splashDrops: 18 },
    },
    heavyDownpour: {
      about: 'A driving martial-arts storm with dense slashing rain, active puddle splashes, and deep bends.',
      colors: ['#5a9de8', '#1d3154', '#72f0dc', '#e8f7ff'],
      speed: 1.2,
      params: { rainRate: 42, splashDrops: 24, stretchDepth: 1.45, puddleSize: 2.10 },
    },
    quietWarmUp: {
      about: 'A calm compact light-drizzle warm-up with gentle breath curls and no puddle splashes.',
      scale: 0.80,
      speed: 0.85,
      params: { rainRate: 10, breathDensity: 0.75, figureScale: 0.85, splashDrops: 0 },
      parts: { puddleSplashes: { off: true } },
    },
  },
  build(fx) {
    buildCourtyardRain(fx, false);
  },
  reduced(fx) {
    buildCourtyardRain(fx, true);
  },
});
