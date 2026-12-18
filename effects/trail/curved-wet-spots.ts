import { defineEffect, ease } from '../../core/index.ts';
import { wetSpot } from '../../shapes/wet-spot.ts';

export default defineEffect({
  id: 'trail.curved-wet-spots',
  title: 'Curved trail of wet spots',
  category: 'trail',
  use: 'Place at the middle of a turn to leave a trail of water on the ground behind a dripping character.',
  find: {
    en: ['curved trail of wet spots', 'water droplets along a curve', 'dripping wet trail', 'arc of little puddles', 'water marks on the floor'],
    zh: ['弯曲的水迹', '一串湿斑', '地面水滴痕迹', '弧形水洼'],
  },
  events: ['dash'],
  timing: 'once',
  duration: 1.8,
  extent: 2.25,
  extentMax: 2.95,
  kind: 'liquid',
  objects: [],
  elemental: true,
  params: {
    count: { default: 8, min: 5, max: 11, about: 'How many pools mark the turn.' },
    span: { default: 3.6, min: 2.8, max: 4.6, about: 'Distance between the first and last wet spots.' },
    bend: { default: 1.46, min: 0.61, max: 2, about: 'How far the trail bows away from its endpoints.' },
    radius: { default: 0.37, min: 0.25, max: 0.45, about: 'Size of each patch of wet ground.' },
    depth: { default: 0.72, min: 0.49, max: 0.94, about: 'Depth of each pool from front to back.' },
    scatter: { default: 1.4, min: 1, max: 2.1, about: 'Separation of the smaller beads from each pool in pool radii.' },
    travel: { default: 0.63, min: 0.32, max: 0.85, about: 'Seconds for the last drop to land after the first.' },
  },
  variants: {
    drizzle: { about: 'A quick scatter of fine rain beads across a shallow turn.', params: { count: 11, radius: 0.25, bend: 0.78, travel: 0.4 }, speed: 1.22 },
    spill: { about: 'A few wide, slow splats from a sloshing bucket.', params: { count: 5, radius: 0.45, depth: 0.89, travel: 0.82, scatter: 1.83 }, speed: 0.8 },
    hairpin: { about: 'A tight hooked run of turquoise pools left by a sharp change of direction.', params: { bend: 2, span: 2.8, count: 7 }, colors: ['#28baba', '#135579', '#68efd9'] },
  },
  build(fx) {
    const { count, span, bend, radius, depth, scatter, travel } = fx.p;
    const n = Math.round(count);
    const weight = Math.sqrt(fx.intensity);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const a = (t - 0.5) * 2.52;
      const x = span * 0.5 * Math.sin(a) / Math.sin(1.26);
      const y = bend * ((Math.cos(a) - Math.cos(1.26)) / (1 - Math.cos(1.26)) - 0.5);
      const phase = fx.rand.range(0, 1) * 6.28;
      const r = radius * weight * (0.75 + 0.36 * fx.rand.range(0, 1)) * (i % 3 === 1 ? 0.78 : 1);
      const start = t * travel;
      const life = 1.61 - travel * 0.6 + t * (0.08 - travel * 0.4);
      const size = (u: number) => r * ease.outCubic(Math.min(1, u / 0.13)) *
        (1 - Math.pow(Math.max(0, (u - 0.52) / 0.48), 1.65));
      const ripple = (u: number) => 0.14 * Math.sin(13 * u) * (1 - u);
      const small = i % 3 === 1;
      fx.shape(wetSpot, {
        space: 'ground', pos: [x, y], at: start, dur: life, size, glow: 0,
        name: small ? 'drops' : 'pools', color: small ? 'accent' : 'primary',
        color2: 'secondary', color3: small ? 'core' : 'accent', p: { phase, depth, ripple },
      });
      if (i % 2 === 1) {
        // Alternate the splash side along the curve, keeping the last bead inside.
        const side = (i === n - 1 || i % 4 === 3 ? -1 : 1) * r * scatter;
        const angle = a + fx.rand.range(-0.465, 0.465);
        const bead = fx.rand.range(0.36, 0.53);
        fx.shape(wetSpot, {
          name: 'beads', space: 'ground', at: start + 0.05, dur: life * 0.82,
          pos: [x + side * Math.sin(angle), y + side * Math.cos(angle)],
          size: u => size(u) * bead, color: 'accent', color2: 'primary', color3: 'secondary', glow: 0,
          p: { depth: 0.9, phase: phase + 1 },
        });
      }
    }
    fx.sound('splash' as Parameters<typeof fx.sound>[0], { volume: 0.32 });
  },
});
