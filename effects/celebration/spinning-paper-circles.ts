import { defineEffect, ease, TAU, type Fx } from '../../core/index.ts';
import { paperRound } from '../../shapes/celebration-spinning-paper-circles.ts';

type Knob = 'count' | 'radius' | 'spread' | 'drop' | 'sway' | 'turns' | 'tilt' | 'curl' | 'opening';
const cuts = [
  ['smallDots', 'secondary', 'accent', 0.76],
  ['rounds', 'primary', 'secondary', 1],
  ['largeDots', 'accent', 'primary', 1.22],
] as const;

function build(fx: Fx<Knob>) {
  const { count, radius, spread, drop, sway, turns, tilt, curl, opening } = fx.p as Record<Knob, number>;
  const calm = fx.reduced;
  const n = Math.round(count * (calm ? 0.7 : 1));
  const scale = Math.cbrt(fx.intensity);
  const offset = fx.rand.range(0, 1);
  const travel = calm ? 0.32 : 1;
  const { gravity, wind, lift, floor } = fx.look;
  for (let i = 0; i < n; i++) {
    const [name, color, color2, weight] = cuts[i % cuts.length]!;
    // Interleave distant columns in release order so each small handful spans the shower.
    const lane = (offset + i * 0.618034) % 1;
    const delay = i / n;
    const at = delay * 0.93;
    const dur = fx.rand.range(1.49, 1.91) - 0.25 * delay * delay;
    const x = (2 * lane - 1) * spread;
    const y = (1.36 + fx.rand.range(-0.39, 0.39)) * travel;
    const size = radius * scale * weight * fx.rand.range(0.86, 1.14) / 0.7;
    const angle = fx.rand.angle();
    const phase = fx.rand.angle();
    const spin = turns * TAU * fx.rand.range(0.71, 1.23) * (calm ? 0.09 : 1);
    const drift = fx.rand.range(0.52, 1) * sway * travel;
    const flutter = TAU * fx.rand.range(0.76, 1.45) * (calm ? 0.36 : 1);
    const fall = drop * fx.rand.range(0.85, 1.05) * travel;
    const hand = fx.rand.sign();
    const pos = (u: number): [number, number] => {
      // Integrate a constant force against air resistance; terminal speed replaces free fall.
      const t = u * dur;
      const push = (t - (1 - Math.exp(-4 * t)) / 4) / 4;
      const descent = (u - (1 - Math.exp(-5 * u)) / 5) / 0.80135;
      const px = x + drift * Math.sin(phase + flutter * u) + wind * push;
      const py = y - fall * gravity * descent + lift * push;
      if (!floor || py >= floor.y) return [px, py];
      const over = floor.y - py;
      return [px, floor.y + floor.bounce * over * Math.exp(-5 * over)];
    };
    fx.shape(paperRound, {
      name, at, dur, pos, color, color2, color3: 'core', glow: 0,
      size: u => size * ease.outCubic(Math.min(1, u / 0.16)) * ease.smooth(Math.min(1, (1 - u) / 0.23)),
      rot: u => angle + hand * (spin * 0.44 * u + 0.36 * Math.sin(phase + flutter * u)),
      p: {
        face: u => 1 - tilt * (calm ? 0.22 : 1) * (1 - Math.cos(phase + spin * u)),
        curl, opening: opening - 0.1, grain: opening / 0.7,
      },
    });
  }
  fx.sound('pop', { volume: 0.32, pitch: 1.18 });
  fx.sound('whoosh', { at: 0.24, volume: 0.14, pitch: 1.55 });
}

export default defineEffect({
  id: 'celebration.spinning-paper-circles',
  title: 'Falling paper circles',
  category: 'celebration',
  use: 'Place at the centre of a prize reveal to shower it with spinning round paper cutouts.',
  find: {
    en: ['spinning paper circles falling', 'round confetti shower', 'fluttering paper discs', 'falling paper dots', 'tumbling circle cutouts'],
    zh: ['旋转飘落的圆纸片', '圆形彩纸雨', '圆形纸屑翻飞', '彩色圆点飘落'],
  },
  events: ['victory', 'level.complete', 'reward.big'],
  timing: 'once', duration: 2.6, extent: 2.25, extentMax: 3.2,
  kind: 'debris', objects: [],
  params: {
    count: { default: 13, min: 7, max: 16, about: 'Number of paper circles in the shower.' },
    radius: { default: 0.222, min: 0.125, max: 0.28, about: 'Radius of a medium cutout before it tips.' },
    spread: { default: 1.65, min: 0.88, max: 2.18, about: 'Half-width of the strip releasing the discs.' },
    drop: { default: 3.42, min: 2.25, max: 4.12, about: 'Distance a disc falls under normal gravity.' },
    sway: { default: 0.32, min: 0.07, max: 0.56, about: 'Sideways reach of a loose circle in the air.' },
    turns: { default: 1.85, min: 0.32, max: 3, about: 'Full rotations during a typical descent.' },
    tilt: { default: 1, min: 0.04, max: 1, about: 'How far the paper turns from face-on to showing its back.' },
    curl: { default: 0.44, min: 0.06, max: 0.58, about: 'Depth of the bent lip across a disc.' },
    opening: { default: 0, min: 0, max: 0.7, about: 'Open and roughen the centre like a dry stamp, or use 0 for solid paper.' },
  },
  variants: {
    inkStamps: {
      about: 'Worn circular ink impressions drift slowly down a page.', speed: 0.53,
      colors: ['#343057', '#584471', '#265671', '#797599'],
      params: { opening: 0.68, tilt: 0.06, turns: 0.45, curl: 0.06, radius: 0.265, count: 12, sway: 0.16 },
    },
    sugarDots: {
      about: 'A lively shower of tiny candy-coloured dots for a party.', speed: 1.25,
      colors: ['#ff5579', '#4adbc9', '#ffd04c'], params: { count: 16, radius: 0.15, turns: 2.75, sway: 0.52 },
    },
    largePetals: {
      about: 'Broad rose-paper rounds glide in a narrow column over a gift.',
      colors: ['#f47993', '#b33b64', '#ffbc96'], params: { count: 10, radius: 0.28, spread: 1.04, curl: 0.56, turns: 0.86 },
    },
  },
  build,
  reduced: build,
});
