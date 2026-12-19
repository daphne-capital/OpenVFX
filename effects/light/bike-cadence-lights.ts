import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Role, Vec2 } from '../../core/types.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';

const duration = 3;
const pi = Math.PI;

export default defineEffect({
  id: 'light.bike-cadence-lights',
  title: 'Bike cadence lights',
  category: 'light',
  use: 'Place at the crank axle when a cyclist hits a rhythm to shed a floating light on each pedal stroke.',
  find: {
    en: ['bike cadence lights float away', 'bicycle pedal stroke lights', 'cycling rhythm', 'glowing pedals', 'floating crank sparks'],
    zh: ['自行车踏频光点飘散', '脚踏板发光', '骑行节奏', '蹬车光粒升起'],
  },
  events: ['charge.release'],
  timing: 'once', duration, extent: 2.08, extentMax: 2.85, center: [-0.16, 0.73],
  kind: 'glow', objects: ['wheels', 'frame', 'cranks'],
  params: {
    beats: { default: 5, min: 3, max: 6, about: 'Number of alternating pedal strokes in the phrase.' },
    crank: { default: 0.265, min: 0.19, max: 0.34, about: 'Distance from the axle to each pedal.' },
    gauge: { default: 0.07, min: 0.048, max: 0.105, about: 'Thickness of the bicycle tubing and wheel rims.' },
    radius: { default: 0.145, min: 0.095, max: 0.2, about: 'Radius of each light as it leaves the pedal.' },
    drift: { default: 1.62, min: 1.1, max: 2.05, about: 'Launch speed of the lights towards the rear wheel.' },
    buoyancy: { default: 2.65, min: 1.65, max: 3.3, about: 'Upward acceleration of the detached lights.' },
    count: { default: 5, min: 2, max: 9, about: 'Companion motes carried off with each light.' },
    spread: { default: 0.76, min: 0.38, max: 1.25, about: 'Fan angle of each little cluster in radians.' },
  },
  variants: {
    sprint: { about: 'Six quick strokes leave long jets of tiny lights behind a racing bike.',
      params: { beats: 6, drift: 2.05, radius: 0.11, spread: 0.42, count: 8 }, speed: 1.22 },
    moonrise: { about: 'Large cool lanterns climb almost vertically during a slow ride.',
      colors: ['#53c6ed', '#7155d8', '#c8fbff'], params: { beats: 3, buoyancy: 3.3, drift: 1.1, radius: 0.2 }, speed: 0.82 },
    fireflies: { about: 'A broad cloud of golden fireflies scatters off the pedals at dusk.',
      colors: ['#ff992d', '#c55239', '#ecff75'], params: { count: 9, spread: 1.25, gauge: 0.05, crank: 0.33 } },
  },
  build(fx) {
    const { beats, crank, gauge, radius, drift, buoyancy, count, spread } = fx.p as Record<
      'beats' | 'crank' | 'gauge' | 'radius' | 'drift' | 'buoyancy' | 'count' | 'spread', number>;
    const n = Math.round(beats);
    const first = 0.24;
    const interval = 1.54 / (n - 1);
    const calm = fx.reduced;
    const soft = fx.look.edge > 0.2;
    const power = Math.sqrt(fx.intensity);
    const lamp = radius * power;
    const phase = fx.rand.range(-0.13, 0.13) - 2.87;
    const ride = 2.55;
    const turn = (u: number) => phase - (calm ? 0 : pi * (u * ride - first) / interval);
    const body = (u: number) => ease.inOut(Math.min(1, u * ride / 0.195, (1 - u) * ride / 0.45));
    const stroke = (u: number) => gauge * Math.sqrt(body(u));
    const place = (x: number, y: number, u: number): Vec2 => [x * body(u), y * body(u)];
    const point = (a: number, r: number): Vec2 => [r * Math.cos(a), r * Math.sin(a)];

    // The two triangles meet at the origin so a game's own bike needs only the crank pivot.
    const tube = ([x, y]: Vec2, [xx, yy]: Vec2, width: number, color: Role) => {
      fx.ribbon({ dur: ride, name: 'frame', segments: 2, path: (s, u) => place(x + s * (xx - x), y + s * (yy - y), u),
        width: u => stroke(u) * width, taper: () => 1, color });
    };
    const rear: Vec2 = [-0.91, 0.085];
    const front: Vec2 = [1.065, 0.085];
    const seat: Vec2 = [-0.225, 0.77];
    const head: Vec2 = [0.765, 0.86];
    for (const [x, y] of [rear, front]) {
      fx.ribbon({ dur: ride, name: 'wheels', segments: 52, path: (s, u) => place(x + 0.635 * Math.cos(2 * pi * s), y + 0.635 * Math.sin(2 * pi * s), u),
        width: u => 1.16 * stroke(u), taper: () => 1, color: 'secondary' });
      for (const side of [0, pi]) {
        fx.ribbon({ dur: ride, name: 'wheels', segments: 14, path: (s, u) => {
          const a = turn(u) * 1.4 + side - s * 1.28;
          return place(x + 0.63 * Math.cos(a), y + 0.63 * Math.sin(a), u);
        }, width: u => gauge * 0.71 * body(u), taper: s => 1 - s * s, color: ['accent', 'primary'] });
      }
      fx.shape(disc, { dur: ride, name: 'wheels', pos: u => place(x, y, u), size: u => gauge * 2.38 * body(u),
        color: 'primary', color2: 'core', p: { hole: -0.1, radius: 0.52, bloom: 0 } });
    }
    tube(rear, seat, 0.83, 'primary');
    tube(rear, [0, 0], 0.93, 'secondary');
    tube([0, 0], [-0.29, 1.0], 1.05, 'primary');
    tube(seat, head, 1.16, 'primary');
    tube([0, 0], [0.825, 0.69], 1.35, 'accent');
    tube(front, [0.71, 1.035], 1.03, 'primary');
    tube([0.67, 1.02], [1.055, 1.095], 1.12, 'accent');
    tube([1.025, 1.095], [1.12, 0.94], 1.06, 'accent');
    tube([-0.51, 1.01], [-0.09, 1.01], 1.52, 'accent');
    fx.shape(ring, { name: 'cranks', dur: ride, size: u => 0.30 * body(u), p: { radius: 0.55, width: 0.18, bloom: 0 }, color: 'secondary' });
    fx.ribbon({ dur: ride, name: 'cranks', segments: 2, path: (s, u) => point(turn(u), crank * body(u) * (2 * s - 1)),
      width: u => stroke(u), taper: () => 1, color: 'core' });

    // Each pedal charges as it turns. At the back of the stroke its light becomes free matter.
    for (const side of [0, 1]) {
      const pos = (u: number) => point(turn(u) + pi * side, crank * body(u));
      const tint = side ? 'accent' : 'primary';
      const charge = (u: number) => {
        const angle = (u * ride - first) / interval - side;
        const next = 2 * Math.ceil(angle / 2);
        const cycle = next + side < n ? angle - next : -1;
        return body(u) * (0.38 + 0.7 * Math.max(0, 1 + cycle) ** 2);
      };
      fx.ribbon({ dur: ride, name: 'cranks', segments: 2, path: (s, u) => {
        const [x, y] = pos(u);
        return [x + (s - 0.5) * 0.25 * body(u), y];
      }, width: u => 1.28 * stroke(u), taper: () => 1, color: 'secondary' });
      if (soft) fx.shape(glow, { dur: ride, name: 'pedalLights', pos, size: u => lamp * 3.8 * charge(u),
        color: tint, color2: 'core', glow: 0.85, alpha: 0.72 });
      fx.shape(disc, { dur: ride, name: 'pedalLights', pos, size: u => lamp * 2 * charge(u),
        p: { hole: -0.1, radius: 0.52, bloom: 0 }, color: tint, color2: 'core', glow: 0.42 });
    }

    for (let i = 0; i < n; i++) {
      const at = first + interval * i;
      const from = { shape: 'point' as const, at: point(phase + (calm ? pi * (i % 2) : 0), crank) };
      const dir = fx.rand.range(2.27, 2.59);
      const speed = drift * fx.rand.range(0.92, 1.07) * (calm ? 0.52 : 1);
      const gravity = -buoyancy * (calm ? 0.44 : 1);
      const tint = i % 2 ? 'accent' : 'primary';
      const flight = { at, from, dir, speed, gravity, spread: 0, life: 1.09, count: 1,
        sizeOver: keys([0, 0.84], [0.13, 1.16], [0.58, 0.93], [0.99, 0]) };
      if (soft) fx.sprites({ ...flight, name: 'lanterns', sprite: 'glow', size: lamp * 3.35,
        color: tint, glow: 0.9, alphaOver: u => 0.65 * (1 - u * u) });
      fx.sprites({ ...flight, name: 'lanterns', sprite: 'disc', size: lamp * (soft ? 1 : 0.72),
        color: ['core', tint, tint, 'secondary'], glow: 0.48 });
      fx.sprites({ ...flight, name: 'lanterns', sprite: 'flare', size: lamp * (soft ? 0.83 : 0.45),
        color: 'core', glow: 0.8, spin: [-1.6, 1.6] });
      const mote = lamp * (soft ? 1.24 : 0.72);
      fx.sprites({ name: 'fireflies', at, from, emit: 0.085, count: count * fx.intensity, sprite: 'mote',
        dir, spread, speed: [speed * 0.5, speed * 1.18], gravity: gravity * 0.85, life: [0.54, 1.01],
        size: [mote * 0.24, mote * 0.52], sizeOver: u => 1 - u ** 3, color: [tint, 'accent', 'secondary'], glow: 0.78 });
      fx.shape(ring, { name: 'beat', at, dur: 0.25, pos: from.at, size: lamp * 3.25, color: tint,
        p: { radius: u => 0.26 + 0.58 * ease.outCubic(u), width: u => 0.14 * (1 - u) }, alpha: u => 1 - u * u });
      fx.sound('hit', { at, volume: 0.075, pitch: i % 2 ? 1.85 : 1.52 });
    }
  },
});
