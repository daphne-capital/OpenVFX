import { defineEffect, keys } from '../../core/index.ts';
import { pinStar, splitVane } from '../../shapes/feather-spark.ts';

export default defineEffect({
  id: 'ambient.feather-spark',
  title: 'Tiny blue spark on a feather',
  category: 'ambient',
  use: 'Mark an enchanted feather at rest by placing the glint on its shaft at the pickup point.',
  find: {
    en: ['tiny blue spark on feather', 'glint on a quill', 'enchanted feather', 'pulsating spark', 'twinkling plume'],
    zh: ['羽毛上的微小蓝色火花', '羽毛闪光', '发光的羽毛', '脉动的星光'],
  },
  events: ['pickup.item'],
  timing: 'loop',
  duration: 2,
  release: 0.45,
  extent: 1.25,
  extentMax: 1.55,
  kind: 'glow',
  objects: ['feather'],
  params: {
    length: { default: 1.22, min: 0.85, max: 1.5, about: 'Scale the feather about the point of light.' },
    breadth: { default: 0.27, min: 0.19, max: 0.36, about: 'Spread the two vanes away from the spine.' },
    bend: { default: 0.13, min: 0.03, max: 0.18, about: 'Bow the quill and its tip around the spark.' },
    barbs: { default: 9, min: 6, max: 14, about: 'Number of swept barb groups along each vane.' },
    radius: { default: 0.29, min: 0.21, max: 0.52, about: 'Reach of the spark rays at full pulse.' },
    pulse: { default: 0.54, min: 0.16, max: 0.72, about: 'Fraction of the ray length lost between beats.' },
    halo: { default: 0.36, min: 0.23, max: 0.64, about: 'Radius of the pool of light on the feather.' },
  },
  variants: {
    faintPulse: {
      about: 'A faint blue spark pulses slowly on its own over an existing prop.',
      colors: ['#3282e7', '#1e478c', '#2267c5', '#a7daff'], speed: 0.52,
      parts: { feather: { off: true } }, opacity: 0.72,
      params: { radius: 0.45, halo: 0.63, pulse: 0.47 },
    },
    phoenix: {
      about: 'A broad copper plume carries a bright, fast gold spark for a rare drop.',
      colors: ['#ff8130', '#b32433', '#ffca45', '#fff6b5'], speed: 1.6,
      params: { breadth: 0.35, radius: 0.45, barbs: 7, halo: 0.54 },
    },
    frostQuill: {
      about: 'A long narrow silver quill with fine comb teeth and a steady icy glint marks a writing tool.',
      colors: ['#adcbff', '#416694', '#e3fcff', '#ffffff'],
      params: { breadth: 0.2, barbs: 14, length: 1.43, pulse: 0.18, bend: 0.05 },
    },
  },
  build(fx) {
    const p = fx.p;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.range(0, 2 * Math.PI);
    const beat = (u: number) => Math.pow(0.5 - 0.5 * Math.cos(2 * Math.PI * u), 2);
    const close = { size: keys([0, 1], [0.22, 0.94], [0.78, 0], [1, 0]) };
    const flat = fx.look.solid > 0;
    fx.shape(splitVane, {
      name: 'feather', size: p.length * k, color: 'primary', color2: 'secondary', color3: 'accent',
      p: { breadth: p.breadth, curve: p.bend, barbs: p.barbs }, glow: 0, close,
      rot: u => 0.045 * Math.sin(2 * Math.PI * u + phase),
    });
    fx.shape(pinStar, {
      name: 'aura', color: flat ? 'accent' : 'primary', color2: flat ? 'accent' : 'secondary', glow: flat ? 0 : 0.8,
      size: u => p.halo * k * (0.62 + 0.38 * beat(u - 0.06)),
      alpha: flat ? 1 : u => 0.46 + 0.48 * beat(u - 0.06),
      p: { waist: 0.48, haze: flat ? 0 : 1 }, close,
    });
    fx.shape(pinStar, {
      name: 'spark', color: 'core', color2: flat ? 'accent' : 'primary', glow: 0.65,
      size: u => p.radius * k * (1 - p.pulse * (1 - beat(u))),
      rot: u => 0.24 * Math.sin(2 * Math.PI * u), p: { waist: 0.31 }, close,
    });
    fx.sound('chime' as Parameters<typeof fx.sound>[0]);
  },
});
