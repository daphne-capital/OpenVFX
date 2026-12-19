import { clamp01, defineEffect, ease, keys, TAU } from '../../core/index.ts';
import { silkDew } from '../../shapes/cobweb-dew-flick.ts';

export default defineEffect({
  id: 'water.cobweb-dew-flick',
  title: 'Dew flying off a cobweb',
  category: 'water',
  use: 'Play at the hub of a wet spiderweb when a passing creature plucks the silk and shakes the dew free.',
  find: {
    en: ['cobweb dew droplets flying off', 'shake water off a spider web', 'dew flicked from spider silk', 'raindrops flung from a vibrating web'],
    zh: ['蛛网上的露珠飞溅', '蜘蛛网抖落水珠', '蛛丝弹飞露水', '蛛网震动甩出雨滴'],
  },
  events: ['hit.light', 'water.splash'],
  timing: 'once', duration: 1.16, extent: 2.24, extentMax: 2.96,
  kind: 'drops', objects: ['spokes', 'silk'], elemental: true,
  params: {
    span: { default: 1.42, min: 1.06, max: 1.7, about: 'Distance from the hub to the ends of the supporting threads.' },
    thread: { default: 0.055, min: 0.038, max: 0.068, about: 'Width of the scalloped silk between the spokes.' },
    sag: { default: 0.105, min: 0.04, max: 0.19, about: 'Inward bow of each strand as a fraction of its reach.' },
    pluck: { default: 0.24, min: 0.1, max: 0.36, about: 'How far the weighted web pulls back before it springs up.' },
    sweep: { default: 0.19, min: 0.1, max: 0.26, about: 'Seconds for the recoil to travel from the hub to the rim.' },
    count: { default: 11, min: 6, max: 14, about: 'Number of dew beads caught on the cross threads.' },
    radius: { default: 0.094, min: 0.063, max: 0.127, about: 'Radius of a full bead before it stretches free.' },
    speed: { default: 3.55, min: 2.45, max: 4.4, about: 'Launch speed of the largest drops in units per second.' },
  },
  variants: {
    gossamer: { about: 'A small fine web sheds a few pearls in a slow, shallow arc.',
      params: { span: 1.1, thread: 0.04, count: 6, pluck: 0.12, speed: 2.55 }, speed: 0.82 },
    downpour: { about: 'Fat drops pull the silk into deep scallops and break loose in a heavy shower.',
      params: { sag: 0.18, radius: 0.123, count: 14, thread: 0.061, sweep: 0.255 }, gravity: 1.22,
      colors: ['#6adfff', '#3850ad', '#839af4', '#f1ffff'] },
    snap: { about: 'A taut web flicks a spray of tiny bright drops out in one sharp beat.',
      params: { span: 1.63, sag: 0.05, pluck: 0.34, radius: 0.066, sweep: 0.11, speed: 4.22 }, speed: 1.26 },
  },
  build(fx) {
    const { span, thread, sag, pluck, sweep, count, radius, speed } = fx.p as Record<
      'span' | 'thread' | 'sag' | 'pluck' | 'sweep' | 'count' | 'radius' | 'speed', number>;
    const k = Math.sqrt(fx.intensity);
    const motion = fx.reduced ? 0.36 : 1;
    const flat = fx.look.solid > 0;
    const turn = 0.1 + fx.rand.next() * 0.39;
    const rays = Array.from({ length: 9 }, (_, i) => {
      const a = turn + TAU*i/9 + (fx.rand.next()-0.5)*0.15;
      const length = span * (0.9 + 0.17*fx.rand.next());
      return [length*Math.cos(a), length*Math.sin(a)*0.87] as const;
    });
    const recoil = keys([0, 0], [0.14, -1], [0.245, 0.59], [0.35, -0.27], [0.48, 0.12], [0.64, 0]);
    const silkLife = 0.85*fx.duration;
    const settle = keys([0, 1], [0.67, 1], [0.85, 0.69], [1, 0]);
    // Each cross-thread and the bead it carries share the same bowed chord. The tips stay tied down.
    const point = (i: number, reach: number, s: number, t: number): [number, number] => {
      const [x, y] = rays[i]!;
      const [ex, ey] = rays[(i+1)%9]!;
      const r = reach*(1-4*s*(1-s)*sag);
      const pull = motion*pluck*(1-reach*reach)*recoil(t-sweep*reach);
      return [k*((x+(ex-x)*s)*r + 0.52*pull), k*((y+(ey-y)*s)*r + pull)];
    };
    const bands = [0.2, 0.4, 0.62, 0.85];
    const width = thread*k*(flat ? 1.14 : 1);
    for (let i = 0; i < 9; i++) {
      fx.ribbon({ name: 'spokes', dur: silkLife, segments: 14,
        path: (s, u) => point(i, s, 0, u*silkLife), width: u => width*1.24*settle(u),
        taper: s => 1-0.65*s*s*s, color: ['core', 'primary', 'secondary'], glow: 0.15 });
    }
    for (const reach of bands) {
      fx.ribbon({ name: 'silk', dur: silkLife, segments: 72,
        path: (s, u) => {
          const i = Math.min(8, Math.floor(9*s));
          return point(i, reach, 9*s-i, u*silkLife);
        },
        width: u => width*settle(u), taper: () => 1,
        color: ['secondary', 'accent', 'primary', 'accent', 'secondary'], glow: 0.12 });
    }
    const n = Math.min(14, Math.max(3, Math.round(count*k)));
    const start = Math.floor(fx.rand.next()*9);
    for (let j = 0; j < n; j++) {
      const i = (start+4*j)%9;
      const reach = bands[1+(j+Math.floor(j/3)+Math.floor(j/9))%3]!;
      const s = 0.18+0.64*fx.rand.next();
      const r = k*radius*(0.62+0.55*fx.rand.next());
      const at = 0.208+sweep*reach+0.032*fx.rand.next();
      const anchor = (t: number): [number, number] => {
        const [x, y] = point(i, reach, s, t);
        return [x, y-r*0.35];
      };
      const stretch = (u: number) => ease.in(clamp01((u-0.73)/0.27))*motion;
      fx.shape(silkDew, { name: 'dew', dur: at, pos: u => anchor(u*at),
        size: [u => r*(1.19-0.24*stretch(u)), u => r*(1.18+0.4*stretch(u))],
        color: 'primary', color2: 'secondary', color3: 'core', glow: 0.13,
        p: { gleam: u => 0.78+0.65*stretch(u) } });
      const [x, y] = anchor(at);
      const dir = Math.atan2(0.73+0.55*y/k, 1.1*x/k+0.21) + (fx.rand.next()-0.5)*0.72;
      const launch = speed*k*motion*(0.72+0.37*fx.rand.next());
      const life = 0.49 + 0.135*fx.rand.next();
      fx.sprites({ name: 'drops', at, sprite: 'disc', count: 1, from: { shape: 'point', at: [x, y] },
        dir, spread: 0, speed: launch, drag: 0.86, gravity: 8.5*k*motion, life,
        size: r*(flat ? 0.72 : 1.19), rot: 'velocity', velocityStretch: { amount: 0.11, max: 1.42 },
        sizeOver: keys([0, 1], [0.43, 0.97], [0.78, 0.78], [1, 0]),
        color: ['core', 'primary', 'primary', 'accent'], glow: 0.23 });
      fx.sprites({ name: 'spray', at, sprite: 'mote', count: 2*count*fx.intensity/n, from: { shape: 'point', at: [x, y] },
        dir, spread: 0.68, speed: [launch*0.54, launch*0.91], drag: 1.5, gravity: 6.6*k*motion, life: [0.24, 0.43],
        size: [r*0.26, r*0.58], sizeOver: keys([0, 0.52], [0.24, 1], [1, 0]), color: ['core', 'accent'], glow: 0.46 });
    }
    fx.sound('pop', { at: 0.19+sweep*0.4, pitch: 1.52, volume: 0.16 });
    fx.sound('splash', { at: 0.22+sweep*0.67, pitch: 1.37, volume: 0.23 });
  },
});
