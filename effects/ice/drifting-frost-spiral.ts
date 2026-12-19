import { clamp01, defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { driftCrystal } from '../../shapes/drift-crystal.ts';

type Param = 'radius' | 'turns' | 'width' | 'drift' | 'spin' | 'flakes' | 'crystalSize' | 'powder';
const duration = 2.4;

function build(fx: Fx<Param>) {
  const { radius, turns, width, drift, spin, flakes, crystalSize, powder } = fx.p as Record<Param, number>;
  const calm = fx.reduced;
  const k = Math.sqrt(fx.intensity);
  const seed = fx.rand.next();
  const phase = 1.65 + (seed - 0.5) * 1.25;
  const travel = drift * (calm ? 0.18 : 1);
  const turn = spin * (calm ? 0.065 : 1);
  const flat = fx.look.solid > 0;
  const head = (u: number) => calm ? 1 : 0.075 + 0.925 * ease.outCubic(clamp01(u / 0.49));
  const tail = (u: number) => calm ? 0 : clamp01((u - 0.51) / 0.39) ** 1.35;
  const weight = keys([0, 0], [0.11, 0.88], [0.32, 1], [0.55, 0.92], [0.77, 0.4], [0.9, 0]);

  // Measure along the coil from its eye, so the free end keeps its bearing as turns change.
  const bearing = (s: number, u: number) => phase + (s - 1) * turns * TAU + turn * (u - 0.38);
  const point = (s: number, u: number, offset = 0): Vec2 => {
    const a = bearing(s, u);
    const d = travel * u * (0.32 + u);
    const r = radius * (0.055 + 0.945 * s) * (1 - (calm ? 0 : 0.31) * clamp01((u - 0.46) / 0.5)) + offset;
    return [d + r * Math.cos(a), d * 0.74 + r * Math.sin(a) * 0.93];
  };
  const taper = (s: number) => (0.46 + 0.54 * s) * Math.min(1, (1 - s) * 14, s * 23);
  const band = { dur: duration, head, tail, segments: 128, taper };
  const thick = width * k;
  fx.ribbon({ ...band, name: 'coil', path: (s, u) => point(s, u),
    width: u => thick * weight(u), color: ['secondary', 'primary', 'secondary', 'primary', 'secondary'], glow: 0.14 });
  fx.ribbon({ ...band, name: 'frostEdge', path: (s, u) => point(s, u, thick * weight(u) * taper(s) * 0.23),
    width: u => thick * 0.46 * weight(u), color: ['primary', 'accent', 'core', 'accent', 'core'], glow: 0.36 });
  // An interrupted thread off the inside face gives the ice a wind-combed edge.
  fx.ribbon({ ...band, name: 'filament', path: (s, u) => point(s, u, -thick * taper(s) * (0.71 + 0.26 * Math.cos(s * 23))),
    width: u => thick * 0.24 * weight(u), taper: s => taper(s) * (0.5 + 0.5 * Math.cos(s * 27 + phase)),
    color: ['accent', 'primary', 'accent'], glow: 0.3 });

  const count = Math.round(flakes);
  for (let i = 0; i < count; i++) {
    const s = 0.23 + 0.73 * (i + fx.rand.next() * 0.42) / count;
    const side = i % 2 ? 1 : -1;
    const offset = side * thick * (0.44 + 0.41 * fx.rand.next());
    const size = crystalSize * k * (i === count - 1 ? 1.8 : 0.78 + 0.47 * fx.rand.next());
    const start = calm ? 0 : 0.49 * (1 - Math.cbrt((1 - s) / 0.925));
    const loose = 0.36 + 0.17 * s + fx.rand.next() * 0.17;
    const end = 0.74 + 0.16 * s + 0.055 * fx.rand.next();
    const angle = fx.rand.next() * TAU;
    const peel = (u: number) => clamp01((u - loose) / (end - loose));
    const slip = (0.23 + fx.rand.next() * 0.52) * (calm ? 0.08 : 1);
    fx.shape(driftCrystal, {
      name: 'crystals', dur: duration,
      pos: u => {
        const f = peel(u) ** 2;
        const [x, y] = point(s, u, offset - radius * 0.14 * f);
        return [x + slip * f * 0.74, y + side * slip * f * 0.36];
      },
      rot: u => angle + turn * (u - 0.38) * (1 + side * 0.42),
      size: u => 1.32 * size * ease.outCubic(clamp01((u - start) / 0.12)) * (1 - peel(u) ** 1.7),
      color: 'core', color2: 'accent', color3: 'secondary', glow: flat ? 0 : 0.34,
      p: { fork: 0.23 + fx.rand.next() * 0.11 },
    });
  }

  // Emit from several stations along the unraveling spiral, then let the wind take the grains.
  for (let i = 0; i < 7; i++) {
    const s = 0.22 + i * 0.12;
    const u = 0.19 + i * 0.08;
    fx.sprites({ name: 'powder', sprite: i % 2 ? 'shard' : 'mote', at: duration * u,
      from: { shape: 'disc', at: point(s, u), r: width * 0.9 }, count: powder * fx.intensity / 7,
      emit: 0.11, life: [0.32, 0.57], gravity: -0.62, drag: 1.5,
      dir: bearing(s, u) + 1.1, spread: 1.45, speed: calm ? [0.04, 0.22] : [0.38, 1.42],
      size: [0.04 * k, 0.088 * k], sizeOver: keys([0, 0], [0.16, 1], [0.58, 0.72], [1, 0]),
      color: ['core', 'accent', 'primary'], glow: 0.49 });
  }
  fx.sound('rise', { at: 0.03, pitch: 1.16, volume: 0.27 });
  fx.sound('sparkle', { at: 0.45, pitch: 1.24, volume: 0.36 });
}

export default defineEffect({
  id: 'ice.drifting-frost-spiral', title: 'Drifting frost spiral', category: 'ice',
  use: 'Play at the tip of a frost spell as a curling ribbon of ice breaks loose and drifts away.',
  find: {
    en: ['coiling frost spiral drifting away', 'floating ice swirl', 'unwinding snowflake spiral', 'windblown frost curl'],
    zh: ['盘旋飘散的冰霜', '冰霜螺旋', '雪花旋涡', '随风飘走的冰晶'],
  },
  events: ['spell.cast'], timing: 'once', duration, elemental: true, kind: 'vortex', objects: [],
  center: [0.38, 0.32], extent: 2.18, extentMax: 3.1,
  params: {
    radius: { default: 1.66, min: 1.22, max: 2.1, about: 'Outer reach of the open curl in units.' },
    turns: { default: 2.06, min: 1.36, max: 2.65, about: 'Turns of frost between the eye and the loose tip.' },
    width: { default: 0.205, min: 0.12, max: 0.28, about: 'Full thickness of the ice ribbon in units.' },
    drift: { default: 1.15, min: 0.48, max: 1.75, about: 'Distance scale for the diagonal drift away from the cast.' },
    spin: { default: 3.1, min: 1.1, max: 5.6, about: 'Rotation in radians over the life of the curl.' },
    flakes: { default: 8, min: 4, max: 12, about: 'Number of branched snow crystals on the ribbon.' },
    crystalSize: { default: 0.275, min: 0.19, max: 0.34, about: 'Radius of a typical frost crystal in units.' },
    powder: { default: 56, min: 21, max: 98, about: 'Grains of loose frost shed by the curl.' },
  },
  variants: {
    flurry: { about: 'A fast, tight snow flurry with extra powder for a quick cast.', speed: 1.36, params: { radius: 1.28, spin: 5.5, powder: 96, width: 0.14 } },
    lace: { about: 'An open curl hung with large crystals for a gentle winter charm.', params: { turns: 1.45, flakes: 11, crystalSize: 0.26, width: 0.125, spin: 1.2 } },
    glacier: { about: 'A broad, deep blue coil that lingers over a heavy freeze.', colors: ['#519de7', '#284fb4', '#91ebff'], speed: 0.76, params: { radius: 2, width: 0.28, drift: 0.52, flakes: 5 } },
  },
  build, reduced: build,
});
