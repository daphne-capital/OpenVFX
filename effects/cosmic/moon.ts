import { bump, clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Curve, Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { risingMoon } from '../../shapes/cosmic-moon-2.ts';

type Param = 'discSize' | 'riseHeight' | 'hazeDensity' | 'warmth' | 'glowSize' | 'trees' | 'pine' | 'stars' | 'groundLight';

/** The effect's length in seconds. */
const DURATION = 5.4;

/** Share of the time the moon spends rising; the rest it hangs high, then goes. */
const RISE = 0.78;

/**
 * Moonrise. An orange disc comes up from behind a line of dark pines and turns pale as it climbs, its edge growing
 * sharper; the haze at the horizon lifts, the ground below brightens in steps as it clears each ridge, and stars come
 * out. `calm` is the reduced-motion version: the same rise and the same colours, with the stars still.
 */
function rise(fx: Fx<Param>, calm: boolean): void {
  const R = fx.p.discSize;
  const H = fx.p.riseHeight;
  const soft = fx.look.edge > 0.2;
  // How far up its climb the moon is, 0 below the horizon and 1 at the top, for the layer time u.
  const climb = (u: number): number => ease.smooth(clamp01(u / RISE));
  const y = (u: number): number => -R + (H + R) * climb(u);
  const t = (u: number): number => clamp01((y(u) + R) / (H + R));
  const pale = (u: number): number => ease.smooth(clamp01((t(u) - 0.1) / (0.2 + 0.7 * fx.p.warmth)));
  const warm = (u: number): number => 1 - pale(u);
  const gone = keys([0, 1], [0.82, 1], [0.96, 0]);
  const times = (a: (u: number) => number, b: (u: number) => number): Curve => (u) => a(u) * b(u);

  // The haze: a low band of warm air over the horizon that thins as the moon climbs out of it.
  if (soft) {
    fx.shape(glow, {
      name: 'haze', pos: [0, 0.45], size: [R * 2.8 + 2, 0.9 + 0.55 * R], color: 'secondary', color2: 'primary', glow: 1, p: { power: 1.6 },
      alpha: times((u) => 0.65 * fx.p.hazeDensity * (0.25 + 0.75 * warm(u)) * clamp01(u / 0.12), gone),
    });
  } else {
    // Flat themes have no soft air: a flat warm band thins out as it goes, drawn to a plain height.
    fx.shape(disc, {
      name: 'haze', pos: [0, 0.35], size: [(u) => (R * 2.2 + 1.5) * (0.2 + 0.8 * warm(u)) * gone(u), (u) => (0.14 + 0.15 * fx.p.hazeDensity) * (0.1 + 0.9 * warm(u)) * gone(u)],
      color: 'primary', color2: 'secondary', glow: 0.3, p: { radius: 0.95, bloom: 0 },
    });
  }

  // The warm and the pale glow round the disc, one fading in as the other fades out.
  const rimLight = R * 2.2 * fx.p.glowSize;
  if (soft) {
    fx.shape(glow, {
      name: 'halo', pos: (u) => [0, y(u)], size: rimLight * 0.95, color: 'secondary', color2: 'primary', glow: 1, p: { power: 1.9 },
      alpha: times((u) => 0.6 * warm(u) * clamp01((y(u) + R * 0.4) / R), gone),
    });
    fx.shape(glow, {
      name: 'halo', pos: (u) => [0, y(u)], size: rimLight * 1.15, color: 'accent', color2: 'core', glow: 1, p: { power: 2.2 },
      alpha: times((u) => 0.55 * pale(u) * clamp01((y(u) + R * 0.4) / R), gone),
    });
  }

  // The moon itself: warm and soft-edged low down, pale and sharp high up, hidden behind the pines until it clears them.
  const quad = R / 0.72;
  fx.shape(risingMoon, {
    name: 'moon', pos: (u) => [0, y(u)], size: quad, color: 'primary', color2: 'core', color3: 'accent', glow: 0.35,
    ...(soft ? { alpha: gone } : { size: ((u: number): number => quad * gone(u)) }),
    p: {
      radius: 0.72, cy: y, pale, maria: 0.8, tree: fx.p.trees, pitch: fx.p.pine,
      soft: (u) => 0.03 + 0.3 * (1 - ease.smooth(clamp01(t(u) / 0.8))),
    },
  });

  // The grass below brightens as each ridge is cleared: it steps up, never fades back.
  const lit = keys([0, 0], [0.18, 0.05], [0.26, 0.2], [0.44, 0.28], [0.52, 0.4], [0.7, 0.46], [RISE, 0.5]);
  if (soft) {
    fx.shape(glow, {
      name: 'ground', space: 'ground', pos: [0, -0.2], size: [R * 3 + 1.5, R * 1.1 + 0.6], color: 'accent', color2: 'core', glow: 0.9, p: { power: 1.3 },
      alpha: times((u) => fx.p.groundLight * lit(u), gone),
    });
  } else {
    // Flat themes: a solid pool of light that widens as the Moon climbs, then closes with it.
    fx.shape(disc, {
      name: 'ground', space: 'ground', pos: [0, -0.2],
      size: [(u) => (R * 3 + 1.5) * (0.1 + 1.1 * fx.p.groundLight * lit(u)) / 1.2 * gone(u), (u) => (R * 0.5 + 0.3) * (0.1 + 1.1 * fx.p.groundLight * lit(u)) / 1.2 * gone(u)],
      color: 'secondary', color2: 'secondary', glow: 0.5, p: { radius: 0.9, bloom: 0 },
    });
  }

  // Stars come out over the sky as the moon climbs and the haze clears.
  if (fx.p.stars >= 1) {
    const field = 3 + R * 1.5;
    fx.sprites({
      name: 'stars', sprite: 'mote', at: 0.25, count: fx.p.stars * fx.intensity, emit: DURATION * 0.55, life: [1.6, 2.6],
      from: { shape: 'box', w: field * 2, h: H + R, at: [0, (H + R) * 0.5 + 0.8] }, speed: 0, size: [0.035, 0.075], color: ['core', 'accent', 'primary'], glow: 1,
      alphaOver: calm ? fade(0.3, 0.4) : (u) => fade(0.25, 0.4)(u) * (0.65 + 0.35 * Math.sin(TAU * 3 * u)),
    });
  }

  fx.light({
    name: 'halo', at: 0.04, color: 'accent', radius: R * 5 * fx.p.glowSize,
    intensity: keys([0, 0], [0.3, 0.5], [RISE, 1.3], [0.9, 0.8], [1, 0]),
  });
  fx.sound('rise', { volume: 0.3 });
}

export default defineEffect({
  id: 'cosmic.moon',
  title: 'Moonrise',
  category: 'cosmic',
  kind: 'sky',
  objects: [],
  use: 'The Moon rises over a tree line at dusk: an orange disc climbing out of the haze and turning pale. Play it on the horizon line of a night scene.',
  find: {
    en: ['moon', 'moonrise', 'rising moon', 'night sky', 'horizon', 'dusk', 'full moon', 'twilight'],
    zh: ['月亮', '月出', '月升', '夜空', '黄昏', '满月'],
  },
  events: ['level.start'],
  source: 'moon/horizon-lift',
  timing: 'once',
  duration: DURATION,
  extent: 7.5,
  center: [0, 3.2],
  extentMax: 14,
  elemental: true,
  params: {
    discSize: { default: 1.4, min: 0.7, max: 2.6, about: 'Radius of the Moon in units.' },
    riseHeight: { default: 4, min: 2.5, max: 6, about: 'How high above the horizon its centre climbs, in units.' },
    hazeDensity: { default: 1, min: 0.2, max: 2, about: 'How thick the warm haze over the horizon is.' },
    warmth: { default: 0.6, min: 0.1, max: 1, about: 'How long the Moon stays orange as it climbs: low turns pale at once, high only near the top.' },
    glowSize: { default: 1, min: 0.5, max: 1.6, about: 'How far the Moon\'s glow spreads round it, a multiple of the usual size.' },
    trees: { default: 1.1, min: 0, max: 2.2, about: 'Height of the pines the Moon rises behind, in units; 0 for none.' },
    pine: { default: 0.55, min: 0.3, max: 1.3, about: 'Width of one pine, in units: narrow is a dense stand, wide a few big trees.' },
    stars: { default: 40, min: 0, max: 120, about: 'How many stars come out in the sky; 0 for none.' },
    groundLight: { default: 1, min: 0.3, max: 1.6, about: 'How brightly the Moon lights the ground below it.' },
  },
  variants: {
    harvest: {
      about: 'A huge low harvest moon, deep orange and slow to turn pale.',
      params: { discSize: 2.2, riseHeight: 3, warmth: 1, hazeDensity: 1.6 }, colors: { primary: '#ff8a2a', secondary: '#c2410c', accent: '#ffd08a', core: '#fff1d6' },
    },
    blue: {
      about: 'A cold blue moon, pale from the first moment, with a wide icy glow and many stars.',
      colors: { primary: '#3d7bff', secondary: '#1b2f9e', accent: '#8dbcff', core: '#d6e8ff' }, params: { warmth: 0.1, stars: 90, glowSize: 1.4 },
    },
    bloody: {
      about: 'A blood moon: dark red the whole way up, with thick haze and no stars.',
      colors: { primary: '#d4261f', secondary: '#5c0a0a', accent: '#ff7a5a', core: '#ffc9b0' }, params: { warmth: 1, hazeDensity: 1.8, stars: 0 },
    },
    skyFade: {
      about: 'A pale silver moon fades into a wash of sky blue above a bare horizon.',
      colors: { primary: '#c4d9e7', secondary: '#9ebed9', accent: '#85b6db', core: '#e0edf4' },
      params: { discSize: 1.85, riseHeight: 2.6, warmth: 0.1, trees: 0, stars: 0, glowSize: 1.6 },
      speed: 0.7, glow: 0.6,
      parts: {
        ground: { off: true }, haze: { off: true }, moon: { speed: 1.09 },
        halo: { colors: { accent: '#659bc6', core: '#95bfdf' } },
      },
    },
    greyMoon: {
      about: 'A faint grey moon disc brightens to pale silver as it rises.',
      colors: { primary: '#323232', secondary: '#242424', accent: '#858585', core: '#bcbcbc' },
      params: { discSize: 1.6, riseHeight: 5.2, warmth: 1, trees: 0, stars: 0 },
      glow: 0.15,
      parts: { ground: { off: true }, haze: { off: true }, halo: { off: true } },
    },
    small: {
      about: 'A small distant moon over a wide stand of tall pines.',
      params: { discSize: 1, trees: 1.8, pine: 0.4, riseHeight: 3 }, scale: 0.9,
    },
  },
  build(fx) {
    rise(fx, false);
  },
  reduced(fx) {
    rise(fx, true);
  },
});
