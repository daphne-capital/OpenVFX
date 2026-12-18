import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Vec2 } from '../../core/types.ts';
import { arcPearl } from '../../shapes/glitter-bubble-arcs.ts';

const grow = keys([0, 0], [0.14, 1], [0.61, 1], [0.84, 0.72], [1, 0]);
const swell = keys([0, 0], [0.19, 1.06], [0.31, 0.93], [0.73, 1], [1, 0]);
const trace = (u: number) => 1 - (1 - Math.min(1, u / 0.72)) ** 1.55;

export default defineEffect({
  id: 'water.glitter-bubble-arcs', category: 'water', title: 'Water arcs with glittering bubbles',
  use: 'Play at the waterline when a fountain springs open or a water spell erupts.',
  find: {
    en: ['water arcs with glittering bubbles', 'sparkling bubble fountain', 'arched water jets', 'twinkling splash'],
    zh: ['闪光泡泡水弧', '气泡喷泉', '弧形水柱', '水花闪烁'],
  },
  events: ['water.splash'], kind: 'liquid', objects: [], elemental: true,
  timing: 'once', duration: 1.55, center: [0, 1.05], extent: 2.35, extentMax: 3.2,
  params: {
    spread: { default: 2.05, min: 1.35, max: 2.65, about: 'Distance from the spring to the outer landings.' },
    height: { default: 2.35, min: 1.55, max: 2.9, about: 'Height of the tall pair of water arches.' },
    width: { default: 0.17, min: 0.08, max: 0.26, about: 'Thickness of each flowing stream.' },
    flight: { default: 1.05, min: 0.76, max: 1.18, about: 'Seconds for a jet to unroll and drain.' },
    count: { default: 7, min: 4, max: 8, about: 'Number of bubbles lifted off the jets.' },
    radius: { default: 0.21, min: 0.12, max: 0.27, about: 'Radius of a large bubble.' },
    glitter: { default: 0.32, min: 0.17, max: 0.46, about: 'Reach of the glints on the bubble rims.' },
    forks: { default: 0.16, min: 0.04, max: 1, about: 'Length of the two branching rays on each glint.' },
  },
  variants: {
    branchingGlitter: {
      about: 'Forks of golden starlight spread around larger bubbles above fine violet streams.',
      colors: ['#68e0ff', '#7454eb', '#ffbc42', '#fff6b3'],
      params: { forks: 1, glitter: 0.42, radius: 0.23, width: 0.085, count: 8 },
    },
    geyser: {
      about: 'A tall narrow spout shoots up quickly and scatters a dense spray of small bubbles.',
      params: { height: 2.9, spread: 1.38, flight: 0.81, count: 8, radius: 0.125, width: 0.22 },
    },
    lagoon: {
      about: 'Low turquoise fans carry a few big slow bubbles across a quiet pool.',
      colors: ['#23e6bd', '#08649e', '#9efef1'], speed: 0.8,
      params: { spread: 2.55, height: 1.62, count: 5, radius: 0.25, flight: 1.17 },
    },
  },
  build(fx) {
    const { spread, height, width, flight, count, radius, glitter, forks } = fx.p as Record<
      'spread' | 'height' | 'width' | 'flight' | 'count' | 'radius' | 'glitter' | 'forks', number>;
    const calm = fx.reduced;
    const power = Math.sqrt(fx.intensity);
    const n = Math.max(4, Math.round(count * power));
    for (let j = 0; j < 4; j++) {
      const side = j % 2 ? 1 : -1;
      const tall = j >= 2;
      const x = side * spread * (tall ? 0.52 : 1) * fx.rand.range(0.93, 1.02);
      const h = height * (tall ? 1 : 0.58) * fx.rand.range(0.92, 1.04);
      const phase = fx.rand.range(0, 6.28);
      const at = (tall ? 0.085 : 0) + fx.rand.range(0, 0.045);
      const dur = flight * (tall ? 1 : 0.88);
      const thickness = width * power * (tall ? 0.84 : 1);
      // Bend the stream outwards before the crest so the two jets separate at the spring.
      const point = (s: number): Vec2 => [x * s * (1.25 - 0.25 * s), 4 * h * s * (1 - s)];
      const head = (u: number) => calm ? 1 : trace(u);
      const tail = (u: number) => calm ? 0 : Math.max(0, (u - 0.59) / 0.41) ** 1.4;
      const taper = (s: number) => (0.36 + 0.64 * Math.sin(s * Math.PI) ** 0.6) *
        (1 + 0.16 * Math.sin(23 * s + phase) + 0.09 * Math.cos(39 * s + phase));
      fx.ribbon({ name: 'jets', at, dur, head, tail, path: point, segments: 42, taper,
        width: u => thickness * grow(u), color: ['secondary', 'primary', 'accent', 'secondary', 'primary'], glow: 0.18 });
      fx.ribbon({ name: 'crests', at, dur, head, tail, segments: 42,
        path: (s, u) => {
          const [px, py] = point(s);
          const slope = 4 * h * (1 - 2 * s);
          const offset = 0.28 * thickness * grow(u) * taper(s) / Math.hypot(slope, x);
          return [px - side * slope * offset, py + Math.abs(x) * offset];
        },
        width: u => thickness * 0.35 * grow(u), taper,
        color: ['accent', 'core', 'primary', 'core', 'accent'], glow: 0.48 });
      const amount = Math.ceil((n - j) / 4);
      for (let i = 0; i < amount; i++) {
        const s = 0.08 + 0.89 * (i + fx.rand.range(0.34, 0.66)) / amount;
        const [px, py] = point(s);
        const birth = at + dur * 0.72 * (1 - (1 - s) ** (1 / 1.55));
        const life = Math.min(1.48 - birth, fx.rand.range(0.72, 1.02));
        const r = radius * power * fx.rand.range(0.68, 1.26);
        const outward = (s < 0.5 ? -1 : 1) * side * fx.rand.range(0.14, 0.29);
        const lift = fx.rand.range(0.27, 0.65);
        const spin = fx.rand.range(-0.6, 0.6);
        const pos = (u: number): Vec2 => {
          const t = calm ? 0.52 : ease.outCubic(u);
          return [px + outward * t, py + lift * t];
        };
        const shine = glitter * power / r;
        const padding = 1.26 + 1.12 * shine;
        fx.shape(arcPearl, { name: 'bubbles', at: birth, dur: life, pos, size: u => r * padding * swell(u),
          color: 'primary', color2: 'secondary', color3: 'core', glow: 0.42,
          p: { angle: spin, side, padding, branch: forks,
            shine: u => shine * (calm ? 0.7 : 0.48 + 0.7 * Math.cos(6.6 * u + spin) ** 4) } });
      }
      fx.sprites({ name: 'spray', at: at + dur * 0.64, emit: 0.12, life: [0.23, 0.4],
        from: { shape: 'point', at: [x, 0] }, sprite: 'mote', count: fx.intensity * 7,
        dir: 1.57, spread: 2.35, speed: [0.75, 2.15], gravity: 9, drag: 1.4,
        size: [0.048, 0.084], sizeOver: grow, color: ['accent', 'primary', 'secondary'], glow: 0.36 });
    }
    fx.sound('splash', { volume: 0.46, pitch: 1.12 });
    fx.sound('sparkle', { at: flight * 0.35, volume: 0.28, pitch: 1.28 });
  },
});
