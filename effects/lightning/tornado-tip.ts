import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, ring } from '../../shapes/basic.ts';

type Param = 'radius' | 'height' | 'spin' | 'bend' | 'width' | 'jag' | 'sparks' | 'flare';

// A fixed point at the foot lets the wind bend without sliding off the return stroke.
function build(calm: boolean) {
  return (fx: Fx<Param>): void => {
    const { radius, height, spin, bend, width, jag, sparks, flare } = fx.p as Record<Param, number>;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.angle();
    const turn = (u: number) => phase + u * spin * (calm ? 0.45 : 6.28);
    const swell = keys([0, 0.05], [0.17, 0.95], [0.29, 1.05], [0.58, 0.9], [0.78, 0.65], [1, 0]);
    const lift = keys([0, 0.3], [0.16, 0], [0.62, 0], [1, 1]);
    const axis = (s: number, u: number) => bend * (s + 0.27 * Math.sin(5.8 * s + turn(u)) * Math.sin(Math.PI * s));
    const level = (s: number, u: number) => height * (s + (1 - s) * lift(u));
    const span = (s: number) => 0.042 + 0.22 * s + 0.74 * s * s;
    const gust = (u: number) => radius * swell(u) * k;
    const life = 1.14;
    const hit = 0.24;

    fx.ribbon({
      name: 'funnel', dur: life, segments: 36, head: 1, tail: 0,
      width: u => 1.52 * gust(u), taper: s => span(s) * Math.sqrt(Math.max(0, 1 - Math.max(0, (s - 0.88) / 0.12) ** 2)),
      path: (s, u) => [axis(s, u), level(s, u)],
      color: ['primary', 'secondary', 'secondary', 'accent'], glow: 0.12,
    });

    // Project the near half of each turn as a crescent. Its bright leading edge
    // sweeps across the shadowed cone while the far tips wrap behind it.
    for (let i = 0; i < 7; i++) {
      const h = 0.055 + i * 0.145;
      const sweep = (s: number, u: number) => (s - 0.5) * 3.66 + 0.39 * Math.sin(turn(u) - i * 0.82);
      fx.ribbon({
        name: 'wind', dur: life, segments: 22, head: 1, tail: 0,
        width: u => (0.13 + 0.19 * h) * gust(u), taper: s => Math.sin(Math.PI * s) ** 0.68,
        path: (s, u) => {
          const a = sweep(s, u);
          const t = h + 0.115 * (s - 0.5) + 0.023 * Math.sin(turn(u) - i * 0.82);
          return [axis(t, u) + gust(u) * span(h) * Math.sin(a),
            level(t, u) - 0.19 * span(h) * gust(u) * Math.cos(a)];
        },
        color: i % 3 === 1 ? ['secondary', 'accent', 'primary'] : ['accent', 'primary', 'primary', 'secondary'], glow: 0.35,
      });
    }
    for (let i = 0; i < 4; i++) {
      const h = 0.32 + 0.22 * i;
      fx.ribbon({
        name: 'wisps', dur: life, segments: 20, head: 1, tail: 0,
        width: u => 0.078 * gust(u), taper: s => Math.sin(Math.PI * s),
        path: (s, u) => {
          const a = turn(u) + i * 3.7 + s * 2.65;
          const r = gust(u) * (span(h) + 0.17);
          return [axis(h, u) + r * Math.sin(a), level(h, u) + 0.29 * (s - 0.5) - 0.19 * r * Math.cos(a)];
        }, color: ['secondary', 'accent', 'core'], glow: 0.55,
      });
    }

    // Vertices shared by the sheath, filament and branches keep every fork welded.
    const points: [number, number][] = [[-1.98, height * 0.98]];
    const steps = [0.074, 0.155, 0.196, 0.345, 0.394, 0.48, 0.615, 0.662, 0.77, 0.846, 0.91];
    for (let i = 1; i < 12; i++) {
      const t = 1 - steps[i - 1]!;
      const kink = i % 2 ? 1 : -1;
      points.push([-1.98 * t - 0.48 * Math.sin(Math.PI * t) + kink * jag * fx.rand.range(0.28, 1),
        height * (0.98 * t + fx.rand.range(-0.022, 0.022))]);
    }
    points.push([0, 0]);
    const trace = (s: number, u: number): [number, number] => {
      const x = 12 * s;
      const j = Math.min(11, Math.floor(x));
      const [ax, ay] = points[j]!;
      const [bx, by] = points[j + 1]!;
      const twitch = calm ? 0 : jag * 0.24 * Math.sin(32 * u + 17 * s) * Math.sin(Math.PI * s);
      return [ax + (bx - ax) * (x - j) + twitch, ay + (by - ay) * (x - j)];
    };
    const at = hit - 0.08;
    const dur = 0.52;
    const charge = calm ? keys([0, 0.12], [0.25, 0.95], [0.58, 0.72], [1, 0])
      : keys([0, 0.12], [0.16, 1], [0.38, 0.82], [0.51, 0.96], [0.77, 0.5], [1, 0]);
    const wire = (u: number) => width * k * charge(u) * (1.35 + 0.18 * fx.look.solid);
    for (let i = 0; i < 3; i++) {
      const joint = (3 + i * 3) / 12;
      const side = i === 0 ? 1 : -1;
      const reach = fx.rand.range(0.54, 0.82);
      fx.ribbon({
        name: 'forks', at, dur, segments: 6, tail: 0, head: u => Math.max(0, Math.min(1, 6.5 * u - joint)),
        width: u => 0.95 * wire(u), taper: s => 1 - s * s,
        path: (s, u) => {
          const [x, y] = trace(joint, u);
          return [x + side * (s * reach + jag * 0.42 * Math.sin(s * 15)), y - (i === 0 ? 0.45 : 0.84) * s];
        }, color: ['accent', 'secondary', 'primary'], glow: 0.55,
      });
    }
    for (const inner of [false, true]) {
      fx.ribbon({
        name: 'bolt', at, dur, segments: 48, path: trace, tail: 0, head: u => Math.min(1, u * dur / (hit - at)),
        width: u => wire(u) * (inner ? 0.53 : 1.55), taper: s => 0.64 + 0.36 * s,
        color: inner ? ['accent', 'core', 'core'] : ['secondary', 'primary', 'accent'], glow: inner ? 0.95 : 0.46,
      });
    }
    fx.shape(burst, {
      name: 'contact', at: hit, dur: 0.32, size: u => flare * k * (calm ? 0.6 : 1) * fall(0.19)(u),
      rot: phase, color: 'accent', color2: 'core', glow: 0.85,
      p: { spikes: 7, sharp: 2.5, inner: 0.25, jitter: 0.48 },
    });
    fx.shape(ring, {
      name: 'contact', space: 'ground', at: hit, dur: 0.38, size: [1.8 * flare * k, 0.47 * flare * k],
      color: 'primary', color2: 'accent', glow: 0.5, alpha: fall(0.25),
      p: { radius: ramp(0.1, 0.92, ease.outCubic), width: ramp(0.17, 0.012) },
    });
    fx.sprites({
      name: 'sparks', at: hit, count: sparks * fx.intensity, emit: 0.08, sprite: 'spark', life: [0.24, 0.53],
      dir: Math.PI / 2, spread: 1.66, speed: calm ? [0.8, 2.3] : [2.6, 6.2], drag: 3.6, gravity: 5.2,
      size: [0.048, 0.085], aspect: [1.6, 3.5], sizeOver: fall(0.22), color: ['core', 'accent', 'primary'], glow: 0.75,
    });
    fx.feel({ at: hit, shake: calm ? 0 : 0.18 });
    fx.sound('zap', { at: hit, pitch: 0.78, volume: 0.88 });
  };
}

export default defineEffect({
  id: 'lightning.tornado-tip', title: 'Lightning at a tornado tip', category: 'lightning',
  use: 'Place at the foot of a tornado when a fork of lightning strikes its narrow tip.',
  find: {
    en: ['lightning touching tornado tip', 'bolt hits the foot of a twister', 'electric funnel cloud', 'thunderstorm vortex'],
    zh: ['闪电击中龙卷风尖端', '雷电龙卷风', '漏斗云底部放电', '电闪雷鸣的旋风'],
  },
  events: ['strike.lightning'], timing: 'once', duration: 1.2, center: [0, 1.43], extent: 2.6, extentMax: 3.25,
  kind: 'vortex', objects: [], elemental: true,
  params: {
    radius: { default: 1.25, min: 0.82, max: 1.58, about: 'Radius of the spinning cloud at its widest turn.' },
    height: { default: 3.36, min: 2.55, max: 4.05, about: 'Height of the funnel and the incoming lightning.' },
    spin: { default: 1.65, min: 0.55, max: 2.65, about: 'Turns the wind makes before the cloud lifts.' },
    bend: { default: 0.76, min: 0.24, max: 1.1, about: 'How far the top of the funnel leans away from the bolt.' },
    width: { default: 0.14, min: 0.08, max: 0.22, about: 'Thickness of the return stroke and its branches.' },
    jag: { default: 0.24, min: 0.1, max: 0.38, about: 'Sideways reach of the lightning kinks.' },
    sparks: { default: 18, min: 5, max: 36, about: 'Number of sparks thrown from the tip on contact.' },
    flare: { default: 0.78, min: 0.44, max: 1.05, about: 'Size of the contact star and the ripple beneath it.' },
  },
  variants: {
    waterspout: { about: 'A tall narrow sea funnel with a cold thread of lightning.', colors: ['#40daca', '#1858ad', '#afffff'], params: { radius: 0.85, height: 4, bend: 0.36, width: 0.09 } },
    firestorm: { about: 'A broad fast fire whirl showers the ground with hot sparks.', colors: ['#ff8325', '#ae263b', '#ffe965'], params: { radius: 1.52, spin: 2.4, sparks: 34, flare: 1 } },
    dustDevil: { about: 'A squat dusty twister takes a single thick strike without side forks.', colors: ['#d39e5c', '#825163', '#ffe6a8'], params: { height: 2.62, spin: 1, width: 0.21, jag: 0.31 }, parts: { forks: { off: true } } },
  },
  build: build(false), reduced: build(true),
});
