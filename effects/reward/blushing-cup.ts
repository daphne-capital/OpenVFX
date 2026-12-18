import { defineEffect } from '../../core/index.ts';
import { porcelainCup, cupSmile, cupRouge, cupHeart } from '../../shapes/blushing-cup.ts';

function smooth(x: number) {
  const t = Math.max(0, Math.min(x, 1));
  return t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'reward.blushing-cup',
  title: 'Blushing cup',
  category: 'reward',
  use: 'Play at the centre of a café order or gift when a little white cup blushes in thanks.',
  find: {
    en: ['pink blush on white cup', 'rosy cheeks on a mug', 'shy teacup', 'cute coffee cup smile', 'blushing porcelain cup', 'café hearts'],
    zh: ['白杯子泛起粉红腮红', '害羞的茶杯', '脸红的咖啡杯', '可爱杯子微笑', '爱心瓷杯'],
  },
  events: ['pickup.coin'],
  timing: 'once',
  duration: 1.65,
  extent: 1.65,
  extentMax: 2.2,
  kind: 'glow',
  objects: ['cup', 'face'],
  params: {
    size: { default: 1.85, min: 1.45, max: 2.1, about: 'Overall size of the cup and its expression.' },
    height: { default: 1, min: 0.8, max: 1.16, about: 'Depth of the bowl from a shallow teacup to a tall mug.' },
    handle: { default: 0.26, min: 0.19, max: 0.36, about: 'Width of the loop handle.' },
    radius: { default: 0.145, min: 0.095, max: 0.175, about: 'Radius of each rosy cheek at full blush.' },
    spread: { default: 0.304, min: 0.256, max: 0.335, about: 'Distance of each blush from the centre of the smile.' },
    onset: { default: 0.18, min: 0.07, max: 0.34, about: 'Fraction of the reaction before the cheek colour starts to spread.' },
    count: { default: 3, min: 1, max: 5, about: 'Number of heart puffs above the drink.' },
    heartSize: { default: 0.112, min: 0.075, max: 0.145, about: 'Size of the heart puffs relative to the cup.' },
  },
  variants: {
    strawberry: { about: 'A bright pink flush on white porcelain for a favourite order.', colors: { primary: '#ff588e', secondary: '#925476', accent: '#fffdfb', core: '#ffb4ca' }, params: { radius: 0.17, count: 5, height: 0.87 } },
    bashful: { about: 'A small, hesitant smile with just one heart for a shy thank you.', params: { size: 1.5, count: 1, onset: 0.31, heartSize: 0.14, radius: 0.11 }, speed: 0.83 },
    mint: { about: 'A tall mint mug with violet cheeks for an iced drink bonus.', colors: { primary: '#aa63da', secondary: '#244477', accent: '#acffed', core: '#e6b5ff' }, params: { height: 1.16, handle: 0.32, spread: 0.27, count: 2 }, speed: 1.25 },
  },
  build(fx) {
    const { size, height, handle, radius, spread, onset, count, heartSize } = fx.p as Record<'size' | 'height' | 'handle' | 'radius' | 'spread' | 'onset' | 'count' | 'heartSize', number>;
    const k = size * Math.sqrt(fx.intensity);
    const blinkAt = onset + 0.135;
    const scale = (u: number) => k * smooth(u / 0.155) * (1 + 0.065 * Math.exp(-((u - 0.16) ** 2) / 0.0023)) * smooth((0.97 - u) / 0.21);
    const bloom = (u: number) => smooth((u - onset) / 0.19) * (1 + 0.07 * Math.sin(17 * (u - onset))) * smooth((0.89 - u) / 0.23);
    const glazed = fx.recoloured('cup');
    fx.shape(porcelainCup, { name: 'cup', size: scale, color: glazed ? 'accent' : 'core', color2: 'primary', color3: 'secondary', glow: 0,
      p: { height, handle, tint: glazed ? (fx.recoloured('cup', true) ? 0.85 : 0.035) : -1 } });
    fx.shape(cupSmile, { name: 'face', size: scale, color: 'secondary', color2: 'core', color3: 'primary', glow: 0,
      p: { blink: u => smooth((0.085 - Math.abs(u - blinkAt)) / 0.051), smile: u => 0.4 + 0.8 * bloom(u) } });
    fx.shape(cupRouge, { name: 'blush', size: scale, color: fx.recoloured('blush') ? 'primary' : 'bad', color2: 'core', color3: 'accent', glow: 0,
      p: { spread, radius, bloom, tint: fx.recoloured('blush') ? 0 : 1 } });
    const hearts = Math.round(count);
    const side = fx.rand.range(0, 1) < 0.5 ? -1 : 1;
    for (let i = 0; i < hearts; i++) {
      const lane = side * (i - (hearts - 1) * 0.5);
      const start = onset + 0.063 + i * 0.037;
      const span = 0.385 + fx.rand.range(0, 1) * 0.065;
      const offset = fx.rand.range(0, 1) * 0.035;
      const phase = (u: number) => smooth((u - start) / span);
      fx.shape(cupHeart, { name: 'hearts', color: fx.recoloured('hearts') ? 'primary' : 'bad', color2: fx.recoloured('hearts') ? 'accent' : 'bad', color3: 'core', glow: 0,
        size: u => scale(u) * heartSize * (1 - 0.13 * Math.abs(lane)) * smooth((u - start) / 0.092) * smooth((start + span - u) / 0.17),
        pos: u => [k * (lane * (0.229 + 0.07 * phase(u)) - 0.105 + offset), k * (height * 0.415 + 0.32 * phase(u) + offset)],
        rot: u => -lane * (0.12 + 0.1 * phase(u)) });
    }
    fx.sound('hit', { at: 1.65 * blinkAt, volume: 0.16, pitch: 1.65 });
  },
});
