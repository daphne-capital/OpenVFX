import { defineEffect, ease, fall, ramp } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';

type Point = [number, number];

export default defineEffect({
  id: 'lightning.grass-web',
  title: 'Gold lightning web on grass',
  category: 'lightning',
  kind: 'branch',
  objects: ['grass'],
  use: 'Place at the impact point of a ground shock to send a web of golden lightning through tufts of grass.',
  find: {
    en: ['gold lightning web on grass', 'electric grass', 'ground lightning network', 'yellow arcs across turf', 'branching meadow shock'],
    zh: ['草地金色闪电网', '地面电弧', '草丛放电', '金色电流扩散'],
  },
  events: ['hit.heavy', 'hit.crit'],
  timing: 'once',
  duration: 0.92,
  extent: 2.55,
  extentMax: 3.5,
  params: {
    radius: { default: 2.2, min: 1.45, max: 3, about: 'Reach of the longest bolts across the ground.' },
    count: { default: 7, min: 5, max: 9, about: 'Number of branching paths from the strike.' },
    width: { default: 0.117, min: 0.082, max: 0.16, about: 'Thickness of the main gold channels.' },
    kink: { default: 0.065, min: 0.026, max: 0.105, about: 'Sideways bite of each bend as a fraction of the radius.' },
    spreadTime: { default: 0.24, min: 0.13, max: 0.36, about: 'Seconds for the charge to reach the outer tips.' },
    depth: { default: 0.64, min: 0.42, max: 0.96, about: 'Front to back reach relative to the width of the patch.' },
    tufts: { default: 11, min: 6, max: 15, about: 'How many clumps of grass catch the light.' },
    blade: { default: 0.4, min: 0.23, max: 0.52, about: 'Length of the tallest grass blades.' },
  },
  variants: {
    frost: { about: 'A slow blue net for a frost trap on a broad patch of turf.', colors: ['#55caff', '#245fa7', '#a7edff', '#f2ffff'], params: { depth: 0.84, spreadTime: 0.35, count: 9 } },
    stubble: { about: 'A tight snap of thick sparks in short grass for a small contact hit.', params: { radius: 1.48, count: 5, blade: 0.24, width: 0.12, spreadTime: 0.14 }, speed: 1.22 },
    wild: { about: 'Long crooked forks fan out through tall grass for a wide field attack.', params: { radius: 2.9, blade: 0.45, tufts: 15, depth: 0.48, kink: 0.1, count: 8 } },
  },
  build(fx) {
    const { radius, count, width, kink, spreadTime, depth, tufts, blade } = fx.p as Record<'radius' | 'count' | 'width' | 'kink' | 'spreadTime' | 'depth' | 'tufts' | 'blade', number>;
    const k = Math.sqrt(fx.intensity);
    const r = radius * k;
    const n = Math.round(count);
    const turn = Math.PI * 2;
    const phase = fx.rand.angle();
    const noise = () => fx.rand.angle() / Math.PI - 1;
    const gold = fx.recoloured('bolts') ? 'primary' : 'gold';
    const green = fx.recoloured('grass') ? 'secondary' : 'good';
    const hot = fx.recoloured('links') ? 'accent' : 'gold';
    const weight = width * k * (1 + 0.24 * fx.look.solid);

    // Tufts have a shared root and three different arcs. The passing charge bends the tips outward.
    for (let i = 0; i < Math.round(tufts); i++) {
      const a = phase + i * 2.4 + 0.16 * noise();
      const dist = (0.24 + 0.69 * ((i * 0.317 + 0.61) % 1)) * r;
      const x = Math.cos(a) * dist;
      const y = Math.sin(a) * dist * depth;
      const height = blade * k * (0.85 + 0.15 * noise());
      for (let j = -1; j <= 1; j++) {
        const h = height * (j === 0 ? 1 : 0.66 + 0.16 * noise());
        const bend = j * 0.84 + 0.2 * noise();
        fx.ribbon({
          name: 'grass', space: 'ground', dur: 0.79, segments: 2,
          path: (s, u) => [x + h * s * (bend * s + 0.26 * Math.cos(a) * Math.sin(Math.PI * u)), y + h * s * (1 - 0.18 * s * Math.abs(j))],
          head: u => Math.min(1, u * 10, (1 - u) * 3.3),
          width: u => height * 0.29 * Math.min(1, u * 10, (1 - u) * 3.3), taper: s => 1 - s * s,
          color: [green, green, j === 0 ? 'gold' : green], glow: 0.08,
        });
      }
    }

    // Pin the crossing wires to actual elbows of each leader, including the last-to-first seam.
    const leaders: Point[][] = [];
    for (let i = 0; i < n; i++) {
      const a = phase + (i + 0.17 * noise()) * turn / n;
      const reach = r * (0.92 + 0.08 * noise());
      const line: Point[] = [[0, 0]];
      for (let j = 1; j <= 10; j++) {
        const along = reach * (j + 0.26 * noise()) / 10;
        const side = r * kink * (noise() + (j % 2 ? 0.46 : -0.46));
        line.push([along * Math.cos(a) - side * Math.sin(a), depth * (along * Math.sin(a) + side * Math.cos(a))]);
      }
      leaders.push(line);
    }

    for (let i = 0; i < n; i++) {
      const line = leaders[i]!;
      const next = leaders[(i + 1) % n]!;
      const delay = 0.025 * (1 + noise());
      const life = 0.64 + 0.065 * noise();
      const path = (s: number): Point => {
        const t = s * 10;
        const j = Math.min(9, Math.floor(t));
        const [x, y] = line[j]!;
        const [ex, ey] = line[j + 1]!;
        return [x + (ex - x) * (t - j), y + (ey - y) * (t - j)];
      };
      const head = (u: number) => Math.min(1, u * life / spreadTime);
      const tail = (u: number) => Math.max(0, (u - 0.57) / 0.43) ** 1.6;
      const channel = (u: number) => weight * (0.76 + 0.24 * Math.cos(11 * u + i)) * Math.min(1, (1 - u) * 3.6);
      fx.ribbon({
        name: 'bolts', space: 'ground', path, at: delay, dur: life, segments: 10, head, tail,
        width: channel, taper: s => 1.25 - 0.85 * s, color: gold, glow: 0.55,
      });
      fx.ribbon({
        name: 'filaments', space: 'ground', path, at: delay, dur: life, segments: 10, head, tail,
        width: u => 0.37 * channel(u), taper: s => 1 - s * 0.78, color: ['core', 'core', gold], glow: 0.92,
      });
      for (let j = 0; j < 3; j++) {
        const from = j === 0 ? 3 : j === 1 ? 7 : 6;
        const [x, y] = line[from]!;
        const [tx, ty] = next[j === 0 ? 4 : 8]!;
        const fork = j === 2;
        const dx = fork ? x * 0.56 - y / depth * 0.33 : tx - x;
        const dy = fork ? y * 0.56 + x * depth * 0.33 : ty - y;
        const bends = [0, noise(), -0.85, noise(), 0.7, noise(), 0];
        const at = delay + spreadTime * from / 10;
        const dur = (fork ? 0.38 : 0.46) + 0.045 * noise();
        fx.ribbon({
          name: fork ? 'forks' : 'links', space: 'ground', at, dur, segments: 6,
          path: s => {
            const t = s * 6;
            const b = Math.min(5, Math.floor(t));
            const offset = (bends[b]! + (bends[b + 1]! - bends[b]!) * (t - b)) * kink * 2.5;
            return [x + dx * s - dy / depth * offset, y + dy * s + dx * depth * offset];
          },
          head: ramp(0, 1, u => Math.min(1, u * 3.4)), tail: u => Math.max(0, (u - 0.58) / 0.42),
          width: u => weight * (fork ? 0.71 : 0.68) * Math.min(1, (1 - u) * 3.5),
          taper: s => fork ? 1 - s * 0.96 : 0.85 + 0.15 * Math.cos(s * turn),
          color: fork ? [gold, 'core'] : hot, glow: 0.64,
        });
      }
    }
    fx.shape(burst, {
      name: 'contact', space: 'ground', dur: 0.23, size: ramp(0.46 * k, 0, ease.out), rot: phase,
      color: 'gold', color2: 'core', glow: 0.85, p: { spikes: n, sharp: 2.4, inner: 0.22, jitter: 0.54 },
    });
    fx.sprites({
      name: 'sparks', space: 'ground', at: spreadTime * 0.58, count: n * 2 * fx.intensity,
      from: { shape: 'disc', r: r * 0.52 }, life: [0.2, 0.44], speed: [0.6, 2.3], drag: 4,
      sprite: 'spark', size: [0.045, 0.076], aspect: [1.4, 2.8], sizeOver: fall(0.18), color: ['core', 'gold'], glow: 0.86,
    });
    fx.feel({ shake: 0.11 });
    fx.sound('hit');
  },
});
