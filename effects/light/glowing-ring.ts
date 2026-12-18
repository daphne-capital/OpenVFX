import { defineEffect, keys } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';

const turn = Math.PI * 2;

export default defineEffect({
  id: 'light.glowing-ring',
  title: 'Glowing ring',
  category: 'light',
  use: 'Center the ring on a selection and stop it on deselection, or set a hold for a brief highlight.',
  find: {
    en: ['glowing ring', 'ring of light', 'neon circle', 'luminous hoop', 'glowing circular outline', 'hollow halo'],
    zh: ['发光圆环', '光圈', '霓虹圆环', '发亮的圆圈', '环形光晕', '空心光环'],
  },
  events: ['ui.select'],
  kind: 'glow',
  objects: [],
  timing: 'sustained',
  duration: 3,
  release: 0.5,
  elemental: true,
  extent: 1.65,
  extentMax: 2.65,
  params: {
    radius: { default: 1.06, min: 0.62, max: 1.6, about: 'Radius to the center of the luminous rim.' },
    thickness: { default: 0.105, min: 0.06, max: 0.18, about: 'Width of the bright tube relative to its radius.' },
    bloom: { default: 0.24, min: 0.1, max: 0.42, about: 'Reach of the glow on either side of the tube.' },
    pulse: { default: 0.04, min: 0, max: 0.115, about: 'Fractional breathing of the ring, 0 for a fixed radius.' },
    count: { default: 2, min: 1, max: 5, about: 'Number of lights gliding along the rim.' },
    sweep: { default: 0.86, min: 0.3, max: 1.45, about: 'Length of each tapered reflection in radians.' },
    speed: { default: 1, min: 1, max: 3, about: 'Whole turns the reflections make per cycle.' },
  },
  variants: {
    ember: { about: 'A thick copper hoop with one long, hot reflection.', colors: ['#ff843c', '#ce2744', '#ffdf63'], params: { thickness: 0.17, count: 1, sweep: 1.4, bloom: 0.36 } },
    quiet: { about: 'A fine stationary mint outline for a subtle selection.', colors: ['#55ffcb', '#168da7', '#afffee'], params: { radius: 0.76, thickness: 0.07, pulse: 0, bloom: 0.12 }, parts: { reflections: { off: true } } },
    ultraviolet: { about: 'A wide violet halo carrying five quick pink glints.', colors: ['#965bff', '#4432df', '#ff70dd'], params: { radius: 1.4, count: 5, speed: 2, sweep: 0.48, pulse: 0.09 } },
  },
  build(fx) {
    const { radius, thickness, bloom, pulse, count, sweep, speed } = fx.p;
    const flat = fx.look.solid > 0;
    const base = radius * Math.sqrt(fx.intensity);
    const phase = fx.rand.range(0, turn);
    const breathe = (u: number) => Math.sin(turn * u + phase);
    const r = (u: number) => base * (1 + pulse * breathe(u));
    const close = { size: keys([0, 1], [0.14, 1.035], [0.62, 0.23], [0.84, 0], [1, 0]) };
    const box = 1 + thickness + bloom;
    const size = (u: number) => box * r(u);
    const rim = 1 / box;
    // The outer bands share a centerline, leaving the inside of the hoop transparent.
    const bands = flat ? 1 : 6;
    for (let i = bands; i > 0; i--) {
      const spread = i / bands;
      fx.shape(ring, {
        name: 'aura', size, close, color: 'secondary', color2: 'secondary', glow: 0.65,
        p: { radius: rim, width: (thickness + bloom * spread * (flat ? 0.65 : 1.55)) / box },
        alpha: flat ? 1 : u => (0.012 + 0.31 * (1 - spread) ** 2) * (1 + 0.24 * breathe(u)),
      });
    }
    fx.shape(ring, {
      name: 'tube', size, close, color: 'primary', color2: 'accent', glow: 0.48,
      p: { radius: rim, width: thickness * 1.55 / box },
    });
    fx.shape(ring, {
      name: 'filament', size, close, color: 'core', color2: 'core', glow: 0.82,
      p: { radius: rim, width: u => thickness * ((flat ? 0.93 : 0.4) + 0.1 * breathe(u)) / box },
    });
    const n = Math.round(count);
    for (let i = 0; i < n; i++) {
      const start = phase + turn * i / n;
      const span = sweep * (i % 2 ? 0.68 : 1) * Math.min(1, 3.5 / n);
      fx.ribbon({
        name: 'reflections', close: { size: keys([0, 1], [0.14, 0], [1, 0]), alpha: keys([0, 1], [0.14, 0], [1, 0]) },
        color: ['accent', 'accent', 'accent', 'core'], glow: 0.78,
        width: u => thickness * r(u) * ((flat ? 2.35 : 1.75) + 0.35 * Math.cos(turn * u + start)),
        path(s, u) {
          const angle = start + turn * Math.round(speed) * u - span * (1 - s);
          const distance = r(u);
          return [Math.cos(angle) * distance, Math.sin(angle) * distance];
        },
        taper: s => Math.sin(Math.PI * s) * (0.42 + 1.15 * s),
      });
    }
    fx.sound('chime' as Parameters<typeof fx.sound>[0], { volume: 0.22 });
  },
  reduced(fx) {
    const { radius, thickness, bloom } = fx.p;
    const box = 1 + thickness + bloom;
    const size = radius * Math.sqrt(fx.intensity) * box;
    const close = { size: keys([0, 1], [0.75, 0], [1, 0]) };
    fx.shape(ring, {
      name: 'aura', size, close, color: 'secondary', color2: 'secondary', glow: 0.55,
      alpha: fx.look.solid > 0 ? 1 : 0.26, p: { radius: 1 / box, width: (thickness + bloom) / box },
    });
    fx.shape(ring, {
      name: 'tube', size, close, color: 'primary', color2: 'accent', glow: 0.48,
      p: { radius: 1 / box, width: thickness * 1.55 / box },
    });
    fx.shape(ring, {
      name: 'filament', size, close, color: 'core', color2: 'core', glow: 0.82,
      p: { radius: 1 / box, width: thickness * (fx.look.solid > 0 ? 0.93 : 0.4) / box },
    });
    fx.sound('chime' as Parameters<typeof fx.sound>[0], { volume: 0.22 });
  },
});
