import { defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { songNote } from '../../shapes/song-note.ts';

const params = {
  span: { default: 4.4, min: 3.5, max: 5.5, about: 'Length of the floating staff in units.' },
  spacing: { default: 0.202, min: 0.17, max: 0.24, about: 'Distance between neighbouring staff lines.' },
  stroke: { default: 0.073, min: 0.052, max: 0.092, about: 'Thickness of the five ruled lines.' },
  rise: { default: 2.85, min: 1.7, max: 3.65, about: 'Height the phrase floats above its source.' },
  bend: { default: 0.31, min: 0.08, max: 0.47, about: 'Height of the wave travelling down the staff.' },
  count: { default: 4, min: 3, max: 6, about: 'Number of single or beamed symbols following the clef.' },
  size: { default: 0.53, min: 0.4, max: 0.64, about: 'Half-size of a written note before fitting it to the beat.' },
  writing: { default: 0.29, min: 0.15, max: 0.46, about: 'Share of the ascent spent writing out the score.' },
};

const smooth = (v: number) => ease.smooth(Math.max(0, Math.min(1, v)));

// The pen winds out from the G line, crosses the waist and turns down into a hook.
const curls: [number, number][] = [
  [0.14, -1.52], [-0.45, -0.96], [0.15, -0.24], [1.03, -0.42], [1.28, -1.32],
  [0.54, -2.06], [-0.71, -1.95], [-1.32, -1.05], [-1.07, 0.2], [0.27, 1.6],
  [0.83, 2.52], [0.71, 3.45], [0.14, 3.03], [-0.17, 2.02], [0.12, -0.1],
  [0.48, -2.36], [0.32, -3.21], [-0.44, -3.42], [-0.91, -2.98], [-0.67, -2.66],
];

function clef(s: number): [number, number] {
  const t = s * (curls.length - 1);
  const i = Math.min(curls.length - 2, Math.floor(t));
  const v = t - i;
  const a = curls[Math.max(0, i - 1)]!, b = curls[i]!, c = curls[i + 1]!, d = curls[Math.min(curls.length - 1, i + 2)]!;
  const point = (j: 0 | 1) => b[j] + v * (c[j] - a[j] + v * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j] + v * (3 * (b[j] - c[j]) + d[j] - a[j]))) / 2;
  return [point(0), point(1)];
}

function build(fx: Fx<keyof typeof params>) {
  const { span, spacing, stroke, rise, bend, count, size, writing } = fx.p as Record<keyof typeof params, number>;
  const calm = fx.reduced;
  const k = fx.intensity ** 0.23;
  const dur = fx.duration - 0.1;
  const phase = fx.rand.range(-0.85, 0.85);
  const n = Math.round(count);
  const length = span * k;
  const gap = spacing * k;
  const beat = length * 0.72 / (n - 1);
  const height = (s: number, u: number) => {
    const lift = calm ? 0.43 + 0.14 * u : u * (1.24 - 0.24 * u);
    const wave = Math.sin(5.8 * s + phase - (calm ? 0.28 : 3.8) * u);
    return rise * fx.look.gravity * lift + k * ((s - 0.5) * 0.53 + bend * wave);
  };
  const x = (s: number, u: number) => (s - 0.5) * length + 0.5 * fx.look.wind * (u * dur) ** 2;
  const entry = (s: number) => writing * s;
  const exit = (s: number) => 0.69 + 0.3 * s;
  const envelope = (s: number, u: number) => smooth((u - entry(s)) / 0.103) * smooth((exit(s) - u) / 0.141);

  for (let line = -2; line <= 2; line++) {
    const shift = Math.abs(line) * 0.014;
    fx.ribbon({
      name: 'staff', dur, segments: 48,
      path: (s, u) => [x(s, u), height(s, u) + line * gap],
      head: u => Math.min(1, Math.max(0, (u - shift) / writing)),
      tail: u => Math.min(1, Math.max(0, (u - 0.68 + shift) / 0.32)),
      width: u => stroke * k * (1 + 0.22 * fx.look.solid) * smooth(u / 0.08) * smooth((1 - u) / 0.12),
      taper: s => 0.45 + 0.55 * smooth(Math.min(s, 1 - s) / 0.09),
      color: line % 2 ? ['secondary', 'primary', 'secondary'] : ['primary', 'secondary', 'primary'], glow: 0.28,
    });
  }

  const start = 0.113;
  fx.ribbon({
    name: 'clef', dur, segments: 86, color: fx.look.solid > 0 ? 'accent' : ['accent', 'core', 'accent'], glow: 0.35,
    path: (s, u) => {
      const [dx, dy] = clef(s);
      const unit = gap * envelope(start, u);
      return [x(start, u) + dx * unit, height(start, u) + dy * unit];
    },
    width: u => gap * (0.67 + 0.13 * fx.look.solid) * envelope(start, u),
    taper: s => 0.52 + 0.45 * Math.sin(4 * Math.PI * s + 0.45) ** 2 + 0.55 * smooth((s - 0.93) / 0.07),
  });

  const pitches = [-1, 0.5, -0.5, 1, 0, -1.5];
  for (let i = 0; i < n; i++) {
    const s = 0.248 + 0.68 * i / (n - 1);
    const pair = i % 3 === 1;
    const pitch = pitches[i]! + (fx.rand.next() > 0.5 ? 0.5 : 0);
    const radius = Math.min(size * k * (pair ? 1.04 : 0.94), beat * 0.56);
    const noteSize = (u: number) => radius * envelope(s, u);
    fx.shape(songNote, {
      name: pair ? 'beams' : 'notes', dur,
      pos: u => {
        const r = noteSize(u);
        return [x(s, u) + r * (pair ? 0.09 : 0.2), height(s, u) + gap * pitch + r * (pair ? 0.44 : 0.54)];
      },
      size: noteSize,
      color: 'accent', color2: pair || fx.look.solid > 0 ? 'accent' : 'core', color3: 'core',
      glow: 0.3, p: { pair: pair ? 1 : 0, weight: pair ? 0.91 : 1.04 },
    });
  }
  fx.sound('sparkle', { at: entry(0.25) * dur, pitch: 0.83, volume: 0.28 });
  fx.sound('sparkle', { at: entry(0.91) * dur, pitch: 1.24, volume: 0.22 });
}

export default defineEffect({
  id: 'ambient.rising-music-staff', title: 'Rising music staff', category: 'ambient',
  use: 'Play at a singer or instrument to send a rippling five-line staff and its melody into the air.',
  find: {
    en: ['floating music lines rising up', 'wavy musical staff', 'sheet music drifting upwards', 'treble clef and notes', 'floating stave', 'song ribbon'],
    zh: ['五线谱上飘', '飘动的乐谱', '音符和高音谱号', '波浪形五线谱', '旋律向上飘'],
  },
  events: ['spell.cast', 'victory'], timing: 'once', duration: 2.7,
  center: [0, 1.55], extent: 2.55, extentMax: 3.6, kind: 'glyph', objects: [], params,
  variants: {
    serenade: { about: 'A slow lilac serenade with three broad notes and a shallow wave.', speed: 0.74, colors: ['#b081fa', '#7662cd', '#f3afff'], params: { count: 3, bend: 0.13, rise: 2, size: 0.62 } },
    flourish: { about: 'A quick golden run of six notes climbs a wide curling staff.', speed: 1.27, colors: ['#ffb442', '#e86b30', '#ffe780'], params: { span: 5.45, count: 6, bend: 0.46, writing: 0.18, rise: 3.55 } },
    manuscript: { about: 'A compact ink-blue score writes itself slowly over a page.', colors: ['#407ab0', '#24478a', '#1296a4'], params: { span: 3.55, stroke: 0.057, spacing: 0.19, writing: 0.45, bend: 0.08, rise: 1.75 } },
  },
  build, reduced: build,
});
