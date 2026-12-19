import { defineEffect } from '../../core/index.ts';

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));

export default defineEffect({
  id: 'water.waterslide-shadow',
  title: 'Shadow racing down a waterslide',
  category: 'water',
  use: 'Center this on a winding flume when a submerged threat darts down the slide.',
  find: {
    en: ['darkness racing through curved waterslide', 'shadow rushing down a water chute', 'dark wake in a winding flume', 'waterslide chase'],
    zh: ['弯曲水滑梯中飞驰的黑影', '水滑道暗影', '弯道水流追逐', '滑水道黑色尾迹'],
  },
  events: ['dash'],
  timing: 'once', duration: 1.8, extent: 2.85, extentMax: 3.55,
  kind: 'sweep', objects: ['chute', 'rails'],
  params: {
    bend: { default: 0.94, min: 0.78, max: 1.12, about: 'Turning radius of the two banks.' },
    run: { default: 0.95, min: 0.58, max: 1.36, about: 'Half the distance between bends along the middle run.' },
    width: { default: 1.05, min: 0.74, max: 1.22, about: 'Width of the open water between the banks.' },
    wake: { default: 0.37, min: 0.22, max: 0.56, about: 'Fraction of the slide covered by the passing shadow.' },
    rush: { default: 1.28, min: 0.8, max: 1.85, about: 'Acceleration of the shadow as it rounds the bends.' },
    count: { default: 19, min: 8, max: 30, about: 'Number of surface streaks on the current.' },
    flow: { default: 0.63, min: 0.25, max: 1.2, about: 'Distance the foam travels in lengths of the chute.' },
  },
  variants: {
    undertow: { about: 'A long, slow pool of darkness fills a wide flume.', speed: 0.78, params: { wake: 0.56, width: 1.22, count: 9, flow: 0.3 } },
    rapids: { about: 'A short shadow cuts through frothing turquoise rapids.', speed: 1.3, colors: ['#12c7ce', '#114883', '#23a59f', '#ddffff'], params: { count: 30, flow: 1.18, wake: 0.24, rush: 1.6 } },
    switchback: { about: 'A narrow channel doubles back in two tight turns.', params: { width: 0.75, run: 0.6, bend: 0.79, rush: 0.86 } },
  },
  build(fx) {
    const { bend, run, width, wake, rush, count, flow } = fx.p as Record<'bend' | 'run' | 'width' | 'wake' | 'rush' | 'count' | 'flow', number>;
    const calm = fx.reduced;
    const k = Math.sqrt(fx.intensity);
    const w = width * k;
    const arc = Math.PI * bend;
    const entry = 2 * run + 0.74 * bend;
    const length = 2 * (entry + arc + run);
    // Measure distance down the centreline so the front does not slow at the hairpins.
    // The offsets follow the left normal; both banks are concentric on each turn.
    function lane(s: number, offset = 0, depth = 0): [number, number] {
      const d = s * length;
      const n = offset * width;
      let x: number, y: number;
      if (d < entry) {
        x = run - entry + d; y = 2 * bend + n;
      } else if (d < entry + arc) {
        const a = (d - entry) / bend;
        x = run + (bend + n) * Math.sin(a); y = bend + (bend + n) * Math.cos(a);
      } else if (d < entry + arc + 2 * run) {
        x = run - (d - entry - arc); y = -n;
      } else if (d < length - entry) {
        const a = (length - entry - d) / bend;
        x = -run - (bend - n) * Math.sin(a); y = -bend - (bend - n) * Math.cos(a);
      } else {
        x = -run + d - length + entry; y = -2 * bend + n;
      }
      return [k * (x + 0.085 * y), k * (y - 0.085 * x - depth * width)];
    }
    const open = (u: number) => smooth(u / 0.105) * smooth((0.94 - u) / 0.16);
    const band = (u: number) => open(u) * w;
    const even = () => 1;
    const dur = fx.duration;
    fx.ribbon({ name: 'chute', dur, alpha: open, segments: 40, path: (s, u) => lane(s, 0, 0.13 * open(u)),
      width: u => 1.27 * band(u), taper: even, color: 'secondary', glow: 0 });
    fx.ribbon({ name: 'chute', dur, alpha: open, segments: 40, path: s => lane(s),
      width: u => 1.27 * band(u), taper: even, color: 'accent', glow: 0 });
    fx.ribbon({ name: 'water', dur, alpha: open, segments: 40, path: s => lane(s),
      width: band, taper: even, color: 'secondary', glow: 0 });
    fx.ribbon({ name: 'water', dur, alpha: open, segments: 40, path: s => lane(s, 0.025),
      width: u => 0.72 * band(u), taper: s => 1 + 0.06 * Math.sin(27 * s),
      color: ['accent', 'primary', 'primary', 'secondary', 'primary', 'accent', 'primary'], glow: 0 });
    for (const side of [-1, 1]) {
      fx.ribbon({ name: 'rails', dur, alpha: open, segments: 40, path: (s, u) => lane(s, side * 0.555 * open(u)),
        width: u => 0.051 * band(u), taper: even, color: 'core', glow: 0.1 });
    }
    const streaks = Math.round(count * fx.intensity);
    for (let i = 0; i < streaks; i++) {
      const start = (i + fx.rand.next()) / streaks;
      const drift = (calm ? 0.05 : flow) * (0.72 + 0.56 * fx.rand.next());
      const bank = 0.8 * (fx.rand.next() - 0.5);
      const span = 0.018 + 0.055 * fx.rand.next();
      const travel = (u: number) => (start + drift * u) % 1;
      fx.ribbon({ name: 'foam', dur, alpha: open, segments: 4,
        path: (s, u) => lane(clamp(travel(u) + span * (s - 0.5)), (bank + 0.023 * Math.sin(5 * s + i)) * open(u)),
        width: u => band(u) * (i % 3 === 0 ? 0.17 : 0.105) * smooth(travel(u) / span) * smooth((1 - travel(u)) / span),
        taper: s => Math.sin(Math.PI * s), color: i % 4 ? 'core' : 'accent', glow: 0.12 });
    }
    const front = (u: number) => calm ? 0.54 + 0.12 * smooth(u) : (1 + wake) * clamp((u - 0.045) / 0.82) ** rush;
    const shade = fx.recoloured('shadow', true) ? 'primary' : 'dark';
    const cover = (u: number) => smooth(front(u) / 0.09) * smooth((1 + wake - front(u)) / 0.14);
    // The head blots out the water first; three uneven fingers peel back into the wake.
    for (const side of [0, -1, 1]) {
      const reach = wake * (side === 0 ? 0.84 : 0.9 + 0.1 * fx.rand.next());
      const nose = side === 0 ? 0 : 0.025 + 0.026 * fx.rand.next();
      fx.ribbon({ name: 'shadow', dur, alpha: open, segments: 26,
        path: (s, u) => {
          const end = clamp(front(u) - nose);
          const start = clamp(front(u) - reach);
          return lane(start + (end - start) * s, side * (0.28 + 0.042 * Math.sin(10 * s + 6 * u)) * open(u));
        },
        width: u => band(u) * cover(u) * (side === 0 ? 0.94 : 0.34),
        taper: s => Math.min(s ** 0.6 * 1.4, Math.sqrt(1 - clamp((s - 0.87) / 0.13) ** 2)),
        color: ['secondary', shade, shade, shade], glow: 0 });
    }
    fx.ribbon({ name: 'bowWave', dur, alpha: open, segments: 10,
      path: (s, u) => lane(clamp(front(u) + 0.007 - 0.052 * (2 * s - 1) ** 2), (s - 0.5) * 0.91 * open(u)),
      width: u => 0.1 * band(u) * cover(u) * smooth((1.035 - front(u)) / 0.06),
      taper: s => Math.sin(Math.PI * s) ** 0.6, color: 'core', glow: 0.2 });
    const arrival = dur * (0.045 + 0.82 * (1 / (1 + wake)) ** (1 / rush));
    if (!calm) {
      fx.sprites({ name: 'spray', at: arrival, emit: 0.075, count: Math.ceil(streaks * 0.75),
        from: { shape: 'line', from: lane(1, -0.29), to: lane(1, 0.29) },
        sprite: 'mote', dir: 0.58, spread: 1.05, speed: [1.4 * k, 3.5 * k], gravity: 9 * k,
        life: [0.16, 0.31], size: [0.045 * w, 0.094 * w], sizeOver: u => 1 - u * u,
        color: ['core', 'primary', 'accent'], glow: 0.15 });
    }
    fx.sound('whoosh', { at: 0.16, pitch: 0.8, volume: 0.68 });
  },
});
