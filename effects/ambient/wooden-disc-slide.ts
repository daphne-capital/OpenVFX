import { defineEffect } from '../../core/index.ts';
import { turnedWood } from '../../shapes/turned-wood.ts';

export default defineEffect({
  id: 'ambient.wooden-disc-slide',
  title: 'Sliding wooden disc with amber wake',
  category: 'ambient',
  use: 'Play at the launch point of a wooden tabletop counter to send it gliding along +x with a narrowing amber wake.',
  find: {
    en: ['sliding wooden disc amber wake', 'wooden puck slide', 'shuffleboard gliding piece', 'tabletop token skid', 'golden friction trail'],
    zh: ['木质圆盘滑行', '琥珀色拖尾', '木制棋子滑动', '沙狐球滑行', '金色滑痕'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 1.2,
  extent: 2.65, center: [1.8, 0], extentMax: 3.75,
  kind: 'sweep', objects: ['disc'],
  params: {
    travel: { default: 3.6, min: 2.2, max: 4.5, about: 'Distance the counter slides before coming to rest.' },
    radius: { default: 0.83, min: 0.56, max: 1.05, about: 'Size of the wooden counter and its contact track.' },
    thickness: { default: 0.29, min: 0.16, max: 0.47, about: 'Depth of the turned wooden edge.' },
    spin: { default: 1.8, min: 0.25, max: 4.2, about: 'Radians of rotation in the grain during the slide.' },
    drag: { default: 1.65, min: 1.15, max: 2.6, about: 'How quickly friction slows the disc after launch.' },
    wake: { default: 0.48, min: 0.22, max: 0.72, about: 'Fraction of the slide remembered by the wake.' },
    spread: { default: 0.51, min: 0.3, max: 0.76, about: 'Width of the trailing tracks relative to the disc.' },
    flecks: { default: 12, min: 5, max: 22, about: 'Number of glints shed by the two outside tracks.' },
  },
  variants: {
    mahogany: { about: 'A heavy redwood puck coasts slowly with a thick edge and a short track.', colors: ['#cf6734', '#762c1b', '#ffc05b'], speed: 0.77, params: { radius: 1, thickness: 0.45, spin: 0.45, wake: 0.29 } },
    flick: { about: 'A small maple piece spins rapidly across the board, leaving long bright scratches.', speed: 1.32, params: { radius: 0.59, travel: 4.35, wake: 0.67, spin: 4, flecks: 19 } },
    frost: { about: 'An icy blue counter glides on a broad, nearly frictionless streak.', colors: ['#77d9f2', '#28629f', '#c1fffc'], params: { spread: 0.72, drag: 1.18, thickness: 0.18, flecks: 6 } },
  },
  reduced(fx) {
    const { radius, travel, thickness, spread } = fx.p as Record<'radius' | 'travel' | 'thickness' | 'spread', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const x = (u: number) => travel * (0.44 + 0.18 * (1 - (1 - u) ** 2));
    const dyed = fx.recoloured('disc');
    fx.ribbon({ name: 'wake', space: 'ground', dur: 1.02,
      path: (s, u) => [x(0.85 * u) - (1 - s) * travel * 0.48, -r * thickness * 0.5],
      width: u => 1.4 * r * spread * Math.sin(Math.PI * u), taper: s => Math.sqrt(s),
      color: fx.recoloured('wake') ? 'accent' : 'gold', glow: 0.15,
    });
    fx.shape(turnedWood, { name: 'disc', space: 'ground', dur: 1.2, pos: u => [x(u), 0],
      size: u => r * Math.max(0, Math.min(1, 0.55 + u * 3, (0.98 - u) / 0.23)),
      color: dyed ? 'primary' : 'gold', color2: dyed ? 'secondary' : 'gold', color3: 'core', glow: 0,
      p: { turn: fx.rand.range(-0.75, 0.75), depth: thickness, tilt: 0.57, knot: fx.rand.range(-0.38, 0.38) },
    });
    fx.sound('hit', { volume: 0.22, pitch: 1.26 });
  },
  build(fx) {
    const { travel, radius, thickness, spin, drag, wake, spread, flecks } = fx.p as Record<'travel' | 'radius' | 'thickness' | 'spin' | 'drag' | 'wake' | 'spread' | 'flecks', number>;
    const phase = fx.rand.range(-0.75, 0.75);
    const knot = fx.rand.range(-0.38, 0.38);
    const scale = Math.sqrt(fx.intensity);
    const r = radius * scale;
    const slide = (u: number) => 1 - (1 - Math.max(0, Math.min(1, u / 0.81))) ** drag;
    const x = (u: number) => travel * slide(u);
    const size = (u: number) => r * Math.min(1, 0.42 + u * 8, Math.max(0, (0.98 - u) / 0.19));
    const band = r * spread;
    const track = (s: number, t: number) => {
      const u = t * 0.88;
      return x(u - (1 - s) * Math.min(u, wake, Math.max(0, (0.9 - u) * 2)));
    };
    const weight = (u: number) => Math.min(1, u * 6, (1 - u) * 2.75);
    const warm = fx.recoloured('wake') ? 'accent' : 'gold';
    fx.ribbon({ name: 'wake', space: 'ground', dur: 1.2 * 0.88,
      path: (s, u) => [track(s, u), -r * thickness * 0.5],
      width: u => 1.44 * band * weight(u), taper: s => Math.sqrt(s),
      color: [warm, warm, 'core'], glow: 0.24, alpha: fx.look.solid ? 1 : 0.78,
    });
    for (const sign of [-1, 1]) {
      fx.ribbon({ name: 'rails', space: 'ground', dur: 1.2 * 0.88,
        path: (s, u) => [track(s, u), -r * thickness * 0.5 + sign * band * (1.16 - 0.22 * s - 0.6 * s ** 3)],
        width: u => band * 0.22 * weight(u), taper: s => Math.sin(Math.PI * 0.84 * s),
        color: fx.recoloured('rails') ? ['secondary', 'accent', 'accent'] : ['gold', 'gold', 'core'], glow: 0.45,
      });
    }
    for (let i = 0; i < Math.round(flecks * fx.intensity); i++) {
      const t = 0.08 + 0.54 * fx.rand.range(0, 1);
      const side = (i % 2 ? 1 : -1) * band * fx.rand.range(0.78, 1.28);
      fx.sprites({ name: 'flecks', space: 'ground', at: t * 1.2, count: 1, life: [0.16, 0.32],
        from: { shape: 'point', at: [x(t) - 0.29 * r, side - r * thickness * 0.5] },
        sprite: 'spark', dir: Math.PI, spread: 0.22, speed: [0.5, 1.35], drag: 3,
        size: [0.045 * r, 0.082 * r], aspect: [1.6, 3.4], sizeOver: u => 1 - u * u,
        color: ['core', 'gold', 'accent'], glow: 0.55,
      });
    }
    const dyed = fx.recoloured('disc');
    fx.shape(turnedWood, { name: 'disc', space: 'ground', dur: 1.2, pos: u => [x(u), 0],
      size, color: dyed ? 'primary' : 'gold', color2: dyed ? 'secondary' : 'gold', color3: 'core', glow: 0,
      p: { turn: u => phase + spin * slide(u), depth: thickness, tilt: 0.57, knot },
    });
    fx.sound('hit', { volume: 0.22, pitch: 1.26 });
  },
});
