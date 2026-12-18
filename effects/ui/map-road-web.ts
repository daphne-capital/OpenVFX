import { defineEffect } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';

type Point = [number, number];

function step(t: number, start: number, end: number) {
  const x = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return x * x * (3 - 2 * x);
}

export default defineEffect({
  id: 'ui.map-road-web',
  title: 'Road snare',
  category: 'ui',
  use: 'Place at the blocked district on a map to show a red web catching intersections and pulling the roads inward.',
  find: {
    en: ['red web pulling map roads', 'street grid snare', 'city map lockdown', 'spiderweb tightening on intersections', 'blocked routes'],
    zh: ['红色蛛网拉扯地图道路', '街区封锁', '路网收紧', '城市地图陷阱', '道路受阻'],
  },
  events: ['ui.error'],
  timing: 'once',
  duration: 1.8,
  extent: 2.3,
  extentMax: 3,
  kind: 'cord',
  objects: ['roads'],
  params: {
    radius: { default: 2, min: 1.45, max: 2.55, about: 'Half the span of the street map.' },
    roadWidth: { default: 0.105, min: 0.065, max: 0.15, about: 'Width of the main streets before they bend.' },
    threads: { default: 3, min: 2, max: 4, about: 'Number of scalloped cross threads between the spokes.' },
    silk: { default: 0.094, min: 0.074, max: 0.115, about: 'Thickness of the taut radial strands.' },
    pull: { default: 0.35, min: 0.12, max: 0.51, about: 'How far the web drags the junctions toward its hub.' },
    catchTime: { default: 0.41, min: 0.29, max: 0.54, about: 'Fraction of the play before the last junction catches.' },
    knot: { default: 0.11, min: 0.075, max: 0.155, about: 'Radius of the knots that fasten the web to the streets.' },
  },
  variants: {
    lockdown: { about: 'A thick crimson net closes hard over a besieged district.', colors: ['#f3283f', '#465674', '#ffad6f'], params: { threads: 4, pull: 0.5, silk: 0.08 } },
    tripwire: { about: 'A thin amber trap snaps shut quickly over a checkpoint.', colors: ['#ffae28', '#693d65', '#ffd985'], speed: 1.45, params: { threads: 2, catchTime: 0.3, knot: 0.08 } },
    frost: { about: 'A broad icy lattice slowly draws the routes together.', colors: ['#57ecff', '#3453af', '#ae9bff'], speed: 0.78, params: { radius: 2.45, pull: 0.19, catchTime: 0.53 } },
  },
  build(fx) {
    const { radius, roadWidth, threads, silk, pull, catchTime, knot } = fx.p as Record<
      'radius' | 'roadWidth' | 'threads' | 'silk' | 'pull' | 'catchTime' | 'knot', number>;
    const k = Math.sqrt(fx.intensity);
    const r = radius * k;
    const weight = k * (fx.look.theme.pixel > 0 ? 1.24 : 1);
    const angle = fx.rand.range(-0.21, 0.21);
    const c = Math.cos(angle), s = Math.sin(angle);
    const x = [fx.rand.range(-0.72, -0.62), fx.rand.range(-0.29, -0.18), fx.rand.range(0.18, 0.29), fx.rand.range(0.62, 0.72)];
    const y = [fx.rand.range(-0.7, -0.61), fx.rand.range(-0.29, -0.18), fx.rand.range(0.18, 0.29), fx.rand.range(0.61, 0.7)];
    const anchors: Point[] = [[x[3]!, y[2]!], [x[2]!, y[3]!], [x[1]!, y[3]!], [x[0]!, y[2]!],
      [x[0]!, y[1]!], [x[1]!, y[0]!], [x[2]!, y[0]!], [x[3]!, y[1]!]];
    const tension = (u: number) => step(u, catchTime, catchTime + 0.17) * (1 - step(u, 0.73, 0.91));
    // The streets and their knots use the same deformation; the outskirts stay fixed.
    const street = (a: number, b: number, u: number): Point => {
      const d = a * a + b * b;
      const scale = r * (1 - pull * tension(u) * Math.max(0, 1 - d * d));
      return [(a * c - b * s) * scale, (a * s + b * c) * scale];
    };
    const end = (u: number) => 1 - step(u, 0.76, 0.96);
    const flat = () => 1;
    for (let i = 0; i < 8; i++) {
      const horizontal = i < 4;
      const lane = (horizontal ? y : x)[i % 4]!;
      const major = i === 1 || i === 6;
      const lo = fx.rand.range(-1, -0.81), hi = fx.rand.range(0.81, 1);
      const path = (v: number, u: number): Point => {
        const t = (lo + (hi - lo) * v) * end(u);
        const offset = lane * end(u);
        return horizontal ? street(t, offset, u) : street(offset, t, u);
      };
      const width = (u: number) => roadWidth * weight * (major ? 1.28 : 0.73) * step(u, 0, 0.12) * end(u);
      const retract = (u: number) => step(u, 0.84, 0.95);
      fx.ribbon({ name: 'roads', path, width, head: u => 1 - 0.5 * retract(u), tail: u => 0.5 * retract(u), segments: 16, taper: flat, color: major ? 'secondary' : 'accent', glow: 0 });
      if (major) {
        for (let dash = 0; dash < 9; dash++) {
          fx.ribbon({ name: 'roads', path: (v, u) => path((dash + 0.2 + v * 0.6) / 9, u),
            width: u => width(u) * 0.32, head: u => 1 - step(u, 0.75, 0.84), segments: 2, taper: flat, color: 'core', glow: 0 });
        }
      }
    }

    const point = (i: number, u: number): Point => {
      const [a, b] = anchors[i % 8]!;
      return street(a, b, u);
    };
    const exit = (u: number) => 1 - step(u, 0.72, 0.89);
    const arrival = anchors.map(() => catchTime - fx.rand.range(0, 0.07));
    const spoke = (i: number, v: number, u: number): Point => {
      const [a, b] = point(i, u);
      const bow = 0.31 * v * (1 - v) * (1 - tension(u));
      return [a * v - b * bow, b * v + a * bow];
    };
    const threadColor = fx.recoloured('spokes') ? 'primary' : 'bad';
    for (let i = 0; i < 8; i++) {
      const caught = arrival[i]!;
      fx.ribbon({
        name: 'spokes', segments: 8, color: threadColor, glow: 0.16,
        path: (v, u) => spoke(i, v, u),
        head: u => step(u, 0.055, caught) * exit(u),
        width: u => silk * weight * exit(u), taper: v => 0.76 + 0.42 * v,
      });
    }
    const count = Math.round(threads);
    for (let j = 1; j <= count; j++) {
      const f = j / count;
      const start = 0.055 + f * (catchTime - 0.09);
      fx.ribbon({
        name: 'web', segments: 40, head: u => 1 - step(u, 0.84, 0.89), taper: flat, color: fx.recoloured('web') ? 'primary' : 'bad', glow: 0.12,
        width: u => silk * weight * (j === count ? 1 : 0.74) * step(u, start, start + 0.09) * exit(u),
        path: (v, u) => {
          const i = Math.floor(v * 8), t = v * 8 - i;
          const reach = f * exit(u);
          const [a, b] = spoke(i, reach, u), [d, e] = spoke(i + 1, reach, u);
          const inset = 1 - (0.83 - 0.32 * tension(u)) * t * (1 - t);
          return [(a + (d - a) * t) * inset, (b + (e - b) * t) * inset];
        },
      });
    }
    for (let i = 0; i < 8; i++) {
      const caught = arrival[i]!;
      fx.shape(disc, {
        name: 'knots', pos: u => point(i, u), color: 'accent', glow: 0.16,
        size: u => 1.3 * knot * weight * step(u, caught - 0.045, caught + 0.035) * (1 - step(u, 0.71, 0.79)),
        p: { hole: -0.1, radius: 0.69 },
      });
    }
    const hub = (u: number) => knot * weight * (1.7 + tension(u) * 0.64) * step(u, 0, 0.12) * (1 - step(u, 0.81, 0.96));
    fx.shape(disc, { name: 'hub', size: u => hub(u) * 1.25, color: 'primary', p: { radius: 0.69, hole: -0.1 }, glow: 0.1 });
    fx.shape(ring, { name: 'hub', size: hub, color: 'core', p: { radius: 0.56, width: 0.23 }, glow: 0.22 });
    fx.sound('hit', { at: fx.duration * (catchTime + 0.12), volume: 0.38, pitch: 1.3 });
  },
});
