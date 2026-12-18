import { defineEffect } from '../../core/index.ts';

const turn = 2 * Math.PI;
type Builder = Parameters<typeof defineEffect>[0]['build'];

function procession(calm: boolean): Builder {
  return function build(fx) {
    const { count, radius, reach, depth, width, stagger, arc, spin } = fx.p as Record<
      'count' | 'radius' | 'reach' | 'depth' | 'width' | 'stagger' | 'arc' | 'spin', number>;
    const n = Math.round(count);
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const close = { size: (u: number) => Math.max(0, 1 - 1.3 * u) ** 2,
      alpha: (u: number) => Math.max(0, 1 - 1.2 * u * u) };
    for (let i = 0; i < n; i++) {
      const lane = i % 2 ? -1 : 1;
      const phase = fx.rand.range(0, turn);
      const r = radius * (0.89 + 0.11 * Math.cos(phase));
      const offset = (i + 0.45) / n;
      const age = (u: number) => (u + offset) % 1;
      // Ease the circles down into the floor at each end of their crossing.
      const envelope = (t: number) => {
        const a = Math.min(1, t / stagger, (1 - t) / stagger);
        return a * a * (3 - 2 * a);
      };
      const weight = (u: number) => calm ? 0.82 : envelope(age(u));
      const path = (inset: number, sweep: number, start: number) => (s: number, u: number): [number, number] => {
        const t = calm ? offset + 0.025 * Math.sin(turn * u) : age(u);
        const x = reach * (2 * t - 1);
        const y = depth * (lane * Math.cos(Math.PI * t) + 0.13 * Math.sin(phase));
        const theta = phase + turn * (start + sweep * s + lane * spin * (calm ? 0 : t));
        const rad = r * inset * (0.46 + 0.54 * weight(u));
        return [k * (x + rad * Math.cos(theta)), k * (y + rad * Math.sin(theta))];
      };
      const floor = { space: 'ground' as const, head: 1, tail: 0, alpha: 1, close };
      const band = (factor: number) => (u: number) => width * k * factor * weight(u);
      fx.ribbon({ ...floor, name: 'aureole', path: path(1, 1, 0), segments: 28, taper: () => 1,
        width: band(flat ? 1.7 : 2.8), color: 'secondary', glow: 0.85, alpha: flat ? 1 : 0.31 });
      fx.ribbon({ ...floor, name: 'rings', path: path(1, 1, 0), segments: 28, taper: () => 1,
        width: band(1), color: ['primary', 'accent', 'primary'], glow: 0.7 });
      fx.ribbon({ ...floor, name: 'crescents', path: path(0.73, arc, 0.5), segments: 14,
        width: band(0.72), taper: s => Math.sin(Math.PI * s), color: ['secondary', 'accent', 'primary'], glow: 0.8 });
      fx.ribbon({ ...floor, name: 'highlights', path: path(1, arc * 0.68, 0.04), segments: 10,
        width: band(0.58), taper: s => Math.sin(Math.PI * s), color: ['accent', 'core', 'accent'], glow: 1 });
    }
    fx.sound('sweep', { volume: 0.24, pitch: 0.72, loop: true });
  };
}

export default defineEffect({
  id: 'light.gliding-floor-rings',
  title: 'Glowing rings gliding across the floor',
  category: 'light',
  use: 'Place at the centre of a hall or stage to send a slow procession of luminous rings across the floor.',
  find: {
    en: ['slow glowing rings cross floor', 'moving circles of light on the ground', 'gliding floor halos', 'luminous rings drifting across a stage'],
    zh: ['发光圆环缓缓掠过地面', '地板上移动的光圈', '舞台地面流动光环'],
  },
  events: ['spell.cast'],
  timing: 'loop', duration: 6, release: 0.6,
  extent: 4, extentMax: 5.3,
  kind: 'rings', objects: [], elemental: true,
  params: {
    count: { default: 4, min: 3, max: 6, about: 'Number of rings passing per cycle.' },
    radius: { default: 1.08, min: 0.78, max: 1.35, about: 'Radius of a fully opened circle.' },
    reach: { default: 3.1, min: 2.3, max: 4, about: 'Distance from the centre to either end of the glide.' },
    depth: { default: 1.15, min: 0.55, max: 1.65, about: 'How far the two lanes fan out across the floor.' },
    width: { default: 0.175, min: 0.11, max: 0.22, about: 'Width of the bright rim.' },
    stagger: { default: 0.19, min: 0.12, max: 0.29, about: 'Fraction of the crossing spent opening and closing at each edge.' },
    arc: { default: 0.43, min: 0.22, max: 0.68, about: 'Share of a circle traced by each inner crescent.' },
    spin: { default: 0.68, min: 0.25, max: 1.3, about: 'Turns of the highlights during a crossing.' },
  },
  variants: {
    moonWalk: { about: 'A few broad silver and blue rings coast slowly through a quiet hall.', colors: ['#78cfff', '#4664c9', '#ddfaff'], speed: 0.65, params: { count: 3, radius: 1.32, width: 0.11, spin: 0.3 } },
    parade: { about: 'A quick train of small gold and pink circles marks a procession route.', colors: ['#ffc246', '#e14475', '#fff1a0'], speed: 1.35, params: { count: 6, radius: 0.79, depth: 0.62, arc: 0.25 } },
    wideWeave: { about: 'Wide mint and violet tracks cross at the centre of a dance floor.', colors: ['#55ffbd', '#6749db', '#dba1ff'], params: { depth: 1.65, reach: 3.8, width: 0.19, arc: 0.6, spin: 1.2 } },
  },
  build: procession(false),
  reduced: procession(true),
});
