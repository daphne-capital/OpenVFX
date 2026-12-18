import { defineEffect, ease, fall, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { ring } from '../../shapes/basic.ts';
import { divingSnake } from '../../shapes/diving-snake.ts';

function slide(fx: Fx, calm: boolean) {
  const p = fx.p as Record<'entry' | 'radius' | 'bend' | 'girth' | 'waves' | 'bands' | 'grain' | 'drops', number>;
  const k = Math.sqrt(fx.intensity);
  const entry = p.entry;
  const dive = 1.68;
  const start = calm ? 0.46 : 1;
  const nose = (u: number) => {
    const t = u * dive;
    if (t < entry) return -start * (1 - t / entry);
    const v = (t - entry) / (dive - entry);
    return 2.68 * (0.7 * v + 0.3 * ease.smooth(v));
  };
  const ripple = (at: number, dur: number, reach: number, front: boolean) => {
    const radius = reach * p.radius * k;
    fx.shape(ring, {
      name: front ? 'lip' : 'wake', at, dur, size: [radius, radius * 0.37],
      pos: [0, front ? -0.045 * k : 0], color: front ? 'primary' : 'accent', color2: 'core',
      p: { radius: ramp(0.14, 0.86, ease.out), width: u => (front ? 0.32 : 0.18) * (1 - u * u), bloom: 0.4 },
      alpha: fall(0.56, ease.in), glow: 0.15,
    });
  };
  ripple(entry * 0.54, 1.23, 1, false);
  ripple(entry + 0.34, 1.03, 0.81, false);
  ripple(1.35, 0.7, 0.69, false);
  fx.shape(divingSnake, {
    name: 'snake', dur: dive, size: [2.06 * k, 1.68 * k], pos: [-1.48 * k, 0.65 * k],
    color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
    p: {
      nose, phase: u => (calm ? 0.58 : 4.5) * u, bend: p.bend * (calm ? 0.55 : 1),
      girth: p.girth, waves: p.waves, bands: p.bands, grain: p.grain,
    },
  });
  for (const at of [entry, entry + 0.43, 1.43]) ripple(at, 0.57, 0.42, true);
  for (const side of [-1, 1]) {
    fx.sprites({
      name: 'spray', at: entry - 0.055, emit: 0.24, count: p.drops * fx.intensity,
      from: { shape: 'point', at: [side * 0.09 * k, 0] }, sprite: 'mote',
      dir: Math.PI / 2 - side * 0.78, spread: 0.5, speed: [2.1 * k, (calm ? 2.4 : 4.5) * k],
      gravity: 13 * k, life: [0.32, 0.53], size: [0.052 * k, 0.091 * k], aspect: [1, 1.75],
      rot: 'velocity', sizeOver: fall(0.53, ease.in), color: ['core', 'accent', 'primary'], glow: 0.16,
    });
  }
  fx.sound('pop', { at: entry, volume: 0.36, pitch: 0.76 });
  fx.sound('pop', { at: 1.46, volume: 0.19, pitch: 1.28 });
}

export default defineEffect({
  id: 'water.snake-slide',
  title: 'Wet snake sliding into water',
  category: 'water',
  use: 'Place at the waterline where a glistening snake slips in from the upper left and leaves a widening wake.',
  find: {
    en: ['wet snake sliding into water', 'slithering water snake', 'serpent dive', 'snake slipping below surface', 'reptile splash'],
    zh: ['湿蛇滑入水中', '水蛇游动', '蛇潜水', '蛇入水涟漪'],
  },
  events: ['water.splash'],
  timing: 'once', duration: 2.14, extent: 2.68, extentMax: 2.95, center: [-0.9, 0.55],
  kind: 'figure', objects: ['snake'], elemental: true,
  params: {
    girth: { default: 0.155, min: 0.11, max: 0.2, about: 'Radius of the thickest coil and size of the head.' },
    bend: { default: 0.36, min: 0.16, max: 0.48, about: 'Sideways reach of the swimming stroke.' },
    waves: { default: 4.5, min: 3.2, max: 5.4, about: 'How tightly the spine winds from head to tail.' },
    bands: { default: 8, min: 4, max: 14, about: 'Number of chevron markings along the back.' },
    grain: { default: 0, min: 0, max: 1, about: 'Break the scales into fine metal filings, with 0 for smooth skin.' },
    entry: { default: 0.52, min: 0.35, max: 0.68, about: 'Seconds before the head reaches the water.' },
    radius: { default: 1.64, min: 1.1, max: 1.96, about: 'Reach of the spreading ripples.' },
    drops: { default: 6, min: 2, max: 13, about: 'Droplets scattered to each side of the dive.' },
  },
  variants: {
    ironFilings: {
      about: 'A sliding snake of iron filings with silver grains and no splash.',
      colors: ['#8396ac', '#374150', '#b3bdc7', '#edf6ff'], params: { grain: 1, girth: 0.195, bend: 0.27 },
      parts: { spray: { off: true }, wake: { off: true }, lip: { off: true } },
    },
    grassSnake: {
      about: 'A slender green snake darts under with just a few small drops.',
      colors: ['#98cb50', '#24513d', '#67cede', '#fff8ba'], speed: 1.28,
      params: { girth: 0.115, radius: 1.15, drops: 3, waves: 5.1, bands: 12 },
    },
    python: {
      about: 'A heavy amber python pushes out a wide wave as it sinks.',
      colors: ['#f6b34a', '#73342c', '#42bfcf', '#ffefc8'], speed: 0.77,
      params: { girth: 0.2, bend: 0.45, waves: 3.4, radius: 1.94, drops: 12, bands: 5 },
    },
  },
  build(fx) { slide(fx, false); },
  reduced(fx) { slide(fx, true); },
});
