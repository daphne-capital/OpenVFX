import { defineEffect, ease, clamp01 } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';

const turn = 2 * Math.PI;
type Controls = 'count' | 'length' | 'gauge' | 'spread' | 'flutter' | 'waves' | 'fray' | 'twists';
const close = {
  size: (u: number) => 1 - ease.smooth(clamp01(u / 0.82)),
  alpha: (u: number) => 1 - ease.smooth(clamp01((u - 0.48) / 0.34)),
};
const band = { head: 1, tail: 0, taper: () => 1, glow: 0, close };

function build(fx: Fx<Controls>) {
  const { count, length, gauge, spread, flutter, waves, fray, twists } = fx.p as Record<Controls, number>;
  const n = Math.round(count);
  const w = gauge * Math.pow(fx.intensity, 0.24);
  const gust = fx.rand.range(0, turn);
  const push = Math.tanh(fx.look.wind / 32);
  const amplitude = flutter * (fx.reduced ? 0.13 : 1) * Math.sqrt(fx.intensity) * (1 + 0.22 * push);
  const colours = ['secondary', 'primary', 'accent'] as const;
  for (let i = 0; i < n; i++) {
    const lane = 2 * i / (n - 1) - 1;
    const phase = gust + lane * 1.6 + fx.rand.range(-0.45, 0.45);
    const run = length * (1 - 0.1 * Math.abs(lane) - 0.105 * (i % 2) - fx.rand.range(0, 0.04));
    const bend = Math.min(amplitude, run * 0.48 / waves);
    const dye = colours[i % colours.length]!;
    const lay = fx.rand.range(0, turn);
    // A shared gust opens the bundle; the shorter ripples lag by a different amount on each cord.
    const point = (s: number, u: number, offset = 0): [number, number] => {
      const t = turn * u;
      const rolling = turn * s * waves - 2 * t + phase;
      const surge = Math.sin(4.8 * s - t + gust);
      const lift = 0.53 * surge + 0.6 * Math.sin(rolling) + 0.16 * s * Math.sin(1.7 * turn * waves * s - 3 * t + lay);
      const fan = lane * spread * s * (1.55 - 0.55 * s);
      const x = run * s - bend * s * s * (0.16 + 0.12 * Math.cos(rolling));
      return [x, fan + bend * s * lift + offset];
    };
    const twist = (s: number) => turn * twists * s + lay;
    fx.ribbon({ ...band, name: 'cords', segments: 26, color: dye, width: w,
      path: (s, u) => point(s, u), taper: s => 1 - 0.09 * s });
    fx.ribbon({ ...band, name: 'twine', segments: Math.ceil(twists * 4), color: 'core', width: w * 0.42,
      path: (s, u) => point(s, u, w * (0.05 + 0.27 * Math.sin(twist(s)))),
      taper: s => 0.59 + 0.41 * Math.cos(twist(s)) });
    // A short whipping holds the cut yarn together before it fans out into fibres.
    fx.ribbon({ ...band, name: 'whipping', segments: 5, color: ['secondary', 'core', 'accent'], width: w * 1.32,
      path: (s, u) => point(0.963 + 0.037 * s, u), taper: s => 0.9 + 0.1 * Math.sin(Math.PI * s) });
    for (const side of [-1, 0, 1]) {
      const tip = fray * fx.rand.range(0.7, 1.12);
      fx.ribbon({ ...band, name: 'fringe', segments: 4, width: w * 0.42, color: side ? dye : 'core',
        taper: s => 1 - 0.78 * s,
        path: (s, u) => {
          const [x, y] = point(1, u);
          const [a, b] = point(0.96, u);
          const angle = Math.atan2(y - b, x - a) + side * (0.24 + 0.26 * s) + amplitude * 0.34 * Math.sin(phase + side - 4 * turn * u + s * 3);
          return [x + tip * s * Math.cos(angle), y + tip * s * Math.sin(angle)];
        } });
    }
  }
  for (let i = -1; i <= 1; i++) {
    fx.ribbon({ ...band, name: 'binding', segments: 4, width: w * 0.86, color: i === 0 ? 'accent' : 'primary',
      path: (s, u) => {
        const lean = 0.3 + amplitude * 0.62 * Math.cos(gust - turn * u);
        return [w * (i * 0.64 + lean * (s - 0.5)), w * 2.2 * (s - 0.5)];
      },
      taper: s => 0.65 + 0.35 * Math.sin(Math.PI * s) });
  }
  fx.sound('wind', { loop: true, volume: 0.18 * flutter });
}

export default defineEffect({
  id: 'weather.flutter-cords', title: 'Fluttering coloured rope cords', category: 'weather',
  use: 'Place the binding on a pole, kite or handle so the loose coloured cords stream downwind along the forward axis.',
  find: {
    en: ['fluttering coloured rope cords', 'colorful cords blowing in the wind', 'flying rope ends', 'braided string streamers', 'windblown tassel'],
    zh: ['随风飘动的彩绳', '彩色绳索飘扬', '飘动的绳头', '编织绳流苏', '迎风飞舞的彩线'],
  },
  timing: 'loop', duration: 2, release: 0.42, events: ['weather.storm'],
  kind: 'cord', objects: ['binding'], center: [1.95, 0], extent: 2.32, extentMax: 3.82,
  params: {
    count: { default: 4, min: 3, max: 5, about: 'Number of separately dyed ropes in the bundle.' },
    length: { default: 4, min: 2.85, max: 5.1, about: 'Reach from the binding to the longest cut end.' },
    gauge: { default: 0.19, min: 0.1, max: 0.25, about: 'Diameter of a cord at the tie.' },
    spread: { default: 1.04, min: 0.54, max: 1.55, about: 'Half the fan of the loose ends before each gust.' },
    flutter: { default: 0.63, min: 0.22, max: 0.95, about: 'Travel of each free end in a gust.' },
    waves: { default: 1.32, min: 0.68, max: 1.95, about: 'Ripple cycles along a cord, controlling the speed of each crest.' },
    fray: { default: 0.28, min: 0.13, max: 0.45, about: 'Length of the fibres beyond the last wrap.' },
    twists: { default: 10, min: 6, max: 13, about: 'Turns of the bright strand around each rope.' },
  },
  variants: {
    festival: { about: 'Five long strands of dyed yarn fly wide in a festival breeze.', colors: ['#ff4564', '#00bcb0', '#ffb426', '#fff0bd'], params: { count: 5, spread: 1.46, length: 4.8, fray: 0.39 } },
    lanyard: { about: 'Three short, thick cords hang together in a gentle draught.', speed: 0.7, params: { count: 3, gauge: 0.2, length: 2.96, flutter: 0.26, spread: 0.61, twists: 8 } },
    squall: { about: 'A snap of wind sends tight waves racing along fine frayed strings.', speed: 1.34, params: { gauge: 0.1, flutter: 0.93, waves: 1.85, fray: 0.44, spread: 0.85 } },
  },
  build, reduced: build,
});
