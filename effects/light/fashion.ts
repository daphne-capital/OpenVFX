import { bump, clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { gown, hallDim, lightCone } from '../../shapes/light-fashion.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param = 'spotWidth' | 'runway' | 'widen' | 'pace' | 'beamHeight' | 'dimness' | 'gownSize' | 'twirl' | 'strut' | 'glints' | 'glitter';

/** 3.6 s is twelve drawings in the stepped themes at 1/3 s each: whole drawings in toon (15 a second) and pixel (12). */
const DURATION = 3.6;
/** Shares of the play: the spot opens, the beam widens, the gown turns, and the light starts to close. */
const OPEN = 0.06;
const WIDEN = 0.1;
const TURN = 0.16;
const CLOSE = 0.9;
/** Steps the model takes down the runway. */
const STEPS = 5;
/** The beam's top is this share of its foot's width. */
const TOP = 0.35;
/** Half-size of the square the effect fits in; the hall's hole is told the preview framing at this scale. */
const EXTENT = 6;

/** Progress of u through [a, b], 0 to 1. */
const phase = (u: number, a: number, b: number): number => clamp01((u - a) / (b - a));

export default defineEffect({
  id: 'light.fashion',
  title: 'Runway spotlight',
  category: 'light',
  kind: 'lightcast',
  objects: ['hall', 'gown'],
  use: 'A model walks a runway or stage under one narrow spotlight in a dark hall. Play it at the middle of the walk: the spot follows the model to the end point, the beam opens, and the gown turns to face the crowd.',
  find: {
    en: ['spotlight', 'runway', 'fashion show', 'catwalk', 'stage light', 'spotlight walk', 'model walk', 'gown reveal', 'reveal'],
    zh: ['聚光灯', 'T台', '时装秀', '走秀', '舞台灯光', '礼服展示'],
  },
  events: ['reward.big', 'achievement', 'victory'],
  timing: 'once',
  duration: DURATION,
  extent: EXTENT,
  center: [0, 1.5],
  extentMax: 12.5,
  source: 'fashion/spotlight-walk',
  params: {
    spotWidth: { default: 1.2, min: 0.7, max: 1.6, about: 'Radius of the narrow spot while the model walks, in units; 1.2 just holds the gown.' },
    runway: { default: 4.5, min: 3, max: 8, about: 'How far the model walks, in units, from the start point to the end point.' },
    widen: { default: 2.2, min: 1.3, max: 3, about: 'How many times wider the beam opens at the end point.' },
    pace: { default: 0.5, min: 0.35, max: 0.6, about: 'When the model reaches the end point, as a share of the play: low is a brisk walk, high a slow stroll with less time after the reveal.' },
    beamHeight: { default: 4.5, min: 3, max: 6, about: 'Height of the cone of light above the floor, in units.' },
    dimness: { default: 0.7, min: 0, max: 1, about: 'How dark the hall is outside the beam; 0 leaves the hall as it is.' },
    gownSize: { default: 1.25, min: 0.75, max: 1.7, about: 'Size of the model and gown, as a share of the usual size.' },
    twirl: { default: 0, min: 0, max: 2, about: 'Whole extra spins the gown makes on its turn to the crowd; 0 for just the turn. Rounded to a whole number.' },
    strut: { default: 1, min: 0, max: 2, about: 'How much the model bobs and sways with each step; 0 walks steadily.' },
    glints: { default: 10, min: 0, max: 24, about: 'Camera flashes from the crowd when the beam opens; 0 for none.' },
    glitter: { default: 26, min: 0, max: 60, about: 'Sequins shaken off the gown as it turns; 0 for none.' },
  },
  variants: {
    gala: {
      about: 'A gold gala: a golden beam that opens wide on a flurry of camera flashes and sequins.',
      colors: ['#ffcf4a', '#ff9a2a', '#fff0b0', '#ff6a2a'], params: { glints: 22, glitter: 55, widen: 2.8, twirl: 1 },
    },
    noir: {
      about: 'A cold film-noir spot: a tight steel-blue beam in a nearly black hall, with no sequins and a few flashes.',
      colors: ['#bcd6ff', '#4f6f9f', '#e8f2ff', '#8fb0e0'], params: { spotWidth: 0.7, dimness: 1, glitter: 0, glints: 3, widen: 1.5, strut: 0.4 },
    },
    club: {
      about: 'A neon club night: a magenta and cyan beam, a long swaggering runway and a hall only half dark.',
      colors: ['#ff2d95', '#2de2ff', '#a855ff', '#fff36b'], params: { runway: 7.5, strut: 1.9, dimness: 0.5, pace: 0.58, glints: 18 },
    },
    mini: {
      about: 'A small boutique show: a short runway, a small gown and a close hall with a quick walk.',
      scale: 0.6, params: { runway: 3.4, pace: 0.38, glitter: 12, glints: 5, beamHeight: 3.4 },
    },
    dressFlare: {
      about: 'A bright gold dress sweeps across the stage and flares into a wide skirt on a double turn.',
      colors: ['#978cff', '#343073', '#7169ba', '#fffbee'],
      parts: {
        gown: { colors: ['#ffad25', '#ffdf38', '#fffbd2'] },
        pool: { off: true },
        glitter: { colors: ['#ffb532', '#ffdf38', '#fffbd2'] },
      },
      params: { gownSize: 1.7, runway: 5.6, pace: 0.46, twirl: 2, spotWidth: 1.45, widen: 1.7, dimness: 0.9, glints: 3, glitter: 18 },
    },
    slow: {
      about: 'A slow, dreamy reveal: a long stroll, a wide soft beam and a gown that spins twice.',
      speed: 0.7, params: { pace: 0.6, widen: 2.8, twirl: 2, strut: 0.5, glitter: 40, spotWidth: 1.3 },
    },
  },
  build(fx: Fx<Param>) {
    const n = fx.intensity;
    const { spotWidth, runway, widen, pace, beamHeight, dimness, gownSize, strut } = fx.p;
    const spins = Math.round(fx.p.twirl);
    const chunk = fx.look.chunk;
    const soft = fx.look.edge > 0.2;
    const x0 = -runway / 2;
    const x1 = runway / 2;
    const walkEnd = pace;
    const widenAt = pace + 0.03;

    /** The model's place on the runway: an even walk that eases a little into its first step and onto its mark. */
    const walked = (u: number): number => {
      const w = phase(u, OPEN * 0.7, walkEnd);
      return 0.6 * w + 0.4 * ease.smooth(w);
    };
    const footX = (u: number): number => x0 + runway * walked(u);
    /** The light opens at the start and shuts at the end: 0 to 1 and back. */
    const lit = (u: number): number => {
      const l = ease.outCubic(phase(u, 0, OPEN)) * (1 - ease.in(phase(u, CLOSE, 0.98)));
      // Never a sliver: under a tenth of its size the light is simply out, so the first and last drawings are empty.
      return l < 0.1 ? 0 : l;
    };
    /** The spot's radius on the floor: narrow while she walks, wide after the beam opens. */
    const radius = (u: number): number => spotWidth * lit(u) * (1 + (widen - 1) * ease.outCubic(phase(u, widenAt, widenAt + WIDEN)));
    // The beam's quad is as wide as the spot ever gets.
    const wide = spotWidth * widen * 1.1;
    const g = gownSize;
    const turning = (u: number): number => phase(u, widenAt, widenAt + TURN);
    /** Side-on while walking, then to the crowd, with any extra spins on the way. */
    const angle = (u: number): number => (Math.PI / 2 + 2 * Math.PI * spins) * ease.inOut(turning(u));
    const walking = (u: number): number => (u < walkEnd ? 1 : 0) * phase(u, OPEN * 0.7, OPEN * 0.7 + 0.04);
    const stepAt = (u: number): number => STEPS * walked(u);
    const bob = (u: number): number => 0.07 * strut * g * walking(u) * Math.abs(Math.sin(Math.PI * stepAt(u)));
    const sway = (u: number): number => 0.06 * strut * walking(u) * Math.sin(Math.PI * stepAt(u));
    const flare = (u: number): number => 0.4 * Math.sin(Math.PI * turning(u)) * (1 + 0.5 * spins);

    // The dark hall, with a lit hole in it that follows the beam.
    fx.post(hallDim, {
      name: 'hall', color: 'secondary', color2: 'accent', anchored: true,
      alpha: (u) => dimness * ease.smooth(phase(u, 0, OPEN)) * (1 - ease.smooth(phase(u, CLOSE - 0.04, 1))),
      p: { hx: footX, w: radius, top: TOP, h: beamHeight, dim: 1, units: EXTENT * 1.08 },
    });

    // The cone of light from the lamp down to the floor.
    fx.shape(lightCone, {
      name: 'beam', pos: (u) => [footX(u), beamHeight / 2], size: [wide, beamHeight / 2], color: 'secondary', color2: 'primary', color3: 'core', glow: 0.8,
      alpha: soft ? 0.5 : 1,
      p: { w: (u) => radius(u) / wide, top: (u) => (TOP * radius(u)) / wide, line: (u) => (0.15 * chunk * Math.min(1, radius(u) / 0.5)) / wide },
    });

    // The pool of light on the floor.
    if (soft) {
      fx.shape(glow, {
        name: 'pool', space: 'ground', pos: (u) => [footX(u), 0], size: (u) => 1.35 * radius(u), color: 'secondary', color2: 'primary', glow: 1,
        alpha: 0.7, p: { radius: 1, power: 1.3 },
      });
      fx.shape(ring, {
        name: 'pool', space: 'ground', pos: (u) => [footX(u), 0], size: (u) => 1.3 * radius(u), color: 'accent', color2: 'core', glow: 0.8,
        alpha: 0.9, p: { radius: 0.74, width: 0.07, bloom: 0.8 },
      });
    } else {
      // Flat themes cannot be see-through, so the pool is three solid rings, two in the deeper colour and one in the accent.
      const rings: readonly [Role, number, number][] = [['secondary', 0.74, 0.14], ['accent', 0.57, 0.06], ['secondary', 0.4, 0.07]];
      for (const [role, r, w] of rings) {
        fx.shape(solidRing, {
          name: 'pool', space: 'ground', pos: (u) => [footX(u), 0], size: (u) => 1.3 * radius(u), color: role, color2: 'core', glow: 0,
          p: { radius: r, width: w * chunk },
        });
      }
    }

    // The model in the gown, standing in the beam; it goes out with the light, closing from the sides.
    fx.shape(gown, {
      name: 'gown', pos: (u) => [footX(u), 1.2 * g + bob(u)], size: [(u) => 1.05 * g * lit(u), 1.2 * g],
      color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: { turn: angle, flare, sway },
    });

    // The crowd's cameras: flares in the dark round the model as the beam opens.
    const wideEnd = spotWidth * widen;
    fx.sprites({
      name: 'glints', sprite: 'flare', at: (widenAt + 0.02) * DURATION, count: Math.round(fx.p.glints * n), emit: 0.8, life: [0.1, 0.22],
      from: { shape: 'box', w: 2 * wideEnd + 2.5, h: 1.4, at: [x1, 1.4 * g] },
      size: [0.25, 0.5], sizeOver: bump(0.25), color: ['accent', 'core'], glow: 1,
    });

    // Sequins shaken off the gown as it turns, falling through the beam.
    fx.sprites({
      name: 'glitter', sprite: 'shard', at: (widenAt + 0.03) * DURATION, count: Math.round(fx.p.glitter * n), emit: 0.3, life: [0.55, 0.85],
      from: { shape: 'box', w: 1.1 * g, h: 0.9 * g, at: [x1, 1.3 * g] }, dir: Math.PI / 2, spread: 2.6, speed: [0.4, 2.2], drag: 0.9, gravity: 3,
      size: [0.08, 0.15], sizeOver: keys([0, 1], [0.75, 1], [1, 0]), spin: [-8, 8], color: ['core', 'accent', 'primary'], glow: 1,
    });

    fx.light({
      name: 'pool', at: widenAt * DURATION, pos: [x1, 1], color: 'primary', radius: 2.5 + 2 * wideEnd,
      intensity: keys([0, 0], [0.15, 1.1], [0.7, 0.8], [1, 0]),
    });

    fx.sound('sweep', { volume: 0.5 });
    fx.sound('sparkle', { at: widenAt * DURATION });
  },
});
