import { defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  bassPoolRipples,
  bassPoolSurface,
  poolCopingLedge,
  subCabinetRow,
} from '../../shapes/light-speaker-bass-pool-ripples.ts';

type Params =
  | 'cabinetCount'
  | 'glowStrength'
  | 'rowSpacing'
  | 'rowWidth'
  | 'rippleReach'
  | 'beatChase'
  | 'sprayRate'
  | 'mistRate';

// Two seconds: a whole number of frames at 15 fps (toon) and 12 fps (pixel), so the loop never stutters.
const PERIOD = 2;
// Seconds the speaker bank and pool unfold into view before the standing loop takes over.
const OPEN = 0.28;
// Seconds the clean close takes after stop().
const RELEASE = 0.6;

/** Both normal and reduced-motion versions share one builder so they stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.rowWidth;
  const H = W * 0.52;
  const k = Math.sqrt(fx.intensity);
  const count = Math.round(fx.p.cabinetCount);
  const spacing = fx.p.rowSpacing;
  const glow = fx.p.glowStrength;
  const reach = fx.p.rippleReach;
  const chase = Math.round(fx.p.beatChase);
  const phase = fx.rand.next();

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const flatFlag = flat ? 1 : 0;
  const calmFlag = calm ? 1 : 0;

  // Spatial layout: squat sub cabinets stand firmly on the stone coping ledge directly above the dusk pool surface.
  const poolPos: readonly [number, number] = [0, -H * 0.62];
  const poolSize: readonly [number, number] = [W * 1.04, H * 0.64];
  const copingPos: readonly [number, number] = [0, H * 0.04];
  const copingSize: readonly [number, number] = [W * 1.04, H * 0.14];
  const cabPos: readonly [number, number] = [0, H * 0.58];
  const cabSize: readonly [number, number] = [W * 1.06, H * 0.66];

  const openCurve = ramp(0.08, 1, ease.outCubic);
  const closeOpen = (e: number): number => {
    const v = e < 0.1 ? 1 : 1 - ease.inCubic(Math.min(1, (e - 0.1) / 0.68));
    return flat && v < 0.16 ? 0 : v;
  };
  const closeQuad = keys([0, 1], [0.8, 1], [0.86, 0]);
  const closeBank = { size: closeQuad, p: { open: closeOpen } };

  const poolBase = { count, spacing, glow, chase, calm: calmFlag, phase, flat: flatFlag };
  const rippleBase = { count, spacing, reach, glow, chase, calm: calmFlag, phase, flat: flatFlag };
  const copingBase = { glow, chase, calm: calmFlag, phase, flat: flatFlag };
  const cabBase = { count, spacing, glow, chase, calm: calmFlag, phase, flat: flatFlag };

  // ---- Opening (0..OPEN): pool surface, ripples, stone coping and speaker cabinets smoothly illuminate.
  fx.shape(bassPoolSurface, {
    name: 'poolWater', loop: false, dur: OPEN, space: 'ground', pos: poolPos, size: poolSize,
    color: 'secondary', color2: 'primary', color3: 'accent', glow: flat ? 0 : 0.25,
    p: { ...poolBase, calm: 1, open: openCurve }, close: closeBank,
  });
  fx.shape(bassPoolRipples, {
    name: 'bassRipples', loop: false, dur: OPEN, space: 'ground', pos: poolPos, size: poolSize,
    color: 'primary', color2: 'core', color3: 'accent', glow: flat ? 0 : 0.72,
    p: { ...rippleBase, calm: 1, open: openCurve }, close: closeBank,
  });
  fx.shape(poolCopingLedge, {
    name: 'copingLedge', loop: false, dur: OPEN, pos: copingPos, size: copingSize,
    color: 'accent', color2: 'primary', color3: 'secondary', glow: flat ? 0 : 0.35,
    p: { ...copingBase, calm: 1, open: openCurve }, close: closeBank,
  });
  fx.shape(subCabinetRow, {
    name: 'subCabinets', loop: false, dur: OPEN, pos: cabPos, size: cabSize,
    color: 'primary', color2: 'secondary', color3: 'core', glow: flat ? 0 : 0.55,
    p: { ...cabBase, calm: 1, open: openCurve }, close: closeBank,
  });

  // ---- Standing beat loop (from OPEN onward, repeating seamlessly every PERIOD seconds).
  fx.shape(bassPoolSurface, {
    name: 'poolWater', at: OPEN, space: 'ground', pos: poolPos, size: poolSize,
    color: 'secondary', color2: 'primary', color3: 'accent', glow: flat ? 0 : 0.25,
    p: { ...poolBase, open: 1 }, close: closeBank,
  });
  fx.shape(bassPoolRipples, {
    name: 'bassRipples', at: OPEN, space: 'ground', pos: poolPos, size: poolSize,
    color: 'primary', color2: 'core', color3: 'accent', glow: flat ? 0 : 0.72,
    p: { ...rippleBase, open: 1 }, close: closeBank,
  });
  fx.shape(poolCopingLedge, {
    name: 'copingLedge', at: OPEN, pos: copingPos, size: copingSize,
    color: 'accent', color2: 'primary', color3: 'secondary', glow: flat ? 0 : 0.35,
    p: { ...copingBase, open: 1 }, close: closeBank,
  });
  fx.shape(subCabinetRow, {
    name: 'subCabinets', at: OPEN, pos: cabPos, size: cabSize,
    color: 'primary', color2: 'secondary', color3: 'core', glow: flat ? 0 : 0.55,
    p: { ...cabBase, open: 1 }, close: closeBank,
  });

  // ---- Pool droplets bouncing upward off the vibrating waterline and falling back under real gravity.
  // Max life (0.5 s) divides PERIOD (2 s) cleanly for exact seamless loops.
  const shrinkClose = { size: keys([0, 1], [0.35, 0]) };
  fx.sprites({
    name: 'waterSpray', sprite: 'mote', rate: fx.p.sprayRate * fx.intensity, life: [0.3, 0.5],
    from: { shape: 'box', w: W * 1.48, h: 0.14, at: [0, -0.06] },
    dir: Math.PI / 2, spread: 0.65,
    speed: calm ? [0.45, 0.9] : [1.05, 2.25],
    gravity: 5.5, drag: 0.6,
    size: [0.055, 0.092],
    sizeOver: pix ? keys([0, 0.5], [0.2, 1], [0.75, 0.85], [1, 0]) : keys([0, 0.4], [0.2, 1], [1, 0.25]),
    alphaOver: pix ? undefined : fade(0.08, 0.3),
    color: ['core', 'primary', 'accent'], glow: flat ? 0 : 0.85, close: shrinkClose,
  });

  // Final closing splash pop when stopped (scaled by sprayRate so 0 draws nothing).
  if (fx.p.sprayRate > 0) {
    fx.sprites({
      name: 'waterSpray', when: 'stop', sprite: 'mote', count: fx.p.sprayRate * 0.55 * k, emit: 0.08,
      life: [0.18, 0.28], from: { shape: 'box', w: W * 1.35, h: 0.14, at: [0, -0.06] },
      dir: Math.PI / 2, spread: 0.75, speed: [0.9, 1.8], gravity: 5.5, drag: 0.7,
      size: [0.055, 0.09], sizeOver: keys([0, 1], [0.65, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.3), color: ['core', 'primary'], glow: flat ? 0 : 0.85,
    });
  }

  // ---- Sparkling dusk mist glints lifting gently off the lit pool surface under buoyant negative gravity.
  // Max life (1.0 s) divides PERIOD (2 s) cleanly.
  fx.sprites({
    name: 'bassMist', sprite: 'flare', rate: fx.p.mistRate * fx.intensity, life: [0.55, 1],
    from: { shape: 'box', w: W * 1.5, h: H * 0.55, at: [0, -H * 0.48] },
    dir: Math.PI / 2, spread: 0.75,
    speed: calm ? [0.06, 0.16] : [0.14, 0.36],
    gravity: -0.65, drag: 1.4,
    size: [0.06, 0.11],
    sizeOver: pix ? keys([0, 0.45], [0.22, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.3], [0.3, 1], [1, 0.2]),
    alphaOver: pix ? undefined : fade(0.15, 0.4),
    color: ['accent', 'core', 'primary'], glow: flat ? 0 : 0.75, close: shrinkClose,
  });

  // ---- Pulsing poolside ambient bass light synchronized with the beat loop.
  const pulseCount = Math.max(1, Math.abs(chase));
  fx.light({
    name: 'beatLight', loop: false, dur: OPEN, pos: copingPos, color: 'primary',
    intensity: ramp(0.15, 0.9 * glow, ease.out), radius: W * 2.4,
  });
  fx.light({
    name: 'beatLight', at: OPEN, pos: copingPos, color: 'primary',
    intensity: (u) => (0.65 + (calm ? 0.2 : 0.35 * (0.5 + 0.5 * Math.cos(u * TAU * pulseCount + phase * TAU)))) * glow,
    radius: W * 2.4,
    close: { alpha: keys([0, 1], [0.8, 0]) },
  });

  // ---- Timed sound and subtle sub-bass feel.
  fx.sound('heavy', { volume: 0.38, pitch: 0.72 });
  fx.sound('portal', { loop: true, volume: 0.22, pitch: 0.65 });
  fx.sound('sweep', { when: 'stop', volume: 0.35, pitch: 0.8 });
  if (!calm) {
    fx.feel({ shake: 0.06, zoom: 0.015 });
  }
}

export default defineEffect({
  id: 'light.speaker-bass-pool-ripples',
  title: 'Speaker Bass Pool Ripples',
  category: 'light',
  kind: 'lamprow',
  objects: ['poolWater', 'copingLedge', 'subCabinets'],
  source: 'speaker-bass-pool-ripples/sub-cabinet-row-wake-glow',
  use: 'A row of squat subwoofer cabinets along a pool coping lights up sequentially on the beat, sending bass ripples and spray across the dusk water.',
  find: {
    en: ['speaker bass pool ripples', 'subwoofer pool', 'bass ripples', 'poolside speakers', 'speaker rim glow', 'water bass wave', 'dusk pool music'],
    zh: ['低音泳池波纹', '音箱水波', '低音炮发光', '泳池音浪', '节奏水纹'],
  },
  events: ['ambient.fireflies', 'world.quake'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.24,
  extent: 2.4,
  center: [0, -0.1],
  // At rowWidth 3.0, the pool and coping quads reach 3.0 * 1.04 = 3.12 units from center.
  extentMax: 3.3,
  elemental: true,
  params: {
    cabinetCount: {
      default: 4, min: 2, max: 6,
      about: 'Number of squat subwoofer cabinets standing along the pool coping; rounded to a whole number.',
    },
    glowStrength: {
      default: 1, min: 0.35, max: 1.8,
      about: 'Brightness and reach of the beat-synced rim light on each cabinet, coping ledge and water reflection.',
    },
    rowSpacing: {
      default: 1, min: 0.55, max: 1.35,
      about: 'Horizontal spacing between subwoofer cabinets along the pool coping, as a share of the usual spread.',
    },
    rowWidth: {
      default: 2.2, min: 1.45, max: 3,
      about: 'Half-width of the poolside speaker bank and water surface in units.',
    },
    rippleReach: {
      default: 1, min: 0.45, max: 1.65,
      about: 'Reach and layering of concentric bass ripple rings spreading outward across the pool water.',
    },
    beatChase: {
      default: 1, min: -2, max: 2,
      about: 'Times the beat glow chases down the cabinet row per 2 s loop; 0 pulses all together, negative reverses direction. Rounded to a whole number.',
    },
    sprayRate: {
      default: 14, min: 0, max: 34,
      about: 'Water droplets bouncing upward off the vibrating pool waterline per second; 0 for none.',
    },
    mistRate: {
      default: 8, min: 0, max: 22,
      about: 'Fine dusk pool mist puffs lifting off the lit water per second; 0 for none.',
    },
  },
  variants: {
    turquoiseDusk: {
      about: 'Classic twilight poolside turquoise glow chasing four sub cabinets with bright aqua ripples.',
      colors: ['#32f0e6', '#0d405c', '#c8fff9'],
      params: { glowStrength: 1.35, rippleReach: 1.3, sprayRate: 18 },
    },
    sunsetClub: {
      about: 'Warm coral-and-magenta sunset bass bank with six tightly spaced cabinets and a fast double chase.',
      colors: ['#ff5e7e', '#4d1440', '#ffd166'],
      params: { cabinetCount: 6, rowSpacing: 0.72, beatChase: 2, glowStrength: 1.5, sprayRate: 24 },
    },
    deepSub: {
      about: 'Two massive, wide-spaced bass bins pulsing in unison with heavy ripples and no rising mist.',
      colors: ['#6b7dff', '#161b4f', '#b5d6ff'],
      params: { cabinetCount: 2, rowSpacing: 1.25, beatChase: 0, rippleReach: 1.6, mistRate: 0, sprayRate: 28 },
      speed: 0.75,
      pitch: 0.75,
    },
    quietDeck: {
      about: 'A compact, calm three-cabinet lounge setup with gentle ripples and minimal water spray.',
      params: { rowWidth: 1.6, cabinetCount: 3, glowStrength: 0.55, rippleReach: 0.65, sprayRate: 4, mistRate: 4 },
      volume: 0.5,
    },
    streetlightPools: {
      about: 'Four amber pools of streetlight shimmer in a row on wet pavement.',
      colors: ['#ffc35c', '#101218', '#f7c47d'],
      params: { cabinetCount: 4, rowSpacing: 1.12, glowStrength: 1.8, beatChase: 0, sprayRate: 0, mistRate: 0 },
      parts: { subCabinets: { off: true }, copingLedge: { off: true }, bassRipples: { off: true } },
      speed: 0.4,
      volume: 0,
    },
    acidPool: {
      about: 'Electric lime-and-violet nocturnal rave deck running the beat chase backward across a broad pool.',
      colors: ['#a8ff35', '#2a124d', '#58f2ff'],
      params: { rowWidth: 2.85, cabinetCount: 5, beatChase: -2, glowStrength: 1.65, rippleReach: 1.45, sprayRate: 30 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
