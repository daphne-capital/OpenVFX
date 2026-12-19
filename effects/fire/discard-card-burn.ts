import { defineEffect, fade, keys } from '../../core/index.ts';
import { cardCinder } from '../../shapes/fire-discard-card-burn.ts';

export default defineEffect({
  id: 'fire.discard-card-burn',
  title: 'Burn discarded card edges',
  category: 'fire',
  use: 'Play at the centre of a discarded playing card as its edges catch fire, with objects off to keep your own card art.',
  find: {
    en: ['burn discarded card edges', 'burning playing card', 'scorched card border', 'discard pile fire', 'singed paper rim', 'card exhaust embers'],
    zh: ['弃牌边缘燃烧', '卡牌烧边', '扑克牌燃烧', '卡牌消耗', '纸张焦边', '弃牌火星'],
  },
  events: ['ui.confirm'],
  timing: 'once', duration: 1.6, extent: 2.1, extentMax: 2.85,
  kind: 'rim', objects: ['card'], elemental: true,
  params: {
    height: { default: 2.48, min: 1.72, max: 3.1, about: 'Height of the card in effect units.' },
    aspect: { default: 0.7, min: 0.57, max: 0.88, about: 'Width of the card relative to its height.' },
    depth: { default: 0.14, min: 0.05, max: 0.23, about: 'How far the scalloped char cuts into the paper.' },
    heat: { default: 0.053, min: 0.026, max: 0.085, about: 'Thickness of the glowing seam at the torn edge.' },
    tongue: { default: 0.21, min: 0.09, max: 0.28, about: 'Reach of the flames beyond the edge.' },
    spreadTime: { default: 0.62, min: 0.35, max: 0.79, about: 'Seconds for the fire to climb from the foot to the crown.' },
    count: { default: 38, min: 14, max: 76, about: 'Number of flecks lofted from the four edges.' },
    buoyancy: { default: 3.2, min: 1.2, max: 5, about: 'Upward acceleration of loose embers.' },
  },
  variants: {
    smoulder: { about: 'A slow, narrow copper seam with only a few flecks for a quiet discard.', speed: 0.78,
      colors: ['#ff7e27', '#881c16', '#ffca65'], params: { spreadTime: 0.79, count: 15, tongue: 0.095, heat: 0.032 } },
    soulFire: { about: 'Long blue flames and a swarm of green sparks consume a banished card.',
      colors: ['#20deff', '#5638c8', '#bfff9c'], params: { depth: 0.21, tongue: 0.28, count: 68, spreadTime: 0.43 } },
    borderOnly: { about: 'A quick hot outline for a card that already has a face.', speed: 1.27,
      parts: { card: { off: true } }, params: { heat: 0.078, depth: 0.053, spreadTime: 0.37 } },
  },
  build(fx) {
    const { height, aspect, depth, heat, tongue, spreadTime, count, buoyancy } = fx.p as
      Record<'height' | 'aspect' | 'depth' | 'heat' | 'tongue' | 'spreadTime' | 'count' | 'buoyancy', number>;
    const size = height / 1.24;
    const span = aspect * 0.62;
    const grain = fx.rand.range(0.2, 16);
    const dur = 1.48;
    const clockRate = fx.reduced ? 1.1 : 4.3;
    const p = {
      span, depth, heat, tongue, grain,
      travel: keys([0, 0.035], [spreadTime / dur, 1.08], [1, 1.63]),
      clock: (u: number) => u * clockRate,
    };
    const close = keys([0, 1], [0.91, 1], [0.99, 0]);
    const common = { dur, size: (u: number) => size * close(u) };
    fx.shape(cardCinder, { ...common, name: 'card', color: 'primary', color2: 'secondary', color3: 'accent',
      glow: 0, p: { ...p, passId: 0 } });
    fx.shape(cardCinder, { ...common, name: 'flames', color: 'primary', color2: 'secondary', color3: 'accent',
      glow: 0.38, p: { ...p, passId: 2 } });
    fx.shape(cardCinder, { ...common, name: 'seam', color: 'primary', color2: 'secondary', color3: 'core',
      glow: 0.72, p: { ...p, passId: 1 } });

    // Release short flights only where the advancing front has reached paper.
    const w = span * size;
    const h = height / 2;
    for (let i = 0; i < 8; i++) {
      const cap = i === 0 || i === 7;
      const sign = i % 2 ? -1 : 1;
      const step = cap ? i / 7 : (Math.floor((i - 1) / 2) + 0.5) / 3;
      const y = h * (2 * step - 1);
      const at = 0.06 + step * spreadTime + fx.rand.range(0, 0.065);
      fx.sprites({ name: 'embers', at, emit: 0.19, sprite: 'spark', count: count * fx.intensity / 8,
        from: cap ? { shape: 'line', from: [-w * 0.93, y], to: [w * 0.93, y] }
          : { shape: 'line', from: [sign * w, y - h * 0.31], to: [sign * w, y + h * 0.31] },
        dir: cap ? (i ? 1.57 : -1.57) : (sign > 0 ? 0.4 : 2.74), spread: 1.75,
        life: [0.23, 0.44], gravity: -buoyancy, speed: [0.8, 1.86], drag: 2.4,
        size: [0.048, 0.084], aspect: [1.2, 2.1], sizeOver: keys([0, 0.48], [0.15, 1], [1, 0]),
        alphaOver: fade(0.08, 0.28), color: ['core', 'accent', 'primary', 'secondary'], glow: 0.8 });
    }
    fx.sound('whoosh', { at: 0.02, pitch: 0.84, volume: 0.37 });
    fx.sound('hit', { at: spreadTime, pitch: 1.65, volume: 0.14 });
  },
});
