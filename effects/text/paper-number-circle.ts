import { defineEffect, ease, keys, type Fx } from '../../core/index.ts';
import { cipherDial, cipherLights, cipherPage } from '../../shapes/paper-number-circle.ts';

type Control = 'count' | 'radius' | 'height' | 'bloom' | 'fold' | 'weight' | 'sweep' | 'hold';

function reveal(fx: Fx<Control>, calm: boolean) {
  const p = fx.p;
  const flat = fx.look.solid > 0;
  const k = 0.74 + 0.26 * Math.sqrt(fx.intensity);
  const count = Math.round(p.count);
  const radius = p.radius * k;
  const page = 1.59 * radius;
  const tilt = fx.rand.range(-0.11, -0.045);
  const sweep = calm ? 0.06 : p.sweep;
  const sequence = Array.from(fx.label.trim().replace(/^[+-](?=\d)/, ''));
  const last = Number(sequence.at(-1));
  const start = Number.isFinite(last) ? last + 1 - sequence.length : 0;
  const envelope = keys([0, 0], [0.1, 1], [0.825, 1], [0.97, 0]);
  const scale = (u: number) => flat ? ease.smooth(envelope(u)) : 0.91 + 0.09 * envelope(u);
  fx.shape(cipherPage, {
    name: 'paper', dur: 2.4, rot: tilt, size: [u => page * scale(u), u => page * 1.23 * scale(u)],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
    p: { fold: p.fold, grain: fx.rand.range(0.58, 0.95) }, alpha: flat ? 1 : envelope,
  });
  const trace = keys([0, 0], [sweep / 2, 1], [0.73, 1], [0.98, 0]);
  const dial = keys([0, 0], [0.14, 1], [0.74, 1], [0.96, 0]);
  fx.shape(cipherDial, {
    name: 'dial', at: 0.16, dur: 1.95, size: u => radius * 1.48 * 1.14 * scale((0.16 + 1.95 * u) / 2.4),
    color: 'primary', color2: 'accent', color3: 'core', glow: flat ? 0 : 0.42,
    p: { count, weight: p.weight, trace, turn: u => calm ? tilt : tilt + 1.57 * ease.smooth(u) },
    alpha: flat ? 1 : dial,
  });
  const lag = calm ? 0 : 0.26;
  fx.shape(cipherLights, {
    name: 'radiance', at: 0.2, dur: 1.64 + lag, size: radius / 0.58,
    color: 'primary', color2: 'accent', glow: flat ? 0 : 0.94,
    p: { count, spread: p.height * p.bloom, sweep, hold: p.hold, lag },
  });
  for (let i = 0; i < count; i++) {
    const fraction = i / count;
    const a = fraction * Math.PI * 2;
    const pos = [radius * Math.sin(a), radius * Math.cos(a)] as const;
    const at = 0.2 + fraction * sweep;
    const dur = 1.64 + (calm ? 0 : 0.26 * fraction) - fraction * sweep;
    const level = keys([0, 0], [0.13, 1], [p.hold, 1], [0.99, 0]);
    const digit = sequence[i] ?? String((start + i) % 10);
    const height = p.height * radius * (digit.charCodeAt(0) > 255 ? 0.78 : 1);
    const pulse = (u: number) => calm ? 1 : 1 + 0.18 * (1 - ease.outCubic(Math.min(1, u * 3)));
    fx.text({
      name: 'numbers', at, dur, pos, text: digit, color: 'core',
      size: u => height * pulse(u) * (flat ? ease.smooth(level(u)) : 1), alpha: flat ? 1 : level,
    });
  }
  fx.sound('sweep', { at: 0.06, volume: 0.25 });
  fx.sound('sparkle', { at: 0.21 + sweep, volume: 0.44, pitch: 1.18 });
}

export default defineEffect({
  id: 'text.paper-number-circle',
  title: 'Glowing numbers on paper',
  category: 'text',
  use: 'Centre on a puzzle clue to light up a clockwise circle of digits on a folded sheet of paper.',
  find: {
    en: ['glowing numbers circle on paper', 'digits light up clockwise', 'cipher wheel on a folded note', 'luminous number ring'],
    zh: ['纸上发光的数字圈', '顺时针点亮数字', '折角纸条上的密码盘', '发光数字圆环'],
  },
  events: ['checkpoint'],
  timing: 'once', duration: 2.4, extent: 3.15, extentMax: 3.85,
  kind: 'glyph', objects: ['paper'], needs: ['text'],
  params: {
    count: { default: 10, min: 4, max: 10, about: 'Number of digits and corresponding ticks around the circle.' },
    radius: { default: 1.48, min: 0.96, max: 1.82, about: 'Radius of the number circle in units, with paper sized to fit.' },
    height: { default: 0.41, min: 0.27, max: 0.5, about: 'Digit height as a fraction of the circle radius.' },
    bloom: { default: 0.94, min: 0.65, max: 1.2, about: 'Radius of the glow behind each digit in digit heights.' },
    fold: { default: 0.36, min: 0.19, max: 0.55, about: 'Depth of the folded paper corner relative to page half width.' },
    weight: { default: 1.3, min: 0.75, max: 2.2, about: 'Line weight of the compass and its graduated circles.' },
    sweep: { default: 0.62, min: 0.22, max: 0.94, about: 'Seconds to inscribe the number circle clockwise.' },
    hold: { default: 0.67, min: 0.24, max: 0.79, about: 'Fraction of each digit’s life before its glow begins fading.' },
  },
  variants: {
    smallFade: {
      about: 'Small luminous numbers fade away without a page or dial over a puzzle scene.',
      parts: { paper: { off: true }, dial: { off: true }, radiance: { blend: 'normal' } },
      params: { radius: 1.26, count: 8, height: 0.39, bloom: 1.2, hold: 0.38, sweep: 0.28 },
    },
    sunSeal: {
      about: 'Four large golden digits mark the cardinal points of a heavy crimson seal.',
      colors: ['#ffa128', '#7b2633', '#ffdb62', '#fff5d6'],
      params: { count: 4, weight: 2.2, height: 0.5, fold: 0.52, sweep: 0.86 },
    },
    moonCode: {
      about: 'A slow blue cipher appears with no compass lines on a violet page.',
      colors: ['#46dfff', '#372470', '#b796ff', '#e4ffff'], speed: 0.75,
      parts: { dial: { off: true } }, params: { count: 8, sweep: 0.94, radius: 1.3, fold: 0.21 },
    },
  },
  build(fx) { reveal(fx, false); },
  reduced(fx) { reveal(fx, true); },
});
