import { bump, defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { nacreFilm, nacreLight, nacreTablets } from '../../shapes/light-molluscs.ts';

type Params = 'layers' | 'tablet' | 'mortar' | 'corners' | 'drift' | 'passes' | 'bands' | 'shine' | 'glints';

/** One loop: 6 s is a whole number of frames in both stepped themes, and the slide and the light bands close on it. */
const PERIOD = 6;
/** Half-size of the quad in units; the window of tablets fills 0.9 of it. */
const Q = 1.7;

/** Both versions share one builder; `calm` is the reduced-motion one: the slice holds still and the light stays on one row. */
function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const n = fx.intensity;
  const shape = {
    layers: Math.round(fx.p.layers),
    wide: fx.p.tablet / Q,
    mortar: fx.p.mortar,
    chamfer: fx.p.corners,
    drift: calm ? 0 : Math.round(fx.p.drift),
    passes: calm ? 1 : Math.round(fx.p.passes),
    bands: Math.round(fx.p.bands),
    shine: fx.p.shine * (calm ? 0.1 : 1),
    hold: calm ? 1 : 0,
  };
  const shrink = { size: keys([0, 1], [0.7, 0]), alpha: keys([0, 1], [0.7, 0]) };

  // Soft themes get a pool of light under the slice; flat themes have no see-through paint, so none.
  if (!flat) {
    fx.shape(glow, {
      name: 'underglow', size: Q, color: 'secondary', color2: 'accent', glow: 1, alpha: 0.5, p: { radius: 1, power: 1.5 },
      close: { alpha: keys([0, 1], [0.6, 0]) },
    });
  }
  fx.shape(nacreTablets, { name: 'tablets', size: Q, color: 'primary', color2: 'secondary', color3: 'accent', close: shrink, p: shape });
  fx.shape(nacreFilm, { name: 'film', size: Q, color: 'core', color2: 'accent', glow: 0.5, close: shrink, p: shape });
  fx.shape(nacreLight, { name: 'light', size: Q, color: 'core', color2: 'primary', glow: 1, alpha: calm ? 0.2 : 0.55, close: shrink, p: shape });
  fx.sprites({
    name: 'glints', sprite: calm ? 'mote' : 'flare', rate: fx.p.glints * n, life: [0.6, 1.5],
    from: { shape: 'box', w: Q * 1.6, h: Q * 1.6 }, speed: 0, size: calm ? [0.04, 0.06] : [0.07, 0.16], sizeOver: bump(0.4), alphaOver: bump(0.4),
    spin: calm ? 0 : [-1.5, 1.5], color: ['core', 'accent'], glow: calm ? 0.4 : 1, close: { size: keys([0, 1], [0.4, 0]) },
  });
  fx.sound('sparkle', { volume: 0.2, loop: true });
}

export default defineEffect({
  id: 'light.molluscs',
  title: 'Nacre cutaway',
  category: 'light',
  kind: 'sweep',
  objects: [],
  use: 'A slice through the inside of a shell: staggered tablets like bricks, each seam held by a thin film, with light passing over each layer in turn. Play it as a panel or a window over a shell, armour or a gem, and stop it when the view closes.',
  find: {
    en: ['nacre', 'mother of pearl', 'shell', 'cutaway', 'bricks', 'brick wall', 'iridescent', 'pearl', 'armour layers', 'layered shell'],
    zh: ['珍珠母', '贝壳', '剖面', '砖墙', '虹彩', '珍珠', '层状'],
  },
  events: ['buff.defense', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: 0.8,
  attack: 0.5,
  extent: Q,
  source: 'molluscs/brick-wall-cutaway',
  params: {
    layers: { default: 5, min: 3, max: 8, about: 'Rows of tablets stacked in the slice. Rounded to a whole number.' },
    tablet: { default: 0.6, min: 0.3, max: 1.1, about: 'Width of one tablet in units: 0.3 a fine mosaic, 1.1 a few broad slabs.' },
    mortar: { default: 0.07, min: 0.03, max: 0.3, about: 'Thickness of the thin film between tablets, as a share of a row: 0.03 hairline seams, 0.3 broad joints.' },
    corners: { default: 0.2, min: 0, max: 0.45, about: 'How much each tablet\'s corners are cut: 0 plain rectangles, 0.45 almost octagons.' },
    drift: { default: 1, min: 0, max: 3, about: 'How far the slice drifts deeper each 6 s, in pairs of rows; 0 holds it still. Rounded to a whole number.' },
    passes: { default: 1, min: 1, max: 3, about: 'Times each band of light crosses the slice every 6 s. Rounded to a whole number.' },
    bands: { default: 2, min: 1, max: 3, about: 'Bands of light crossing at once. Rounded to a whole number.' },
    shine: { default: 1, min: 0.3, max: 1.5, about: 'How brightly a layer lights up as the light passes over it.' },
    glints: { default: 5, min: 0, max: 14, about: 'Glints starting on the tablets each second; 0 for none.' },
  },
  variants: {
    abalone: {
      about: 'Deep blue and green abalone, with many fine tablets and a slow slide.',
      colors: ['#1f8f9c', '#2d4fb3', '#7affc8', '#d6fff4'], params: { layers: 7, tablet: 0.4, drift: 1, bands: 1 },
    },
    pearl: {
      about: 'Pale rose pearl with broad slabs, thin seams and a gentle slow sheen.',
      colors: ['#f2d6e0', '#c9a6d6', '#a9e0f5', '#ffffff'], params: { layers: 4, tablet: 0.9, mortar: 0.05, corners: 0.3, shine: 0.7 },
    },
    fast: {
      about: 'Three bright bands sweeping over a quickly sliding slice, for a scan or a scrubbed seek.',
      params: { drift: 3, passes: 3, bands: 3, shine: 1.4, glints: 12 },
    },
    still: {
      about: 'A held cross-section with no slide, one band of light and no glints, for a diagram.',
      params: { drift: 0, bands: 1, glints: 0, mortar: 0.16 }, parts: { glints: { off: true } },
    },
    stainedGlassTiles: {
      about: 'A stained-glass pattern of gold and turquoise light drifts over fixed violet tiles.',
      colors: ['#a22567', '#203583', '#12e9cc', '#ffbc46'], speed: 0.28,
      params: { layers: 6, tablet: 0.52, mortar: 0.05, corners: 0.21, drift: 0, bands: 2, shine: 0.9, glints: 0 },
      parts: { film: { size: 0.76 }, underglow: { off: true }, light: { size: 0.76 } },
    },
    driftingWall: {
      about: 'A transparent layer of thin brick outlines drifts slowly down the wall.',
      colors: ['#718794', '#456072', '#486980', '#668ca0'], speed: 0.32,
      params: { layers: 8, tablet: 0.88, mortar: 0.065, corners: 0, drift: 1, bands: 1, shine: 0.3, glints: 0 },
      parts: { tablets: { off: true }, underglow: { off: true }, light: { off: true }, glints: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
