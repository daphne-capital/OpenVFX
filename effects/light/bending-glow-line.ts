import { clamp01, defineEffect, ease, lerp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';

type Param = 'length' | 'width' | 'bend' | 'turns' | 'drawTime' | 'drift' | 'bloom';

function trace(fx: Fx<Param>, calm: boolean) {
  const p = fx.p;
  const soft = fx.look.edge > 0.2;
  const phase = fx.rand.range(-0.34, 0.34);
  const width = p.width * Math.sqrt(fx.intensity) * (soft ? 1 : 1.18);
  const grow = (u: number) => ease.out(clamp01(u / p.drawTime));
  const chase = (u: number) => ease.smooth(clamp01((u - 0.51) / 0.44));
  const strength = (u: number) =>
    ease.out(clamp01(u / 0.15)) * ease.smooth(clamp01((0.94 - u) / 0.28));

  // Send one bend through the stroke as it writes, then let the tail follow it around.
  const path = (s: number, u: number): Vec2 => {
    const t = calm ? s : lerp(chase(u), grow(u), s);
    const wave = (t - 0.5) * TAU * p.turns + phase +
      p.drift * (calm ? 0.04 : 0.5 - ease.smooth(u));
    const bow = p.bend * (0.65 + 0.35 * (calm ? 1 : grow(u)));
    return [(t - 0.5) * p.length, bow * Math.sin(wave)];
  };
  const taper = (s: number) => Math.pow(Math.max(0, Math.sin(Math.PI * s)), 0.42);
  const line = { path, taper, segments: 56, dur: 1.17 };
  fx.ribbon({
    ...line, name: 'halo', color: 'secondary', glow: soft ? 0.8 : 0,
    width: u => width * p.bloom * (soft ? 2 : 1.23) * strength(u), alpha: soft ? 0.41 : 1,
  });
  fx.ribbon({
    ...line, name: 'edge', color: 'primary', glow: 0.4,
    width: u => width * 1.45 * strength(u),
  });
  fx.ribbon({
    ...line, name: 'thread', color: 'core', glow: 0.18,
    width: u => width * 0.96 * strength(u) * (0.75 + 0.25 * grow(u)),
  });
  fx.sound('sweep', { volume: 0.3, pitch: 1.3 });
}

export default defineEffect({
  id: 'light.bending-glow-line',
  title: 'Bending glow line',
  category: 'light',
  use: 'Place the midpoint of this pale curling line over a spell gesture to trace its path through the air.',
  find: {
    en: ['bending pale glow line', 'curving light thread', 'wavy glowing stroke', 'luminous filament'],
    zh: ['弯曲的微光线', '发光曲线', '波浪光丝'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: 1.25,
  extent: 2.35,
  extentMax: 3.15,
  kind: 'cord',
  objects: [],
  elemental: true,
  params: {
    length: { default: 4.2, min: 2.8, max: 5.6, about: 'Distance between the ends of the stroke along its axis.' },
    width: { default: 0.17, min: 0.095, max: 0.22, about: 'Thickness of the luminous thread.' },
    bend: { default: 0.78, min: 0.3, max: 1.12, about: 'How far the bends reach above and below the axis.' },
    turns: { default: 1.05, min: 0.62, max: 1.32, about: 'Number of waves along the line.' },
    drawTime: { default: 0.47, min: 0.23, max: 0.66, about: 'Fraction of the play spent writing the line.' },
    drift: { default: 2.6, min: 0.5, max: 4.2, about: 'How far the bends travel along the stroke in radians.' },
    bloom: { default: 1.8, min: 1.42, max: 2.5, about: 'Breadth of the outer glow around the thread.' },
  },
  variants: {
    tinyBrown: {
      about: 'A tiny brown line bends around a small detail like a quick pen stroke.',
      colors: { primary: '#a46232', secondary: '#743f20', core: '#df9c61' },
      scale: 0.57, glow: 0.18, speed: 1.25,
      params: { turns: 1.23, bend: 0.92, bloom: 2.17, width: 0.22 },
    },
    moonbow: {
      about: 'A slow silver arc hangs briefly over a ward.',
      colors: ['#aad5fe', '#5863ae', '#f9ffff'], speed: 0.72,
      params: { turns: 0.65, drift: 0.74, bend: 1, bloom: 2.4 },
    },
    emberWisp: {
      about: 'A quick amber ripple trails a hot spell.',
      colors: ['#ff9c3f', '#db3818', '#fff4bc'], speed: 1.5,
      params: { turns: 1.32, bend: 0.52, width: 0.19, drift: 4 },
    },
  },
  build(fx) { trace(fx, false); },
  reduced(fx) { trace(fx, true); },
});
