import { defineEffect, ease, fall } from '../../core/index.ts';
import { morningFade } from '../../shapes/morning-fade.ts';

export default defineEffect({
  id: 'light.morning-fade',
  title: 'Warm morning light fade in',
  category: 'light',
  use: 'Play across the screen at daybreak to ease warm sunlight into the scene and hold it until stopped.',
  find: {
    en: ['warm morning light fade in', 'daybreak sunlight', 'soft dawn rays', 'gradual golden light wash'],
    zh: ['清晨暖光渐入', '晨曦渐亮', '金色晨光', '柔和的阳光照入'],
  },
  events: ['level.start'],
  timing: 'sustained',
  duration: 4,
  release: 1.2,
  extent: 1,
  kind: 'glow',
  objects: [],
  params: {
    rise: { default: 2.4, min: 0.85, max: 3.8, about: 'Seconds until the full morning light settles in.' },
    side: { default: -0.64, min: -0.95, max: 0.85, about: 'Place where the light enters along the top edge, from left to right.' },
    tilt: { default: 0.67, min: -0.8, max: 1.25, about: 'Sideways slant of the sunlight as it crosses the view.' },
    spread: { default: 1.05, min: 0.58, max: 1.65, about: 'Breadth of the light source and fan of rays.' },
    rays: { default: 5, min: 2, max: 10, about: 'Density of sunbeams across the fan.' },
    warmth: { default: 0.42, min: 0.15, max: 0.68, about: 'Strength of the warm veil on the scene.' },
  },
  variants: {
    warmGold: {
      about: 'A broad wash of honey gold with slow, widely spaced rays for a warm golden morning.',
      colors: { primary: '#ffbc38', secondary: '#f9902a', accent: '#ffe372', core: '#fff3be' },
      params: { spread: 1.52, rise: 3.3, warmth: 0.56, rays: 3 },
    },
    roseDawn: {
      about: 'A blush of pink light from the opposite side for the first hint of dawn.',
      colors: ['#ff927d', '#ce5971', '#ffd0a1', '#fff4db'],
      params: { side: 0.76, tilt: -0.65, spread: 0.85, rays: 8 },
    },
    overcast: {
      about: 'A pale diffuse light without direct shafts for a misty morning.',
      colors: ['#ffe1ba', '#b9b6d8', '#fff1d9', '#fff8eb'],
      params: { side: -0.08, tilt: 0.08, spread: 1.62, rise: 3.6 },
      parts: { rays: { off: true } },
    },
  },
  build(fx) {
    const { rise, side, tilt, spread, rays, warmth } = fx.p;
    // Keep the fan in view even when a take pairs an edge source with an outward tilt.
    const slant = tilt * (1 - 0.55 * Math.abs(side)) - 0.44 * side;
    const p = { rise, side, tilt: slant, spread, rays, soft: 1 - fx.look.solid * 0.85, drift: 1 };
    const level = Math.sqrt(fx.intensity);
    const close = { alpha: fall(0, ease.inOut) };
    fx.post(morningFade, {
      name: 'haze', dur: 4, color: fx.recoloured('haze') ? 'secondary' : 'gold', color2: 'gold',
      alpha: warmth * level, glow: 0.2, p: { ...p, layer: 0 }, close,
    });
    fx.post(morningFade, {
      name: 'rays', dur: 4, color: fx.recoloured('rays') ? 'accent' : 'gold', color2: fx.recoloured('rays') ? 'primary' : 'gold',
      alpha: 0.36 * level, glow: 0.42, p: { ...p, layer: 1 }, close,
    });
    fx.post(morningFade, {
      name: 'bloom', dur: 4, color: fx.recoloured('bloom') ? 'primary' : 'gold', color2: fx.recoloured('bloom') ? 'core' : 'gold',
      alpha: 0.72 * level, glow: 0.48, p: { ...p, layer: 2 }, close,
    });
    fx.sound('chime', { volume: 0.18 });
  },
});
