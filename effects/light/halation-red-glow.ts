import { defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { bareBulb, halationFringe } from '../../shapes/light-halation-red-glow.ts';

type Params =
  | 'fringeWidth'
  | 'coralSaturation'
  | 'bulbFlicker'
  | 'haloRadius'
  | 'bulbSize'
  | 'streaks'
  | 'mist'
  | 'glints';

// Two seconds: exact whole frames at 15 fps (toon) and 12 fps (pixel), so the sustained halation loops seamlessly.
const PERIOD = 2;
const OPEN = 0.35;
const RELEASE = 0.6;
const UP = Math.PI / 2;
const DOWN = -Math.PI / 2;

/** Clean solid shrink-out over the release (0 at stop, 1 at end), gone cleanly by 0.78 with zero ghosting. */
function switchOff(e: number): number {
  if (e < 0.14) return 1 + 0.05 * ease.out(e / 0.14);
  if (e >= 0.78) return 0;
  const s = 1.05 * (1 - ease.in((e - 0.14) / 0.64));
  return s < 0.14 ? 0 : s;
}

/** Shared builder for both normal and reduced-motion plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const R = fx.p.haloRadius;
  const B = fx.p.bulbSize;
  const fringe = 0.15 * fx.p.fringeWidth;
  const sat = fx.p.coralSaturation;
  const flickAmp = calm ? fx.p.bulbFlicker * 0.15 : fx.p.bulbFlicker;
  const streaks = fx.p.streaks;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const own = (part: string): boolean => fx.recoloured(part, true);

  // Seamless periodic mains-hum flicker over the 2 s period (whole cycles only so U = 0 matches U = 1).
  const cycles = calm ? 1 : Math.max(1, Math.round(1 + fx.p.bulbFlicker * 1.5));
  const flickerCurve = (u: number): number => {
    if (flickAmp <= 0.001) return 0;
    return flickAmp * (0.65 * Math.sin(u * TAU * cycles) + 0.35 * Math.sin(u * TAU * (cycles * 2)));
  };

  const shrinkClose = { size: keys([0, 1], [0.34, 0]) };
  const bulbCore: Role = own('bulb') ? 'primary' : 'core';

  // ---- 1. Opening warm-up (0..OPEN): the bare bulb switches on and the coral halation fringe blooms outward.
  fx.shape(halationFringe, {
    name: 'halation', loop: false, dur: OPEN, size: (u) => R * k * (0.3 + 0.7 * ease.outCubic(u)),
    color: 'accent', color2: 'primary', color3: 'secondary', glow: soft ? 0.84 : 0,
    p: { open: 1, fringe: ramp(fringe * 0.45, fringe, ease.outCubic), sat, flicker: 0, streaks: ramp(0, streaks, ease.out), cycles },
  });
  fx.shape(bareBulb, {
    name: 'bulb', loop: false, dur: OPEN, size: (u) => B * k * (0.35 + 0.65 * ease.outBack(u)),
    color: 'primary', color2: 'secondary', color3: bulbCore, glow: soft ? 0.72 : 0,
    p: { open: 1, flicker: 0, warm: ramp(0.4, 1, ease.out) },
  });

  // ---- 2. Standing sustained halation glow (at: OPEN, seamless 2 s loop, clean solid shrink-out on stop).
  fx.shape(halationFringe, {
    name: 'halation', at: OPEN, size: R * k,
    color: 'accent', color2: 'primary', color3: 'secondary', glow: soft ? 0.84 : 0,
    p: { open: 1, fringe, sat, flicker: flickerCurve, streaks, cycles },
    close: { size: switchOff },
  });
  fx.shape(bareBulb, {
    name: 'bulb', at: OPEN, size: B * k,
    color: 'primary', color2: 'secondary', color3: bulbCore, glow: soft ? 0.72 : 0,
    p: { open: 1, flicker: flickerCurve, warm: 1 },
    close: { size: switchOff },
  });

  // ---- 3. Damp stairwell condensation & dust motes drifting downward through the halation glow (gravity > 0).
  const mistRate = fx.p.mist * fx.intensity;
  if (fx.p.mist >= 0.5) {
    const mistColor: Role[] = own('mist') ? ['primary', 'accent'] : ['accent', 'secondary'];
    const mistSizeOver = flat
      ? keys([0, 0.45], [0.2, 1], [0.74, 0.6], [0.78, 0])
      : keys([0, 0.35], [0.2, 1], [0.76, 0.75], [1, 0]);
    const mistAlpha = flat ? fade(0, 0) : fade(0.12, 0.34);

    fx.sprites({
      name: 'mist', sprite: 'mote', rate: mistRate, life: [0.5, 1.0],
      from: { shape: 'ring', r: R * 0.64 },
      dir: DOWN, spread: 1.5, speed: calm ? [0.25, 0.55] : [0.45, 0.9],
      gravity: 1.9, drag: 1.8, wobble: { amp: calm ? 0.05 : 0.18, freq: 1.4 },
      size: pixel ? [0.075, 0.12] : [0.075, 0.125],
      sizeOver: mistSizeOver, alphaOver: mistAlpha,
      color: mistColor, glow: soft ? 0.85 : 0, close: shrinkClose,
    });
  }

  // ---- 4. Warm convection glints lifting off the hot glass bulb (buoyant negative gravity) + switch-off puff.
  const glintRate = fx.p.glints * fx.intensity;
  if (fx.p.glints >= 0.5) {
    const glintColor: Role[] = own('glints')
      ? ['primary', 'accent']
      : soft ? ['core', 'primary', 'accent'] : ['primary', 'accent'];
    const glintSizeOver = flat
      ? keys([0, 0.45], [0.18, 1], [0.74, 0.58], [0.78, 0])
      : keys([0, 0.35], [0.18, 1], [0.74, 0.75], [1, 0]);
    const glintAlpha = flat ? fade(0, 0) : fade(0.1, 0.32);

    fx.sprites({
      name: 'glints', sprite: 'flare', rate: glintRate, life: [0.45, 1.0],
      from: { shape: 'disc', r: B * 0.52 },
      dir: UP, spread: 1.4, speed: calm ? [0.45, 0.85] : [0.8, 1.5],
      gravity: -1.8, drag: 1.5, wobble: { amp: calm ? 0.04 : 0.15, freq: 1.7 },
      size: pixel ? [0.08, 0.13] : [0.095, 0.16],
      rot: pixel ? 0 : [0, 1.5], spin: calm || pixel ? 0 : [-2.5, 2.5],
      sizeOver: glintSizeOver, alphaOver: glintAlpha,
      color: glintColor, glow: 0.92, close: shrinkClose,
    });

    // Brief cooling afterglow burst when the lamp switches off.
    fx.sprites({
      name: 'glints', when: 'stop', sprite: 'mote', count: Math.max(4, Math.round(glintRate * 0.5)), emit: 0.08,
      life: [0.22, 0.36], from: { shape: 'ring', r: B * 0.42 },
      speed: calm ? [0.6, 1.2] : [1.0, 2.0], gravity: -1.4, drag: 2.4,
      size: [0.06, 0.1], sizeOver: glintSizeOver, alphaOver: glintAlpha,
      color: glintColor, glow: 0.9,
    });
  }

  // ---- 5. Flickering stairwell lamp light and soft electrical hum audio.
  fx.light({
    name: 'light', at: 0, dur: OPEN, pos: [0, 0], color: 'accent',
    intensity: ramp(0, 1.15, ease.out), radius: R * 2.8 * k,
  });
  fx.light({
    name: 'light', at: OPEN, pos: [0, 0], color: 'accent',
    intensity: (u) => 1.05 + 0.2 * flickerCurve(u),
    radius: R * 2.8 * k,
    close: { alpha: keys([0, 1], [0.8, 0]) },
  });

  fx.feel({ at: 0.02, shake: 0.04 });
  fx.sound('charge', { loop: true, pitch: 0.58, volume: 0.42 });
  fx.sound('pop', { when: 'stop', pitch: 0.78, volume: 0.48 });
}

export default defineEffect({
  id: 'light.halation-red-glow',
  title: 'Halation Red Glow',
  category: 'light',
  kind: 'glow',
  objects: ['bulb'],
  source: 'halation-red-glow/coral-fringe-bare-bulb',
  use: 'A glowing bare lamp with a coral photographic halation ring bleeding into dark surroundings, flickering subtly with damp mist motes until switched off.',
  find: {
    en: [
      'halation', 'red glow', 'coral fringe', 'bare bulb', 'film halation', 'lamp halo',
      'stairwell light', 'tungsten bulb', 'cinestill glow', 'red bloom', 'darkroom light',
    ],
    zh: ['光晕', '红光晕', '胶片光晕', '裸灯泡', '珊瑚红光环', '楼道灯光', '暗房红光'],
  },
  events: ['ambient.fireflies', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.25,
  // At max haloRadius (2.35), bulbSize (1.25), fringeWidth (1.9), mist (32), glints (24).
  extentMax: 3.7,
  elemental: true,
  params: {
    fringeWidth: {
      default: 1, min: 0.35, max: 1.9,
      about: 'Width of the coral halation ring blooming outward around the bulb glass.',
    },
    coralSaturation: {
      default: 1, min: 0.25, max: 1.8,
      about: 'Richness and depth of the coral halation fringe versus the warm inner bleed.',
    },
    bulbFlicker: {
      default: 1, min: 0, max: 2.0,
      about: 'Intensity and pace of the stairwell mains-hum flicker; 0 holds the bulb steady.',
    },
    haloRadius: {
      default: 1.55, min: 0.85, max: 2.35,
      about: 'Outer reach of the halation glow and scatter rings in units.',
    },
    bulbSize: {
      default: 0.78, min: 0.45, max: 1.25,
      about: 'Size of the hanging bare glass bulb and pendant socket in units.',
    },
    streaks: {
      default: 0.65, min: 0, max: 1.5,
      about: 'Length of the optical cross-flare scatter streaks radiating from the bulb; 0 for none.',
    },
    mist: {
      default: 12, min: 0, max: 32,
      about: 'Damp stairwell mist motes drifting down through the halation glow per second; 0 for none.',
    },
    glints: {
      default: 8, min: 0, max: 24,
      about: 'Warm convection glints lifting off the hot bulb glass per second; 0 for none.',
    },
  },
  variants: {
    cinestillCoral: {
      about: 'Classic tungsten film halation: vivid coral-crimson fringe bleeding warmly around a golden filament bulb.',
      colors: ['#ffd466', '#8f2424', '#ff4d4d'],
      params: { fringeWidth: 1.45, coralSaturation: 1.55, haloRadius: 1.9, streaks: 1.1 },
    },
    darkroomSafe: {
      about: 'A steady deep-red darkroom safelight: flicker-free crimson glow with a compact fringe and no glints.',
      colors: ['#ff3b30', '#5c0f14', '#ff7a5c'],
      speed: 0.75,
      params: { bulbFlicker: 0, fringeWidth: 0.7, coralSaturation: 1.7, haloRadius: 1.35 },
      parts: { glints: { off: true } },
    },
    dampStairwell: {
      about: 'A moody amber-vermilion stairwell bulb flickering heavily in thick drifting condensation mist.',
      colors: ['#ffb84d', '#6e3226', '#ff6347'],
      params: { bulbFlicker: 1.85, fringeWidth: 1.65, haloRadius: 2.1, mist: 28, glints: 12 },
    },
    sodiumVapor: {
      about: 'An eerie urban sodium lamp: wide warm ochre halo and slow drifting motes without optical flare streaks.',
      colors: ['#ffe066', '#8a5219', '#ff9933'],
      params: { fringeWidth: 1.3, haloRadius: 2.0, streaks: 0, mist: 18 },
    },
    nakedFilament: {
      about: 'Just the bare glowing bulb and tight photographic fringe with no airborne mist or rising glints.',
      params: { fringeWidth: 0.75, bulbSize: 1.05, streaks: 0.9 },
      parts: { mist: { off: true }, glints: { off: true } },
    },
    amberDial: {
      about: 'A compact flickering amber circular glow with no bare bulb or motes, suited to backlit radio dials and gauges.',
      colors: ['#ffe082', '#c96800', '#ffbf00'],
      scale: 0.88,
      speed: 1.4,
      glow: 1.15,
      params: { bulbFlicker: 2.0, fringeWidth: 1.2, coralSaturation: 1.45, haloRadius: 1.2, streaks: 0 },
      parts: { bulb: { off: true }, mist: { off: true }, glints: { off: true } },
    },
    warmGoldHalo: {
      about: 'A soft, wide warm-gold halo glow with gentle shimmering motes and no bare bulb, for backlighting glass jars or pantry props.',
      colors: ['#fff0a8', '#d98c10', '#ffd700'],
      speed: 0.75,
      glow: 1.1,
      params: { bulbFlicker: 0.2, fringeWidth: 1.45, coralSaturation: 1.1, haloRadius: 1.75, streaks: 0.5, mist: 10, glints: 7 },
      parts: { bulb: { off: true } },
    },
    paperGlow: {
      about: 'A soft cream glow flickers gently in place like candlelight behind thin paper.',
      colors: ['#fff0bd', '#ffda93', '#934717'],
      speed: 0.9,
      glow: 1.25,
      params: { bulbFlicker: 0.75, fringeWidth: 1.9, coralSaturation: 0.25, haloRadius: 1.5, streaks: 0 },
      parts: { bulb: { off: true }, mist: { off: true }, glints: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
