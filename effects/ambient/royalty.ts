import { bump, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Curve } from '../../core/index.ts';
import { circlet, cushion, gemFlashes } from '../../shapes/ambient-royalty.ts';

const TAU = Math.PI * 2;
/** The whole gag, in seconds: the drop, the rock, the flashes and the vanish. */
const D = 2.4;
// The circlet falls for this long, then rocks once for ROCK seconds and is at rest.
const FALL = 0.3;
const ROCK = 0.5;
const REST = FALL + ROCK;
// Stones begin to flash a beat after the band is at rest.
const FLASH_AT = REST + 0.02;
// The vanish at the end: both objects shrink away, solid, over the last stretch.
const GONE = D - 0.4;
const GONE_END = D - 0.06;

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
/** A curve of the layer's own time u turned into one of the gag's seconds, for a layer that starts at `at` and lasts `dur`. */
const seconds = (at: number, dur: number, f: (t: number) => number): Curve => (u) => f(at + u * dur);
/** 1 until the vanish, then 0. */
const vanish = (t: number): number => 1 - ease.in(clamp01((t - GONE) / (GONE_END - GONE)));

export default defineEffect({
  id: 'ambient.royalty',
  title: 'Gem circlet settles',
  category: 'ambient',
  use: 'A royal moment: a circlet of cut gems drops onto a velvet cushion, rocks once and every stone flashes. Play it where a crown or reward is presented.',
  find: {
    en: ['circlet', 'gem ring', 'crown', 'tiara', 'jewels', 'royal reward', 'coronation', 'velvet cushion', 'sparkle gems'],
    zh: ['王冠', '宝石', '皇冠', '加冕', '天鹅绒', '珠宝', '闪光'],
  },
  events: ['item.drop', 'reward.big', 'achievement'],
  timing: 'once',
  duration: D,
  extent: 1.8,
  center: [0, 1.2],
  // The highest drop with the biggest circlet and cushion: the band starts that far above its cushion.
  extentMax: 3.9,
  params: {
    depth: { default: 0.2, min: 0, max: 0.5, about: 'How deep the circlet presses into the cushion as it settles; 0 sits it lightly on top.' },
    gems: { default: 8, min: 4, max: 12, about: 'Stones set round the band, each with its own flash. Rounded to a whole number.' },
    flash: { default: 1, min: 0.5, max: 2, about: 'Width of the star flash from each stone, as a share of the usual width.' },
    drop: { default: 1.6, min: 0.8, max: 3.2, about: 'Height the circlet falls from, in units above the cushion.' },
    rock: { default: 1, min: 0, max: 2, about: 'How far the circlet rocks after it lands; 0 lands without a rock.' },
    ringSize: { default: 1, min: 0.6, max: 1.5, about: 'Size of the circlet, as a share of the usual size.' },
    cushionSize: { default: 1, min: 0.7, max: 1.5, about: 'Size of the velvet cushion, as a share of the usual size.' },
    stagger: { default: 0.05, min: 0, max: 0.06, about: 'Seconds between one stone\'s flash and the next round the band; 0 flashes them all at once.' },
    glints: { default: 3, min: 0, max: 8, about: 'Small sparkles thrown off by each stone; 0 for none.' },
    puffs: { default: 6, min: 0, max: 14, about: 'Velvet dust puffed up where the circlet lands; 0 for none.' },
  },
  variants: {
    mini: {
      about: 'A small trinket: a little circlet on a small cushion, dropping a short way with fewer stones.',
      scale: 0.7, params: { gems: 5, drop: 1, glints: 1, puffs: 3 },
    },
    emerald: {
      about: 'Green stones on a deep green cushion, a heavier landing and a slow, wide flash.',
      colors: ['#e8c250', '#1f9d55', '#a8ffcf', '#0f4d2c'], params: { depth: 0.4, flash: 1.6, rock: 0.5 }, speed: 0.85,
    },
    frosted: {
      about: 'An icy tiara: pale blue stones with long thin flashes, a high drop and no dust.',
      colors: ['#bfe9ff', '#4aa8ff', '#ffffff', '#2b4a9a'], params: { flash: 1.4, drop: 2.6, glints: 7, puffs: 0 },
    },
    grand: {
      about: 'A grand coronation piece: twelve big stones on a wide cushion, flashing in a quick ripple.',
      params: { gems: 12, ringSize: 1.4, cushionSize: 1.4, stagger: 0.025, flash: 1.5 },
    },
  },
  source: 'royalty/gem-ring-settles',
  build(fx) {
    const n = fx.intensity;
    const pix = fx.look.theme.pixel > 0;
    const Rw = 0.9 * fx.p.ringSize;
    const Cw = 1.4 * fx.p.cushionSize;
    const depth = fx.p.depth;
    const gems = Math.round(fx.p.gems);
    const rock = fx.p.rock;
    // Where the circlet's middle ends up: on the cushion's top, a little lower when it presses in.
    const restY = 0.52 * Cw - 0.35 * depth;
    const cushionY = 0.33 * Cw;
    const radius = 0.64;
    // The ring's tilt as it rocks: one swing there and back, dying away.
    const rocking = (t: number): number => {
      const w = clamp01((t - FALL) / ROCK);
      return 0.2 * rock * Math.sin(TAU * w) * (1 - 0.6 * w);
    };
    const ringY = (t: number): number => {
      if (t < FALL) return restY + fx.p.drop * (1 - ease.in(t / FALL));
      // a small bounce on landing, then settling to rest
      const w = clamp01((t - FALL) / ROCK);
      return restY + 0.1 * Math.sin(Math.PI * w) * (1 - w) - 0.1 * depth * bump(0.15)(clamp01((t - FALL) / 0.2));
    };
    const grow = (t: number): number => ease.outBack(clamp01(t / 0.14));
    const dent = (t: number): number => depth * (1 + 1.4 * bump(0.1)(clamp01((t - FALL) / 0.3)));

    // ---- the velvet cushion: it appears, takes the weight and dips under it
    fx.shape(cushion, {
      name: 'cushion', pos: [0, cushionY], color: 'secondary', color2: 'accent', color3: 'core', glow: 0.2,
      size: [
        seconds(0, D, (t) => Cw * grow(t) * vanish(t)),
        seconds(0, D, (t) => 0.5 * Cw * grow(t) * vanish(t) * (1 - 0.1 * bump(0.12)(clamp01((t - FALL) / 0.3)) * (depth + 0.3))),
      ],
      p: { dent: seconds(0, D, dent), bloom: 0.25 },
    });

    // ---- the circlet drops in, lands, rocks once
    fx.shape(circlet, {
      name: 'circlet', pos: (u) => [0, ringY(u * D)], rot: seconds(0, D, rocking),
      size: [
        seconds(0, D, (t) => Rw * grow(t) * vanish(t)),
        seconds(0, D, (t) => 0.5 * Rw * grow(t) * vanish(t)),
      ],
      color: 'gold', color2: 'accent', color3: 'core', glow: 0.9,
      p: { gems, radius, width: 0.12, gem: 0.12, bloom: 0.5 },
    });

    // ---- each stone flashes in turn round the band, starting with the one at the front
    // One layer draws every star: a clock in seconds tells each stone when to flash. Its quad is larger than the
    // ring's, so a star is not cut off at the edge.
    const ROOM = 1.7;
    const flashDur = gems * fx.p.stagger + 0.34;
    const flashAt = FLASH_AT;
    fx.shape(gemFlashes, {
      name: 'flashes', at: flashAt, dur: flashDur, pos: [0, restY],
      size: [seconds(flashAt, flashDur, (t) => Rw * ROOM * vanish(t)), seconds(flashAt, flashDur, (t) => 0.5 * Rw * ROOM * vanish(t))],
      color: 'core', color2: 'accent', glow: 1,
      p: { gems, radius: radius / ROOM, star: (0.42 * fx.p.flash) / (Rw * ROOM), clock: (u) => u * flashDur, gap: fx.p.stagger, life: 0.34, bloom: 0.6 },
    });
    // Small sparkles thrown up over the ring while the stones flash.
    fx.sprites({
      name: 'glints', sprite: 'spark', at: flashAt, count: fx.p.glints * gems * 0.5 * n, emit: flashDur - 0.3, life: [0.3, 0.55],
      from: { shape: 'box', w: 2 * Rw * radius, h: Rw * radius, at: [0, restY] }, speed: [0.5, 1.8], gravity: 3, drag: 1.4,
      size: [0.04, 0.08], aspect: [1.5, 3], sizeOver: pix ? keys([0, 1], [0.8, 0.9], [1, 0]) : keys([0, 1], [0.6, 0.8], [1, 0]),
      color: ['core', 'accent', 'gold'], glow: 1,
    });

    // ---- velvet dust where the circlet lands
    fx.sprites({
      name: 'puffs', sprite: 'puff', at: FALL, count: fx.p.puffs * n, emit: 0.05, life: [0.4, 0.7],
      from: { shape: 'line', from: [-0.8 * Rw, restY - 0.15], to: [0.8 * Rw, restY - 0.15] }, dir: Math.PI / 2, spread: 1.6, speed: [0.4, 1.4], gravity: -0.3, drag: 2.2,
      size: [0.1, 0.2], sizeOver: keys([0, 0.4], [0.3, 1], [1, 0]), alphaOver: pix ? undefined : fade(0.1, 0.55),
      color: ['secondary', 'core'], glow: 0.3,
    });

    fx.light({ name: 'light', at: FLASH_AT, dur: 0.9, pos: [0, restY], color: 'gold', intensity: keys([0, 0], [0.15, 1.1], [1, 0]), radius: 2.6 });
    fx.feel({ at: FALL, shake: 0.05 });
    fx.sound('pop', { at: FALL, volume: 0.6, pitch: 0.8 });
    fx.sound('sparkle', { at: FLASH_AT });
  },
});
