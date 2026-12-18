import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { speedEdgeTint, speedStreaks } from '../../shapes/speed-lines.ts';

type Params = 'density' | 'direction' | 'clearRadius' | 'speed' | 'streakLength' | 'thickness' | 'edgeTint';

// Two seconds: exact whole number of drawings in every stepped theme (30 at 15 fps toon, 24 at 12 fps pixel)
// and keeps each lane's streak cadence strictly under 2.5 Hz (WCAG flash-safe on light and dark scenes alike).
const PERIOD = 2;
// Seconds after stop() while the fine streaks drop out first and the main streaks thin away.
const RELEASE = 0.45;

function make(fx: Fx<Params>, calm: boolean): void {
  const mode = fx.p.direction >= 0.5 ? 1 : 0;
  const density = fx.p.density;
  const clear = fx.p.clearRadius;
  const baseLen = fx.p.streakLength;
  const px = fx.look.theme.pixel;
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const baseWidth = 0.013 * fx.p.thickness * (flat ? Math.min(chunk, 1.45) : 1);

  // Live reactive speed input (`handle.set('speed', n)`), defaulting to the `speed` parameter.
  const liveSpeed = (): number => Math.max(0.15, Math.min(3, fx.input('speed', fx.p.speed) * Math.sqrt(fx.intensity)));
  // More streaks appear and each stretches longer as the live speed rises.
  const mainFill = (): number => Math.min(1, (0.5 + 0.42 * liveSpeed()) * (calm ? 0.55 : 1));
  const fineFill = (): number => Math.min(1, Math.max(0, 0.3 + 0.48 * liveSpeed()) * (calm ? 0.42 : 1));
  const streakLen = (mult: number) => (): number => Math.min(1.35, baseLen * mult * (0.58 + 0.48 * liveSpeed()));
  // Slight blur tint around the screen edges rises smoothly with high speed.
  const tintStrength = (): number => fx.p.edgeTint * Math.min(1.5, Math.max(0.15, (liveSpeed() - 0.15) * 0.9));

  // 1. Slight directional blur tint at the screen edges at high speed, leaving the centre clear.
  fx.post(speedEdgeTint, {
    name: 'edgeTint', anchored: true, color: 'secondary', color2: 'primary',
    alpha: 1,
    p: { clear, strength: tintStrength, mode, cycles: calm ? 0 : 2 },
    close: { alpha: keys([0, 1], [0.7, 0]) },
  });

  // 2. Secondary finer streaks: add extra speed rush at higher speeds and thin out first on stop().
  fx.post(speedStreaks, {
    name: 'fineStreaks', anchored: true, color: 'accent', color2: 'core',
    alpha: flat ? 0.92 : 0.72,
    p: {
      density: Math.round(density * 0.85),
      mode,
      clear: Math.min(0.98, clear + 0.06),
      length: streakLen(0.82),
      width: baseWidth * 0.65,
      fill: fineFill,
      cycles: calm ? 0 : 5,
      layer: 1,
      px,
    },
    close: { alpha: keys([0, 1], [0.52, 0]) },
  });

  // 3. Main speed streaks rushing outward from the centre (or sideways) around the clear middle.
  fx.post(speedStreaks, {
    name: 'streaks', anchored: true, color: 'primary', color2: 'core', color3: 'accent',
    alpha: flat ? 0.96 : 0.88,
    p: {
      density: Math.round(density),
      mode,
      clear,
      length: streakLen(1),
      width: baseWidth,
      fill: mainFill,
      cycles: calm ? 0 : 4,
      layer: 0,
      px,
    },
    close: { alpha: keys([0, 1], [0.85, 0]) },
  });

  // Steady rushing-air loop while moving fast, softening out on stop.
  fx.sound('rain', { loop: true, volume: 0.24, pitch: 1.55 });
  fx.sound('whoosh', { when: 'stop', volume: 0.3, pitch: 0.85 });
}

export default defineEffect({
  id: 'screen.speed-lines',
  title: 'Speed lines',
  category: 'screen',
  kind: 'sweep',
  objects: [],
  use: 'Show great speed across the whole view: thin motion streaks rush past the screen edges while the middle stays clear, scaling live with a "speed" input.',
  find: {
    en: ['speed lines', 'motion lines', 'anime speed', 'dash screen', 'sprint overlay', 'turbo lines', 'rush lines', 'fast motion'],
    zh: ['速度线', '疾跑特效', '加速线', '冲刺线条', '全屏速度线', '动感线条'],
  },
  events: ['buff.speed'],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.12,
  extent: 4,
  elemental: true,
  params: {
    density: { default: 46, min: 16, max: 84, about: 'Number of streak lanes around the screen edges; higher packs more motion lines.' },
    direction: { default: 0, min: 0, max: 1, about: 'Direction mode: 0 rushes radially outward from the centre, 1 streams sideways across the edges.' },
    clearRadius: { default: 0.6, min: 0.28, max: 0.92, about: 'Radius of the clear middle area where no streaks intrude, as a share of half the screen height.' },
    speed: {
      default: 1, min: 0.25, max: 2,
      about: 'Baseline speed level (also driven live with handle.set("speed", n)): higher adds more, longer streaks and stronger edge tint.',
    },
    streakLength: { default: 0.54, min: 0.2, max: 0.9, about: 'Length of each rushing streak, as a share of half the screen height.' },
    thickness: { default: 1, min: 0.45, max: 2.2, about: 'Line thickness of the speed streaks: 0.45 is razor-thin needles, 2.2 is bold comic strokes.' },
    edgeTint: { default: 0.32, min: 0, max: 0.75, about: 'Strength of the slight motion-blur tint around the screen edges at high speed; 0 turns it off.' },
  },
  variants: {
    turbo: {
      about: 'Full-throttle overdrive: dense, long electric-cyan streaks and a vivid edge blur tint for boost pads or nitro.',
      colors: ['#2ef2ff', '#1a3bff', '#ffffff'],
      params: { density: 76, speed: 1.85, streakLength: 0.75, clearRadius: 0.5, edgeTint: 0.58 },
    },
    sideScroll: {
      about: 'Side-scrolling sprint: bold horizontal speed lines streaming sideways across the top and bottom edges.',
      params: { direction: 1, density: 40, streakLength: 0.65, thickness: 1.4, clearRadius: 0.58 },
    },
    anime: {
      about: 'High-contrast manga dash: crisp, thick white streaks with no edge blur tint.',
      colors: ['#ffffff', '#22283a', '#e6eeff'],
      params: { density: 64, thickness: 1.9, clearRadius: 0.56, edgeTint: 0 },
      parts: { edgeTint: { off: true } },
    },
    subtle: {
      about: 'A light running breeze: sparse, slender streaks hugging only the far corners with a wide clear centre.',
      params: { density: 34, speed: 0.8, clearRadius: 0.7, thickness: 0.92, edgeTint: 0.26 },
      volume: 0.45,
    },
    crimsonRush: {
      about: 'A furious red charge: tight clear centre, thick fiery streaks and a deep crimson edge tint.',
      colors: ['#ff3b30', '#6e0b14', '#ffe066'],
      params: { density: 68, speed: 1.6, clearRadius: 0.44, thickness: 1.5, edgeTint: 0.55 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
