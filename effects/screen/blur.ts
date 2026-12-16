import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { blurVeil, blurWarp, defocusRings, lensBloom } from '../../shapes/screen-blur.ts';

type Params =
  | 'strength'
  | 'focusZone'
  | 'softness'
  | 'split'
  | 'breathe'
  | 'bokehCount'
  | 'bokehSize';

/** Two seconds: a whole number of drawings at both 15 fps (toon: 30) and 12 fps (pixel: 24) for seamless loops. */
const PERIOD = 2;
/** Release duration after stop(): vision snaps cleanly back into sharp focus with zero ghosts. */
const RELEASE = 0.5;
const UP = Math.PI / 2;

/** Clean release shrink curve so flat and pixel themes exit solid and ghost-free before release ends. */
function closeCurve(flat: boolean): (e: number) => number {
  return (e) => {
    const x = clamp01(e / 0.68);
    if (x >= 1) return 0;
    const s = 1 - ease.in(x);
    return flat && s < 0.2 ? 0 : s;
  };
}

/** Shared builder for full and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const baseStr = fx.p.strength * (calm ? 0.54 : 1) * (0.8 + 0.2 * k);
  const focus = fx.p.focusZone;
  const softness = fx.p.softness;
  const split = calm ? fx.p.split * 0.25 : fx.p.split;
  const cycles = calm ? 0 : Math.round(fx.p.breathe);
  const bokehRate = fx.p.bokehCount;
  const bokehScale = fx.p.bokehSize;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const px = fx.look.theme.pixel;

  const own = (part: string): boolean => fx.recoloured(part, true);
  const shrink = closeCurve(flat);
  // Mutually exclusive handoff on stop() so standing and closing post layers never double-draw on the same frame.
  const handoffOff = (e: number): number => (e <= 0 ? 1 : 0);
  const veilAlpha = flat ? (calm ? 0.82 : 1) : (calm ? 0.5 : 0.9);
  const ringAlpha = flat ? (calm ? 0.82 : 1) : (calm ? 0.44 : 0.86);
  const closeVeilAlpha = (u: number): number => (u <= 0 ? 0 : flat ? (u < 0.7 ? veilAlpha : 0) : (1 - ease.out(clamp01(u / 0.74))) * veilAlpha);
  const closeRingsAlpha = (u: number): number => (u <= 0 ? 0 : flat ? (u < 0.7 ? ringAlpha : 0) : (1 - ease.out(clamp01(u / 0.74))) * ringAlpha);
  const stopStr = (u: number): number => baseStr * (cycles <= 0 ? 0.9 : 1.08) * shrink(u);

  // Seamless periodic focus-breathing curve: steady when breathe === 0, smoothly swaying in/out of focus otherwise.
  const strAt = (u: number): number => {
    if (cycles <= 0) return baseStr * 0.9;
    const wave = 0.5 + 0.5 * Math.cos(Math.PI * 2 * cycles * u);
    return baseStr * (0.62 + 0.46 * wave);
  };
  const swayAt = (u: number): number => (cycles <= 0 ? 0 : Math.PI * 2 * cycles * u);

  // ---- 1. True scene-image optical defocus refraction warp (shares 'defocus' part; skipped automatically in reduced motion).
  fx.post(blurWarp, {
    name: 'defocus',
    anchored: true,
    fallback: 'none',
    p: {
      strength: strAt,
      focus,
      softness,
      split,
      sway: swayAt,
    },
    close: { alpha: keys([0, 1], [0.7, 0]) },
  });

  // ---- 2. Whole-screen optical defocus haze & peripheral bokeh clouds (part: 'defocus').
  // Standing loop layer + when:'stop' shrink-out layer so flat/pixel themes clear solidly with zero ghosts.
  fx.post(blurVeil, {
    name: 'defocus',
    anchored: true,
    color: 'primary',
    color2: 'secondary',
    color3: own('defocus') ? 'primary' : 'accent',
    alpha: veilAlpha,
    p: {
      strength: strAt,
      focus,
      softness,
      open: 1,
      sway: swayAt,
      px,
    },
    close: { alpha: handoffOff },
  });
  fx.post(blurVeil, {
    name: 'defocus',
    when: 'stop',
    dur: RELEASE,
    anchored: true,
    color: 'primary',
    color2: 'secondary',
    color3: own('defocus') ? 'primary' : 'accent',
    alpha: closeVeilAlpha,
    p: {
      strength: stopStr,
      focus,
      softness,
      open: shrink,
      sway: 0,
      px,
    },
  });

  // ---- 3. Chromatic double-vision out-of-focus aperture arcs framing the blur zone (part: 'ghostRings').
  fx.post(defocusRings, {
    name: 'ghostRings',
    anchored: true,
    color: 'accent',
    color2: 'secondary',
    color3: own('ghostRings') ? 'primary' : 'core',
    alpha: ringAlpha,
    p: {
      strength: strAt,
      focus,
      softness,
      split,
      open: 1,
      sway: swayAt,
      px,
      own: own('ghostRings') ? 1 : 0,
    },
    close: { alpha: handoffOff },
  });
  fx.post(defocusRings, {
    name: 'ghostRings',
    when: 'stop',
    dur: RELEASE,
    anchored: true,
    color: 'accent',
    color2: 'secondary',
    color3: own('ghostRings') ? 'primary' : 'core',
    alpha: closeRingsAlpha,
    p: {
      strength: stopStr,
      focus,
      softness,
      split,
      open: shrink,
      sway: 0,
      px,
      own: own('ghostRings') ? 1 : 0,
    },
  });

  // ---- 4. Wide optical bokeh cluster hugging the focal perimeter (part: 'focusGlow').
  const bloomBase = (1.65 + 0.85 * bokehScale) * (0.78 + 0.24 * Math.min(baseStr, 1.3)) * k;
  const bloomSpread = clamp01(0.32 + 0.34 * focus + 0.08 * split);
  fx.shape(lensBloom, {
    name: 'focusGlow',
    size: (u) => bloomBase * (0.93 + 0.12 * clamp01(strAt(u) / 1.2)),
    color: 'primary',
    color2: 'accent',
    color3: own('focusGlow') ? 'secondary' : 'core',
    alpha: flat ? (calm ? 0.85 : 1) : (u) => (calm ? 0.3 : 0.46) + (calm ? 0.12 : 0.24) * clamp01(strAt(u) / 1.2),
    glow: soft ? (calm ? 0.36 : 0.82) : 0.08,
    p: {
      radius: (u) => 0.62 + 0.12 * clamp01(strAt(u) / 1.2),
      width: 0.085 + 0.03 * fx.look.chunk * clamp01(softness / 2),
      softness,
      spread: bloomSpread,
    },
    close: { size: shrink },
  });
  fx.light({
    name: 'focusGlow',
    color: 'primary',
    intensity: (u) => 0.45 + 0.4 * clamp01(strAt(u) / 1.2),
    radius: 3.4 * k,
    close: { alpha: keys([0, 1], [0.7, 0]) },
  });

  // ---- 5. Buoyant out-of-focus bokeh discs drifting across the blurred lens plane (max life 1.0 divides PERIOD = 2).
  if (bokehRate >= 0.5) {
    const bokehPaint: readonly Role[] = own('bokeh')
      ? ['primary', 'secondary']
      : ['accent', 'primary', 'secondary', 'core'];
    const spawnR = Math.min(2.15, (1.2 + 0.7 * focus) * k);
    const minS = (0.095 + 0.055 * (soft ? 1.45 : 0.9)) * bokehScale * (0.78 + 0.22 * Math.min(baseStr, 1.3));
    const maxS = minS * 1.9;
    fx.sprites({
      name: 'bokeh',
      sprite: 'mote',
      rate: bokehRate * fx.intensity,
      life: calm ? [1.0, 2.0] : [0.5, 1.0],
      from: { shape: 'ring', r: spawnR },
      dir: UP,
      spread: 3.1,
      speed: [calm ? 0.1 : 0.22, calm ? 0.24 : 0.58],
      gravity: -1.1,
      drag: 1.8,
      wobble: calm ? undefined : { amp: 0.1 + 0.06 * split, freq: 1.4 },
      size: [minS, maxS],
      sizeOver: pix ? keys([0, 0.38], [0.2, 1], [0.76, 0.85], [1, 0]) : keys([0, 0.24], [0.24, 1], [0.76, 0.88], [1, 0]),
      alpha: calm ? 0.6 : 1,
      alphaOver: pix ? undefined : fade(0.18, 0.36),
      color: bokehPaint,
      glow: soft ? (calm ? 0.36 : 0.88) : 0.1,
      close: { size: keys([0, 1], [0.34, 0]) },
    });
  }

  // ---- Soft optical hum & focus-snap audio cues.
  fx.sound('sweep', { at: 0.02, pitch: 0.78, volume: 0.42 });
  fx.sound('portal', { loop: true, pitch: 0.64 + 0.08 * cycles, volume: 0.24 });
  fx.sound('whoosh', { when: 'stop', pitch: 1.15, volume: 0.45 });
}

export default defineEffect({
  id: 'screen.blur',
  title: 'Screen Blur',
  category: 'screen',
  use: 'Softens and defocuses the view with optical blur haze, double-vision aperture arcs, bokeh discs and scene refraction; play across the screen for menus, dizziness, concussion, underwater haze or depth-of-field focus loss.',
  find: {
    en: [
      'blur',
      'screen blur',
      'gaussian blur',
      'defocus',
      'out of focus',
      'blurry vision',
      'depth of field',
      'bokeh blur',
      'frosted glass',
      'radial blur',
      'pause blur',
      'dizzy vision',
    ],
    zh: ['模糊', '屏幕模糊', '高斯模糊', '失焦', '视线模糊', '景深模糊', '虚化', '毛玻璃', '光斑虚化'],
  },
  events: ['debuff.blind', 'debuff.confuse', 'debuff.stun', 'weather.fog'],
  needs: ['scene-image'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 3.4,
  extentMax: 4.5,
  elemental: true,
  kind: 'shimmer',
  objects: [],
  params: {
    strength: {
      default: 0.72,
      min: 0.25,
      max: 1.25,
      about: 'Overall depth of the optical blur, scaling scene refraction, defocus haze opacity and aperture ring weight.',
    },
    focusZone: {
      default: 0.38,
      min: 0,
      max: 0.82,
      about: 'Radius of the clearer central viewing window; 0 blurs the entire screen evenly, higher values keep the centre sharp like a depth-of-field vignette.',
    },
    softness: {
      default: 1.0,
      min: 0.2,
      max: 2.0,
      about: 'Feathering width and optical spread of the defocus haze and out-of-focus aperture rings.',
    },
    split: {
      default: 0.55,
      min: 0,
      max: 1.4,
      about: 'Double-vision separation distance of the twin out-of-focus arcs; 0 keeps them centred with no split.',
    },
    breathe: {
      default: 1,
      min: 0,
      max: 3,
      about: 'Whole focus-breathing sway cycles per 2 s loop (rounded to a whole number); 0 holds a steady, still blur.',
    },
    bokehCount: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Buoyant out-of-focus bokeh discs drifting across the view per second; 0 for none.',
    },
    bokehSize: {
      default: 1.0,
      min: 0.45,
      max: 1.75,
      about: 'Radius scale of the drifting bokeh discs and the optical aperture bokeh cluster.',
    },
  },
  variants: {
    pause: {
      about: 'A calm, even full-screen frosted-glass blur with steady focus and muted cool slate tones for pause menus and dialogue backdrops.',
      colors: ['#7a96c2', '#1c263b', '#c2d8ff'],
      params: { focusZone: 0, strength: 0.88, softness: 1.5, split: 0, breathe: 0, bokehCount: 6, bokehSize: 1.15 },
      volume: 0.3,
    },
    dizzy: {
      about: 'A disorienting concussion and vertigo blur with wide double-vision ring split, rapid focus sway and warm amber-violet haze.',
      colors: ['#ff884d', '#5c2078', '#ffd95e'],
      params: { strength: 1.05, focusZone: 0.28, split: 1.3, breathe: 3, bokehCount: 24, bokehSize: 1.3 },
      speed: 1.15,
    },
    vignette: {
      about: 'A cinematic shallow depth-of-field edge blur that keeps the centre open while framing the screen with luminous cyan-magenta bokeh.',
      colors: ['#5ce1ff', '#1b3b73', '#ff85d5'],
      params: { focusZone: 0.72, strength: 0.9, softness: 1.6, split: 0.35, bokehCount: 26, bokehSize: 1.45 },
      parts: { focusGlow: { off: true } },
    },
    underwater: {
      about: 'A dreamy submerged teal-blue defocus with gentle breathing refraction, buoyant light bokeh and a lush misty wash.',
      colors: ['#2ee6c5', '#0b4b6e', '#a8ffef'],
      params: { focusZone: 0.2, strength: 0.8, softness: 1.8, split: 0.5, breathe: 1, bokehCount: 28, bokehSize: 1.25 },
      speed: 0.75,
    },
    frostGlass: {
      about: 'A crisp frosted-lens blur with tight concentric defocus rings, strong edge haze and no drifting bokeh particles.',
      colors: ['#b8d8ff', '#3a5d8c', '#e6f2ff'],
      params: { focusZone: 0.15, strength: 1.1, softness: 0.45, split: 0.15, breathe: 0, bokehCount: 0 },
      parts: { bokeh: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
