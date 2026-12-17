import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { dustyHazeVeil, dustySkyVault, hazySunGlow, highDustStrata } from '../../shapes/weather-dusty-sky.ts';

type Param =
  | 'dustHeight'
  | 'hazeDensity'
  | 'horizon'
  | 'sunGlow'
  | 'sunOffset'
  | 'strata'
  | 'driftSpeed'
  | 'dustMotes'
  | 'softness';

/** Half-size of the framing square in world units, used to bound airborne dust motes. */
const EXTENT = 5;
/** Looping period in seconds: divides cleanly into 15 fps (45 steps) and 12 fps (36 steps) and particle lives (1.5, 1.0 s). */
const PERIOD = 3;
const ATTACK = 0.45;
const RELEASE = 0.7;

/**
 * Shared builder for full and reduced-motion dusty sky.
 *
 * Colour roles:
 * - `primary` paints the open upper sky vault (e.g. blue) and upper strata tint.
 * - `secondary` paints the warm dusty lower sky (e.g. yellow-ochre), billowing dust curtains and warm undersides.
 * - `accent` paints the luminous mid-sky dust scatter belt, sunlit dust crests, high dust strata and inner sun corona.
 * - `core` paints the diffused solar heart and brightest sunlit dust motes (switching to `primary` if a part is
 *   individually recoloured so a single-colour part override renders vividly on every backdrop).
 */
function buildDustySky(fx: Fx<Param>, calm: boolean): void {
  const { dustHeight, hazeDensity, horizon, sunGlow, sunOffset, strata, driftSpeed, dustMotes, softness } = fx.p;
  const px = fx.look.theme.pixel;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const seed = fx.rand.next();

  const strength = Math.min(1.12, 0.80 + 0.20 * fx.intensity);
  // Keep reduced motion gentle so luminance never swings by more than a tenth (zero flash transitions).
  const calmScale = calm ? 0.24 : 1;
  // Whole-number scroll cycles per 3 s period so periodic noise loops with zero seam; 0 when calm.
  const veilCycles = calm ? 0 : Math.max(1, Math.min(3, Math.round(driftSpeed)));
  const strataCycles = calm ? 0 : Math.max(1, Math.min(3, Math.round(driftSpeed * 0.9)));

  const closePost = { alpha: keys([0, 1], [0.76, 0]) };
  const closeMotes = flat ? { size: keys([0, 1], [0.36, 0]) } : { alpha: keys([0, 1], [0.68, 0]) };

  // ---- 1. Main vertical dusty sky dome: open upper sky (primary) grading into dusty lower sky (secondary)
  //         bridged by a luminous mid-sky scatter belt (accent).
  fx.post(dustySkyVault, {
    name: 'skyVault',
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: clamp01(0.84 * strength * calmScale),
    p: { horizon, dustHeight, soften: softness, sunX: sunOffset, px },
    close: closePost,
  });

  // ---- 2. Rolling airborne dust curtains drifting across the lower and mid sky.
  if (hazeDensity > 0) {
    fx.post(dustyHazeVeil, {
      name: 'dustVeil',
      color: 'secondary',
      color2: 'accent',
      color3: 'primary',
      alpha: clamp01((flat ? 0.62 : 0.68) * hazeDensity * strength * calmScale),
      p: {
        horizon,
        dustHeight,
        density: hazeDensity,
        cycles: veilCycles,
        shear: driftSpeed,
        soften: softness,
        seed,
        px,
      },
      close: closePost,
    });
  }

  // ---- 3. Diffused hazy sun glare scattered through the airborne dust.
  if (sunGlow > 0) {
    const discRole = fx.recoloured('sunGlow', true) ? 'primary' : 'accent';
    const sunWorldY = horizon * EXTENT + (1 - horizon) * EXTENT * clamp01(0.46 + 0.30 * dustHeight);
    fx.post(hazySunGlow, {
      name: 'sunGlow',
      color: discRole,
      color2: 'secondary',
      color3: 'primary',
      alpha: clamp01((flat ? 0.72 : 0.76) * sunGlow * strength * calmScale),
      p: {
        horizon,
        sunX: sunOffset,
        dustHeight,
        strength: sunGlow,
        haze: hazeDensity,
        calm: calm ? 1 : 0,
        px,
      },
      close: closePost,
    });
    fx.light({
      name: 'sunGlow',
      pos: [sunOffset * EXTENT * 0.85, Math.min(EXTENT - 0.5, sunWorldY)],
      color: 'accent',
      radius: EXTENT * 1.6,
      intensity: (0.45 + 0.45 * sunGlow) * strength * calmScale,
      close: closePost,
    });
  }

  // ---- 4. Wind-sheared high-altitude dust ribbons and arid cloud strata across the upper sky.
  if (strata > 0) {
    fx.post(highDustStrata, {
      name: 'dustStrata',
      color: 'accent',
      color2: 'secondary',
      color3: 'primary',
      alpha: clamp01((flat ? 0.56 : 0.62) * strata * strength * calmScale),
      p: {
        horizon,
        density: strata,
        cycles: strataCycles,
        shear: driftSpeed,
        seed: (seed + 0.37) % 1,
        px,
      },
      close: closePost,
    });
  }

  // ---- 5. Airborne sunlit dust motes and fine glinting grit drifting gently under real gravity and wind.
  if (dustMotes > 0) {
    const moteColors = fx.recoloured('dustMotes', true)
      ? (['primary', 'secondary', 'accent'] as const)
      : (['secondary', 'accent', 'core'] as const);
    const sparkColors = fx.recoloured('dustMotes', true)
      ? (['primary', 'accent'] as const)
      : (['accent', 'secondary', 'primary'] as const);

    const halfX = EXTENT - 0.35;
    const halfY = EXTENT - 0.4;
    const softClip = (p: Particle): void => {
      const ex = ease.smooth(clamp01((halfX - Math.abs(p.x)) / 0.85));
      const ey = ease.smooth(clamp01((halfY - Math.abs(p.y)) / 0.85));
      const mask = ex * ey;
      if (flat) {
        if (mask < 0.16) {
          p.size = 0;
          p.alpha = 0;
        } else {
          p.size *= 0.4 + 0.6 * mask;
        }
      } else {
        p.alpha *= mask;
      }
    };

    const rateScale = (calm ? 0.42 : 1) * fx.intensity;
    const driftX = (calm ? 0.3 : 1.05) * driftSpeed;
    const skyMidY = Math.max(-1.6, horizon * EXTENT * 0.35);

    // Floating dust grains settling softly under gravity while drifting downwind.
    fx.sprites({
      name: 'dustMotes',
      sprite: 'mote',
      rate: Math.max(1.5, dustMotes * 0.68 * rateScale),
      life: [0.75, 1.5],
      from: { shape: 'box', w: 8.4, h: 6.8, at: [-0.35 * Math.min(driftSpeed, 2), skyMidY] },
      dir: -0.18,
      spread: 0.48,
      speed: calm ? [0.15, 0.35] : [0.35 * driftSpeed, 0.78 * driftSpeed],
      drag: 1.25,
      gravity: [driftX * 0.85, -0.78],
      size: flat ? [0.068, 0.12] : [0.072, 0.145],
      sizeOver: keys([0, 0.35], [0.22, 1], [0.82, 0.9], [1, 0.15]),
      color: moteColors,
      alpha: flat ? 0.94 : 0.84,
      alphaOver: flat ? 1 : fade(0.18, 0.36),
      glow: soft ? 0.65 : 0,
      wobble: calm ? undefined : { amp: 0.16, freq: 1.8 },
      each: softClip,
      close: closeMotes,
    });

    // Fine sunlit airborne grit specks drifting across the lower dusty belt.
    fx.sprites({
      name: 'dustMotes',
      sprite: 'spark',
      rate: Math.max(1, dustMotes * 0.32 * rateScale),
      life: [0.5, 1.0],
      from: { shape: 'box', w: 8.2, h: 4.8, at: [-0.45 * Math.min(driftSpeed, 2), skyMidY - 0.6] },
      dir: -0.1,
      spread: 0.32,
      speed: calm ? [0.2, 0.4] : [0.55 * driftSpeed, 1.15 * driftSpeed],
      drag: 1.4,
      gravity: [driftX * 1.15, -1.05],
      size: flat ? [0.055, 0.088] : [0.052, 0.088],
      aspect: flat ? [1.25, 1.85] : [1.8, 3.2],
      rot: 'velocity',
      sizeOver: keys([0, 0.4], [0.2, 1], [0.8, 0.85], [1, 0.1]),
      color: sparkColors,
      alpha: flat ? 0.92 : 0.68,
      alphaOver: flat ? 1 : fade(0.16, 0.35),
      glow: soft ? 0.42 : 0,
      each: softClip,
      close: closeMotes,
    });
  }

  // ---- Audio: quiet dry desert air breeze while active, gentle settle sigh when stopped.
  fx.sound('whoosh', { loop: true, volume: Math.min(0.6, 0.18 + 0.18 * hazeDensity), pitch: 0.58 + 0.16 * Math.min(driftSpeed, 2) });
  fx.sound('sweep', { when: 'stop', volume: 0.32, pitch: 0.7 });
}

export default defineEffect({
  id: 'weather.dusty-sky',
  title: 'Dusty sky',
  category: 'weather',
  use: 'A full-screen arid, dusty sky backdrop: an open upper sky grading into warm dust haze with drifting curtains, high strata, a hazy sun glow and airborne motes. Loop over desert scenes and stop when the air clears.',
  find: {
    en: [
      'dusty sky',
      'blue yellow dusty sky',
      'hazy sky',
      'desert sky',
      'arid sky',
      'ochre sky',
      'dust haze sky',
      'yellow dust sky',
      'dry sky',
      'sand haze horizon',
    ],
    zh: ['尘土天空', '沙尘天空', '蓝黄沙尘天', '沙漠天空', '雾霾天空', '黄沙天际', '干旱天空'],
  },
  events: ['weather.fog', 'ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  attack: ATTACK,
  release: RELEASE,
  extent: EXTENT,
  elemental: true,
  kind: 'sky',
  objects: [],
  params: {
    dustHeight: {
      default: 0.48,
      min: 0.2,
      max: 0.82,
      about: 'How high up the sky the warm dusty lower band climbs above the horizon.',
    },
    hazeDensity: {
      default: 0.72,
      min: 0,
      max: 1,
      about: 'Thickness of the billowing airborne dust curtains drifting across the lower sky; 0 for none.',
    },
    horizon: {
      default: -0.75,
      min: -1,
      max: -0.15,
      about: 'Height of the horizon line on screen, from -1 at the bottom edge to -0.15 near the vertical middle.',
    },
    sunGlow: {
      default: 0.72,
      min: 0,
      max: 1,
      about: 'Brightness and spread of the diffused sun glare scattered through the dusty air; 0 for none.',
    },
    sunOffset: {
      default: 0.22,
      min: -0.75,
      max: 0.75,
      about: 'Horizontal position of the hazy sun across the sky, from -0.75 left to 0.75 right.',
    },
    strata: {
      default: 0.62,
      min: 0,
      max: 1,
      about: 'Density of wind-sheared high dust ribbons and arid cloud wisps across the upper sky; 0 for none.',
    },
    driftSpeed: {
      default: 1,
      min: 0.25,
      max: 2.5,
      about: 'Horizontal wind drift speed and wind-shear stretching the dust curtains, high strata and airborne grains.',
    },
    dustMotes: {
      default: 26,
      min: 0,
      max: 60,
      about: 'Airborne sunlit dust motes and fine grit drifting across the sky per second; 0 for none.',
    },
    softness: {
      default: 1,
      min: 0.25,
      max: 2.2,
      about: 'Smoothness of the vertical sky transition in soft themes and number of cel steps in flat themes.',
    },
  },
  variants: {
    blueYellow: {
      about: 'A dry desert afternoon: crisp cobalt-blue upper sky grading into warm yellow-ochre dust haze and sunlit motes.',
      colors: ['#2e82d9', '#e6b83e', '#f5dd8c', '#fff7d4'],
      params: { dustHeight: 0.52, hazeDensity: 0.78, sunGlow: 0.78, sunOffset: 0.25, strata: 0.58, dustMotes: 30 },
    },
    desertNoon: {
      about: 'Blinding arid noon: pale bleached azure overhead, wide blazing hazy sun glare and dense shimmering dust.',
      colors: ['#5aa7e6', '#f0ca5c', '#fff0b3', '#ffffff'],
      params: { dustHeight: 0.68, hazeDensity: 0.92, sunGlow: 1, sunOffset: 0, strata: 0.3, dustMotes: 46 },
    },
    redDust: {
      about: 'An outback or alien iron-dust sky: deep slate-blue zenith over thick rust-ochre dust curtains and fast wind-sheared strata.',
      colors: ['#3b5e8c', '#c96234', '#ed9e64', '#ffe0b8'],
      params: { dustHeight: 0.62, hazeDensity: 0.95, driftSpeed: 2.1, strata: 0.92, sunGlow: 0.45, sunOffset: -0.45 },
    },
    calmSavanna: {
      about: 'A quiet, open arid sky with a low golden dust band along a higher horizon, gentle wisps and no floating dust motes.',
      colors: ['#2b78c7', '#d9a441', '#f0cf7d', '#fff4cc'],
      params: { dustHeight: 0.28, hazeDensity: 0.42, driftSpeed: 0.35, strata: 0.45, dustMotes: 0, horizon: -0.55 },
      volume: 0.45,
    },
    goldenHaze: {
      about: 'Low late-day desert sun veiled in thick amber dust under a deep indigo-blue upper vault.',
      colors: ['#1f4b8f', '#d98a2b', '#ffbe55', '#fff0ba'],
      params: { dustHeight: 0.58, hazeDensity: 0.82, sunGlow: 0.95, sunOffset: -0.55, strata: 0.75, softness: 1.7 },
    },
  },
  build(fx) {
    buildDustySky(fx, false);
  },
  reduced(fx) {
    buildDustySky(fx, true);
  },
});
