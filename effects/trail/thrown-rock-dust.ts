import { defineEffect, keys } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { boulder } from '../../shapes/boulder.ts';
import { billow } from '../../shapes/matter.ts';

export default defineEffect({
  id: 'trail.thrown-rock-dust',
  title: 'Dust behind a thrown rock',
  category: 'trail',
  use: 'Play at release, aimed along the throw or at a target, to leave a curling wake of powder and falling grit behind a stone.',
  find: {
    en: ['dust behind thrown rock', 'boulder dust trail', 'stone throw powder wake', 'dust plume along a projectile arc', 'gravel trailing a flying rock'],
    zh: ['投石扬尘', '飞石拖尾', '抛出的石块身后的尘土', '巨石抛物线烟尘', '碎石尾迹'],
  },
  events: ['projectile.fire', 'attack.heavy'],
  timing: 'once', duration: 1.7, elemental: true,
  center: [2.2, 0.7], extent: 2.95, extentMax: 4.3,
  kind: 'vapour', objects: ['stone'],
  params: {
    reach: { default: 4.4, min: 3.2, max: 5.6, about: 'Distance from release to landing when no target is given.' },
    arc: { default: 1.55, min: 0.55, max: 2.4, about: 'Height of the crest above the direct line to the target.' },
    flight: { default: 0.88, min: 0.66, max: 0.98, about: 'Seconds the stone takes to complete its throw.' },
    radius: { default: 0.38, min: 0.24, max: 0.52, about: 'Size of the tumbling stone and its loose chips.' },
    width: { default: 0.43, min: 0.27, max: 0.59, about: 'Width of the powder curls as they unfurl.' },
    linger: { default: 0.57, min: 0.36, max: 0.71, about: 'Seconds for the oldest dust to disperse.' },
    count: { default: 48, min: 22, max: 88, about: 'Number of loose grains and chips shed along the arc.' },
    spread: { default: 1.25, min: 0.55, max: 2, about: 'Speed at which powder and grit peel off the flight path.' },
  },
  variants: {
    chalk: {
      about: 'A light chalk stone leaves a wide, slow cloud of pale dust.',
      colors: ['#f6e7c2', '#a79885', '#fff6da'], params: { width: 0.58, linger: 0.71, count: 26, arc: 1.9 },
    },
    sling: {
      about: 'A small sling stone skims low with a short, thin slipstream.',
      params: { flight: 0.66, arc: 0.62, radius: 0.25, width: 0.28, linger: 0.38, reach: 5.4 },
    },
    landslide: {
      about: 'A heavy russet boulder lobs high and showers the ground with gravel.',
      colors: ['#cc813e', '#733f36', '#ffd275'], params: { radius: 0.52, arc: 2.35, flight: 0.98, count: 86, spread: 1.95 },
    },
  },
  build(fx) {
    const { reach, arc, flight, radius, width, linger, count, spread } = fx.p as Record<
      'reach' | 'arc' | 'flight' | 'radius' | 'width' | 'linger' | 'count' | 'spread', number>;
    const calm = fx.reduced;
    const k = Math.sqrt(fx.intensity);
    const [dx, dy] = fx.target ?? [reach, 0];
    const height = arc * (calm ? 0.62 : 1);
    const path = (s: number): Vec2 => [dx * s, dy * s + 4 * height * s * (1 - s)];
    const drift = spread * (calm ? 0.36 : 1);
    const flat = fx.look.solid > 0;
    const roll = fx.rand.next() * 6.28;
    const size = width * k * (flat ? 1.38 : 1.52);
    const swell = keys([0, 0.46], [0.19, 0.93], [0.48, 1.22], [0.76, 1.02], [1, 0]);
    // Sample the same parabola as the stone. Each eddy stays where it was shed.
    const stations = 12;
    // Paint the dust bank first, then batch the loose marks in front of it.
    const loose: Array<() => void> = [];
    for (let i = 0; i < stations; i++) {
      const s = (i + 0.26 + 0.46 * fx.rand.next()) / stations;
      const at = flight * s;
      const pos = path(s);
      const tangent = Math.atan2(dy + 4 * height * (1 - 2 * s), dx);
      const side = i % 2 ? -1 : 1;
      const life = linger * (0.74 + 0.26 * fx.rand.next());
      const r = size * (0.81 + 0.42 * fx.rand.next()) * (1 - 0.32 * s ** 5);
      const angle = roll + fx.rand.next() * 3;
      const offset = side * drift * r * (0.28 + 0.37 * fx.rand.next());
      fx.shape(billow, {
        name: 'powder', at, dur: life,
        pos: u => [pos[0] - Math.sin(tangent) * offset * u, pos[1] + Math.cos(tangent) * offset * u],
        rot: u => angle + side * u * (calm ? 0.15 : 0.86),
        size: u => r * swell(u), color: 'secondary', color2: 'primary', color3: 'accent',
        alpha: u => (flat ? 1 : 0.87) * (1 - u * u),
        p: { age: u => 0.08 + 0.88 * u, light: u => 0.8 * (1 - u) },
      });
      loose.push(() => fx.sprites({
        name: 'curls', at, count: 4 * fx.intensity, life: [life * 0.64, life],
        from: { shape: 'point', at: pos }, sprite: 'puff', dir: tangent + side * 1.76, spread: 1.45,
        speed: [drift * 0.35, drift], drag: 2.8, gravity: 0.65,
        size: [r * 0.27, r * 0.53], sizeOver: swell, spin: [-2, 2],
        color: ['secondary', 'primary', 'accent'], alphaOver: u => 0.8 * (1 - u * u),
      }));
      loose.push(() => fx.sprites({
        name: 'grit', at, count: count * fx.intensity / stations, life: [0.26, 0.53],
        from: { shape: 'disc', at: pos, r: radius * 0.35 }, sprite: 'shard',
        dir: tangent + side * 1.42, spread: 2.1, speed: [0.85 * drift, 1.85 * drift], drag: 1.35,
        gravity: calm ? 2.5 : 7.5, spin: [-8, 8], size: [radius * k * 0.15, radius * k * 0.28],
        sizeOver: keys([0, 0.7], [0.18, 1], [0.53, 0.87], [1, 0]), color: ['core', 'accent', 'secondary'],
      }));
    }
    for (const emit of loose) emit();
    const stoneSize = keys([0, 0.72], [0.08, 1], [0.92, 1], [1, 0]);
    fx.shape(boulder, {
      name: 'stone', dur: flight, pos: path, size: u => radius * k * 1.26 * stoneSize(u),
      color: 'secondary', color2: 'primary', color3: 'core',
      p: { radius: 0.86, rough: 0.32, emerge: 1, seed: fx.rand.next(), cracks: 0.62,
        spin: u => roll - Math.sign(dx) * u * (calm ? 0.55 : 5.2) },
    });
    fx.sound('whoosh', { volume: 0.56, pitch: 0.77 });
    fx.signal('land', flight);
  },
});
