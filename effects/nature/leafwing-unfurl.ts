import { defineEffect, fall } from '../../core/index.ts';

const pi = Math.PI;
const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
const envelope = (u: number) => smooth(u / 0.24) * smooth((0.96 - u) / 0.28);
const blade = (s: number) => Math.pow(Math.max(0, Math.sin(pi * s)), 0.76) * (0.81 + 0.36 * s);
const foil = (s: number) => Math.pow(Math.max(0, Math.sin(pi * s)), 0.56) * (0.5 + 0.91 * s);

export default defineEffect({
  id: 'nature.leafwing-unfurl',
  title: 'Iridescent wings and curling leaves',
  category: 'nature',
  use: 'Place at a woodland blessing or transformation to open a pair of jeweled insect wings above two curling leaves.',
  find: {
    en: ['iridescent insect wings curling leaves', 'butterfly unfurl', 'shimmering moth wings', 'leaf curl', 'forest blessing', 'wing veins'],
    zh: ['虹彩虫翼与卷叶', '蝴蝶展翅', '闪光蛾翼', '蜷曲的叶片', '森林祝福', '翅脉'],
  },
  events: ['spawn'],
  timing: 'once', duration: 1.65,
  extent: 2.05, extentMax: 2.65,
  kind: 'figure', objects: ['body'],
  elemental: true,
  params: {
    span: { default: 1.91, min: 1.48, max: 2.35, about: 'Length of each forewing from hinge to tip.' },
    breadth: { default: 0.71, min: 0.48, max: 0.88, about: 'Width of the wing membranes between the veins.' },
    beats: { default: 2, min: 1, max: 3.2, about: 'Number of slow wing beats during the display.' },
    curl: { default: 0.78, min: 0.25, max: 1.1, about: 'How far the leaf tips roll back toward the stem.' },
    leafSize: { default: 1, min: 0.8, max: 1.26, about: 'Size of both leaves and their central ribs.' },
    pollen: { default: 16, min: 6, max: 34, about: 'Number of pollen grains shaken loose as the wings open.' },
  },
  variants: {
    dew: { about: 'A slow turquoise butterfly opens broad glassy wings above tightly rolled fronds.',
      colors: ['#24d6ca', '#185295', '#bdfc59'], speed: 0.78, params: { breadth: 0.87, curl: 1.08, beats: 1 } },
    emberMoth: { about: 'A copper moth beats narrow wings quickly in a cloud of golden dust.',
      colors: ['#ff9a32', '#ac2659', '#ffe572'], params: { beats: 3.1, breadth: 0.5, span: 2.23, pollen: 32 } },
    seedling: { about: 'A tiny spring green butterfly peeks from oversized leaves for a small growth bonus.',
      colors: ['#abed63', '#15845d', '#f9aeeb'], scale: 0.74, params: { span: 1.5, leafSize: 1.22, pollen: 7, curl: 0.38 } },
  },
  build(fx) {
    const { span, breadth, beats, curl, leafSize, pollen } = fx.p as Record<'span' | 'breadth' | 'beats' | 'curl' | 'leafSize' | 'pollen', number>;
    const k = Math.sqrt(fx.intensity);
    const dur = 1.5;
    const grow = (u: number) => k * envelope(u);
    const beat = (u: number) => Math.sin(2 * pi * beats * u);
    for (const side of [-1, 1]) {
      // Each foil rotates around a common hinge. Its ribs share the foil's local axes.
      for (const upper of [false, true]) {
        const length = span * (upper ? 1 : 0.64);
        const width = breadth * (upper ? 1 : 0.8);
        const surface = (s: number, u: number, across: number): [number, number] => {
          const b = beat(u);
          const open = smooth((u - 0.04) / 0.26) * smooth((0.93 - u) / 0.2);
          const angle = (upper ? 0.63 : -0.16) + 0.49 * (1 - open) + (upper ? 0.14 : 0.08) * b;
          const along = length * s * (0.9 + 0.1 * b) * (0.54 + 0.46 * open);
          const cross = width * foil(s) * across;
          const r = grow(u);
          return [side * r * (0.035 + along * Math.cos(angle) - cross * Math.sin(angle)),
            r * ((upper ? 0.1 : 0.025) + along * Math.sin(angle) + cross * Math.cos(angle))];
        };
        fx.ribbon({ name: 'wings', dur, segments: 16, path: (s, u) => surface(s, u, 0),
          width: u => width * grow(u), taper: foil, color: ['secondary', 'primary', 'accent', 'secondary'], glow: 0.08 });
        fx.ribbon({ name: 'silk', dur, segments: 16, path: (s, u) => surface(s, u, 0.17 + 0.14 * beat(u)),
          width: u => width * (0.29 + 0.09 * beat(u)) * grow(u), taper: foil,
          color: ['primary', 'accent', 'core', 'primary'], glow: 0.24 });
        fx.ribbon({ name: 'silk', dur, segments: 5, path: (s, u) => {
          const sweep = 0.54 + 0.24 * Math.sin(2 * pi * beats * u + (upper ? 0 : 0.8));
          return surface(sweep + 0.18 * (s - 0.5), u, 0.84 * (s - 0.5));
        }, width: u => width * 0.15 * grow(u), taper: blade, color: ['accent', 'core', 'accent'], glow: 0.42 });
        fx.ribbon({ name: 'veins', dur, segments: 16, path: (s, u) => surface(s, u, -0.1),
          width: u => width * 0.055 * grow(u), taper: blade, color: ['secondary', 'core', 'secondary'] });
        for (const start of [0.21, 0.49]) {
          fx.ribbon({ name: 'veins', dur, segments: 5, path: (s, u) => surface(start + 0.35 * s, u, -0.1 - 0.37 * s * s),
            width: u => width * 0.05 * grow(u), taper: s => 1 - s * 0.72, color: 'secondary' });
        }
      }

      // A blade grows out from beneath the abdomen. Its narrow end turns back over the broad section.
      const leafScale = (u: number) => leafSize * k * smooth(u / 0.32) * smooth((0.99 - u) / 0.25);
      const leaf = (s: number, u: number): [number, number] => {
        const roll = curl * smooth((u - 0.13) / 0.49);
        const t = 1 - s;
        const r = leafScale(u);
        const x = 1.65 * t * t * s + 6.1 * t * s * s + 1.83 * s ** 3 - 0.81 * roll * s ** 6;
        const y = -0.43 * t ** 3 - 4.97 * t * t * s - 4.29 * t * s * s + 0.13 * s ** 3 - 0.67 * roll * s ** 9;
        return [side * r * x, r * y];
      };
      const leafWidth = (u: number) => leafScale(u) * 0.71;
      const leafTaper = (s: number) => blade(s) * (1.42 - 1.02 * s);
      fx.ribbon({ name: 'leaves', dur, segments: 16, path: leaf, width: leafWidth, taper: leafTaper,
        color: ['secondary', 'primary', 'primary', 'accent'] });
      fx.ribbon({ name: 'midribs', dur, segments: 16, path: leaf, width: u => leafWidth(u) * 0.13,
        taper: s => 1 - s * 0.87, color: ['secondary', 'core', 'accent'] });
      for (const root of [0.19, 0.34, 0.49]) {
        for (const edge of [-1, 1]) {
          fx.ribbon({ name: 'midribs', dur, segments: 5, path: (s, u) => {
            const a = root + 0.128 * s;
            const [x, y] = leaf(a, u);
            const [nx, ny] = leaf(a + 0.001, u);
            const offset = edge * s * leafWidth(u) * 0.43 * leafTaper(a) / Math.max(0.000001, Math.hypot(nx - x, ny - y));
            return [x - offset * (ny - y), y + offset * (nx - x)];
          }, width: u => leafWidth(u) * 0.085, taper: s => 1 - s * s, color: ['core', 'accent'] });
        }
      }
      fx.ribbon({ name: 'body', dur, segments: 16, path: (s, u) => [side * grow(u) * (0.06 * s + 0.27 * s * s), grow(u) * (0.33 + 0.41 * s - 0.1 * s ** 4)],
        width: u => 0.038 * grow(u), taper: s => 0.7 + s ** 8 * 1.8, color: ['primary', 'accent'] });
    }
    fx.ribbon({ name: 'body', dur, segments: 16, path: (s, u) => [0, grow(u) * (s - 0.56)],
      width: u => 0.26 * grow(u), taper: s => blade(s) * (0.82 + 0.18 * Math.cos(5 * pi * s)),
      color: ['secondary', 'primary', 'secondary', 'core'] });
    fx.sprites({ name: 'pollen', sprite: 'mote', at: 0.24, emit: 0.55, count: pollen * fx.intensity,
      from: { shape: 'disc', r: 0.55 * k }, life: [0.36, 0.72], speed: [1.45 * k, 3.1 * k], drag: 1.65,
      gravity: -0.46 * k, size: [0.04 * k, 0.074 * k], sizeOver: fall(0.24),
      color: ['core', 'accent', 'primary'], glow: 0.55 });
    fx.sound('hit', { at: 0.24, volume: 0.16, pitch: 1.65 });
  },
});
