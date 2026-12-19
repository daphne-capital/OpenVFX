import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { flowerVeil, mistBlossom, mistSprig } from '../../shapes/ambient-flower-mist.ts';

type Params = 'count' | 'spread' | 'radius' | 'petals' | 'height' | 'rise' | 'curl' | 'clearTime';

function reveal(fx: Fx<Params>, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const n = Math.round(p.count);
  const flat = fx.look.solid > 0;
  const coolFlowers = flat && !fx.recoloured('flowers');
  const coolMist = flat && !fx.recoloured('mist');
  const motion = calm ? 0.32 : 1;
  const bed = Array.from({ length: n }, (_, i) => {
    const t = 2 * i / (n - 1) - 1;
    const x = t * p.spread;
    const y = (0.77 + 0.27 * (1 - Math.abs(t)) + (i % 2 ? -0.18 : 0.14) + fx.rand.range(-0.06, 0.06)) * p.height;
    const r = p.radius * (1 - 0.19 * Math.abs(t)) * fx.rand.range(0.9, 1.09);
    const at = (0.09 + 0.08 * Math.abs(t) + fx.rand.range(0, 0.055)) * p.clearTime;
    const dur = fx.duration - at - 0.09 - Math.abs(t) * 0.14;
    const tilt = fx.rand.angle();
    const bend = fx.rand.range(-0.19, 0.19);
    const grow = keys([0, 0], [0.16, 1], [0.76, 1], [0.88, 0.76], [1, 0]);
    const sway = (u: number) => 0.045 * motion * Math.sin(6.28 * u + tilt);
    return { x, y, r, at, dur, tilt, bend, grow, sway };
  });
  for (const b of bed) {
    fx.shape(mistSprig, {
      name: 'foliage', at: b.at, dur: b.dur,
      pos: u => [(b.x + b.sway(u)) * k, b.y * b.grow(u) * 0.5 * k],
      size: [u => 0.6864 * b.grow(u) * k, u => 0.726 * b.y * b.grow(u) * k],
      color: 'secondary', color2: 'accent', color3: 'core', p: { bend: b.bend },
    });
  }
  for (const b of bed) {
    fx.shape(mistBlossom, {
      name: 'flowers', at: b.at, dur: b.dur,
      pos: u => [(b.x + b.sway(u)) * k, b.y * b.grow(u) * k],
      size: u => k * b.r * b.grow(u) * ease.outCubic(Math.min(1, u / 0.25)),
      rot: u => b.tilt + motion * 0.27 * Math.sin(u * 5),
      color: coolFlowers ? 'accent' : 'primary', color2: coolFlowers ? 'accent' : 'secondary', color3: 'core', p: { petals: Math.round(p.petals) },
    });
  }
  for (let i = 0; i < 3; i++) {
    const side = i - 1;
    const phase = fx.rand.range(0, 6);
    const bank = side === 0;
    const reach = (p.spread + 0.72) * k;
    const dur = p.clearTime * (bank ? 0.86 : 1.03 + side * 0.08);
    const lift = p.rise * (calm ? 0.44 : 1) * (bank ? 1 : 0.82);
    const volume = keys([0, 0.45], [0.12, 1], [0.48, 1], [0.82, 0.66], [1, 0]);
    fx.shape(flowerVeil, {
      name: bank ? 'mist' : 'wisps', dur, at: i * 0.045,
      pos: u => [side * reach * (0.38 + 0.15 * motion * u), k * ((bank ? 0.5 : 0.27) * p.height + lift * ease.inOut(u))],
      size: [u => reach * (bank ? 1.09 : 0.69) * (0.6 + 0.4 * volume(u)), u => k * volume(u) * (bank ? 1.04 : 0.75)],
      color: bank && !coolMist ? 'primary' : 'accent', color2: 'core', color3: bank ? 'secondary' : 'primary',
      alpha: flat ? 1 : (bank ? 0.89 : 0.76), glow: 0,
      p: { phase, curl: p.curl, drift: motion * (1.6 + side * 0.45), dissolve: keys([0, 0], [0.45, 0], [0.8, 0.42], [1, 1]) },
    });
  }
  fx.sprites({
    name: 'dew', sprite: 'mote', at: p.clearTime * 0.38, emit: 0.46,
    count: 3 * n * fx.intensity, from: { shape: 'box', w: 2 * p.spread * k, h: 0.55 * k, at: [0, 0.74 * p.height * k] },
    life: [0.52, 0.94], gravity: -1.36 * motion * k, speed: [0.05, 0.23],
    size: [0.038, 0.075], sizeOver: keys([0, 0], [0.28, 1], [0.65, 0.68], [1, 0]),
    color: ['accent', 'core', 'primary'], glow: 0.44,
  });
  fx.sound('whoosh', { volume: 0.16, pitch: 0.76 });
  fx.sound('sparkle', { at: 0.54 * p.clearTime, volume: 0.25 });
}

export default defineEffect({
  id: 'ambient.flower-mist', title: 'Blue flowers in rising mist', category: 'ambient',
  use: 'Place at the base of a hidden flower bed as morning fog lifts to reveal the blossoms.',
  find: {
    en: ['rising mist revealing blue flowers', 'fog clears over wildflowers', 'forget-me-nots in mist', 'flower patch reveal'],
    zh: ['薄雾升起露出蓝花', '雾散花开', '晨雾中的勿忘我', '蓝色花丛显现'],
  },
  events: ['spawn'], kind: 'fog', objects: ['foliage', 'flowers'],
  timing: 'once', duration: 2.8, extent: 2.28, extentMax: 2.95, center: [0, 1.05],
  params: {
    count: { default: 5, min: 3, max: 6, about: 'Number of flowering stems in the patch.' },
    spread: { default: 1.32, min: 0.98, max: 1.7, about: 'Distance from the middle to the outermost flowers.' },
    radius: { default: 0.42, min: 0.3, max: 0.54, about: 'Radius of the largest open flowers.' },
    petals: { default: 5, min: 4, max: 8, about: 'Number of rounded petals on each bloom.' },
    height: { default: 1.14, min: 0.84, max: 1.42, about: 'Height of the stems below the blossoms.' },
    rise: { default: 1.78, min: 1.1, max: 2.25, about: 'How far the main bank of fog lifts before breaking up.' },
    curl: { default: 1, min: 0.48, max: 1.55, about: 'Depth of the rolling folds in the mist.' },
    clearTime: { default: 1.6, min: 1.08, max: 2.16, about: 'Seconds for the trailing mist to clear the flowers.' },
  },
  variants: {
    bluebells: { about: 'A tall blue patch opens under pale blue wisps for a moonlit clearing.', colors: ['#328aff', '#183bad', '#58ccdf', '#ffedaa'], params: { height: 1.39, count: 6, radius: 0.33, spread: 1.6 } },
    cherry: { about: 'Three large pink flowers appear in a quick blush of spring haze.', colors: ['#ff92b4', '#ae315a', '#ffbd90', '#fff6dd'], params: { count: 3, radius: 0.54, clearTime: 1.14, spread: 1.03 } },
    marigolds: { about: 'Low golden flowers with many petals emerge slowly through thick autumn mist.', colors: ['#ffb32b', '#b94921', '#80b757', '#fff4ba'], params: { petals: 8, height: 0.86, clearTime: 2.1, curl: 1.5 } },
    hayMist: {
      about: 'Golden mist rises from a low bed of dry hay and leaves specks of chaff in the air.',
      colors: ['#ffc331', '#94601b', '#efac26', '#fff1aa'],
      params: { count: 6, spread: 1.03, height: 0.84, rise: 1.72, curl: 1.08, clearTime: 2.16 },
      parts: {
        flowers: { off: true },
        foliage: { size: 1.14, colors: ['#e7b249', '#85501e', '#c79032', '#ffe08c'] },
        dew: { size: 1.55 },
      },
    },
  },
  build(fx) { reveal(fx, false); },
  reduced(fx) { reveal(fx, true); },
});
