import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import { oilSheen, panRim } from '../../shapes/ambient-oilpan.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

/** Seconds the whole play takes. A multiple of 1/3 s so the stepped themes land on whole drawings. */
const DURATION = 3.6;
/** Seconds the water drop takes to fall into the pan. */
const FALL = 0.45;
/** Seconds the pan takes to shrink away at the end. */
const LEAVE = 0.4;
/** The quad that holds the pan is this much wider than the pan's radius, so the wavering rim has room. */
const ROOM = 1.25;
const UP = Math.PI / 2;

export default defineEffect({
  id: 'ambient.kitchen',
  title: 'Oil shimmer in a pan',
  category: 'ambient',
  kind: 'shimmer',
  objects: ['rim'],
  use: 'A cook waits for the oil to get hot, then a drop of water lands: a pan scene, a cooking minigame or a recipe step. Play it centred on the pan; it ends by itself after the ripples settle.',
  find: {
    en: ['oil shimmer', 'hot oil', 'frying pan', 'pan', 'heat haze', 'water drop', 'ripples', 'cooking', 'kitchen', 'sizzle', 'heat shimmer', 'oil test'],
    zh: ['热油', '油温', '平底锅', '油面波纹', '热浪', '水滴', '厨房', '烹饪', '煎锅'],
  },
  events: ['water.splash'],
  timing: 'once',
  duration: DURATION,
  extent: 2.3,
  center: [0, 0.4],
  // A wider pan (radius 2) with a taller haze, and the drop and splash above it.
  extentMax: 3.4,
  params: {
    radius: { default: 1.2, min: 0.7, max: 2, about: 'Radius of the pan, in units; 1.2 suits a pan about the width of a character.' },
    heat: { default: 1, min: 0.3, max: 1.6, about: 'How bright and strong the wavering sheen gets before the drop lands.' },
    shimmer: { default: 1, min: 0.5, max: 2, about: 'Width of the sheen bands: 0.5 many thin ones, 2 a few broad ones.' },
    calm: { default: 0.5, min: 0, max: 1, about: 'How still the surface stays: 0 a restless wobble and a bending rim, 1 nearly flat.' },
    dropAt: { default: 1.8, min: 1.2, max: 2.2, about: 'Seconds the oil warms before the water drop lands.' },
    ripples: { default: 3, min: 1, max: 5, about: 'Rings that spread from where the drop lands. Rounded to a whole number.' },
    haze: { default: 1, min: 0.3, max: 2, about: 'How much heat haze rises off the pan, and how far it bends the far rim.' },
    splash: { default: 14, min: 4, max: 36, about: 'Droplets of oil flicked up when the water lands.' },
    dropSize: { default: 1, min: 0.6, max: 1.8, about: 'Size of the falling water drop.' },
  },
  variants: {
    scorching: {
      about: 'Smoking hot oil: orange and white sheen, a restless surface and thick haze.',
      colors: ['#ff6a1a', '#ffb52e', '#fff0b8'], params: { heat: 1.6, calm: 0.1, haze: 1.9, splash: 28, dropAt: 1.4 },
    },
    butter: {
      about: 'Melting butter: pale cream colours, a calm surface, light haze and a small splash.',
      colors: ['#ffe9a3', '#f2c75c', '#fff8dc'], params: { heat: 0.5, calm: 0.9, haze: 0.4, splash: 5, ripples: 2, shimmer: 1.7 },
    },
    wok: {
      about: 'A wide wok: a big pan with many ripples and a big spray when the water hits.',
      params: { radius: 1.9, ripples: 5, splash: 34, shimmer: 0.7, dropSize: 1.5 },
    },
    quiet: {
      about: 'A patient simmer: no haze, a flat surface and a single soft ring, for a calm kitchen.',
      params: { calm: 1, ripples: 1, splash: 4, heat: 0.6 }, parts: { haze: { off: true }, glints: { off: true } },
    },
    moltenQuench: {
      about: 'A glowing molten drop falls into still blue water: orange rings spread and thick white steam rises.',
      colors: ['#1f6fb5', '#6fc3e8', '#ff7a1a'], params: { heat: 0.4, calm: 0.9, haze: 2, splash: 22, ripples: 4, dropSize: 1.6, dropAt: 1.4 },
    },
  },
  build(fx) {
    const R = fx.p.radius;
    const Q = ROOM * R;
    const n = fx.intensity;
    const D = DURATION;
    const dropAt = fx.p.dropAt;
    const heat = fx.p.heat;
    const calm = fx.p.calm;
    const wild = 1 - calm;
    // Flat themes have no see-through paint: rings thin away and everything shrinks away instead of fading.
    const flat = fx.look.solid > 0;
    const soft = fx.look.edge > 0.2;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const nRipples = Math.max(1, Math.round(fx.p.ripples));

    // The pan comes up at the start and closes up at the end, solid in every theme.
    const present = (u: number): number => {
      const s = u * D;
      const grow = s < 0.3 ? 0.4 + 0.6 * ease.outBack(s / 0.3) : 1;
      const out = s > D - LEAVE - 0.08 ? 1 - ease.in(Math.min(1, (s - (D - LEAVE - 0.08)) / LEAVE)) : 1;
      return grow * out;
    };
    // The heat builds slowly toward the drop, then the oil settles back to a milder sheen.
    const warmth = (u: number): number => {
      const s = u * D;
      if (s < dropAt) return heat * (0.08 + 0.92 * ease.inOut(s / dropAt));
      return heat * (1 - 0.55 * ease.out(Math.min(1, (s - dropAt) / 0.9)));
    };
    // The far rim bends more and more as the heat builds, until the drop lands.
    const bending = (u: number): number => {
      const s = u * D;
      const k = s < dropAt ? ease.in(s / dropAt) : 1 - ease.out(Math.min(1, (s - dropAt) / 0.7));
      return fx.p.haze * (0.15 + 0.85 * wild) * k * 1.3;
    };

    // ---- the pan and its oil, on the floor

    fx.shape(panRim, {
      name: 'rim', space: 'ground', size: (u) => Q * present(u), color: 'secondary', color2: 'core', glow: 0.3,
      p: { radius: 0.8, width: Math.max(0.09 * chunk, pix ? 0.1 / Q : 0), haze: bending },
    });
    fx.shape(oilSheen, {
      name: 'oil', space: 'ground', size: (u) => Q * present(u), color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.5,
      p: {
        radius: 0.74, heat: warmth, wobble: 0.15 + 0.85 * wild, freq: 4.5 / fx.p.shimmer, flow: 0.25 + 0.5 * heat * 0.5,
        front: (u) => (u * D < dropAt ? -1 : (u * D - dropAt) * 0.85), crest: 0.07 * Math.sqrt(chunk),
      },
    });

    // ---- little glints of heat on the oil as it warms

    fx.sprites({
      name: 'glints', sprite: 'mote', at: 0.5, dur: dropAt - 0.3, space: 'ground', rate: 7 * heat * n, life: [0.25, 0.5],
      from: { shape: 'disc', r: 0.8 * R }, speed: 0, size: [0.05, 0.09], sizeOver: keys([0, 0], [0.3, 1], [1, 0]),
      color: ['core', 'primary'], glow: 1,
    });

    // ---- heat haze rising off the pan, thickest just before the drop, and a hiss of steam as it lands

    fx.sprites({
      name: 'haze', sprite: flat ? 'mote' : 'puff', at: 0.5, dur: dropAt - 0.3, rate: 7 * fx.p.haze * n, life: [0.9, 1.3],
      from: { shape: 'box', w: 1.4 * R, h: 0.15 * R, at: [0, 0.85 * R] }, dir: UP, spread: 0.3, speed: [0.15, 0.4], gravity: -0.5, drag: 0.4,
      size: flat ? [0.07, 0.12] : [0.28, 0.5], sizeOver: flat ? keys([0, 0.4], [0.5, 1], [1, 0]) : keys([0, 0.3], [0.4, 1], [1, 0.6]), alpha: 0.7, alphaOver: pix ? undefined : fade(0.25, 0.6),
      wobble: { amp: 0.04 + 0.16 * wild, freq: 1.4 }, color: ['secondary', 'core'], glow: 0.4,
    });
    fx.sprites({
      name: 'haze', sprite: flat ? 'mote' : 'puff', at: dropAt, count: 6 * fx.p.haze * n, emit: 0.1, life: [0.6, 1],
      from: { shape: 'disc', r: 0.4 * R }, dir: UP, spread: 0.9, speed: [0.5, 1.2], gravity: -0.6, drag: 0.8,
      size: flat ? [0.07, 0.13] : [0.3, 0.5], sizeOver: keys([0, 0.4], [0.35, 1], [1, 0]), alpha: 0.7, alphaOver: pix ? undefined : fade(0.1, 0.5),
      color: ['core', 'secondary'], glow: 0.3,
    });

    // ---- the water drop: a shape on its own path, so wind and lift never push it off the pan

    fx.shape(disc, {
      name: 'drop', at: dropAt - FALL, dur: FALL, pos: (u) => [0, 2.2 * (1 - u * u)],
      size: (u) => 0.26 * fx.p.dropSize * (u < 0.9 ? 1 : 1 - 0.7 * ((u - 0.9) / 0.1)), color: 'accent', color2: 'core', glow: 0.6,
      p: { radius: 0.8, hole: 0 },
    });

    // ---- the moment it lands: rings spread from the centre, droplets of oil leap up

    for (let i = 0; i < nRipples; i += 1) {
      const t0 = dropAt + 0.02 + i * 0.12;
      if (flat) {
        fx.shape(solidRing, {
          name: 'ripples', at: t0, dur: 0.9, space: 'ground', size: Q, color: 'accent', color2: 'core', color3: 'primary', glow: 0,
          p: { radius: ramp(0.06, 0.74, ease.outCubic), width: keys([0, 0.08 * chunk], [0.6, 0.05 * chunk], [1, 0]) },
        });
      } else {
        fx.shape(ring, {
          name: 'ripples', at: t0, dur: 0.9, space: 'ground', size: Q, color: 'accent', color2: 'core', color3: 'primary', glow: soft ? 0.7 : 0.3,
          alpha: (u) => (1 - u) * (1 - 0.12 * i), p: { radius: ramp(0.06, 0.74, ease.outCubic), width: ramp(0.07, 0.015, ease.out), bloom: 0.5 },
        });
      }
    }
    fx.sprites({
      name: 'splash', sprite: 'mote', at: dropAt, count: fx.p.splash * n, emit: 0.05, life: [0.45, 0.85],
      from: { shape: 'disc', r: 0.15 * R }, dir: UP, spread: 1.4, speed: [2.2, 5], gravity: 7.5, drag: 0.1,
      size: [0.05, 0.1], sizeOver: pix ? fall(0.6) : keys([0, 1], [0.6, 0.9], [1, 0.1]), alphaOver: pix ? undefined : fade(0.02, 0.3),
      color: ['core', 'primary', 'secondary'], glow: 0.8,
    });

    // ---- a warm light over the pan, brightening as the heat builds and flaring as the water lands

    fx.light({
      name: 'light', pos: [0, 0.5], color: 'primary', radius: 2.6 * R + 0.8,
      intensity: (u) => {
        const s = u * D;
        const flare = Math.max(0, 1 - Math.abs(s - dropAt - 0.1) / 0.35);
        return (0.15 + 0.7 * warmth(u) / Math.max(heat, 0.3)) * (s > D - LEAVE - 0.08 ? Math.max(0, 1 - (s - (D - LEAVE - 0.08)) / LEAVE) : 1) + 0.6 * flare;
      },
    });

    fx.sound('rise', { at: 0.3, volume: 0.3 });
    fx.sound('pop', { at: dropAt, volume: 0.8 });
  },
});
