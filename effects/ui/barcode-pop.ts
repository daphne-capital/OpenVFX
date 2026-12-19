import { defineEffect, type Fx } from '../../core/index.ts';

// The little numerals are continuous strokes on a two-by-three grid.
const strokes = [
  '0135420', '135', '013245', '0132354', '023135', '102354', '1024532', '0135', '20135423', '4532013',
];

function smooth(t: number) {
  const x = Math.max(0, Math.min(t, 1));
  return x * x * (3 - 2 * x);
}

function build(fx: Fx) {
  const { pairs, span, height, weight, stagger, bounce, foot } = fx.p as
    Record<'pairs' | 'span' | 'height' | 'weight' | 'stagger' | 'bounce' | 'foot', number>;
  const k = Math.sqrt(fx.intensity);
  const half = span * k / 2;
  const h = height * k;
  const base = -0.42 * h;
  const drop = h * foot;
  const n = Math.round(pairs);
  const unit = half / (3 * n + 6);
  const calm = fx.reduced;
  const rise = calm ? 0.22 : 0.16;
  const D = fx.duration;
  const end = (x: number) => D - 0.08 - (calm ? 0 : 0.22 * (1 - x));
  const start = (x: number) => calm ? 0 : stagger * x;

  function stripe(x: number, width: number, guard: boolean) {
    const phase = (x + half) / (2 * half);
    const at = start(phase);
    const dur = end(phase) - at;
    const y = base - (guard ? drop : 0);
    const length = h + (guard ? drop : 0);
    // Keep the narrow rails solid when the style quantizes to art pixels.
    const ink = fx.look.theme.pixel > 0 ? Math.max(width, unit * 1.24) : width;
    const lift = (u: number) => {
      const t = u * dur / rise;
      const pop = calm ? 0 : bounce * smooth(t / 0.63) * (1 - smooth((t - 0.63) / 0.6));
      return (smooth(t / 0.68) + pop) * smooth((1 - u) * dur / 0.18);
    };
    fx.ribbon({
      name: guard ? 'guards' : 'stripes', at, dur, segments: 6,
      path: (s, u) => [x, y + s * length * lift(u)], taper: () => 1,
      width: u => ink * weight * smooth(6 * lift(u)),
      color: guard ? 'accent' : ['secondary', 'primary', 'primary', 'accent'], glow: 0.06,
    });
  }

  // Reserve the three guard pairs first so both banks have the same measure.
  for (const side of [-1, 1]) {
    stripe(side * (half - 0.55 * unit), 1.1 * unit, true);
    stripe(side * (half - 2.65 * unit), 1.1 * unit, true);
    stripe(side * unit, unit, true);
    const left = side < 0 ? -half + 4.4 * unit : 2.7 * unit;
    const bank = half - 7.1 * unit;
    const codes = Array.from({ length: n }, (_, i) =>
      [1 + fx.rand.int(3), i === n - 1 ? 0 : 0.8 + fx.rand.int(2)] as const);
    const measure = codes.reduce((sum, [bar, gap]) => sum + bar + gap, 0);
    let pen = left;
    for (const [bar, gap] of codes) {
      const w = bank * bar / measure;
      stripe(pen + w * 0.5, w, false);
      pen += bank * (bar + gap) / measure;
    }

    for (let i = 0; i < 4; i++) {
      const x = left + bank * (i + 0.5) / 4;
      const phase = (x + half) / (2 * half);
      const at = start(phase) + 0.09;
      const dur = end(phase) - at - 0.08;
      const line = strokes[fx.rand.int(strokes.length)]!;
      const steps = line.length - 1;
      const size = Math.min(bank * 0.14, drop * 0.51);
      const show = (u: number) => smooth(u * dur / 0.1) * smooth((1 - u) * dur / 0.13);
      fx.ribbon({
        name: 'digits', at, dur, segments: steps, taper: () => 1,
        path: (s, u) => {
          const node = Number(line[Math.round(s * steps)]!);
          const scale = size * show(u);
          return [x + (node % 2 - 0.5) * scale, base - drop * 0.6 + (1 - Math.floor(node / 2)) * scale * 0.78];
        },
        width: u => size * 0.34 * show(u), color: 'primary', glow: 0,
      });
    }
  }
  fx.sound('hit', { volume: 0.23, pitch: 1.45 });
  fx.sound('hit', { at: stagger + rise * 0.65, pitch: 1.85, volume: 0.32 });
}

export default defineEffect({
  id: 'ui.barcode-pop', title: 'Barcode stripes popping up in sequence', category: 'ui',
  use: 'Play at the center of an inventory label when a new item gets its barcode.',
  find: {
    en: ['barcode stripes pop up sequentially', 'barcode reveal', 'bar code rising one bar at a time', 'product code appearing left to right'],
    zh: ['条形码逐条弹出', '商品条码生成', '条形码从左到右依次升起'],
  },
  events: ['ui.confirm'], timing: 'once', duration: 1.65, extent: 2.55, extentMax: 3.2,
  kind: 'hud', objects: [],
  params: {
    pairs: { default: 9, min: 6, max: 12, about: 'Number of data stripes on each side of the center guards.' },
    span: { default: 4.6, min: 3.7, max: 5.9, about: 'Full width of the barcode in units.' },
    height: { default: 1.75, min: 1.32, max: 2.2, about: 'Settled height of the data stripes.' },
    weight: { default: 1, min: 0.74, max: 1.12, about: 'Ink thickness relative to each stripe’s allotted width.' },
    stagger: { default: 0.74, min: 0.4, max: 0.96, about: 'Seconds from the first stripe to the last.' },
    bounce: { default: 0.19, min: 0.04, max: 0.35, about: 'Extra height each stripe springs up before settling.' },
    foot: { default: 0.3, min: 0.2, max: 0.4, about: 'Depth of the guard extensions and numeral row relative to stripe height.' },
  },
  variants: {
    stubby: { about: 'A short, chunky code for a small price tag.', params: { pairs: 6, span: 3.7, height: 1.32, weight: 1.1 } },
    serial: { about: 'A broad, densely printed serial number that assembles deliberately.', params: { pairs: 12, span: 5.9, stagger: 0.96, weight: 0.84 } },
    quickStamp: { about: 'Tall bars spring up quickly without a numeral row.', params: { height: 2.2, bounce: 0.34, stagger: 0.4 }, parts: { digits: { off: true } } },
  },
  build, reduced: build,
});
