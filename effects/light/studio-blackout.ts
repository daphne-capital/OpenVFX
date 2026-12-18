import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { studioHead, studioPool, studioShaft, studioTruss } from '../../shapes/studio-blackout.ts';

export default defineEffect({
  id: 'light.studio-blackout',
  title: 'Studio lights out',
  category: 'light',
  use: 'Centre on the set at the end of a shoot to cut the overhead spotlights one by one.',
  find: {
    en: ['studio lights turning off sequentially', 'stage lights going out one by one', 'spotlight blackout', 'end of shoot', 'theatre lighting rig shutdown'],
    zh: ['摄影棚灯光依次熄灭', '舞台聚光灯逐盏关闭', '演播室关灯', '剧场熄灯', '拍摄收工'],
  },
  events: ['level.complete', 'game.over'],
  timing: 'once', duration: 2.6,
  extent: 3.3, extentMax: 4.25,
  kind: 'lamprow', objects: ['truss', 'fixtures'],
  params: {
    count: { default: 4, min: 3, max: 6, about: 'Number of separately switched spotlights on the bar.' },
    span: { default: 5.8, min: 4.6, max: 7.2, about: 'Width of the overhead lighting truss in units.' },
    height: { default: 3.45, min: 2.25, max: 4.4, about: 'Throw from the lamp lenses to the studio floor.' },
    spread: { default: 0.94, min: 0.5, max: 1.17, about: 'Width of each pool relative to the space between lamps.' },
    aim: { default: 0.13, min: -0.16, max: 0.32, about: 'Tilt the outer beams inwards or use negative values to fan them out.' },
    sweep: { default: 1.54, min: 0.95, max: 1.76, about: 'Seconds between the first relay opening and the last.' },
    cooling: { default: 0.22, min: 0.1, max: 0.38, about: 'Seconds of residual light in each lens after the switch opens.' },
    reverse: { default: 0, min: 0, max: 1, about: 'Start at stage left below halfway and stage right above it.' },
  },
  variants: {
    curtainCall: {
      about: 'Three broad amber spots turn off from the right after the final bow.',
      colors: ['#ffb543', '#aa4735', '#ffe09b', '#fffbe7'],
      params: { count: 3, spread: 1.16, aim: 0.28, reverse: 1, cooling: 0.35 }, speed: 0.85,
    },
    runway: {
      about: 'Six narrow ice-blue shafts fan out and cut in quick succession along a catwalk.',
      colors: ['#8cd4fd', '#4054ae', '#65f7fa', '#f5ffff'],
      params: { count: 6, spread: 0.55, aim: -0.14, span: 6.4, sweep: 1.04, height: 4.1 }, speed: 1.2,
    },
    lowCeiling: {
      about: 'A short bank of pink and violet wash lights above a small recording booth with no floor in view.',
      colors: ['#f762af', '#7232ae', '#ffb490', '#fff5fa'],
      params: { height: 2.3, span: 4.7, count: 5, aim: 0, spread: 0.81 }, parts: { pools: { off: true } },
    },
  },
  build(fx) {
    const { count, span, height, spread, aim, sweep, cooling, reverse } = fx.p as Record<
      'count' | 'span' | 'height' | 'spread' | 'aim' | 'sweep' | 'cooling' | 'reverse', number>;
    const n = Math.round(count);
    const pitch = span / n;
    const head = Math.min(0.66, pitch * 0.44);
    const lensY = (height - 1.24 * head) * 0.5;
    const floorY = lensY - height;
    const k = Math.sqrt(fx.intensity);
    const end = 0.23 + sweep + cooling;
    const scale = (u: number) => k * (1 - ease.smooth(clamp01((fx.duration * u - end) / (2.5 - end))));
    const length = (v: number) => (u: number) => scale(u) * v;
    const place = (x: number, y: number) => [k * x, k * y] as const;
    const railY = lensY + 1.24 * head;
    fx.shape(studioTruss, {
      name: 'truss', size: [span * 0.56 * k, length(0.407 * head)], pos: place(0, railY),
      color: 'secondary', color2: 'primary', color3: 'accent', glow: 0, p: { bays: 2 * n },
    });

    for (let i = 0; i < n; i++) {
      const order = reverse < 0.5 ? i : n - 1 - i;
      const cut = 0.23 + sweep * order / (n - 1);
      const x = (i - (n - 1) / 2) * pitch;
      const offset = -x * aim + pitch * fx.rand.range(-0.04, 0.04);
      const radius = pitch * spread * 0.5;
      const box = (radius + Math.abs(offset)) * 1.08;
      const phase = fx.rand.range(0, 6.28);
      // The projected light and its footprint extinguish together; the filament cools more slowly.
      const fade = cooling * (fx.reduced ? 0.9 : 0.56);
      const beam = (u: number) => 1 - ease.smooth(clamp01((u * fx.duration - cut) / fade));
      fx.shape(studioShaft, {
        name: 'beams', size: [length(box), length(height / 1.81)], pos: place(x, lensY - height * 0.94 / 1.81),
        color: 'primary', color2: 'secondary', color3: 'accent', alpha: u => beam(u) > 0 ? 1 : 0, glow: 0.45,
        p: { throat: 0.34 * head / box, aim: offset / box, fan: radius / box, power: beam, phase },
      });
      fx.shape(studioPool, {
        name: 'pools', pos: place(x + offset, floorY),
        size: [u => scale(u) * radius * 1.17 * beam(u), u => scale(u) * radius * 0.31 * beam(u)],
        color: 'accent', color2: 'primary', color3: 'core', glow: 0.46,
      });
      fx.sound('click', { at: cut, pitch: 1.03 - 0.32 * order / (n - 1), volume: 0.38 });
    }
    const bank = {
      size: [span * 0.5 * k, length(1.4 * head)] as const,
      pos: (u: number) => [0, railY * k - 0.9 * head * scale(u)] as const,
      p: {
        count: n, widthRatio: (u: number) => pitch * k / Math.max(0.001, head * scale(u)),
        elapsed: (u: number) => u * fx.duration - 0.23, sweep, cooling, reverse: Math.round(reverse),
      },
    };
    fx.shape(studioHead, {
      ...bank, name: 'fixtures', color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
    });
    fx.shape(studioHead, {
      ...bank, name: 'lenses', color: 'accent', color2: 'core', glow: 0.84, p: { ...bank.p, lens: 1 },
      alpha: u => u * fx.duration < end ? 1 : 0,
    });
  },
});
