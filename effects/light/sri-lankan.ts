import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { burst, ring } from '../../shapes/basic.ts';
import { teaShoot } from '../../shapes/light-tea-shoot.ts';
import { solidRing } from '../../shapes/solid.ts';

const UP = Math.PI / 2;
/** Seconds the whole play takes: 2 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon). */
const DURATION = 2;
/** The pinch, in shares of the play: the shoot snaps free here, lands in the basket here, and has gone in here. */
const SNAP = 0.08;
const LAND = 0.4;
const GONE = 0.52;
/** Half the shoot's height, in units, at size 1: the shoot is a little under twice that tall. */
const HALF = 0.8;

export default defineEffect({
  id: 'light.sri-lankan',
  title: 'Tea shoot plucked',
  category: 'light',
  use: 'A pick-up of something small and fresh: a tea shoot, a herb, a bud. Play it on the plant at the moment of the pick; the shoot snaps free, glints and settles into a basket a little way off.',
  find: {
    en: ['tea pluck', 'two leaves and a bud', 'harvest', 'pick herb', 'gather plant', 'leaf pickup', 'glint', 'tea leaf', 'forage', 'crop picked'],
    zh: ['采茶', '一芽两叶', '采摘', '收获', '叶子', '草药拾取'],
  },
  events: ['pickup.item', 'pickup.health'],
  timing: 'once',
  duration: DURATION,
  extent: 2.1,
  center: [0.55, 0.1],
  // The basket may sit 2.5 units out and straight below, with the arc 1.6 up and the dew falling past it.
  extentMax: 4,
  elemental: true,
  source: 'sri-lankan/two-leaves-and-a-bud',
  params: {
    reach: { default: 1.6, min: 0.8, max: 2.5, about: 'How far the basket is from the plant, in units.' },
    drop: { default: -0.55, min: -1.3, max: -0.1, about: 'Which way the basket lies, in radians from straight along: -0.1 almost level, -1.3 nearly straight below.' },
    arc: { default: 0.9, min: 0.3, max: 1.6, about: 'How high the shoot is thrown above its path to the basket, in units.' },
    size: { default: 1, min: 0.6, max: 1.6, about: 'Size of the shoot and of what it throws off, as a share of the usual size.' },
    leaf: { default: 0.75, min: 0.3, max: 1.1, about: 'How far the two leaves open, in radians from the stem: 0.3 a closed shoot, 1.1 a spread one.' },
    glint: { default: 1, min: 0, max: 1.6, about: 'Size of the star of light on the cut end, as a share of the usual size; 0 for no glint.' },
    dew: { default: 10, min: 0, max: 24, about: 'Droplets thrown off at the snap and at the basket; 0 for none.' },
    spin: { default: 0.5, min: 0, max: 2, about: 'Turns the shoot makes as it flies; 0 keeps it upright.' },
  },
  variants: {
    golden: {
      about: 'A golden-tipped bud: amber leaves and a bigger, brighter glint on the cut end.',
      colors: ['#e8b923', '#b8741a', '#fff2b0'], params: { glint: 1.5, leaf: 0.55 },
    },
    toss: {
      about: 'A high toss to a basket far off: a long, tall arc and a few lazy turns in the air.',
      params: { reach: 2.4, arc: 1.5, spin: 1.5, drop: -0.25 },
    },
    quick: {
      about: 'A quick nip for picking many in a row: a small, fast shoot with little dew.',
      speed: 1.5, params: { dew: 3, glint: 0.8, arc: 0.5, size: 1.2 },
    },
    dewy: {
      about: 'Misty morning: lots of droplets and only a faint glint.',
      params: { dew: 24, glint: 0.4, size: 1.2 },
    },
    still: {
      about: 'A dignified pluck: the shoot stays upright and glides in, with no dew.',
      params: { spin: 0, arc: 0.4, dew: 0 },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const k = fx.p.size;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    // The basket and the course the shoot flies: from the plant to the basket, thrown up in an arc on the way.
    const bx = fx.p.reach * Math.cos(fx.p.drop);
    const by = fx.p.reach * Math.sin(fx.p.drop);
    const flight = (u: number): number => Math.min(1, Math.max(0, (u - SNAP) / (LAND - SNAP)));
    const at = (u: number): number => {
      const f = flight(u);
      return 0.55 * f + 0.45 * ease.smooth(f);
    };
    const place = (u: number): [number, number] => {
      const f = at(u);
      return [bx * f, by * f + fx.p.arc * Math.sin(Math.PI * f) * Math.max(0.6, Math.sqrt(k))];
    };
    const turn = (u: number): number => fx.p.spin * 2 * Math.PI * at(u);
    // The shoot grows in as it is pinched, flies at its own size, and is gone as it drops in the basket.
    const grow = (u: number): number => Math.min(1, 0.45 + (0.55 * u) / 0.05);
    const sink = (u: number): number => 1 - ease.in(Math.min(1, Math.max(0, (u - (LAND - 0.03)) / (GONE - LAND + 0.03))));
    const half = HALF * k;
    const scale = (u: number): number => half * grow(u) * sink(u);

    // Over a light background every theme turns the hot colour deep and saturated (ink on paper), which would stain a
    // green bud, so there the leaf's own green is the highlight. Unrecoloured, the shoot, its dew and its rings are tea
    // green; given colours, the stem, dew and glint take the roles a game's list is laid on.
    const hot: Role = fx.look.backdrop === 'light' ? 'good' : 'core';
    const own = (part: string, role: Role): Role => (fx.recoloured(part) ? role : 'good');
    const dewPaint: readonly Role[] = fx.recoloured('dew') ? [hot, 'accent', 'primary'] : [hot, 'good', 'good'];

    fx.shape(teaShoot, {
      name: 'shoot', dur: DURATION, pos: (u) => place(u), size: scale, rot: turn, color: 'good', color2: hot, color3: own('shoot', 'secondary'),
      alpha: keys([0, 1], [GONE, 1], [GONE + 0.02, 0]), p: { ang: fx.p.leaf, wide: 1 + 0.15 * (chunk - 1), bud: 1 },
    });

    // The glint rides the cut end of the shoot, which turns as it flies, and swells as the shoot leaves the plant, then dies.
    const tip = (u: number): [number, number] => {
      const [x, y] = place(u);
      const r = turn(u);
      const l = 0.85 * scale(u);
      return [x + l * Math.sin(r), y - l * Math.cos(r)];
    };
    const glintLife = keys([0, 0], [SNAP, 0], [SNAP + 0.05, 1], [LAND * 0.8, 0.5], [LAND + 0.04, 0]);
    const glintSize = (u: number): number => 0.42 * fx.p.glint * k * glintLife(u);
    fx.shape(burst, {
      name: 'glint', dur: DURATION, pos: (u) => tip(u), size: glintSize, rot: (u) => 0.5 * turn(u) + 2 * u, color: 'accent', color2: hot, glow: 1,
      alpha: keys([0, 1], [LAND + 0.04, 1], [LAND + 0.05, 0]), p: { radius: 0.85, spikes: 4, sharp: 2.4, inner: 0.1, jitter: 0 },
    });

    // The snap: a small ring where the shoot comes away.
    if (flat) {
      fx.shape(solidRing, {
        name: 'snap', at: SNAP * DURATION, dur: 0.3, size: 0.9 * k, color: 'good', color2: hot, color3: 'secondary', glow: 0,
        p: { radius: keys([0, 0.2], [1, 0.9]), width: keys([0, 0.12 * chunk], [0.8, 0.05 * chunk], [1, 0]) },
      });
    } else {
      fx.shape(ring, {
        name: 'snap', at: SNAP * DURATION, dur: 0.3, size: 0.9 * k, color: 'good', color2: hot, color3: 'secondary', glow: 0.8,
        alpha: keys([0, 0.9], [1, 0]), p: { radius: keys([0, 0.2], [1, 0.9]), width: keys([0, 0.14], [1, 0.03]), bloom: 0.7 },
      });
    }

    // The basket takes it: a ripple spreads on the rim where the shoot drops in.
    const drop = (LAND - 0.05) * DURATION;
    if (flat) {
      fx.shape(solidRing, {
        name: 'basket', at: drop, dur: 0.6, pos: [bx, by], space: 'ground', size: 0.9 * k, color: 'accent', color2: hot, color3: 'good', glow: 0,
        p: { radius: keys([0, 0.3], [1, 0.9]), width: keys([0, 0.1 * chunk], [0.8, 0.05 * chunk], [1, 0]) },
      });
    } else {
      fx.shape(ring, {
        name: 'basket', at: drop, dur: 0.6, pos: [bx, by], space: 'ground', size: 0.9 * k, color: 'accent', color2: hot, color3: 'good', glow: 0.8,
        alpha: keys([0, 0.8], [1, 0]), p: { radius: keys([0, 0.3], [1, 0.9]), width: keys([0, 0.12], [1, 0.03]), bloom: 0.7 },
      });
    }

    // Dew thrown off at the snap and again, fewer, where it lands. Droplets fall: the core adds the game's gravity.
    const fadeOut = pix ? undefined : fade(0.1, 0.45);
    fx.sprites({
      name: 'dew', sprite: 'mote', count: fx.p.dew * n, at: SNAP * DURATION, emit: 0.05, life: [0.4, 0.8],
      from: { shape: 'disc', r: 0.1 * k }, dir: UP, spread: 2.4, speed: [1.5 * k, 3.5 * k], gravity: 5, drag: 1,
      size: [0.04 * k, 0.08 * k], sizeOver: keys([0, 1], [0.6, 0.9], [1, 0]), alphaOver: fadeOut, color: dewPaint, glow: 1,
    });
    fx.sprites({
      name: 'dew', sprite: 'mote', count: Math.round(fx.p.dew * 0.5) * n, at: drop, emit: 0.05, life: [0.4, 0.7],
      from: { shape: 'disc', r: 0.15 * k, at: [bx, by] }, dir: UP, spread: 1.4, speed: [1 * k, 2.2 * k], gravity: 4, drag: 1,
      size: [0.035 * k, 0.07 * k], sizeOver: keys([0, 1], [0.6, 0.9], [1, 0]), alphaOver: fadeOut, color: dewPaint, glow: 1,
    });

    fx.light({ name: 'light', at: SNAP * DURATION, dur: 0.5, pos: [0, 0], color: 'good', intensity: keys([0, 0], [0.15, 1], [1, 0]), radius: 2.5 });
    fx.sound('pop', { at: SNAP * DURATION, volume: 0.5, pitch: 1.3 });
    fx.sound('sparkle', { at: drop, volume: 0.4, pitch: 1.1 });
  },
});
