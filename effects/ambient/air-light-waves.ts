import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { draftLens } from '../../shapes/air-light-waves.ts';

type Controls = 'reach' | 'spread' | 'curl' | 'waves' | 'threads' | 'width' | 'pace' | 'frame';

function draft(fx: Fx<Controls>, calm: boolean) {
  const k = Math.sqrt(fx.intensity);
  const { reach, spread, curl, waves, threads, width, pace, frame } = fx.p;
  const n = Math.round(threads);
  const seed = fx.rand.next();
  const phase = (u: number) => seed + (calm ? 0 : u * Math.round(pace));
  const close = {
    size: keys([0, 1], [0.35, 0.68], [0.61, 0.34], [0.67, 0]),
    alpha: keys([0, 1], [0.42, 1], [0.67, 0]),
  };
  const flat = fx.look.solid > 0;

  if (!calm) {
    fx.post(draftLens, {
      name: 'air', anchored: true, fallback: 'none',
      p: { reach: reach * k, spread: spread * k, curl: curl * k, waves, phase, strength: 0.24 * curl * k },
    });
  }

  // A tall opening at the source, viewed obliquely from the receiving side.
  const left = -reach * k;
  const h = (spread + curl + 0.16) * k;
  const jamb = 0.52 * h;
  const bottom: Vec2 = [left, -h], top: Vec2 = [left, h];
  const farTop: Vec2 = [left + jamb, h * 0.87], farBottom: Vec2 = [left + jamb, -h * 0.87];
  for (const [a, b] of [[bottom, top], [top, farTop], [farTop, farBottom], [farBottom, bottom]] as const) {
    fx.ribbon({
      name: 'doorway', close, segments: 4, taper: () => 1,
      width: u => frame * k * (1 + 0.17 * Math.cos(TAU * phase(u))),
      alpha: u => flat ? 1 : 0.84 + 0.16 * Math.sin(TAU * phase(u)),
      path: s => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s],
      color: ['secondary', 'primary', 'secondary'], glow: 0.18,
    });
  }

  for (let i = 0; i < n; i++) {
    const lane = 2 * i / (n - 1) - 1;
    const offset = fx.rand.next() * 0.1;
    const path = (s: number, u: number): Vec2 => {
      const angle = TAU * (s * waves - phase(u) + offset - lane * 0.13);
      const drift = calm ? 0 : 0.24 * Math.sin(TAU * u + 2 * lane);
      const bend = curl * (Math.sin(angle + drift) + 0.22 * Math.sin(2 * angle + lane));
      return [reach * k * (2 * s - 1), k * (lane * spread * (0.64 + 0.36 * s) + bend)];
    };
    const weight = width * k * (1 - Math.abs(lane) * 0.32);
    const taper = (s: number) => Math.pow(Math.sin(Math.PI * s), 0.68) * (1 + frame * 6 * (1 - s) ** 4);
    fx.ribbon({
      name: 'reflections', close, segments: 24,
      path: (s, u) => {
        const [x, y] = path(s, u);
        return [x, y - weight * (0.65 + 0.25 * Math.cos(TAU * (waves * s - phase(u))))];
      },
      width: weight * (flat ? 0.47 : 0.86), taper,
      color: 'secondary', alpha: flat ? 1 : 0.44, glow: 0.32,
    });
    fx.ribbon({
      name: 'air', path, taper, close, segments: 28,
      color: ['secondary', i % 2 ? 'primary' : 'accent', 'secondary'],
      width: weight, alpha: flat ? 1 : 0.82, glow: 0.48,
    });
    // Catch the moving light on a short section of each sheet of air.
    const head = (u: number) => (phase(u) + (i * 0.37)) % 1;
    fx.ribbon({
      name: 'crests', close, segments: 10,
      path: (s, u) => path(0.28 * s + 0.72 * head(u), u),
      width: u => 0.52 * weight * Math.sin(Math.PI * head(u)),
      taper, color: ['primary', 'core', 'accent'], glow: 0.8,
    });
  }
  fx.sound('whoosh', { volume: 0.12, loop: true });
}

export default defineEffect({
  id: 'ambient.air-light-waves',
  title: 'Light rippling in a breeze',
  category: 'ambient',
  use: 'Centre on a patch of sunlit air to send gentle ripples of light to the right.',
  find: {
    en: ['gentle air waves rippling light', 'soft breeze bending light', 'shimmering draft', 'wind ripples'],
    zh: ['微风中的光波', '空气涟漪', '光线随风荡漾'],
  },
  events: [],
  timing: 'loop',
  duration: 4,
  release: 0.55,
  extent: 2.35,
  extentMax: 3.2,
  kind: 'shimmer',
  objects: ['doorway'],
  needs: ['scene-image'],
  params: {
    reach: { default: 2.2, min: 1.7, max: 3, about: 'Half the distance the breeze travels.' },
    spread: { default: 0.93, min: 0.58, max: 1.48, about: 'Half the height of the fan of air.' },
    curl: { default: 0.26, min: 0.12, max: 0.46, about: 'Height of the undulations and strength of the lens.' },
    waves: { default: 1.45, min: 0.8, max: 2.4, about: 'Number of undulations across the breeze.' },
    threads: { default: 5, min: 3, max: 7, about: 'Number of flowing strands, rounded to the nearest integer.' },
    width: { default: 0.16, min: 0.11, max: 0.22, about: 'Thickness of the central light band.' },
    pace: { default: 2, min: 1, max: 3, about: 'Wave cycles in four seconds, rounded to whole cycles.' },
    frame: { default: 0, min: 0, max: 0.16, about: 'Thickness of the doorway at the source, 0 for none.' },
  },
  variants: {
    doorway: {
      about: 'A cool draft ripples out of a tall doorway on the left.',
      colors: ['#67c8ff', '#4766bc', '#a6ffea'], params: { frame: 0.12, spread: 1.32, curl: 0.18, waves: 1.9 },
    },
    daybreak: {
      about: 'Three long strands of honey light drift past in a faint breeze.',
      colors: ['#ffc461', '#dc7351', '#fff1a8'], params: { threads: 3, pace: 1, waves: 0.9, width: 0.16 },
    },
    crosswind: {
      about: 'A quick gust makes tight violet folds in the air.',
      colors: ['#ae90ff', '#614ebe', '#ff9fdf'], params: { threads: 7, curl: 0.39, pace: 3, spread: 1.3, waves: 2.2 },
    },
    lamplight: {
      about: 'Warm amber lamp light bends through shimmering ripples of air.',
      colors: ['#ffcf6e', '#c96b1f', '#fff3c4'], glow: 1.25,
      params: { curl: 0.44, waves: 2.2, threads: 6, width: 0.14, pace: 3, spread: 1.15, reach: 2.0, frame: 0 },
      parts: { doorway: false },
    },
  },
  build: fx => draft(fx, false),
  reduced: fx => draft(fx, true),
});
