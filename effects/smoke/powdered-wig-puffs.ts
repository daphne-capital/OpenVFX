import { bump, clamp01, defineEffect, ease, fade, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { dressingLid, harePuff, lampBeam, puffBloom } from '../../shapes/smoke-powdered-wig-puffs.ts';

type Param =
  | 'puffCount'
  | 'bloomSpread'
  | 'fadeSpeed'
  | 'bloomHeight'
  | 'tapGap'
  | 'siftGrains'
  | 'lampGlow'
  | 'settleGravity';

const DURATION = 1.36;
const CLEAN_END = 1.27;
const LID_Y = -0.44;

/**
 * Powdered Wig Puffs: a hare-fur puff taps twice against a rosewood dressing box lid,
 * throwing up two round powder blooms that swell, hang in warm lamplight and sink slowly onto the lid.
 */
function powderedWigPuffs(fx: Fx<Param>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const n = fx.intensity;
  const spread = fx.p.bloomSpread;
  const height = fx.p.bloomHeight;
  const gap = fx.p.tapGap;
  const grav = fx.p.settleGravity;
  const linger = clamp01((1.8 - fx.p.fadeSpeed) / 1.2);

  // Tap timestamps: first tap immediately at start so frame 0 reads vividly, second tap after tapGap.
  const tap1 = 0.0;
  const tap2 = tap1 + gap;

  // Compute layer duration that responds clearly to fadeSpeed while always ending cleanly before DURATION.
  const span = (at: number, shortShare: number, longShare: number): number => {
    const avail = Math.max(0.22, CLEAN_END - at);
    return avail * lerp(shortShare, longShare, linger);
  };

  // Large puffs should not balloon excessively in high-chunk flat themes.
  const puffScale = 1 / Math.sqrt(fx.look.chunk);

  // Gentle vertical squash on the dressing box lid right as each tap lands.
  const lidDur = span(0, 0.62, 0.98);
  const tap1U = 0.04;
  const tap2U = clamp01((tap2 + 0.03) / lidDur);
  const lidPress = (u: number): number => {
    if (calm) return 0.25 * bump(tap1U + 0.1)(u);
    const d1 = Math.max(0, 1 - Math.abs(u - tap1U) / 0.09);
    const d2 = Math.max(0, 1 - Math.abs(u - tap2U) / 0.09);
    return Math.max(d1 * d1, d2 * d2) * 0.92;
  };
  const lidOpen = flat
    ? keys([0, 0.76], [0.05, 1], [0.76, 1], [0.89, 0.28], [0.895, 0])
    : keys([0, 0.78], [0.06, 1], [0.80, 1], [1, 0]);

  // 1. Warm lamplight shaft slanting down from upper-right across the hanging blooms, exiting before the clouds vanish.
  if (fx.p.lampGlow > 0.01) {
    const lg = fx.p.lampGlow;
    const beamDur = span(0.02, 0.48, 0.88);
    const beamW = (0.28 + 0.14 * lg) * (flat ? 0.78 : 1);
    const widthCurve = flat
      ? keys([0, 0.12], [0.16, beamW], [0.64, beamW * 0.9], [0.84, 0.11], [0.85, 0])
      : keys([0, beamW * 0.65], [0.22, beamW], [0.72, beamW * 1.12], [1, beamW * 0.75]);
    fx.shape(lampBeam, {
      name: 'lamplight',
      at: 0.02,
      dur: beamDur,
      pos: [0.16 * spread, 0.46 * height],
      size: [1.12 * spread, 1.16 * height],
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      alpha: flat ? 1 : keys([0, 0], [0.16, clamp01(0.56 * lg)], [0.64, clamp01(0.46 * lg)], [1, 0]),
      glow: flat ? 0 : 0.75,
      p: {
        width: widthCurve,
        tilt: -0.32,
        strength: clamp01(0.48 + 0.36 * lg),
      },
    });
    fx.light({
      name: 'lamplight',
      at: 0.02,
      dur: beamDur,
      pos: [0.16 * spread, 0.54 * height],
      color: 'primary',
      radius: 3.4 * spread,
      intensity: keys([0, 0], [0.20, (calm ? 0.95 : 1.5) * lg], [0.66, (calm ? 0.68 : 1.05) * lg], [1, 0]),
    });
  }

  // 2. Rosewood dressing box lid rim at the base, pulsing gently on each tap.
  fx.shape(dressingLid, {
    name: 'boxLid',
    at: 0,
    dur: lidDur,
    pos: [0, LID_Y],
    size: [0.96 * spread, 0.38],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0.78], [0.06, 0.98], [0.80, 0.92], [1, 0]),
    glow: 0.14,
    p: {
      open: lidOpen,
      press: lidPress,
      sheen: 0.48 + 0.24 * fx.p.lampGlow,
    },
  });

  // 3. Elliptical powder tap ripples hugging the curved lid rim on Tap 1 and Tap 2.
  const addTapRing = (at: number, xOff: number, scaleK: number): void => {
    const rDur = calm ? 0.44 : 0.34;
    const rw = 1.04 * spread * scaleK * Math.sqrt(n);
    const rh = 0.44 * spread * scaleK * Math.sqrt(n);
    if (flat) {
      fx.shape(solidRing, {
        name: 'tapRings',
        at,
        dur: rDur,
        pos: [xOff, LID_Y + 0.08],
        size: [rw, rh],
        color: 'accent',
        color2: 'primary',
        glow: 0,
        p: {
          radius: ramp(0.20, 0.92, ease.outCubic),
          width: ramp(0.18, 0, ease.out),
        },
      });
    } else {
      fx.shape(ring, {
        name: 'tapRings',
        at,
        dur: rDur,
        pos: [xOff, LID_Y + 0.08],
        size: [rw, rh],
        color: 'accent',
        color2: 'primary',
        alpha: keys([0, 0.88], [0.28, 0.76], [1, 0]),
        glow: 0.58,
        p: {
          radius: ramp(0.16, 0.94, ease.outCubic),
          width: ramp(0.16, 0.02, ease.out),
          bloom: 0.75,
        },
      });
    }
  };
  addTapRing(tap1, -0.14 * spread, 0.92);
  addTapRing(tap2, 0.16 * spread, 1.06);

  // 4. Sculpted round hero powder blooms: one per tap, swelling fast, hanging plumply, then sinking onto the lid.
  const addHeroBloom = (at: number, xStart: number, xDrift: number, peakY: number, sizeK: number): void => {
    const dur = span(at, 0.56, 0.98);
    const settleDrop = Math.min(0.62, 0.16 * grav) * height;
    const bloomSize = 0.84 * spread * sizeK * Math.sqrt(n);
    const posCurve = (u: number): readonly [number, number] => {
      // Fast buoyant rise (0..0.34), calm hang in lamplight (0.34..0.58), slow sink onto the lid (0.58..1).
      const rise = ease.outCubic(clamp01(u / 0.34));
      const sink = ease.inOut(clamp01((u - 0.52) / 0.48));
      const y = LID_Y + 0.24 + peakY * height * rise - settleDrop * sink;
      const x = xStart + xDrift * ease.out(u);
      return [x, y];
    };
    const swellCurve = flat
      ? keys([0, 0.34], [0.20, 0.94], [0.58, 0.98], [0.85, 0.38], [0.86, 0])
      : keys([0, 0.28], [0.22, 0.94], [0.60, 1.0], [1, 0.84]);
    const erodeCurve = flat
      ? keys([0, 0], [0.68, 0], [0.85, 0.35], [1, 1])
      : keys([0, 0], [0.55, 0.06], [1, 0.96]);

    fx.shape(puffBloom, {
      name: 'bloomCloud',
      at,
      dur,
      pos: posCurve,
      size: bloomSize,
      color: 'core',
      color2: 'primary',
      color3: 'secondary',
      alpha: flat ? 1 : keys([0, 0.45], [0.10, 0.92], [0.58, 0.86], [1, 0]),
      glow: flat ? 0 : 0.34,
      p: {
        swell: swellCurve,
        flatten: ramp(0, 0.36, ease.inOut),
        billow: calm ? 0.08 : 0.13,
        glow: 0.78,
        erode: erodeCurve,
      },
    });
  };
  addHeroBloom(tap1, -0.22 * spread, -0.10 * spread, 0.74, 0.92);
  addHeroBloom(tap2, 0.24 * spread, 0.12 * spread, 0.98, 1.06);

  // 5. Billowing powder puffs thrown up by Tap 1 and Tap 2: burst upward into the blooms, decelerate in drag, then sink via real gravity!
  const totalPuffs = fx.p.puffCount * n;
  const addPuffBurst = (at: number, xOff: number, count: number, color: readonly ('core' | 'primary' | 'secondary' | 'accent')[]): void => {
    const emit = calm ? 0.08 : 0.04;
    const maxLife = Math.max(0.28, span(at + emit, 0.48, 0.94));
    const minLife = Math.max(0.22, maxLife * 0.68);
    const upSpeed = (calm ? 1.85 : 2.85) * height;
    const sizeOver = flat
      ? keys([0, 0.38], [0.22, 1.12], [0.64, 0.94], [0.88, 0.48], [0.881, 0])
      : keys([0, 0.34], [0.24, 1.18], [0.66, 1.06], [1, 0.68]);
    const alphaOver = flat ? fade(0, 0) : keys([0, 0.35], [0.12, 0.88], [0.58, 0.78], [1, 0]);
    const baseSz = 0.25 * (0.72 + 0.28 * spread) * puffScale;

    fx.sprites({
      name: 'powderPuffs',
      sprite: 'puff',
      at,
      count,
      emit,
      life: [minLife, maxLife],
      from: { shape: 'line', from: [xOff - 0.30 * spread, LID_Y + 0.18], to: [xOff + 0.30 * spread, LID_Y + 0.22] },
      dir: Math.PI / 2,
      spread: Math.min(2.2, 0.95 + 0.45 * spread),
      speed: [upSpeed * 0.62, upSpeed * 1.12],
      drag: calm ? 2.5 : 2.75,
      gravity: grav,
      size: [baseSz * 0.78, baseSz * 1.38],
      sizeOver,
      rot: [0, 6.28],
      spin: calm ? [-0.35, 0.35] : [-0.85, 0.85],
      wobble: { amp: calm ? 0.03 : 0.07, freq: 1.4 },
      color,
      alpha: flat ? 1 : 0.84,
      alphaOver,
      glow: flat ? 0 : 0.26,
      each: (p: Particle): void => {
        // Gently flatten puffs as they sink back onto the lid.
        p.aspect = 1 + 0.22 * ease.smooth(clamp01((p.u - 0.5) / 0.5));
      },
    });
  };

  addPuffBurst(tap1, -0.18 * spread, totalPuffs * 0.46, ['core', 'primary', 'secondary']);
  addPuffBurst(tap2, 0.20 * spread, totalPuffs * 0.54, ['core', 'primary', 'accent', 'secondary']);

  // 6. Hare-fur powder puff dipping twice onto the dressing box lid, drawn clearly in front of the swelling cloud.
  const puffDur = Math.min(CLEAN_END - 0.12, tap2 + 0.34);
  const t1u = 0.05;
  const t2u = clamp01((tap2 + 0.03) / puffDur);
  const midU = (t1u + t2u) * 0.5;
  const puffPos = (u: number): readonly [number, number] => {
    const x = lerp(-0.20 * spread, 0.20 * spread, ease.inOut(clamp01((u - t1u) / Math.max(0.05, t2u - t1u))));
    if (calm) {
      const hoverY = LID_Y + 0.34 + 0.14 * Math.sin(u * Math.PI);
      return [x, hoverY];
    }
    const y = keys(
      [0, LID_Y + 0.34],
      [t1u, LID_Y + 0.16],
      [midU, LID_Y + 0.54],
      [t2u, LID_Y + 0.16],
      [Math.min(0.90, t2u + 0.24), LID_Y + 0.64],
      [1, LID_Y + 0.72],
    )(u);
    return [x, y];
  };
  const puffSquash = (u: number): number => {
    if (calm) return 0.10;
    const hit1 = Math.max(0, 1 - Math.abs(u - t1u) / 0.11);
    const hit2 = Math.max(0, 1 - Math.abs(u - t2u) / 0.11);
    return Math.max(hit1 * hit1, hit2 * hit2) * 0.38;
  };
  const puffScaleCurve = flat
    ? keys([0, 0.78], [0.06, 1], [0.76, 1], [0.89, 0.32], [0.895, 0])
    : keys([0, 0.80], [0.08, 1], [0.78, 1], [1, 0.2]);

  fx.shape(harePuff, {
    name: 'furPuff',
    at: 0,
    dur: puffDur,
    pos: puffPos,
    size: 0.44 * (0.72 + 0.28 * spread),
    rot: calm ? 0 : keys([0, -0.18], [t1u, 0.06], [midU, 0.14], [t2u, -0.08], [1, 0.18]),
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    alpha: flat ? 1 : keys([0, 0.85], [0.08, 0.98], [0.76, 0.94], [1, 0]),
    glow: 0.12,
    p: {
      scale: puffScaleCurve,
      squash: puffSquash,
      fur: 0.075,
    },
  });

  // 7. Fine sifting powder grains shimmering in the lamplight and sinking gently onto the lid under real gravity.
  if (fx.p.siftGrains >= 1) {
    const gAt = tap1 + 0.04;
    const gEmit = Math.min(0.30, gap + 0.12);
    const maxLife = Math.max(0.28, span(gAt + gEmit, 0.50, 0.95));
    const minLife = Math.max(0.22, maxLife * 0.62);
    const grainSz = pixel ? 0.065 : 0.078;
    const grainSizeOver = flat
      ? keys([0, 0.4], [0.18, 1], [0.72, 0.82], [0.88, 0.48], [0.881, 0])
      : keys([0, 0.3], [0.16, 1], [0.70, 0.85], [1, 0]);

    fx.sprites({
      name: 'siftGrains',
      sprite: 'mote',
      at: gAt,
      count: fx.p.siftGrains * n * 0.72,
      emit: gEmit,
      life: [minLife, maxLife],
      from: { shape: 'disc', r: 0.72 * spread, at: [0.06 * spread, LID_Y + 0.72 * height] },
      dir: Math.PI / 2,
      spread: 2.4,
      speed: calm ? [0.25, 0.65] : [0.45, 1.15 * height],
      drag: 2.4,
      gravity: grav * 0.58,
      size: [grainSz * 0.72, grainSz * 1.25],
      sizeOver: grainSizeOver,
      wobble: { amp: calm ? 0.04 : 0.09, freq: 2.1 },
      color: ['accent', 'core', 'primary'],
      alpha: flat ? 1 : 0.92,
      alphaOver: flat ? fade(0, 0) : keys([0, 0], [0.14, 1], [0.68, 0.82], [1, 0]),
      glow: flat ? 0 : 0.85,
    });

    // Catch-light glints twinkling softly inside the lamplight shaft.
    fx.sprites({
      name: 'siftGrains',
      sprite: 'flare',
      at: tap2 + 0.04,
      count: Math.max(2, fx.p.siftGrains * n * 0.28),
      emit: 0.20,
      life: [minLife * 0.85, maxLife * 0.9],
      from: { shape: 'disc', r: 0.62 * spread, at: [0.12 * spread, LID_Y + 0.82 * height] },
      dir: Math.PI / 2,
      spread: 2.8,
      speed: [0.2, 0.65],
      drag: 2.6,
      gravity: grav * 0.46,
      size: [pixel ? 0.07 : 0.085, pixel ? 0.11 : 0.145],
      sizeOver: flat
        ? keys([0, 0.25], [0.28, 1], [0.76, 0.5], [0.761, 0])
        : bump(0.32),
      rot: pixel ? 0 : [0, 1.57],
      spin: pixel ? 0 : [-1.8, 1.8],
      color: ['core', 'accent', 'secondary'],
      alpha: flat ? 1 : 0.9,
      alphaOver: flat ? fade(0, 0) : fade(0.12, 0.35),
      glow: flat ? 0 : 0.92,
    });
  }

  // Timed sounds and subtle tactile feel for the two taps + lamplight shimmer.
  fx.sound('pop', { at: tap1, pitch: 0.92, volume: 0.65 });
  fx.sound('whoosh', { at: tap1 + 0.02, pitch: 1.38, volume: 0.42 });
  fx.sound('pop', { at: tap2, pitch: 1.08, volume: 0.75 });
  fx.sound('whoosh', { at: tap2 + 0.02, pitch: 1.24, volume: 0.52 });
  if (fx.p.siftGrains >= 1) {
    fx.sound('sparkle', { at: tap2 + 0.12, pitch: 1.28, volume: 0.28 });
  }
  if (!calm) {
    fx.feel({ at: tap1, shake: 0.08, zoom: 0.015 });
    fx.feel({ at: tap2, shake: 0.11, zoom: 0.02 });
  }
}

export default defineEffect({
  id: 'smoke.powdered-wig-puffs',
  title: 'Powdered Wig Puffs',
  category: 'smoke',
  kind: 'vapour',
  objects: ['boxLid', 'furPuff'],
  source: 'powdered-wig-puffs/rosewood-puff-tap-bloom',
  use: 'A hare-fur puff taps twice against a dressing box lid, throwing up round powder blooms that swell in warm lamplight and sink back down. Play it at the surface being tapped.',
  find: {
    en: ['powdered wig puffs', 'powder puff', 'cosmetic dust', 'dressing box', 'tap bloom', 'soft smoke', 'chalk cloud', 'flour puff', 'vanity'],
    zh: ['假发粉扑', '粉扑轻拍', '散粉烟雾', '化妆盒粉尘', '柔白烟团', '粉尘飘落'],
  },
  events: ['spawn', 'item.drop', 'land'],
  timing: 'once',
  duration: DURATION,
  extent: 1.62,
  // At max bloomSpread (1.85), max bloomHeight (1.75) and min settleGravity (0.8), clouds and motes reach about 3.3 units from center.
  extentMax: 3.3,
  center: [0, 0.38],
  elemental: true,
  params: {
    puffCount: {
      default: 14,
      min: 5,
      max: 28,
      about: 'How many billowy powder puffs burst up across the two taps; few is airy, many is plush and dense.',
    },
    bloomSpread: {
      default: 1.15,
      min: 0.65,
      max: 1.85,
      about: 'How wide the round powder blooms, dressing box lid and tap ripples spread out.',
    },
    fadeSpeed: {
      default: 1,
      min: 0.6,
      max: 1.8,
      about: 'How quickly the hanging blooms and drifting powder thin out and vanish; lower hangs longer in the lamplight.',
    },
    bloomHeight: {
      default: 1.1,
      min: 0.65,
      max: 1.75,
      about: 'How high the powder blooms lift off the lid before hanging in the lamplight and sinking back down.',
    },
    tapGap: {
      default: 0.26,
      min: 0.12,
      max: 0.38,
      about: 'Seconds between the first and second tap of the hare-fur puff against the lid.',
    },
    siftGrains: {
      default: 22,
      min: 0,
      max: 48,
      about: 'How many fine shimmering powder grains catch the lamplight and sift down onto the lid; 0 for none.',
    },
    lampGlow: {
      default: 1,
      min: 0,
      max: 1.8,
      about: 'Strength and width of the warm lamplight shaft illuminating the hanging cloud; 0 for none.',
    },
    settleGravity: {
      default: 2.0,
      min: 0.8,
      max: 3.8,
      about: 'How strongly the hanging powder puffs and sifting grains sink back down toward the dressing box lid.',
    },
  },
  variants: {
    boudoir: {
      about: 'Plush warm ivory powder illuminated by a wide golden lamplight shaft with lingering, slow-drifting motes.',
      colors: ['#f4e4c8', '#b88256', '#ffd966', '#fffaf0'],
      params: { puffCount: 22, bloomSpread: 1.35, lampGlow: 1.5, siftGrains: 34, fadeSpeed: 0.72 },
    },
    rouge: {
      about: 'Lively carmine blush puffs from two brisk, compact taps with bright sparkling grains.',
      colors: ['#ff5288', '#9e1f4d', '#ffd166', '#ffe8f0'],
      params: { puffCount: 18, bloomSpread: 0.95, bloomHeight: 0.9, tapGap: 0.16, fadeSpeed: 1.35, siftGrains: 30 },
      speed: 1.15,
    },
    sneeze: {
      about: 'A comical oversized powder cloud thrown wide and high with buoyant, slow-settling billows.',
      params: { puffCount: 26, bloomSpread: 1.65, bloomHeight: 1.55, settleGravity: 1.0, fadeSpeed: 0.68, siftGrains: 40 },
      scale: 1.12,
      shake: 1.8,
    },
    dainty: {
      about: 'A quick, airy light tap with compact blooms, low lift and no lamplight shaft, for subtle tabletop touches.',
      scale: 0.74,
      speed: 1.25,
      params: { puffCount: 8, bloomSpread: 0.78, bloomHeight: 0.74, lampGlow: 0, siftGrains: 10 },
      parts: { furPuff: { size: 0.85 } },
    },
    velvetPlum: {
      about: 'Deep violet cosmetic dust that settles swiftly with a shadowed finish and no tap rings.',
      colors: ['#7c4dff', '#351c66', '#ff66d9', '#eedbff'],
      params: { puffCount: 20, settleGravity: 3.4, fadeSpeed: 0.85, lampGlow: 0.55 },
      parts: { tapRings: { off: true } },
    },
    printerToner: {
      about: 'Two short jets of charcoal toner spread low across a printer slot and scatter dark specks.',
      colors: ['#414650', '#161924', '#878a90', '#373a43'],
      scale: 0.76,
      speed: 1.35,
      glow: 0,
      params: { puffCount: 24, bloomSpread: 1.4, bloomHeight: 0.7, tapGap: 0.15, siftGrains: 32, lampGlow: 0, settleGravity: 3.3 },
      parts: { boxLid: { off: true }, furPuff: { off: true }, tapRings: { off: true }, siftGrains: { size: 0.64 } },
    },
    goldenPalms: {
      about: 'Golden powder lifts from cupped palms in two tall plumes with slow falling flecks of light.',
      colors: ['#ffbd24', '#cc6a08', '#ffda42', '#ffea83'],
      speed: 0.86,
      params: { puffCount: 23, bloomSpread: 1.02, bloomHeight: 1.55, tapGap: 0.21, siftGrains: 46, lampGlow: 0, fadeSpeed: 0.68, settleGravity: 1.1 },
      parts: { boxLid: { off: true }, furPuff: { off: true }, tapRings: { off: true }, powderPuffs: { size: 1.35 }, siftGrains: { size: 0.72 } },
    },
    handChalk: {
      about: 'A clap of chalked hands sends a wide puff of white powder out in both directions.',
      colors: ['#f4f8ff', '#bfc9d7', '#e2eaf2', '#ffffff'],
      speed: 1.18,
      glow: 0,
      params: { puffCount: 25, bloomSpread: 1.62, bloomHeight: 1.06, tapGap: 0.12, siftGrains: 14, lampGlow: 0, fadeSpeed: 1.24 },
      parts: { boxLid: { off: true }, furPuff: { off: true }, tapRings: { off: true }, powderPuffs: { size: 0.46 }, siftGrains: { size: 0.62 } },
    },
  },
  build(fx) {
    powderedWigPuffs(fx, false);
  },
  reduced(fx) {
    powderedWigPuffs(fx, true);
  },
});
