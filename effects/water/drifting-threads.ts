import { defineEffect, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';

type ThreadParam = 'count' | 'width' | 'length' | 'travel' | 'spread' | 'curl' | 'bubbles';

function drift(fx: Fx<ThreadParam>, calm: boolean) {
  const p = fx.p;
  const n = Math.max(2, Math.round(p.count * Math.sqrt(fx.intensity)));
  const close = { size: keys([0, 1], [0.2, 0.51], [0.54, 0]) };
  const flat = fx.look.solid > 0;
  const strength = calm ? 0.19 : 1;
  const start = fx.rand.next();
  for (let i = 0; i < n; i++) {
    const lane = ((i * 0.618 + 0.5) % 1 - 0.5) * 2;
    const offset = (start + i / n) % 1;
    const phase = fx.rand.next() * TAU;
    const length = p.length * (i === 0 ? 1 : 0.65 + 0.35 * fx.rand.next());
    const flex = 5 + 2.6 * fx.rand.next();
    const width = p.width * (1 - 0.25 * Math.abs(lane)) * (flat ? 1.48 : 1.15);
    const age = (u: number) => (u + offset) % 1;
    const full = fade(0.18, 0.21);
    const weight = (u: number) => width * (calm ? 0.86 : full(age(u)));
    // The slack end doubles back as the faster water pulls the tip ahead.
    const path = (s: number, u: number): Vec2 => {
      const t = calm ? 0.5 + 0.12 * Math.sin(TAU * u + phase) : age(u);
      const bend = phase + flex * s - TAU * t;
      const curl = p.curl * (1.12 - 0.4 * s);
      return [
        p.travel * (t - 0.5) + length * (s - 0.5) + 0.32 * curl * Math.cos(bend),
        p.spread * lane + curl * Math.sin(bend) + 0.1 * Math.sin(12 * s - phase - 9 * t)
          + 0.22 * Math.sin(phase + TAU * t + 2 * s),
      ];
    };
    const taper = (s: number) => Math.pow(Math.sin(Math.PI * s), 0.36) * (0.79 + 0.34 * s);
    const strand = {
      path, segments: 21, head: 1, tail: 0, taper,
      close: { ...close, alpha: keys([0, 1], [0.35, 1], [0.6, 0]) },
    };
    fx.ribbon({
      ...strand, name: 'wake', width: u => weight(u) * (flat ? 1.45 : 2.6),
      color: ['secondary', 'secondary', 'accent', 'accent'], alpha: flat ? 1 : 0.45, glow: 0.27,
    });
    fx.ribbon({
      ...strand, name: 'threads', width: weight,
      color: ['primary', 'primary', 'core', 'core', 'core', 'core', 'primary'], glow: 0.77,
    });
  }
  fx.sprites({
    name: 'bubbles', sprite: 'ring', from: { shape: 'box', w: 3.2, h: 1.55 },
    rate: p.bubbles * fx.intensity, life: [1.2, 2], size: [0.065, 0.15],
    gravity: -0.5 * strength, dir: 0, spread: 0.32, speed: [0.1 * strength, 0.38 * strength],
    alphaOver: fade(0.22, 0.35), color: ['accent', 'primary', 'core'], glow: 0.48, close,
  });
  fx.sound('rain', { loop: true, volume: 0.12, pitch: 0.62 });
}

export default defineEffect({
  id: 'water.drifting-threads',
  title: 'Drifting white threads in water',
  category: 'water',
  use: 'Centre on a slow underwater current to show pale strands of suspended fibre curling downstream.',
  find: {
    en: ['drifting white threads in water', 'underwater filaments', 'floating silk fibres', 'wisps in a current'],
    zh: ['水中漂浮的白丝', '随水流飘动的纤维', '水下丝线'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: 4,
  release: 0.65,
  extent: 2.9,
  extentMax: 3.7,
  kind: 'trail',
  objects: [],
  params: {
    count: { default: 7, min: 3, max: 10, about: 'Number of drifting filaments.' },
    width: { default: 0.115, min: 0.074, max: 0.17, about: 'Thickness of each filament.' },
    length: { default: 3.1, min: 1.9, max: 3.8, about: 'Length of the longest thread.' },
    travel: { default: 2.4, min: 1.2, max: 3.2, about: 'Distance carried downstream per cycle.' },
    spread: { default: 1.28, min: 0.19, max: 1.75, about: 'Vertical separation of the currents.' },
    curl: { default: 0.37, min: 0.12, max: 0.63, about: 'Radius of the eddies twisting the loose ends.' },
    bubbles: { default: 9, min: 3, max: 18, about: 'Air bubbles released per second.' },
  },
  variants: {
    lightTrail: { about: 'A tight white streak slips through water behind a passing light.',
      colors: ['#c1f6ff', '#3674ae', '#e6fffe', '#ffffff'], speed: 1.55,
      params: { count: 3, spread: 0.19, width: 0.13, curl: 0.12, length: 3.8, travel: 3.2 } },
    vortex: { about: 'Loose curls tangle together in churning turquoise water.',
      colors: ['#10dfd2', '#188eaa', '#7bfbb6'], params: { curl: 0.63, length: 2, count: 10, bubbles: 17 } },
    silk: { about: 'Long, widely spaced strands of golden silk float in still water.',
      colors: ['#ffd989', '#b56839', '#fff2b9'], speed: 0.6,
      params: { spread: 1.75, travel: 1.2, length: 3.8, bubbles: 3, count: 5 } },
    silkUpdraft: { about: 'Slender sunlit silk threads curl upward on a warm rising air current.',
      colors: ['#ffe8b0', '#e09b42', '#fff7dc', '#ffffff'], speed: 1.25,
      params: { count: 3, width: 0.085, length: 3.5, travel: 2.9, spread: 0.65, curl: 0.48 },
      parts: { threads: { rotation: 1.5708, size: 1 }, wake: { rotation: 1.5708, opacity: 0.48, size: 0.9 }, bubbles: { off: true } } },
    silverSilk: { about: 'Fine silver gossamer silk threads float gently upward in open air.',
      colors: ['#d2d8de', '#646e78', '#edf1f5', '#ffffff'], speed: 0.75,
      params: { count: 7, width: 0.095, length: 3.4, travel: 1.9, spread: 1.45, curl: 0.26 },
      parts: { threads: { rotation: 1.5708, size: 1 }, wake: { rotation: 1.5708, opacity: 0.55, size: 0.9 }, bubbles: { off: true } } },
    thrashingWorms: { about: 'Tiny pink worms thrash in tight curves among rising bubbles.',
      colors: ['#bc354f', '#80334c', '#40c5f1', '#ffa481'], speed: 4.8, scale: 0.58, glow: 0.08,
      params: { count: 5, width: 0.17, length: 1.9, travel: 1.6, spread: 1.75, curl: 0.49, bubbles: 10 },
      parts: { threads: { size: 1.45 }, wake: { opacity: 0.48, size: 0.85 }, bubbles: { size: 1.6 } } },
    twistingFibers: { about: 'Pale dry fibers twist tightly together along a horizontal bridge span.',
      colors: ['#d9ccb0', '#7a6648', '#e8dec5', '#f8f3e3'], speed: 0.95, glow: 0.15,
      params: { count: 9, width: 0.085, length: 3.8, travel: 1.5, spread: 0.19, curl: 0.34 },
      parts: { threads: { size: 1 }, wake: { opacity: 0.58, size: 0.85 }, bubbles: { off: true } } },
    greenVeil: { about: 'A translucent green veil ripples slowly downstream among rising bubbles.',
      colors: ['#6acb96', '#0e885d', '#57dd78', '#c8ffe6'], speed: 0.64, glow: 0.12,
      params: { count: 10, width: 0.17, length: 3.8, travel: 1.55, spread: 0.46, curl: 0.24, bubbles: 5 },
      parts: { threads: { opacity: 0.085, size: 1.4 }, wake: { opacity: 0.61, size: 2.5 }, bubbles: { size: 1.05 } } },
    floatingCloth: { about: 'Rose silk floats on a breeze, curling back in broad folds.',
      colors: ['#83123d', '#790f39', '#c93152', '#ec7067'], speed: 0.78, glow: 0,
      params: { count: 8, width: 0.17, length: 3.6, travel: 1.2, spread: 0.19, curl: 0.32 },
      parts: { threads: { size: 3.2, rotation: 0.24, opacity: 0.52 }, wake: { size: 2.7, rotation: 0.24 }, bubbles: { off: true } } },
    planktonGlow: { about: 'Pale blue bioluminescent plankton drift through the water in glowing swirls.',
      colors: ['#a5dcff', '#459fff', '#8cd7ff', '#d0f4ff'], speed: 0.72, glow: 2.8, density: 2.8,
      params: { count: 5, width: 0.15, length: 2.6, travel: 1.85, spread: 0.96, curl: 0.24, bubbles: 18 },
      parts: { threads: { opacity: 0.24, size: 0.85 }, wake: { opacity: 0.8, size: 2 }, bubbles: { size: 0.52 } } },
  },
  build(fx) { drift(fx, false); },
  reduced(fx) { drift(fx, true); },
});
