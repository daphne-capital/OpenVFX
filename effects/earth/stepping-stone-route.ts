import { clamp01, defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { routeStone, routeRim } from '../../shapes/earth-stepping-stone-route.ts';

type RouteParam = 'radius' | 'bend' | 'length' | 'width' | 'beads' | 'travel' | 'count';

function draw(fx: Fx<RouteParam>, calm: boolean) {
  const { radius, bend, length, width, beads, travel } = fx.p;
  const count = Math.round(fx.p.count);
  const reach = length * 0.5;
  const path = (s: number): Vec2 => [
    (2 * s - 1) * reach,
    (2 * s - 1) * reach * 0.56 + bend * Math.sin(s * TAU),
  ];
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const sweep = calm ? 0.12 : travel;
  const linger = 2.03 - sweep;
  const scale = radius * Math.min(1, length / (count - 1) / 0.96);
  const start = 0.18;
  const time = sweep + linger;
  const end = start + time;

  for (let i = count - 1; i >= 0; i--) {
    const s = i / (count - 1);
    const pos = path(s);
    const tilt = (fx.rand.next() - 0.5) * 0.72;
    const size = scale * (0.92 + 0.13 * fx.rand.next());
    const at = start + s * sweep;
    const appear = calm ? 0 : 0.13 * s;
    const life = end - appear + 0.08;
    const rock = (u: number) => size * ease.outCubic(clamp01(u * life / 0.26))
      * ease.smooth(clamp01((1 - u) * life / 0.44));
    fx.shape(routeStone, {
      name: 'stones', space: 'ground', pos, at: appear, dur: life,
      size: [rock, u => rock(u) * 0.84], p: { tilt },
      color: 'primary', color2: 'secondary', color3: 'accent',
    });
    const rim = (u: number) => size * ease.outCubic(clamp01(10 * u))
      * ease.smooth(clamp01((1 - u) / 0.29));
    fx.shape(routeRim, {
      name: 'outlines', space: 'ground', pos, at, dur: linger,
      size: [rim, u => rim(u) * 0.84],
      color: 'primary', color2: 'core', color3: 'accent', glow: 0.58 * k,
      p: { tilt, width: width * (0.7 + 0.3 * k), split: u => ease.smooth(clamp01((u - 0.4) / 0.32)), bead: beads },
      alpha: flat ? 1 : keys([0, 0.2], [0.12, 1], [0.62, 1], [1, 0]),
    });
  }

  fx.ribbon({
    name: 'route', space: 'ground', at: start, dur: time, path,
    head: u => clamp01(u * time / sweep),
    tail: u => clamp01((u * time - linger * 0.58) / sweep),
    width: u => width * scale * 1.55 * k * ease.smooth(clamp01((1 - u) * 5)),
    taper: s => 0.68 + 0.32 * s,
    color: ['accent', 'core', 'accent'], glow: 0.46,
  });
  fx.sound('sweep', { at: start, volume: 0.28 });
  fx.sound('sparkle', { at: start + sweep, volume: 0.38 });
}

export default defineEffect({
  id: 'earth.stepping-stone-route',
  title: 'Stepping stone route',
  category: 'earth',
  use: 'Centre on a crossing to trace the safe route over stepping stones as each lit edge fades into beads.',
  find: {
    en: ['fading route outline on stones', 'glowing stepping stone path', 'mark a safe crossing', 'outline dissolves into beads'],
    zh: ['石板路线描边渐隐', '发光的踏脚石', '过河路径提示', '轮廓化为光珠'],
  },
  events: ['ui.select', 'level.start'],
  timing: 'once',
  duration: 2.45,
  extent: 3.4,
  extentMax: 4.2,
  kind: 'trace',
  objects: ['stones'],
  params: {
    count: { default: 6, min: 4, max: 7, about: 'Number of stones in the crossing, rounded to a whole number.' },
    length: { default: 5.1, min: 4, max: 6.4, about: 'Horizontal distance between the first and last stones.' },
    radius: { default: 0.67, min: 0.44, max: 0.76, about: 'Size of each slab and its outline before fitting the gaps.' },
    bend: { default: 0.86, min: 0, max: 1.54, about: 'Sideways swing of the bends along the path.' },
    width: { default: 0.2, min: 0.08, max: 0.28, about: 'Thickness of the route and its glowing borders.' },
    beads: { default: 0.16, min: 0.055, max: 0.21, about: 'Radius of the beads left behind by the dissolving rims.' },
    travel: { default: 0.75, min: 0.52, max: 1.26, about: 'Seconds for the light to reach the last stone.' },
  },
  variants: {
    pearlOutline: {
      about: 'Bright outlines fade into large balls of light along an invisible crossing.',
      objects: false, params: { beads: 0.21, width: 0.26, count: 4, radius: 0.76, travel: 0.68 },
    },
    causeway: {
      about: 'A long straight row of closely spaced slabs marks a bridge.',
      params: { bend: 0, length: 6.4, count: 7, travel: 1.26 },
    },
    shortcut: {
      about: 'A short hooked crossing lights up quickly for a nearby escape.',
      params: { count: 5, length: 4, bend: 1.48, travel: 0.62 }, speed: 1.25,
    },
  },
  build: fx => draw(fx, false),
  reduced: fx => draw(fx, true),
});
