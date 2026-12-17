import { defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { sandCrest, sandStar } from '../../shapes/sand-dust-circles.ts';

type Param = 'radius' | 'width' | 'roughness' | 'delay' | 'grains' | 'puffSize' | 'starSize';

function scatter(fx: Fx<Param>, calm: boolean): void {
  const { radius, width, roughness, delay, grains, puffSize, starSize } = fx.p;
  const scale = Math.sqrt(fx.intensity);
  const reach = radius * scale;
  const start = calm ? 0.66 : 0.065;
  const soft = fx.look.edge > 0.2;
  const chunk = Math.sqrt(fx.look.chunk);

  for (const echo of [false, true]) {
    const at = echo ? delay : 0;
    const r = reach * (echo ? 0.58 : 1);
    const dur = echo ? 1.0 : 1.19;
    fx.shape(sandCrest, {
      name: echo ? 'echo' : 'front', at, dur, space: 'ground',
      size: ramp(start * r * 1.25 / 0.76, r * 1.25 / 0.76, calm ? ease.out : ease.outCubic),
      color: echo ? 'accent' : 'primary', color2: 'secondary', color3: echo ? 'primary' : 'accent',
      glow: 0.24, alpha: fade(calm ? 0.23 : 0.06, 0.52),
      p: {
        rough: roughness,
        width: keys([0, width * 1.5], [0.44, width], [1, width * 0.58]),
        settle: keys([0, 0], [0.46, 0], [0.74, 0.3], [1, 1]),
      },
    });
    // Dust clumps lose speed as they roll along the two advancing crests.
    fx.sprites({
      name: 'powder', at, space: 'ground', sprite: 'puff',
      count: (echo ? 23 : 48) * fx.intensity, life: [dur * 0.72, dur],
      from: { shape: 'ring', r: start * r },
      speed: [2.9 * (1 - start) * r, 3.55 * (1 - start) * r], drag: 3.2,
      size: [0.55 * puffSize * scale / chunk, puffSize * scale / chunk],
      sizeOver: keys([0, 0.1], [0.38, 1], [0.58, 0.96], [1, 0]),
      rot: [0, TAU], spin: calm ? 0 : [-2.4, 2.4],
      color: ['secondary', 'primary', 'accent'], alpha: soft ? 0.64 : 1, alphaOver: fade(0.12, 0.42),
    });
  }

  fx.sprites({
    name: 'grit', sprite: 'mote', space: 'ground', count: grains * fx.intensity,
    from: { shape: 'ring', r: start * reach }, life: [0.54, 1.26], emit: 0.07,
    speed: [2.7 * (1 - start) * reach, 4.35 * (1 - start) * reach], drag: 3.65,
    size: [0.032 * scale, 0.077 * scale], aspect: [1, 1.6], rot: [0, TAU],
    sizeOver: keys([0, 0.2], [0.2, 1], [0.68, 0.88], [1, 0]),
    color: ['primary', 'accent', 'secondary'], alphaOver: fade(0.1, 0.34), glow: 0.32,
  });

  fx.shape(sandStar, {
    name: 'star', dur: 0.28 + starSize * 0.54,
    size: keys([0, 0.16], [0.19, starSize * scale * 1.35], [0.62, starSize * scale * 0.945], [1, 0]),
    p: { inner: 0.37 },
    color: 'primary', color2: 'core', glow: 0.76, alpha: fade(0.08, 0.34),
  });
  fx.sound('whoosh', { pitch: 0.72, volume: 0.78 });
  fx.sound('sweep', { at: delay, pitch: 1.17, volume: 0.34 });
}

export default defineEffect({
  id: 'earth.sand-dust-circles',
  title: 'Expanding sand dust circles',
  category: 'earth',
  use: 'Play at the feet on landing in loose sand to send two rolling circles of dust across the ground.',
  find: {
    en: ['expanding sand dust circles', 'concentric dirt rings', 'desert landing shockwave', 'radial sand puffs'],
    zh: ['扩散的沙尘圈', '落地扬沙', '环形尘土冲击波'],
  },
  events: ['land', 'hit.heavy'],
  kind: 'rings',
  objects: [],
  timing: 'once',
  duration: 1.4,
  extent: 3.2,
  extentMax: 4.4,
  elemental: true,
  params: {
    radius: { default: 2.5, min: 1.8, max: 3.45, about: 'How far the first bank of dust rolls.' },
    width: { default: 0.165, min: 0.1, max: 0.21, about: 'Thickness of the banks relative to their radius.' },
    roughness: { default: 1, min: 0, max: 1.45, about: 'How ragged each ridge looks, with 0 for smooth circles.' },
    delay: { default: 0.19, min: 0.09, max: 0.34, about: 'Seconds before the inner wave follows.' },
    grains: { default: 86, min: 20, max: 160, about: 'Number of separate grains scattered across the ground.' },
    puffSize: { default: 0.32, min: 0.12, max: 0.44, about: 'Radius of the largest rolling clumps of powder.' },
    starSize: { default: 0.34, min: 0.18, max: 1.18, about: 'Radius of the star at the point of impact.' },
  },
  variants: {
    starLight: {
      about: 'A bright five-pointed star sends out one smooth circle of light for a reward.',
      colors: ['#ffda5e', '#fa8c30', '#fff5bb'], glow: 2.2,
      params: { roughness: 0, width: 0.1, starSize: 1.17, grains: 28 },
      parts: { powder: { off: true }, echo: { off: true } },
    },
    dune: {
      about: 'A heavy landing raises broad banks of ochre sand and a dense spray of grit.',
      colors: ['#edb765', '#9b592d', '#ffe1a7'], speed: 0.85,
      params: { radius: 3.25, width: 0.18, puffSize: 0.36, grains: 145 },
    },
    quickStep: {
      about: 'A fast footfall in fine red earth kicks up two compact, closely spaced rings.',
      colors: ['#df7651', '#983c29', '#ffbe82'], speed: 1.45,
      params: { radius: 1.8, delay: 0.1, puffSize: 0.14, grains: 42 },
    },
  },
  build(fx) { scatter(fx, false); },
  reduced(fx) { scatter(fx, true); },
});
