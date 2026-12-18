import { defineEffect, fall, keys } from '../../core/index.ts';
import { claspGlint, coffer, cofferSeam } from '../../shapes/chest-closing-light-seam.ts';

export default defineEffect({
  id: 'reward.chest-closing-light-seam',
  title: 'Chest closing light seam',
  category: 'reward',
  use: 'Place at the latch as a treasure chest closes to squeeze its last strip of light into a single glint.',
  find: {
    en: ['chest closing light seam', 'treasure chest shuts', 'loot box lid closing', 'light pinches into latch', 'chest seal glimmer'],
    zh: ['宝箱关闭光缝', '宝箱合盖', '箱盖缝隙收光', '宝箱上锁闪光'],
  },
  events: ['ui.confirm'],
  timing: 'once', duration: 1, elemental: true,
  extent: 1.65, extentMax: 2.1,
  kind: 'glow', objects: ['chest'],
  params: {
    span: { default: 1.55, min: 1, max: 1.95, about: 'Scale the coffer and its matching seam together.' },
    gap: { default: 0.29, min: 0.14, max: 0.43, about: 'How far above the rim the lid starts.' },
    closeTime: { default: 0.46, min: 0.28, max: 0.55, about: 'Seconds until the lid strikes the rim.' },
    thickness: { default: 0.043, min: 0.022, max: 0.085, about: 'Thickness of light spilling over the closed lips.' },
    glint: { default: 0.52, min: 0.3, max: 0.72, about: 'Reach of the final reflection on the latch.' },
    count: { default: 9, min: 3, max: 17, about: 'Number of flecks squeezed out at contact.' },
    depth: { default: 0.49, min: 0.33, max: 0.64, about: 'Height of the front panel below the seam.' },
  },
  variants: {
    trinket: { about: 'A small jewel box snaps shut with a thin pink glimmer.', colors: ['#f65a9d', '#793daa', '#ffb58d'], params: { span: 1.05, closeTime: 0.29, gap: 0.16, count: 4 } },
    vault: { about: 'A deep iron vault closes slowly on a wide blue beam.', colors: ['#4ca2ff', '#293984', '#76f6ff'], params: { depth: 0.63, span: 1.84, thickness: 0.08, closeTime: 0.54 } },
    jackpot: { about: 'A shower of gold flecks and a large glint mark a rare reward.', colors: ['#ffa420', '#b23815', '#ffdf63'], params: { gap: 0.42, count: 17, glint: 0.62 } },
  },
  build(fx) {
    const { span, gap, closeTime, thickness, glint, count, depth } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const shut = (t: number) => gap * (1 - Math.min(1, t / closeTime) ** 2.6);
    const seal = closeTime + 0.22;
    const settle = (u: number) => {
      const t = Math.max(0, (u - 0.76) / 0.21);
      return span * Math.max(0, 1 - t * t * (3 - 2 * Math.min(t, 1)));
    };
    fx.shape(coffer, {
      name: 'chest', dur: 1, size: settle, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { gap: shut, depth },
    });
    fx.shape(cofferSeam, {
      name: 'seam', dur: seal, size: span, color: 'primary', color2: 'accent', color3: 'core', glow: 0.48,
      p: {
        gap: u => shut(u * seal),
        span: u => 0.79 * (1 - Math.max(0, (u * seal - closeTime) / 0.22) ** 1.5),
        lip: u => thickness * k * (1 + 0.65 * Math.exp(-(((u * seal - closeTime) / 0.06) ** 2))),
      },
    });
    fx.sprites({
      name: 'flecks', at: closeTime, sprite: 'spark', count: count * fx.intensity, emit: 0.055,
      size: [0.05, 0.079], aspect: [1.5, 2.6], life: [0.19, 0.34], dir: Math.PI / 2, spread: 3.4,
      speed: [3.9, 6.1], drag: 2.6, gravity: 7, sizeOver: fall(0.32), color: ['core', 'accent', 'primary'], glow: 0.8,
    });
    fx.shape(claspGlint, {
      name: 'glint', at: closeTime + 0.1, dur: 0.32, color: 'accent', color2: 'core', glow: 0.65,
      size: keys([0, 0], [0.31, glint * k], [0.57, glint * k * 0.68], [1, 0]),
    });
    fx.sound('hit', { at: closeTime });
    fx.signal('closed', closeTime);
  },
});
