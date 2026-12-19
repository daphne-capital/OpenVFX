import { defineEffect } from '../../core/index.ts';

const clothTime = 1.47;

function smooth(x: number) {
  const v = Math.max(0, Math.min(1, x));
  return v * v * (3 - 2 * v);
}

export default defineEffect({
  id: 'impact.cloth-tail-triple-snap',
  title: 'Cloth tail triple snap',
  category: 'impact',
  use: 'Anchor at the knot of a sash or scarf when a gust makes the loose end crack three times toward +x.',
  find: {
    en: ['cloth tail snapping three times', 'triple scarf whip', 'sash end flick', 'fabric streamer snapping in wind'],
    zh: ['布尾连续抽响三次', '围巾甩动', '腰带末端三连甩', '飘带迎风抽动'],
  },
  events: ['hit.heavy'], timing: 'once', duration: 1.54, kind: 'strips', objects: ['cloth', 'hem', 'binding'],
  center: [1.65, 0], extent: 2.32, extentMax: 3.35,
  params: {
    length: { default: 3.1, min: 2.2, max: 3.75, about: 'Reach from the tied end to the taut tip.' },
    width: { default: 0.58, min: 0.34, max: 0.8, about: 'Full width of the unfolded fabric.' },
    swing: { default: 1.05, min: 0.48, max: 1.45, about: 'Height of the alternating tip kicks.' },
    interval: { default: 0.38, min: 0.29, max: 0.43, about: 'Seconds between the three snaps.' },
    fold: { default: 0.33, min: 0.16, max: 0.48, about: 'Depth of the travelling crease between pulls.' },
    trim: { default: 0.18, min: 0.09, max: 0.28, about: 'Share of the cloth width taken by the bright woven border.' },
    count: { default: 5, min: 3, max: 8, about: 'Number of short air strokes at each crack.' },
    flick: { default: 0.54, min: 0.32, max: 0.78, about: 'Reach of the strokes beyond the free end.' },
  },
  variants: {
    pennant: { about: 'A broad, heavy pennant with deep folds and a slow beat.', params: { width: 0.8, length: 2.5, interval: 0.43, fold: 0.44, trim: 0.25 }, colors: ['#dd3941', '#76162e', '#ffce60'] },
    silk: { about: 'A slender silk streamer flicks briskly with little resistance.', params: { length: 3.65, width: 0.36, interval: 0.3, swing: 1.3, count: 3 }, colors: ['#39d7b7', '#176595', '#c3ffea'] },
    muted: { about: 'A low, restrained flutter with a narrow hem and short air strokes.', params: { swing: 0.5, fold: 0.17, trim: 0.1, flick: 0.34, count: 4 }, colors: ['#a789cf', '#553a84', '#f3cab6'] },
  },
  build(fx) {
    const { length, width, swing, interval, fold, trim, count, flick } = fx.p as Record<
      'length' | 'width' | 'swing' | 'interval' | 'fold' | 'trim' | 'count' | 'flick', number>;
    const k = Math.sqrt(fx.intensity);
    const motion = fx.reduced ? 0.25 : 1;
    const phase = fx.rand.range(-0.45, 0.45);
    const lean = fx.rand.range(-0.13, 0.13);
    const first = 0.27;
    const last = first + 2 * interval;
    const show = (t: number) => smooth(t / 0.13) * (1 - smooth((t - last - 0.12) / (clothTime - last - 0.12)));

    // Each pull reaches the knot before the tip. Between pulls the loose web buckles into an S.
    const point = (s: number, t: number, edge: number): [number, number] => {
      const beat = (t - first) / interval;
      const slack = beat + (1 - s) * 0.38;
      let kick = 0;
      for (let i = 0; i < 3; i++) {
        const d = slack - i;
        kick += (i === 1 ? -1 : 1) * Math.exp(-((d / (d < 0 ? 0.19 : 0.36)) ** 2));
      }
      const loose = 1 - Math.abs(kick);
      const wave = Math.sin(6.9 * s - Math.PI * beat + phase);
      const open = show(t);
      const reach = length * (1 - motion * 0.16 * loose) * open;
      const y = lean * s + motion * (swing * kick * s ** 1.55 + fold * loose * wave * Math.sqrt(s));
      const breadth = width * open * (0.64 + 0.36 * smooth(s * 4)) * (1 - 0.13 * s);
      return [k * reach * s, k * (y * open + edge * breadth)];
    };
    const band = (u: number) => k * width * show(u * clothTime);
    const taper = (s: number) => (0.64 + 0.36 * smooth(s * 4)) * (1 - 0.13 * s);
    fx.ribbon({ name: 'cloth', dur: clothTime, segments: 42, head: 1, tail: 0,
      path: (s, u) => point(s, u * clothTime, 0), width: band, taper, color: 'secondary', glow: 0 });
    fx.ribbon({ name: 'cloth', dur: clothTime, segments: 42, head: 1, tail: 0,
      path: (s, u) => point(s, u * clothTime, 0.07), width: u => 0.69 * band(u), taper,
      color: ['primary', 'primary', 'secondary', 'primary', 'primary'], glow: 0 });
    fx.ribbon({ name: 'hem', dur: clothTime, segments: 42, head: 1, tail: 0,
      path: (s, u) => point(s, u * clothTime, 0.43 - trim / 2), width: u => trim * band(u), taper,
      color: 'accent', glow: 0 });
    for (const s of [0.04, 0.855, 0.91]) {
      fx.ribbon({ name: 'binding', dur: clothTime, head: 1, tail: 0, segments: 6,
        path: (r, u) => point(s + 0.025 * (r - 0.5), u * clothTime, (r - 0.5) * 0.91),
        width: u => band(u) * (s < 0.1 ? 0.28 : 0.105), taper: () => 1,
        color: s < 0.1 ? 'accent' : 'core', glow: 0 });
    }

    for (let i = 0; i < 3; i++) {
      const at = first + i * interval;
      const sign = i === 1 ? -1 : 1;
      const [x, y] = point(1, at, 0);
      const n = Math.max(2, Math.round(count * k));
      for (let j = 0; j < n; j++) {
        const a = sign * (-0.72 + 2.25 * j / (n - 1) + fx.rand.range(-0.08, 0.08));
        const span = k * flick * fx.rand.range(0.76, 1.12) * (fx.reduced ? 0.56 : 1);
        fx.ribbon({ name: 'airCuts', at: at - 0.025, dur: 0.15, segments: 8,
          head: u => 1 - (1 - u) ** 4, tail: u => u * u,
          path: s => [x + span * (0.35 + s) * Math.cos(a), y + span * ((0.35 + s) * Math.sin(a) - sign * 0.2 * s * s)],
          width: u => k * 0.12 * (1 - u * u), taper: s => Math.sin(Math.PI * s) ** 0.65,
          color: j % 2 ? 'accent' : 'secondary', glow: 0.12 });
      }
      fx.sound('hit', { at, pitch: 1.58 + 0.13 * i, volume: 0.38 + 0.05 * i });
      fx.feel({ at, shake: 0.035 });
    }
  },
});
