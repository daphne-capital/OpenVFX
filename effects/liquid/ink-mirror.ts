import { clamp01, defineEffect, ease, lerp, TAU } from '../../core/index.ts';
import { inkMirror } from '../../shapes/liquid-ink-mirror.ts';

export default defineEffect({
  id: 'liquid.ink-mirror', title: 'Black drop spreading into a mirror', category: 'liquid',
  use: 'Place at the point where a bead of ink spreads into a rippling mirror and soaks into the ground.',
  find: {
    en: ['black drop spreading into mirror', 'ink mirror', 'black bead widening into a reflective pool', 'ripples bending a reflection', 'ink soaking in'],
    zh: ['黑色墨滴扩散成镜面', '墨水镜面涟漪', '倒影随水波扭曲', '墨汁渗入地面'],
  },
  timing: 'once', duration: 2.4, extent: 2, extentMax: 2.65,
  events: ['item.drop', 'water.splash'], kind: 'creep', objects: [],
  params: {
    radius: { default: 1.95, min: 1.2, max: 2.6, about: 'Half-width of the spread pool before it sinks in.' },
    bead: { default: 0.24, min: 0.14, max: 0.38, about: 'Initial bead size relative to the open mirror.' },
    depth: { default: 0.66, min: 0.44, max: 0.96, about: 'Front-to-back depth relative to the width of the mirror.' },
    spread: { default: 0.77, min: 0.42, max: 1.12, about: 'Seconds for the bead to flatten into a mirror.' },
    rings: { default: 3, min: 1, max: 5, about: 'Number of crests that run across the reflection.' },
    width: { default: 0.035, min: 0.019, max: 0.055, about: 'Thickness of a wave crest in pool radii.' },
    gloss: { default: 0.18, min: 0.09, max: 0.27, about: 'Width of the reflected skylight.' },
    soak: { default: 0.7, min: 0.47, max: 1, about: 'Seconds spent soaking into the ground.' },
  },
  variants: {
    still: { about: 'A broad, slow mirror with one fine ripple for a quiet reveal.', params: { depth: 0.92, rings: 1, width: 0.021, spread: 1.1, gloss: 0.24 } },
    quicksilver: { about: 'A bright silver puddle opens quickly and trembles with closely spaced ripples.', colors: ['#6a849a', '#23394e', '#cbecff'], params: { spread: 0.45, rings: 5, depth: 0.51, soak: 0.5 } },
    bloodInk: { about: 'A thick red bead leaves a small dark pool that sinks slowly into the floor.', colors: ['#740e29', '#26091e', '#ef4651'], params: { radius: 1.32, bead: 0.36, width: 0.05, soak: 1, gloss: 0.11 } },
  },
  build(fx) {
    const { radius, bead, depth, spread, rings, width, gloss, soak } = fx.p as Record<
      'radius' | 'bead' | 'depth' | 'spread' | 'rings' | 'width' | 'gloss' | 'soak', number>;
    const calm = fx.reduced;
    const phase = fx.rand.range(0, TAU);
    const slope = fx.rand.range(0.29, 0.69);
    const count = calm ? 1 : Math.round(rings);
    const dur = 2.32;
    const flatness = (u: number) => ease.outCubic(clamp01((u * dur - 0.24) / spread));
    const sink = (u: number) => ease.smooth(clamp01((u * dur - dur + soak) / soak));
    const size = (u: number) => radius * Math.sqrt(fx.intensity) * ease.outCubic(clamp01(u * dur / 0.15))
      * lerp(calm ? bead + 0.23 : bead, 1, flatness(u)) * (1 - sink(u) ** 2);
    const travel = (u: number) => (0.86 + 0.235 * (count - 1)) * clamp01((u * dur - 0.26) / 1.04);
    const surface = {
      dur, space: 'ground' as const, glow: 0,
      size: [size, (u: number) => size(u) * lerp(1, depth, flatness(u))] as const,
    };
    const common = { flatness, phase, slope, count, width, gloss, travel, bend: calm ? 0.15 : 1, soak: sink };
    fx.shape(inkMirror, {
      ...surface, name: 'ink', color: 'primary', color2: 'secondary', color3: 'accent',
      p: { ...common, layer: 0, tint: fx.recoloured('ink') ? 1 : 0 },
    });
    fx.shape(inkMirror, {
      ...surface, name: 'reflection', color: 'secondary', color2: 'accent', color3: 'core',
      p: { ...common, layer: 1 },
    });
    fx.shape(inkMirror, {
      ...surface, name: 'ripples', color: 'primary', color2: 'secondary', color3: 'core',
      p: { ...common, layer: 2 },
    });
    fx.sound('pop', { at: 0.24, volume: 0.38, pitch: 0.76 });
  },
});
