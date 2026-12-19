import { defineEffect } from '../../core/index.ts';
import type { Vec2 } from '../../core/types.ts';
import { caughtWeft } from '../../shapes/caught-weft.ts';

const smooth = (a: number, b: number, u: number) => {
  const t = Math.max(0, Math.min(1, (u - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export default defineEffect({
  id: 'ambient.snagged-cloth', title: 'Snagged cloth with loose threads', category: 'ambient',
  use: 'Place at a snag on a sleeve or pennant as the hem catches and pulls long strands out to the right.',
  find: {
    en: ['snagged cloth loose threads', 'caught fabric', 'fraying hem', 'pulled yarn loop', 'unravelling cloth edge', 'tattered woven strip'],
    zh: ['布料勾丝', '布边脱线', '松散线头', '衣袖被勾住', '织物抽丝'],
  },
  events: ['hit.light'], timing: 'once', duration: 1.8, extent: 2.04, extentMax: 2.68,
  kind: 'strips', objects: ['cloth'],
  params: {
    span: { default: 2.18, min: 1.55, max: 2.65, about: 'Length of woven cloth behind the snag.' },
    width: { default: 1.46, min: 0.84, max: 1.8, about: 'Width between the stitched hems before the pull.' },
    notch: { default: 0.36, min: 0.16, max: 0.49, about: 'Fraction of the weave pulled open at the catch.' },
    count: { default: 9, min: 5, max: 14, about: 'Number of free yarn ends drawn out of the edge.' },
    length: { default: 1.25, min: 0.64, max: 1.78, about: 'Reach of the longest loose threads.' },
    curl: { default: 0.2, min: 0.07, max: 0.32, about: 'Depth of the bends in the released yarn.' },
    flutter: { default: 1.35, min: 0.5, max: 2.3, about: 'Number of ripples travelling through the cloth during the tug.' },
    shed: { default: 7, min: 3, max: 22, about: 'Short fibres that break free and tumble away.' },
  },
  variants: {
    trailing: { about: 'A narrow strip streams behind a runner and sheds a wake of loose threads.', colors: ['#ea4852', '#822344', '#ffce85'], params: { span: 2.63, width: 0.92, notch: 0.2, length: 1.73, flutter: 2.2, shed: 22 }, speed: 1.15 },
    burlap: { about: 'A broad piece of coarse sacking catches in a deep V with short bristly ends.', colors: ['#d69a57', '#67432e', '#ffe09d'], params: { notch: 0.48, width: 1.78, length: 0.72, curl: 0.08, count: 14, flutter: 0.64 } },
    silk: { about: 'A few fine, curling silk strands unfurl slowly from a small snag.', colors: ['#ad8bea', '#453d96', '#ffcaef'], params: { span: 1.67, count: 5, curl: 0.31, shed: 3, length: 1.62 }, speed: 0.76 },
  },
  build(fx) {
    const { span, width, notch, count, length, curl, flutter, shed } = fx.p as Record<'span' | 'width' | 'notch' | 'count' | 'length' | 'curl' | 'flutter' | 'shed', number>;
    const k = Math.sqrt(fx.intensity);
    const dur = fx.duration;
    const phase = fx.rand.angle();
    const motion = fx.reduced ? 0.26 : 1;
    const bend = 0.135 * motion;
    const wave = (u: number) => phase + 2 * Math.PI * flutter * motion * u;
    const show = (u: number) => k * smooth(0, 0.13, u) * (1 - smooth(0.73, 0.97, u));
    const pull = (u: number) => 0.12 + 0.88 * smooth(0.1, 0.35, u) - 0.24 * smooth(0.37, 0.51, u) + 0.14 * smooth(0.54, 0.68, u);
    const strandAlpha = (u: number) => 1 - smooth(0.81, 0.94, u);
    const tip = (u: number) => 0.61 - 0.23 * motion * pull(u);
    const half = width / 1.38;
    // Follow the same split edge as the weave, inset by one pick so no thread floats free.
    const root = (row: number, u: number): Vec2 => {
      const x = 0.928 - notch * pull(u) * Math.max(0, 1 - Math.abs(row) * 1.32)
        + 0.019 * Math.sin(26 * row + phase) + 0.011 * Math.sin(63 * row) + 0.035 * row;
      const w = 0.69 - 0.19 * x * pull(u) + 0.045 * Math.sin(8 * x - wave(u));
      return [tip(u) + span * (x - 0.95), half * (row * w + bend * x * Math.sin(6.2 * x - wave(u)) - 0.14 * (1 - x))];
    };
    fx.shape(caughtWeft, {
      name: 'cloth', dur, size: [u => span * show(u) / 1.8, u => half * show(u)],
      pos: u => [(tip(u) - 0.45 * span) * show(u), 0], color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { wave, bend, notch, pull, phase },
    });

    const n = Math.max(4, Math.round(count * k));
    for (let i = 0; i < n; i++) {
      const row = (i + fx.rand.range(0.2, 0.8)) * 1.92 / n - 0.96;
      const twist = fx.rand.angle();
      const run = length * fx.rand.range(0.54, 1.04);
      const lag = fx.rand.range(0.06, 0.22);
      const pitch = fx.rand.range(5.5, 10.5);
      const gauge = fx.rand.range(0.044, 0.071) * (fx.look.theme.pixel > 0 ? 1.15 : 1);
      fx.ribbon({
        name: 'threads', dur, alpha: strandAlpha, segments: 25, width: u => show(u) * gauge, taper: s => 1 - 0.37 * s * s,
        color: i % 3 === 0 ? ['secondary', 'primary', 'accent'] : ['accent', i % 2 ? 'secondary' : 'primary', 'secondary'], glow: 0,
        path: (s, u) => {
          const [x, y] = root(row, u);
          const loose = 0.18 + 0.82 * smooth(lag, lag + 0.29, u);
          const a = pitch * s + twist - wave(u) * 1.4;
          const swing = curl * s * loose;
          return [show(u) * (x + run * s * loose + swing * 0.48 * Math.cos(a)),
            show(u) * (y + swing * (Math.sin(a) + row * 0.86) - 0.15 * s * s * loose)];
        },
      });
    }
    // One doubled strand remains caught while the shorter ends whip past it.
    fx.ribbon({
      name: 'loop', dur, alpha: strandAlpha, segments: 46, width: u => 0.076 * show(u), taper: () => 1,
      color: ['secondary', 'accent', 'core', 'accent', 'primary'], glow: 0,
      path: (s, u) => {
        const [x, y] = root((s - 0.5) * 0.22, u);
        const reach = Math.sin(Math.PI * s);
        const tension = pull(u);
        return [show(u) * (x + reach * (0.32 + length * tension + 0.35 * notch * span)),
          show(u) * (y + reach * (0.32 + curl * Math.sin(wave(u))) - (0.24 - 0.1 * tension) * Math.sin(2 * Math.PI * s))];
      },
    });
    for (let j = 0; j < 3; j++) {
      const u = 0.31 + 0.115 * j;
      const [x, y] = root(j === 1 ? 0.79 : j === 0 ? -0.84 : -0.36, u);
      fx.sprites({
        name: 'fibres', at: u * dur, emit: 0.16, count: shed * fx.intensity / 3, sprite: 'spark',
        from: { shape: 'point', at: [(x + (0.36 + 0.15 * j) * length) * k, y * k] }, life: [0.34, 0.59],
        dir: 0.12, spread: 1.68, speed: [1.28 * motion, 2.65 * motion], drag: 1.32, gravity: 4.5 * motion,
        size: [0.024 * k, 0.042 * k], aspect: [4.1, 6.6], rot: [-0.5, 0.5], spin: [-6 * motion, 6 * motion],
        sizeOver: t => 1 - smooth(0.34, 0.98, t), color: ['accent', 'primary', 'secondary'], glow: 0,
      });
    }
    fx.sound('sweep', { at: 0.18 * dur, pitch: 1.56, volume: 0.21 });
    fx.sound('hit', { at: 0.35 * dur, pitch: 1.85, volume: 0.09 });
  },
});
