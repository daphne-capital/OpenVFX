import { defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { torsoFill, torsoGlass } from '../../shapes/ambient-emotions.ts';

/** One boil. 2 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon), so stepped themes loop exactly. */
const PERIOD = 2;
/** Seconds the ending takes after stop(): the pressure lets go, the liquid drains and the body shuts. */
const RELEASE = 0.7;
/** The collar, where steam leaves, in body units above the middle of the torso (see shapes/ambient-emotions.ts). */
const COLLAR = 1.06;
/** How far the outline swells at pressure 1, in body units. */
const SWELL = 0.09;

/** A steam line's centre, rising from the collar and swaying as it climbs. `phase` tells wisps apart. */
function wisp(k: number, height: number, phase: number): (s: number) => readonly [number, number] {
  return (s) => [0.1 * k * Math.sin(s * 5.4 + phase) * s * (0.6 + 0.4 * height), COLLAR * k + height * s];
}

export default defineEffect({
  id: 'ambient.emotions',
  title: 'Kettle of anger',
  category: 'ambient',
  use: 'A character is simmering with a strong feeling, anger above all: play it centred on them and stop it when they calm down. Raise pressure for rage.',
  find: {
    en: ['anger', 'rage', 'boiling', 'steam', 'pressure', 'kettle', 'frustration', 'emotion', 'angry', 'fuming'],
    zh: ['愤怒', '怒气', '沸腾', '冒烟', '压力', '情绪', '暴怒'],
  },
  events: [],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 1.8,
  center: [0, 0.85],
  // At torso 1.6 and steam height 2: the steam reaches 1.02 x 1.6 + 3.2 = 4.8 units up, the swollen body 1.2 below.
  extentMax: 4.3,
  source: 'emotions/kettle-under-the-ribs',
  params: {
    heatRate: { default: 1.4, min: 0.5, max: 2.5, about: 'Seconds the fill takes to rise from empty to full: short is a flash of temper, long a slow burn.' },
    fill: { default: 0.85, min: 0.3, max: 1, about: 'How high the fill rises in the torso: 0.3 a third full, 1 to the shoulders.' },
    pressure: { default: 1, min: 0, max: 2, about: 'How hard the pressure swells the outline, in time with the boil; 0 for none.' },
    ventSize: { default: 1, min: 0.5, max: 2, about: 'Thickness of the steam line and size of its puffs at the collar.' },
    steamHeight: { default: 1.4, min: 0.6, max: 3.2, about: 'How high the steam climbs above the collar, in units.' },
    bubbles: { default: 1, min: 0, max: 3, about: 'How many bubbles boil up through the fill; 0 for none.' },
    torso: { default: 1, min: 0.7, max: 1.6, about: 'Size of the body: 1 is one character wide across the shoulders.' },
    slosh: { default: 1, min: 0, max: 2.5, about: 'How much the surface of the fill slops about; 0 holds it flat.' },
  },
  variants: {
    rage: {
      about: 'Blind fury: the fill shoots up, the body swells hard and thick steam pours out.',
      colors: ['#ff3b1f', '#8a0f0a', '#ffd23f'], params: { heatRate: 0.6, fill: 1, pressure: 1.9, ventSize: 1.6, steamHeight: 2.6, bubbles: 2.4, slosh: 2 },
    },
    envy: {
      about: 'A sour green jealousy: a slow, thin boil with plenty of bubbles and little steam.',
      colors: ['#7dff4a', '#1f7a2a', '#e3ff8a'], params: { heatRate: 2.2, fill: 0.7, pressure: 0.5, ventSize: 0.6, steamHeight: 0.9, bubbles: 2.2 },
    },
    embarrassed: {
      about: 'A hot blush: a pink fill that climbs high and fast, with a faint wisp and no bubbles.',
      colors: ['#ff6fa8', '#b8226a', '#ffd0e2'], params: { heatRate: 0.8, fill: 1, pressure: 0.3, ventSize: 0.5, steamHeight: 0.7, bubbles: 0 },
    },
    simmer: {
      about: 'Low, brooding irritation: a half-full body that barely stirs and lets out a thin wisp.',
      params: { fill: 0.45, pressure: 0.4, ventSize: 0.6, steamHeight: 1, slosh: 0.5, heatRate: 2.2 },
    },
    glass: {
      about: 'Only the body and its fill, with no steam or bubbles: a quiet meter for a game that shows the rest itself.',
      parts: { steam: { off: true }, bubbles: { off: true } },
    },
  },
  build(fx) {
    const p = fx.p;
    const k = p.torso;
    const n = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pixel = fx.look.theme.pixel > 0;
    const light = fx.look.backdrop === 'light';
    const chunk = fx.look.chunk;
    const rise = p.heatRate;
    const quad: readonly [number, number] = [1.0 * k, 1.3 * k];
    const pos: readonly [number, number] = [0, 0.15 * k];

    // Colours. Unrecoloured, the fill is heat: the theme's own red turning to its gold at the surface, as the idea asks
    // ('bad' and 'gold' keep their meaning in every theme). Given colours of its own the fill is the second colour
    // under the third, the glass body is the main colour and the steam and bubbles the third, so every colour of a
    // list is seen.
    const given = fx.recoloured('heat');
    const fillLow: Role = given ? 'secondary' : 'bad';
    const fillHigh: Role = given ? 'accent' : 'gold';
    const steamPaint: Role = fx.recoloured('steam') ? 'accent' : light ? 'secondary' : 'core';
    const bubblePaint: Role = fx.recoloured('bubbles') ? 'accent' : light ? 'gold' : 'core';
    const glass: Role = soft && !light && !fx.recoloured('body') ? 'core' : 'primary';

    // The pressure: the outline swells with the fill and then beats, twice a loop, about the full swell.
    const swell = p.pressure * SWELL;
    const beat = (u: number): number => 0.85 + 0.15 * Math.cos(TAU * 2 * u);
    const bulgeRise = (u: number): number => swell * ease.in(u);
    const bulgeHold = (u: number): number => swell * beat(u);
    // Thin walls and light outlines that a flat theme draws as a line a few pixels wide.
    const wall = (flat ? 0.065 : 0.05) * (1 + 0.15 * chunk);
    const end = { size: keys([0, 1], [0.75, 1], [1, 0]) };
    const body = { k, bulge: 0, wall, tint: soft ? 0.14 : 0 };

    // ---- the glass body, swelling as it heats, then beating on the boil
    fx.shape(torsoGlass, {
      name: 'body', loop: false, dur: rise, size: quad, pos, color: glass, glow: 0.5, p: { ...body, bulge: bulgeRise },
    });
    fx.shape(torsoGlass, {
      name: 'body', at: rise, size: quad, pos, color: glass, glow: 0.5, p: { ...body, bulge: bulgeHold }, close: end,
    });

    // ---- the fill, rising like water in a kettle: slowest at first, then fast, then settling at its level
    const target = p.fill;
    fx.shape(torsoFill, {
      name: 'heat', loop: false, dur: rise, size: quad, pos, color: fillLow, color2: fillHigh, glow: 0.4,
      p: { k, bulge: bulgeRise, level: (u) => target * ease.inOut(u), wave: p.slosh },
    });
    fx.shape(torsoFill, {
      name: 'heat', at: rise, size: quad, pos, color: fillLow, color2: fillHigh, glow: 0.4,
      p: { k, bulge: bulgeHold, level: (u) => target * (1 + 0.015 * p.slosh * Math.sin(TAU * u)), wave: p.slosh },
      close: { size: end.size, p: { level: (e) => 1 - ease.in(e) } },
    });

    // ---- bubbles boiling up through the fill once it is deep enough to boil
    if (p.bubbles > 0) {
      fx.sprites({
        name: 'bubbles', at: rise * 0.45, sprite: 'mote', rate: 9 * p.bubbles * n, life: [0.5, 1],
        from: { shape: 'box', w: 0.7 * k, h: 1.1 * k * target, at: [0, (-0.73 + 0.55 * target) * k] }, dir: Math.PI / 2, spread: 0.3, speed: [0.3, 0.8], gravity: -0.5,
        size: [0.035 * (flat ? 1.3 : 1), 0.07], sizeOver: keys([0, 0.3], [0.2, 1], [0.8, 1], [1, 0]),
        alphaOver: pixel ? undefined : keys([0, 0], [0.15, 0.9], [0.8, 0.9], [1, 0]), color: bubblePaint, glow: 0.8, close: { size: keys([0, 1], [0.4, 0]) },
      });
    }

    // ---- the steam: thin lines wavering up from the collar, two overlapping every second, and a few puffs with them.
    // A line grows up from the collar, leaves its tail behind and thins out at the top. Every wisp is the same line,
    // so the steam is steady; they are painted in one colour, which a game's own colours reach as the part's.
    const height = p.steamHeight * (flat ? 1 : 1);
    const wide = p.ventSize * (0.08 + (fx.look.outline > 0 ? 0.03 : 0) + 0.02 * fx.look.edge + (flat ? 0.01 * chunk : 0));
    const steamAt = rise * 0.8;
    for (const [i, shift] of [0.0, 0.5].entries()) {
      fx.ribbon({
        name: 'steam', at: steamAt + shift, dur: 1, path: wisp(k, height, i * 2.1), head: keys([0, 0], [0.65, 1], [1, 1]), tail: keys([0, 0], [0.7, 0], [1, 0.7]),
        width: (u) => wide * k * Math.min(1, u * 5) * (u < 0.8 ? 1 : 1 - (u - 0.8) / 0.2), taper: (s) => 0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, s * 1.15)),
        color: steamPaint, alpha: soft ? keys([0, 0.8], [0.7, 0.7], [1, 0]) : 1, glow: 0.4, segments: 24, close: { alpha: keys([0, 1], [0.5, 0]) },
      });
    }
    fx.sprites({
      name: 'steam', at: steamAt, sprite: 'puff', rate: 4 * p.ventSize * n, life: [0.7, 1],
      from: { shape: 'point', at: [0, COLLAR * k] }, dir: Math.PI / 2, spread: 0.35, speed: [0.9 * height * 0.5, 1.5 * height * 0.5], drag: 0.6, gravity: -0.4,
      size: [0.08 * p.ventSize * k, 0.14 * p.ventSize * k], sizeOver: keys([0, 0.5], [0.4, 1], [1, 0.2]),
      alphaOver: pixel ? undefined : keys([0, 0], [0.15, 0.7], [1, 0]), color: steamPaint, glow: 0.4, close: { size: keys([0, 1], [0.4, 0]) },
    });
    // The pressure lets go at the end: a last gust from the collar as the body drains.
    fx.sprites({
      name: 'steam', when: 'stop', sprite: 'puff', count: 8 * p.ventSize * n, emit: 0.15, life: [0.3, 0.5],
      from: { shape: 'point', at: [0, COLLAR * k] }, dir: Math.PI / 2, spread: 0.6, speed: [2, 3.5], drag: 2,
      size: [0.05 * p.ventSize * k, 0.1 * p.ventSize * k], sizeOver: keys([0, 0.6], [0.5, 1], [1, 0]), alphaOver: pixel ? undefined : keys([0, 1], [1, 0]),
      color: steamPaint, glow: 0.4,
    });

    fx.light({ name: 'heat', at: rise * 0.5, pos: [0, 0.2], color: 'bad', intensity: keys([0, 0.2], [0.5, 0.6], [1, 0.2]), radius: 2.5 * k + 1 });
    fx.sound('charge', { loop: true, volume: 0.3 });
    fx.sound('pop', { when: 'stop', volume: 0.5 });
  },
});
