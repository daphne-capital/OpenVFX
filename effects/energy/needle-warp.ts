import { defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { needleLens, sewingNeedle, stitchRim } from '../../shapes/energy-needle-warp.ts';

type Param = 'count' | 'span' | 'lift' | 'gauge' | 'radius' | 'strength' | 'roundness' | 'sweep' | 'scatter';

function sew(fx: Fx<Param>, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const n = Math.round(p.count);
  const flat = fx.look.solid > 0;
  const stride = p.span / (n - 1);
  const step = p.sweep / (n - 1);
  const start = 0.075;
  const run = start + p.sweep + 0.14;
  const seam = -0.38;
  const offsets = Array.from({ length: n }, () => fx.rand.range(-1, 1) * p.scatter);
  const hole = (i: number): Vec2 => [stride * i - p.span / 2, seam + (offsets[i] ?? 0)];
  const progress = (u: number) => Math.max(0, Math.min(n - 1, (u * run - start) / step));
  const rise = (u: number) => {
    const t = u * run;
    if (t < start) return 1 - t / start;
    if (t > run - 0.14) return Math.min(1, (t - run + 0.14) / 0.1);
    return 0.5 - 0.5 * Math.cos(TAU * progress(u));
  };
  const tip = (u: number): Vec2 => {
    if (calm) return [0, seam + 0.12];
    const v = progress(u);
    const i = Math.min(n - 2, Math.floor(v));
    const a = v - i;
    const t = a * a * (3 - 2 * a);
    return [hole(i)[0] + stride * t, hole(i)[1] * (1 - t) + hole(i + 1)[1] * t + p.lift * rise(u) - 0.18];
  };
  const needleSize = (u: number) => 0.78 * k * Math.min(1, (1 - u) * 10, 0.42 + 12 * u);
  const eye = (u: number): Vec2 => {
    const [x, y] = tip(u);
    return [x, y + 1.59 * needleSize(u)];
  };

  for (let i = 0; i < n; i++) {
    const [x, y] = hole(i);
    const at = calm ? start : start + i * step;
    const dur = calm ? 0.82 : 0.36;
    const radius = p.radius * k * fx.rand.range(0.86, 1.08);
    const crest = (u: number) => radius * (calm ? 0.68 + 0.14 * u : 0.18 + 0.82 * ease.outCubic(u));
    const fade = keys([0, 0.55], [0.13, 1], [0.47, 0.94], [0.93, 0], [1, 0]);
    if (!calm) {
      fx.post(needleLens, {
        name: 'ripples', anchored: true, at, dur, alpha: fade, fallback: 'none',
        p: { x, y, radius: crest, aspect: p.roundness, strength: p.strength * k },
      });
    }
    const box = (u: number) => crest(u) / 0.61 * Math.min(1, (1 - u) * 5);
    fx.shape(stitchRim, {
      name: 'ripples', pos: [x, y], at, dur, size: [box, u => box(u) * p.roundness],
      color: i % 2 ? 'accent' : 'primary', color2: 'secondary', color3: 'core', glow: flat ? 0 : 0.44, alpha: fade,
      p: {
        width: u => ((flat ? 0.21 : 0.13) + p.strength * 0.6) * (1 - 0.33 * u),
        angle: fx.rand.angle(), aspect: p.roundness,
      },
    });
    if (i > 0) {
      const [px, py] = hole(i - 1);
      const life = 0.99 - at + i * 0.009;
      fx.ribbon({
        name: 'stitches', at: calm ? at : at - step, dur: calm ? life : life + step, segments: 14,
        head: u => calm ? 1 : Math.min(1, u * (life + step) / step),
        path: (s, u) => {
          const t = 0.085 + 0.83 * s;
          const slack = calm ? 0.04 : 0.65 * p.lift * Math.max(0, 1 - u * (life + step) / (step + 0.12));
          return [px + stride * t, py * (1 - t) + y * t + (0.055 + slack) * Math.sin(Math.PI * s)];
        },
        tail: u => ease.inCubic(Math.max(0, (u - 0.68) / 0.32)),
        width: u => p.gauge * k * Math.min(1, (1 - u) * 9), taper: s => 0.62 + 0.38 * Math.sin(Math.PI * s),
        color: ['secondary', 'primary', 'accent'], glow: 0.35,
      });
    }
    if (i % 2 === 0) fx.sound('hit', { at: start + i * step, pitch: 1.6 + i * 0.04, volume: 0.14 });
  }

  // The working strand pulls up from the latest puncture, then slides through the eye.
  fx.ribbon({
    name: 'thread', dur: run, segments: 18, color: ['primary', 'secondary', 'accent'], glow: 0.26,
    width: u => k * p.gauge * 0.78 * Math.min(1, (1 - u) * 9, u * 12),
    taper: s => 0.72 + 0.28 * Math.sin(s * Math.PI),
    path: (s, u) => {
      const [x, y] = eye(u);
      const v = progress(u);
      const i = Math.min(n - 2, Math.floor(v));
      const feed = ease.inCubic(v - i);
      const hx = calm ? 0 : hole(i)[0] + stride * feed;
      const hy = calm ? seam : hole(i)[1] * (1 - feed) + hole(i + 1)[1] * feed;
      const bow = (calm ? 0.32 : 0.24 + 0.32 * rise(u)) * Math.sin(s * Math.PI);
      return [hx + (x - hx) * s - bow, hy + (y - hy) * s];
    },
  });
  // The free tail streams out behind the eye.
  fx.ribbon({
    name: 'thread', dur: run, segments: 32, color: ['secondary', 'accent', 'primary'], glow: 0.45,
    width: u => k * p.gauge * 0.94 * Math.min(1, (1 - u) * 9), taper: s => 0.32 + 0.68 * Math.sqrt(s),
    path: (s, u) => {
      const [x, y] = eye(u);
      const slack = calm ? 0.38 : rise(u) * 0.26 + 0.26;
      return [x - (1 - s) * (0.74 + slack), y - 0.74 * slack * Math.sin(s * TAU) - (1 - s) * 0.46];
    },
  });
  fx.shape(sewingNeedle, {
    name: 'needle', dur: run, size: [u => needleSize(u) * (flat ? 0.38 : 0.29), needleSize],
    pos: u => [tip(u)[0], tip(u)[1] + 0.93 * needleSize(u)],
    color: 'primary', color2: 'secondary', color3: 'core', glow: flat ? 0 : 0.34,
  });
  fx.sound('whoosh', { at: 0.01, pitch: 1.45, volume: 0.38 });
}

export default defineEffect({
  id: 'energy.needle-warp', title: 'Needle warp', category: 'energy',
  use: 'Center on a magical repair to run a fast needle along the seam and bend the air at every stitch.',
  find: {
    en: ['fast sewing motion air warp', 'rapid needle stitching', 'sewing machine ripples', 'magic thread repair', 'stitch air distortion'],
    zh: ['高速缝纫空气扭曲', '针线缝合', '快速穿针', '缝纫机波纹', '魔法修补'],
  },
  events: ['charge.release'], kind: 'shimmer', objects: ['needle'], needs: ['scene-image'],
  timing: 'once', duration: 1.14, extent: 2.65, extentMax: 3.1, center: [-0.34, 0.25], elemental: true,
  params: {
    count: { default: 6, min: 4, max: 8, about: 'Number of punctures in the seam.' },
    span: { default: 3.1, min: 2.2, max: 3.8, about: 'Distance between the first and last stitch.' },
    lift: { default: 0.72, min: 0.33, max: 0.94, about: 'Needle stroke height and initial slack in each stitch.' },
    gauge: { default: 0.11, min: 0.065, max: 0.17, about: 'Thickness of the thread and the finished stitches.' },
    radius: { default: 0.56, min: 0.32, max: 0.74, about: 'Outer travel of each pressure ring.' },
    strength: { default: 0.16, min: 0.055, max: 0.29, about: 'Refraction distance and thickness of the luminous rim.' },
    roundness: { default: 0.5, min: 0.32, max: 1, about: 'Height relative to width of each air ripple.' },
    sweep: { default: 0.56, min: 0.38, max: 0.65, about: 'Seconds between the first and final puncture.' },
    scatter: { default: 0.055, min: 0, max: 0.68, about: 'Vertical variation of punctures, with 0 for a straight seam.' },
  },
  variants: {
    lightCircles: {
      about: 'Small floating circles of light lens the air in sequence without the needle or thread.',
      parts: { needle: { off: true }, stitches: { off: true }, thread: { off: true } },
      colors: ['#19c9da', '#3257d5', '#a060ed'],
      params: { count: 8, radius: 0.46, roundness: 1, scatter: 0.65, strength: 0.25, sweep: 0.55 },
    },
    basting: {
      about: 'Four long copper stitches pull taut slowly across a wide tear.',
      colors: ['#ff9c50', '#b54348', '#ffe6a1'], speed: 0.72,
      params: { span: 3.8, count: 4, gauge: 0.16, lift: 0.92, radius: 0.72, scatter: 0 },
    },
    overlock: {
      about: 'A fast violet zigzag laces a short ragged edge with fine thread.',
      colors: ['#e148c5', '#693bd3', '#22bbd4'], speed: 1.22,
      params: { count: 8, span: 2.4, scatter: 0.4, lift: 0.41, gauge: 0.098, radius: 0.45, sweep: 0.48 },
    },
  },
  build: fx => sew(fx, false), reduced: fx => sew(fx, true),
});
