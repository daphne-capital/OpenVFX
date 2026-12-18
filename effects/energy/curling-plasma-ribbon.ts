import { defineEffect } from '../../core/index.ts';

const duration = 1.55;
const smooth = (v: number) => {
  const t = Math.max(0, Math.min(1, v));
  return t * t * (3 - 2 * t);
};

// A rolling loop with two inflections. Skew the whole stroke, not just its tips,
// so the returning arm crosses the outgoing one even as the curl breathes.
function stroke(span: number, curl: number, height: number, tilt: number, phase: number, drift: number) {
  return (s: number, u: number): [number, number] => {
    const v = s - 0.5;
    const turn = 10.6 * v + drift * Math.sin(phase + u * 5.4);
    const x = span * v - curl * Math.sin(turn);
    const y = height * Math.cos(turn) + tilt * x + 0.14;
    return [x, y];
  };
}

export default defineEffect({
  id: 'energy.curling-plasma-ribbon',
  title: 'Curling plasma ribbon',
  category: 'energy',
  use: 'Center the curl on a spell cast to sweep a shimmering strip of plasma from left to right.',
  find: {
    en: ['curling shimmering plasma ribbon', 'looping energy streamer', 'plasma flourish', 'iridescent spell curl'],
    zh: ['卷曲闪烁的等离子光带', '环绕能量丝带', '魔法光带', '流光卷曲'],
  },
  events: ['spell.cast'],
  timing: 'once', duration, elemental: true,
  extent: 3.15, extentMax: 4.1,
  kind: 'trail', objects: [],
  params: {
    span: { default: 3.65, min: 2.9, max: 4.5, about: 'Distance between the bases of the two sweeping ends.' },
    curl: { default: 0.98, min: 0.76, max: 1.3, about: 'How far the ribbon doubles back around the loop.' },
    height: { default: 0.99, min: 0.72, max: 1.38, about: 'Height of the crest above the middle of the wave.' },
    tilt: { default: 0.29, min: -0.42, max: 0.52, about: 'Slope of the whole flourish across the cast.' },
    width: { default: 0.36, min: 0.2, max: 0.52, about: 'Breadth of the plasma at the face of a fold.' },
    drawTime: { default: 0.44, min: 0.28, max: 0.58, about: 'Fraction of the play spent drawing the curl.' },
    glints: { default: 5, min: 3, max: 8, about: 'Number of glints running along the folded edge.' },
    shimmer: { default: 1.35, min: 0.7, max: 2.1, about: 'Rate at which bright knots race down the ribbon.' },
  },
  variants: {
    filament: { about: 'A taut blue thread for a quick wand flick.', speed: 1.4, colors: ['#52cfff', '#2451de', '#91fff1'], params: { width: 0.21, span: 4.45, glints: 3, height: 0.76 } },
    solar: { about: 'A wide amber loop with a shower of glints for a charged cast.', colors: ['#ff9e26', '#d23c46', '#ffec66'], params: { curl: 1.27, width: 0.47, height: 1.28, glints: 8 } },
    undertow: { about: 'A slow sea-green curl that sweeps downhill for a water spell.', colors: ['#2ce0ad', '#116088', '#acfae0'], speed: 0.78, params: { tilt: -0.39, shimmer: 0.78, span: 3.1 } },
  },
  build(fx) {
    const { span, curl, height, tilt, width, drawTime, glints, shimmer } = fx.p;
    const phase = fx.rand.range(0, 6.28);
    const path = stroke(span, curl, height, tilt, phase, 0.32);
    const head = (u: number) => 1 - (1 - Math.min(1, u / drawTime)) ** 2;
    const tail = (u: number) => smooth((u - 0.49) / 0.40);
    const fold = (s: number) => Math.sin(Math.PI * s) ** 0.38 * (0.84 + 0.29 * Math.cos(16 * s + phase));
    const breadth = (u: number) => width * Math.sqrt(fx.intensity) * smooth(u / 0.11) * smooth((0.89 - u) / 0.20);
    const band = { dur: duration, path, head, tail, taper: fold, segments: 96 };
    fx.ribbon({ ...band, name: 'corona', width: u => breadth(u) * (fx.look.solid ? 1.22 : 2.2),
      color: ['secondary', 'accent', 'secondary'], alpha: fx.look.solid ? 1 : 0.32, glow: 0.65 });
    fx.ribbon({ ...band, name: 'ribbon', width: breadth, color: ['secondary', 'primary', 'accent', 'primary', 'secondary'], glow: 0.26 });
    fx.ribbon({ ...band, name: 'filament', width: u => breadth(u) * 0.29,
      path: (s, u) => {
        const [x, y] = path(s, u);
        return [x, y + breadth(u) * fold(s) * 0.32 * Math.sin(20 * s - u * shimmer * 7 + phase)];
      }, color: ['accent', 'core', 'primary', 'core', 'accent'], glow: 0.78 });
    const n = Math.round(glints);
    for (let i = 0; i < n; i++) {
      const center = (u: number) => (i + 0.5 + 0.29 * Math.sin(shimmer * 7 * u + i + phase)) / n;
      const shine = (u: number) => {
        const s = center(u);
        const pulse = 0.5 + 0.5 * Math.cos(shimmer * 11 * u - 2.4 * i + phase);
        return breadth(u) * (0.38 + 1.12 * pulse ** 2) * smooth((head(u) - s) * 25) * smooth((s - tail(u)) * 25);
      };
      // Two pointed rays meet just off the hot thread, following the fold.
      for (const ray of [-1, 1]) {
        fx.ribbon({ name: 'glints', dur: duration, segments: 6,
          head: u => 0.5 + 0.5 * smooth((head(u) - center(u)) * 25) * smooth((center(u) - tail(u)) * 25),
          tail: u => 0.5 - 0.5 * smooth((head(u) - center(u)) * 25) * smooth((center(u) - tail(u)) * 25),
          path: (s, u) => {
            const [x, y] = path(center(u), u);
            const d = (s - 0.5) * shine(u);
            return [x + d * (ray === 1 ? 0.36 : 1.12), y + ray * d * (ray === 1 ? 1.72 : 0.26) + breadth(u) * 0.28];
          },
          width: u => shine(u) * 0.32, taper: s => (1 - Math.abs(s * 2 - 1)) ** 2,
          color: ['accent', 'core', 'accent'], glow: 0.92 });
      }
    }
    fx.sound('whoosh');
  },
  reduced(fx) {
    const { span, curl, height, tilt, width } = fx.p;
    const path = stroke(span, curl, height, tilt, 0, 0);
    const size = (u: number) => width * Math.sqrt(fx.intensity) * smooth(u / 0.26) * smooth((0.94 - u) / 0.33);
    const band = { dur: duration, path, segments: 96, taper: (s: number) => Math.sin(Math.PI * s) };
    fx.ribbon({ ...band, name: 'corona', width: u => size(u) * 1.25, color: 'secondary' });
    fx.ribbon({ ...band, name: 'ribbon', width: size, color: ['accent', 'primary', 'accent'] });
    fx.ribbon({ ...band, name: 'filament', width: u => size(u) * 0.24, color: 'core' });
    fx.sound('whoosh');
  },
});
