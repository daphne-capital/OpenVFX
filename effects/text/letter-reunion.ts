import { clamp01, defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';

type Controls = 'height' | 'spread' | 'drift' | 'tilt' | 'gather' | 'trace' | 'weight';

function smooth(t: number) {
  const a = clamp01(t);
  return a * a * (3 - 2 * a);
}

function advance(c: string) {
  if (/\s/.test(c)) return 0.48;
  if (/[Iijlt.,:!|']/.test(c)) return 0.55;
  if (/[MW@%]|[^ -~]/.test(c)) return 1.19;
  return /[a-z0-9]/.test(c) ? 0.78 : 0.93;
}

function assemble(calm: boolean) {
  return (fx: Fx<Controls>) => {
    const { height, spread, drift, tilt, gather, trace, weight } = fx.p as Record<Controls, number>;
    const chars = Array.from(fx.label.trim() || 'ECHO');
    const units = chars.reduce((sum, c) => sum + advance(c), 0);
    const h = height * Math.min(1.38, 4.15 / units);
    const half = h * units / 2;
    const strength = Math.sqrt(fx.intensity);
    const travel = calm ? 0.12 : strength;
    const flat = fx.look.solid > 0;
    const vanish = (u: number) => 1 - smooth((u - 0.78) / 0.19);
    const inkEnd = 0.93;
    const dry = (u: number) => 1 - smooth((u - 0.78) / (inkEnd - 0.78));
    const step = Math.ceil(chars.length / 12);
    const first = fx.rand.next() < 0.5 ? 1 : -1;
    let cursor = -half;
    const runs = Array.from({ length: Math.ceil(chars.length / step) }, (_, i) => chars.slice(i * step, (i + 1) * step));
    runs.forEach((run, index) => {
      const span = h * run.reduce((sum, c) => sum + advance(c), 0);
      const x = cursor + span / 2;
      cursor += span;
      const text = run.join('');
      if (!text.trim()) return;
      const side = index % 2 ? -first : first;
      const dy = side * spread * travel * fx.rand.range(0.61, 1);
      const dx = travel * (x / half * spread * 0.48 + fx.rand.range(-0.18, 0.18));
      const bend = side * drift * travel * fx.rand.range(0.64, 1);
      const lean = tilt * side * travel * fx.rand.range(0.6, 1);
      const start = fx.rand.range(0, 0.07);
      const finish = gather - fx.rand.range(0, 0.09);
      const progress = (u: number) => smooth((u - start) / (finish - start));
      const position = (u: number): [number, number] => {
        const remaining = 1 - progress(u);
        const tighten = flat && !calm ? 0.58 + 0.42 * vanish(u) : 1;
        return [x * tighten + dx * remaining + bend * Math.sin(Math.PI * remaining), dy * remaining];
      };
      const rot = (u: number) => lean * (1 - progress(u));
      const size = (u: number) => 1.13 * h * (1 - (flat ? 0.35 : 0.18) * (1 - progress(u))) *
        (flat ? vanish(u) : 0.75 + 0.25 * vanish(u));
      const alpha = (u: number) => flat ? 1 : (0.36 + 0.64 * progress(u)) * vanish(u);

      // A thread of ink follows the lower corner of each drifting character.
      if (!calm) fx.ribbon({
        name: 'threads', segments: 16, dur: fx.duration * (finish + trace),
        path: (s, u) => {
          const [px, py] = position(u * (finish + trace) - trace * (1 - s));
          return [px + side * h * 0.16, py + side * h * 0.21];
        },
        width: u => 1.54 * h * weight * Math.sin(Math.PI * u),
        taper: s => Math.sin(s * Math.PI) ** 0.7, color: ['secondary', 'accent', 'primary'], glow: 0.42,
      });
      // Slanted nib marks widen into one band of wet ink as the word resolves.
      for (const edge of [-1, 1]) {
        fx.ribbon({ name: 'imprint', segments: 16, dur: inkEnd * fx.duration,
          path: (s, age) => {
            const u = age * inkEnd;
            const [px, py] = position(u);
            const a = rot(u);
            const reach = 0.96 + 0.18 * progress(u);
            const tip = (index === 0 ? -Math.max(0, 1 - 4 * s) : 0)
              + (index === runs.length - 1 ? Math.max(0, 4 * s - 3) : 0);
            const along = ((s - 0.5) * span * reach + tip * h * (0.38 + edge * 0.09)) * dry(u);
            const cross = h * (edge * 0.255 + (s - 0.5) * (0.32 - 0.19 * progress(u))) * dry(u);
            return [px + along * Math.cos(a) - cross * Math.sin(a), py + along * Math.sin(a) + cross * Math.cos(a)];
          },
          width: u => (0.35 + 2.65 * weight) * h * (0.4 + 0.6 * progress(u * inkEnd)) * dry(u * inkEnd),
          taper: s => Math.min(1, 0.32 + 4 * Math.min(s, 1 - s)),
          alpha: u => alpha(u * inkEnd), color: edge < 0 ? 'secondary' : ['primary', 'accent'],
        });
      }
      fx.text({ name: 'letters', text, color: 'core', rot, size, alpha, pos: position });
    });

    // Two pen strokes meet underneath the word as the last letter reaches the line.
    for (const side of [-1, 1]) {
      fx.ribbon({ name: 'flourish', segments: 18, dur: inkEnd * fx.duration,
        path: s => [side * half * (1 - s) * 0.94, -h * (0.58 + 0.1 * s * (2 - s))],
        head: u => smooth((u * inkEnd - gather + 0.16) / 0.2), tail: u => smooth((u * inkEnd - 0.76) / 0.17),
        width: u => h * weight * 1.25 * dry(u * inkEnd), taper: s => Math.sqrt(s),
        color: ['secondary', 'primary', 'accent'], glow: 0.3,
      });
    }
    fx.sound('pop', { at: gather * fx.duration, volume: 0.19, pitch: 1.48 });
  };
}

export default defineEffect({
  id: 'text.letter-reunion', category: 'text', title: 'Faded letters drifting together',
  use: 'Place at the centre of a recovered message and pass a short word as text to let its faded letters drift back into place.',
  find: {
    en: ['faded letters drifting back together', 'ghost letters reassemble', 'scattered text floats into place', 'forgotten word reveal'],
    zh: ['淡去的字母重新聚拢', '文字漂浮重组', '散落的字符归位', '遗忘的字迹浮现'],
  },
  events: ['ui.confirm'], needs: ['text'], timing: 'once', duration: 2.4,
  extent: 3.55, extentMax: 4.75, kind: 'glyph', objects: [],
  params: {
    height: { default: 1.08, min: 0.78, max: 1.34, about: 'Letter height before fitting the word to one line.' },
    spread: { default: 1.86, min: 0.8, max: 2.55, about: 'How far the letters start above and below the line.' },
    drift: { default: 0.53, min: 0.12, max: 0.88, about: 'Sideways bow of each curved flight in units.' },
    tilt: { default: 0.46, min: 0.08, max: 0.84, about: 'Starting lean of a loose letter in radians.' },
    gather: { default: 0.59, min: 0.42, max: 0.7, about: 'Fraction of the play before the whole word is in place.' },
    trace: { default: 0.17, min: 0.08, max: 0.25, about: 'Fraction of the flight retained as a fine ink thread.' },
    weight: { default: 0.083, min: 0.05, max: 0.145, about: 'Thickness of the threads and pen strokes in letter heights.' },
  },
  variants: {
    murmur: { about: 'A small, quiet word comes together almost on the baseline.', scale: 0.83, params: { spread: 0.84, tilt: 0.1, drift: 0.19, gather: 0.47 }, parts: { flourish: { off: true } } },
    tide: { about: 'Tall blue letters turn in from widely separated arcs with long wakes.', colors: ['#97eaff', '#3752ac', '#45ebc2'], params: { height: 1.24, spread: 2.38, drift: 0.84, tilt: 0.75, trace: 0.24 } },
    inscription: { about: 'Heavy gold pen strokes slowly restore a lost inscription.', speed: 0.78, colors: ['#ffcd68', '#a4532f', '#fff2bd'], params: { weight: 0.14, drift: 0.22, gather: 0.69, trace: 0.21 } },
  },
  build: assemble(false), reduced: assemble(true),
});
