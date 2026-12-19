import { defineEffect, fade } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { brandPlume, brandWood } from '../../shapes/feather-brand.ts';

function smooth(x: number) {
  const v = Math.max(0, Math.min(1, x));
  return v * v * (3 - 2 * v);
}

export default defineEffect({
  id: 'fire.feather-brand', title: 'Feather burn on wood', category: 'fire',
  use: 'Center on a wooden surface when an ember burns a feather mark from the quill out to each barb.',
  find: {
    en: ['feather burn spreading on wood', 'feather shaped scorch', 'smoldering quill brand', 'burn a feather into timber', 'pyrography'],
    zh: ['羽毛形焦痕在木头上蔓延', '羽轴引燃木纹', '木板烙羽毛', '羽毛烙画'],
  },
  events: ['spell.cast'], elemental: true, kind: 'glyph', objects: ['wood'],
  timing: 'once', duration: 2.8, extent: 2.04, extentMax: 2.62,
  params: {
    radius: { default: 1.94, min: 1.38, max: 2.44, about: 'Half-size of the wood and its matching feather print.' },
    grain: { default: 9, min: 5, max: 15, about: 'Density of the growth rings across the split wood.' },
    barbs: { default: 15, min: 9, max: 21, about: 'Number of swept cuts per quill length on either side.' },
    breadth: { default: 0.29, min: 0.18, max: 0.36, about: 'Width of the vanes relative to the wood.' },
    bend: { default: 0.07, min: -0.11, max: 0.14, about: 'Signed bow of the shaft away from its straight diagonal.' },
    travel: { default: 1.15, min: 0.73, max: 1.39, about: 'Seconds for the ember to reach the tip of the quill.' },
    cooling: { default: 0.25, min: 0.13, max: 0.43, about: 'Fraction of the travel time a barb holds heat before turning to charcoal.' },
    embers: { default: 4, min: 1, max: 8, about: 'Hot splinters released at each ignition point.' },
  },
  variants: {
    phoenix: { about: 'A broad red and golden plume brands the wood in a rush of sparks.',
      colors: ['#e77424', '#692814', '#ffb22a', '#fff6ba'], params: { breadth: 0.36, travel: 0.78, embers: 8, cooling: 0.39 } },
    raven: { about: 'A long blue-black feather curves back on itself as the fine cuts cool quickly.',
      colors: ['#658ac5', '#322058', '#70dfff', '#e7fcff'], params: { bend: -0.11, breadth: 0.2, barbs: 20, cooling: 0.15 } },
    bareSeal: { about: 'Draw a small, slow feather seal directly over existing wood without a backing.',
      parts: { wood: { off: true } }, params: { radius: 1.52, travel: 1.39, barbs: 10, embers: 2 } },
  },
  build(fx) {
    const { radius, grain, barbs, breadth, bend, travel, cooling, embers } = fx.p as
      Record<'radius' | 'grain' | 'barbs' | 'breadth' | 'bend' | 'travel' | 'cooling' | 'embers', number>;
    const phase = fx.rand.next() * 6.28;
    const bow = bend + (fx.rand.next() - 0.5) * 0.045;
    const start = 0.16, end = 2.72;
    const k = Math.sqrt(fx.intensity);
    const size = (u: number) => radius * smooth(u * end / start) * smooth((1 - u) * end / 0.54);
    const point = (s: number): [number, number] => {
      const x = (s - 0.5) * 1.72, y = 4 * bow * s * (1 - s);
      return [radius * (0.8 * x - 0.6 * y), radius * (0.6 * x + 0.8 * y)];
    };
    fx.shape(brandWood, {
      name: 'wood', dur: end, size, glow: 0, color: 'primary', color2: 'secondary', color3: 'accent', p: { grain, phase },
    });
    for (const shaft of [0, 1]) {
      fx.shape(brandPlume, {
        name: shaft ? 'quill' : 'barbs', dur: end, size, glow: 0,
        color: 'secondary', color2: shaft ? 'accent' : 'primary', color3: shaft ? 'core' : 'accent',
        p: { front: u => (u * end - start) / travel, bend: bow, breadth, count: barbs, cooling, shaft, phase },
      });
    }
    fx.shape(disc, {
      name: 'coal', at: start, dur: travel, pos: point, color: 'accent', color2: 'core', glow: 0.72,
      size: u => radius * 0.096 * k * (1 + 0.12 * Math.sin(24 * u + phase)) * fade(0.08, 0.12)(u),
      p: { radius: 0.74, hole: -0.2 },
    });
    for (let i = 0; i < 6; i++) {
      const s = 0.06 + i * 0.162 + fx.rand.next() * 0.054;
      fx.sprites({
        name: 'embers', at: start + s * travel, emit: 0.08, count: embers * fx.intensity, sprite: 'spark',
        from: { shape: 'disc', at: point(s), r: 0.035 * radius }, life: [0.24, 0.48],
        gravity: -2.4, drag: 2.1, speed: [0.42, 1.54], size: [0.042, 0.073], aspect: [1, 2.25],
        sizeOver: fade(0.08, 0.69), color: ['core', 'accent', 'primary', 'secondary'], glow: 0.84,
      });
    }
    fx.sound('whoosh', { at: start, volume: 0.26, pitch: 0.78 });
    fx.sound('sparkle', { at: start + travel * 0.76, volume: 0.18, pitch: 0.69 });
  },
});
