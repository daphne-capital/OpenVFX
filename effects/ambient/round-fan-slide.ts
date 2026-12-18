import { defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { roundHandFan } from '../../shapes/round-hand-fan.ts';

type Params = 'count' | 'radius' | 'travel' | 'spread' | 'splay' | 'brake' | 'flower' | 'grip';
const clamp = (n: number) => Math.min(1, Math.max(0, n));

function fanPlay(calm: boolean) {
  return function build(fx: Fx<Params>) {
    const { count, radius, travel, spread, splay, brake, flower, grip } = fx.p as Record<Params, number>;
    const k = Math.sqrt(fx.intensity);
    const n = Math.max(3, Math.round(count * Math.pow(fx.intensity, 0.28)));
    const distance = travel * (calm ? 0.19 : 1) * k;
    const advance = (u: number) => ease.out(clamp((u - 0.04) / brake));
    const slide = (u: number) => distance * (advance(u) - 0.61);
    const open = (u: number) => ease.smooth(clamp(u / 0.14));
    const close = (u: number) => 1 - ease.smooth(clamp((u - 0.68) / 0.28));
    const drift = fx.rand.range(-0.13, 0.13);

    // The three scuffs lengthen behind the load, then their tails catch up at the stop.
    for (let i = 0; i < 3; i++) {
      const length = distance * fx.rand.range(0.45, 0.68);
      const y = radius * k * (0.89 - i * 0.76 + fx.rand.range(-0.1, 0.1));
      const start = 0.034 * i;
      const age = (u: number) => start + brake * u;
      fx.ribbon({
        name: 'skid', at: start * fx.duration, dur: brake * fx.duration, color: i === 1 ? 'accent' : 'secondary',
        path: (s, u) => [slide(age(u)) - (1 - s) * length * Math.sin(Math.PI * u) - (radius + 0.37 * spread) * k * open(age(u)),
          y + drift * k * (advance(age(u)) - 0.5) + 0.024 * k * s],
        width: u => 0.079 * k * Math.sin(Math.PI * u) ** 2,
        taper: s => Math.sin(Math.PI * s) ** 0.5, glow: 0.12,
      });
    }

    // Lay out the outer fans first, alternating sides until the last one covers the seam.
    for (let i = 0; i < n; i++) {
      const depth = i / (n - 1);
      const rank = i % 2 === 0 ? Math.floor(i / 2) : n - 1 - Math.floor(i / 2);
      const side = 2 * rank / (n - 1) - 1;
      const tilt = fx.rand.range(-0.12, 0.12);
      const y = (0.34 - depth * 0.66 + side * 0.23 + fx.rand.range(-0.09, 0.09)) * radius * k;
      const size = radius * k * fx.rand.range(0.95, 1.045) / 0.6;
      const slip = (u: number) => clamp((u - 0.09 * depth) / brake);
      const skid = (u: number) => calm ? 0 : Math.sin(Math.PI * slip(u));
      const loosen = (u: number) => calm ? 1 : 0.47 + 0.53 * ease.outBack(slip(u));
      const top = i === n - 1;
      fx.shape(roundHandFan, {
        name: top ? 'topFan' : i % 2 === 0 ? 'leftFans' : 'rightFans',
        pos: u => [slide(u) + k * (side * spread * loosen(u) * close(u) - 0.23 * depth * skid(u)),
          y * close(u) + drift * k * (advance(u) - 0.5)],
        rot: u => tilt + side * splay * loosen(u) + (0.17 + depth * 0.21) * skid(u),
        size: u => size * open(u) * close(u),
        color: top ? 'primary' : i % 2 === 0 ? 'accent' : 'secondary',
        color2: top || i % 2 === 0 ? 'secondary' : 'primary', color3: top ? 'core' : i % 2 === 0 ? 'primary' : 'accent',
        p: { ribs: 12, turn: fx.rand.angle(), bloomSize: flower, grip }, glow: 0,
      });
    }
    fx.sound('hit', { at: fx.duration * (brake + 0.04), volume: 0.24, pitch: 1.45 });
  };
}

export default defineEffect({
  id: 'ambient.round-fan-slide',
  title: 'Sliding pile of round fans',
  category: 'ambient',
  use: 'Place across a tabletop where a pile of round hand fans skids to the right and slips open as it stops.',
  find: {
    en: ['sliding pile of round fans', 'stack of paper hand fans', 'uchiwa sliding apart', 'round silk fans skidding', 'festival fan pile'],
    zh: ['一摞团扇滑动', '团扇滑开', '圆扇堆', '花纹纸扇', '蒲扇滑行'],
  },
  events: ['hit.light'],
  kind: 'debris', objects: ['leftFans', 'rightFans', 'topFan'],
  timing: 'once', duration: 1.35, extent: 2.35, extentMax: 3.2,
  params: {
    count: { default: 5, min: 3, max: 7, about: 'Number of round fans in the pile.' },
    radius: { default: 0.63, min: 0.48, max: 0.8, about: 'Radius of the paper face in scene units.' },
    travel: { default: 1.8, min: 1, max: 2.6, about: 'Distance the stack slides along the table.' },
    spread: { default: 0.65, min: 0.38, max: 0.9, about: 'How far the outside fans slip sideways from the middle.' },
    splay: { default: 0.62, min: 0.24, max: 1, about: 'Final angle of the outer handles in radians.' },
    brake: { default: 0.46, min: 0.31, max: 0.58, about: 'Fraction of the play spent sliding to a stop.' },
    flower: { default: 0.22, min: 0.13, max: 0.32, about: 'Size of the blossom printed on each fan.' },
    grip: { default: 0.55, min: 0.39, max: 0.64, about: 'Length of the lacquered handle below the leaf.' },
  },
  variants: {
    festival: { about: 'A wide spill of scarlet and gold fans with bold blossoms for a festival stall.',
      colors: ['#d83449', '#50223c', '#ffba47', '#fff1c9'], params: { count: 7, spread: 0.89, splay: 0.96, flower: 0.31 } },
    trio: { about: 'Three long-handled fans slide a short way and settle gently together.',
      params: { count: 3, travel: 1.1, grip: 0.63, brake: 0.57, spread: 0.54 }, speed: 0.84 },
    quickDeal: { about: 'Small indigo fans shoot across the counter in a tight bundle.',
      colors: ['#88dada', '#24375b', '#706dc3', '#fff3c9'], params: { radius: 0.49, travel: 2.5, spread: 0.4, splay: 0.26, brake: 0.34 }, speed: 1.22 },
  },
  build: fanPlay(false), reduced: fanPlay(true),
});
