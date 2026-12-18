import { defineEffect, keys } from '../../core/index.ts';
import { openPalm, palmRadiance } from '../../shapes/warm-palm-glow.ts';

export default defineEffect({
  id: 'light.warm-palm-glow',
  title: 'Warm glow on an open palm',
  category: 'light',
  use: 'Place at the centre of an open hand as a gentle spell gathers or firelight washes across the fingers.',
  find: {
    en: ['warm glow on open palm', 'light in hand', 'glowing palm', 'golden hand blessing', 'lit fingertips'],
    zh: ['掌心暖光', '手掌发光', '手心金光', '指尖映光'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: 1.8,
  extent: 1.65,
  extentMax: 1.95,
  kind: 'glow',
  objects: ['hand'],
  params: {
    hands: { default: 1, min: 1, max: 2, about: 'Show one open hand or two palms with their thumbs turned inward.' },
    size: { default: 1.55, min: 1.16, max: 1.86, about: 'Half-size of the hand illustration in world units.' },
    spread: { default: 1, min: 0.58, max: 1.46, about: 'How widely the fingers fan out from the palm.' },
    radius: { default: 0.34, min: 0.21, max: 0.46, about: 'Reach of the pool of light across the thumb and fingers.' },
    peak: { default: 0.4, min: 0.24, max: 0.62, about: 'Fraction of the gesture at which the palm is brightest.' },
    sweep: { default: 0.06, min: 0, max: 0.19, about: 'Distance the reflection crosses the palm, 0 for a stationary light.' },
    glint: { default: 1, min: 0.45, max: 1.45, about: 'Length of the four rays at the heart of the glow.' },
  },
  variants: {
    reflectedPalms: {
      about: 'A broad amber reflection travels across two open hands in firelight.',
      params: { hands: 2, sweep: 0.16, radius: 0.44, spread: 0.78, peak: 0.51 },
      colors: ['#ffac42', '#893646', '#ff752d', '#fff2b6'], parts: { glint: { off: true } },
    },
    starlight: {
      about: 'A sharp blue star flickers in a widely spread hand for a frost spell.',
      colors: ['#71ddff', '#344389', '#3f85f2', '#f2ffff'],
      params: { spread: 1.4, glint: 1.43, radius: 0.29, peak: 0.25 }, speed: 1.3,
    },
    ember: {
      about: 'A small steady ember lights a relaxed hand for a quiet discovery.',
      colors: ['#ff7839', '#702245', '#ed432b', '#ffda78'],
      params: { size: 1.23, spread: 0.64, sweep: 0, glint: 0.58, radius: 0.24 }, speed: 0.78,
    },
  },
  build(fx) {
    const { hands, size, spread, radius, peak, sweep, glint } = fx.p;
    const pair = Math.round(hands) - 1;
    const k = Math.sqrt(fx.intensity);
    const tilt = fx.rand.range(-0.085, 0.085) * (1 - pair);
    const gesture = keys([0, 0], [0.07, 0.8], [0.18, 1], [0.71, 1], [0.83, 0.83], [0.95, 0], [1, 0]);
    const warmth = keys([0, 0], [0.11, 0.12], [peak, 1], [0.72, 0.65], [0.88, 0], [1, 0]);
    const pulse = (u: number) => size * k * gesture(u);
    const drift = (u: number) => sweep * Math.sin((u - peak) * 3.8);
    const pool = (u: number) => radius * (0.36 + 0.64 * warmth(u));
    const common = { dur: 1.8, size: pulse, rot: tilt };
    fx.shape(openPalm, {
      ...common, name: 'hand', color: fx.recoloured('hand') ? 'secondary' : 'gold',
      color2: fx.recoloured('hand') ? 'primary' : 'gold', color3: fx.recoloured('hand') ? 'accent' : 'gold',
      p: { pair, spread, warmth, radius: pool, sweep: drift },
    });
    fx.shape(palmRadiance, {
      ...common, name: 'glow', color: fx.recoloured('glow') ? 'primary' : 'gold', color2: fx.recoloured('glow') ? 'core' : 'gold', color3: 'accent',
      glow: fx.look.solid > 0 ? 0 : 0.74,
      p: { pair, radius: (u: number) => pool(u) * (0.02 + 0.98 * warmth(u)), sweep: drift },
    });
    fx.shape(palmRadiance, {
      ...common, name: 'glint', color: fx.recoloured('glint') ? 'primary' : 'gold', color2: fx.recoloured('glint') ? 'accent' : 'gold',
      p: { pair, radius: pool, sweep: drift, glint: 1, shine: (u: number) => glint * warmth(u) ** 2 },
    });
    fx.sound('chime' as Parameters<typeof fx.sound>[0], { at: 0.18, volume: 0.36 });
  },
});
