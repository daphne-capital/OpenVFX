import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { azurePin, azureWake } from '../../shapes/moving-azure-point.ts';

type Params = 'count' | 'radius' | 'height' | 'size' | 'wake' | 'halo' | 'wink' | 'bend';

function drift(fx: Fx<Params>, calm: boolean) {
  const p = fx.p;
  const count = Math.round(p.count);
  const flat = fx.look.solid > 0;
  const scale = Math.sqrt(fx.intensity);
  const close = { size: keys([0, 1], [0.26, 0.85], [0.78, 0], [1, 0]) };
  const start = fx.rand.range(-0.45, 0.45);
  for (let i = 0; i < count; i++) {
    const phase = start + TAU * i / count;
    const tilt = i ? fx.rand.range(-1.4, 1.4) : -0.25;
    const offset = count === 1 ? 0 : 0.64 * (i / (count - 1) - 0.5);
    const radius = p.size * scale * (i ? fx.rand.range(0.72, 1.02) : 1);
    const pos = (u: number): [number, number] => {
      const t = TAU * u + phase;
      const a = t + 0.16 * Math.sin(2 * t + tilt);
      const x = p.radius * Math.sin(a);
      const y = p.height * ((1 - p.bend) * Math.cos(a) + p.bend * Math.sin(2 * a + tilt));
      const travel = scale * (calm ? 0.12 : 1);
      return [travel * x, travel * y + offset * scale];
    };
    const shine = (u: number) => {
      if (calm) return 1 + 0.045 * Math.sin(TAU * u + phase);
      const wave = Math.cos(TAU * u * (3 + i % 3) + 2.4 * i + start);
      const lit = Math.max(0, Math.min(1, 1.1 + 2.1 * wave));
      return (1 - p.wink * (1 - lit * lit * (3 - 2 * lit))) * (1 + 0.09 * wave);
    };
    const size = (k: number) => (u: number) => radius * k * shine(u);
    fx.shape(flat ? disc : glow, {
      name: 'halo', pos, size: size(p.halo * (flat ? 0.56 : 1)),
      color: 'secondary', color2: 'accent',
      glow: flat ? 0 : 0.65, alpha: flat ? 1 : 0.76,
      p: flat ? { radius: 0.72, hole: -1, bloom: 0 } : { power: 2.2 }, close,
    });
    const chord = (u: number): [number, number] => {
      const head = pos(u);
      const tail = pos(u - p.wake);
      return [head[0] - tail[0], head[1] - tail[1]];
    };
    fx.shape(azureWake, {
      name: 'wake', pos, color: 'secondary', color2: 'primary', glow: 0.48,
      size: [u => {
        // Limit the persistence of a fast point to a few diameters of light.
        const reach = 5.4 * radius;
        return reach * Math.tanh(1.26 * Math.hypot(...chord(u)) / reach) * shine(u);
      }, size(1.04)],
      rot: u => { const [x, y] = chord(u); return Math.atan2(y, x); },
      close: { size: keys([0, 1], [0.44, 0], [1, 0]) },
    });
    fx.shape(azurePin, {
      name: 'point', pos, size: size(2.58), color: 'primary', color2: 'core', color3: 'accent',
      p: { ray: u => 0.7 + 0.07 * Math.sin(TAU * u * 3 + phase) }, glow: 0.24, close,
    });
  }
  fx.sound('sparkle', { volume: 0.18, pitch: 1.28 });
}

export default defineEffect({
  id: 'light.moving-azure-point',
  title: 'Moving azure light point',
  category: 'light',
  use: 'Place at the center of a clearing or a hidden passage to draw the eye with a wandering pin of light.',
  find: {
    en: ['moving azure light point', 'wandering blue light', 'glowing dot in motion', 'floating pinpoint', 'drifting guide light'],
    zh: ['移动的蔚蓝光点', '游动的蓝色光点', '漂浮的小光点', '引路微光'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop', duration: 4, release: 0.4, attack: 0.18,
  extent: 1.85, extentMax: 2.95,
  kind: 'glow', objects: [], elemental: true,
  params: {
    count: { default: 1, min: 1, max: 5, about: 'Number of independently phased lights.' },
    radius: { default: 1.06, min: 0.5, max: 1.5, about: 'Horizontal reach of the path from its center.' },
    height: { default: 0.69, min: 0.3, max: 1.12, about: 'Vertical reach of the bends in the path.' },
    size: { default: 0.18, min: 0.12, max: 0.26, about: 'Radius of each luminous point.' },
    wake: { default: 0.083, min: 0.04, max: 0.16, about: 'Fraction of a circuit traced behind the point.' },
    halo: { default: 4.3, min: 3, max: 5.5, about: 'Spread of light around each point in point radii.' },
    wink: { default: 0.08, min: 0, max: 1, about: 'Depth of the winks, from 0 for a steady shimmer to 1 for full darkness between glints.' },
    bend: { default: 0.79, min: 0.08, max: 1, about: 'Pull an oval path into a crossing figure eight.' },
  },
  variants: {
    winking: { about: 'Several small moving lights wink out in turn over a dark clearing.', params: { count: 5, wink: 1, size: 0.135, wake: 0.055, height: 1, bend: 0.52 }, colors: ['#39a7ff', '#214bea', '#87f8ff'] },
    twinOrbit: { about: 'Two gold lights circle opposite one another to mark a destination.', params: { count: 2, bend: 0.08, wake: 0.155, height: 0.95 }, colors: ['#ffbe30', '#e95d12', '#fff995'] },
    lantern: { about: 'A large jade light drifts slowly in a small space with no trailing streak.', params: { radius: 0.52, height: 0.42, size: 0.25, halo: 5 }, speed: 0.6, colors: '#1cffae', parts: { wake: { off: true } } },
  },
  build(fx) { drift(fx, false); },
  reduced(fx) { drift(fx, true); },
});
