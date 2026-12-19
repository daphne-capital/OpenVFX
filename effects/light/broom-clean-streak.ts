import { defineEffect, bump } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { boundBroom } from '../../shapes/bound-broom.ts';

function smooth(x: number) {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'light.broom-clean-streak',
  title: 'Broom sweeping a glowing clean streak',
  category: 'light',
  use: 'Play at the middle of a patch of floor when a broom sweeps it clean from left to right.',
  find: {
    en: ['broom leaves glowing clean streak', 'sweep floor sparkling clean', 'magic broom trail', 'shiny stripe behind bristles'],
    zh: ['扫帚扫出发光的干净痕迹', '扫地闪光', '魔法扫把拖尾', '扫过的地面闪闪发亮'],
  },
  events: ['dash'],
  timing: 'once', duration: 1.48, extent: 2.48, extentMax: 3.28, center: [0, 0.76],
  kind: 'sweep', objects: ['broom'], elemental: true,
  params: {
    length: { default: 3.1, min: 2.1, max: 4.25, about: 'Distance covered by the broom across the floor.' },
    width: { default: 0.52, min: 0.31, max: 0.75, about: 'Width of the bright cleaned lane and spread of the bristles.' },
    bend: { default: 0.42, min: 0.1, max: 0.7, about: 'Height of the ends of the sweep above its middle.' },
    sweep: { default: 0.72, min: 0.46, max: 0.92, about: 'Seconds spent pushing the broom along the floor.' },
    brush: { default: 0.92, min: 0.65, max: 1.12, about: 'Size of the broom from the tips to the grip.' },
    count: { default: 6, min: 3, max: 9, about: 'Number of glints that travel down the newly polished strip.' },
    sparkle: { default: 0.31, min: 0.19, max: 0.41, about: 'Reach of each four-point reflection.' },
  },
  variants: {
    whisk: { about: 'A quick flick of a little hand broom for a small spill.', speed: 1.25, params: { brush: 0.68, width: 0.33, length: 2.2, bend: 0.18, count: 3 } },
    ballroom: { about: 'A long curved pass leaves a wide lane of champagne light.', colors: ['#ffcf69', '#b35325', '#fff2af'], params: { bend: 0.66, width: 0.72, length: 4, sweep: 0.9, brush: 1.1 } },
    stardust: { about: 'Large icy stars twinkle in a violet trail after a magical sweep.', colors: ['#a082ff', '#5630ac', '#61f6ff'], params: { count: 9, sparkle: 0.35, sweep: 0.52, bend: 0.53 } },
  },
  build(fx) {
    const { length, width, bend, sweep, brush, count, sparkle } = fx.p as Record<
      'length' | 'width' | 'bend' | 'sweep' | 'brush' | 'count' | 'sparkle', number>;
    const k = Math.sqrt(fx.intensity);
    const calm = fx.reduced;
    const travel = (s: number) => (s - 0.5) * length * k * (calm ? 0.6 : 1);
    const floor = (s: number) => bend * k * (2 * s - 1) ** 2;
    const phase = (t: number) => smooth((t - 0.085) / sweep);
    const end = 1.4;
    const head = (u: number) => phase(u * end);
    const tail = (u: number) => smooth((u * end - 0.48 - sweep * 0.64) / (0.92 - sweep * 0.64));
    const weight = (u: number) => k * width * (1 - smooth((u - 0.7) / 0.28));
    const edge = (s: number) => 0.38 + 0.62 * smooth(s / 0.16) * smooth((1 - s) / 0.12);
    const track = (s: number): [number, number] => [travel(s), floor(s)];
    const lane = { dur: end, head, tail, taper: edge, segments: 30, path: track };
    fx.ribbon({ ...lane, name: 'polish', width: u => weight(u) * 1.17, color: 'secondary', glow: 0.12 });
    fx.ribbon({ ...lane, name: 'polish', width: weight, color: ['accent', 'primary', 'secondary', 'secondary', 'primary', 'accent'], glow: 0.45 });
    fx.ribbon({ ...lane, name: 'shine', width: u => weight(u) * 0.46, color: ['primary', 'core', 'core', 'accent'], glow: 0.84 });
    // Each tine lays a separate hairline just outside the polished centre.
    for (const sign of [-1, 1]) {
      const offset = sign * fx.rand.range(0.74, 0.86);
      const skip = sign < 0 ? 0.06 : 0.22;
      fx.ribbon({ ...lane, name: 'filaments', color: ['secondary', 'accent', 'core'], glow: 0.62,
        tail: u => Math.min(head(u), tail(u) + skip), width: u => weight(u) * 0.12,
        path: (s, u) => [travel(s), floor(s) + offset * weight(u) * edge(s)] });
    }
    const stars = Math.max(2, Math.round(count * k * (calm ? 0.55 : 1)));
    const pulse = bump(0.38);
    for (let i = 0; i < stars; i++) {
      const step = (i + fx.rand.range(0.32, 0.68)) / stars;
      const s = smooth(0.11 + 0.78 * step);
      const at = 0.19 + sweep * (0.11 + 0.78 * step) + step * 0.095;
      const r = sparkle * k * fx.rand.range(0.75, 1.23);
      const pos = [travel(s), floor(s) + (i % 2 ? 1 : -1) * width * k * fx.rand.range(0.63, 0.97)] as const;
      fx.shape(burst, { name: 'glints', at, dur: 0.34, pos, size: u => r * pulse(u),
        rot: fx.rand.range(-0.18, 0.18), color: 'core', color2: 'accent', glow: 0.88,
        p: { spikes: 4, inner: 0.28, sharp: 1.5, jitter: 0 } });
    }
    const dur = sweep + 0.33;
    const mark = (u: number) => phase(u * dur);
    const size = (u: number) => k * brush * smooth(u * dur / 0.11) * (1 - smooth((u * dur - sweep - 0.105) / 0.225));
    if (fx.look.edge > 0.2) {
      fx.shape(glow, { name: 'shine', dur, pos: u => track(mark(u)), size: u => size(u) * width * 1.5,
        color: 'primary', color2: 'core', glow: 0.92, alpha: 0.64 });
    }
    const lean = fx.rand.range(0.44, 0.59);
    fx.shape(boundBroom, { name: 'broom', dur, size,
      pos: u => [travel(mark(u)), floor(mark(u)) + 0.81 * size(u)],
      color: 'accent', color2: 'secondary', color3: 'primary', glow: 0,
      p: { lean: u => lean - 0.86 * mark(u), fan: 0.36 + width * 0.48,
        flex: u => 0.035 + (calm ? 0 : 0.15 * Math.sin(Math.PI * mark(u))) } });
    fx.sound('whoosh', { at: 0.085, volume: 0.52 });
  },
});
