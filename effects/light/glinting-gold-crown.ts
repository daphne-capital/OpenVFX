import { defineEffect, ease } from '../../core/index.ts';
import { coronet, crownGlints } from '../../shapes/glinting-gold-crown.ts';

export default defineEffect({
  id: 'light.glinting-gold-crown',
  title: 'Glinting gold light crown',
  category: 'light',
  use: 'Place just above the winner’s head to mark a victory or a new rank with a crown of light.',
  find: {
    en: ['glinting gold light crown', 'sparkling golden crown', 'royal diadem', 'winner crown shine', 'coronation', 'rank up tiara'],
    zh: ['金光闪烁的皇冠', '金色王冠', '加冕特效', '冠军皇冠', '升级冠冕'],
  },
  events: ['victory', 'levelup'],
  timing: 'once',
  duration: 1.6,
  extent: 1.65,
  extentMax: 2.2,
  kind: 'glints',
  objects: ['crown'],
  params: {
    radius: { default: 1.32, min: 0.9, max: 1.75, about: 'Size of the crown and the span of its lights.' },
    height: { default: 1, min: 0.65, max: 1.25, about: 'Height of the five peaks above the band.' },
    band: { default: 0.18, min: 0.11, max: 0.24, about: 'Depth of the curved lower band.' },
    jewel: { default: 0.125, min: 0.07, max: 0.17, about: 'Length of the diamond cuts.' },
    ray: { default: 0.21, min: 0.12, max: 0.29, about: 'Reach of the four-point glints.' },
    sweep: { default: 0.52, min: 0.33, max: 0.66, about: 'Share of the play taken by the passing reflection.' },
    count: { default: 16, min: 6, max: 30, about: 'Number of flecks shed around the crown.' },
  },
  variants: {
    princess: { about: 'A low rose tiara with larger stones for a small reward.', colors: ['#ff8ba8','#aa315c','#fff1dc'], params: { height: 0.68, radius: 1, jewel: 0.16, count: 8 } },
    iceQueen: { about: 'Tall silver-blue points with long frosted rays for a winter champion.', colors: ['#8deeff','#4074c9','#fcffff'], params: { height: 1.25, band: 0.12, ray: 0.28, sweep: 0.64 } },
    grandPrize: { about: 'A broad, heavy crown shedding a dense shower of light at the final victory.', params: { radius: 1.65, band: 0.23, count: 30, sweep: 0.36 }, speed: 0.83 },
  },
  build(fx) {
    const { radius, height, band, jewel, ray, sweep, count } = fx.p;
    const r = radius * Math.sqrt(fx.intensity);
    const size = (u: number) => {
      const open = ease.outCubic(Math.min(1, u / 0.2));
      const close = Math.max(0, Math.min(1, (0.95 - u) / 0.23));
      return r * open * close * close * (3 - 2 * close);
    };
    const travel = (u: number) => -1.25 + 2.4 * Math.min(1, Math.max(0, (u - 0.115) / sweep));
    fx.shape(coronet, {
      name: 'crown', size, color: 'gold', color2: fx.recoloured('crown') ? 'secondary' : 'gold', color3: 'core',
      p: { height, band, jewel, sweep: travel }, glow: 0.12,
    });
    fx.shape(crownGlints, {
      name: 'glints', size, color: 'gold', color2: 'core', glow: 0.92,
      p: { height, ray, sweep: travel },
    });
    const fleck = r / (1 + 0.43 * fx.look.solid);
    fx.sprites({
      name: 'flecks', sprite: 'flare', count: count * fx.intensity, at: 0.16, emit: 0.7,
      from: { shape: 'ring', r: 0.66 * r }, life: [0.34, 0.62], speed: [0.18*r, 0.61*r], drag: 2,
      gravity: -0.65, size: [0.068*fleck, 0.142*fleck], sizeOver: u => Math.sin(Math.PI*u),
      color: ['gold', 'core', 'gold'], glow: 0.8,
    });
    fx.sound('chime' as Parameters<typeof fx.sound>[0], { at: 0.14 });
  },
});
