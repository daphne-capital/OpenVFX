import { clamp01, defineEffect, ease, keys, lerp } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { burst, disc } from '../../shapes/basic.ts';

const duration = 2.6;
const finish = duration - 0.12;
type Control = 'span' | 'tailLift' | 'drawTime' | 'lineWidth' | 'starSize' | 'twinkle' | 'dust';

export default defineEffect({
  id: 'cosmic.dog-constellation',
  title: 'Dog constellation',
  category: 'cosmic',
  use: 'Place at the centre of a star chart when a player discovers a dog among the stars or unlocks a canine companion.',
  find: {
    en: ['constellation dog drawing stars', 'dog constellation', 'stars trace a puppy', 'connect the dots dog', 'celestial hound', 'canine star chart'],
    zh: ['小狗星座', '星星连成狗的轮廓', '星光勾勒小狗', '猎犬星图', '星空犬'],
  },
  events: ['spell.cast', 'levelup', 'spawn'],
  timing: 'once', duration, extent: 2.85, extentMax: 3.95,
  elemental: true, kind: 'glow', objects: [],
  params: {
    span: { default: 4.8, min: 3.4, max: 6.3, about: 'Distance in units from the tail tip to the nose.' },
    tailLift: { default: 1, min: 0.55, max: 1.45, about: 'Height of the raised tail above the rump.' },
    drawTime: { default: 1.08, min: 0.6, max: 1.55, about: 'Seconds for the two trails to meet at the tail.' },
    lineWidth: { default: 0.083, min: 0.052, max: 0.11, about: 'Thickness of the links between stars at the usual span.' },
    starSize: { default: 0.18, min: 0.125, max: 0.22, about: 'Radius of the brightest stars at the usual span.' },
    twinkle: { default: 0.22, min: 0.05, max: 0.44, about: 'How much the stars swell and shrink while the dog holds still.' },
    dust: { default: 28, min: 8, max: 60, about: 'Number of small background stars around the outline.' },
  },
  variants: {
    puppy: { about: 'A small quick puppy with oversized stars and a high tail.', scale: 0.72, params: { tailLift: 1.43, starSize: 0.185, drawTime: 0.65, dust: 12 } },
    atlas: { about: 'Thin, steady lines trace a precise chart without background stars.', parts: { stardust: { off: true } }, params: { lineWidth: 0.059, starSize: 0.13, twinkle: 0.06, drawTime: 1.5 } },
    firefly: { about: 'A golden hound sparkles amid a dense field of warm fireflies.', colors: ['#ffb142', '#df604a', '#fff281'], params: { dust: 60, twinkle: 0.42, tailLift: 0.65, lineWidth: 0.06 } },
  },
  build(fx) {
    const { span, tailLift, drawTime, lineWidth, starSize, twinkle, dust } = fx.p as Record<Control, number>;
    const unit = span / 4.8;
    const energy = Math.sqrt(fx.intensity);
    const calm = !!fx.reduced;
    const flat = fx.look.solid > 0;
    const weight = Math.max(unit, Math.sqrt(unit));
    const line = lineWidth * weight * energy * (fx.look.theme.pixel > 0 ? 1.38 : flat ? 1.22 : 1);
    const trace = calm ? 0 : drawTime;
    const fade = (t: number) => ease.smooth(clamp01((finish - t) / 0.47));

    // Both strokes start at the nose. The longer lower stroke bends around the toes and hock.
    const outline: Vec2[] = [
      [2.4, 1.02], [1.86, 1.1], [1.64, 1.47], [1.05, 1.51], [0.74, 1.23],
      [0.43, 0.58], [-0.57, 0.49], [-1.36, 0.55], [-1.92, 0.55 + 0.49 * tailLift],
      [-2.4, 0.55 + 0.84 * tailLift], [-2.17, 0.32 + 0.39 * tailLift], [-1.58, 0.12],
      [-1.61, -0.46], [-1.85, -0.89], [-1.76, -1.51], [-1.2, -1.51], [-1.28, -1.29],
      [-1.47, -1.21], [-1.39, -0.93], [-0.91, -0.41], [-0.34, -0.53], [0.55, -0.54],
      [0.72, -1.5], [1.31, -1.5], [1.22, -1.28], [1.01, -1.21], [1.05, -0.46],
      [1.32, -0.05], [1.46, 0.52], [2.16, 0.61],
    ];
    const ear: Vec2[] = [outline[3]!, [0.78, 0.84], [1.02, 0.58], [1.31, 0.73], [1.38, 1.36]];
    const collar: Vec2[] = [outline[5]!, outline[27]!];
    const eye: Vec2 = [1.65, 1.12];
    const arrivals = new Map<Vec2, number>();
    const place = ([x, y]: Vec2): Vec2 => [x * unit, y * unit];

    fx.sprites({
      name: 'stardust', sprite: 'mote', count: dust * fx.intensity, emit: 1.54, life: [0.45, 0.76],
      from: { shape: 'box', w: span, h: 3.94 * unit }, size: [0.025 * unit, 0.057 * unit],
      sizeOver: keys([0, 0], [0.25, 0.95], [0.48, 0.5], [0.62, 0.85], [1, 0]),
      color: ['secondary', 'primary', 'accent'], glow: 0.65,
    });

    // Schedule by distance rather than vertex count so the pen does not stall around the paws.
    const stroke = (points: Vec2[], start: number, end: number, detail: boolean) => {
      const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i]![0], y - points[i]![1]));
      const total = lengths.reduce((a, b) => a + b, 0);
      let along = 0;
      lengths.forEach((length, i) => {
        const a = points[i]!;
        const b = points[i + 1]!;
        const at = trace * lerp(start, end, along / total);
        along += length;
        const reach = trace * lerp(start, end, along / total);
        const dur = finish - at;
        arrivals.set(a, Math.min(at, arrivals.get(a) ?? finish));
        arrivals.set(b, Math.min(reach, arrivals.get(b) ?? finish));
        fx.ribbon({
          name: detail ? 'details' : 'outline', at, dur, segments: 2,
          path: s => [unit * lerp(a[0], b[0], s), unit * lerp(a[1], b[1], s)],
          head: calm ? 1 : u => clamp01(u * dur / (reach - at)), taper: () => 1,
          width: u => line * (detail ? 0.85 : 1) * fade(at + dur * u + 0.14) * (calm ? ease.smooth(clamp01(u * dur / 0.3)) : 1),
          color: detail ? 'accent' : ['primary', 'secondary', 'primary'], glow: flat ? 0 : 0.58,
        });
      });
    };
    stroke(outline.slice(0, 10), 0, 1, false);
    stroke([outline[0]!, ...outline.slice(9).reverse()], 0, 1, false);
    stroke(ear, 0.29, 0.52, true);
    stroke([...collar].reverse(), 0.3, 0.46, true);
    arrivals.set(eye, 0.14 * trace);

    // Only the landmarks flare; smaller pinpoints leave room for the ear, eye and paw notches.
    const beacons = new Set([0, 3, 5, 7, 9, 14, 19, 22, 27].map(i => outline[i]!));
    // Keep all the ribbon diamonds together, then lay the eye and flares over them.
    const foreground = (point: Vec2) => Number(beacons.has(point) || point === eye);
    const ordered = [...arrivals].sort(([a], [b]) => foreground(a) - foreground(b));
    for (const [point, at] of ordered) {
      const major = beacons.has(point);
      const dur = finish - at;
      const phase = fx.rand.angle();
      const radius = starSize * weight * energy * (major ? 1.24 : point === eye ? 0.65 : 0.39) * fx.rand.range(0.92, 1.08);
      const size = (u: number) => {
        const t = u * dur;
        const pulse = calm ? 1 : 1 + twinkle * Math.sin(phase + t * 7);
        return radius * pulse * ease.outBack(clamp01(t / 0.16)) * fade(t + at);
      };
      if (major || point === eye) {
        fx.shape(major ? burst : disc, {
          name: major ? 'stars' : 'details', at, dur, pos: place(point),
          size: u => size(u) * (major ? 1.12 : 1.46),
          color: major ? 'accent' : 'primary', color2: 'core', glow: flat ? 0 : 0.85,
          p: major ? { radius: 0.8, spikes: 4, sharp: 1.7, inner: 0.31, jitter: 0 } : { radius: 0.57, hole: -0.1 },
        });
      } else {
        // A diamond in the same batch as the links stays pinned under wind and elemental lift.
        const [x, y] = place(point);
        fx.ribbon({
          name: 'stars', at, dur, segments: 4, color: ['primary', 'core', 'primary'],
          path: (s, u) => [x, y + (2 * s - 1) * size(u) * 1.35],
          width: u => size(u) * 1.95, taper: s => 1 - Math.abs(2 * s - 1), glow: flat ? 0 : 0.85,
        });
      }
    }
    fx.sound('rise', { volume: 0.45 });
    fx.sound('pop', { at: trace, volume: 0.32 });
  },
});
