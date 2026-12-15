import { bump, clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Particle, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { propBlurDisc, radialCowl, woodProp } from '../../shapes/smoke-engine-warmup-oil-smoke.ts';

type Param =
  | 'swingSpeed'
  | 'swingArc'
  | 'propSize'
  | 'blurStrength'
  | 'smokeCount'
  | 'smokeDrift'
  | 'knockPulse'
  | 'speckCount';

const DURATION = 1.38;
const CLEAN_END = 1.29;

/**
 * Engine Warmup Oil Smoke: a mechanic grips a two-blade wooden propeller and pulls it through a brisk
 * arc, blurring the blades into a faint disc before halting with a dull compression knock and a cough of oil smoke.
 */
function engineWarmupSmoke(fx: Fx<Param>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const n = fx.intensity;
  const k = Math.sqrt(n);

  const swingSpd = fx.p.swingSpeed;
  const arc = calm ? fx.p.swingArc * 0.45 : fx.p.swingArc;
  const P = fx.p.propSize * k;
  const blurK = fx.p.blurStrength;
  const smokeN = fx.p.smokeCount;
  const driftK = fx.p.smokeDrift;
  const knockK = fx.p.knockPulse;
  const speckN = fx.p.speckCount;

  // Timing of the hand-swing and the dull compression knock when the cold engine misses.
  const swingStart = 0.06;
  const swingDur = clamp01(0.46 / swingSpd) * 0.68 + 0.14;
  const knockAt = Math.min(0.76, swingStart + swingDur);
  const knockU = clamp01(knockAt / CLEAN_END);
  const startU = clamp01(swingStart / CLEAN_END);

  const startAngle = 0.78;
  // Propeller rotation over CLEAN_END: brief grip, brisk downward pull through -arc, then damped compression kickback.
  const propRot = (u: number): number => {
    if (u <= startU) return startAngle;
    if (u <= knockU) {
      const s = (u - startU) / Math.max(0.05, knockU - startU);
      // Fast hand pull (accelerate then hit compression wall briskly).
      return startAngle - arc * ease.inOut(s);
    }
    const after = clamp01((u - knockU) / Math.max(0.12, 1 - knockU));
    const kickback = (calm ? 0.06 : 0.24 * (0.5 + 0.5 * knockK)) * Math.sin(after * Math.PI * 2.5) * Math.exp(-after * 5.2);
    return startAngle - arc + kickback;
  };

  // Subtle mechanical kickback shudder on the cowling right at knockAt.
  const cowlPos = (u: number): Vec2 => {
    if (calm || u < knockU) return [0, 0];
    const after = (u - knockU) / Math.max(0.1, 1 - knockU);
    const amp = 0.065 * knockK * Math.exp(-after * 12);
    return [Math.sin(after * 55) * amp, Math.cos(after * 48) * amp * 0.7];
  };

  // Clean close envelopes: in flat themes snap cleanly to 0 before CLEAN_END; soft themes fade cleanly.
  const bodyOpen = flat
    ? keys([0, 0.72], [0.05, 1], [0.78, 1], [0.90, 0.30], [0.91, 0])
    : keys([0, 0.78], [0.06, 1], [1, 1]);
  const bodyAlpha = flat ? 1 : keys([0, 0.85], [0.06, 0.98], [0.78, 0.94], [1, 0]);

  const cowlR = 0.50 * P;
  const puffScale = 1 / Math.sqrt(fx.look.chunk);

  // 1. Vintage riveted radial engine cowling behind the propeller hub.
  fx.shape(radialCowl, {
    name: 'engineCowl',
    at: 0,
    dur: CLEAN_END,
    pos: cowlPos,
    size: cowlR,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: bodyAlpha,
    glow: flat ? 0 : 0.18,
    p: { open: bodyOpen, shudder: 0 },
  });

  // 2. Swept motion-blur disc & painted tip-arc streaks trailing the blades during the brisk swing,
  // snapping cleanly off right as the blade halts at the compression knock.
  if (blurK > 0.01) {
    const blurDur = Math.min(CLEAN_END - swingStart, swingDur * 1.02);
    const sweepPeak = Math.min(2.35, 0.72 + 0.24 * arc * blurK);
    const blurSweep = flat
      ? keys([0, 0.14], [0.32, sweepPeak], [0.76, sweepPeak * 0.88], [0.92, 0.16], [0.93, 0])
      : keys([0, 0.10], [0.35, sweepPeak], [0.78, sweepPeak * 0.72], [1, 0.05]);

    fx.shape(propBlurDisc, {
      name: 'propBlur',
      at: swingStart,
      dur: blurDur,
      pos: [0, 0],
      size: P * 1.02,
      // Follow the blade rotation cleanly during the swing window.
      rot: (u) => propRot(clamp01((swingStart + u * blurDur) / CLEAN_END)),
      color: 'accent',
      color2: 'primary',
      color3: 'core',
      alpha: flat ? 1 : keys([0, 0], [0.22, clamp01(0.72 * blurK)], [0.72, clamp01(0.62 * blurK)], [1, 0]),
      glow: flat ? 0 : 0.55,
      p: {
        sweep: blurSweep,
        strength: clamp01(0.5 + 0.45 * blurK),
        open: flat ? keys([0, 1], [0.90, 1], [0.92, 0]) : 1,
      },
    });
  }

  // 3. Sculpted two-blade laminated wooden propeller with high-visibility safety tips.
  fx.shape(woodProp, {
    name: 'propBlade',
    at: 0,
    dur: CLEAN_END,
    pos: cowlPos,
    size: P * 1.04,
    rot: propRot,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: bodyAlpha,
    glow: flat ? 0 : 0.22,
    p: { open: bodyOpen, tipBand: 0.24 },
  });

  // 4. Dull-knock compression shock ring expanding briskly from the cowling when the cold engine misses.
  if (knockK > 0.01) {
    const ringDur = Math.min(0.38, CLEAN_END - knockAt - 0.04);
    const ringSz = (0.86 + 0.34 * knockK) * P;
    if (flat) {
      fx.shape(solidRing, {
        name: 'knockRing',
        at: knockAt,
        dur: ringDur,
        size: ringSz,
        color: 'accent',
        color2: 'core',
        glow: 0,
        p: {
          radius: ramp(0.32, 0.92, ease.outCubic),
          width: ramp(0.16 * Math.min(1.4, knockK), 0, ease.out),
        },
      });
    } else {
      fx.shape(ring, {
        name: 'knockRing',
        at: knockAt,
        dur: ringDur,
        size: ringSz,
        color: 'accent',
        color2: 'core',
        alpha: keys([0, 0.88], [0.24, 0.78], [1, 0]),
        glow: 0.72,
        p: {
          radius: ramp(0.28, 0.94, ease.outCubic),
          width: ramp(0.14 * Math.min(1.4, knockK), 0.02, ease.out),
          bloom: 0.8,
        },
      });
    }

    fx.light({
      name: 'knockRing',
      at: knockAt,
      dur: ringDur,
      color: 'accent',
      radius: 2.8 * P,
      intensity: keys([0, (calm ? 0.7 : 1.35) * knockK], [0.35, 0.65 * knockK], [1, 0]),
    });
  }

  // 5. Cold-start oil smoke coughs billowing from the cowling exhaust stacks on the miss and rising buoyantly.
  if (smokeN >= 1) {
    const emitWin = calm ? 0.14 : 0.08;
    const maxLife = Math.max(0.32, CLEAN_END - knockAt - emitWin - 0.04);
    const minLife = Math.max(0.22, maxLife * 0.65);
    const baseSz = (flat ? 0.24 : 0.28) * (0.72 + 0.28 * P) * puffScale;
    const smokeSizeOver = flat
      ? keys([0, 0.38], [0.22, 1.12], [0.64, 0.96], [0.80, 0.48], [0.801, 0])
      : keys([0, 0.34], [0.24, 1.28], [0.70, 1.22], [1, 0.85]);
    const smokeAlpha = flat ? fade(0, 0) : keys([0, 0.32], [0.14, 0.90], [0.60, 0.78], [1, 0]);

    fx.sprites({
      name: 'oilSmoke',
      sprite: 'puff',
      at: knockAt + 0.01,
      count: smokeN * 0.62 * n,
      emit: emitWin,
      life: [minLife, maxLife],
      from: { shape: 'ring', r: cowlR * 0.82 },
      dir: Math.PI / 2,
      spread: 2.3,
      speed: calm ? [0.45 * driftK, 0.95 * driftK] : [0.85 * driftK, 1.85 * driftK],
      drag: 2.6,
      gravity: -1.15 * driftK,
      size: [baseSz * 0.76, baseSz * 1.34],
      sizeOver: smokeSizeOver,
      rot: [0, 6.28],
      spin: calm ? [-0.3, 0.3] : [-0.9, 0.9],
      wobble: { amp: calm ? 0.03 : 0.08, freq: 1.6 },
      color: ['core', 'accent', 'primary', 'secondary'],
      alpha: flat ? 1 : 0.84,
      alphaOver: smokeAlpha,
      glow: flat ? 0 : 0.26,
      each: (p: Particle): void => {
        p.aspect = 1 + 0.18 * ease.smooth(p.u);
      },
    });

    // Secondary blue-grey exhaust oil wisps tinted with accent so oil smoke catches the cold dawn light.
    fx.sprites({
      name: 'oilSmoke',
      sprite: 'puff',
      at: knockAt + 0.04,
      count: Math.max(2, smokeN * 0.38 * n),
      emit: emitWin + 0.04,
      life: [minLife * 0.9, maxLife * 0.96],
      from: { shape: 'arc', r: cowlR * 0.86, a0: -0.4, a1: Math.PI + 0.4 },
      dir: Math.PI / 2,
      spread: 1.8,
      speed: calm ? [0.35 * driftK, 0.75 * driftK] : [0.65 * driftK, 1.45 * driftK],
      drag: 2.3,
      gravity: -1.35 * driftK,
      size: [baseSz * 0.68, baseSz * 1.18],
      sizeOver: smokeSizeOver,
      rot: [0, 6.28],
      spin: calm ? [-0.25, 0.25] : [-0.75, 0.75],
      color: ['accent', 'primary', 'secondary'],
      alpha: flat ? 1 : 0.78,
      alphaOver: smokeAlpha,
      glow: flat ? 0 : 0.34,
    });
  }

  // 6. Fine cold-start oil specks & misfire sparks thrown from the cowl and falling under real positive gravity.
  if (speckN >= 1) {
    const spLife = Math.max(0.28, CLEAN_END - knockAt - 0.12);
    const spSz = pixel ? 0.058 : 0.066;
    const spSizeOver = flat
      ? keys([0, 0.35], [0.22, 1], [0.72, 0.75], [0.86, 0.45], [0.861, 0])
      : fall(0.35);

    fx.sprites({
      name: 'oilSpecks',
      sprite: 'spark',
      at: knockAt,
      count: speckN * n,
      emit: 0.05,
      life: [spLife * 0.62, spLife],
      from: { shape: 'ring', r: cowlR * 0.88 },
      speed: calm ? [0.6, 1.3] : [1.35, 2.85],
      drag: 2.8,
      gravity: 3.4,
      size: [spSz * 0.78, spSz * 1.28],
      aspect: pixel ? [1.2, 1.8] : [1.8, 3.0],
      sizeOver: spSizeOver,
      alphaOver: flat ? fade(0, 0) : fall(0.45),
      color: ['core', 'accent', 'secondary'],
      glow: flat ? 0 : 0.85,
    });
  }

  // Tactile cold-start audio: propeller air whoosh, dull compression knock, muffled exhaust cough.
  fx.sound('whoosh', { at: swingStart, pitch: 0.82 * (0.78 + 0.22 * swingSpd), volume: 0.56 });
  fx.sound('heavy', { at: knockAt, pitch: 0.78, volume: 0.72 });
  fx.sound('pop', { at: knockAt + 0.04, pitch: 0.68, volume: 0.46 });
  if (!calm && knockK > 0.01) {
    fx.feel({ at: knockAt, shake: 0.16 * Math.min(1.5, knockK), hitstop: 35, zoom: 0.02 * Math.min(1.5, knockK) });
  }
}

export default defineEffect({
  id: 'smoke.engine-warmup-oil-smoke',
  title: 'Engine Warmup Oil Smoke',
  category: 'smoke',
  source: 'engine-warmup-oil-smoke/wooden-propeller-hand-swing',
  use: 'A two-blade wooden propeller is swung by hand through a short blurred arc and stops with a dull compression knock and a cough of oil smoke. Play it at an engine nose or mechanical crank start.',
  find: {
    en: ['engine warmup oil smoke', 'propeller hand swing', 'cold start', 'misfire smoke', 'biplane prop', 'crank start', 'exhaust cough'],
    zh: ['引擎预热油烟', '手摇螺旋桨', '冷启动排烟', '螺旋桨残影', '发动机熄火'],
  },
  events: ['hit.miss', 'spawn'],
  timing: 'once',
  duration: DURATION,
  extent: 1.62,
  // At propSize 1.72, knockPulse 1.8 and smokeDrift 1.8, the blades, knock ring and rising oil puffs reach about 3.05 units.
  extentMax: 3.1,
  center: [0, 0.16],
  elemental: true,
  params: {
    swingSpeed: {
      default: 1,
      min: 0.55,
      max: 1.85,
      about: 'How briskly the mechanic pulls the wooden propeller through its swing before the compression knock.',
    },
    swingArc: {
      default: 4.6,
      min: 2,
      max: 7.8,
      about: 'Total angle in radians the two-blade wooden propeller sweeps through before stopping with a knock.',
    },
    propSize: {
      default: 1.28,
      min: 0.78,
      max: 1.72,
      about: 'Radius of the two-blade wooden propeller, radial cowling and motion-blur disc, in units.',
    },
    blurStrength: {
      default: 1,
      min: 0,
      max: 1.8,
      about: 'Width and clarity of the swept motion-blur disc and tip arcs trailing the swinging blades; 0 for none.',
    },
    smokeCount: {
      default: 16,
      min: 0,
      max: 36,
      about: 'How many oil-smoke puffs cough from the engine cowl when the cold cylinder misses; 0 for none.',
    },
    smokeDrift: {
      default: 1,
      min: 0.45,
      max: 1.8,
      about: 'How strongly the coughed oil smoke billows and rises upward after the misfire knock.',
    },
    knockPulse: {
      default: 1,
      min: 0,
      max: 1.8,
      about: 'Size and strength of the compression knock ring and kickback shudder when the swing stops; 0 for none.',
    },
    speckCount: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Fine cold-start oil droplets and misfire sparks thrown from the cowling on the knock; 0 for none.',
    },
  },
  variants: {
    biplaneDawn: {
      about: 'Laminated mahogany blades with sky-blue castor-oil exhaust puffs coughing in crisp dawn air.',
      colors: ['#c97b3e', '#4d3124', '#72c2e8', '#fff5e4'],
      params: { smokeCount: 22, blurStrength: 1.25, swingArc: 5.2, smokeDrift: 1.15 },
    },
    hardMiss: {
      about: 'A fast, heavy crank that halts abruptly with a bold amber knock ring, strong kickback and thick smoke.',
      colors: ['#ff9c3b', '#5e2c18', '#ffe066', '#fff6dc'],
      params: { swingSpeed: 1.65, knockPulse: 1.7, smokeCount: 28, speckCount: 26, swingArc: 3.4 },
      shake: 1.8,
    },
    coldSpin: {
      about: 'A slow, wide winter hand-swing with a broad pale blur disc and low-hanging frosty mist.',
      colors: ['#7fd8ff', '#2b4d78', '#d4f4ff', '#f5fcff'],
      params: { swingSpeed: 0.65, swingArc: 7.2, blurStrength: 1.6, smokeDrift: 0.65, smokeCount: 14 },
    },
    dryCrank: {
      about: 'A clean mechanical test turn with no exhaust smoke or oil specks, showing only the propeller and blur.',
      params: { smokeCount: 0, speckCount: 0, knockPulse: 0.55, swingArc: 4.2 },
      volume: 0.65,
    },
    stuntProp: {
      about: 'A large crimson-tipped racer propeller whipped swiftly through a wide blurred arc with lively oil spray.',
      colors: ['#f25c54', '#5c1f24', '#ffd166', '#fff2e6'],
      params: { propSize: 1.5, swingSpeed: 1.45, swingArc: 6.4, blurStrength: 1.5, speckCount: 24 },
    },
  },
  build(fx) {
    engineWarmupSmoke(fx, false);
  },
  reduced(fx) {
    engineWarmupSmoke(fx, true);
  },
});
