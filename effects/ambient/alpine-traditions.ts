import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { mug } from '../../shapes/ambient-mug.ts';

/** One slow breath of steam. 3 s is a whole number of frames at 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 3;
const RELEASE = 0.7;
const ATTACK = 0.5;
// The mug's quad is this many units high per unit of cup size, and its drink sits at 0.44 of that above its middle.
const SURFACE = 0.44;

const fract = (x: number): number => x - Math.floor(x);
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

export default defineEffect({
  id: 'ambient.alpine-traditions',
  title: 'Mulled wine steam',
  category: 'ambient',
  kind: 'vapour',
  objects: ['cup'],
  use: 'A stall or tavern scene: play it at the surface of a mug of hot spiced wine so steam climbs in slow ribbons into a warm haze under the string lights. Stop it when the mug is emptied.',
  find: {
    en: ['mulled wine', 'steam', 'hot drink', 'christmas market', 'glühwein', 'winter market', 'cocoa steam', 'tavern', 'string lights', 'warm mug'],
    zh: ['热红酒', '蒸汽', '热饮', '圣诞市集', '热气', '冬日集市', '串灯', '酒馆'],
  },
  events: ['ambient.fireflies', 'buff.regen'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  extent: 2.9,
  center: [0, 1.2],
  extentMax: 5.8,
  source: 'alpine-traditions/mulled-wine-ribbon',
  params: {
    spice: { default: 10, min: 0, max: 40, about: 'Specks of spice drifting up in the steam each second; 0 for none.' },
    riseSpeed: { default: 1, min: 1, max: 3, about: 'Trips each ribbon of steam makes up through the air every 3 seconds. Rounded to a whole number so the loop has no jump.' },
    cupGlow: { default: 1, min: 0.2, max: 2, about: 'How warmly the mug and the drink in it glow.' },
    height: { default: 2.2, min: 1.2, max: 3.5, about: 'How high the steam climbs above the drink, in units.' },
    ribbons: { default: 3, min: 1, max: 5, about: 'Ribbons of steam climbing at once. Rounded to a whole number.' },
    curl: { default: 0.8, min: 0, max: 1.6, about: 'How much each ribbon sways and curls on its way up; 0 climbs straight.' },
    ribbonWidth: { default: 1, min: 0.5, max: 2, about: 'Width of the steam ribbons, as a share of the usual width.' },
    bulbs: { default: 4, min: 2, max: 7, about: 'String lights hung above the stall. Rounded to a whole number.' },
    haze: { default: 1, min: 0, max: 2, about: 'How much warm haze the steam loosens into near the lights; 0 for none.' },
    cupSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the mug, as a share of the usual size.' },
  },
  variants: {
    cocoa: {
      about: 'Hot chocolate: a dark brown mug with slow, thick steam and no spice.',
      colors: ['#e8d3c0', '#5a2f1c', '#ffb36b', '#fff1e0'], params: { spice: 0, ribbonWidth: 1.6, riseSpeed: 1, haze: 0.6 },
    },
    blizzard: {
      about: 'Cold-night market: icy blue steam streaming up fast, cold lights and a pale mug.',
      colors: ['#bfe9ff', '#3a7bff', '#7ad8ff', '#ffffff'], params: { riseSpeed: 3, curl: 1.4, cupGlow: 0.4, haze: 0.4 },
    },
    cauldron: {
      about: 'A witch\'s brew: sickly green steam, a big mug and plenty of drifting specks.',
      colors: ['#a6ff3a', '#2e6a1a', '#d8ff7a', '#e8ffb0'], params: { spice: 36, cupSize: 1.5, curl: 1.4, haze: 1.6 },
    },
    tiny: {
      about: 'A small cup far off: one short ribbon, a few lights and a pinch of spice.',
      scale: 0.6, params: { ribbons: 1, bulbs: 2, spice: 3, height: 1.4 },
    },
    coldVapor: {
      about: 'Chilled mug: slow pale-blue cold vapor and frost mist curling off a frosted cup with no lights or spice.',
      colors: ['#a8e6ff', '#3a6e91', '#6ccfff', '#eefaff'],
      speed: 0.65,
      glow: 0.65,
      density: 1.4,
      params: { spice: 0, riseSpeed: 1, cupGlow: 0.2, height: 2.0, ribbons: 4, curl: 1.05, ribbonWidth: 1.15, haze: 2, cupSize: 1.2 },
      parts: {
        lights: { off: true },
        cupGlow: { off: true },
        haze: { offset: [0, -1.2], size: 1.6, colors: ['#c8f2ff', '#7ad4ff'] },
      },
    },
  },
  build(fx) {
    const k = Math.sqrt(fx.intensity);
    const S = fx.p.cupSize * 1.2;
    const H = fx.p.height;
    const n = Math.round(fx.p.ribbons);
    const turns = Math.round(fx.p.riseSpeed);
    const curl = fx.p.curl;
    const warm = fx.p.cupGlow;
    const bulbs = Math.round(fx.p.bulbs);
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    // Over light backdrops core turns deep; the steam's hot end is then its own colour.
    const hot: Role = fx.look.backdrop === 'light' ? 'primary' : 'core';

    // Everything stands on the drink's surface, which is where the game plays the effect.
    const mugAt: [number, number] = [0, -SURFACE * S];

    // ---- the mug, with a warm glow under and round it
    if (soft) {
      fx.shape(glow, {
        name: 'cupGlow', pos: [0, 0.1 * S], size: 1.9 * S * (0.7 + 0.3 * warm), color: 'accent', color2: 'secondary', glow: 1,
        alpha: (u) => Math.min(1, (0.2 + 0.18 * warm) * (0.85 + 0.15 * Math.sin(TAU * u * 2))), p: { power: 1.7 },
        close: { alpha: keys([0, 1], [0.5, 0]) },
      });
    }
    fx.shape(mug, {
      name: 'cup', pos: mugAt, size: S, color: 'secondary', color2: 'accent', color3: hot, glow: 0.5,
      p: { heat: (u) => Math.min(1, 0.35 * warm * (1 + 0.2 * Math.sin(TAU * u * 2))), wall: 0.1 },
      close: { size: keys([0, 1], [0.25, 1], [0.55, 0]) },
    });
    if (flat) {
      // A flat theme has no soft glow: the drink shows its warmth as a bright disc held in the rim.
      fx.shape(disc, {
        name: 'cupGlow', pos: [-0.14 * S, 0.02 * S], size: [0.36 * S, 0.1 * S], color: 'accent', color2: hot, glow: 0,
        alpha: (u) => (0.55 + 0.25 * Math.sin(TAU * 2 * u) > 0.3 ? 1 : 0), p: { radius: 0.8, hole: 0, bloom: 0 }, close: { size: keys([0, 1], [0.5, 0]) },
      });
    }

    // ---- ribbons of steam, climbing, curling and loosening. Each travels up once per trip; a trip is a part of the
    // period, so every ribbon is back where it began at the loop's end. A ribbon with zero length at both ends of its
    // trip leaves and arrives with nothing to see.
    const widthBase = 0.38 * fx.p.ribbonWidth * chunk ** 0.5;
    for (let i = 0; i < n; i += 1) {
      const side = i % 2 === 0 ? 1 : -1;
      const lane = (i - (n - 1) / 2) * 0.22 * S;
      const phase = i / n;
      const at = (u: number): number => -0.65 + 2.3 * fract(u * turns + phase);
      const path = (s: number, u: number): [number, number] => {
        const sway = curl * 0.32 * (0.25 + s) * Math.sin(TAU * (1.15 * s - u * turns + i * 0.37)) * side;
        return [lane + sway, 0.08 + H * s];
      };
      fx.ribbon({
        name: 'steam', path, head: (u) => clamp01(at(u)), tail: (u) => clamp01(at(u) - 0.65),
        width: (u) => widthBase * (0.7 + 0.3 * Math.sin(TAU * (u * turns + phase))), taper: (s) => 0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, Math.max(0, s))) ** 0.7,
        color: ['accent', 'primary', hot], alpha: flat ? 1 : 0.7, glow: 0.8, segments: 30,
        close: { size: keys([0, 1], [0.35, 0]), alpha: keys([0, 1], [0.35, 0]) },
      });
    }

    // ---- warm haze where the steam reaches the lights
    if (fx.p.haze > 0) {
      fx.sprites({
        name: 'haze', sprite: 'puff', rate: 1.6 * fx.p.haze * k, life: [1.4, 1.5], from: { shape: 'box', w: 1.2, h: 0.3, at: [0, H * 0.85] },
        dir: Math.PI / 2, spread: 0.6, speed: [0.12, 0.3], gravity: -0.25, drag: 0.4, size: [0.35 * (flat ? 0.6 : 1), 0.6 * (flat ? 0.6 : 1)],
        sizeOver: keys([0, 0.5], [0.4, 1], [1, 0]), alphaOver: pix ? undefined : fade(0.3, 0.6), alpha: 0.35, color: flat ? 'accent' : ['accent', 'secondary'], glow: 0.5,
        wobble: { amp: 0.1, freq: 0.5 }, close: { size: keys([0, 1], [0.35, 0]) },
      });
    }

    // ---- specks of spice caught in the steam, rising with it
    if (fx.p.spice > 0) {
      fx.sprites({
        name: 'spice', sprite: 'mote', rate: fx.p.spice * k, life: [1, 1.5], from: { shape: 'box', w: 0.6 * S, h: 0.1 },
        dir: Math.PI / 2, spread: 0.5, speed: [0.3 * H, 0.55 * H], gravity: -0.3, drag: 0.5, size: [0.045, 0.09], sizeOver: keys([0, 0.4], [0.2, 1], [0.8, 1], [1, 0]),
        alphaOver: pix ? undefined : fade(0.1, 0.4), color: ['gold', 'accent', 'core'], glow: 0.8, wobble: { amp: 0.12, freq: 0.8 }, close: { size: keys([0, 1], [0.35, 0]) },
      });
    }

    // ---- string lights above the stall, hung in a gentle sag; each catches the steam and warms
    for (let i = 0; i < bulbs; i += 1) {
      const t = bulbs === 1 ? 0.5 : i / (bulbs - 1);
      const pos: [number, number] = [(t - 0.5) * 2.8, H + 0.35 - 0.3 * Math.sin(Math.PI * t)];
      const ph = (i * 0.37) % 1;
      const lit = (u: number): number => 0.55 + 0.45 * Math.sin(TAU * (u * 2 + ph));
      fx.shape(disc, {
        name: 'lights', pos, size: (u) => (flat ? 0.14 * (1 + 0.2 * Math.sin(TAU * (u * 2 + ph))) : 0.34 * (0.8 + 0.3 * lit(u))), color: 'gold', color2: 'core', glow: 1,
        p: { radius: flat ? 0.8 : 0.34, hole: 0, bloom: 1.4 }, close: { size: keys([0, 1], [0.4, 0]) },
      });
    }
    fx.light({ name: 'cupGlow', pos: [0, 0.3], color: 'accent', intensity: (u) => 0.5 * warm * (0.85 + 0.15 * Math.sin(TAU * 2 * u)), radius: 2.5 * S + 1 });
    fx.sound('rise', { volume: 0.25, loop: true });
    void ease;
  },
});
