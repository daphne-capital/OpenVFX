import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { billow } from '../../shapes/matter.ts';

// Run the expanding fan backwards. The lowest clods return first; the high lip
// of the wake hangs for a moment before winding down to the same contact patch.
function rewind(calm: boolean) {
  return function build(fx: Fx) {
    const { length, height, puffSize, count, pull, grit, tread } = fx.p as Record<
      'length' | 'height' | 'puffSize' | 'count' | 'pull' | 'grit' | 'tread', number>;
    const k = Math.sqrt(fx.intensity);
    const reach = length * (calm ? 0.59 : 1);
    const rise = height * (calm ? 0.62 : 1);
    const end = 0.99 * pull;
    const lobes = Math.round(count);
    const flat = fx.look.solid > 0;

    // The paired, staggered cuts of a knobby tread erase from the far end.
    for (let i = 0; i < 12; i++) {
      const d = (i + 0.55) / 12;
      const x = -reach * d;
      const dur = end * (0.99 - 0.53 * d);
      const bite = fx.rand.range(0.85, 1.12) * tread;
      for (const side of [-1, 1]) {
        fx.ribbon({ name: 'tread', dur, segments: 3,
          path: s => [x + (0.14 * s + side * 0.02) * bite, side * (0.019 + 0.155 * s) * bite - 0.15],
          width: u => 0.112 * bite * Math.min(1, u * 12, (1 - u) * 4),
          taper: s => 1 - 0.32 * s, color: side < 0 ? 'secondary' : 'accent', glow: 0 });
      }
    }

    for (let i = lobes - 1; i >= 0; i--) {
      const d = (i + fx.rand.range(0.25, 0.8)) / lobes;
      const high = i % 3 !== 1;
      const y = (high ? rise * Math.pow(d, 0.83) : rise * 0.21 * d) * fx.rand.range(0.76, 1.16);
      const r = puffSize * (0.46 + 0.73 * d) * fx.rand.range(0.85, 1.16) * Math.sqrt(k);
      const spin = fx.rand.range(-0.4, 0.4);
      const dur = end * (0.71 + 0.27 * d + fx.rand.range(-0.045, 0.045));
      const left = (u: number) => (1 - u ** (calm ? 1.1 : 1.85)) ** 1.45;
      const size = (u: number) => r * Math.min(1, 0.62 + u * 4) * left(u) ** 0.45;
      fx.shape(billow, { name: high ? 'plume' : 'groundRoll', dur,
        pos: u => [-reach * d * left(u), (y + 0.23 * r) * left(u) ** 1.25],
        size: [u => 1.18 * size(u), u => (high ? 0.94 : 0.62) * size(u)],
        rot: u => spin + (calm ? 0.12 : 0.68) * u,
        color: high ? 'secondary' : 'accent', color2: high ? 'primary' : 'secondary',
        color3: high ? 'accent' : 'primary', glow: 0,
        alpha: u => (flat ? 1 : 0.86) * Math.min(1, 0.25 + 6 * u, 6 * (1 - u)),
        p: { age: u => 0.68 * left(u), light: u => 0.3 + 0.65 * u } });
    }

    // Narrow streams peel away from the wake, then slip under the tire.
    for (let i = 0; i < 5; i++) {
      const span = reach * fx.rand.range(0.55, 1);
      const h = rise * (0.15 + 0.23 * i);
      fx.ribbon({ name: 'slipstream', at: end * (0.09 + i * 0.07), dur: end * 0.61,
        path: s => [-span * (1 - s), h * (1 - s) ** 1.65 + 0.05 * (1 - s)],
        tail: u => 1 - (1 - u ** 1.55) ** 1.5, head: u => Math.min(1, 1.39 - (1 - u ** 1.55) ** 1.5),
        width: u => puffSize * (calm ? 0.036 : 0.061) * Math.sin(Math.PI * u),
        taper: s => 0.18 + 0.82 * Math.sin(s * Math.PI),
        color: ['secondary', 'accent', 'core'], glow: 0.12 });
    }

    // Solve the launch velocity for a reverse ballistic arc. The engine can
    // still deflect the debris with the game's own wind, gravity or floor.
    const clods = Math.max(4, Math.round(grit * fx.intensity));
    for (let i = 0; i < clods; i++) {
      const x = reach * fx.rand.range(0.18, 1.06);
      const y = rise * fx.rand.range(0.05, 1.18) * Math.sqrt(x / reach);
      const at = end * fx.rand.range(0, 0.39);
      const life = end * fx.rand.range(0.73, 1) - at;
      const gravity = 6.8 * rise / (end * end);
      const vx = x / life;
      const vy = 0.5 * gravity * life - y / life;
      fx.sprites({ name: 'grit', at, count: 1, life, sprite: i % 3 ? 'shard' : 'mote',
        from: { shape: 'point', at: [-x, y] }, gravity, dir: Math.atan2(vy, vx), spread: 0,
        speed: Math.hypot(vx, vy), size: [0.035 * k, 0.085 * k], aspect: [1, 1.7],
        sizeOver: u => Math.min(1, u * 7, (1 - u) * 5),
        color: i % 2 ? 'accent' : 'secondary', glow: 0 });
    }
    fx.sound('whoosh', { at: end * 0.22, pitch: 0.78, volume: 0.42 });
    fx.sound('hit', { at: end * 0.91, pitch: 0.76, volume: 0.18 });
  };
}

export default defineEffect({
  id: 'earth.dirt-bike-dust-rewind',
  title: 'Dirt bike dust rewind',
  category: 'earth', kind: 'vapour', objects: [],
  use: 'Place at the rear tire of a right-facing dirt bike during a rewind to pull its dust and gravel back into the tread.',
  find: {
    en: ['rewinding dirt bike dust', 'reverse motocross roost', 'dirtbike tire dust sucked back', 'undo skid trail', 'rewind gravel spray'],
    zh: ['越野摩托车扬尘倒放', '尘土倒流', '轮胎卷回沙尘', '撤销车辙', '碎石倒飞'],
  },
  events: ['land.heavy'], timing: 'once', duration: 1.15,
  center: [-1.95, 0.74], extent: 3.05, extentMax: 4.35,
  params: {
    length: { default: 3.65, min: 2.35, max: 4.6, about: 'Distance behind the wheel where the wake starts.' },
    height: { default: 1.48, min: 0.68, max: 2.2, about: 'Height of the upper curl and airborne gravel.' },
    puffSize: { default: 0.89, min: 0.55, max: 1.1, about: 'Radius of the rolling dust pockets.' },
    count: { default: 10, min: 7, max: 12, about: 'Number of lobes along the dusty fan.' },
    pull: { default: 1, min: 0.68, max: 1.1, about: 'Time taken to reel the wake back into the tire.' },
    grit: { default: 26, min: 10, max: 46, about: 'Number of loose stones returning to the contact patch.' },
    tread: { default: 1, min: 0.55, max: 1.55, about: 'Width and depth of the paired tire prints.' },
  },
  variants: {
    redClay: { about: 'A heavy red clay roost hangs high before rolling back down.',
      colors: ['#df7942', '#792f27', '#ffca75'], params: { height: 2.1, puffSize: 1.07, count: 12, pull: 1.09 } },
    gravel: { about: 'A short, stony skid snaps back on hard ground.',
      colors: ['#abb1b2', '#47505d', '#e8dbb7'], params: { length: 2.55, height: 0.85, grit: 46, puffSize: 0.57, pull: 0.76 } },
    dune: { about: 'A long low veil of fine sand folds back over a faint track.',
      colors: ['#e1a54f', '#985b34', '#ffe4a5'], params: { length: 4.48, height: 0.8, tread: 0.61, count: 12 }, parts: { grit: { off: true } } },
  },
  build: rewind(false), reduced: rewind(true),
});
