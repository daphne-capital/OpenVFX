import { defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';

type Point = readonly [number, number];
type Path = (s: number) => Point;

// The broad basket and the narrow heel are joined by two straight rails.
const frame: Path = s => {
  const t = s * 4;
  if (t < 1) return [0.32 * Math.cos(t * Math.PI), 0.42 + 0.32 * Math.sin(t * Math.PI)];
  if (t < 2) return [-0.32 + 0.12 * (t - 1), 0.42 - 0.51 * (t - 1)];
  if (t < 3) return [-0.2 * Math.cos((t - 2) * Math.PI), -0.09 - 0.2 * Math.sin((t - 2) * Math.PI)];
  return [0.2 + 0.12 * (t - 3), -0.09 + 0.51 * (t - 3)];
};

export default defineEffect({
  id: 'pickup.climbing-gear-flash', title: 'Climbing gear flash', category: 'pickup',
  use: 'Play at the pickup point when a flash lifts a locking carabiner and its bundle of climbing rope.',
  find: {
    en: ['bright flash lifting climbing gear', 'climbing equipment pickup', 'carabiner unlock', 'rope bundle rising in a flash', 'mountaineering gear collected'],
    zh: ['强光托起攀岩装备', '登山装备拾取', '攀岩锁扣闪光', '绳圈升起'],
  },
  events: ['pickup.item'], timing: 'once', duration: 1.08, elemental: true,
  extent: 2, extentMax: 2.55, center: [0, 0.52], kind: 'glow', objects: ['carabiner', 'rope'],
  params: {
    gearSize: { default: 1.1, min: 0.78, max: 1.38, about: 'Scale of the lock and attached rope.' },
    height: { default: 1.06, min: 0.55, max: 1.5, about: 'Height reached by the climbing kit.' },
    lean: { default: 0.42, min: 0.12, max: 0.78, about: 'Angle of the carabiner from vertical in radians.' },
    coil: { default: 0.38, min: 0.26, max: 0.5, about: 'Length of each doubled loop of rope.' },
    radius: { default: 1.35, min: 0.84, max: 1.75, about: 'Reach of the rays behind the gear.' },
    count: { default: 14, min: 5, max: 26, about: 'Number of loose sparks around the lock.' },
    liftTime: { default: 0.44, min: 0.29, max: 0.62, about: 'Seconds from ignition to the top of the lift.' },
  },
  variants: {
    alpine: { about: 'A tall icy lift with a long coil for a new summit route.', colors: ['#64dfff', '#4051be', '#ff962f'], params: { height: 1.48, coil: 0.49, liftTime: 0.61, lean: 0.18 } },
    quickClip: { about: 'A compact fast clip with very few sparks for a routine pickup.', speed: 1.3, params: { gearSize: 0.97, count: 5, radius: 0.89, height: 0.62, liftTime: 0.31 } },
    rescue: { about: 'A large orange rescue lock swings out of a wide spray of light.', colors: ['#ff6737', '#942551', '#ffdf55'], params: { gearSize: 1.3, lean: 0.73, radius: 1.7, count: 24 } },
  },
  build(fx) {
    const { gearSize, height, lean, coil, radius, count, liftTime } = fx.p as Record<'gearSize' | 'height' | 'lean' | 'coil' | 'radius' | 'count' | 'liftTime', number>;
    const calm = fx.reduced;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.angle();
    const tilt = lean + 0.09 * Math.sin(phase);
    const reach = height * (calm ? 0.32 : 1);
    const rise = (u: number) => ease.outCubic(Math.min(1, u / liftTime));
    const size = keys([0, 0.24], [0.13, 1.06], [0.24, 1], [0.64, 1], [0.72, 0.84], [0.8, 0.46], [0.88, 0.17], [0.98, 0]);
    const scale = (u: number) => gearSize * size(u);
    const locate = (x: number, y: number, u: number): Point => {
      const swing = calm ? 0 : 0.29 * Math.cos(9 * u) * (1 - u) ** 2;
      const angle = tilt + swing;
      const c = Math.cos(angle), s = Math.sin(angle);
      return [scale(u) * (x * c + y * s - 0.12), reach * rise(u) + scale(u) * (y * c - x * s)];
    };
    const kit = (s: number, u: number): Point => locate(...frame(s), u);
    const rope = (x: number, y: number, u: number): Point => {
      const [ax, ay] = kit(0.625, u);
      const sway = calm ? 0 : 0.35 * Math.sin(10 * u) * (1 - u);
      const angle = 0.4 + sway, c = Math.cos(angle), s = Math.sin(angle);
      return [ax + scale(u) * (x * c - y * s), ay + scale(u) * (y * c + x * s)];
    };

    if (!calm) {
      const flat = fx.look.solid > 0;
      const flashSize = (u: number) => radius * k * (flat ? 0.8 * (1 - u * u) : 1);
      fx.shape(flat ? burst : glow, {
        name: 'liftFlash', dur: 0.21, size: [flashSize, u => flashSize(u) * 0.68], pos: u => [0, reach * 0.4 * ease.out(u)],
        color: 'primary', color2: 'core', alpha: flat ? 1 : fall(0.18, ease.out), glow: 1,
        p: flat ? { spikes: 6, inner: 0.36, sharp: 1.8, jitter: 0.2 } : { power: 2.4 },
      });
      fx.light({ name: 'liftFlash', dur: 0.21, radius: radius * k, color: 'primary', intensity: ramp(1.3, 0, ease.out) });
    }
    fx.shape(burst, {
      name: 'rays', dur: calm ? 0.42 : 0.31, rot: phase, size: ramp(0.23, radius * k * (calm ? 0.64 : 1), ease.outCubic),
      pos: u => [0, reach * 0.44 * ease.out(u)], color: 'accent', color2: 'core', glow: 0.76,
      p: { spikes: 10, inner: ramp(0.38, 0.07), sharp: 2.5, jitter: 0.44 }, alpha: fall(0.31, ease.out),
    });
    // Stagger the tapered fingertips of the light as they chase the lock up.
    for (let i = -2; i <= 2; i++) {
      const x = i * radius * 0.29;
      const stride = 0.94 + 0.22 * Math.cos(i * 3 + phase);
      fx.ribbon({
        name: 'shafts', at: 0.045 + 0.025 * Math.abs(i), dur: liftTime + 0.13, segments: 8,
        path: (s, u) => [x * (0.82 + 0.18 * s), -0.32 + s * (0.38 + reach * stride * ease.out(u))],
        head: ramp(0, 1, ease.outCubic), tail: keys([0, 0], [0.35, 0], [1, 1]), taper: s => Math.sin(Math.PI * s),
        width: u => (i === 0 ? 0.16 : 0.085) * k * (1 - u * u), color: ['secondary', 'primary', 'core'], glow: 0.67,
      });
    }
    fx.sprites({
      name: 'sparks', at: 0.04, emit: 0.13, sprite: 'flare', count: count * fx.intensity, life: [0.34, 0.69],
      from: { shape: 'disc', r: 0.32 }, dir: Math.PI / 2, spread: 4.2, speed: [2.3, 5.1], drag: 3.5, gravity: -1.8,
      size: [0.082, 0.15], sizeOver: fall(0.33), color: ['core', 'accent', 'primary'], glow: 0.8,
    });

    const band = { dur: 1, head: 1, tail: 0, taper: () => 1, glow: 0 };
    const metal = { ...band, name: 'carabiner' };
    const cord = { ...band, name: 'rope' };
    fx.ribbon({ ...metal, path: kit, segments: 56, width: u => 0.152 * scale(u), color: 'secondary' });
    fx.ribbon({ ...metal, path: kit, segments: 56, width: u => 0.099 * scale(u), color: ['primary', 'core', 'primary', 'primary', 'accent', 'primary'] });
    // A straight screw sleeve with two transverse bands on the closing rail.
    fx.ribbon({ ...metal, segments: 4, path: (s, u) => kit(0.785 + s * 0.156, u), width: u => 0.19 * scale(u), color: ['secondary', 'accent', 'accent', 'secondary'] });
    for (const t of [0.822, 0.892]) {
      fx.ribbon({ ...metal, segments: 2, path: (s, u) => kit(t + s * 0.014, u), width: u => 0.19 * scale(u), color: 'core' });
    }
    for (let i = -1; i <= 1; i++) {
      const loop = (s: number, u: number): Point => {
        const a = s * TAU;
        return rope((0.165 + i * 0.044) * Math.sin(a) + i * 0.074, 0.1 - (coil + i * 0.038) * (1 - Math.cos(a)), u);
      };
      fx.ribbon({ ...cord, segments: 32, path: loop, width: u => 0.098 * scale(u), color: 'secondary' });
      fx.ribbon({ ...cord, segments: 32, path: loop, width: u => 0.056 * scale(u), color: ['accent', 'accent', 'core', 'accent', 'accent'] });
    }
    for (let i = 0; i < 3; i++) {
      fx.ribbon({ ...cord, segments: 6, path: (s, u) => rope(0.49 * (s - 0.5), -0.035 - i * 0.055 + s * 0.045, u),
        width: u => 0.061 * scale(u), color: ['secondary', 'primary', 'core', 'primary', 'secondary'] });
    }
    fx.shape(burst, {
      name: 'glint', at: liftTime, dur: 0.28, pos: u => kit(0.06, liftTime + u * 0.28),
      size: u => gearSize * 0.39 * Math.sin(Math.PI * u), rot: u => phase + (calm ? 0 : u * 0.55),
      color: 'core', color2: 'accent', glow: 0.85, p: { spikes: 4, inner: 0.16, sharp: 2.8, jitter: 0 },
    });
    fx.sound('hit', { pitch: 1.65, volume: 0.45 });
    fx.sound('hit', { at: liftTime, pitch: 2, volume: 0.18 });
  },
});
