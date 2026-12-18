import { defineEffect, keys } from '../../core/index.ts';

type Point = [number, number];
type Paint = 'primary' | 'secondary' | 'accent' | 'core' | 'ink';
const duration = 1.2;

function smooth(t: number) {
  const v = Math.min(1, Math.max(0, t));
  return v * v * (3 - 2 * v);
}

// A short cylindrical counter, seen obliquely. Keep the stamp and bevel on the
// same moving centre so the piece can rock without its engraving sliding off.
function counter(radius: number, nudge: number, contact: number, twist: number) {
  const show = (u: number) => smooth(u / 0.15) * smooth((0.96 - u) / 0.24);
  const rock = (u: number) => {
    const t = Math.max(0, (u - contact) * 12);
    return nudge * Math.sin(t) * Math.exp(-0.52 * t);
  };
  const face = (color: Paint, w: number, h: number, y: number, diamond = false) => ({
    name: 'token', color, glow: 0, dur: duration, alpha: (u: number) => smooth((0.96 - u) / 0.12),
    path: (s: number, u: number): Point => {
      const kick = rock(u);
      const x = w * (2 * s - 1);
      const r = radius * show(u);
      const a = twist * kick;
      return [nudge * 0.55 * smooth((u - contact) / 0.15) + r * (x - y * a), r * (y + a * x + kick * 0.45)];
    },
    width: (u: number) => 2 * h * radius * show(u),
    taper: (s: number) => diamond ? 1 - Math.abs(2 * s - 1) : Math.sqrt(4 * s * (1 - s)),
  });
  return [face('ink', 1.04, 0.76, -0.14), face('secondary', 0.98, 0.68, -0.16),
    face('accent', 1, 0.7, 0.06), face('secondary', 0.8, 0.54, 0.06),
    face('primary', 0.72, 0.47, 0.08), face('core', 0.45, 0.35, 0.09, true),
    face('secondary', 0.2, 0.16, 0.09, true)];
}

function swish(radius: number, width: number, curl: number, reach: number, contact: number, tilt: number, motion: number) {
  const length = (u: number) => smooth(u / 0.18) * smooth((0.88 - u) / 0.27);
  const show = (u: number) => Math.sqrt(length(u));
  const fur = (s: number) => Math.sqrt(1 - Math.max(0, 1 - 10 * s) ** 2)
    * Math.pow(Math.max(0, 1 - s ** 7), 0.48) * (0.72 + 0.37 * Math.sin(s * 2.55));
  // The bend travels from the root to the tip. The last tuft lags as the
  // underside grazes the rim, then the tail springs up clear of the piece.
  const spine = (s: number, u: number): Point => {
    const t = u - contact;
    const swing = motion * (smooth((t + 0.28) / 0.5) - smooth(0.56));
    const bend = motion * smooth(Math.abs(t + (0.82 - s) * 0.18) / 0.31);
    const x = -reach - radius * 0.22 + s * (reach + 0.26 + (swing < 0 ? 1.06 : 1.72) * swing);
    const wave = curl * (1 - 0.48 * smooth(-swing / 0.55));
    const y = radius * 0.47 + width * 0.27 + (1 - s) * tilt + wave * Math.sin(2 * Math.PI * (s + 0.06 - swing * 0.32))
      + s * (1.12 * bend - 0.08);
    return [-reach + (x + reach) * length(u), tilt + (y - tilt) * length(u)];
  };
  const lock = (color: Paint, start: number, end: number, thickness: number, offset = 0) => ({
    name: 'tail', color, glow: 0, dur: duration, alpha: (u: number) => smooth((0.88 - u) / 0.12),
    path: (v: number, u: number): Point => {
      const s = start + v * (end - start);
      const [x, y] = spine(s, u);
      const [nx, ny] = spine(s + 0.001, u);
      const d = offset * width * show(u) * fur(s) / Math.max(0.00001, Math.hypot(nx - x, ny - y));
      return [x - (ny - y) * d, y + (nx - x) * d];
    },
    width: (u: number) => width * thickness * show(u),
    taper: (v: number) => fur(start + v * (end - start)),
  });
  return [lock('secondary', 0, 1, 1.08), lock('primary', 0, 1, 0.84, 0.05),
    lock('secondary', 0.13, 0.21, 1), lock('secondary', 0.35, 0.45, 1),
    lock('secondary', 0.58, 0.68, 1), lock('accent', 0.79, 1, 0.96),
    lock('core', 0.82, 0.985, 0.19, 0.22), lock('accent', 0.24, 0.57, 0.085, 0.32)];
}

export default defineEffect({
  id: 'ambient.tail-brush-token',
  title: 'Tail brushing a game token',
  category: 'ambient',
  use: 'Play at a board piece when a passing striped tail brushes its rim and tips it sideways.',
  find: {
    en: ['tail brushing game token', 'cat tail swishing across a counter', 'pet nudges a board game piece', 'striped tail flick', 'token wobble'],
    zh: ['尾巴扫过棋子', '猫尾巴轻碰游戏代币', '桌游棋子晃动', '条纹尾巴甩动'],
  },
  events: ['hit.light'],
  timing: 'once', duration, extent: 1.82, extentMax: 2.28, center: [-0.53, 0.49],
  kind: 'sweep', objects: ['token'],
  params: {
    radius: { default: 0.66, min: 0.45, max: 0.84, about: 'Radius of the stamped playing piece.' },
    width: { default: 0.5, min: 0.32, max: 0.7, about: 'Thickness of the striped fur.' },
    curl: { default: 0.31, min: 0.14, max: 0.46, about: 'Depth of the bend travelling down the tail.' },
    reach: { default: 1.93, min: 1.55, max: 2.36, about: 'Distance from the root of the tail to the piece.' },
    contact: { default: 0.42, min: 0.34, max: 0.51, about: 'Fraction of the sweep before the tip touches the rim.' },
    nudge: { default: 0.38, min: 0.14, max: 0.6, about: 'How far the piece rocks and slides after contact.' },
    count: { default: 7, min: 3, max: 14, about: 'Number of flecks shaken off the rim.' },
  },
  variants: {
    tabby: { about: 'A broad ginger tail gives a large counter a firm push.', colors: ['#f29943', '#713652', '#ffd778', '#fff3cd'], params: { width: 0.69, nudge: 0.58, radius: 0.8 } },
    whisk: { about: 'A slender tail darts past a small piece in a shower of flecks.', speed: 1.35, params: { width: 0.34, radius: 0.48, count: 13, curl: 0.44 } },
    velvet: { about: 'A slow violet sweep barely grazes the edge of the piece.', speed: 0.78, colors: ['#a68df0', '#492975', '#f69acd'], params: { nudge: 0.16, curl: 0.17, count: 3 } },
  },
  build(fx) {
    const { radius, width, curl, reach, contact, nudge, count } = fx.p as Record<'radius' | 'width' | 'curl' | 'reach' | 'contact' | 'nudge' | 'count', number>;
    const tilt = fx.rand.range(0.34, 0.67);
    const at = duration * contact;
    for (const layer of counter(radius, nudge, contact, fx.rand.range(0.85, 1.3))) fx.ribbon(layer);
    for (const layer of swish(radius, width, curl, reach, contact, tilt, 1)) fx.ribbon(layer);
    fx.sprites({ name: 'flecks', at, sprite: 'spark', count: count * fx.intensity,
      from: { shape: 'point', at: [0.12 * radius, 0.64 * radius] }, dir: 0.65, spread: 1.9,
      life: [0.26, 0.41], speed: [2.6, 4.9], drag: 2.5, gravity: 4, size: [0.052, 0.096], aspect: [1.45, 2.8],
      sizeOver: keys([0, 0.6], [0.16, 1], [1, 0]), color: ['core', 'accent', 'primary'], glow: 0.3 });
    fx.sound('hit', { at, volume: 0.18 });
  },
  reduced(fx) {
    const { radius, width, curl, reach, contact, nudge } = fx.p as Record<'radius' | 'width' | 'curl' | 'reach' | 'contact' | 'nudge', number>;
    for (const layer of counter(radius, nudge * 0.36, contact, 1)) fx.ribbon(layer);
    for (const layer of swish(radius, width, curl, reach, contact, fx.rand.range(0.34, 0.67), 0.28)) fx.ribbon(layer);
    fx.sound('hit', { at: duration * contact, volume: 0.18 });
  },
});
