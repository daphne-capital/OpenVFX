import { TAU, defineEffect, fade, keys } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { slatLight } from '../../shapes/ambient-slats.ts';
import { glow } from '../../shapes/basic.ts';

/** One slow sweep of passing headlights. 6 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 6;
const RELEASE = 0.6;

export default defineEffect({
  id: 'ambient.noir',
  title: 'Blind light',
  category: 'ambient',
  use: 'Evening light falls through half-open blinds in a dim room: play it over a character, a desk or a wall while the scene lasts, and stop it when the mood breaks.',
  find: {
    en: ['venetian blinds', 'blind light', 'slat shadows', 'noir', 'detective office', 'window blinds light', 'light bars', 'film noir mood', 'passing car light'],
    zh: ['百叶窗光影', '黑色电影', '侦探办公室', '窗帘光影', '光条', '路过车灯'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.5,
  extent: 2.8,
  extentMax: 4.6,
  params: {
    slats: { default: 7, min: 4, max: 12, about: 'Bars of light across the height of the patch: few is wide blinds, many is fine ones.' },
    slatWidth: { default: 0.45, min: 0.2, max: 0.75, about: 'Share of each step that is the shadow of a slat: low is mostly light, high is nearly shut.' },
    drift: { default: 0.15, min: -1.5, max: 1.5, about: 'How fast the bars slide, in bars a second; negative slides them the other way, 0 holds them still.' },
    tilt: { default: 0.1, min: -0.35, max: 0.35, about: 'How far the blinds hang crooked, in radians; 0 is level.' },
    spread: { default: 1, min: 0.6, max: 1.6, about: 'Width of the patch of light, as a share of the usual width.' },
    glare: { default: 0.6, min: 0, max: 1.2, about: 'How bright the passing headlights make the bars as they sweep across; 0 for none.' },
    haze: { default: 1, min: 0.3, max: 2, about: 'How strongly the dusty air round the patch glows.' },
    dust: { default: 14, min: 0, max: 40, about: 'Specks of dust turning in the light; 0 for none.' },
  },
  variants: {
    neon: {
      about: 'Light from a sign across the street: crooked, bold pink bars with slow dust.',
      colors: ['#ff2d95', '#7a00ff', '#4fe8ff'], params: { slats: 5, slatWidth: 0.35, tilt: 0.25, drift: 0.3, glare: 0.9 },
    },
    dawn: {
      about: 'Early sun through nearly open blinds: wide pale bars, a strong haze and lots of dust.',
      colors: ['#ffe6a8', '#ffb86b', '#fff6d6'], params: { slats: 5, slatWidth: 0.25, haze: 1.7, dust: 34, glare: 0, drift: 0.04 },
    },
    shut: {
      about: 'Blinds almost closed: thin fine bars of cold light that crawl past quickly.',
      colors: ['#bcd8ff', '#6f8fe8', '#eef5ff'], params: { slats: 12, slatWidth: 0.7, drift: 0.8, spread: 0.8, haze: 0.5 },
    },
    jail: {
      about: 'A still, heavy cell window: broad level bars that never move and no dust.',
      params: { slats: 4, slatWidth: 0.55, drift: 0, tilt: 0, glare: 0.3, dust: 0 }, parts: { dust: { off: true } },
    },
  },
  build(fx) {
    const k = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const hot: Role = fx.look.backdrop === 'light' ? 'gold' : 'core';
    // Unrecoloured, the light is the warm gold of a streetlamp; given colours each part takes its own role.
    const own = (part: string, role: Role): Role => (fx.recoloured(part) ? role : 'gold');
    const spread = fx.p.spread;
    const hw = 2.1 * spread;
    const hh = 1.65;

    // ---- the light on the wall, cut into bars. The bars slide steadily (`drift`) and rock a little once a period,
    // while the headlights cross it from one side to the other.
    fx.shape(slatLight, {
      name: 'slats', size: [hw, hh], color: own('slats', 'primary'), color2: own('slats', 'secondary'), color3: fx.recoloured('slats') ? 'accent' : hot, glow: 0.8,
            p: {
        slats: fx.p.slats, bar: 1 - fx.p.slatWidth, drift: fx.p.drift, tilt: fx.p.tilt, glare: fx.p.glare, width: 0.85, soft: 1,
        shift: (u) => 0.3 * Math.sin(TAU * u),
        glareAt: (u) => -1.7 + 3.4 * u,
      },
      close: { size: keys([0, 1], [0.75, 0]), alpha: keys([0, 1], [0.7, 0]), p: { bar: keys([0, 1], [0.7, 0], [1, 0]) } },
    });

    // ---- dusty air round it, brighter as the headlights pass (soft themes only: flat ones have no glow)
    if (soft) {
      fx.shape(glow, {
        name: 'haze', size: [hw * 1.25, hh * 1.3], color: own('haze', 'secondary'), color2: hot, glow: 1,
        alpha: (u) => 0.2 * fx.p.haze * (1 + 0.8 * Math.exp(-(((u - 0.5) / 0.15) ** 2))), p: { power: 1.8 },
      });
    }

    // ---- specks turning in the light
    fx.sprites({
      name: 'dust', sprite: 'mote', rate: fx.p.dust * k * (soft ? 1 : 0.5), life: [2, PERIOD],
      from: { shape: 'box', w: hw * 1.6, h: hh * 1.5 }, dir: Math.PI / 2, spread: 3, speed: [0.02, 0.12], gravity: -0.02, drag: 0.2,
      size: [0.035, 0.07], sizeOver: keys([0, 0], [0.15, 1], [0.8, 0.9], [1, 0]), alphaOver: fade(0.2, 0.3),
      wobble: { amp: 0.08, freq: 0.5 }, color: own('dust', 'accent'), glow: 1, close: { size: keys([0, 1], [0.4, 0]) },
    });

    fx.light({
      name: 'haze', color: own('haze', 'secondary'), radius: hw * 2.2, pos: [0, 0],
      intensity: (u) => 0.35 + 0.35 * Math.exp(-(((u - 0.5) / 0.15) ** 2)),
    });

    fx.sound('rise', { volume: 0.15 });
  },
});
