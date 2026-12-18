import { bump, defineEffect, keys, pulse, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { sporeVeil, veilToadstool } from '../../shapes/mushroom-veil.ts';

type Params = 'radius' | 'count' | 'capSize' | 'beats' | 'drape' | 'thread' | 'spores' | 'dome';

function circle(fx: Fx<Params>, calm: boolean) {
  const p = fx.p;
  const n = Math.round(p.count);
  const phase = fx.rand.angle() / n;
  const k = Math.sqrt(fx.intensity);
  const wave = pulse(calm ? 1 : Math.round(p.beats));
  const beat = (u: number) => calm ? 0.46 + 0.1 * wave(u) : wave(u);
  const close = { size: keys([0, 1], [0.16, 0.96], [0.55, 0.37], [0.79, 0]) };
  // Let the mushrooms fold away first, then draw the unsupported veil in to the centre.
  const fold = { size: keys([0, 1], [0.12, 0.86], [0.36, 0.29], [0.48, 0]) };
  const flat = fx.look.solid > 0;

  // A pulse reaches the lacy inner hem just after the caps light up.
  fx.shape(ring, {
    name: 'halo', space: 'ground', size: p.radius / 0.76, color: 'secondary', color2: 'primary',
    glow: 0.54, alpha: flat ? 1 : u => 0.43 + 0.38 * beat(u), close,
    p: { radius: u => 0.76 + 0.045 * beat(u), width: u => k * (0.021 + 0.046 * beat(u)), bloom: 1.2 },
  });
  fx.shape(sporeVeil, {
    name: 'veil', space: 'ground', size: p.radius / 0.76, close,
    color: 'accent', color2: 'secondary', color3: 'core', glow: 0.35,
    p: { phase, count: n, depth: p.drape, thread: p.thread * k, beat: u => beat(u - 0.046) },
  });

  // Keep the feet planted as the bells swell. The smaller bells lean away from their neighbours.
  for (let i = 0; i < n; i++) {
    const a = phase + TAU * i / n;
    const skew = Math.sin(2.4 * i + phase * n);
    const scale = p.radius * Math.sin(Math.PI / n) * p.capSize * (0.91 + 0.1 * skew);
    const swell = (u: number) => beat(u - 0.032 * Math.sin(a));
    fx.shape(veilToadstool, {
      name: 'mushrooms', space: 'ground', pos: [p.radius * Math.cos(a), p.radius * Math.sin(a)],
      rot: skew * 0.22, size: u => scale * (0.88 + 0.2 * swell(u)), close: fold,
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.13,
      p: { beat: swell, bend: skew * 0.105, dome: p.dome * (0.95 + skew * 0.055) },
    });
  }
  if (!calm) {
    fx.sprites({
      name: 'spores', sprite: 'mote', rate: p.spores * fx.intensity, from: { shape: 'ring', r: p.radius },
      life: [0.65, 1], gravity: -0.86, speed: [0.02, 0.15], drag: 0.62,
      size: [0.045, 0.083], sizeOver: bump(0.28), color: ['accent', 'core', 'primary'], glow: 0.86,
      close: { size: keys([0, 1], [0.32, 0]) },
    });
  }
  fx.sound('sparkle', { volume: 0.24, pitch: 0.86 });
  fx.sound('sweep', { when: 'stop', volume: 0.16, pitch: 1.24 });
}

export default defineEffect({
  id: 'ambient.mushroom-veil', title: 'Pulsing mushroom veil ring', category: 'ambient',
  use: 'Centre the circle on an enchanted clearing and stop it when the mushroom ward breaks.',
  find: {
    en: ['pulsing mushroom veil ring', 'glowing mushroom circle', 'toadstool fairy ring', 'spore curtain', 'fungal ward'],
    zh: ['脉动蘑菇纱环', '发光蘑菇圈', '精灵菌环', '孢子帷幕'],
  },
  kind: 'rings', objects: ['mushrooms'], events: ['ui.target'],
  timing: 'sustained', duration: 3, release: 0.65, extent: 2.3, extentMax: 3.35,
  params: {
    radius: { default: 1.64, min: 1.15, max: 2.15, about: 'Radius of the mushroom circle in units.' },
    count: { default: 9, min: 6, max: 12, about: 'Number of mushrooms holding up the veil, rounded to whole caps.' },
    capSize: { default: 0.98, min: 0.82, max: 1.1, about: 'Size of each mushroom relative to the gap between its neighbours.' },
    beats: { default: 2, min: 1, max: 4, about: 'Whole light pulses in each three-second cycle.' },
    drape: { default: 0.15, min: 0.055, max: 0.28, about: 'How far the gauze hangs into the circle between caps.' },
    thread: { default: 0.023, min: 0.012, max: 0.043, about: 'Thickness of the luminous hem relative to the veil.' },
    spores: { default: 20, min: 8, max: 44, about: 'Floating spores released each second.' },
    dome: { default: 1, min: 0.68, max: 1.18, about: 'Height of each spotted dome above its gills.' },
  },
  variants: {
    glowingCircle: {
      about: 'Use a bare circle of luminous mint caps for a friendly forest waypoint.',
      colors: ['#52ffbf', '#2673bf', '#fff68c'], parts: { veil: { off: true } },
      params: { count: 8, capSize: 1.1, beats: 3, spores: 30 }, glow: 1.35,
    },
    poison: {
      about: 'Pack a toxic patch with squat violet mushrooms and a thick green veil.',
      colors: ['#cb60ff', '#6518a6', '#abff43'], params: { count: 12, dome: 0.73, drape: 0.26, thread: 0.039, spores: 42 },
    },
    lanterns: {
      about: 'Set six tall amber lantern caps around a slowly breathing shrine.',
      colors: ['#ff733c', '#a52359', '#ffe888'], params: { count: 6, dome: 1.17, beats: 1, drape: 0.085, spores: 10 },
    },
  },
  build: fx => circle(fx, false),
  reduced: fx => circle(fx, true),
});
