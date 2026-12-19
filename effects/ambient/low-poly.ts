import { defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { facetRange } from '../../shapes/ambient-low-poly.ts';

type Param = 'sunAngle' | 'facets' | 'ridgeHeight' | 'duty' | 'shade' | 'farRange' | 'sun' | 'glints';

/** One sweep of the light across the range. A whole number of seconds is a whole number of drawings in stepped themes. */
const PERIOD = 3;
/** Half the width of the range, in units, and the height of its quad. */
const HALF = 4.2;
const TALL = 1.7;

export default defineEffect({
  id: 'ambient.low-poly',
  title: 'Ridge shadow sweep',
  category: 'ambient',
  kind: 'sweep',
  objects: ['farRange', 'nearRange'],
  use: 'A faceted mountain range behind the action: low sun crosses it and each triangle flips from shadow to gold. Play it along the ground line; stop it when the scene changes.',
  find: {
    en: ['low poly', 'mountains', 'ridge', 'shadow sweep', 'sunrise', 'faceted terrain', 'stylized landscape', 'sun shadow', 'golden hour', 'polygon hills'],
    zh: ['低多边形', '山脉', '山脊', '阴影扫过', '日出', '棱面地形', '风格化风景'],
  },
  events: ['objective'],
  source: 'low-poly/ridge-shadow-sweep',
  timing: 'sustained',
  duration: PERIOD,
  release: 0.6,
  attack: 0.4,
  // The range is 8.4 units wide and sits on the origin's line; the square holds its width.
  extent: 4.5,
  center: [0, 1.8],
  params: {
    sunAngle: { default: 0.5, min: 0, max: 1.1, about: 'How steeply the edge of the shadow marches down the slopes: 0 sweeps level across the range, 1.1 runs steeply down it.' },
    facets: { default: 9, min: 4, max: 16, about: 'How many peaks, so how many triangles the range is cut into. Rounded to a whole number.' },
    ridgeHeight: { default: 0.75, min: 0.35, max: 1, about: 'How tall the ridges stand against the sky, as a share of the full height.' },
    duty: { default: 0.6, min: 0.3, max: 0.85, about: 'How long each face stays in the light before it falls into shadow again, as a share of the sweep.' },
    shade: { default: 0.5, min: 0, max: 1, about: 'How much the flat faces differ in brightness from one another: 0 is one flat tone, 1 is a rough, varied cut.' },
    farRange: { default: 0.7, min: 0, max: 1, about: 'How strong the paler range behind the near one is; 0 for none.' },
    sun: { default: 1, min: 0, max: 1.6, about: 'Size of the low sun that crosses the sky ahead of the light; 0 for none.' },
    glints: { default: 6, min: 0, max: 20, about: 'Sparkles per second that wink on the lit faces; 0 for none.' },
  },
  variants: {
    dusk: {
      about: 'A violet and rose dusk: a deeper range, a bigger low sun and a slow, steep sweep.',
      colors: ['#ff8a5c', '#5a2d82', '#ff5fa2', '#ffd9a0'], params: { sunAngle: 1, sun: 1.5, duty: 0.7, farRange: 1 }, speed: 0.8,
    },
    crisp: {
      about: 'A coarse, hard-cut range of few big triangles, level light and no glints, for a clean stylised look.',
      params: { facets: 5, shade: 0.2, sunAngle: 0.15, glints: 0 }, parts: { glints: { off: true } },
    },
    alpine: {
      about: 'Many sharp snowy peaks in cold light, tall and densely cut, with a bright sky glint.',
      colors: ['#e8f4ff', '#2f4f8f', '#9bd0ff', '#ffffff'], params: { facets: 15, ridgeHeight: 1, shade: 0.9, glints: 14 },
    },
    mesa: {
      about: 'A low, wide red desert: few flat ridges and a long, slow band of gold light with no far range.',
      colors: ['#e9a24a', '#7a2f1c', '#ffcf7d', '#fff0c8'], params: { facets: 6, ridgeHeight: 0.4, duty: 0.8, farRange: 0, sunAngle: 0.2 },
    },
    boneRidges: {
      about: 'Jagged sun-bleached desert bone ridges in chalky ivory and dusty sand shadows under a harsh desert sun.',
      colors: ['#f7f0e1', '#8d7356', '#dfd0b8', '#fff4d2'], params: { facets: 11, ridgeHeight: 0.88, duty: 0.82, shade: 0.85, farRange: 0.65, sun: 1.2, sunAngle: 0.25, glints: 2 }, speed: 0.85,
    },
    dirtRidgeShadows: {
      about: 'Sharpening dark shadows sweeping across earthy dirt ridges in high-contrast brown and ochre tones.',
      colors: ['#c8925a', '#2b1a10', '#8c5832', '#e8cfa8'], params: { facets: 10, ridgeHeight: 0.58, duty: 0.42, shade: 0.95, farRange: 0.5, sun: 0, sunAngle: 0.9, glints: 0 }, parts: { glints: { off: true } }, speed: 0.9,
    },
    lunarTerminator: {
      about: 'A charcoal shadow sweeps across low silver lunar ridges under a sunless sky.',
      colors: ['#d8d9d7', '#595f6e', '#91959e', '#faf9f5'], speed: 0.55,
      params: { facets: 14, ridgeHeight: 0.54, sunAngle: 0.23, duty: 0.72, shade: 0.52, farRange: 0, sun: 0, glints: 0 },
    },
  },
  build(fx) {
    const P = fx.p;
    const k = fx.intensity;
    const sun = P.sun;
    const flat = fx.look.solid > 0;
    // The range rises as the effect starts and sinks as it ends: its height is scaled by `close`, so it shrinks shut
    // and leaves no faint ghost in a flat theme.
    const sink = { p: { height: keys([0, 1], [1, 0]) }, size: keys([0, 1], [0.7, 1], [0.97, 0]) };
    const range = (name: string, facets: number, height: number, shift: number, lit: 'gold' | 'accent') => ({
      name, space: 'view' as const, pos: [0, TALL] as [number, number], size: [HALF, TALL] as [number, number], color: lit, color2: 'secondary' as const,
      color3: lit === 'gold' ? ('accent' as const) : ('primary' as const), alpha: 1, glow: 0,
      p: { facets, height, angle: P.sunAngle, duty: P.duty, shade: P.shade, shift, haze: 0 }, close: sink,
    });

    // The paler range behind: more, smaller triangles, the light reaching it a beat after the near one.
    if (P.farRange > 0) {
      const far = range('farRange', Math.round(P.facets * 1.5), 0.5 + 0.45 * P.farRange, 11, 'accent');
      fx.shape(facetRange, { ...far, p: { ...far.p, haze: 0.45 } });
    }
    fx.shape(facetRange, range('nearRange', Math.round(P.facets), P.ridgeHeight, 3, 'gold'));

    // The low sun, crossing the sky as the light crosses the range.
    if (sun > 0) {
      fx.shape(disc, {
        name: 'sun', pos: (u) => [-HALF * 0.85 + HALF * 1.7 * u, TALL * 1.85 - 0.3 * Math.sin(Math.PI * u)], size: ramp(0.5 * sun, 0.5 * sun),
        color: 'core', color2: 'core', alpha: (u) => Math.min(1, fade(0.12, 0.12)(u) * 1.4), glow: 1, p: { radius: 0.55, bloom: 1 },
        close: { size: keys([0, 1], [0.4, 0]), alpha: keys([0, 1], [0.4, 0]) },
      });
    }

    // Sparkles winking on the lit slopes.
    if (P.glints > 0) {
      fx.sprites({
        name: 'glints', sprite: 'flare', rate: P.glints * k, life: [0.3, 0.6], from: { shape: 'box', w: HALF * 1.6, h: TALL * 1.1, at: [0, TALL * 0.8] },
        speed: 0, size: [0.07, 0.14], sizeOver: (u) => Math.sin(Math.PI * u), alphaOver: (u) => Math.sin(Math.PI * u), spin: [-2, 2],
        color: ['core', 'gold'], glow: flat ? 0 : 1, close: { size: keys([0, 1], [0.4, 0]) },
      });
    }
    fx.sound('rise', { volume: 0.4, loop: true });
  },
});
