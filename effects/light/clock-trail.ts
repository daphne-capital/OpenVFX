import { clamp01, defineEffect, ease, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';

// Leave a beat of silence after the tail has caught the star.
const duration = 1.38;
type DialParams = 'radius' | 'reach' | 'bend' | 'width' | 'sweep' | 'flight' | 'sparkSize' | 'count';

function clockTrail(calm: boolean) {
  return function build(fx: Fx) {
    const { radius, reach, bend, width, sweep, flight, sparkSize, count } = fx.p as Record<DialParams, number>;
    const k = Math.sqrt(fx.intensity);
    const soft = fx.look.edge > 0.2;
    const tilt = fx.rand.range(-0.14, 0.14);
    const hour = fx.rand.range(2.28, 2.87);
    const open = (u: number) => ease.outCubic(clamp01(u / 0.16));
    const dial = (u: number) => radius * open(u) * ease.smooth(clamp01((0.89 - u) / 0.27));
    const hand = (u: number) => 0.48 + tilt + sweep * (calm ? 0.18 : 1 - ease.outCubic(clamp01(u / 0.46)));
    const radial = (r: number, a: number): Vec2 => [r * Math.cos(a), r * Math.sin(a)];
    const circle = (s: number, u: number) => radial(dial(u), TAU * s);
    fx.ribbon({ name: 'dial', dur: duration, path: circle, segments: 56,
      width: u => 0.115 * dial(u), taper: () => 1, color: ['primary', 'accent', 'primary'], glow: 0.18 });
    for (let i = 0; i < 12; i++) {
      const major = i % 3 === 0;
      const a = i * TAU / 12;
      fx.ribbon({ name: 'dial', dur: duration, segments: 2,
        path: (s, u) => radial(dial(u) * (0.86 - (major ? 0.23 : 0.13) * s), a),
        width: u => dial(u) * (major ? 0.105 : 0.078), taper: () => 1, color: major ? 'accent' : 'primary', glow: 0.12 });
    }
    for (const minute of [false, true]) {
      fx.ribbon({ name: 'hands', dur: duration, segments: 6,
        path: (s, u) => radial(dial(u) * (s * (minute ? 0.92 : 0.67) - 0.14), minute ? hand(u) : hour + hand(u) / 12),
        width: u => dial(u) * (minute ? 0.105 : 0.16), taper: s => 1.16 - 0.55 * s,
        color: minute ? 'core' : 'accent', glow: 0.18 });
    }
    fx.ribbon({ name: 'hands', dur: duration, segments: 16,
      path: (s, u) => radial(dial(u) * 0.08, TAU * s), width: u => dial(u) * 0.15,
      taper: () => 1, color: ['primary', 'core', 'primary'], glow: 0.2 });

    // The moving hand feeds the first bend. After release the free end chases the spark.
    const front = (u: number) => calm ? 1 : ease.out(clamp01((u - 0.1) / flight));
    const back = (u: number) => calm ? 0 : ease.smooth(clamp01((u - 0.58) / 0.36));
    const shine = (u: number) => ease.smooth(clamp01((u - 0.08) / 0.14)) * ease.smooth(clamp01((0.95 - u) / 0.25));
    const route = (t: number, u: number): Vec2 => {
      const [x, y] = radial(0.78 * (calm ? dial(u) : radius), hand(u));
      const wave = Math.sin(TAU * t) * (0.92 + tilt + (calm ? 0 : 0.14 * Math.sin(TAU * u)));
      return [x + reach * t, y * (1 - t) + bend * (wave + 0.42 * t)];
    };
    const strand = (side: number) => (s: number, u: number): Vec2 => {
      const t = back(u) + (front(u) - back(u)) * s;
      const [x, y] = route(t, u);
      const gap = side * width * shine(u) * Math.sin(Math.PI * s) * Math.cos(Math.PI * (t + tilt));
      return [x - gap * 0.5, y + gap];
    };
    const weight = (u: number) => width * k * shine(u);
    const band = { dur: duration, segments: 52, path: strand(0), taper: (s: number) => 0.2 + 0.8 * Math.sqrt(s) };
    fx.ribbon({ ...band, name: 'wake', width: u => weight(u) * (soft ? 2.45 : 1.42),
      color: 'secondary', glow: soft ? 0.68 : 0, alpha: soft ? 0.49 : 1 });
    fx.ribbon({ ...band, name: 'trail', width: weight, color: ['secondary', 'primary', 'accent'], glow: 0.4 });
    fx.ribbon({ ...band, name: 'trail', width: u => weight(u) * 0.36, color: ['primary', 'core'], glow: 0.35 });
    fx.ribbon({ ...band, name: 'wake', path: strand(2.1), width: u => weight(u) * (soft ? 0.31 : 0.48),
      taper: s => Math.sin(Math.PI * s), color: ['accent', 'primary', 'accent'], glow: 0.24 });

    const tip = (u: number) => route(front(u), u);
    const spark = (u: number) => sparkSize * k * shine(u) * (1 + 0.32 * (1 - front(u)));
    if (soft) fx.shape(glow, { name: 'spark', dur: duration, pos: tip, size: u => spark(u) * 1.85,
      color: 'primary', color2: 'accent', glow: 0.72, alpha: 0.68 });
    fx.shape(burst, { name: 'spark', dur: duration, pos: tip, size: spark, rot: u => calm ? tilt : tilt + u * 1.6,
      color: 'accent', color2: 'core', p: { spikes: 4, inner: 0.22, sharp: 2, jitter: 0 }, glow: 0.28 });
    const n = Math.round(count * fx.intensity);
    for (let i = 0; i < 6; i++) {
      // Sample at equal distances along the horizontal axis, before the star stops.
      const progress = (i + 0.75) / 6.5;
      const u = 0.1 + flight * (1 - Math.sqrt(1 - progress));
      fx.sprites({ name: 'flecks', sprite: 'mote', at: duration * u,
        count: Math.round((i + 1) * n / 6) - Math.round(i * n / 6),
        from: { shape: 'disc', at: calm ? route(progress, u) : tip(u), r: 0.82 * width },
        speed: calm ? 0.15 : [0.5, 1.65], drag: 2.5, life: [0.19, 0.35],
        size: [0.15 * sparkSize, 0.32 * sparkSize], sizeOver: v => Math.sin(Math.PI * v),
        color: ['core', 'accent', 'secondary'], glow: 0.6 });
    }
    fx.sound('sweep', { at: 0.13, pitch: 1.15, volume: 0.32 });
    fx.sound('sparkle', { at: duration * (flight + 0.1), volume: 0.29 });
  };
}

export default defineEffect({
  id: 'light.clock-trail', title: 'Bending light trail from a clock', category: 'light',
  use: 'Place the dial at a time spell’s origin to send a curved ribbon of light from its minute hand to the right.',
  find: {
    en: ['bending light trail from clock', 'clock hand light ribbon', 'curving trail of time magic', 'clock shooting a wavy streak'],
    zh: ['时钟射出的弯曲光轨', '分针光带', '时间魔法拖尾', '钟表弧光'],
  },
  kind: 'trail', objects: ['dial', 'hands'], events: ['spell.cast'], elemental: true,
  timing: 'once', duration: 1.5, center: [1.42, 0.2], extent: 2.7, extentMax: 3.55,
  params: {
    radius: { default: 0.94, min: 0.66, max: 1.23, about: 'Radius of the clock face.' },
    reach: { default: 2.98, min: 2.1, max: 3.62, about: 'Horizontal distance flown from the hand.' },
    bend: { default: 0.87, min: 0.37, max: 1.32, about: 'Height of the two opposing bends.' },
    width: { default: 0.18, min: 0.105, max: 0.28, about: 'Thickness of the luminous ribbon.' },
    sweep: { default: 1.12, min: 0.45, max: 2.3, about: 'Clockwise arc of the minute hand in radians.' },
    flight: { default: 0.53, min: 0.34, max: 0.66, about: 'Fraction of the play spent drawing the trail.' },
    sparkSize: { default: 0.34, min: 0.22, max: 0.48, about: 'Radius of the leading star and scale of its flecks.' },
    count: { default: 20, min: 7, max: 38, about: 'Number of loose flecks shed along the bends.' },
  },
  variants: {
    midnight: { about: 'A large violet clock slowly spills a high silver curl.', colors: ['#9371eb', '#4631a1', '#9df7ff'],
      speed: 0.76, params: { radius: 1.2, bend: 1.23, flight: 0.64, sweep: 2 } },
    quickTick: { about: 'A small amber dial snaps out a short fine stroke for a timer bonus.',
      colors: ['#ffb436', '#cf551b', '#fff393'], speed: 1.4, params: { radius: 0.7, reach: 2.2, width: 0.12, bend: 0.48, count: 9 } },
    timeSurge: { about: 'A broad green flare carries a shower of sparks across a long time jump.',
      colors: ['#20da96', '#146496', '#d6ff72'], params: { width: 0.26, sparkSize: 0.46, reach: 3.58, count: 37, flight: 0.39 } },
  },
  build: clockTrail(false), reduced: clockTrail(true),
});
