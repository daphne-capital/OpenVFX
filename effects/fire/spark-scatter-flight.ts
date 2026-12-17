import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';

type Params = 'count' | 'reach' | 'spread' | 'arc' | 'streak' | 'wakes' | 'gravity' | 'embers';

/** Shared builder for full and reduced-motion spark scatter flight. */
function make(fx: Fx<Params>, calm: boolean): void {
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const flatScale = soft ? 1 : 1 / Math.sqrt(Math.max(1, fx.look.chunk));
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;

  const reach = fx.p.reach * k;
  const spread = calm ? Math.min(fx.p.spread, 1.15) : fx.p.spread;
  const arc = fx.p.arc * k;
  const streak = fx.p.streak;
  const grav = calm ? fx.p.gravity * 0.55 : fx.p.gravity;
  const launchDir = Math.atan2(arc * 0.8, Math.max(0.6, reach * 0.72));

  const sparkSizeOver = soft
    ? fall(0.34, ease.out)
    : keys([0, 0.75], [0.16, 1], [0.74, 0.56], [1, 0]);
  const sparkAlphaOver = soft ? fade(0.04, 0.4) : 1;

  // ---- 1. Launch flare: crisp burst and brief light at the origin where the sparks take flight.
  fx.shape(burst, {
    name: 'flare',
    at: 0,
    dur: 0.16,
    pos: [0.04, 0],
    size: soft
      ? ramp(0.36 * k, 0.82 * k, ease.outExpo)
      : (u) => (pixel ? 0.62 : 0.72) * k * keys([0, 0.48], [0.22, 1], [0.58, 0.45], [1, 0])(u),
    rot: fx.rand.angle(),
    color: 'primary',
    color2: 'core',
    alpha: soft ? fall(0.28, ease.out) : 1,
    glow: soft ? 0.98 : 0.3,
    p: { spikes: 7, sharp: 2.2, inner: ramp(0.28, 0.12), jitter: 0.45 },
  });
  fx.light({
    name: 'flare',
    at: 0,
    dur: 0.24,
    pos: [reach * 0.2, arc * 0.2],
    color: 'primary',
    intensity: keys([0, 0.55], [0.18, 1.75], [0.65, 0.6], [1, 0]),
    radius: 3.2 * k,
  });

  // ---- 2. Flight wakes: well-separated curving luminous streaks fanning out in mid-air.
  const wakeCount = Math.round(fx.p.wakes);
  if (wakeCount >= 1) {
    const shown = calm ? Math.max(1, Math.ceil(wakeCount * 0.5)) : wakeCount;
    const baseWidth = (soft ? 0.088 : pixel ? 0.068 : 0.085) * (0.85 + 0.15 * streak) * k;
    for (let i = 0; i < shown; i += 1) {
      const frac = shown === 1 ? 0 : (i / (shown - 1)) * 2 - 1;
      const fanAng = launchDir + frac * spread * 0.34 + fx.rand.range(-0.06, 0.06);
      const len = reach * fx.rand.range(0.8, 1.05);
      const arch = arc * fx.rand.range(0.75, 1.18) + frac * 0.28;
      const dropEnd = grav * 0.036 * len;
      const delay = i * 0.015;
      const dur = calm ? 0.38 : fx.rand.range(0.3, 0.38);
      const cosA = Math.cos(fanAng);
      const sinA = Math.sin(fanAng);
      const palette: readonly Role[] = i % 2 === 0
        ? ['primary', 'secondary', 'core']
        : ['accent', 'secondary', 'core'];

      fx.ribbon({
        name: 'wakes',
        at: delay,
        dur,
        path: (s, u) => {
          const dist = (0.06 + 0.94 * s) * len;
          const x = cosA * dist;
          const y = sinA * dist + Math.sin(s * Math.PI) * arch * 0.45 - s * s * dropEnd * (0.5 + 0.5 * u);
          return [x, y];
        },
        head: ramp(0.1, 1, ease.outCubic),
        tail: ramp(0.04, 1, ease.inCubic),
        width: (u) => baseWidth * keys([0, 0.35], [0.18, 1], [0.72, 0.5], [1, 0])(u),
        taper: (s) => 0.2 + 0.8 * Math.sin(s * Math.PI * 0.85),
        color: palette,
        alpha: soft ? keys([0, 0.9], [0.55, 0.94], [1, 0]) : 1,
        glow: soft ? 0.95 : 0.35,
        segments: 14,
      });
    }
  }

  // ---- 3. Primary flying sparks: bright directional streaks tearing out along the flight trajectory.
  const leadCount = Math.max(4, Math.round(fx.p.count * 0.55 * n));
  const minSpd = reach * (calm ? 1.65 : 2.15);
  const maxSpd = reach * (calm ? 2.5 : 3.35);
  fx.sprites({
    name: 'sparks',
    at: 0,
    emit: calm ? 0.14 : 0.12,
    sprite: 'spark',
    count: leadCount,
    life: calm ? [0.3, 0.46] : [0.28, 0.46],
    from: { shape: 'arc', r: 0.16, a0: launchDir - 0.65, a1: launchDir + 0.65 },
    dir: launchDir,
    spread: spread * 0.68,
    speed: [minSpd, maxSpd],
    drag: 2.05,
    gravity: grav * 0.85,
    size: soft ? [0.068, 0.115] : [0.06 * flatScale, 0.095 * flatScale],
    aspect: pixel ? [1.6 * streak, 2.75 * streak] : [2.5 * streak, 4.6 * streak],
    rot: 'velocity',
    sizeOver: sparkSizeOver,
    alphaOver: sparkAlphaOver,
    color: ['core', 'primary', 'secondary'],
    glow: soft ? 1 : 0.4,
  });

  // ---- 4. Mid-flight scatter: secondary bright sparks peeling wide outward along the flight path.
  const scatterCount = Math.max(5, Math.round(fx.p.count * 0.65 * n));
  const lineStartX = reach * 0.22;
  const lineEndX = reach * 0.8;
  const lineStartY = Math.sin(launchDir) * lineStartX + arc * 0.2;
  const lineEndY = Math.sin(launchDir) * lineEndX + arc * 0.26 - grav * 0.018;
  fx.sprites({
    name: 'scatter',
    at: 0.05,
    emit: calm ? 0.2 : 0.18,
    sprite: 'spark',
    count: scatterCount,
    life: calm ? [0.26, 0.41] : [0.24, 0.41],
    from: { shape: 'line', from: [lineStartX, lineStartY], to: [lineEndX, lineEndY] },
    dir: launchDir * 0.5,
    spread,
    speed: [reach * (calm ? 0.72 : 1.0), reach * (calm ? 1.3 : 1.85)],
    drag: 2.05,
    gravity: grav,
    size: soft ? [0.062, 0.102] : [0.058 * flatScale, 0.09 * flatScale],
    aspect: pixel ? [1.45 * streak, 2.45 * streak] : [2.2 * streak, 4.0 * streak],
    rot: 'velocity',
    sizeOver: sparkSizeOver,
    alphaOver: sparkAlphaOver,
    color: ['core', 'secondary', 'accent'],
    glow: soft ? 1 : 0.35,
  });

  // ---- 5. Mid-flight crackle glints: crisp star flashes popping where sparks split in air.
  const glintCount = Math.max(4, Math.round(fx.p.count * 0.26 * n));
  fx.sprites({
    name: 'glints',
    at: 0.04,
    emit: 0.22,
    sprite: 'flare',
    count: glintCount,
    life: [0.14, 0.28],
    from: { shape: 'line', from: [lineStartX * 0.9, lineStartY], to: [lineEndX * 1.08, lineEndY] },
    dir: launchDir,
    spread: spread * 0.95,
    speed: [0.95, 2.55],
    drag: 2.4,
    gravity: grav * 0.35,
    size: soft ? [0.115, 0.205] : [0.092 * flatScale, 0.155 * flatScale],
    rot: [0, 6.283],
    spin: calm ? [-0.6, 0.6] : [-2.4, 2.4],
    sizeOver: soft ? bump(0.32) : keys([0, 0.25], [0.28, 1], [0.7, 0.6], [1, 0]),
    alphaOver: soft ? fade(0.08, 0.42) : 1,
    color: ['core', 'accent', 'accent'],
    glow: soft ? 0.98 : 0.35,
  });

  // ---- 6. Cooling embers: warm glowing bits drifting and falling gently after the main flight passes.
  if (fx.p.embers >= 1) {
    fx.sprites({
      name: 'embers',
      at: 0.05,
      emit: 0.14,
      sprite: 'mote',
      count: Math.max(2, Math.round(fx.p.embers * n)),
      life: [0.28, 0.44],
      from: { shape: 'line', from: [reach * 0.16, lineStartY * 0.7], to: [reach * 0.9, lineEndY] },
      dir: launchDir * 0.35,
      spread: Math.min(6.28, spread * 1.3),
      speed: [0.7, 2.4],
      drag: 2.0,
      gravity: grav * 0.78,
      wobble: calm ? { amp: 0.04, freq: 1.6 } : { amp: 0.11, freq: 3.4 },
      size: soft ? [0.068, 0.115] : [0.06 * flatScale, 0.096 * flatScale],
      sizeOver: soft ? bump(0.24) : keys([0, 0.45], [0.24, 1], [0.72, 0.55], [1, 0]),
      alphaOver: soft ? fade(0.08, 0.4) : 1,
      color: ['secondary', 'accent', 'primary'],
      glow: soft ? 0.92 : 0.3,
    });
  }

  if (!calm) fx.feel({ shake: 0.08 });
  fx.sound('whoosh', { at: 0, pitch: 1.25, volume: 0.7 });
  fx.sound('sparkle', { at: 0.08, pitch: 1.15, volume: 0.85 });
}

export default defineEffect({
  id: 'fire.spark-scatter-flight',
  title: 'Spark scatter flight',
  category: 'fire',
  use: 'A bright volley of sparks streaks through the air and scatters mid-flight; place at the launch or glancing point along +x.',
  find: {
    en: ['bright sparks scattering in flight', 'flying sparks', 'spark scatter', 'spark flight', 'scattering sparks', 'airborne sparks', 'spark volley'],
    zh: ['飞行火花', '飞溅火星', '空中火花四散', '明亮火花', '火星飞散'],
  },
  events: ['hit.light', 'hit.heavy', 'bullet.impact', 'dash', 'projectile.fire'],
  timing: 'once',
  duration: 0.72,
  center: [1.25, 0.02],
  extent: 1.88,
  extentMax: 3.3,
  elemental: true,
  kind: 'spray',
  objects: [],
  params: {
    count: { default: 28, min: 10, max: 60, about: 'How many bright sparks fly and scatter in the volley.' },
    reach: { default: 2.55, min: 1.2, max: 3.3, about: 'How far forward in units the flight stream carries before scattering out.' },
    spread: { default: 1.65, min: 0.35, max: 2.7, about: 'Angular fan width in radians as sparks scatter outward mid-flight.' },
    arc: { default: 0.45, min: -0.35, max: 1.05, about: 'Upward flight arch in units; negative curves slightly downward.' },
    streak: { default: 1.15, min: 0.55, max: 2.1, about: 'Length-to-width ratio of each flying spark streak.' },
    wakes: { default: 4, min: 0, max: 7, about: 'How many luminous flight wake ribbons streak ahead of the scatter; 0 for none.' },
    gravity: { default: 4.5, min: 1, max: 8.5, about: 'Downward pull in units per second squared as scattering sparks fall.' },
    embers: { default: 14, min: 0, max: 32, about: 'How many glowing embers drift and cool along the flight path; 0 for none.' },
  },
  variants: {
    goldenShower: {
      about: 'A cascading shower of warm golden-amber sparks arcing wide and raining glowing embers.',
      colors: ['#ffe066', '#ff8c1a', '#fff4b8', '#ffffff'],
      params: { count: 44, spread: 2.25, arc: 0.82, gravity: 7.2, embers: 26, wakes: 5 },
    },
    electricZip: {
      about: 'Fast cyan-violet needle sparks darting tight along a flat trajectory with sharp crackling wakes.',
      colors: ['#6cf2ff', '#5b4bff', '#e2ff7a', '#ffffff'],
      params: { reach: 3.1, spread: 0.55, arc: 0.06, streak: 1.95, gravity: 1.4, embers: 4, wakes: 6 },
      jitter: 0.7,
      speed: 1.25,
    },
    crimsonComet: {
      about: 'A heavy crimson-orange flight trail shedding wide fiery sparks and dense lingering embers.',
      colors: ['#ff3b30', '#b80f28', '#ffae42', '#fff1d6'],
      params: { count: 38, reach: 2.8, spread: 1.85, arc: 0.55, streak: 1.5, gravity: 5.5, embers: 28 },
      scale: 1.15,
      speed: 0.85,
    },
    compactBurst: {
      about: 'A tight, snappy scatter of short bright sparks with no ribbon wakes for quick close-range impacts.',
      colors: ['#ff5a1f', '#b31240', '#ffb800', '#fff4cc'],
      scale: 0.92,
      params: { count: 34, reach: 1.55, spread: 1.45, streak: 1.0, embers: 14 },
      parts: { wakes: { off: true } },
    },
    starlightDrift: {
      about: 'Slow, buoyant silver-mint sparks scattering wide and floating high in low gravity with bright twinkles.',
      colors: ['#7dffcf', '#2ca8ff', '#ffe27a', '#ffffff'],
      params: { count: 34, reach: 2.5, spread: 2.45, arc: 0.88, streak: 0.8, gravity: 1.2, embers: 22, wakes: 3 },
      speed: 0.72,
    },
    unwindingGust: {
      about: 'Bright blue-white air streaks unwind in quick succession and peel away at the tips.',
      colors: ['#67d7ff', '#c5f6ff', '#7fffea', '#ffffff'],
      speed: 1.5,
      glow: 1.3,
      params: { count: 14, reach: 2.75, spread: 0.48, arc: 1.05, streak: 2.1, wakes: 5, gravity: 7.8, embers: 0 },
      parts: { flare: { off: true }, sparks: { off: true }, glints: { off: true }, scatter: { size: 0.52 }, wakes: { size: 1.35 } },
    },
    planktonScatter: {
      about: 'Glowing turquoise points scatter through the water and drift apart like disturbed plankton.',
      colors: ['#48fff0', '#099cd6', '#14e3b7', '#70efff'],
      speed: 0.38,
      glow: 1.35,
      params: { count: 18, reach: 2.35, spread: 2.7, arc: 0.48, streak: 0.55, wakes: 0, gravity: 1, embers: 32 },
      parts: { flare: { off: true }, sparks: { off: true }, glints: { off: true }, scatter: { size: 0.7 }, embers: { size: 1.22 } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
