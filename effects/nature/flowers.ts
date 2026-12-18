import { clamp01, defineEffect, ease, fall, keys, TAU } from '../../core/index.ts';
import type { Curve, ShapeDef, ShapeSpec } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { petalSpiral, sepals } from '../../shapes/nature-bloom.ts';

/** A petal's longest reach in the shapes' own units: the box is sized so this comes to `flowerSize`. */
const REACH = 0.9;

export default defineEffect({
  id: 'nature.flowers',
  title: 'Flowers, Blossoms and Gardens',
  category: 'nature',
  kind: 'growth',
  objects: [],
  use: 'A rosebud that unclenches into a bloom: sepals peel back one at a time and pale petals push out in a spiral. Place it on a plant or a patch of ground; stop() folds it shut again.',
  find: {
    en: ['rosebud', 'flower bloom', 'blossom opening', 'petals unfold', 'flower opening', 'bud unclench', 'time-lapse flower', 'garden', 'rose'],
    zh: ['玫瑰花苞', '花朵绽放', '花瓣展开', '花开', '延时开花', '花园'],
  },
  events: ['buff.regen'],
  timing: 'sustained',
  duration: 3,
  release: 0.9,
  extent: 1.7,
  extentMax: 2.7,
  params: {
    flowerSize: { default: 1.3, min: 0.8, max: 2.2, about: 'Radius of the open flower, in units.' },
    petalCount: { default: 7, min: 3, max: 8, about: 'How many petals the bloom has (whole numbers).' },
    sepalCount: { default: 5, min: 3, max: 8, about: 'How many green sepals wrap the bud (whole numbers).' },
    sepalHold: { default: 0.7, min: 0, max: 1, about: 'How tightly the sepals cling: 0 peels them all back together, 1 lets each wait for the one before.' },
    sepalPeel: { default: 1, min: 0.4, max: 1, about: 'How far the sepals peel back, from half-lifted to flat.' },
    spiral: { default: 2.4, min: 0.6, max: 3.4, about: 'The turn between one petal and the next, in radians: 2.4 is the golden spiral, small values stack the petals into fans.' },
    spin: { default: 1.2, min: 0, max: 3, about: 'How far the bloom turns while it opens, in radians: 0 for no turning.' },
    petalWidth: { default: 0.32, min: 0.2, max: 0.5, about: 'How broad each petal is, as a share of its length.' },
    innerSize: { default: 0.45, min: 0.3, max: 1, about: 'How big the innermost petals are next to the outermost: 1 makes a flat daisy of equal petals, low a tight rosette.' },
    openness: { default: 1, min: 0.55, max: 1, about: 'How far the bloom opens: low leaves a cupped half-open rose.' },
    bloomTime: { default: 2.4, min: 1.2, max: 3, about: 'Seconds from tight bud to open flower.' },
    breathe: { default: 0.4, min: 0, max: 1, about: 'How much the open flower sways and breathes: 0 holds it still.' },
    pollen: { default: 8, min: 0, max: 24, about: 'Specks of pollen drifting up from the heart: 0 for none.' },
  },
  variants: {
    tulip: {
      about: 'A cupped, nearly closed bloom of a few broad petals with little spin.',
      colors: ['#ff7a8a', '#b3123f', '#ffe1c8'],
      params: { petalCount: 4, petalWidth: 0.48, openness: 0.62, spin: 0.2, sepalCount: 3, spiral: 1.57 },
    },
    daisy: {
      about: 'A flat, many-petalled flower with thin petals fanned wide and no sepals showing at rest.',
      colors: ['#fff6c9', '#ffb71c', '#fffdf2'],
      params: { petalCount: 8, petalWidth: 0.2, spiral: 0.785, innerSize: 1, spin: 0.3, sepalPeel: 0.4, flowerSize: 1.7 },
    },
    timelapse: {
      about: 'A fast time-lapse: the bud snaps open at once and the bloom sways wildly.',
      params: { bloomTime: 1.2, sepalHold: 0, spin: 3, breathe: 1 },
      speed: 1.2,
    },
    nightbloom: {
      about: 'A pale moon flower with a glowing heart and a haze of pollen.',
      colors: ['#bcd4ff', '#5a63e8', '#f4f0ff'],
      params: { pollen: 24, breathe: 0.8, petalCount: 8, flowerSize: 1.6 },
    },
    violetSky: {
      about: 'A violet starburst of petals shrinks to a speck when stopped.',
      colors: ['#a552ff', '#5224bd', '#c9dcff'],
      glow: 1.4,
      params: { flowerSize: 1.55, petalCount: 8, spiral: 0.7854, innerSize: 1, petalWidth: 0.29, spin: 0.4, bloomTime: 1.2, breathe: 0, pollen: 0 },
      parts: { sepals: { off: true }, heart: { size: 0.35 }, aura: { size: 1.3 } },
    },
    clockworkBloom: {
      about: 'Six steel petals turn open around a glowing cyan hub and fold shut when stopped.',
      colors: ['#42ddff', '#163152', '#58faff'],
      glow: 1.6,
      params: { flowerSize: 1.6, petalCount: 6, sepalCount: 6, spiral: 1.0472, spin: 1.0472, petalWidth: 0.27, innerSize: 1, sepalHold: 0, bloomTime: 1.6, breathe: 0, pollen: 0 },
      parts: {
        petals: { colors: ['#819cb8', '#142441', '#b9f8ff'] },
        sepals: { colors: ['#247899', '#163d5d', '#36dfff'], size: 0.85 },
        heart: { size: 1.65 },
      },
    },
    waterLily: {
      about: 'A pink water lily unfolds above green leaves in a widening pool of blue light.',
      colors: ['#00b9ef', '#00568c', '#83efff'],
      params: { flowerSize: 1.05, petalCount: 8, sepalCount: 5, spiral: 0.7854, petalWidth: 0.39, innerSize: 0.94, spin: 0.26, sepalHold: 0.15, bloomTime: 2.8, breathe: 0.3, pollen: 0 },
      parts: {
        petals: { colors: ['#ffa9cd', '#ca367e', '#fff6f2'] },
        sepals: { colors: ['#258b70', '#0e5b51', '#79da99'], size: 1.48 },
        aura: { size: 1.52 },
        heart: { colors: ['#ffbf37', '#f08a2b', '#ffe876'], size: 1.1 },
      },
    },
    bareBloom: {
      about: 'Only the petals: no sepals, no heart, no glow, no pollen.',
      parts: { sepals: { off: true }, heart: { off: true }, aura: { off: true }, pollen: { off: true } },
    },
  },
  source: 'flowers/rosebud-unclench',
  build(fx) {
    const { flowerSize, sepalHold, sepalPeel, spiral, spin, petalWidth, openness, bloomTime, breathe } = fx.p;
    const soft = fx.look.edge > 0.2;
    const petals = Math.round(fx.p.petalCount);
    const sepalN = Math.round(fx.p.sepalCount);
    const S = flowerSize / REACH;
    // Open flower breathes: a slow dip twice a period, closed so it repeats without a seam.
    const sway = (u: number): number => 1 - 0.07 * breathe * 0.5 * (1 - Math.cos(TAU * 2 * u));
    // The three stages of a bloom, each a share of the opening: sepals first, then petals, then the heart.
    const sepalStage = (u: number): number => ease.inOut(clamp01(u / 0.72)) * sepalPeel;
    const petalStage = (u: number): number => ease.outCubic(clamp01((u - 0.16) / 0.84)) * openness;
    const heartStage = (u: number): number => ease.out(clamp01((u - 0.45) / 0.55));
    // Folding shut: the petals draw in first, the sepals close over them, then the bud shrinks away.
    const petalShut = keys([0, 1], [0.65, 0]);
    const sepalShut = keys([0, 1], [0.3, 1], [0.85, 0]);
    const heartShut = keys([0, 1], [0.4, 0]);
    const gone = keys([0, 1], [0.66, 1], [0.9, 0], [1, 0]);

    /** A shape drawn twice: opening once over `bloomTime`, then standing, so the opening does not repeat each period. */
    const twice = (def: ShapeDef, spec: Omit<ShapeSpec, 'p' | 'close' | 'at' | 'dur' | 'loop'>, opening: Record<string, Curve>, standing: Record<string, Curve>, shut: Record<string, Curve>, size: Curve = gone): void => {
      fx.shape(def, { ...spec, dur: bloomTime, loop: false, p: opening });
      fx.shape(def, { ...spec, at: bloomTime, p: standing, close: { size, p: shut } });
    };
    const box = { size: S };

    // ---- the halo: a soft light behind the bloom, or in flat styles a thin ring round it.
    if (soft) {
      twice(glow, { name: 'aura', ...box, color: 'primary', color2: 'core', alpha: 0.5, glow: 1 },
        { radius: (u) => 0.9 * heartStage(u), power: 1.6 }, { radius: sway, power: 1.6 }, {}, keys([0, 1], [0.5, 0]));
    } else {
      twice(ring, { name: 'aura', ...box, color: 'primary', color2: 'accent', alpha: 1, glow: 0 },
        { radius: (u) => 0.88 * heartStage(u), width: 0.04, bloom: 0 }, { radius: 0.88, width: 0.04, bloom: 0 }, {}, keys([0, 1], [0.5, 0]));
    }
    // ---- the sepals: green leaves hugging the bud, peeling back one at a time from the tip.
    twice(sepals, { name: 'sepals', ...box, color: 'good', color2: 'accent', alpha: 1, glow: 0 },
      { count: sepalN, open: sepalStage, len: 0.78, wid: 0.3, stagger: sepalHold, turn: 0 },
      { count: sepalN, open: sepalPeel, len: 0.78, wid: 0.3, stagger: sepalHold, turn: 0 },
      { open: sepalShut });
    // ---- the petals: pale petals push out in a spiral, the outer ones first.
    const petal = { count: petals, len: REACH, wid: petalWidth, twist: spiral, shrink: fx.p.innerSize, delay: 0.6 };
    twice(petalSpiral, { name: 'petals', ...box, color: 'primary', color2: 'core', color3: 'secondary', alpha: 1, glow: 0.3 },
      { ...petal, open: petalStage, turn: (u) => spin * petalStage(u) / Math.max(openness, 0.01) },
      { ...petal, open: (u) => openness * sway(u), turn: spin },
      { open: petalShut });
    // ---- the heart: a ring of stamens in the middle.
    twice(disc, { name: 'heart', size: flowerSize * 0.2, color: 'accent', color2: 'core', alpha: 1, glow: soft ? 0.8 : 0 },
      { radius: (u) => 0.85 * heartStage(u), hole: 0.35, bloom: soft ? 1 : 0 }, { radius: 0.85, hole: 0.35, bloom: soft ? 1 : 0 }, { radius: heartShut }, keys([0, 1], [0.6, 0]));

    // ---- pollen lifts from the heart once the flower is open.
    fx.sprites({
      name: 'pollen', sprite: 'mote', rate: fx.p.pollen * fx.intensity, at: bloomTime * 0.6, life: [0.9, 1.5],
      from: { shape: 'disc', r: flowerSize * 0.18 }, dir: Math.PI / 2, spread: 2.2, speed: [0.15, 0.5], gravity: -0.18, drag: 0.6,
      size: [0.035, 0.07], sizeOver: fall(0.4), alphaOver: keys([0, 0], [0.2, 1], [1, 0]), color: ['core', 'accent', 'primary'], glow: 0.9,
      close: { size: keys([0, 1], [0.5, 0]) },
    });

    fx.sound('sparkle', { volume: 0.25, pitch: 0.7 });
    fx.sound('rise', { when: 'stop', volume: 0.2, pitch: 0.6 });
  },
});
