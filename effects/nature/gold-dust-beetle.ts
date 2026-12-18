import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { dustBeetle, dustGleam, dustPrint } from '../../shapes/gold-dust-beetle.ts';

const crossing = 2.2;
const duration = 2.8;

export default defineEffect({
  id: 'nature.gold-dust-beetle',
  title: 'Walking beetle with gold dust trails',
  category: 'nature',
  use: 'Play at the middle of a treasure route to have a beetle walk across it from left to right, leaving twin tracks of glinting gold dust.',
  find: {
    en: ['gold dust trails walking insect', 'walking beetle leaving gold dust', 'golden insect footprints', 'crawling scarab glitter trail', 'sparkling bug tracks'],
    zh: ['甲虫走过留下金粉', '昆虫爬行金色拖尾', '金粉足迹', '圣甲虫闪光轨迹'],
  },
  events: ['footstep'],
  timing: 'once',
  duration,
  extent: 2.55,
  extentMax: 3.4,
  kind: 'trail',
  objects: ['beetle'],
  params: {
    distance: { default: 3.6, min: 2.5, max: 4.6, about: 'Distance walked across the centre of the effect.' },
    size: { default: 0.71, min: 0.51, max: 0.97, about: 'Size of the beetle and separation of its foot tracks.' },
    bend: { default: 0.39, min: 0.1, max: 0.65, about: 'Sideways reach of the winding walk.' },
    steps: { default: 14, min: 9, max: 18, about: 'Number of alternating footfalls along the route.' },
    grain: { default: 0.21, min: 0.14, max: 0.25, about: 'Radius of the largest grains in each pinch of dust.' },
    spread: { default: 0.81, min: 0.48, max: 1, about: 'How far the gold scatters around a footfall.' },
    linger: { default: 1.32, min: 0.74, max: 1.85, about: 'Seconds a footprint glitters before it wears away.' },
    gleam: { default: 0.245, min: 0.14, max: 0.35, about: 'Length of the rays reflected by polished flecks.' },
  },
  variants: {
    moonSilver: {
      about: 'A large blue beetle takes long, slow steps through bright silver powder.',
      colors: ['#c4efff', '#26448a', '#799fff', '#f6ffff'], speed: 0.8,
      params: { size: 0.9, steps: 10, bend: 0.19, grain: 0.21, linger: 1.81 },
    },
    fireAnt: {
      about: 'A small red runner dashes along a straight path and scatters copper sparks.',
      colors: ['#ff7733', '#8e2351', '#ffcf69'], speed: 1.34,
      params: { size: 0.67, steps: 16, distance: 4.5, bend: 0.11, linger: 1.16, spread: 0.87, grain: 0.24 },
    },
    emerald: {
      about: 'An emerald shell winds between two broad trails of long-lived, glittering dust.',
      parts: { beetle: { colors: ['#14d497', '#144354', '#beff7d'] } },
      params: { bend: 0.62, spread: 1, gleam: 0.245, linger: 1.78, steps: 16 },
    },
  },
  build: walk(false),
  reduced: walk(true),
});

type Parameter = 'distance' | 'size' | 'bend' | 'steps' | 'grain' | 'spread' | 'linger' | 'gleam';

function walk(calm: boolean) {
  return function build(fx: Fx<Parameter>) {
    const { distance, size, bend, steps, grain, spread, linger, gleam } = fx.p as Record<Parameter, number>;
    const span = distance * (calm ? 0.56 : 1);
    const wave = bend * (calm ? 0.28 : 1);
    const n = Math.round(steps * (calm ? 0.53 : 1));
    const phase = (fx.rand.next() - 0.5) * 0.82;
    const path = (u: number): Vec2 => [span * (u - 0.5), wave * Math.sin(TAU * u + phase)];
    const heading = (u: number) => Math.atan2(wave * TAU * Math.cos(TAU * u + phase), span);
    const grow = keys([0, 0], [0.064, 1], [0.91, 1], [1, 0]);
    const weight = Math.sqrt(fx.intensity);

    // Each contact deposits two patches on the leading and trailing sides of a tripod.
    // Their centres are fixed at contact, so old steps never slide when the head turns.
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const [x, y] = path(u);
      const a = heading(u);
      const side = i % 2 === 0 ? 1 : -1;
      const at = crossing * u;
      const dur = Math.min(duration - at - 0.12, linger * (0.88 + 0.12 * fx.rand.next()));
      const c = Math.cos(a);
      const s = Math.sin(a);
      const radius = 0.71 * size + 0.36;
      const px = x - 0.26 * size * c + 0.0575 * size * side * s;
      const py = y - 0.26 * size * s - 0.0575 * size * side * c;
      fx.shape(dustPrint, {
        name: 'goldDust', at, dur, pos: [px, py], rot: a,
        size: radius, color: 'gold', color2: 'accent', color3: 'core',
        p: { grain: grain * Math.min(1.18, weight), spread, age: t => t, lead: side,
          gap: 0.6525 * size / radius, patch: 0.36 * (0.66 + 0.48 * size) / radius },
        alpha: keys([0, 0.45], [0.08, 1], [0.56, 1], [1, 0]), glow: 0.38,
      });
      if (i % 2 === 0) {
        const lane = i % 4 === 0 ? 1 : -1;
        const dx = -0.2 * size * lane;
        const dy = 0.6525 * size * lane;
        fx.shape(dustGleam, {
          name: 'glints', at: at + 0.09, dur: Math.min(dur * 0.68, 0.74),
          pos: [px + dx * c - dy * s, py + dx * s + dy * c], size: t => gleam * Math.sin(Math.PI * t) ** 2,
          color: 'gold', color2: 'core', glow: 0.66,
        });
      }
    }
    fx.shape(dustBeetle, {
      name: 'beetle', dur: crossing, pos: path, rot: heading, size: u => size * grow(u),
      color: 'primary', color2: 'secondary', color3: 'accent',
      p: { phase: u => u * Math.PI * n, stride: calm ? 0.07 : 0.16, sweep: u => 0.73 * Math.sin(u * TAU - 1.6) },
    });
    fx.sound('sparkle', { at: 0.19, volume: 0.18, pitch: 1.38 });
    fx.sound('sparkle', { at: 1.63, volume: 0.13, pitch: 1.64 });
  };
}
