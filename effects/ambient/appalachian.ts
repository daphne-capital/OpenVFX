import { bump, defineEffect, ease, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { ridgeStack, valleyMist } from '../../shapes/ambient-appalachian.ts';

type Params =
  | 'hazeDensity' | 'ridgeCount' | 'fadeDistance' | 'relief' | 'rugged' | 'width' | 'height' | 'drift' | 'wisps' | 'sun' | 'valley';

/** Seconds of one cycle of the held view: the drifting haze bands cross a whole number of times, so the loop closes. */
const PERIOD = 6;

/**
 * Hazy blue ridges rolling away from a green slope. Each farther ridge is paler and bluer than the one before it, the
 * valley mist lies across the foot of the far ones, and the nearest slope keeps its full colour in front. Wisps of haze
 * climb off the forest. `calm` is the reduced-motion version: the same view with no drift and no wisps.
 *
 * Colours. The nearest slope is the main colour (`primary`), the ridges deepen from it through `secondary` to the pale
 * `core` of the farthest, the valley mist is `accent` under a `core` top, the wisps `core` and `accent`, the sun `core`.
 */
function ridges(fx: Fx<Params>, calm: boolean): void {
  const n = Math.max(2, Math.min(6, Math.round(fx.p.ridgeCount)));
  const W = fx.p.width / 2;
  const H = fx.p.height / 2;
  const drift = calm ? 0 : Math.round(fx.p.drift);
  const flat = fx.look.solid > 0;
  const haze = fx.p.hazeDensity;
  // The valley mist's top edge, in the shape's own height: higher with a higher `valley`.
  const level = -0.42 + 0.3 * fx.p.valley;
  // How the view sinks back into the ground when it ends: the crests drop out of sight, then the empty quad goes.
  const closing = flat
    ? { size: keys([0, 1], [0.8, 1], [0.92, 0]), p: { rise: keys([0, 1], [0.7, 0]) } }
    : { size: keys([0, 1], [0.8, 1], [0.92, 0]), alpha: keys([0, 1], [0.75, 1], [0.92, 0]), p: { rise: keys([0, 1], [0.7, 0]) } };
  const setting = flat
    ? { size: keys([0, 1], [0.55, 0]) }
    : { size: keys([0, 1], [0.55, 0]), alpha: keys([0, 1], [0.5, 0]) };
  const share = { count: n, haze, fade: fx.p.fadeDistance, relief: fx.p.relief, rugged: fx.p.rugged, drift };

  // The sun, low behind the farthest ridge: a soft glow in soft themes, a plain disc in flat ones.
  if (fx.p.sun > 0) {
    if (flat) {
      const sunCol = fx.recoloured('sun', true) ? 'primary' : 'core';
      fx.shape(disc, {
        name: 'sun', pos: [-0.35 * W, 0.74 * H], size: Math.min(W, H) * (0.14 + 0.18 * (fx.p.sun / 1.5)),
        color: sunCol, color2: sunCol, alpha: 1, glow: 0, p: { radius: 0.8, hole: -1 }, close: setting,
      });
    } else {
      const sunHalo = fx.recoloured('sun', true) ? 'primary' : 'accent';
      fx.shape(glow, {
        name: 'sun', pos: [-0.35 * W, 0.74 * H], size: Math.min(W, H) * 0.8, color: sunHalo, color2: 'core', alpha: Math.min(1, fx.p.sun * 0.7),
        glow: 1, p: { power: 1.3 }, close: setting,
      });
    }
  }

  // The far ridges, farthest first, paling with distance.
  fx.shape(ridgeStack, {
    name: 'ridges', size: [W, H], color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.18,
    p: { ...share, lo: 0, hi: n - 2, rise: 1 }, close: closing,
  });
  // The valley mist across their feet.
  fx.shape(valleyMist, {
    name: 'valley', size: [W, H], color: 'accent', color2: 'core', color3: 'core', glow: 0.35,
    p: { level, depth: 0.45, drift, rise: 1 }, close: closing,
  });
  // The nearest slope keeps its own colour.
  fx.shape(ridgeStack, {
    name: 'slope', size: [W, H], color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.1,
    p: { ...share, lo: n - 1, hi: n - 1, rise: 1 }, close: closing,
  });

  // Wisps of haze let go by the forest, climbing slowly. Their longest life divides the period.
  if (!calm && fx.p.wisps > 0) {
    const k = fx.p.wisps * Math.min(2, haze) * fx.intensity;
    if (flat) {
      fx.sprites({
        name: 'haze', sprite: 'mote', rate: 2.4 * k * (W / 4), life: [2, 3], from: { shape: 'box', w: W * 1.7, h: H * 0.5, at: [0, -0.3 * H] },
        dir: Math.PI / 2, spread: 0.6, speed: [0.1, 0.3], gravity: -0.12, size: [0.07, 0.12], sizeOver: bump(0.4),
        color: ['core', 'accent'], close: { size: keys([0, 1], [0.4, 0]) },
      });
    } else {
      fx.sprites({
        name: 'haze', sprite: 'puff', rate: 2.2 * k * (W / 4), life: [2, 3], from: { shape: 'box', w: W * 1.7, h: H * 0.5, at: [0, -0.3 * H] },
        dir: Math.PI / 2, spread: 0.8, speed: [0.1, 0.35], gravity: -0.15, size: [0.35, 0.7], sizeOver: ramp(0.7, 1.2, ease.outCubic),
        alpha: 0.3, alphaOver: bump(0.45), color: ['core', 'accent'], glow: 0.7, close: { size: keys([0, 1], [0.5, 0]) },
      });
    }
  }

  fx.sound('sweep', { loop: true, volume: 0.22, pitch: 0.5 });
}

export default defineEffect({
  id: 'ambient.appalachian',
  title: 'Appalachian ridges',
  category: 'ambient',
  kind: 'fog',
  objects: ['ridges', 'slope'],
  use: 'A landscape of old forested ridges receding into blue haze: play it at the centre of the scene behind the action and stop it when the view ends.',
  find: {
    en: ['mountain ridges', 'blue ridge', 'haze', 'appalachian', 'layered mountains', 'misty hills', 'atmospheric perspective', 'smoky mountains', 'valley fog', 'distant hills', 'landscape'],
    zh: ['山脊', '远山', '薄雾', '层叠山峦', '阿巴拉契亚', '蓝岭', '山谷雾', '山景'],
  },
  events: ['weather.fog', 'ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: 1.5,
  attack: 1.2,
  extent: 4,
  // The widest view, 16 units across.
  extentMax: 8,
  params: {
    hazeDensity: { default: 1, min: 0.2, max: 2, about: 'How much haze the forest releases: 0.2 a clear day, 2 a thick blue smoke that bleaches the far ridges.' },
    ridgeCount: { default: 5, min: 2, max: 6, about: 'How many ridges stand one behind another, the nearest slope included. Rounded to a whole number.' },
    fadeDistance: { default: 1, min: 0.4, max: 2, about: 'How quickly the ridges pale with distance: 0.4 only the farthest fades, 2 even the second slope is hazy.' },
    relief: { default: 1, min: 0.5, max: 1.6, about: 'How tall the ridges rise and fall: 0.5 gentle rolling hills, 1.6 steep peaks.' },
    rugged: { default: 1, min: 0.5, max: 2, about: 'How many bumps and shoulders each ridgeline has: 0.5 long smooth swells, 2 a busy broken crest.' },
    width: { default: 8, min: 5, max: 16, about: 'Width of the view in units; its height keeps to the height parameter.' },
    height: { default: 4, min: 2.5, max: 6.5, about: 'Height of the view in units, from the foot of the nearest slope to the sky above the far ridge.' },
    drift: { default: 1, min: -2, max: 2, about: 'Bands of extra haze crossing the ridges every 6 s; 0 holds them still, negative drifts the other way. Rounded to a whole number.' },
    wisps: { default: 1, min: 0, max: 3, about: 'How many wisps of haze climb off the forest; 0 for none.' },
    sun: { default: 0.8, min: 0, max: 1.5, about: 'Strength of the low sun glowing behind the farthest ridge; 0 for none.' },
    valley: { default: 1, min: 0.3, max: 1.6, about: 'How high the valley mist lies up the foot of the ridges: 0.3 a thin floor, 1.6 a bank that swallows the near ones.' },
  },
  variants: {
    blueRidge: {
      about: 'The classic view: a green near slope, ridges paling to blue and a gray-blue valley floor.',
      colors: ['#3f7d3a', '#6f94bd', '#8d9fb0', '#e2ecf6'],
    },
    dusk: {
      about: 'A warm evening: violet ridges lit orange at the far end, a low red sun and a thin mist.',
      colors: ['#4a2f5c', '#a4476a', '#e07a56', '#ffd9a0'], params: { hazeDensity: 0.7, sun: 1.4, wisps: 0.5 },
    },
    clear: {
      about: 'A crisp clear day: sharp dark ridges, steep and rugged, with almost no haze.',
      colors: ['#2f6b3a', '#4f7fa8', '#7fa9c8', '#d6e8f4'], params: { hazeDensity: 0.25, fadeDistance: 0.5, relief: 1.4, rugged: 1.4, wisps: 0.2 },
    },
    fogbound: {
      about: 'A fog-choked hollow: thick mist bleaching every ridge to a ghost of itself, with drifting wisps.',
      colors: ['#5a7a72', '#9db3b4', '#b9c4c8', '#eef2f2'], params: { hazeDensity: 2, fadeDistance: 1.6, valley: 1.5, wisps: 2.2, sun: 0.2 },
    },
    driftingPass: {
      about: 'A pale bank of fog drifts between two dark blue ridges.',
      colors: ['#102d40', '#244561', '#628b9b', '#f4ffff'],
      params: { ridgeCount: 2, hazeDensity: 0.5, relief: 1.45, valley: 1.55, drift: 1, wisps: 0.8, sun: 0, height: 5 },
      parts: { valley: { brightness: 1.35 } },
    },
    mini: {
      about: 'A small framed vista, a few ridges wide, for a menu backdrop or a window.',
      params: { width: 5, height: 3, ridgeCount: 3, wisps: 0.5 }, volume: 0.6,
    },
    darkCoastline: {
      about: 'Layered dark coastal headlands receding into night sea mist, with a dark foreground bluff and no sun.',
      colors: ['#091018', '#17283b', '#334e68', '#63829e'],
      glow: 0.12,
      params: {
        ridgeCount: 4, hazeDensity: 0.5, fadeDistance: 1.35, relief: 1.05, rugged: 0.65,
        width: 10, height: 3.6, valley: 0.75, drift: 1, wisps: 0, sun: 0,
      },
      parts: {
        slope: { brightness: 0.72 },
      },
    },
    dustWave: {
      about: 'A layered sandstone dust wave sweeping across rugged desert ridges.',
      colors: ['#4d2618', '#8f4c2c', '#dea35c', '#fce8c5'],
      speed: 1.5,
      intensity: 1.3,
      glow: 0.4,
      params: {
        ridgeCount: 4, hazeDensity: 1.85, fadeDistance: 0.9, relief: 1.45, rugged: 1.95,
        width: 10, height: 4.4, valley: 1.55, drift: 2, wisps: 3, sun: 0,
      },
      parts: {
        valley: { brightness: 1.2 },
        haze: { size: 1.25 },
      },
    },
    hilltopFog: {
      about: 'Thick pale fog rolling over dark hilltop silhouettes, hiding the crests in mist.',
      colors: ['#0c1218', '#1f2d38', '#8ea3b0', '#e4edf2'],
      intensity: 1.25,
      glow: 0.35,
      params: {
        ridgeCount: 3, hazeDensity: 2, fadeDistance: 1.8, relief: 1.35, rugged: 1.15,
        width: 9, height: 4.5, valley: 1.6, drift: 1, wisps: 3, sun: 0,
      },
      parts: {
        valley: { brightness: 1.35 },
        haze: { size: 1.45, brightness: 1.2 },
        slope: { brightness: 0.75 },
      },
    },
  },
  source: 'appalachian/ridge-blue-layers',
  build(fx) {
    ridges(fx, false);
  },
  reduced(fx) {
    ridges(fx, true);
  },
});
