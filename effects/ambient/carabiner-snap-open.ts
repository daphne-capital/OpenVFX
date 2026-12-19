import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';

type Point = readonly [number, number];
type Line = (s: number, u: number) => Point;

// Each span joins the next tangentially, from the hooked nose down to the axle.
const spans: readonly (readonly [Point, Point, Point, Point])[] = [
  [[0.64, 0.39], [0.83, 0.74], [0.56, 1.12], [0.17, 1.05]],
  [[0.17, 1.05], [-0.34, 0.96], [-0.66, 0.84], [-0.66, 0.45]],
  [[-0.66, 0.45], [-0.66, 0.12], [-0.61, -0.34], [-0.54, -0.68]],
  [[-0.54, -0.68], [-0.45, -1.12], [0.11, -1.19], [0.31, -0.63]],
];
function spine(s: number): Point {
  const i = Math.min(3, Math.floor(4 * s));
  const [a, b, c, d] = spans[i]!;
  const t = s * 4 - i, v = 1 - t;
  const coord = (j: 0 | 1) => v ** 3 * a[j] + 3 * v * t * (v * b[j] + t * c[j]) + t ** 3 * d[j];
  return [coord(0), coord(1)];
}

export default defineEffect({
  id: 'ambient.carabiner-snap-open', title: 'Carabiner snaps open', category: 'ambient',
  use: 'Play over the harness clip when a climber releases a latch and the spring gate snaps inward.',
  find: {
    en: ['climbing gear snapping open', 'carabiner gate release', 'unclip climbing harness', 'snap hook opens', 'spring loaded climbing clip'],
    zh: ['攀岩装备弹开', '登山扣弹开', '攀岩安全扣解锁', '弹簧锁扣打开'],
  },
  events: ['ui.confirm'], timing: 'once', duration: 1, elemental: true,
  extent: 1.54, extentMax: 2.15, kind: 'sweep', objects: ['frame', 'gate', 'hinge'],
  params: {
    size: { default: 1, min: 0.73, max: 1.28, about: 'Scale of the climbing clip and its click marks.' },
    gauge: { default: 0.21, min: 0.15, max: 0.26, about: 'Thickness of the forged rail and spring arm.' },
    tilt: { default: 0.24, min: -0.4, max: 0.64, about: 'Clockwise lean of the carabiner in radians.' },
    angle: { default: 0.96, min: 0.57, max: 1.1, about: 'Angle in radians through which the gate opens.' },
    snapTime: { default: 0.15, min: 0.09, max: 0.29, about: 'Seconds the gate takes to swing free of the nose.' },
    count: { default: 7, min: 3, max: 14, about: 'Number of small sparks flicked off the catch.' },
    reach: { default: 0.4, min: 0.22, max: 0.6, about: 'Length of the radiating click marks at the catch.' },
  },
  variants: {
    alpine: { about: 'A slim, ice-blue clip opens in a short flick with a few sparks.', colors: ['#72d9ff', '#285491', '#ff9838'], params: { gauge: 0.155, snapTime: 0.1, tilt: -0.32, count: 3 } },
    rescue: { about: 'A heavy rescue clip opens wide with a long brass glint.', colors: ['#ff6329', '#982935', '#ffd353'], params: { size: 1.19, gauge: 0.25, angle: 1.06, reach: 0.58, snapTime: 0.25 } },
    halfOpen: { about: 'A small upright clip stops partway open for a quiet equipment cue.', params: { size: 0.79, tilt: 0, angle: 0.6, reach: 0.24 }, parts: { snapSparks: { off: true } } },
  },
  build(fx) {
    const { size, gauge, tilt, angle, snapTime, count, reach } = fx.p as Record<'size' | 'gauge' | 'tilt' | 'angle' | 'snapTime' | 'count' | 'reach', number>;
    const calm = fx.reduced;
    const lean = tilt + 0.075 * Math.sin(fx.rand.angle());
    const scale = size * (0.9 + 0.1 * Math.sqrt(fx.intensity));
    const envelope = keys([0, calm ? 0.95 : 0.56], [0.11, 1], [0.66, 1], [0.77, 0.74], [0.89, 0.15], [0.95, 0]);
    const start = 0.19, swing = calm ? 0.31 : snapTime;
    const progress = (u: number) => Math.max(0, Math.min(1, (u - start) / swing));
    const sweep = (u: number) => {
      const t = progress(u);
      return calm ? t * t * (3 - 2 * t) : ease.outCubic(t * t);
    };
    const open = (u: number) => {
      const after = Math.max(0, u - start - swing);
      return sweep(u) - (calm ? 0 : 0.115 * Math.sin(39 * after) * Math.exp(-15 * after));
    };
    const place = (x: number, y: number, u: number): Point => {
      const recoil = calm ? 0 : 0.07 * Math.sin(Math.PI * progress(u));
      const a = lean + recoil, c = Math.cos(a), s = Math.sin(a), r = scale * envelope(u);
      return [r * (c * x + s * y), r * (c * y - s * x)];
    };
    const arm = (along: number, across: number, u: number, fraction = open(u)): Point => {
      const a = Math.atan2(0.33, 1.02) - angle * fraction, c = Math.cos(a), s = Math.sin(a);
      return place(0.31 + along * s + across * c, -0.63 + along * c - across * s, u);
    };
    const band = (name: string, path: Line, width: number, color: Role, segments = 2, taper = (_s: number) => 1) => {
      const end = 0.95;
      fx.ribbon({ name, path: (s, u) => path(s, u * end), width: u => width * scale * envelope(u * end),
        color, segments, taper, dur: end, glow: 0,
        alpha: u => fx.look.solid > 0 || u * end < 0.66 ? 1 : envelope(u * end) ** 2 });
    };
    const rail: Line = (s, u) => place(...spine(s), u);
    const bevel: Line = (s, u) => {
      const [x, y] = spine(s);
      return place(x - 0.1 * gauge, y + 0.13 * gauge, u);
    };
    band('frame', rail, gauge * 1.18, 'secondary', 52);
    band('frame', bevel, gauge * 0.78, 'primary', 52);
    band('frame', (s, u) => bevel(0.08 + s * 0.36, u), gauge * 0.21, 'core', 22, s => Math.sin(Math.PI * s));
    band('frame', (s, u) => bevel(0.76 + s * 0.21, u), gauge * 0.27, 'accent', 16, s => Math.sin(Math.PI * s));

    // A flared keeper overlaps the closed gate; its tooth is exposed on release.
    const keeper: Line = (s, u) => place(0.69 - 0.09 * s, 0.51 - 0.18 * s, u);
    band('frame', keeper, gauge * 1.36, 'secondary', 6, s => 0.78 + 0.22 * s);
    band('frame', (s, u) => place(0.68 - 0.08 * s, 0.51 - 0.145 * s, u), gauge * 0.92, 'primary');
    band('frame', (s, u) => place(0.675 - 0.065 * s, 0.42 - 0.13 * s, u), gauge * 0.35, 'core');

    // The swept tip leaves a pair of tapering crescents in the opening.
    for (const radius of [1.07, 0.84]) {
      fx.ribbon({ name: 'sweep', at: start, dur: swing, segments: 20,
        path: (s, u) => arm(radius, 0, start + u * swing, s),
        head: u => sweep(start + u * swing), tail: u => sweep(start + u * swing - 0.105),
        width: u => scale * gauge * (calm ? 0.19 : 0.4) * Math.sin(Math.PI * u),
        taper: s => Math.sin(Math.PI * s) ** 0.5, color: ['primary', 'accent', 'core'], glow: 0.38 });
    }
    band('gate', (s, u) => arm(s * 1.07, 0, u), gauge * 0.81, 'secondary');
    band('gate', (s, u) => arm(s * 1.07, -0.04 * gauge, u), gauge * 0.54, 'core');
    const collar = (u: number) => 0.37 - 0.16 * ease.outCubic(Math.max(0, Math.min(1, (u - 0.11) / 0.1)));
    band('gate', (s, u) => arm(collar(u) + s * 0.55, 0, u), gauge * 1.17, 'secondary');
    band('gate', (s, u) => arm(collar(u) + 0.025 + s * 0.5, 0, u), gauge * 0.94, 'accent');
    for (let i = 0; i < 4; i++) {
      band('gate', (s, u) => arm(collar(u) + 0.09 + i * 0.11 + s * 0.04, (s - 0.5) * gauge * 0.86, u), 0.034, 'secondary');
    }
    const pin: Line = (s, u) => place(0.31 + gauge * 0.39 * Math.cos(2 * Math.PI * s), -0.63 + gauge * 0.39 * Math.sin(2 * Math.PI * s), u);
    band('hinge', pin, gauge * 0.72, 'secondary', 24);
    band('hinge', pin, gauge * 0.32, 'accent', 24);
    band('hinge', (s, u) => arm((s - 0.5) * gauge * 0.4, 0, u), gauge * 0.35, 'core');

    const nose = place(0.64, 0.39, start);
    const phase = fx.rand.angle() * 0.04 - lean;
    fx.shape(ring, { name: 'click', pos: nose, at: start, dur: 0.19,
      size: u => scale * reach * (calm ? 0.65 : 1.1) * (1 - u ** 3),
      color: 'primary', glow: 0.28,
      p: { radius: u => 0.24 + 0.36 * ease.outCubic(u), width: u => 0.18 - 0.11 * u } });
    for (let i = 0; i < 3; i++) {
      const a = phase + (i - 1) * 0.72, r = scale * reach * (i === 1 ? 1 : 0.72);
      fx.ribbon({ name: 'click', at: start, dur: 0.28, segments: 8,
        path: (s, u) => {
          const d = scale * 0.13 + r * (s + 0.52 * ease.outCubic(u));
          return [nose[0] + d * Math.cos(a), nose[1] + d * Math.sin(a)];
        }, width: u => scale * 0.1 * (1 - u * u), taper: s => Math.sin(s * Math.PI) ** 0.6,
        color: ['core', 'accent'], glow: 0.35 });
    }
    const flick = scale * (calm ? 0.7 : 2.1);
    fx.sprites({ name: 'snapSparks', sprite: 'spark', from: { shape: 'point', at: nose },
      at: start, count: count * fx.intensity, life: [0.16, 0.34], dir: phase, spread: 3.5,
      speed: [0.5 * flick, flick], gravity: 2.2, drag: 3, size: [0.03 * scale, 0.055 * scale],
      aspect: [1.3, 2.7], sizeOver: u => 1 - u * u, color: ['core', 'accent', 'primary'], glow: 0.44 });
    fx.sound('hit', { at: start, pitch: 1.75, volume: 0.46 });
    fx.sound('sparkle', { at: start + swing, pitch: 1.45, volume: 0.21 });
    fx.signal('open', start + swing);
  },
});
