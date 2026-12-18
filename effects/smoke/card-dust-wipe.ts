import { defineEffect, fall } from '../../core/index.ts';
import { brushCloud, cardPowder, pipCard } from '../../shapes/card-dust-wipe.ts';

export default defineEffect({
  id: 'smoke.card-dust-wipe',
  title: 'Dust wiped off a card',
  category: 'smoke',
  use: 'Play at the centre of a dusty collectible to brush a cloud off its face and reveal the suit underneath.',
  find: {
    en: ['dust cloud wiped off card', 'brush dirt off a playing card', 'dusty card reveal', 'sweep powder off a collectible', 'clean card face'],
    zh: ['擦去卡牌上的灰尘', '掸掉扑克牌上的尘土', '卡片扬尘', '清扫卡面', '拂尘显牌'],
  },
  events: ['ui.select'],
  timing: 'once',
  duration: 1.35,
  kind: 'vapour',
  objects: ['card'],
  extent: 2.14,
  extentMax: 2.72,
  params: {
    radius: { default: 1.14, min: 0.85, max: 1.35, about: 'Half-height of the card and its dusting area.' },
    breadth: { default: 0.65, min: 0.51, max: 0.82, about: 'Width of the card relative to its height.' },
    seal: { default: 1, min: 0.6, max: 1.22, about: 'Size of the diamond exposed by the brush.' },
    sweep: { default: 0.52, min: 0.34, max: 0.64, about: 'Seconds for the brush to pass over the face.' },
    rake: { default: 0.28, min: -0.42, max: 0.49, about: 'Slant of the moving edge, with the upper corner leading at negative values.' },
    count: { default: 56, min: 24, max: 100, about: 'Number of fine grains swept loose across the card.' },
    size: { default: 0.23, min: 0.14, max: 0.32, about: 'Radius of the rolling tufts of powder.' },
    speed: { default: 3.9, min: 2.2, max: 5.4, about: 'Outward speed of the brush plume.' },
  },
  variants: {
    antique: { about: 'Brush a thick ochre coating from an old sepia treasure card.', colors: ['#e8b16c', '#653d35', '#ffe5ac'], params: { size: 0.31, count: 94, sweep: 0.62 } },
    quickFlick: { about: 'Snap a thin powder veil off a small card in a hurry.', scale: 0.76, speed: 1.35, params: { sweep: 0.36, speed: 5.2, size: 0.16, count: 35, rake: -0.38 } },
    frost: { about: 'Clear a broad ice-blue card with a slow flurry of snow dust.', colors: ['#90e5ff', '#334f89', '#d5fff3'], params: { breadth: 0.79, seal: 0.7, speed: 2.7, count: 85 }, speed: 0.85 },
  },
  build(fx) {
    const { radius, breadth, seal, sweep, rake, count, size, speed } = fx.p as Record<'radius' | 'breadth' | 'seal' | 'sweep' | 'rake' | 'count' | 'size' | 'speed', number>;
    const k = Math.sqrt(fx.intensity);
    const start = 0.055;
    const span = 1.24 + Math.abs(rake);
    const end = start + sweep;
    const close = fall(0.72, t => t * t * (3 - 2 * t));
    fx.shape(pipCard, {
      name: 'card', dur: 1.22, size: u => radius * close(u),
      color: 'secondary', color2: 'primary', color3: 'accent', p: { breadth, seal },
    });
    fx.shape(cardPowder, {
      name: 'coating', dur: end, size: radius, color: 'secondary', color2: 'accent', color3: 'core',
      p: { breadth, rake, sweep: u => span * (2 * Math.max(0, (u * end - start) / sweep) - 1) },
    });

    // The powder ridge follows the same edge as the coating until it rolls off the right side.
    const plumeTime = sweep + 0.45;
    const cloudBox = Math.max(1.13 * radius, 0.81 * radius * breadth + speed * 0.22) + 2 * size * k;
    fx.shape(brushCloud, {
      name: 'cloud', at: start, dur: plumeTime, size: cloudBox,
      color: 'secondary', color2: 'accent', color3: 'core',
      p: {
        box: cloudBox / radius, breadth, rake, size: size * k / radius, reach: speed * 0.24 / radius,
        sweep: u => {
          const t = u * plumeTime;
          return t < sweep ? span * (2 * t / sweep - 1) : span + (t - sweep) * 7.4;
        },
      },
    });
    fx.sprites({
      name: 'grains', at: start + 0.27 * sweep, emit: sweep * 0.74,
      from: { shape: 'disc', r: 0.52 * radius }, count: count * fx.intensity, sprite: 'mote', life: [0.29, 0.58],
      dir: 0.26, spread: 0.76, speed: [0.76 * speed, 1.37 * speed], gravity: 3.9, drag: 3.4,
      size: [0.029 * k, 0.071 * k], sizeOver: fall(0.36), color: ['core', 'accent', 'primary'], glow: 0.18,
    });
    fx.sound('hit', { at: start + sweep * 0.27, volume: 0.18, pitch: 1.32 });
  },
});
