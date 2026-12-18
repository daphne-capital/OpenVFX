import { defineEffect, ease, fall } from '../../core/index.ts';

// Successively shorter flights keep the horizontal speed constant. The square
// of each flight's duration sets the height, so the bends share one curvature.
function arch(t: number, height: number, decay: number) {
  const total = 1 + decay + decay * decay;
  let x = t * total;
  let span = 1;
  for (let i = 0; i < 2 && x > span; i++) {
    x -= span;
    span *= decay;
  }
  return 4 * height * x * (span - x);
}

export default defineEffect({
  id: 'trail.asphalt-bounce',
  title: 'Fading bounce trail on asphalt',
  category: 'trail',
  use: 'Place at the first pavement contact to trace three diminishing skips to the right, with a scuff at each landing.',
  find: {
    en: ['fading bounce trail on asphalt', 'bouncing ball afterimage', 'skipping ricochet path', 'pavement impact streak', 'diminishing rebound arcs'],
    zh: ['沥青路面弹跳残影', '弹跳轨迹渐隐', '小球连续反弹', '落地擦痕'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 1.6,
  extent: 2.85, center: [2.25, 0.62], extentMax: 3.85,
  kind: 'trail', objects: [],
  params: {
    reach: { default: 4.5, min: 3.1, max: 5.5, about: 'Distance along the asphalt from launch to final contact.' },
    height: { default: 1.65, min: 0.85, max: 2.45, about: 'Height of the first rebound above the road.' },
    decay: { default: 0.7, min: 0.54, max: 0.86, about: 'Fraction of travel retained with each successive skip.' },
    width: { default: 0.215, min: 0.12, max: 0.29, about: 'Thickness of the fresh end of the streak.' },
    linger: { default: 0.67, min: 0.36, max: 0.96, about: 'Fraction of the flight visible in the fading wake.' },
    scuff: { default: 0.44, min: 0.24, max: 0.62, about: 'Length of the rubbed marks left on the asphalt.' },
    grit: { default: 7, min: 3, max: 13, about: 'Chips of loose aggregate kicked up at each contact.' },
  },
  variants: {
    skimmer: { about: 'Low, fast skips leave broad amber streaks and long scrapes.', speed: 1.28, colors: ['#ff9027', '#ba4521', '#ffe18a'], params: { height: 0.95, linger: 0.65, width: 0.26, scuff: 0.61 } },
    rubber: { about: 'A springy high rebound keeps its energy over all three hops.', colors: ['#42df9a', '#137ba1', '#ceff72'], params: { height: 2.36, decay: 0.85, width: 0.22 }, speed: 0.82 },
    chalk: { about: 'A broad chalk line hangs in the air above a shower of road grit.', colors: ['#ffe3bc', '#926f9e', '#f78b75'], params: { width: 0.25, linger: 0.94, grit: 13, reach: 3.6 } },
  },
  build(fx) {
    const { reach, height, decay, width, linger, scuff, grit } = fx.p;
    const flight = 1.03;
    const life = flight + 0.44;
    const weight = width * Math.sqrt(fx.intensity);
    const total = 1 + decay + decay * decay;
    const flat = fx.look.solid > 0;
    const head = (u: number) => Math.min(1, u * life / flight);
    const tail = (u: number) => Math.max(0, head(u) - linger * Math.min(1, (1 - u) * life / 0.44));
    const point = (s: number, u: number) => tail(u) + (head(u) - tail(u)) * s;
    const fade = (u: number) => Math.min(1, (1 - u) * life / 0.44);

    // Scratches spread ahead of the impact, with two broken edges on the road.
    for (let i = 0; i <= 3; i++) {
      const contact = i === 0 ? 0 : i === 1 ? 1 / total : i === 2 ? (1 + decay) / total : 1;
      const x = contact * reach;
      const at = contact * flight;
      const energy = 1 - 0.14 * i;
      const mark = scuff * (1 - 0.075 * i);
      for (let j = -1; j <= 1; j++) {
        const len = mark * (j === 0 ? 1.95 : 1.08);
        fx.ribbon({
          name: 'scuffs', at, dur: 0.46, space: 'ground', segments: 10,
          path: (s, u) => [x + (s - 0.42 + j * 0.16) * len * (0.65 + 0.35 * ease.outCubic(u)), j * mark * 0.23 + mark * 0.06 * (s - 0.5) - 0.045],
          width: u => mark * (j === 0 ? 0.35 : 0.145) * (1 - u * u),
          taper: s => Math.sqrt(Math.sin(Math.PI * s)), color: j === 0 ? 'secondary' : 'accent',
          alpha: flat ? 1 : fall(0.26),
        });
      }
      fx.sprites({
        name: 'grit', at, from: { shape: 'line', from: [x - mark * 0.48, 0], to: [x + mark * 0.56, 0] },
        sprite: 'shard', count: grit * energy * fx.intensity,
        life: [0.17, 0.31], dir: 1.36, spread: 2.28, speed: [1.6 * energy, 3.8 * energy],
        gravity: 13, drag: 3, size: [0.05, 0.089], aspect: [1.1, 2.3], sizeOver: u => 1 - u * u,
        color: ['accent', 'primary', 'secondary'],
      });
      fx.sound('hit', { at, volume: 0.42 * energy, pitch: 1 + 0.14 * i });
    }

    // The stripe narrows faster than the wake, leaving a dark rim near the tail.
    fx.ribbon({
      name: 'wake', dur: life, segments: 72,
      path: (s, u) => {
        const t = point(s, u);
        return [reach * t, arch(t, height, decay)];
      },
      width: u => weight * 1.42 * fade(u), taper: s => Math.sqrt(s),
      color: ['secondary', 'secondary', 'primary'], alpha: flat ? 1 : u => 0.83 * fade(u), glow: 0.36,
    });
    fx.ribbon({
      name: 'stripe', dur: life, segments: 72,
      path: (s, u) => {
        const t = point(s, u);
        return [reach * t, arch(t, height, decay) + weight * 0.12 * s * fade(u)];
      },
      width: u => weight * 0.65 * fade(u), taper: s => s,
      color: ['primary', 'accent', 'core'], alpha: flat ? 1 : fade, glow: 0.55,
    });
    fx.ribbon({
      name: 'tip', dur: flight + 0.15,
      path: (s, u) => {
        const t = Math.min(1, u * (flight + 0.15) / flight);
        const radius = weight * Math.min(1, (1 - u) * (flight + 0.15) / 0.15);
        return [reach * t + (2 * s - 1) * radius, arch(t, height, decay) + 0.34 * radius];
      },
      width: u => 2 * weight * Math.min(1, (1 - u) * (flight + 0.15) / 0.15),
      taper: s => 2 * Math.sqrt(s * (1 - s)), color: 'accent', glow: 0.5,
    });
  },
  reduced(fx) {
    const { reach, height, decay, width } = fx.p;
    const total = 1 + decay + decay * decay;
    fx.ribbon({
      name: 'wake', dur: 1.45, segments: 80,
      path: s => [s * reach, arch(s, height, decay)],
      width: u => width * Math.min(1, u * 6, (1 - u) * 3),
      taper: s => 1 - 0.55 * s, color: ['primary', 'secondary', 'accent'],
    });
    for (const t of [0, 1 / total, (1 + decay) / total, 1]) {
      fx.sound('hit', { at: t * 1.03, volume: 0.3, pitch: 1 + 0.4 * t });
    }
  },
});
