import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { pressureLip } from '../../shapes/ground-pressure-lip.ts';

type Controls = 'radius' | 'pulses' | 'interval' | 'width' | 'roughness' | 'wake' | 'count' | 'grain';

function sequence(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { radius, pulses, interval, width, roughness, wake, count, grain } = fx.p as Record<Controls, number>;
    const n = Math.round(pulses);
    const k = Math.sqrt(fx.intensity);
    const reach = radius * k;
    const flat = fx.look.solid > 0;
    // Distribute the beats across a fixed phrase so the last wave always has time to resolve.
    const span = 0.68 * interval;
    const travel = fx.duration - span - 0.06;
    for (let i = 0; i < n; i++) {
      const beat = i / (n - 1);
      const at = beat * span;
      const size = reach * (1 - 0.12 * beat);
      const front = calm ? (u: number) => 0.68 - 0.25 * beat + 0.05 * u
        : (u: number) => 0.18 + 0.74 * ease.out(u);
      const weight = keys([0, 0.48], [0.15, 1], [0.54, 0.72], [1, 0]);
      fx.shape(pressureLip, {
        name: 'pressure', space: 'ground', at, dur: travel, size,
        color: 'primary', color2: 'secondary', color3: 'core', glow: 0.44,
        alpha: flat ? 1 : u => 1 - u ** 3,
        p: { radius: front, width: u => width * weight(u), roughness,
          erosion: u => 1.3 * u ** 4 },
      });
      // A thinner return line lags on the low-pressure side of each crest.
      fx.shape(ring, {
        name: 'wake', space: 'ground', at: at + travel * 0.06, dur: travel * 0.81,
        size, color: 'accent', color2: 'primary', glow: 0.36,
        alpha: flat ? 1 : u => 0.86 * (1 - u * u),
        p: { radius: u => front(0.06 + 0.81 * u) * (1 - wake),
          width: u => width * (flat ? 0.66 : 0.52) * (0.35 + 0.65 * Math.min(1, u * 3)) * (1 - u ** 3), bloom: 0.6 },
      });
      fx.shape(ring, {
        name: 'epicenter', space: 'ground', at, dur: travel * 0.48, size: size * 0.28,
        color: 'accent', color2: 'core', glow: 0.55,
        p: { radius: u => calm ? 0.5 : 0.6 - 0.36 * ease.out(u), width: u => 0.29 * (1 - u), bloom: 0.35 },
        alpha: flat ? 1 : u => 1 - u,
      });
      // Grit only breaks free once the pressure front has travelled out to it.
      const scatter = size * (calm ? 0.18 : 2.3) / travel;
      fx.sprites({
        name: 'grit', space: 'ground', sprite: 'shard', at: at + travel * 0.29,
        from: { shape: 'ring', r: size * front(0.29) }, count: count * fx.intensity,
        life: [travel * 0.24, travel * 0.48], speed: [scatter * 0.63, scatter], drag: 3.8 / travel,
        size: [grain * k * 0.85, grain * k * 1.45], aspect: [1.45, 2.5], rot: 'radial',
        sizeOver: keys([0, 0.15], [0.16, 1], [0.65, 0.64], [1, 0]),
        color: ['core', 'accent', 'secondary'], glow: 0.22,
      });
      fx.sound('hit', { at, volume: 0.68 - beat * 0.24, pitch: 0.78 - 0.19 * beat });
      fx.feel({ at, shake: 0.19 - 0.09 * beat });
    }
  };
}

export default defineEffect({
  id: 'impact.ground-pressure-pulses',
  title: 'Pulsing ground pressure rings',
  category: 'impact',
  use: 'Place at the epicenter of a tremor to send repeated shock rings across the ground, kicking grit ahead of each crest.',
  find: {
    en: ['pulsing ground pressure shock rings', 'repeated ground shockwaves', 'seismic pulse train', 'earthquake ripples', 'concentric floor pressure waves'],
    zh: ['地面脉冲冲击环', '连续地震波', '地面压力波', '震荡波纹', '多重环形冲击波'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.62,
  extent: 3.3, extentMax: 4.65,
  kind: 'rings', objects: [], elemental: true,
  params: {
    radius: { default: 3, min: 1.9, max: 4.1, about: 'Outer reach of the first pressure wave.' },
    pulses: { default: 3, min: 2, max: 4, about: 'Number of successive shocks in the tremor.' },
    interval: { default: 1, min: 0.76, max: 1.22, about: 'Spacing of the beats relative to a normal tremor.' },
    width: { default: 0.125, min: 0.08, max: 0.17, about: 'Thickness of each crest as a fraction of its reach.' },
    roughness: { default: 0.72, min: 0.12, max: 1.25, about: 'Depth of the scuffs cut into the moving pressure front.' },
    wake: { default: 0.26, min: 0.18, max: 0.38, about: 'Fraction of the radius separating each wave from its return line.' },
    count: { default: 22, min: 8, max: 40, about: 'Pieces of loose grit swept out by each wave.' },
    grain: { default: 0.064, min: 0.045, max: 0.088, about: 'Half-width of the scattered chips.' },
  },
  variants: {
    aftershock: { about: 'Two widely spaced amber shocks roll through rubble after a collapse.',
      colors: ['#ffad39', '#b54522', '#ffe690'], params: { pulses: 2, interval: 1.2, roughness: 1.2, count: 38, grain: 0.084 } },
    sonar: { about: 'Four fine blue pulses sweep a clean floor in quick succession.',
      colors: ['#48dafa', '#385ac9', '#78ffda'], params: { pulses: 4, width: 0.08, roughness: 0.12, interval: 0.84 }, parts: { grit: { off: true } } },
    gravityWell: { about: 'Broad violet bands ripple slowly out of a compact gravity well.',
      colors: ['#b570ff', '#5625ab', '#fa8bff'], speed: 0.78, params: { radius: 2.05, width: 0.17, wake: 0.37, count: 10 } },
  },
  build: sequence(false),
  reduced: sequence(true),
});
