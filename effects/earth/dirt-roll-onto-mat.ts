import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { dryClod, ribbedMat } from '../../shapes/dirt-roll-onto-mat.ts';

function roll(calm: boolean) {
  return function build(fx: Fx) {
    const { width, depth, ribs, count, radius, travel, rollTime, grit } = fx.p as Record<
      'width' | 'depth' | 'ribs' | 'count' | 'radius' | 'travel' | 'rollTime' | 'grit', number>;
    const k = Math.sqrt(fx.intensity);
    const w = width * k;
    const h = depth * k;
    const leave = fall(0.77, ease.smooth);
    const matSize = (u: number) => leave(u) * (0.94 + 0.06 * ease.out(Math.min(1, u * 14)));
    fx.shape(ribbedMat, {
      name: 'mat', size: [u => w * matSize(u), u => h * matSize(u)],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0, p: { ribs: Math.round(ribs) },
    });

    // Each clod travels one lane. The ribbed binding brakes the roll, leaving
    // chips where the crust first meets the lip and again near the stopping point.
    const debris: Array<() => void> = [];
    const n = Math.min(9, Math.max(2, Math.round(count * k)));
    for (let i = 0; i < n; i++) {
      const at = (i / n) * 0.42 + fx.rand.range(0, 0.045);
      const dur = fx.duration * 0.84 - at;
      const lane = ((0.5 - (i + 0.5) / n) * 1.05 - 0.11) * h;
      const r = radius * k * (i === 0 ? 1.06 : fx.rand.range(0.56, 0.95));
      const start = -w * 0.85 - k * travel * (calm ? 0.12 : fx.rand.range(0.64, 1));
      const stop = w * (i === 0 ? 0.52 : (i % 2 ? -0.25 : 0.24) + fx.rand.range(-0.17, 0.17));
      const length = (stop - start) * (calm ? 0.56 : 1);
      const time = rollTime * fx.rand.range(0.84, 1.04);
      const tilt = fx.rand.range(-0.18, 0.16) * h;
      const angle = fx.rand.range(0, Math.PI * 2);
      const phase = (t: number) => ease.out(Math.min(1, t / time));
      const x = (t: number) => start + length * phase(t);
      const y = (t: number) => lane + tilt * (1 - phase(t));
      const turn = (t: number) => angle + length * phase(t) * (calm ? 0.29 : 1) / (0.74 * r);
      const fallClod = fall(0.76, ease.smooth);
      const size = (u: number) => r * ease.out(Math.min(1, u * 21)) * fallClod(u);
      fx.shape(dryClod, {
        name: 'clods', at, dur, size,
        pos: u => [x(u * dur), y(u * dur) + size(u) * (0.6 + 0.065 * Math.cos(turn(u * dur) * 3))],
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
        p: { turn: u => turn(u * dur), lump: fx.rand.range(1, 18) },
      });
      for (const f of [0.19, 0.52]) {
        const t = f * time;
        const chip = r * fx.rand.range(0.22, 0.38);
        const skew = fx.rand.range(-0.38, 0.35) * r;
        debris.push(() => fx.sprites({
          name: 'crumbs', sprite: 'shard', count: 2 * fx.intensity, at: at + t, life: dur - t,
          from: { shape: 'point', at: [x(t) - 0.19 * r, y(t) + skew] },
          dir: 0, spread: 1.7, speed: [0.3 * k, 1.2 * k], drag: 6, rot: turn(t),
          size: [0.43 * chip, 0.88 * chip], sizeOver: u => Math.min(1, 10 * u, 4 * (1 - u)),
          color: ['primary', 'secondary'], glow: 0,
        }));
        debris.push(() => fx.sprites({
          name: 'grit', sprite: 'shard', count: grit * fx.intensity / (2 * n),
          at: at + t, emit: 0.095, life: [0.2, 0.38],
          from: { shape: 'point', at: [x(t), y(t) + 0.17 * r] },
          dir: 2.15, spread: 1.68, speed: [0.44 * k, 1.53 * k], gravity: 6.3 * k, drag: 1.1,
          size: [0.11 * r, 0.29 * r], aspect: [0.75, 1.45], spin: [-8, 8],
          sizeOver: keys([0, 0.46], [0.24, 1], [0.68, 0.78], [1, 0]),
          color: ['accent', 'primary', 'secondary'], glow: 0,
        }));
      }
    }
    // Issue all loose marks together so no shape interrupts their batch.
    for (const emit of debris) emit();
    fx.sound('hit', { at: 0.19 * rollTime, pitch: 0.72, volume: 0.22 });
    fx.sound('hit', { at: 0.52 * rollTime + 0.21, pitch: 1.18, volume: 0.12 });
  };
}

export default defineEffect({
  id: 'earth.dirt-roll-onto-mat', title: 'Dry dirt rolling onto a mat', category: 'earth',
  kind: 'grains', objects: ['mat'], elemental: true,
  use: 'Place at the center of a doormat when dry soil shakes off a boot and rolls in from the left.',
  find: {
    en: ['dried dirt rolling onto mat', 'crumbly soil clods on doormat', 'mud flakes from boots', 'grit tumbling across a rug'],
    zh: ['干泥块滚上门垫', '鞋底掉落的泥土', '泥块在地垫上滚动', '碎土滚过地毯'],
  },
  events: ['land.heavy', 'break.stone'], timing: 'once', duration: 2.2,
  extent: 2.36, extentMax: 3.05, center: [-0.34, 0.08],
  params: {
    width: { default: 1.85, min: 1.4, max: 2.3, about: 'Half width of the mat and its rolling lanes.' },
    depth: { default: 1.03, min: 0.76, max: 1.34, about: 'Depth of the woven surface and spacing between clods.' },
    ribs: { default: 10, min: 5, max: 16, about: 'Number of raised rows in the weave.' },
    count: { default: 4, min: 2, max: 7, about: 'Number of clods rolling in from the left.' },
    radius: { default: 0.34, min: 0.21, max: 0.46, about: 'Size of the lead clod and the crumbs it sheds.' },
    travel: { default: 0.78, min: 0.36, max: 1.05, about: 'Approach distance before the clods reach the mat.' },
    rollTime: { default: 1.04, min: 0.71, max: 1.32, about: 'Seconds spent rolling before the weave catches the dirt.' },
    grit: { default: 38, min: 16, max: 72, about: 'Total loose chips that break away from the clods.' },
  },
  variants: {
    bootScrape: {
      about: 'Small tan crumbs scatter quickly across a wide entry mat.',
      params: { width: 2.22, count: 7, radius: 0.22, rollTime: 0.74, grit: 68 },
      colors: ['#bf8851', '#52372a', '#f1cb8a'],
    },
    clayChunks: {
      about: 'Two heavy pieces of red clay roll slowly over a coarse weave.',
      params: { radius: 0.45, count: 2, rollTime: 1.29, ribs: 5, grit: 21 },
      colors: ['#bd5937', '#552e24', '#f8b16b'],
    },
    looseSoil: {
      about: 'Large sunbaked clods shed loose grit directly onto an existing floor without drawing a mat.',
      parts: { mat: { off: true } }, colors: ['#c38a52', '#815134', '#f2cc96'],
      params: { count: 6, radius: 0.44, depth: 1.28, grit: 72, travel: 0.48 },
    },
  },
  build: roll(false), reduced: roll(true),
});
