import { defineEffect } from '../../core/index.ts';

export default defineEffect({
  id: 'ui.scan-line-fade',
  title: 'Fading green scan lines',
  category: 'ui',
  use: 'Center on a display or portrait to fade its green scan lines away as the signal shuts off.',
  find: {
    en: ['green scan lines fading out', 'fading green scanlines', 'phosphor raster decay', 'scanner sweep', 'horizontal scan line highlight'],
    zh: ['绿色扫描线淡出', '横向扫描线高亮', '荧光屏余辉', '扫描条纹消失'],
  },
  events: ['ui.select'],
  timing: 'once',
  duration: 1.2,
  extent: 2.38,
  extentMax: 3.2,
  kind: 'sweep',
  objects: [],
  params: {
    count: { default: 11, min: 6, max: 14, about: 'Number of horizontal phosphor rows.' },
    span: { default: 2.08, min: 1.2, max: 2.85, about: 'Half the width of the scan in units.' },
    height: { default: 1.18, min: 0.78, max: 1.65, about: 'Distance from the middle to the outermost row.' },
    weight: { default: 0.44, min: 0.22, max: 0.56, about: 'Share of the row spacing occupied by a lit stripe.' },
    sweep: { default: 0.52, min: 0.32, max: 0.68, about: 'Fraction of the play spent scanning from top to bottom.' },
    persistence: { default: 0.39, min: 0.14, max: 0.46, about: 'How long a row stays lit after the highlight passes.' },
    beam: { default: 0.105, min: 0.065, max: 0.18, about: 'Thickness of the moving highlight in units.' },
  },
  variants: {
    highlight: {
      about: 'A single bright horizontal line sweeps down to highlight a selection.',
      parts: { rows: { off: true } }, colors: ['#52dfff', '#1875bc', '#b8fff7'],
      params: { beam: 0.16, height: 0.9, sweep: 0.68 },
    },
    amber: {
      about: 'Wide amber bands linger on an old instrument display.',
      colors: ['#ffad34', '#e1661d', '#ffdf75'], speed: 0.82,
      params: { count: 7, persistence: 0.46, weight: 0.44 },
    },
    quickRead: {
      about: 'Fine violet lines clear quickly from a tall, narrow reader.',
      colors: ['#ac78ff', '#7044eb', '#f8bcff'], speed: 1.45,
      params: { count: 14, span: 1.3, height: 1.5, sweep: 0.37, persistence: 0.16 },
    },
  },
  build(fx) { draw(fx, false); },
  reduced(fx) { draw(fx, true); },
});

function draw(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const { count, span, height, weight, sweep, persistence, beam } = fx.p as Record<'count' | 'span' | 'height' | 'weight' | 'sweep' | 'persistence' | 'beam', number>;
  const n = Math.round(count);
  const k = Math.sqrt(fx.intensity);
  const pitch = 2 * height / (n - 1);
  const flat = fx.look.solid > 0;
  const clamp = (t: number) => Math.min(1, Math.max(0, t));
  const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
  const scanTime = sweep + 0.17;
  const scan = (u: number) => clamp((u * scanTime - 0.035) / sweep);
  const y = (u: number) => calm ? 0 : height * (1 - 2 * scan(u)) * k;
  const pulse = (u: number) => smooth(u * scanTime / 0.07) * smooth((1 - u) * scanTime / 0.16);
  const edge = (s: number) => 0.3 + 0.7 * smooth(Math.min(s, 1 - s) * 8);

  // Each row decays from the instant the reader crosses it, not from a shared fade clock.
  for (let i = 0; i < n; ++i) {
    const f = i / (n - 1);
    const pass = 0.035 + sweep * (calm ? 0.55 : f);
    const life = Math.min(0.95 - pass, persistence * fx.rand.range(0.85, 1.12));
    const reach = span * k * fx.rand.range(0.94, 1);
    const end = pass + life;
    const fade = (u: number) => smooth((1 - u) * end / life);
    const strength = (u: number) => 0.68 + 0.32 * smooth(1 - Math.abs(u * end - pass) / 0.13);
    const tone = i % 3 === 1 ? 'secondary' : i % 3 === 2 ? 'accent' : 'primary';
    fx.ribbon({
      name: 'rows', dur: 1.2 * end,
      path: (s, u) => [(2 * s - 1) * reach * (flat ? smooth(fade(u) / 0.48) : 0.85 + 0.15 * fade(u)), height * (1 - 2 * f) * k],
      width: u => Math.min(pitch, 0.27) * weight * k * (flat ? Math.cbrt(fade(u)) * (strength(u) + 0.4) : fade(u)),
      taper: edge, color: fx.recoloured('rows') ? tone : 'good',
      alpha: u => flat ? 1 : strength(u) * fade(u), glow: 0.65,
    });
  }

  // A broader penumbra follows the same path as the hot filament and its two short end marks.
  fx.ribbon({
    name: 'halo', dur: 1.2 * scanTime,
    path: (s, u) => [(2 * s - 1) * span * k * pulse(u), y(u)],
    width: u => beam * k * (flat ? 1.65 : 3.6) * pulse(u), taper: edge,
    color: fx.recoloured('halo') ? 'secondary' : 'good', alpha: flat ? 1 : 0.23, glow: 1,
  });
  fx.ribbon({
    name: 'highlight', dur: 1.2 * scanTime,
    path: (s, u) => [(2 * s - 1) * span * k * pulse(u), y(u)],
    width: u => beam * k * pulse(u), taper: edge,
    color: fx.recoloured('highlight') ? ['primary', 'accent', 'primary'] : ['good', 'core', 'good'], glow: 0.9,
  });
  for (const side of [-1, 1]) {
    fx.ribbon({
      name: 'tips', dur: 1.2 * scanTime,
      path: (s, u) => [side * (span + beam * (0.35 + s * 1.15)) * k * pulse(u), y(u)],
      width: u => beam * 1.5 * k * pulse(u), color: fx.recoloured('tips') ? 'accent' : 'good', glow: 0.7,
    });
  }
  fx.sound('click' as Parameters<typeof fx.sound>[0]);
}
