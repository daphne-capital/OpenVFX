import { clamp01, defineEffect, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';

type Control = 'span' | 'amplitude' | 'cycles' | 'gap' | 'overlap' | 'weight' | 'turn' | 'sweep';
const duration = 1.6;

function smooth(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

function draw(fx: Fx<Control>) {
  const { span, amplitude, cycles, gap, overlap, weight, turn, sweep } = fx.p as Record<Control, number>;
  const calm = !!fx.reduced;
  const flat = fx.look.solid > 0;
  const phase = TAU * fx.rand.next();
  const skew = (fx.rand.next() - 0.5) * 0.36;
  const k = Math.sqrt(fx.intensity);
  const pen = weight * k * (fx.look.theme.pixel > 0 ? 1.34 : flat ? 1.13 : 1);
  const end = 0.86;
  const alive = (u: number) => {
    const width = smooth(u / (calm ? 0.2 : 0.08)) * (1 - smooth((u - 0.72) / 0.22));
    return flat && width < 0.16 ? 0 : width;
  };
  const roll = (u: number) => calm ? 1 : smooth((u - 0.26 * sweep) / (0.42 * sweep));
  const fused = (u: number) => Math.min(overlap * roll(u), Math.max(0, 0.92 * reverse(u) - (1 - end)));
  const join = (u: number) => end - fused(u);
  const forward = (u: number) => calm ? 1 : smooth(u / (0.22 * sweep));
  const reverse = (u: number) => calm ? 1 : smooth((u - 0.29 * sweep) / (0.26 * sweep));

  // The two passes use exactly the same sample between the closing front and the eye.
  // Only the loose end lifts away. A semicircle joins the two tangents at the right.
  const point = (s: number, u: number, back: boolean): [number, number] => {
    const x = (s - 0.5) * span;
    const eye = smooth((s - end) / (1 - end));
    const lift = back ? gap * smooth((join(u) - s) / 0.18) : 0;
    const a = TAU * cycles * s + phase - (calm ? 0 : 2.1 * u);
    const wave = Math.sin(a + skew * Math.cos(a)) * (0.74 + 0.26 * Math.sin(Math.PI * s));
    const carrier = amplitude * wave * smooth(s / 0.14) * (1 - smooth((s - 0.75) / 0.16));
    const y = carrier + lift - gap * 0.27 + (back ? turn : -turn) * eye;
    return [k * x, k * y * (calm ? 1 : 1 - smooth((u - 0.71) / 0.23))];
  };
  const outgoing = (s: number, u: number) => point(s, u, false);
  const returning = (s: number, u: number) => point(1 - 0.92 * s, u, true);
  const bend = (s: number, u: number): [number, number] => {
    const [x, y] = outgoing(1, u);
    const radius = turn * k * (calm ? 1 : 1 - smooth((u - 0.71) / 0.23));
    return [x + radius * Math.sin(Math.PI * s), y + radius * (1 - Math.cos(Math.PI * s))];
  };
  const seam = (s: number, u: number) => outgoing(end - s * fused(u), u);
  const contact = (u: number) => seam(1, u);
  const locked = (u: number) => alive(u) * (calm ? 1 : smooth((u - 0.36 * sweep) / 0.1));
  const lead = (s: number) => 0.25 + 0.75 * smooth(s / 0.12);
  const hook = (u: number) => calm ? 1 : smooth((u - 0.22 * sweep) / (0.07 * sweep));
  const ink = (u: number) => pen * alive(u);
  const opacity = (u: number) => flat ? (alive(u) > 0 ? 1 : 0) : alive(u);

  fx.ribbon({ name: 'trace', path: outgoing, segments: 112, head: forward, taper: lead, alpha: opacity,
    width: u => ink(u) * 1.85, color: 'secondary', glow: 0.15 });
  fx.ribbon({ name: 'trace', path: outgoing, segments: 112, head: forward, taper: lead, alpha: opacity,
    width: ink, color: 'primary', glow: 0.55 });
  fx.ribbon({ name: 'turn', path: bend, segments: 20, head: hook, taper: () => 1, alpha: opacity,
    width: u => ink(u) * 1.58, color: ['primary', 'core', 'accent'], glow: 0.58 });
  fx.ribbon({ name: 'returnLine', path: returning, segments: 112, head: reverse, alpha: opacity,
    taper: s => 0.42 + 0.58 * lead(1 - s), width: u => ink(u) * 1.62, color: 'accent', glow: 0.35 });

  fx.ribbon({ name: 'seam', path: seam, segments: 72, taper: s => 0.68 + 0.32 * smooth(s / 0.18),
    width: u => pen * locked(u) * (flat ? 2.75 : 3.8), alpha: u => opacity(u) * (flat ? 1 : 0.34),
    color: flat ? 'secondary' : ['primary', 'accent', 'primary'], glow: flat ? 0.1 : 0.8 });
  fx.ribbon({ name: 'seam', path: seam, segments: 72, taper: s => 0.68 + 0.32 * smooth(s / 0.18),
    width: u => pen * locked(u) * (flat ? 1.55 : 1.13), alpha: opacity, color: 'core', glow: 0.92 });
  if (!flat) fx.shape(glow, { name: 'contact', pos: contact, size: u => pen * 6 * locked(u),
    color: 'accent', color2: 'primary', alpha: 0.56, glow: 1 });
  fx.shape(disc, { name: 'contact', pos: contact, size: u => pen * 2.55 * locked(u),
    color: 'primary', color2: 'core', p: { hole: -0.1, radius: 0.56, bloom: 0 }, glow: 0.8 });
  fx.sound('sweep', { volume: 0.22, pitch: 1.24 });
  fx.sound('sparkle', { at: 0.38 * sweep * duration, volume: 0.25, pitch: 1.35 });
}

export default defineEffect({
  id: 'ui.scope-fold', category: 'ui', title: 'Folded oscilloscope trace',
  use: 'Play across the centre of a signal display when two readings lock together along a bright seam.',
  find: {
    en: ['folded oscilloscope line bright seam', 'waveform folds back on itself', 'signal lock', 'glowing return trace', 'phosphor wave overlap'],
    zh: ['示波器波形折返', '波形重叠发光', '信号锁定', '亮缝', '折叠波形线'],
  },
  kind: 'hud', objects: [], events: ['ui.confirm'], timing: 'once', duration,
  extent: 2.7, extentMax: 3.45,
  params: {
    span: { default: 4.4, min: 3.5, max: 5.5, about: 'Width of the outgoing sweep before it turns back.' },
    amplitude: { default: 0.63, min: 0.28, max: 0.92, about: 'Height of the scope signal above its baseline.' },
    cycles: { default: 2.85, min: 1.65, max: 4.25, about: 'Number of oscillations across the display.' },
    gap: { default: 0.66, min: 0.36, max: 0.98, about: 'Separation between the two loose ends.' },
    overlap: { default: 0.46, min: 0.26, max: 0.61, about: 'Fraction of the sweep fused into the bright seam.' },
    weight: { default: 0.084, min: 0.056, max: 0.125, about: 'Width of the phosphor pen and its highlights.' },
    turn: { default: 0.24, min: 0.14, max: 0.39, about: 'Radius of the eye where the pen reverses.' },
    sweep: { default: 1, min: 0.7, max: 1.1, about: 'Time multiplier for the outward pass and the return.' },
  },
  variants: {
    slowScan: { about: 'A long, low signal settles into a wide luminous join.', speed: 0.72, params: { cycles: 1.85, amplitude: 0.34, overlap: 0.59 } },
    interference: { about: 'Closely spaced peaks and a short seam show a noisy lock.', params: { cycles: 4.1, gap: 0.88, overlap: 0.27, weight: 0.062 }, hue: 95 },
    hairpin: { about: 'A bold compact trace curls around a large open eye.', params: { span: 3.6, turn: 0.38, cycles: 2.15, weight: 0.12 }, hue: -65 },
  },
  build: draw, reduced: draw,
});
