import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';

const clamp = (v: number) => Math.max(0, Math.min(1, v));
function smooth(v: number) {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'nature.steam-bird-dive',
  title: 'Steam bird diving through a sheet',
  category: 'nature',
  use: 'Place at the tear where a bird of steam plunges through a taut sheet and scatters wisps.',
  find: {
    en: ['steam bird diving through sheet', 'vapor swallow piercing fabric', 'mist wings plunge', 'bird tearing cloth'],
    zh: ['蒸汽鸟俯冲穿过布幕', '雾燕穿透薄布', '蒸汽羽翼', '飞鸟撕裂布面'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.24,
  extent: 2.65,
  extentMax: 3.35,
  kind: 'vapour',
  objects: ['bird', 'sheet'],
  elemental: true,
  params: {
    span: { default: 1.26, min: 0.9, max: 1.56, about: 'Reach of each wing before the bird tucks into its dive.' },
    travel: { default: 1.65, min: 1.18, max: 2, about: 'Distance flown on each side of the cloth.' },
    width: { default: 2.1, min: 1.65, max: 2.55, about: 'Half the width of the stretched sheet.' },
    tear: { default: 0.83, min: 0.52, max: 1.18, about: 'How far each ripped edge snaps back.' },
    count: { default: 15, min: 6, max: 24, about: 'Number of small steam clouds bursting out at the tear.' },
    billow: { default: 0.16, min: 0.1, max: 0.24, about: 'Size of the steam curls peeling off the wings.' },
    speed: { default: 1, min: 0.82, max: 1.24, about: 'Speed through the sheet, with the crossing held at the same beat.' },
  },
  variants: {
    kingfisher: { about: 'A compact turquoise dart breaks through a narrow strip of cloth.',
      colors: ['#19c3c6', '#274d96', '#ff9d3a'], params: { span: 0.91, width: 1.7, speed: 1.23, count: 8 } },
    cloudbank: { about: 'Broad silver wings leave heavy banks of mist behind a slow descent.',
      colors: ['#9ec8ef', '#7465aa', '#6effef'], speed: 0.8, params: { span: 1.54, count: 24, billow: 0.24 } },
    cinder: { about: 'A hot copper bird rips a wide opening and casts off a fine plume.',
      colors: ['#ff743b', '#bc295a', '#ffd258'], params: { tear: 1.17, travel: 1.94, billow: 0.1 }, speed: 1.15 },
  },
  build: dive(1),
  reduced: dive(0.55),
});

function dive(motion: number) {
  return function build(fx: Fx<'span' | 'travel' | 'width' | 'tear' | 'count' | 'billow' | 'speed'>) {
    const { span, travel, width, tear, count, billow, speed } = fx.p as Record<
      'span' | 'travel' | 'width' | 'tear' | 'count' | 'billow' | 'speed', number>;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.range(0, Math.PI * 2);
    const lean = fx.rand.range(0.31, 0.48);
    const cos = Math.cos(lean), sin = Math.sin(lean);
    const calm = motion < 1;
    const flight = (u: number) => travel * motion * Math.tanh((u - 0.43) * 4.6 * speed);
    const finish = (u: number) => smooth((0.87 - u) / 0.11);
    const body = (u: number) => smooth(u / 0.13) * smooth((0.87 - u) / 0.24);
    const point = (u: number, across: number, ahead: number): [number, number] => {
      const d = flight(u) + ahead * body(u);
      const x = across * body(u);
      return [k * (sin * d + cos * x), k * (sin * x - cos * d)];
    };
    const cloth = (u: number) => smooth((0.86 - u) / 0.27) * (0.4 + 0.6 * smooth(u / 0.12));
    const split = (u: number) => smooth((u - 0.365) / 0.19);
    const fold = (side: number, s: number, u: number, hem: number): [number, number] => {
      const open = split(u);
      const gap = tear * open;
      const x = gap + (width - gap) * s;
      const wave = 0.075 * Math.sin(7 * s + phase + side * u * 5) * smooth(4 * s);
      const lip = open * (1 - s) ** 3 * (0.38 + side * 0.13 + 0.12 * Math.sin(u * 27));
      const curl = open * (1 - s) ** 4 * (0.16 - hem * 0.72);
      return [side * k * (x - curl), k * (wave - lip + hem * cloth(u) * (1 - 0.22 * s))];
    };
    for (const side of [-1, 1]) {
      fx.ribbon({ head: finish, name: 'sheet', path: (s, u) => fold(side, s, u, 0),
        width: u => 0.72 * k * cloth(u), taper: s => 1 - 0.22 * s,
        color: ['accent', 'secondary', 'secondary', 'accent'], glow: 0 });
      fx.ribbon({ head: finish, name: 'sheet', path: (s, u) => fold(side, s, u, 0.11 * Math.cos(5 * s)),
        width: u => 0.17 * k * cloth(u), taper: s => Math.sin(Math.PI * s),
        color: ['secondary', 'accent', 'secondary'], glow: 0 });
      fx.ribbon({ head: finish, name: 'sheet', path: (s, u) => fold(side, s, u, 0.31),
        width: u => 0.065 * k * cloth(u), color: 'accent', glow: 0.1 });
    }

    // The wake samples earlier positions on the dive, then unwinds into two curls.
    const steamSize = billow * (1 + 0.95 * fx.look.edge);
    for (const side of [-1, 1]) {
      fx.ribbon({ head: finish, name: 'wake', path: (s, u) => {
        const t = Math.max(0.13, u - (1 - s) * (calm ? 0.14 : 0.28));
        return point(t, side * (0.13 + (1 - s) * (0.39 + 0.23 * Math.sin(10 * s + phase + side + u * 6))), -0.2 - (1 - s) * 0.19);
      }, width: u => k * billow * 1.35 * body(u), taper: s => Math.sin(Math.PI * s) ** 0.65,
      color: ['secondary', 'primary', 'core'], glow: 0.38 });
      for (let i = 0; i < 5; i++) {
        const t = 0.16 + i * 0.109;
        fx.sprites({ name: 'mist', at: 1.24 * t, from: { shape: 'point', at: point(t, side * 0.29, -0.25) },
          sprite: 'puff', count: 3 * fx.intensity, life: [0.22, 0.43], dir: side > 0 ? 0 : Math.PI,
          spread: 0.75, speed: [0.28, 1.12], drag: 2, gravity: -2.4, size: [steamSize * 0.64, steamSize * 1.18],
          sizeOver: u => (0.5 + 1.1 * smooth(u * 3)) * (1 - u * u), alphaOver: u => 0.78 * (1 - u),
          color: ['core', 'primary', 'secondary'], glow: 0.28 });
      }
    }

    // Fold the wing tips back as the beak reaches the sheet. The primaries fan out again below it.
    const tuck = (u: number) => Math.exp(-(((u - 0.44) / 0.105) ** 2));
    for (const side of [-1, 1]) {
      for (let feather = 2; feather >= 0; feather--) {
        const reach = span * (1 - feather * 0.19);
        fx.ribbon({ head: finish, name: 'bird', path: (s, u) => {
          const f = tuck(u);
          const x = s * reach * (1 - f * 0.57);
          const y = 0.08 + (0.21 - 0.18 * f) * Math.sin(Math.PI * s) - s * (0.34 + 0.16 * feather + 0.52 * f);
          return point(u, side * x, y);
        }, width: u => k * (feather === 0 ? 0.32 : 0.235) * body(u),
        taper: s => (1 - s ** 2) * (0.78 + s * 0.62),
        color: feather === 0 ? ['core', 'primary', 'core'] : ['primary', 'secondary', 'accent'], glow: 0.22 });
      }
      fx.ribbon({ head: finish, name: 'bird', path: (s, u) => point(u, side * 0.27 * s * s, -0.15 - 0.66 * s),
        width: u => k * 0.19 * body(u), taper: s => 1 - s * s, color: ['primary', 'accent'], glow: 0.22 });
    }
    fx.ribbon({ head: finish, name: 'bird', path: (s, u) => point(u, 0, -0.58 + s * 1.04),
      width: u => 0.4 * k * body(u), taper: s => Math.sqrt(Math.max(0, 1 - (2 * s - 1) ** 2)) * (0.46 + 0.87 * s),
      color: ['secondary', 'primary', 'core'], glow: 0.16 });
    fx.ribbon({ head: finish, name: 'bird', path: (s, u) => point(u, 0, 0.37 + s * 0.29),
      width: u => 0.15 * k * body(u), taper: s => 1 - s, color: 'accent', glow: 0.1 });
    for (const side of [-1, 1]) {
      fx.ribbon({ head: finish, name: 'sheet', path: (s, u) => fold(side, s, u, -0.31),
        width: u => k * 0.094 * cloth(u), color: ['core', 'accent', 'secondary'], glow: 0.12 });
    }
    for (const side of [-1, 1]) {
      fx.sprites({ name: 'spray', at: 0.5, emit: 0.105, count: count * fx.intensity * 0.5, sprite: 'puff',
        from: { shape: 'point', at: [side * tear * 0.31 * k, 0] }, dir: side > 0 ? 0.45 : Math.PI - 0.45,
        spread: 1.15, speed: [1.5, 4.4], drag: 3, gravity: -3.8,
        size: [0.075, 0.15 + 0.1 * fx.look.edge], sizeOver: u => (0.74 + 0.8 * smooth(4 * u)) * (1 - u * u), life: [0.3, 0.56],
        color: ['core', 'accent', 'primary'], alphaOver: u => 1 - u * u, glow: 0.34 });
    }
    fx.feel({ at: 0.5, shake: 0.1 });
    fx.sound('hit', { at: 0.5, volume: 0.42 });
  };
}
