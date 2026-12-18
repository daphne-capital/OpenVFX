import { defineEffect, keys } from '../../core/index.ts';
import { submergedHeart, submergedLens } from '../../shapes/underwater-core.ts';

export default defineEffect({
  id: 'light.underwater-core',
  title: 'Warm underwater core light',
  category: 'light',
  use: 'Place at a submerged light source for a golden pulse behind moving water and rising flecks.',
  find: {
    en: ['warm underwater core light', 'submerged glow', 'golden light beneath water', 'rippling luminous orb', 'undersea beacon'],
    zh: ['水下暖光核心', '水底金色脉动', '水波光球', '海底微光'],
  },
  events: [],
  timing: 'loop', duration: 2, release: 0.5,
  extent: 1.65, extentMax: 2.3,
  kind: 'glow', objects: [],
  params: {
    radius: { default: 1.48, min: 1.1, max: 1.94, about: 'Half-size of the refracting water around the light.' },
    heart: { default: 0.57, min: 0.38, max: 0.75, about: 'Size of the inner lamp relative to the water.' },
    pulse: { default: 0.2, min: 0.06, max: 0.36, about: 'How far the light swells on each beat.' },
    ripple: { default: 0.045, min: 0.012, max: 0.083, about: 'Sideways displacement by passing waves.' },
    rate: { default: 10, min: 4, max: 22, about: 'Bright flecks escaping the water per second.' },
    rise: { default: 2.15, min: 1.1, max: 2.8, about: 'Buoyancy of the escaping flecks.' },
    fleckSize: { default: 0.068, min: 0.044, max: 0.105, about: 'Half-width of the largest floating flecks.' },
  },
  variants: {
    orangePulse: {
      about: 'A hot orange core pulses strongly inside a dark amber shell.',
      colors: { primary: '#ff5914', secondary: '#632033', accent: '#ff8930', core: '#ff9a35' },
      params: { pulse: 0.35, heart: 0.67, ripple: 0.018 }, parts: { flecks: { off: true } }, speed: 1.4,
    },
    polar: {
      about: 'A slow ice-blue glimmer under broad, gently moving water.',
      colors: ['#4adefc', '#2140a0', '#85ffdc', '#eafffb'],
      params: { radius: 1.85, heart: 0.41, pulse: 0.1, rate: 5 }, speed: 0.68,
    },
    spring: {
      about: 'A small emerald spring gives off a lively stream of luminous flecks.',
      colors: ['#a6ff58', '#00766b', '#40ffba', '#fdffb8'], scale: 0.76,
      params: { rate: 21, rise: 2.7, ripple: 0.08, fleckSize: 0.094 },
    },
  },
  build(fx) {
    const { radius, heart, pulse, ripple, rate, rise, fleckSize } = fx.p;
    const r = radius * Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0 ? 1 : 0;
    const beat = (u: number) => 0.5 - 0.5 * Math.cos(2 * Math.PI * u);
    const warm = fx.recoloured('heart') ? 'primary' : 'gold';
    const close = { size: keys([0, 1], [0.24, 0.84], [0.7, 0], [1, 0]) };
    fx.shape(submergedLens, {
      name: 'water', dur: 2, size: u => r * (0.94 + 0.06 * beat(u - 0.12)), close,
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.45,
      p: { ripple, flat },
    });
    fx.shape(submergedHeart, {
      name: 'heart', dur: 2, size: u => r * heart * (1 + pulse * (2 * beat(u) - 1)), close,
      color: warm, color2: 'accent', color3: 'core', glow: 0.08,
      p: { ripple: ripple * 0.8, flat, heat: beat },
    });
    fx.sprites({
      name: 'flecks', sprite: 'mote', rate: rate * fx.intensity, life: [0.7, 1],
      dir: 0, spread: Math.PI * 2, speed: [0.48 * r, 0.84 * r], gravity: -rise,
      size: [fleckSize * 0.62, fleckSize], sizeOver: keys([0, 0], [0.23, 1], [0.65, 0.84], [1, 0]),
      color: ['core', 'primary', 'accent'], glow: 0.7, close: { size: keys([0, 1], [0.32, 0], [1, 0]) },
    });
    fx.sound('hum' as Parameters<typeof fx.sound>[0], { loop: true });
  },
});
