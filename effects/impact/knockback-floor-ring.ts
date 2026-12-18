import { defineEffect, ease, fall, ramp } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { shockfront } from '../../shapes/matter.ts';

export default defineEffect({
  id: 'impact.knockback-floor-ring',
  title: 'Knockback floor ring with sparks',
  category: 'impact',
  use: 'Play at the feet of a fighter pushing nearby enemies away to send a sparking pressure ring across the floor.',
  find: {
    en: ['knockback floor ring with sparks', 'radial pushback', 'repel shockwave', 'ground blast', 'sparks skidding outward'],
    zh: ['击退地面火花环', '范围击退', '地面冲击波', '震开敌人', '火花向外飞溅'],
  },
  events: ['hit.heavy'],
  kind: 'rings',
  objects: [],
  elemental: true,
  timing: 'once',
  duration: 0.64,
  extent: 3.35,
  extentMax: 5.1,
  params: {
    radius: { default: 2.25, min: 1.4, max: 3.1, about: 'Reach of the knockback wave on the floor.' },
    width: { default: 0.12, min: 0.065, max: 0.19, about: 'Thickness of the rolling pressure lip relative to its reach.' },
    travel: { default: 0.4, min: 0.28, max: 0.5, about: 'Seconds for the wave to spread and break apart.' },
    crests: { default: 8, min: 4, max: 12, about: 'Number of pointed ridges pushed ahead of the ring.' },
    count: { default: 28, min: 12, max: 48, about: 'Number of hot streaks scattered across the ground.' },
    sparkSize: { default: 0.064, min: 0.045, max: 0.092, about: 'Half-width of the sparks in flight.' },
    throw: { default: 1, min: 0.72, max: 1.15, about: 'Launch speed of the sparks relative to the wave.' },
  },
  variants: {
    shieldBash: { about: 'A tight, fast jolt with a few fat sparks for a close shield bash.', params: { radius: 1.45, travel: 0.28, crests: 5, count: 14, sparkSize: 0.09 } },
    furnace: { about: 'A wide copper blast spits a dense fan of hot sparks from a heavy slam.', colors: ['#ff762a', '#b42032', '#ffdc62'], params: { radius: 2.85, count: 46, width: 0.17, crests: 10 } },
    frostWard: { about: 'A slow, narrow ice rim with long pale teeth marks a defensive repulse.', colors: ['#52defc', '#4653ca', '#b4fffe'], params: { travel: 0.5, width: 0.07, crests: 12, throw: 0.75 }, speed: 0.82 },
  },
  build(fx) {
    const { radius, width, travel, crests, count, sparkSize, throw: launch } = fx.p as Record<
      'radius' | 'width' | 'travel' | 'crests' | 'count' | 'sparkSize' | 'throw', number>;
    const k = Math.sqrt(fx.intensity);
    const r = radius * k;
    const flat = fx.look.solid > 0;
    const front = (u: number) => 0.12 + 0.77 * ease.outCubic(u);
    const n = Math.round(crests);

    if (flat) {
      fx.shape(ring, {
        name: 'wave', space: 'ground', size: r, dur: travel,
        color: 'primary', color2: 'core',
        p: { radius: front, width: u => width * (1 - u * u) },
      });
    } else {
      fx.shape(shockfront, {
        name: 'wave', space: 'ground', size: r, dur: travel,
        color: 'primary', color2: 'secondary', color3: 'core', glow: 0.5,
        p: { radius: front, breakup: u => u * u }, alpha: u => 1 - u ** 3,
      });
    }
    fx.shape(ring, {
      name: 'recoil', space: 'ground', at: 0.04, dur: travel * 0.75, size: r * 0.79,
      color: 'secondary', color2: 'primary', glow: 0.34,
      p: { radius: ramp(0.13, 0.86, ease.outCubic), width: u => width * 1.4 * (1 - u) },
      alpha: flat ? 1 : fall(0.2),
    });

    // Each pointed bow rides the same front. Its shoulders trail behind the tip.
    for (let i = 0; i < n; i++) {
      const angle = (i + 0.5) * 2 * Math.PI / n;
      fx.ribbon({
        name: 'crests', space: 'ground', dur: travel * 0.84,
        path: (s, u) => {
          const t = 2 * s - 1;
          const a = angle + t * 2.45 / n;
          const d = r * front(u * 0.84) * (1.15 - 0.22 * Math.abs(t));
          return [Math.cos(a) * d, Math.sin(a) * d];
        },
        width: u => r * width * (0.3 + 0.7 * Math.sin(Math.PI * Math.sqrt(u))) * (1 - u * u),
        taper: s => Math.sin(Math.PI * s), color: ['primary', 'accent', 'primary'],
        glow: 0.65, alpha: flat ? 1 : fall(0.35),
      });
    }

    const speed = launch * r;
    const size = sparkSize * k;
    fx.sprites({
      name: 'sparks', space: 'ground', at: travel * 0.17, emit: 0.035, sprite: 'spark',
      count: count * fx.intensity, from: { shape: 'ring', r: r * 0.51 }, spread: 0.12,
      speed: [speed * 4.7, speed * 7.2], drag: 7.2, life: [0.23, 0.43],
      size: [size * 0.95, size * 1.55], aspect: [3.2, 5.4], sizeOver: fall(0.36),
      color: ['core', 'accent', 'primary'], glow: 0.9,
    });
    fx.sprites({
      name: 'cinders', space: 'ground', at: travel * 0.36, emit: 0.055, sprite: 'mote',
      count: count * 0.75 * fx.intensity, from: { shape: 'ring', r: r * 0.74 },
      speed: [speed * 0.6, speed * 1.9], drag: 4.8, gravity: 1.4 * k, life: [0.16, 0.38],
      size: [size * 0.75, size * 1.5], sizeOver: fall(0.24),
      color: ['accent', 'primary', 'secondary'], glow: 0.65,
    });
    fx.feel({ shake: 0.24, hitstop: 32 });
    fx.sound('hit');
  },
});
