import { defineEffect, keys } from '../../core/index.ts';
import { flutterSheet } from '../../shapes/ambient-flutter-sheets.ts';

const duration = 3.6;
const ranks = ['distantPages', 'looseSheets', 'closeSheets'] as const;

export default defineEffect({
  id: 'ambient.flutter-sheets', category: 'ambient', title: 'White sheets fluttering down',
  use: 'Place midway down the fall when loose blank pages slip free overhead and rock down through the air.',
  find: {
    en: ['white sheets fluttering down', 'blank paper shower', 'loose pages falling', 'drifting papers', 'fluttering documents'],
    zh: ['白纸纷纷飘落', '空白纸张飘落', '纸页随风飞舞', '散落的文件', '纸张雨'],
  },
  kind: 'debris', objects: [], events: ['item.drop'],
  timing: 'once', duration, extent: 3.15, extentMax: 4.3,
  params: {
    count: { default: 12, min: 6, max: 15, about: 'Number of loose sheets released in the shower.' },
    size: { default: 0.6, min: 0.39, max: 0.85, about: 'Size of the foreground sheets before they tilt away.' },
    spread: { default: 1.95, min: 1.1, max: 2.6, about: 'Half-width of the opening above the fall.' },
    drop: { default: 5.1, min: 3.2, max: 6.4, about: 'Vertical travel under normal gravity.' },
    sway: { default: 0.48, min: 0.14, max: 0.82, about: 'Sideways reach of the rocking glide.' },
    cycles: { default: 1.9, min: 0.9, max: 3, about: 'Number of complete swings during a descent.' },
    curl: { default: 0.16, min: 0.045, max: 0.24, about: 'Depth of the rolling bend across each sheet.' },
    bank: { default: 0.55, min: 0.2, max: 1.05, about: 'Angle in radians as each leading edge dips.' },
  },
  variants: {
    folios: { about: 'A few large sheets make a slow, shallow descent.', speed: 0.76, params: { count: 6, size: 0.85, cycles: 1.2, drop: 4, bank: 0.3 } },
    whirlwind: { about: 'A dense column of pages banks steeply in a tight gust.', speed: 1.24, params: { count: 15, spread: 1.15, sway: 0.8, cycles: 2.8, bank: 1, curl: 0.23 } },
    flyers: { about: 'Small coloured handbills drift over a wide area.', colors: ['#ffda7b', '#db5355', '#ff9967'], params: { size: 0.43, count: 15, spread: 2.55, curl: 0.09 } },
  },
  build(fx) {
    const { count, size, spread, drop, sway, cycles, curl, bank } = fx.p as Record<
      'count' | 'size' | 'spread' | 'drop' | 'sway' | 'cycles' | 'curl' | 'bank', number>;
    const quiet = fx.reduced;
    const k = Math.sqrt(fx.intensity);
    const n = Math.min(15, Math.max(3, Math.round(count * k * (quiet ? 0.66 : 1))));
    const show = keys([0, 0], [0.085, 1], [0.81, 1], [0.97, 0]);
    const shift = fx.rand.range(0, 1);
    for (let i = 0; i < n; ++i) {
      const rank = Math.floor(3 * i / n);
      const name = ranks[rank]!;
      const dyed = fx.recoloured(name);
      const radius = size * k * (0.71 + 0.17 * rank) * fx.rand.range(0.92, 1.08);
      // Scatter the launch times independently of depth, so near and far sheets cross.
      const lane = ((shift + i * 0.618034) % 1) * 2 - 1;
      const at = 1.28 * ((i * 0.414214) % 1);
      const dur = (duration - 1.28) * fx.rand.range(0.88, 1);
      const phase = fx.rand.angle();
      const rate = Math.PI * 2 * cycles * fx.rand.range(0.83, 1.17) * (quiet ? 0.32 : 1);
      const beat = (u: number) => phase + u * rate;
      const hand = fx.rand.sign();
      const tilt = fx.rand.range(-0.45, 0.45);
      const drift = fx.rand.range(0.68, 1) * sway * (quiet ? 0.24 : 1);
      const height = drop * (quiet ? 0.38 : 1);
      const offset = fx.rand.range(-0.17, 0.17) + (quiet ? 0.64 * Math.sin(phase) : 0);
      fx.shape(flutterSheet, {
        name, at, dur, size: u => radius * show(u), glow: 0,
        color: dyed ? 'primary' : 'core', color2: 'secondary', color3: dyed ? 'accent' : 'primary',
        pos: u => {
          const t = u * dur;
          // Drag limits the wind response and gives the released pages a short acceleration.
          const push = (t - (1 - Math.exp(-7 * t)) / 7) / 7;
          const sink = (u - (1 - Math.exp(-9 * u)) / 9) * 1.125;
          const x = k * (spread * lane + drift * Math.sin(beat(u))) + fx.look.wind * push;
          const y = k * (offset + height * (0.5 - fx.look.gravity * sink)) + fx.look.lift * push;
          const floor = fx.look.floor;
          if (!floor || y > floor.y) return [x, y];
          const over = floor.y - y;
          return [x, floor.y + floor.bounce * over * Math.exp(-5 * over)];
        },
        rot: u => tilt - bank * (quiet ? 0.14 : 1) * Math.cos(beat(u) - 0.38),
        p: {
          hand, paper: dyed ? 0 : 1, tint: dyed ? 0.81 : 0.13 + (2 - rank) * 0.06,
          bend: curl * (quiet ? 0.5 : 0.85), wave: u => beat(u) * 1.45,
          pitch: u => 0.97 - (quiet ? 0.1 : 0.57) * Math.sin(beat(u) + 0.48) ** 4,
        },
      });
    }
    fx.sound('whoosh', { at: 0.12, pitch: 1.42, volume: 0.13 });
    fx.sound('whoosh', { at: 1.18, pitch: 1.75, volume: 0.09 });
  },
});
