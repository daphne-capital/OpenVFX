import { defineEffect, ease, fall } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { harvestWagon, tiedHay } from '../../shapes/hay-wagon.ts';

type Params = 'bundles' | 'stepTime' | 'loft' | 'height' | 'wheel' | 'twine' | 'chaff' | 'shine';
const unit = (x: number) => Math.min(1, Math.max(0, x));

function load(fx: Fx<Params>, calm: boolean) {
  const p = fx.p;
  const n = Math.round(p.bundles);
  const k = Math.sqrt(fx.intensity);
  const flight = 0.32;
  const start = (i: number) => 0.075 + i * p.stepTime;
  const duration = fx.duration;
  const close = (t: number) => ease.smooth(unit((duration - 0.09 - t) / 0.37));
  const suspension = (t: number) => {
    if (calm) return 0;
    let dip = 0;
    for (let i = 0; i < n; i++) {
      const v = unit((t - start(i) - flight) / 0.19);
      dip += 0.055 * Math.sin(v * Math.PI * 2) * (1 - v);
    }
    return dip;
  };
  const frame = (u: number) => ease.outCubic(unit(u * duration / 0.2)) * close(u * duration);
  fx.shape(harvestWagon, {
    name: 'wagon', dur: duration, size: [u => 1.67 * 1.12 * frame(u), u => 1.67 * 0.493 * frame(u)],
    pos: u => [0, -suspension(u * duration)], color: 'secondary', color2: 'accent', color3: 'core',
    p: { wheel: p.wheel }, glow: 0,
  });
  for (let i = 0; i < n; i++) {
    const row = i < 3 ? 0 : i < 5 ? 1 : 2;
    const x = [-0.85, 0, 0.85, -0.425, 0.425, 0][i]!;
    const y = 0.345 + (row + 0.5) * p.height;
    const at = start(i);
    const hit = at + flight;
    const dur = duration - at;
    const side = x < 0 ? -1 : 1;
    const tilt = side * (0.22 + 0.11 * Math.sin(fx.rand.angle()));
    const approach = (u: number) => unit(u * dur / flight);
    const size = (u: number) => 1.48 * ease.outCubic(unit(approach(u) * 1.72)) * close(at + u * dur);
    const squeeze = (u: number) => calm ? 0 : 0.14 * Math.sin(Math.PI * unit((u * dur - flight) / 0.13));
    // These bundles follow a pickup path, not a free fall: the last point is locked to the bed.
    fx.shape(tiedHay, {
      name: 'bales', at, dur, color: fx.recoloured('bales') ? 'primary' : 'gold', color2: 'secondary', color3: 'core',
      size: [u => 0.48 * size(u) * (1 + 0.38 * squeeze(u)), u => p.height * 0.625 * size(u) * (1 - squeeze(u))],
      pos: u => {
        const t = at + u * dur;
        const a = approach(u);
        const slide = calm ? 0 : side * 0.52 * (1 - ease.out(a));
        const lift = p.loft * (calm ? 0.12 : 1) * (1 - a * a);
        return [(x + slide) * close(t), (y + lift - p.height * squeeze(u) * 0.5 - suspension(t)) * close(t)];
      },
      rot: u => calm ? 0 : tilt * (1 - approach(u)), glow: 0.14 * p.shine,
      p: { tie: p.twine, grain: 0.105, shine: p.shine },
    });
    fx.sprites({
      name: 'straw', at: hit, sprite: 'spark', count: Math.ceil(p.chaff * fx.intensity),
      from: { shape: 'line', from: [x - 0.44, y - p.height * 0.36], to: [x + 0.44, y - p.height * 0.36] },
      life: [0.24, 0.39], dir: Math.PI / 2, spread: 3.12, speed: calm ? [0.5, 1] : [1.8, 2.85],
      gravity: 9, drag: 2.4, size: [0.04 * k, 0.063 * k], aspect: [1.7, 3.25], sizeOver: fall(0.42),
      color: ['core', 'accent', 'primary'], glow: p.shine,
    });
    fx.sound('pop', { at: hit, pitch: 0.69 + i * 0.085, volume: 0.42 });
  }
  fx.sound('sparkle', { at: start(n - 1) + flight, volume: 0.3 + 0.25 * p.shine });
}

export default defineEffect({
  id: 'pickup.hay-wagon', title: 'Hay bundles stacking on a wagon', category: 'pickup',
  use: 'Play at the wagon axle when harvested hay is loaded onto a farm cart.',
  find: {
    en: ['hay bundles stacking on wagon', 'load hay bales', 'harvest cart', 'stack straw bundles', 'farm wagon pickup'],
    zh: ['干草捆堆上马车', '装载草捆', '农场收获', '堆叠干草包', '草料车'],
  },
  events: ['pickup.item'], timing: 'once', duration: 2.65, extent: 1.95, extentMax: 2.35, center: [0, 0.75],
  kind: 'growth', objects: ['wagon'],
  params: {
    bundles: { default: 6, min: 3, max: 6, about: 'Number of tied bundles stacked from the bed to the crown.' },
    stepTime: { default: 0.255, min: 0.16, max: 0.31, about: 'Seconds between successive loads.' },
    loft: { default: 0.77, min: 0.28, max: 1.08, about: 'Height of the delivery arc above each resting place.' },
    height: { default: 0.43, min: 0.32, max: 0.53, about: 'Thickness of each layer of pressed straw.' },
    wheel: { default: 0.19, min: 0.145, max: 0.253, about: 'Wheel radius as a fraction of the wagon half length.' },
    twine: { default: 0.068, min: 0.035, max: 0.14, about: 'Width of both bindings around each bundle.' },
    chaff: { default: 8, min: 3, max: 16, about: 'Loose straw pieces thrown up on each landing.' },
    shine: { default: 0.18, min: 0.04, max: 1, about: 'Light along the bale edges and in the flying chaff.' },
  },
  variants: {
    glowing: {
      about: 'Luminous honey-gold hay bales stack without the wagon for a harvest reward.',
      colors: ['#ffbe32', '#a55a1c', '#ffed79', '#fffbd1'], parts: { wagon: { off: true } },
      params: { shine: 1, chaff: 15, stepTime: 0.22, height: 0.5 },
    },
    handcart: {
      about: 'A quick single row of three broad bundles on small wheels for a light delivery.',
      params: { bundles: 3, height: 0.52, stepTime: 0.19, wheel: 0.15, loft: 0.46 }, speed: 1.35,
    },
    greenFeed: {
      about: 'Two tiers of freshly cut green forage held by wide straps on a tall cart.',
      colors: ['#b2da55', '#614127', '#d48941', '#fff2aa'], params: { bundles: 5, twine: 0.12, wheel: 0.245, chaff: 12 },
    },
  },
  build(fx) { load(fx, false); },
  reduced(fx) { load(fx, true); },
});
