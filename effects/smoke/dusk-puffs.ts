import { defineEffect, keys } from '../../core/index.ts';
import { duskSun } from '../../shapes/dusk-sun.ts';

export default defineEffect({
  id: 'smoke.dusk-puffs',
  title: 'Measured smoke puffs at dusk',
  category: 'smoke',
  use: 'Place at a vent or hearth for an evenly spaced train of smoke backlit by the setting sun.',
  find: {
    en: ['measured smoke puffs at dusk', 'rhythmic chimney smoke', 'sunset smoke signals', 'evening smoke drifting up in beats'],
    zh: ['黄昏时有节奏地冒烟', '夕阳下的炊烟', '间歇升起的烟团', '傍晚的烟雾信号'],
  },
  events: ['spawn'],
  timing: 'once', duration: 3.6,
  center: [0, 1.05], extent: 2, extentMax: 3.3,
  kind: 'vapour', objects: ['sunset'],
  params: {
    count: { default: 4, min: 3, max: 5, about: 'Number of separate breaths in the train, rounded to the nearest beat.' },
    span: { default: 1.68, min: 1.25, max: 1.9, about: 'Seconds between the first and last releases, divided into equal intervals.' },
    radius: { default: 0.37, min: 0.25, max: 0.48, about: 'Width of the rolling lobes in each puff.' },
    rise: { default: 1.45, min: 1, max: 2, about: 'Buoyancy of the smoke after it clears the mouth.' },
    drift: { default: 0.56, min: -0.32, max: 1.05, about: 'Horizontal breeze carrying each breath to the right or left.' },
    curl: { default: 0.23, min: 0.09, max: 0.36, about: 'Speed at which the edges peel away from the rising centre.' },
    sun: { default: 1.18, min: 0.76, max: 1.45, about: 'Size of the low sun and its slivers of horizon.' },
  },
  variants: {
    sundown: { about: 'A slow trio of thick violet puffs catches the last apricot light.', colors: ['#f9a473', '#544266', '#dc7081'], params: { count: 3, radius: 0.46, span: 1.88, drift: 0.26, sun: 1.42 } },
    crosswind: { about: 'A brisk breeze sweeps five narrow smoke signals away to the left.', params: { count: 5, span: 1.55, radius: 0.27, drift: -0.32, curl: 0.13, rise: 1.85 }, speed: 1.2 },
    embers: { about: 'Short copper-tipped breaths hang over a banked hearth without the horizon.', colors: ['#ee9857', '#504259', '#be5951'], parts: { sunset: { off: true } }, params: { rise: 1.05, drift: 0.87, curl: 0.33 }, scale: 0.84 },
  },
  build(fx) {
    const { count, span, radius, rise, drift, curl, sun } = fx.p as Record<'count' | 'span' | 'radius' | 'rise' | 'drift' | 'curl' | 'sun', number>;
    const beats = Math.round(count);
    const flat = fx.look.solid > 0;
    const r = radius * Math.sqrt(fx.intensity) * (flat ? 0.93 : 1.65);
    const end = span + 1.66;
    fx.shape(duskSun, {
      name: 'sunset', dur: end, size: sun, pos: [-0.32, 0.22],
      color: 'accent', color2: 'secondary', color3: 'primary',
      alpha: keys([0, 0], [0.1, 0.85], [0.69, 0.85], [0.97, 0]),
      p: { sink: u => u * 0.23 }, glow: 0.12,
    });
    const swell = keys([0, 0.12], [0.12, 0.66], [0.36, 0.92], [0.68, 1.15], [0.84, 1.09], [1, 0]);
    const fade = keys([0, 0], [0.07, 0.95], [0.48, 0.94], [0.72, 0.65], [0.96, 0]);
    for (let i = 0; i < beats; i++) {
      const at = i * span / (beats - 1);
      const breeze = drift + (i % 2 === 0 ? 0.07 : -0.07);
      const dir = Math.atan2(0.65, breeze);
      const speed = Math.hypot(0.65, breeze);
      fx.sound('whoosh', { at, volume: 0.13, pitch: 0.7 + i * 0.025 });
      // The shadow rolls out first; the edge facing the sun catches light a beat later.
      fx.sprites({
        name: 'billows', at, count: 6 * fx.intensity, emit: 0.065, life: [1.45, 1.61],
        sprite: 'puff', dir, spread: curl * 1.3, speed: [speed * 0.88, speed * 1.1], gravity: -rise, rot: [-1, 1], spin: [-1, 1],
        size: [r * 0.78, r * 1.12], sizeOver: swell, aspect: [1, 1.28],
        color: ['secondary', 'secondary', 'primary'], alpha: flat ? 0.86 : 0.54, alphaOver: fade, glow: 0,
      });
      fx.sprites({
        name: 'litEdges', at: at + 0.035, count: 4 * fx.intensity, emit: 0.055, life: [1.24, 1.52],
        sprite: 'puff', dir: Math.atan2(0.73, breeze - 1.4 * curl), spread: 0.28,
        speed: Math.hypot(0.73, breeze - 1.4 * curl), gravity: -rise, spin: [0.55, 1.45],
        size: [r * 0.46, r * 0.76], sizeOver: swell, color: ['accent', 'primary', 'accent'],
        alpha: flat ? 0.82 : 0.68, alphaOver: keys([0, 0], [0.15, 0.85], [0.67, 1], [0.96, 0]), glow: 0.06,
      });
      fx.sprites({
        name: 'wisps', at: at + 0.08, count: 6 * fx.intensity, emit: 0.11, life: [0.94, 1.25],
        sprite: 'puff', dir, spread: curl * 2.4, speed: [speed * 0.72, speed * 1.23], gravity: -rise * 0.87,
        size: [r * 0.18, r * 0.42], sizeOver: swell, aspect: [1.15, 1.7], spin: [-2, 2],
        color: ['accent', 'secondary', 'primary'], alpha: 0.65, alphaOver: fade, glow: 0,
      });
    }
  },
});
