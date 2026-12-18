import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { dune } from '../../shapes/earth-deserts.ts';

type Param = 'crestSpeed' | 'slipHeight' | 'grainSize' | 'width' | 'spill' | 'hops' | 'haze' | 'ripples';

// Three seconds: a whole number of drawings in the stepped themes, and every stream below lives for a time that divides it.
const PERIOD = 3;
// The quad is a little wider than the dune, which stands on the line at 40% of the quad's half-size below its middle.
const PAD = 1.15;
const BASE = -0.4;

/**
 * Both versions share one builder. `calm` is the reduced-motion one: the same dune with its ripples still and a thin
 * trickle over the crest, with no hopping grains and no haze.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const { crestSpeed, slipHeight: H, grainSize, width: W, spill, hops, haze, ripples } = fx.p;
  const k = fx.intensity;
  const S = W * PAD;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  // Dune geometry in effect units: the origin is the middle of the ground line, the crest stands left of the middle.
  const x0 = -W;
  const cx = 0.2 * W;
  const slipW = 0.75 * H;
  /** The surface's height at x, the same profile the shape draws. */
  const top = (x: number): number => {
    if (x <= x0) return 0;
    if (x <= cx) return H * ((x - x0) / (cx - x0)) ** 1.6;
    return H * Math.max(0, 1 - (x - cx) / slipW) ** 1.25;
  };
  const rippleCycles = calm ? 0 : Math.round(crestSpeed * 3);

  fx.shape(dune, {
    name: 'dune', pos: [0, -BASE * S], size: S, color: 'primary', color2: 'secondary', color3: 'accent',
    alpha: 1, glow: 0, close: { size: ramp(1, 0.02, ease.in) },
    p: { x0: x0 / S, crest: cx / S, slip: slipW / S, height: H / S, base: BASE, ripples, scroll: (u: number) => rippleCycles * u },
  });

  // A glint sweeps up the windward slope to the crest, once a second, as the sun catches each ripple in turn.
  const reach = (s: number): [number, number] => {
    const x = x0 * 0.55 + s * (cx - x0 * 0.55);
    return [x, top(x) + 0.05];
  };
  fx.ribbon({
    name: 'glint', dur: PERIOD / 3, path: (s) => reach(s), width: keys([0, 0.14], [1, 0.03]), color: ['accent', 'core'],
    head: ramp(0.05, 1, ease.out), tail: ramp(0, 0.85, ease.out), alpha: keys([0, 1], [0.8, 1], [1, 0.6]), glow: 0.5,
    taper: (s) => Math.sin(Math.PI * Math.min(1, s * 1.1)) ** 0.6,
  });

  // Grains hopping up the windward side: a short, low hop each, thrown up the slope by the wind.
  if (!calm) {
    fx.sprites({
      name: 'grains', sprite: 'mote', rate: hops * k, life: [0.25, 0.5], from: { shape: 'line', from: [x0 * 0.6, top(x0 * 0.6) - 0.1], to: [cx - 0.15, top(cx - 0.15) - 0.1] },
      dir: 0.9, spread: 0.6, speed: [1.2 * crestSpeed + 0.4, 2.4 * crestSpeed + 0.8], gravity: 8,
      size: [0.05 * grainSize, 0.1 * grainSize], sizeOver: pix ? keys([0, 1], [0.8, 1], [1, 0]) : ramp(1, 0.4),
      color: ['primary', 'accent', 'core'], glow: 0.3, close: { size: keys([0, 1], [0.35, 0]) },
    });
  }
  // The cascade: grains tipped over the crest roll down the slip face in thin streams.
  const cascadeDur = Math.sqrt((2 * H) / 10);
  fx.sprites({
    name: 'cascade', sprite: 'mote', rate: spill * k * (calm ? 0.5 : 1), life: [Math.max(0.2, 0.85 * cascadeDur), Math.max(0.3, 1.15 * cascadeDur)],
    from: { shape: 'point', at: [cx, H] }, dir: 0.15, spread: 0.45, speed: [0.5, 1.1], gravity: 10, drag: 0.5,
    size: [0.06 * grainSize, 0.11 * grainSize], sizeOver: pix ? keys([0, 1], [0.8, 1], [1, 0]) : ramp(1, 0.5),
    color: ['accent', 'primary', 'secondary'], glow: 0.2, close: { size: keys([0, 1], [0.35, 0]) },
  });
  // Fine dust lifted off the crest and carried down the wind.
  if (!calm) {
    fx.sprites({
      name: 'haze', sprite: 'puff', rate: haze * k, life: [0.75, 1.5], from: { shape: 'line', from: [cx - 0.2, H], to: [cx + 0.1, H] },
      dir: 0.1, spread: 0.5, speed: [0.6, 1.4], gravity: -0.3, drag: 0.4,
      size: [0.18, 0.34], sizeOver: pix ? keys([0, 0.7], [0.4, 1], [1, 0]) : keys([0, 0.6], [0.5, 1.2], [1, 1.5]),
      alphaOver: flat ? undefined : fade(0.2, 0.7), alpha: 0.5, color: ['core', 'accent'], glow: 0.3, close: { size: ramp(1, 0) },
    });
  }
  fx.light({ name: 'light', color: 'primary', intensity: (u: number) => 0.7 + 0.1 * Math.sin(u * 6.283185307179586), radius: W * 1.4, pos: [0, H * 1.2], close: { alpha: ramp(1, 0) } });
  fx.sound('whoosh', { loop: true, volume: 0.2, pitch: 0.5 });
}

export default defineEffect({
  id: 'earth.deserts',
  title: 'Migrating dune',
  category: 'earth',
  kind: 'grains',
  objects: ['dune'],
  use: 'A desert dune on the move: wind-rippled sand climbs the long windward slope, grains hop up it and spill over the crest down the slip face. Place it at the middle of the dune\'s foot; the wind blows toward +x.',
  find: {
    en: ['desert', 'sand dune', 'dune', 'sand storm', 'sand', 'barchan', 'desert wind', 'migrating dune'],
    zh: ['沙漠', '沙丘', '流沙', '风沙', '新月形沙丘', '沙粒'],
  },
  events: ['weather.storm'],
  timing: 'sustained',
  duration: PERIOD,
  release: 0.8,
  attack: 0.5,
  extent: 2.6,
  extentMax: 5,
  center: [0, 1],
  elemental: true,
  params: {
    crestSpeed: { default: 1, min: 0.3, max: 2, about: 'How fast the dune creeps: how quickly ripples slide up the windward side and how hard grains are blown.' },
    slipHeight: { default: 1.2, min: 0.5, max: 1.6, about: 'Height of the crest, and so of the slip face, in units.' },
    grainSize: { default: 1, min: 0.6, max: 2, about: 'Size of the grains: 0.6 fine silt, 2 coarse gravel.' },
    width: { default: 2, min: 1.5, max: 3.2, about: 'Half the dune\'s length, in units.' },
    spill: { default: 22, min: 4, max: 50, about: 'Grains tipping over the crest per second.' },
    hops: { default: 14, min: 0, max: 40, about: 'Grains hopping up the windward side per second; 0 for none.' },
    haze: { default: 3, min: 0, max: 10, about: 'Puffs of fine dust blown off the crest per second; 0 for none.' },
    ripples: { default: 8, min: 4, max: 16, about: 'How many wind ripples line the windward slope.' },
  },
  variants: {
    red: { about: 'Red desert sand with a harsh, bright crest.', colors: ['#d9622b', '#6e2a14', '#ffd27a'] },
    white: { about: 'Gypsum white sand: a pale, cool dune with fine grains.', colors: ['#f4f1e8', '#9aa4b8', '#ffffff'], params: { grainSize: 0.7, haze: 6 } },
    storm: { about: 'A sandstorm: fast, with big wind-blown grains and thick dust.', speed: 1.3, params: { crestSpeed: 1.8, hops: 36, haze: 9, spill: 44 } },
    mini: { about: 'A small tan dune: short and low, with a thin trickle.', colors: ['#c9a05a', '#6b4a22', '#fff0b8'], params: { width: 1.7, slipHeight: 0.8, spill: 8, hops: 6 } },
    grainStorm: {
      about: 'Bands of windblown sand shift through a low cloud of dust.',
      colors: ['#ba8149', '#75472e', '#ffe3a0'],
      speed: 1.35, density: 3, intensity: 2, glow: 0.2,
      params: { width: 3.2, slipHeight: 1.1, crestSpeed: 2, grainSize: 1, hops: 40, spill: 50, haze: 10 },
      parts: {
        dune: { off: true }, glint: { off: true }, light: { off: true },
        grains: { offset: [-0.15, -0.1], size: 1.25 },
        cascade: { rotation: 1.3, stretch: [1, 2.8], offset: [1.35, -0.6], size: 0.45, alpha: 0.38 },
        haze: { colors: ['#99683e', '#ddb77d'], stretch: [3, 2.4], offset: [-3.45, -1.8], alpha: 0.28 },
      },
    },
    sunStreaks: {
      about: 'A smooth desert ridge swept by bright golden light streaks along its slope and crest.',
      colors: ['#d69952', '#522c14', '#fff6cc'],
      glow: 1.8,
      params: { width: 2.8, slipHeight: 1.0, ripples: 4, crestSpeed: 0.3, hops: 0, haze: 10 },
      parts: {
        dune: { colors: ['#d69952', '#522c14', '#ffe094'] },
        glint: { colors: ['#ffe699', '#ffffff'], offset: [0, -0.2], speed: 1.5, blend: 'add' },
        haze: { colors: ['#ffdf7d', '#ffffff'], stretch: [1.85, 0.32], rotation: 0.3, offset: [-1.85, -0.52], alpha: 1, blend: 'add' },
        cascade: { off: true },
      },
    },
    rollingSand: {
      about: 'Wind rolls close bands of golden sand up a low ridge, lifting fine grains along the way.',
      colors: ['#a75b1b', '#46210d', '#fff6ca'],
      glow: 0.1,
      params: { width: 3.1, slipHeight: 1, ripples: 11, crestSpeed: 1.35, grainSize: 0.7, hops: 15, haze: 0 },
      parts: {
        dune: { offset: [0.8, 0] }, grains: { offset: [0.8, 0] },
        glint: { off: true }, cascade: { off: true }, light: { off: true },
      },
    },
    tidalRipples: {
      about: 'A gentle current shifts sand ridges across a shallow seabed and lifts fine silt over the crest.',
      colors: ['#c9ba88', '#006888', '#9efffa'],
      speed: 0.7, glow: 0.9,
      params: { width: 2.75, slipHeight: 1.15, ripples: 9, crestSpeed: 1, grainSize: 0.8, hops: 16, spill: 16, haze: 9 },
      parts: {
        glint: { colors: ['#62d6da', '#e0fff7'], offset: [0, -0.15] },
        haze: { colors: ['#28c5db', '#7ff7fa'], stretch: [2.4, 0.75], rotation: 0.35, offset: [-1.8, -1.02], alpha: 0.6 },
        light: { colors: ['#39bacc'] },
      },
    },
  },
  source: 'deserts/crest-migration',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
