import { defineEffect } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/types.ts';

const duration = 1.24;
const sweep = (x: number) => {
  const u = Math.max(0, Math.min(x, 1));
  return u * u * (3 - 2 * u);
};

type Control = 'length' | 'bend' | 'bore' | 'throw' | 'snap' | 'spray' | 'spread' | 'jetWidth';

const hose = (calm: boolean) => (fx: Fx<Control>) => {
  const { length, bend, bore, throw: reach, snap, spray, spread, jetWidth } = fx.p as Record<Control, number>;
  const phase = fx.rand.range(0, 6.28);
  const bias = fx.rand.range(-0.065, 0.065);
  const k = Math.sqrt(fx.intensity);
  const flex = calm ? 0.16 : 1;
  // A pressure pulse travels down the slack before the coupling kicks up and rebounds.
  const kick = (t: number) => {
    const p = (t - snap) / 0.13;
    return 0.45 + flex * (sweep(p + 1) - 0.84 * sweep((p - 0.1) / 1.38)
      + 0.47 * sweep((p - 1.55) / 1.12) - 0.37 * sweep((p - 2.85) / 1.65) - 0.45);
  };
  const angle = (t: number) => 0.24 + bias + 0.85 * kick(t);
  const tip = (t: number): Vec2 => {
    const h = kick(t);
    return [length * (1 - 0.15 * h), 0.16 + bend * (0.12 + 0.83 * h)];
  };
  const open = (t: number) => sweep(t / 0.095) * (1 - sweep((t - 0.78) / 0.29));
  const pipe = (s: number, u: number): Vec2 => {
    const t = u * duration;
    const [x, y] = tip(t);
    const a = angle(t);
    const v = 1 - s;
    const wave = Math.sin(7.4 * s - 11 * t + phase) * flex;
    return [x * s - length * 0.17 * v * s * s * Math.cos(a),
      y * s * s * (3 - 2 * s) - (length * 0.92 * Math.tan(a)) * s * s * v
      + bend * 13 * s * s * v * v * (0.32 + 0.42 * wave)];
  };
  const rubber = (u: number) => bore * open(u * duration);
  const retract = (u: number) => 1 - sweep((u * duration - 0.89) / 0.18);
  fx.ribbon({ name: 'hose', path: pipe, head: 1, tail: u => 1 - retract(u), segments: 40, width: rubber,
    taper: () => 1, color: 'secondary', glow: 0 });
  fx.ribbon({ name: 'hose', path: pipe, head: 1, tail: u => 1 - retract(u), segments: 40, width: u => 0.6 * rubber(u),
    taper: () => 1, color: 'accent', glow: 0 });
  fx.ribbon({ name: 'hose', path: (s, u) => {
    const [x, y] = pipe(s, u);
    return [x, y + 0.18 * rubber(u)];
  }, head: 1, tail: u => 1 - retract(u), segments: 40, width: u => 0.13 * rubber(u),
  taper: () => 1, color: 'core', glow: 0 });

  const barrel = bore * 1.98;
  const coupling = (d: number, t: number): Vec2 => {
    const [x, y] = tip(t);
    return [x + d * barrel * Math.cos(angle(t)), y + d * barrel * Math.sin(angle(t))];
  };
  // The front of the water keeps its earlier heading when the mouth changes direction.
  const jet = (s: number, t: number, side: number): Vec2 => {
    const [x, y] = coupling(1, t - 0.105 * s);
    const a = angle(t - 0.105 * s);
    const crest = Math.sin(15 * s - 17 * t + phase);
    return [x + reach * s * Math.cos(a), y + reach * s * (Math.sin(a) - 0.48 * s)
      + jetWidth * s * (side * (1.2 + 0.55 * crest) + 0.18 * crest)];
  };
  const head = (u: number) => sweep((u * duration - 0.068) / 0.24);
  const tail = (u: number) => sweep((u * duration - 0.76) / 0.24);
  for (const side of [-1, 1, 0]) {
    const main = side === 0;
    fx.ribbon({ name: main ? 'stream' : 'filaments', path: (s, u) => jet(s, u * duration, side),
      head, tail, segments: 42, width: u => jetWidth * (main ? 1 : 0.34) * open(u * duration) * k,
      taper: s => (main ? 1 : 0.8 + 0.2 * Math.cos(15 * s + phase)) * (1 - s ** 5),
      color: main ? ['core', 'primary', 'primary'] : ['primary', 'accent'], glow: 0.18 });
  }
  fx.ribbon({ name: 'stream', path: (s, u) => jet(s, u * duration, 0.21), head, tail, segments: 42,
    width: u => 0.32 * jetWidth * open(u * duration) * k, taper: s => 1 - s * s,
    color: 'core', glow: 0.24 });

  // A ridged ferrule and a flared lip rotate as one rigid piece at the free end.
  const band = (start: number, end: number, width: number, color: 'primary' | 'secondary' | 'accent' | 'core') => {
    fx.ribbon({ name: 'nozzle', head: retract, tail: 0, segments: 4,
      path: (s, u) => coupling(start + s * (end - start), u * duration),
      width: u => width * rubber(u), taper: () => 1, color, glow: 0 });
  };
  band(-0.12, 1, 1.22, 'secondary');
  band(-0.08, 0.53, 1.46, 'primary');
  band(0, 0.09, 1.51, 'core');
  band(0.19, 0.27, 1.46, 'secondary');
  band(0.37, 0.45, 1.46, 'secondary');
  band(0.59, 0.89, 0.77, 'accent');
  band(0.88, 1.04, 1.32, 'core');

  // Peeling beads are free to fall and drift independently of the connected stream.
  const bead = Math.sqrt(jetWidth * 0.145) / Math.sqrt(fx.look.chunk);
  for (let i = 0; i < 12; i++) {
    const t = 0.19 + i * 0.057;
    const s = Math.min(head(t / duration), fx.rand.range(0.74, 1));
    const from = jet(Math.max(tail(t / duration), s - 0.34), t, -0.55);
    const to = jet(s, t, 0.55);
    const speed = reach * (calm ? 0.55 : 1.16);
    fx.sprites({ name: 'droplets', at: t, from: { shape: 'line', from, to },
      sprite: 'mote', count: spray * fx.intensity / 12, life: [0.19, 0.39],
      dir: angle(t - 0.105 * s) - 0.78 * s, spread, speed: [speed * 0.46, speed * 1.28],
      gravity: 9.5, drag: 1.6, velocityStretch: 0.45,
      size: [bead * 0.21, bead * 0.54], sizeOver: u => (1 - u * u) * (0.84 + 0.16 * Math.sin(Math.PI * u)),
      color: ['core', 'primary', 'accent'], glow: 0.28 });
  }
  fx.sound('whoosh', { at: snap - 0.1, volume: 0.46, pitch: 1.27 });
  fx.sound('pop', { at: snap, volume: 0.37, pitch: 1.13 });
  fx.feel({ at: snap, shake: calm ? 0 : 0.07 });
};

export default defineEffect({
  id: 'water.snapping-garden-hose-arc',
  title: 'Snapping garden hose arc',
  category: 'water', kind: 'spray', objects: ['hose', 'nozzle'], elemental: true,
  use: 'Place the anchored end at a loose garden hose to whip its nozzle upward and throw a curling spray to the right.',
  find: {
    en: ['snapping garden hose arc', 'hose whipping under pressure', 'flailing water hose', 'nozzle recoil', 'arcing water spray'],
    zh: ['花园水管甩动', '水压反冲', '软管甩水', '弧形水柱', '喷头回弹'],
  },
  events: ['water.splash'], timing: 'once', duration, center: [2.23, 0.61], extent: 2.58, extentMax: 3.72,
  params: {
    length: { default: 1.65, min: 1.25, max: 2.04, about: 'Reach of the flexible hose before the coupling.' },
    bend: { default: 1.02, min: 0.6, max: 1.35, about: 'Height of the traveling kink and the kick of the mouth.' },
    bore: { default: 0.19, min: 0.13, max: 0.26, about: 'Diameter of the hose and size of its fitting.' },
    throw: { default: 2.08, min: 1.35, max: 2.56, about: 'Length of the unbroken jet before it scatters.' },
    snap: { default: 0.28, min: 0.21, max: 0.38, about: 'Seconds until the first upward snap.' },
    spray: { default: 84, min: 36, max: 156, about: 'Number of loose droplets swept off the stream.' },
    spread: { default: 1.02, min: 0.42, max: 1.72, about: 'Angular fan of separating droplets in radians.' },
    jetWidth: { default: 0.145, min: 0.095, max: 0.21, about: 'Width of the stream and its beads.' },
  },
  variants: {
    lawn: { about: 'A green rubber hose with a gentle blue spray for watering a lawn.',
      parts: { hose: { colors: ['#166640', '#74ce55', '#d1ff9c'] }, nozzle: { colors: ['#efb54f', '#834a22', '#f5da78'] } },
      colors: ['#49bcf6', '#325dab', '#80e9ff'], params: { bend: 0.64, spray: 52, throw: 1.65 }, speed: 0.8 },
    burst: { about: 'A hard early kick shakes out a thick fan of spray from a short hose.',
      params: { length: 1.3, snap: 0.22, bend: 1.31, jetWidth: 0.2, spray: 144, spread: 1.63 }, speed: 1.23 },
    squirt: { about: 'A long hose gives a narrow late squirt that sheds just a few beads.',
      params: { bore: 0.21, length: 2, throw: 1.65, jetWidth: 0.13, spray: 42, snap: 0.37 }, parts: { filaments: { off: true } } },
  },
  build: hose(false), reduced: hose(true),
});
