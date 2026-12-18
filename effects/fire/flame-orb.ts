import { defineEffect, keys, materialPaint } from '../../core/index.ts';
import { orbCrown, orbKernel, orbMantle } from '../../shapes/flame-orb.ts';

export default defineEffect({
  id: 'fire.flame-orb',
  title: 'Flame orb',
  category: 'fire',
  use: 'Place a hovering ball of fire above the caster’s hand and set a hold time or stop it when the spell is released.',
  find: {
    en: ['flame orb', 'floating fireball', 'stationary fire orb', 'hovering sphere of fire', 'burning orb', 'held fire spell'],
    zh: ['火焰球', '悬浮火球', '静止火球', '掌心火球', '燃烧法球', '烈焰宝珠'],
  },
  events: ['spell.cast'],
  timing: 'loop', duration: 2, release: 0.44,
  elemental: true, kind: 'flame', objects: [],
  center: [0, 0.33], extent: 2.4, extentMax: 3,
  params: {
    radius: { default: 0.68, min: 0.46, max: 0.88, about: 'Radius of the floating ball of fire.' },
    height: { default: 1, min: 0.72, max: 1.21, about: 'Height of the flames above the sphere.' },
    curl: { default: 1, min: 0.28, max: 1.55, about: 'How far the tips of the flames bend sideways.' },
    twist: { default: 1, min: 0.35, max: 1.65, about: 'How tightly the molten bands curl around the centre.' },
    heart: { default: 0.54, min: 0.32, max: 0.75, about: 'Width of the hot seed relative to the sphere.' },
    embers: { default: 18, min: 6, max: 36, about: 'Number of glowing embers shed per second.' },
    buoyancy: { default: 8, min: 5, max: 10, about: 'Upward acceleration of the embers.' },
  },
  variants: {
    foxfire: { about: 'A small blue spirit flame with a tall, curling crown.', colors: ['#28b6ff', '#4c43e8', '#7ffff4'], params: { radius: 0.51, height: 1.2, curl: 1.5, embers: 9 } },
    furnace: { about: 'A broad orange furnace with a large white heart and showers of sparks.', colors: ['#ff780f', '#c62411', '#ffcb36'], params: { radius: 0.85, height: 0.84, heart: 0.72, embers: 35 } },
    witchlight: { about: 'A slow green orb with tightly wound bands and few stray embers.', colors: ['#69df54', '#127455', '#deff68'], speed: 0.65, params: { twist: 1.6, heart: 0.34, embers: 6, curl: 0.47 } },
  },
  build(fx) {
    const { radius, height, curl, twist, heart, embers, buoyancy } = fx.p;
    const r = radius * Math.sqrt(fx.intensity);
    const phase = (u: number) => u * 4 * Math.PI;
    const breath = (u: number) => r * (1 + 0.032 * Math.sin(phase(u)));
    const close = { size: keys([0, 1], [0.13, 1.05], [0.61, 0.18], [0.76, 0]) };
    fx.sprites({
      name: 'embers', sprite: 'spark', sheet: 'ember', rate: embers * fx.intensity, life: [0.38, 0.5],
      dir: Math.PI / 2, spread: 3.1, speed: [2.9 * r, 4.1 * r], gravity: -buoyancy,
      size: [0.078, 0.125], aspect: [1.25, 1.85], sizeOver: keys([0, 0.36], [0.42, 1], [0.78, 0.92], [1, 0]),
      color: materialPaint('embers'), glow: 0.8, close: { size: keys([0, 1], [0.32, 0]) },
    });
    fx.shape(orbCrown, {
      name: 'flames', size: u => 2.85 * breath(u), close,
      material: 'fire', color: 'accent', color2: 'primary', color3: 'secondary', glow: 0.34,
      p: { height, curl, phase, motion: 1 },
    });
    fx.shape(orbMantle, {
      name: 'sphere', size: u => 1.12 * breath(u), close,
      material: 'fire', color: 'accent', color2: 'primary', color3: 'secondary', glow: 0.09,
      p: { twist, phase: u => phase(u) * 0.5 },
    });
    fx.shape(orbKernel, {
      name: 'heart', size: u => heart * 1.6 * r * (1 - 0.08 * Math.sin(phase(u))), close,
      material: 'fire', color: fx.recoloured('heart', true) ? 'primary' : 'core', color2: 'accent', glow: 0.16,
      p: { phase },
    });
    fx.sound('fire' as Parameters<typeof fx.sound>[0], { loop: true });
  },
});
