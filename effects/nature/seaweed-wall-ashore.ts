import { defineEffect } from '../../core/index.ts';

const pi = Math.PI;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
function smooth(x: number) {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
}

// A crest travels across the raft. The lower stipe stops first; the crown
// keeps moving, folds over and finally lies along the high water mark.
function stalk(x: number, length: number, phase: number, bend: number, curl: number, run: number, calm: boolean) {
  return (s: number, u: number): [number, number] => {
    const age = u - x * 0.032;
    const surge = smooth(age / 0.57);
    const pitch = smooth((age - 0.28 - s * 0.095) / 0.37);
    const gust = calm ? 0.25 : 1;
    const roll = Math.sin(phase + s * 8.3 - u * 12 * gust);
    const lift = smooth((age + 0.1) / 0.32) * (1 - 0.57 * pitch);
    const fall = 1 - smooth((age - 0.74) / 0.21);
    const h = length * s * (0.28 + 0.72 * lift) * fall;
    const base = x + run * (surge - 0.69) + 0.08 * Math.sin(phase);
    const y = -0.82 + 0.13 * Math.cos(phase) + 0.31 * (1 - surge);
    return [base + h * (bend * s * (0.26 + 1.42 * pitch) + curl * roll),
      y + h * (1 - pitch * s * 0.84) + s * fall * 0.12 * Math.sin(phase + u * 8 * gust)];
  };
}

function leaf(t: number, side: number, reach: number, phase: number, u: number): [number, number] {
  const flex = Math.sin(phase + t * 5 - u * 9);
  return [reach * (side * t * (1 - 0.31 * t) + 0.24 * t * t + 0.09 * t * flex),
    reach * (0.87 * t + 0.12 * Math.sin(t * pi) * flex)];
}

const span = (s: number) => Math.pow(Math.max(0, Math.sin(pi * s)), 0.56);
const blade = (s: number) => (0.16 + 0.84 * span(s)) * (1 - s ** 7);
const foldBack = (u: number) => 1 - smooth((u - 0.76) / 0.17);
const envelope = (u: number) => smooth(u / 0.16) * (1 - smooth((u - 0.69) / 0.245));

export default defineEffect({
  id: 'nature.seaweed-wall-ashore',
  title: 'Seaweed wall blowing ashore',
  category: 'nature',
  use: 'Place at the edge of the surf when a gust piles a wall of kelp onto the beach toward the right.',
  find: {
    en: ['seaweed wall blowing ashore', 'windblown kelp', 'beached seaweed', 'sargassum surge', 'wrack in the surf'],
    zh: ['海藻墙被风吹上岸', '海带随浪冲上沙滩', '海草堆积', '马尾藻浪潮'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 2.4,
  extent: 3.15, extentMax: 4.2, center: [0, 0.23],
  kind: 'strips', objects: [], elemental: true,
  params: {
    count: { default: 10, min: 6, max: 13, about: 'Number of kelp stalks in the raft.' },
    width: { default: 3.6, min: 2.6, max: 4.4, about: 'Width of the breaker carrying the kelp.' },
    height: { default: 2.35, min: 1.55, max: 2.85, about: 'Length of the tallest fronds before they fold.' },
    bladeWidth: { default: 0.24, min: 0.12, max: 0.31, about: 'Breadth of the waving blades and side leaves.' },
    curl: { default: 0.095, min: 0.04, max: 0.16, about: 'Depth of the ripples running up each stalk.' },
    gust: { default: 0.39, min: 0.16, max: 0.58, about: 'How far the tips bow downwind as the breaker lands.' },
    run: { default: 1.4, min: 0.55, max: 1.85, about: 'Distance the surf pushes the raft up the beach.' },
    spray: { default: 23, min: 8, max: 40, about: 'Number of droplets thrown off by the breaking foam.' },
  },
  variants: {
    bullKelp: { about: 'Tall, broad green kelp bends slowly under a heavy swell.', colors: ['#619e44', '#114637', '#c7d75b', '#ddfff4'], speed: 0.8, params: { height: 2.85, bladeWidth: 0.26, count: 7, curl: 0.13 } },
    goldenWrack: { about: 'Short amber wrack washes up in a tight, tangled clump.', colors: ['#d58b34', '#764425', '#f5cd69', '#fff2ce'], params: { width: 2.7, height: 1.6, count: 12, run: 0.7, spray: 10 } },
    squall: { about: 'A fast whitecap drives a wide rake of thin blades hard ashore.', speed: 1.3, params: { width: 4.3, gust: 0.58, run: 1.85, bladeWidth: 0.13, spray: 40 } },
  },
  build(fx) {
    const { count, width, height, bladeWidth, curl, gust, run, spray } = fx.p as Record<'count' | 'width' | 'height' | 'bladeWidth' | 'curl' | 'gust' | 'run' | 'spray', number>;
    const n = Math.round(count);
    const k = Math.sqrt(fx.intensity);
    const offset = fx.rand.range(0, 1) * 2 * pi;
    const retreat = (u: number) => smooth((u - 0.72) / 0.19);
    const waterline = { head: (u: number) => 1 - 0.28 * retreat(u), tail: (u: number) => 0.72 * retreat(u) };
    for (let j = 0; j < 3; j++) {
      fx.ribbon({ name: 'surf', segments: 22, ...waterline,
        path: (s, u) => {
          const push = smooth((u - 0.025 * j) / 0.57);
          const wave = 0.105 * Math.sin(13 * s + offset - 7 * u + j) + 0.045 * Math.sin(32 * s - u * 9);
          return [(s - 0.5) * (width + 0.65) + run * (push - 0.69), -0.66 + 0.4 * (1 - push) - j * 0.16 + wave];
        }, width: u => (0.43 - 0.095 * j) * envelope(u) * k, taper: span,
        color: j === 0 ? 'secondary' : ['secondary', 'primary', 'secondary'], glow: 0,
      });
    }
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5 + 0.38 * (fx.rand.range(0, 1) - 0.5)) / n - 0.5) * width;
      const phase = fx.rand.range(0, 1) * 2 * pi;
      const length = height * (0.67 + 0.33 * fx.rand.range(0, 1));
      const spine = stalk(x, length, phase, gust * (0.7 + 0.5 * fx.rand.range(0, 1)), curl, run, false);
      const breadth = bladeWidth * (0.78 + 0.42 * fx.rand.range(0, 1)) * k;
      const size = (u: number) => breadth * envelope(u - x * 0.025);
      fx.ribbon({ name: 'fronds', segments: 12, path: spine, head: foldBack, tail: 0,
        width: size, taper: s => (0.42 + s * 0.72 + 0.17 * Math.sin(s * 15 + phase)) * (1 - s ** 9),
        color: i % 3 === 0 ? ['secondary', 'accent', 'primary'] : ['secondary', 'primary', 'accent'], glow: 0,
      });
      for (let j = 0; j < 3; j++) {
        const at = 0.22 + 0.205 * j + fx.rand.range(0, 1) * 0.055;
        const side = (i + j) % 2 ? 1 : -1;
        const reach = length * (0.19 + 0.1 * fx.rand.range(0, 1));
        fx.ribbon({ name: 'leaves', segments: 5, head: foldBack, tail: 0,
          path: (s, u) => {
            const [x0, y0] = spine(at * foldBack(u), u);
            const [dx, dy] = leaf(s, side, reach * envelope(u - x * 0.025), phase + j, u);
            return [x0 + dx + dy * smooth((u - 0.38) / 0.28), y0 + dy * (1 - 0.87 * smooth((u - 0.4) / 0.31))];
          }, width: u => size(u) * 0.9, taper: blade,
          color: j === 1 ? ['secondary', 'accent'] : ['primary', 'accent'], glow: 0,
        });
      }
    }
    for (let j = 0; j < 2; j++) {
      fx.ribbon({ name: 'foam', segments: 24, ...waterline,
        path: (s, u) => {
          const push = smooth((u - 0.03 * j) / 0.57);
          return [(s - 0.5) * (width + 0.59) + run * (push - 0.69),
            -0.9 - j * 0.19 + 0.42 * (1 - push) + 0.09 * Math.sin(14 * s + offset - 7 * u) + 0.07 * Math.abs(Math.sin(23 * s + j - 5 * u))];
        }, width: u => (0.14 - 0.06 * j) * k * envelope(u - 0.025),
        taper: s => span(s) * (0.7 + 0.3 * Math.cos(41 * s + offset)), color: ['primary', 'core', 'accent'], glow: 0.15,
      });
    }
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * width * 0.2;
      fx.sprites({ name: 'spray', at: 0.82 + 0.1 * j, emit: 0.28, count: spray * fx.intensity / 5, sprite: 'mote',
        from: { shape: 'point', at: [x + run * 0.1, -0.74] },
        life: [0.36, 0.68], dir: 1.08, spread: 0.7, speed: [1.4, 3.7], gravity: 7.8, drag: 0.65,
        size: [0.045, 0.088], sizeOver: u => 1 - u * u, color: ['core', 'primary'], glow: 0.2,
      });
    }
    fx.sound('hit', { at: 1.12, volume: 0.32, pitch: 0.68 });
  },
  reduced(fx) {
    const { count, width, height, bladeWidth, gust, curl, run } = fx.p as Record<'count' | 'width' | 'height' | 'bladeWidth' | 'gust' | 'curl' | 'run', number>;
    const n = Math.round(count);
    for (let i = 0; i < n; i++) {
      const x = width * ((i + 0.5) / n - 0.5);
      const spine = stalk(x, height * (0.57 + 0.35 * fx.rand.range(0, 1)), fx.rand.range(0, 1) * 2 * pi, gust, curl, run * 0.2, true);
      fx.ribbon({ name: 'fronds', segments: 12, path: (s, u) => spine(s, 0.32 + 0.19 * u), head: foldBack, tail: 0,
        width: u => bladeWidth * envelope(u), taper: blade, color: ['secondary', 'primary', 'accent'], glow: 0,
      });
    }
    fx.ribbon({ name: 'foam', segments: 24, path: s => [(s - 0.5) * (width + 0.45), -0.78 + 0.07 * Math.sin(24 * s)],
      head: foldBack, tail: 0, width: u => 0.26 * envelope(u), taper: span, color: ['secondary', 'core', 'primary'], glow: 0,
    });
    fx.sound('hit', { at: 1.12, volume: 0.32, pitch: 0.68 });
  },
});
