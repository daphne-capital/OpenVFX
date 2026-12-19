import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { dancingWick } from '../../shapes/dancing-wick.ts';

export default defineEffect({
  id: 'fire.dancing-gold-loops',
  title: 'Dancing flame with gold loops',
  category: 'fire',
  use: 'Centre a dancing flame on a reward or enchanted spot so its golden wake crosses itself in two loops.',
  find: {
    en: ['dancing flame trailing gold loops', 'figure eight fire wisp', 'golden infinity trail', 'looping flame ribbon'],
    zh: ['拖着金色光环的舞动火焰', '八字火焰轨迹', '金色火焰飘带', '飞舞的火苗'],
  },
  events: ['fire.burn'],
  timing: 'loop', duration: 3, release: 0.56,
  extent: 2.55, extentMax: 3.45,
  kind: 'sweep', objects: [], elemental: true,
  params: {
    span: { default: 1.78, min: 1.24, max: 2.35, about: 'Distance from the crossing to either turn.' },
    height: { default: 0.78, min: 0.48, max: 1.12, about: 'Height of each loop above its middle.' },
    flameSize: { default: 0.55, min: 0.36, max: 0.78, about: 'Half-height of the travelling flame.' },
    width: { default: 0.135, min: 0.075, max: 0.21, about: 'Breadth of the molten ribbon at the flame.' },
    memory: { default: 0.89, min: 0.57, max: 1, about: 'Fraction of a full dance kept in the trail.' },
    curl: { default: 0.15, min: 0.06, max: 0.26, about: 'Separation of the fine thread from the main loop.' },
    count: { default: 9, min: 4, max: 15, about: 'Number of glints caught in the wake.' },
  },
  variants: {
    firefly: { about: 'A small fast flame swings a short thread for a subtle pickup cue.',
      speed: 1.3, params: { span: 1.28, flameSize: 0.38, memory: 0.61, count: 5, width: 0.09 } },
    wishingStar: { about: 'A tall, slow double loop showers glints over a rare treasure.',
      speed: 0.75, params: { height: 1.1, count: 15, memory: 1, curl: 0.25, flameSize: 0.69 } },
    foxfire: { about: 'A low blue spirit flame writes a broad, close-knit trail.',
      colors: ['#42d7ff', '#404ad9', '#b0fff5', '#f1ffff'], params: { height: 0.5, width: 0.19, curl: 0.07, span: 2.15 } },
  },
  build(fx) {
    const { span, height, flameSize, width, memory, curl, count } = fx.p as Record<
      'span' | 'height' | 'flameSize' | 'width' | 'memory' | 'curl' | 'count', number>;
    const calm = fx.reduced;
    const phase = fx.rand.next() * TAU;
    const tilt = (fx.rand.next() - 0.5) * 0.36;
    const k = Math.sqrt(fx.intensity);
    const size = flameSize * k;
    const close = {
      size: keys([0, 1], [0.2, 0.85], [0.8, 0]),
      alpha: keys([0, 1], [0.52, 1], [0.8, 0]),
    };
    const dance = (u: number) => calm ? phase + 0.055 * Math.sin(TAU * u) : phase + TAU * u;
    // Both strands run through the foot of the flame. Sample the same curve backwards in time,
    // so the tip and the crossing agree even when a game seeks straight to a different frame.
    const trace = (s: number, u: number, strand = 0): Vec2 => {
      const a = dance(u) - (1 - s) * TAU * memory;
      const x = span * Math.sin(a);
      const y = height * Math.sin(2 * a) + tilt * x;
      const d = strand * curl * Math.sin(Math.PI * s) * Math.sin(3 * a + phase);
      return [x + d * Math.sin(2 * a), y + d * Math.cos(a)];
    };
    const path = (s: number, u: number) => trace(s, u);
    const taper = (s: number) => Math.sqrt(s) * (0.85 + 0.15 * Math.cos(4 * Math.PI * s));
    fx.ribbon({ name: 'wake', path, width: width * 1.72 * k, taper, segments: 100,
      color: fx.recoloured('wake') ? ['secondary', 'primary', 'secondary'] : ['secondary', 'gold', 'gold', 'bad'],
      glow: 0.1, close });
    fx.ribbon({ name: 'goldLoop', path, width: width * k, taper, segments: 100,
      color: ['gold', 'gold', 'gold', 'core'], glow: 0.38, close });
    fx.ribbon({ name: 'thread', path: (s, u) => trace(s, u, 1), width: width * 0.58 * k,
      taper: s => Math.sin(Math.PI * s) ** 0.55,
      color: fx.recoloured('thread') ? ['primary', 'accent', 'accent'] : ['gold', 'core', 'gold'],
      segments: 96, glow: 0.55, close });

    const n = Math.round(count * fx.intensity);
    for (let i = 0; i < n; i++) {
      const s = 0.09 + 0.86 * (i + fx.rand.next()) / n;
      const dx = (fx.rand.next() - 0.5) * 0.32;
      const dy = (fx.rand.next() - 0.5) * 0.68;
      const r = (0.085 + fx.rand.next() * 0.075) * k;
      const twinkle = (u: number) => r * (0.7 + 0.3 * Math.sin(phase + 21 * s + TAU * u * (calm ? 1 : 4)));
      fx.ribbon({ name: 'glints', path: (v, u) => {
        const [x, y] = trace(s, u);
        return [x + dx, y + dy + (2 * v - 1) * twinkle(u)];
      }, width: twinkle, taper: v => 1 - Math.abs(2 * v - 1), segments: 4,
      color: ['gold', 'accent', 'gold'], glow: 0.9, close });
    }
    const foot = (u: number) => trace(1, u);
    const flutter = (u: number) => phase + TAU * u * (calm ? 1 : 7);
    const bend = (u: number) => (calm ? 0 : -0.37 * Math.cos(dance(u))) + 0.08 * Math.sin(flutter(u));
    if (fx.look.edge > 0.2) {
      fx.shape(glow, { name: 'flame', pos: foot, size: size * 1.35, color: 'gold', color2: 'primary',
        p: { power: 2.4 }, alpha: 0.56, glow: 1, close });
    }
    fx.shape(dancingWick, {
      name: 'flame', pos: foot, size: [size, u => 1.44 * size * (1 + 0.055 * Math.cos(flutter(u)))],
      color: 'core', color2: 'gold', color3: fx.recoloured('flame') ? 'secondary' : 'bad',
      glow: 0.36, p: { bend, flutter }, close,
    });
    fx.sound('whoosh', { loop: true, pitch: 0.88, volume: 0.28 });
  },
});
