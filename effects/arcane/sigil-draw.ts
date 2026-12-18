import { defineEffect, fall } from '../../core/index.ts';

type Point = [number, number];
type Path = (s: number) => Point;
const turn = Math.PI * 2;
const clamp = (n: number) => Math.max(0, Math.min(1, n));

function stroke(...points: Point[]): Path {
  return s => {
    const t = clamp(s) * (points.length - 1);
    const i = Math.min(Math.floor(t), points.length - 2);
    const [x, y] = points[i]!;
    const [a, b] = points[i + 1]!;
    return [x + (a - x) * (t - i), y + (b - y) * (t - i)];
  };
}

// The two shoulders meet the stem at the foot of the hollow lozenge.
function lettering(span: number, bow: number, gap: number) {
  const diamond = stroke([0, 0.78], [span, 0.42], [0, 0.06], [-span, 0.42], [0, 0.78]);
  const stem = stroke([0, 0.06], [-0.24, -0.25], [0.22, -0.25], [-0.08, -0.71]);
  const wings: Path = s => [1.42 * s - 0.71, 0.06 + bow * (2 * s - 1) ** 2];
  const fork = stroke([-0.52, -0.15], [-0.52, -0.41], [-0.08, -0.71], [0.52, -0.31], [0.52, -0.05]);
  const seal: Path = s => {
    const angle = gap + s * (turn - 2 * gap);
    return [Math.sin(angle), -Math.cos(angle)];
  };
  return { diamond, stem, wings, fork, seal };
}

export default defineEffect({
  id: 'arcane.sigil-draw', title: 'Sigil draw', category: 'arcane', kind: 'glyph', objects: [],
  use: 'Place at the centre of a spell inscription to write a luminous glyph stroke by stroke and seal it with a sweeping arc.',
  find: {
    en: ['glyph and sigil draw', 'write a rune stroke by stroke', 'magic symbol tracing', 'self drawing seal', 'glowing pen tip', 'spell inscription'],
    zh: ['逐笔绘制符文', '魔法符印描画', '发光笔迹', '自动书写咒印', '符文刻画'],
  },
  events: ['spell.cast'], timing: 'once', duration: 2, elemental: true,
  extent: 1.85, extentMax: 2.55,
  params: {
    radius: { default: 1.35, min: 0.9, max: 1.85, about: 'Radius of the enclosing pen stroke.' },
    width: { default: 0.095, min: 0.06, max: 0.145, about: 'Weight of the writing relative to the seal.' },
    span: { default: 0.29, min: 0.17, max: 0.42, about: 'Half width of the hollow diamond at the crown.' },
    bow: { default: 0.32, min: 0.08, max: 0.52, about: 'How far the curved arms reach upward.' },
    gap: { default: 0.31, min: 0.1, max: 0.87, about: 'Half angle of the opening below the stem in radians.' },
    writeTime: { default: 1.22, min: 0.86, max: 1.46, about: 'Seconds the pen spends writing before the seal locks.' },
    count: { default: 8, min: 4, max: 14, about: 'Number of small diamond cuts around the seal.' },
    tip: { default: 0.14, min: 0.075, max: 0.22, about: 'Reach of the bright nib as it crosses the inscription.' },
  },
  variants: {
    bloodOath: { about: 'A thick crimson blood oath with a broad crown and a broken lower arc.', colors: ['#ff4759', '#991743', '#ffbc64'], params: { width: 0.135, span: 0.41, gap: 0.8, count: 5 } },
    frostScript: { about: 'Fine ice blue writing with tall swept arms and a fringe of crystal cuts.', colors: ['#65eaff', '#4976fa', '#d4fcff'], params: { width: 0.062, bow: 0.51, count: 14, writeTime: 1.44 } },
    quickCharm: { about: 'A compact golden charm signed in a hurry with a short bright nib.', colors: ['#ffda57', '#ec7731', '#fff7bb'], params: { radius: 0.94, writeTime: 0.89, span: 0.2, bow: 0.14, count: 4 }, speed: 1.25 },
  },
  build(fx) {
    const { radius, width, span, bow, gap, writeTime, count, tip } = fx.p as Record<'radius' | 'width' | 'span' | 'bow' | 'gap' | 'writeTime' | 'count' | 'tip', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const { diamond, stem, wings, fork, seal } = lettering(span, bow, gap);
    const weight = r * width;
    const draw = (name: string, line: Path, start: number, end: number, thickness: number, color: 'primary' | 'secondary' | 'accent') => {
      const at = start * writeTime;
      const dur = 1.92 - at;
      const travel = (end - start) * writeTime;
      const path: Path = s => {
        const [x, y] = line(s);
        return [r * x, r * y];
      };
      const head = (u: number) => clamp(u * dur / travel);
      const out = (u: number) => clamp((at + u * dur - 1.51 - start * 0.12) / 0.28);
      fx.ribbon({ name, at, dur, path, head, tail: u => 1 - (1 - out(u)) ** 2,
        width: u => weight * thickness * (1 - out(u) ** 3), color, glow: 0.55,
        taper: s => 0.76 + 0.24 * Math.sin(Math.PI * s) });
      // A short calligraphic highlight traces the wet edge, then catches the pen.
      fx.ribbon({ name: 'nib', at, dur: travel, path, head: u => u, tail: u => Math.max(0, u - 0.14),
        width: u => weight * thickness * 0.56 * Math.sin(Math.PI * u) ** 0.35, color: 'core', glow: 1 });
      for (const axis of [0, 1]) {
        fx.ribbon({ name: 'nib', at, dur: travel, color: axis ? 'core' : 'accent', glow: 1,
          path: (s, u) => {
            const [x, y] = path(u);
            const d = (2 * s - 1) * tip * r * Math.sin(Math.PI * u) ** 0.4;
            return [x + (axis ? 0 : d), y + (axis ? d * 1.45 : 0)];
          }, width: u => r * tip * 0.64 * Math.sin(Math.PI * u), taper: s => 1 - Math.abs(2 * s - 1) });
      }
    };
    draw('crown', diamond, 0, 0.25, 1.05, 'primary');
    draw('stem', stem, 0.25, 0.38, 1.08, 'primary');
    draw('arms', wings, 0.38, 0.55, 0.9, 'accent');
    draw('arms', fork, 0.55, 0.67, 0.84, 'accent');
    draw('seal', seal, 0.67, 1, 0.67, 'secondary');

    // Pair adjacent cuts on a single band. The return between them has zero width.
    const n = Math.round(count);
    for (let i = 0; i < n; i += 2) {
      const first = (i + 0.5) / n;
      const last = Math.min(i + 1.5, n - 0.5) / n;
      const at = writeTime * (0.67 + 0.33 * first);
      const dur = 1.9 - at;
      const cut = (s: number, t: number, size: number): Point => {
        const [x, y] = seal(s);
        const d = r * (1.14 + (2 * t - 1) * size);
        return [x * d, y * d];
      };
      fx.ribbon({ name: 'cuts', at, dur, color: ['primary', 'accent'], glow: 0.75,
        path: t => {
          if (t <= 0.375) return cut(first, t / 0.375, 0.116);
          if (t >= 0.625) return cut(last, (t - 0.625) / 0.375, 0.078);
          const [x, y] = cut(first, 1, 0.116);
          const [a, b] = cut(last, 0, 0.078);
          return [x + (a - x) * (t - 0.375) * 4, y + (b - y) * (t - 0.375) * 4];
        },
        head: u => first === last ? 0.375 : 0.375 + 0.625 * clamp(u * dur * n / (writeTime * 0.33)),
        width: u => r * 0.12 * Math.min(1, u * 8, (1 - u) * 3),
        taper: t => Math.max(0, 1 - Math.abs(t - 0.1875) / 0.1875, 0.68 * (1 - Math.abs(t - 0.8125) / 0.1875)) });
    }
    fx.sprites({ name: 'sparks', sprite: 'mote', at: writeTime * 0.46, count: Math.round(n * fx.intensity),
      from: { shape: 'ring', r: r * 0.065 }, speed: [0.7 * r, 1.9 * r], drag: 3, life: [0.24, 0.54],
      size: [0.026 * r, 0.052 * r], sizeOver: fall(0.2), color: ['core', 'accent', 'primary'], glow: 0.8 });
    fx.sprites({ name: 'sparks', sprite: 'spark', at: writeTime, count: Math.round(n * fx.intensity),
      from: { shape: 'ring', r: r * 0.92 }, speed: [0.4 * r, 1.05 * r], drag: 3, life: [0.16, 0.36],
      size: [0.035 * r, 0.061 * r], aspect: [1.5, 2.6], sizeOver: fall(0.2), color: ['core', 'accent', 'primary'], glow: 0.9 });
    fx.sound('hit', { at: writeTime });
  },
  reduced(fx) {
    const { radius, width, span, bow, gap, writeTime } = fx.p as Record<'radius' | 'width' | 'span' | 'bow' | 'gap' | 'writeTime', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const lines = lettering(span, bow, gap);
    for (const [name, path, color, at] of [
      ['crown', lines.diamond, 'primary', 0], ['stem', lines.stem, 'primary', 0.12],
      ['arms', lines.wings, 'accent', 0.24], ['arms', lines.fork, 'accent', 0.34], ['seal', lines.seal, 'secondary', 0.48],
    ] as const) {
      fx.ribbon({ name, at, dur: 1.88 - at, color, glow: 0.35, path: s => {
        const [x, y] = path(s);
        return [x * r, y * r];
      }, width: u => width * r * Math.min(1, 6 * u, 4 * (1 - u)) });
    }
    fx.sound('hit', { at: writeTime });
  },
});
