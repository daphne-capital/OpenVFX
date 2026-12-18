import type { Fx } from '../../core/types.ts';
import { defineEffect, keys } from '../../core/index.ts';

export default defineEffect({
  id: 'celebration.confetti-rewind',
  title: 'Confetti rewind',
  category: 'celebration',
  use: 'Place the muzzle at the origin to undo a celebration as tumbling paper and curled streamers zip back into a party cannon.',
  find: {
    en: ['confetti rewinding into cannon', 'reverse party popper', 'suck confetti back in', 'undo celebration', 'streamers retract'],
    zh: ['彩纸倒放收回礼炮', '逆向礼花', '彩带回卷', '撤销庆祝'],
  },
  events: ['levelup'],
  timing: 'once',
  duration: 1.6,
  extent: 2.85,
  center: [0, 1.15],
  extentMax: 3.7,
  kind: 'spray',
  objects: ['cannon'],
  params: {
    count: { default: 34, min: 17, max: 53, about: 'Number of paper slips in the fan.' },
    spread: { default: 2.36, min: 1.2, max: 3.05, about: 'Half-width of the scattered paper fan.' },
    height: { default: 3.5, min: 2.3, max: 4.25, about: 'Height of the highest scrap above the opening.' },
    size: { default: 0.16, min: 0.11, max: 0.21, about: 'Half-length of the folded paper pieces.' },
    curl: { default: 0.18, min: 0.06, max: 0.3, about: 'Width of each turn in the winding streamers.' },
    pull: { default: 2.1, min: 1.25, max: 3.25, about: 'How sharply the recall accelerates near the muzzle.' },
    bore: { default: 0.46, min: 0.32, max: 0.62, about: 'Radius of the striped cannon mouth.' },
  },
  variants: {
    quickReset: { about: 'A tight fast snap for resetting a small prize.', speed: 1.5, scale: 0.76, params: { count: 19, spread: 1.35, pull: 1.4 } },
    parade: { about: 'A wide slow sweep of pink, blue and gold paper for a grand finale in reverse.', colors: ['#ff437c', '#4754dc', '#ffbf27'], speed: 0.8, params: { count: 51, spread: 3, curl: 0.27 } },
    ticketStubs: { about: 'Chunky ticket scraps return without streamers for a cancelled reward.', colors: ['#2bc5ae', '#15507c', '#ff7445'], parts: { streamers: { off: true } }, params: { count: 22, size: 0.18, bore: 0.58 } },
  },
  build(fx) { rewind(fx, false); },
  reduced(fx) { rewind(fx, true); },
});

function rewind(fx: Fx, calm: boolean) {
  const { count, spread, height, size, curl, pull, bore } = fx.p as Record<'count' | 'spread' | 'height' | 'size' | 'curl' | 'pull' | 'bore', number>;
  const colors = ['primary', 'accent', 'secondary'] as const;
  const reach = calm ? 0.56 : 1;
  const barrel = keys([0, 0.82], [0.08, 1], [0.79, 1], [0.85, calm ? 1 : 1.12], [0.9, 0.8], [1, 0]);
  const rim = (u: number) => bore * barrel(u);
  // Stack coloured sleeves behind the open lip, all anchored at its centre.
  for (let i = 0; i < 6; i++) {
    fx.ribbon({
      name: 'cannon', dur: 1.5, color: i % 2 ? 'primary' : 'secondary', segments: 8,
      path: (s, u) => [(2 * s - 1) * rim(u) * (0.94 - 0.047 * i), rim(u) * (-0.35 - 0.38 * i - 0.13 * Math.sin(Math.PI * s))],
      width: u => 0.76 * rim(u),
    });
  }
  fx.ribbon({
    name: 'cannon', dur: 1.5, color: 'accent', segments: 18,
    path: (s, u) => [(2 * s - 1) * rim(u), 0], width: u => 0.66 * rim(u),
    taper: s => Math.sqrt(4 * s * (1 - s)),
  });
  for (const side of [1, -1]) {
    if (side < 0) {
      // The tip of each coiled streamer races down its own spine, not a straight fade.
      for (let j = -1; j <= 1; j++) {
        const h = height * reach * (j === 0 ? 0.9 : 0.67);
        fx.ribbon({
          name: 'streamers', dur: 1.18 + j * 0.07, segments: 42,
          color: colors[j + 1]!,
          path: (s, u) => {
            const a = s * 15 + j * 2 + u * (calm ? 0.4 : 2.4);
            const r = curl * reach * Math.sin(2.7 * s);
            return [j * spread * reach * s * 0.61 + r * Math.sin(a), h * s + r * 0.8 * Math.cos(a)];
          },
          head: u => 1 - Math.pow(u, pull), width: u => size * 1.08 * Math.min(1, (1 - u) * 7),
          taper: s => 0.74 + 0.26 * Math.cos(s * 15 + j * 2),
        });
      }
      const n = Math.max(5, Math.round(count * Math.sqrt(fx.intensity) * (calm ? 0.55 : 1)));
      for (let i = 0; i < n; i++) {
        const lane = ((i * 0.618034 + fx.rand.next() * 0.12) % 1) * 2 - 1;
        const x = lane * spread * reach;
        const y = (0.26 + 0.74 * fx.rand.next()) * height * reach * (1 - 0.28 * lane * lane);
        const phase = fx.rand.next() * Math.PI * 2;
        const length = size * (0.72 + fx.rand.next() * 0.58);
        const turns = (calm ? 0.24 : 1.2 + fx.rand.next() * 1.6) * (i % 2 ? -1 : 1);
        fx.ribbon({
          name: 'confetti', dur: 0.9 + 0.39 * fx.rand.next(), segments: 3,
          color: colors[i % 3]!,
          path: (s, u) => {
            const t = 1 - Math.pow(u, pull);
            const spin = phase + turns * Math.PI * u;
            const drift = t * (1 - t);
            const dx = (2 * s - 1) * length * Math.min(1, t * 6);
            const bend = Math.sin(Math.PI * s) * length * 0.25 * t;
            return [x * t + drift * reach * Math.sin(spin) + dx * Math.cos(spin) - bend * Math.sin(spin),
              y * t + drift * reach * (1.45 + Math.cos(phase)) + dx * Math.sin(spin) + bend * Math.cos(spin)];
          },
          width: u => length * (0.44 + 0.67 * Math.abs(Math.cos(phase + turns * 5 * u))) * Math.min(1, (1 - u) * 10),
        });
      }
    }
    fx.ribbon({
      name: 'cannon', dur: 1.5, color: side > 0 ? 'primary' : ['primary', 'core', 'primary'], segments: 18,
      path: (s, u) => [rim(u) * Math.cos(s * Math.PI), side * 0.31 * rim(u) * Math.sin(s * Math.PI)],
      width: u => 0.2 * rim(u),
    });
  }
  fx.sound('whoosh', { at: 0.69 });
  fx.sound('pop', { at: 1.27 });
}
