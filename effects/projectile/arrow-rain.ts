import { defineEffect } from '../../core/index.ts';

type Brush = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function volley(fx: Brush, calm: boolean) {
  const p = fx.p;
  const count = Math.max(3, Math.round(p.count! * Math.sqrt(fx.intensity) * (calm ? 0.5 : 1)));
  const lanes = Array.from({ length: count }, (_, i) => i);
  // Deal the landing sites without replacement so a volley covers the whole target.
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(fx.rand.range(0, 1) * (i + 1));
    [lanes[i], lanes[j]] = [lanes[j]!, lanes[i]!];
  }
  for (let i = 1; i < count - 1; i++) {
    const gap = (lane: number) => Math.abs(lane - lanes[i - 1]!);
    if (gap(lanes[i]!) <= 1) {
      const next = lanes.findIndex((lane, j) => j > i && gap(lane) > 1);
      if (next !== -1) [lanes[i], lanes[next]] = [lanes[next]!, lanes[i]!];
    }
  }
  const weight = Math.sqrt(fx.intensity);
  for (let i = 0; i < count; i++) {
    const x = p.spread! * ((lanes[i]! + 0.2 + 0.6 * fx.rand.range(0, 1)) / count - 0.5);
    const y = (fx.rand.range(0, 1) - 0.5) * 0.68;
    const slope = p.slant! + (fx.rand.range(0, 1) - 0.5) * 0.12;
    const length = p.size! * (0.89 + 0.21 * fx.rand.range(0, 1));
    const width = length * weight * (fx.look.theme.pixel > 0 ? 1.42 : 1.26);
    const drop = calm ? 0.48 : 3.15 + 0.32 * fx.rand.range(0, 1);
    const at = p.stagger! * i / (count - 1);
    const flight = (0.37 + fx.rand.range(0, 1) * 0.045) / p.speed!;
    const dur = flight + 0.34;
    const phase = (u: number) => Math.min(1, u * dur / flight);
    const rise = (u: number) => drop * (1 - phase(u)) * (1 + 0.23 * phase(u));
    const hold = (u: number) => Math.min(1, u * dur / 0.07, (1 - u) * dur / 0.21);
    // Every distance is measured back from the steel point, including after it lodges.
    const point = (u: number, back: number): [number, number] => {
      const h = rise(u) + back * length * hold(u);
      return [x - slope * h, y + h];
    };
    const wake = (u: number) => Math.min(1, phase(u) * 2.5, Math.max(0, (flight + 0.14 - dur * u) / 0.14));
    const trailLength = (u: number) => Math.min((drop - rise(u)) / length + 0.08, wake(u) * p.length! * (calm ? 0.36 : 1));
    fx.ribbon({ segments: 4,
      name: 'trails', at, dur, color: ['secondary', 'core', 'core', 'core'], glow: 0.62,
      path: (s, u) => point(u, 0.9 + (1 - s) * trailLength(u)),
      width: u => width * 0.135 * wake(u), taper: s => s * (2 - s),
    });
    fx.ribbon({ segments: 3,
      name: 'shafts', at, dur, color: ['secondary', 'primary', 'primary', 'core'], glow: 0.1,
      path: (s, u) => point(u, 1 - s * 0.91), width: u => 0.071 * width * hold(u),
    });
    for (const side of [-1, 1]) {
      fx.ribbon({ segments: 4,
        name: 'vanes', at, dur, color: ['accent', 'accent', 'secondary'], glow: 0.08,
        path: (s, u) => {
          const [a, b] = point(u, 1.09 - s * 0.37);
          return [a + side * (1 - s) * width * 0.098 * hold(u), b];
        },
        width: u => 0.092 * width * hold(u), taper: s => Math.min(1, 0.14 + s * 5, (1 - s) * 3),
      });
    }
    fx.ribbon({ segments: 4,
      name: 'heads', at, dur, color: ['secondary', 'accent', 'core'], glow: 0.18,
      path: (s, u) => point(u, 0.32 * (1 - s)), width: u => 0.29 * width * hold(u),
      taper: s => Math.min(0.16 + s * 8, (1 - s) * 1.15),
    });
    for (const side of [-1, 1]) {
      const reach = p.sparkle! * (0.7 + 0.45 * fx.rand.range(0, 1)) * (calm ? 0.42 : 1);
      const lift = 0.24 + fx.rand.range(0, 1) * 0.74;
      fx.ribbon({ segments: 4,
        name: 'splinters', at: at + flight, dur: 0.22, color: ['accent', 'core', 'primary'], glow: 0.65,
        path: (s, u) => {
          const r = reach * (1 - (1 - u) ** 3) * (u * u + (1 - u * u) * s);
          return [x + side * r, y + r * lift];
        },
        width: u => width * 0.105 * (1 - u * u), taper: s => 4 * s * (1 - s),
      });
    }
  }
  fx.sound('hit', { at: 0.39 / p.speed! });
  fx.sound('hit', { at: 0.39 / p.speed! + p.stagger! * 0.75 });
}

export default defineEffect({
  id: 'projectile.arrow-rain',
  title: 'Arrow rain with silver trails',
  category: 'projectile',
  use: 'Place at the centre of a target area for a staggered volley of broadheads with silver wakes and sharp landing sparks.',
  find: {
    en: ['arrow rain with silver trails', 'rain of arrows', 'archer volley', 'silver arrow barrage', 'falling arrows', 'hail of arrows'],
    zh: ['银色拖尾箭雨', '万箭齐发', '弓箭齐射', '箭矢落地', '流光箭雨'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.65,
  extent: 2.85, extentMax: 3.95, center: [-0.48, 2.12],
  kind: 'trail', objects: [],
  params: {
    count: { default: 11, min: 5, max: 16, about: 'Number of arrows in the volley.' },
    spread: { default: 4.1, min: 2.4, max: 5.2, about: 'Width of the target area in units.' },
    slant: { default: 0.26, min: -0.23, max: 0.44, about: 'Horizontal travel per unit of descent, positive to the right.' },
    speed: { default: 1, min: 0.8, max: 1.45, about: 'Flight speed relative to the usual shot.' },
    stagger: { default: 0.66, min: 0.33, max: 0.78, about: 'Seconds from the first release to the last.' },
    size: { default: 1.1, min: 0.82, max: 1.38, about: 'Length of each arrow from point to nock.' },
    length: { default: 1.42, min: 0.55, max: 2.05, about: 'Length of the luminous wake in arrow lengths.' },
    sparkle: { default: 0.56, min: 0.24, max: 0.76, about: 'Reach of the twin sparks struck off each point.' },
  },
  variants: {
    moonsteel: { about: 'A tight flight of heavy silver arrows for a precise strike.', colors: ['#c7d5e0', '#657697', '#9db9d7', '#f8fbff'], params: { count: 6, spread: 2.65, size: 1.36, slant: 0.04 } },
    firestorm: { about: 'A fast, wide red volley with long fiery wakes for a siege.', colors: ['#ff872f', '#da2b13', '#ffce43'], params: { count: 16, speed: 1.35, spread: 5, length: 1.95, stagger: 0.49 } },
    crosswind: { about: 'A leftward flight with clipped trails and scattered splinters for a flank attack.', params: { slant: -0.23, length: 0.63, sparkle: 0.65, stagger: 0.77, size: 0.91 } },
  },
  build(fx) { volley(fx, false); },
  reduced(fx) { volley(fx, true); },
});
