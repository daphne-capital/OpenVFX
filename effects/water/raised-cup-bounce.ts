import { defineEffect, ease } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { raisedCup } from '../../shapes/raised-cup.ts';

export default defineEffect({
  id: 'water.raised-cup-bounce',
  title: 'Droplets bouncing over a raised cup',
  category: 'water',
  use: 'Place at the raised rim when a toast jolts a drink and sends beads hopping back into the cup.',
  find: {
    en: ['droplets bounce over raised cup', 'toast splash', 'drink sloshing in a lifted mug', 'water drops hopping above the rim'],
    zh: ['举杯时水滴弹起', '杯口水珠跳动', '干杯溅水', '杯中饮料晃动'],
  },
  events: ['water.splash', 'victory'],
  timing: 'once', duration: 1.9, elemental: true,
  extent: 1.72, extentMax: 2.16, center: [0, -0.16],
  kind: 'spray', objects: ['cup'],
  params: {
    width: { default: 1, min: 0.8, max: 1.24, about: 'Width of the cup and its liquid surface.' },
    taper: { default: 0.17, min: 0.055, max: 0.29, about: 'How far the walls curve in towards the foot.' },
    raise: { default: 0.48, min: 0.2, max: 0.72, about: 'Distance the cup travels into the toast.' },
    count: { default: 5, min: 3, max: 12, about: 'Number of beads thrown up by the drink.' },
    radius: { default: 0.103, min: 0.072, max: 0.14, about: 'Radius of the largest liquid beads.' },
    height: { default: 1.19, min: 0.68, max: 1.56, about: 'Height of the first leap above the rim.' },
    rebound: { default: 0.58, min: 0.39, max: 0.73, about: 'Fraction of speed retained when a bead hits the drink.' },
    spread: { default: 0.43, min: 0.24, max: 0.48, about: 'Half-span of the fan across the cup opening.' },
  },
  variants: {
    cheers: { about: 'A brisk toast sends a wide fan of fine droplets high into the air.', params: { count: 12, height: 1.54, spread: 0.48, radius: 0.073, raise: 0.7 }, speed: 1.14 },
    cocoa: { about: 'A stout mug of cocoa tosses three heavy drops in a lazy hop.', colors: ['#c06e42', '#592437', '#ffc369', '#fff5de'], params: { width: 1.21, taper: 0.06, height: 0.75, count: 3, radius: 0.14, rebound: 0.41 }, speed: 0.84 },
    fizz: { about: 'A narrow fruit punch cup sends a cluster of springy pink beads straight up.', colors: ['#f6588b', '#852470', '#ffa134', '#fff9c6'], params: { width: 0.82, taper: 0.28, rebound: 0.72, spread: 0.29, count: 5 } },
  },
  build(fx) {
    const { width, taper, raise, count, radius, height, rebound, spread } = fx.p as Record<
      'width' | 'taper' | 'raise' | 'count' | 'radius' | 'height' | 'rebound' | 'spread', number>;
    const calm = fx.reduced;
    const rise = raise * (calm ? 0.25 : 1);
    const phase = fx.rand.range(-0.55, 0.55);
    const unit = (v: number) => Math.min(1, Math.max(0, v));
    const scale = (u: number) => ease.outCubic(unit(u / 0.065)) * ease.outCubic(unit((0.93 - u) / 0.27));
    const rim = (u: number) => {
      const lift = unit(u / 0.12);
      return -rise * (1 - lift * lift * (3 - 2 * lift)) - 0.16 * (1 - scale(u));
    };
    const sway = (u: number) => (calm ? 0.025 : 0.13) * Math.sin(23 * u + phase) * Math.exp(-4 * u);
    fx.shape(raisedCup, {
      name: 'cup', pos: u => [0.13 * width * scale(u), rim(u) - 0.6 * scale(u)],
      size: [u => width * scale(u), scale], color: 'primary', color2: 'secondary', color3: 'accent',
      p: { taper }, glow: 0,
    });
    fx.shape(disc, {
      name: 'drink', pos: u => [0, rim(u) - 0.022 * scale(u)], rot: sway,
      size: [u => 0.57 * width * scale(u), u => 0.151 * scale(u)],
      color: 'primary', color2: 'accent', glow: 0.05, p: { radius: 0.92, hole: -0.1, bloom: 0 },
    });
    // The first ripple comes from the lift, the second from the returning spray.
    const peak = height * (calm ? 0.36 : 1);
    const g = 27;
    const flight = Math.sqrt(8 * peak / g);
    for (const at of [0.21, 0.26 + flight * 0.84, 0.26 + flight * (0.9 + rebound)]) {
      fx.shape(ring, {
        name: 'ripples', at, dur: 0.29, size: [0.5 * width, 0.122], pos: [0, -0.015],
        color: 'core', color2: 'primary', glow: 0.16,
        p: { radius: u => 0.12 + 0.81 * ease.outCubic(u), width: u => 0.27 * (1 - u), bloom: 0 },
      });
    }
    // Each bead collides with the meniscus once, then merges on its next landing.
    const n = Math.max(1, Math.round(count * fx.intensity));
    const beads = Array.from({ length: n }, (_, i) => {
      const lane = ((i + fx.rand.range(0.22, 0.78)) / n) * 2 - 1;
      const reach = lane * spread * width;
      const lift = peak * (1 - 0.64 * Math.abs(lane)) * fx.rand.range(0.92, 1.04) * (i % 2 ? 0.9 : 1);
      const r = radius * fx.rand.range(0.72, 1.08) * (1.63 - 0.85 * fx.look.solid);
      return { x: reach * 0.78, y: 0, r, vx: 0.22 * reach / Math.sqrt(8 * lift / g),
        vy: Math.sqrt(2 * lift * g), delay: fx.rand.range(0, 0.11), bounce: 0, absorbed: -1 };
    });
    fx.sim({
      name: 'droplets', at: 0.21,
      init: () => beads.map(b => ({ ...b })),
      step(drops, dt, t, _rng, io) {
        for (const b of drops) {
          if (t >= b.delay && b.absorbed < 0) {
            b.x += (b.vx + 0.5 * io.wind * dt) * dt;
            b.vx += io.wind * dt;
            b.y += (b.vy - 0.5 * g * io.gravity * dt) * dt;
            b.vy -= g * io.gravity * dt;
            if (io.floor && b.y <= io.floor.y && b.vy < 0) {
              b.y = io.floor.y;
              b.vy *= -io.floor.bounce;
              b.vx *= 1 - io.floor.friction;
            } else if (b.y <= 0 && b.vy < 0 && Math.abs(b.x) < 0.54 * width) {
              b.y = 0;
              if (b.bounce++) b.absorbed = t;
              else {
                b.vy *= -rebound;
                b.vx *= -0.75;
              }
            }
          }
        }
      },
      draw(drops, pen, t, io) {
        const total = Math.round(drops.length * io.density);
        for (let i = 0; i < total; i++) {
          const b = drops[Math.floor((i + 0.5) * drops.length / total)]!;
          const r = b.r * unit((t - b.delay) / 0.05) * unit((1.37 - t) / 0.16)
            * (b.absorbed < 0 ? 1 : unit(1 - (t - b.absorbed) / 0.078));
          if (r > 0) {
            const squash = unit(1 - Math.abs(b.y) / (1.55 * b.r));
            const size = r * (1 + 0.33 * squash);
            const aspect = 1 + 0.05 * Math.min(8, Math.abs(b.vy)) - 0.79 * squash;
            const x = b.x, y = b.y + 0.28 * r;
            pen.mark({ x, y, size, aspect, rot: Math.PI / 2, sprite: 'disc', color: 'primary', glow: 0.05 });
            pen.mark({ x: x - 0.22 * r, y: y + 0.3 * size * aspect, size: r * 0.35, sprite: 'disc', color: 'core', glow: 0.14 });
          }
        }
      },
    });
    fx.sound('hit', { at: 0.21, volume: 0.22, pitch: 1.5 });
    fx.sound('hit', { at: 0.26 + flight * 0.84, volume: 0.1, pitch: 1.88 });
  },
});
