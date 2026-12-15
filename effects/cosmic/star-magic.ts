import { clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { hilltop, hunterStars } from '../../shapes/cosmic-hunter.ts';

type Param = 'size' | 'lines' | 'descent' | 'stars' | 'kneel' | 'scatter' | 'thickness' | 'sparks' | 'ridge';

/** Seconds the whole effect lasts. */
const TOTAL = 2.2;
/** Seconds before the figure starts to come down: the stars slide together first. */
const SET_OFF = 0.35;
/** How high above its ridge the figure starts, in quad units. */
const HEIGHT = 0.55;
/** The figure's height as a share of the quad, from its crown to its feet, in quad units. */
const FIGURE = 0.735;
/** Where the ridge is under the figure's feet, in quad units from the quad's centre (see the hilltop shape). */
const FEET = -0.425;

/**
 * The hunter's descent. `calm` is the reduced-motion version: the figure appears joined, already low, and only
 * sinks the last of the way and kneels, with no scatter sliding in and no sparks thrown.
 */
function descent(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const S = fx.p.size / FIGURE;
  const land = SET_OFF + fx.p.descent;
  const dimFrom = land + 0.35;
  const t = (u: number): number => u * TOTAL;
  const dim = (u: number): number => ease.smooth(clamp01((t(u) - dimFrom) / (TOTAL - dimFrom - 0.05)));
  const fly = calm ? 0.25 : 1;
  const thick = fx.p.thickness * Math.sqrt(fx.look.chunk);

  // Background stars: a dusk sky of points that twinkle in and out and are gone before the end.
  if (fx.p.stars >= 1) {
    fx.sprites({
      name: 'sky', sprite: 'mote', count: fx.p.stars * n, emit: 0.4, life: [1.2, 1.8], from: { shape: 'box', w: 0.85 * S, h: 0.65 * S, at: [0, 0.2 * S] },
      size: [0.04, 0.09], sizeOver: keys([0, 0], [0.2, 1], [0.7, 0.8], [1, 0]), alphaOver: keys([0, 0], [0.2, 1], [0.5, 0.6], [0.65, 1], [1, 0]),
      color: ['core', 'primary', 'secondary', 'accent'], glow: 0.9,
    });
  }

  // The ridge the hunter comes down on, drawn in before he lands and thinning away with him.
  fx.shape(hilltop, {
    name: 'hill', dur: TOTAL - 0.05, size: S, color: 'accent', color2: 'accent',
    alpha: (u) => Math.min(1, t(u) / 0.4) * (1 - dim(u)), p: { ridge: fx.p.ridge, line: thick },
  });

  // The figure: stars slide from the scatter into a hunter, who drops to the ridge and kneels, then dims.
  const join = (u: number): number => {
    const base = calm ? 1 : ease.inOut(clamp01(t(u) / 0.65));
    return base * (1 - 0.2 * dim(u));
  };
  fx.shape(hunterStars, {
    name: 'figure', dur: TOTAL - 0.05, size: S, color: 'primary', color2: 'secondary', color3: 'core', alpha: keys([0, 0], [0.04, 1], [0.9, 1], [1, 0]),
    p: {
      join,
      drop: (u) => HEIGHT * (calm ? 0.25 : 1) * (1 - ease.in(clamp01((t(u) - SET_OFF) / fx.p.descent))),
      kneel: (u) => fx.p.kneel * ease.outBack(clamp01((t(u) - (land - 0.12)) / 0.3)),
      bright: (u) => Math.min(1, t(u) / 0.25) * (1 - dim(u)),
      lines: (u) => fx.p.lines * Math.min(1, t(u) / 0.25) * (1 - 1.1 * dim(u)),
      fig: FIGURE * 0.884, scatter: fx.p.scatter * fly + 0.1, line: thick,
    },
  });

  // The landing: a ring of light spreads along the ridge and star dust is thrown up from his knee.
  const feet = FEET * S + 0.05 * S;
  fx.shape(ring, {
    name: 'landing', space: 'ground', at: land, dur: 0.45, pos: [0, feet], size: 1.3 * (S / 2.4), color: 'primary', color2: 'core', alpha: fall(0.2, ease.out), glow: 0.8,
    p: { radius: ramp(0.15, 0.95, ease.outCubic), width: ramp(0.16, 0.02, ease.out) },
  });
  if (fx.p.sparks >= 1 && !calm) {
    fx.sprites({
      name: 'landing', sprite: 'spark', at: land, count: fx.p.sparks * n, emit: 0.05, life: [0.3, 0.6], from: { shape: 'line', from: [-0.3 * S / 2.4, feet], to: [0.3 * S / 2.4, feet] },
      dir: Math.PI / 2, spread: 2.6, speed: [1.2, 3.4], drag: 3, gravity: 4, size: [0.05, 0.09], aspect: [1.5, 3], sizeOver: fall(0.4),
      color: ['core', 'accent', 'primary'], glow: 1,
    });
  }

  if (!calm) fx.feel({ at: land, shake: 0.08 });
  fx.sound('rise');
  fx.sound('pop', { at: land, volume: 0.5 });
}

export default defineEffect({
  id: 'cosmic.star-magic',
  title: 'Hunter constellation',
  category: 'cosmic',
  use: 'A star-sign summons a figure: scattered stars join into a kneeling hunter who drops to the ground and fades back into the sky. Play it where he lands, as a summon, a spell cast or a reveal.',
  find: {
    en: ['constellation', 'star magic', 'astral summon', 'star hunter', 'zodiac', 'stars join', 'celestial', 'night sky', 'orion', 'starlight figure'],
    zh: ['星座', '星辰魔法', '星空召唤', '猎户', '星光', '天体魔法'],
  },
  events: ['spell.cast', 'spawn', 'levelup'],
  timing: 'once',
  duration: TOTAL,
  extent: 3,
  extentMax: 5.2,
  elemental: true,
  params: {
    size: { default: 1.8, min: 1, max: 3, about: 'Height of the hunter in units; the sky of stars around him grows with it.' },
    lines: { default: 1, min: 0.2, max: 1.5, about: 'How bright the thin lines joining the stars are: 0.2 barely there, 1.5 as bright as the stars.' },
    descent: { default: 0.7, min: 0.4, max: 1.1, about: 'Seconds the figure takes to drop onto the ridge once the stars have joined: how fast he comes down.' },
    stars: { default: 36, min: 0, max: 80, about: 'Background stars twinkling over the sky; 0 for none.' },
    kneel: { default: 1, min: 0, max: 1, about: 'How far he sinks onto one knee when he lands: 0 lands standing, 1 fully kneeling.' },
    scatter: { default: 0.8, min: 0.4, max: 1.2, about: 'How widely the stars start scattered before they slide together.' },
    thickness: { default: 1, min: 0.6, max: 2, about: 'Thickness of the star lines, the stars and the ridge, as a multiple of the usual.' },
    sparks: { default: 14, min: 0, max: 40, about: 'Star dust thrown up where he lands; 0 for none.' },
    ridge: { default: 1, min: 0, max: 1.6, about: 'How much the hilltop swells: 0 is a flat horizon, 1.6 a steep hill.' },
  },
  variants: {
    dusk: {
      about: 'A warm dusk: amber lines and stars, a calm slow descent and few stars in the sky.',
      colors: ['#ffb066', '#c4506a', '#fff0c8'], speed: 0.8, params: { stars: 14, descent: 1, lines: 0.8 },
    },
    frost: {
      about: 'A cold winter sky: pale ice-blue lines, many stars and a steep hill.',
      colors: ['#a9d8ff', '#3d6dd9', '#ffffff'], params: { stars: 70, ridge: 1.5, lines: 1.3 },
    },
    swift: {
      about: 'A quick strike from the sky: the stars rush together and he drops fast, landing standing.',
      speed: 1.5, params: { descent: 0.4, kneel: 0, scatter: 0.5, sparks: 30 },
    },
    giant: {
      about: 'A giant sky-figure: huge, with bold lines, a wide scatter of stars and heavy dust.',
      scale: 1.4, params: { size: 2.6, thickness: 1.6, scatter: 1.2, sparks: 32 },
    },
    ghost: {
      about: 'A faint spirit of the stars: hair-thin lines, no background sky and no dust.',
      colors: ['#4b1fd6', '#2a0f8c', '#7f5cff'], params: { lines: 0.8, thickness: 1.2, stars: 0, sparks: 0 },
    },
  },
  source: 'star-magic/hunter-descent',
  build(fx) {
    descent(fx, false);
  },
  reduced(fx) {
    descent(fx, true);
  },
});
