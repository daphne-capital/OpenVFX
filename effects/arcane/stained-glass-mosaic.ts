import { defineEffect, ease, TAU } from '../../core/index.ts';
import { rosePane } from '../../shapes/rose-pane.ts';

const smooth = (x: number) => ease.smooth(Math.min(1, Math.max(0, x)));

export default defineEffect({
  id: 'arcane.stained-glass-mosaic',
  title: 'Assembling stained glass mosaic',
  category: 'arcane',
  use: 'Play at the centre of a completed puzzle or a restored seal as loose coloured glass locks into a rose window.',
  find: {
    en: ['assembling stained glass mosaic', 'stained glass rose window', 'glass pieces fitting together', 'mosaic restoration', 'cathedral window forming', 'glass rosette'],
    zh: ['彩色玻璃拼合', '彩绘玻璃玫瑰窗', '马赛克拼图', '玻璃碎片重组', '花窗复原'],
  },
  events: ['achievement', 'level.complete', 'reward.big'],
  timing: 'once', duration: 2, extent: 2.65, extentMax: 4.1,
  kind: 'glyph', objects: [], elemental: true,
  params: {
    radius: { default: 1.55, min: 1, max: 2, about: 'Radius of the finished window in units.' },
    petals: { default: 8, min: 6, max: 12, about: 'Number of petals and matching border sections, rounded to an even count for opposite pairs.' },
    reach: { default: 0.63, min: 0.2, max: 0.95, about: 'How far the pieces travel in window radii.' },
    turn: { default: 0.86, min: 0.16, max: 1.8, about: 'Maximum twist of a loose piece in radians.' },
    assembly: { default: 1.06, min: 0.72, max: 1.28, about: 'Seconds before the last border section clicks into place.' },
    point: { default: 0.72, min: 0.56, max: 0.77, about: 'Length of each pointed petal as a share of the window radius.' },
    lead: { default: 0.013, min: 0.007, max: 0.022, about: 'Half-width of the lead seams in window radii.' },
  },
  variants: {
    cathedral: {
      about: 'A tall sapphire and ruby window with twelve slender points for a grand restoration.',
      colors: ['#2366de', '#ae1745', '#ffc450', '#ffeacf'], stretch: [0.82, 1.16], params: { petals: 12, point: 0.77, assembly: 1.26 },
    },
    honeycomb: {
      about: 'Six chunky amber lobes snap into a small window for a minor reward.',
      colors: ['#f7a227', '#ae451c', '#ffe981', '#fffad4'], params: { radius: 1.18, petals: 6, point: 0.56, lead: 0.019, assembly: 0.76 },
    },
    seaGlass: {
      about: 'Turquoise panes turn in from afar around a deep blue centre.',
      colors: ['#17ccad', '#2635a7', '#87faff', '#d1ffdf'], params: { turn: 1.78, reach: 0.93, petals: 10, lead: 0.008 },
    },
  },
  build(fx) {
    const { radius, petals, reach, turn, assembly, point, lead } = fx.p as Record<'radius' | 'petals' | 'reach' | 'turn' | 'assembly' | 'point' | 'lead', number>;
    const n = 2 * Math.round(petals / 2);
    const scale = radius * Math.sqrt(fx.intensity);
    const half = Math.PI / n;
    const phase = (fx.rand.next() - 0.5) * half;
    const calm = fx.reduced;
    const close = (t: number) => 1 - smooth((t - 1.55) / 0.39);
    const shine = (t: number) => calm ? -2 : -1.25 + 2.5 * smooth((t - assembly + 0.07) / 0.54);

    // Each piece turns around its own centre in flight. Once seated all three
    // bands share the same closing scale and the same travelling reflection.
    for (let band = 0; band < 2; band++) {
      const border = band === 1;
      const pivot = border ? 0.71 : 0.44;
      const margin = border ? Math.hypot(Math.sin(half), Math.cos(half) - pivot) : 0.36;
      for (let i = 0; i < n / 2; i++) {
        const angle = phase + i * TAU / n;
        const order = i / (n / 2 - 1);
        const at = assembly * (border ? 0.28 + 0.29 * order : 0.21 * order);
        const dur = fx.duration - at;
        const flight = assembly * (border ? 0.43 : 0.45);
        const travel = reach * (calm ? 0.06 : 0.68 + 0.32 * fx.rand.next());
        const twist = (calm ? 0 : turn) * (fx.rand.next() < 0.5 ? -1 : 1) * (0.45 + 0.55 * fx.rand.next());
        const free = (u: number) => 1 - smooth(u * dur / flight);
        const offset = (u: number) => pivot + travel * free(u);
        const growth = (u: number) => smooth(u * dur / (flight * 0.36));
        // Keep a clear gutter around the swept corners, even as the pane first appears.
        const height = (u: number) => margin * growth(u) + 0.09;
        const box = (u: number) => offset(u) + height(u);
        const span = (u: number) => scale * close(at + dur * u);
        fx.shape(rosePane, {
          name: border ? 'border' : 'petals', at, dur,
          size: [u => box(u) * span(u), u => height(u) * span(u)],
          rot: u => angle + 0.22 * twist * free(u),
          color: border ? 'secondary' : 'accent', color2: border ? (i % 2 ? 'accent' : 'primary') : 'primary',
          color3: 'ink', glow: 0.06,
          p: { band, half, pivot, box, height, offset, growth, spin: u => 0.78 * twist * free(u),
            tip: point, lead, angle, grain: fx.rand.next(), shine: u => shine(at + dur * u) },
        });
      }
    }
    fx.shape(rosePane, {
      name: 'jewel', dur: fx.duration, color: 'accent', color2: 'primary', color3: 'ink', glow: 0.14,
      size: u => 0.18 * scale * smooth(u * fx.duration / 0.21) * close(u * fx.duration),
      p: { band: 2, pivot: 0, box: 0.18, lead, grain: fx.rand.next(), shine: u => shine(u * fx.duration) },
    });
    fx.sound('click', { at: 0.45 * assembly, volume: 0.5 });
    fx.sound('chime', { at: assembly, volume: 0.72 });
  },
});
