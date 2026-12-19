import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import { ringFracture } from '../../shapes/ring-fracture.ts';

const duration = 1.18;

function repair(calm: boolean): Parameters<typeof defineEffect>[0]['build'] {
  return function build(fx) {
    const { count, radius, width, scatter, twist, snap, sparks, ray } = fx.p as Record<
      'count' | 'radius' | 'width' | 'scatter' | 'twist' | 'snap' | 'sparks' | 'ray', number>;
    const k = Math.sqrt(fx.intensity);
    const r = radius * k;
    const n = Math.round(count);
    const step = Math.PI * 2 / n;
    const first = fx.rand.angle();
    const motion = calm ? 0.26 : 1;
    const contact = snap / duration;
    const weight = keys([0, 0.45], [0.085, 1], [contact, 1], [contact + 0.035, 1.13],
      [contact + 0.12, 1], [0.71, 1], [0.93, 0], [1, 0]);
    const settle = keys([0, 1], [contact, 1], [contact + 0.042, 1 + 0.055 * motion],
      [contact + 0.12, 1], [0.75, 1], [0.95, 0.85], [1, 0.85]);
    const shine = keys([0, -1.2], [contact, -1.15], [contact + 0.31, 1.15], [1, 1.2]);
    // Once the edges meet, draw a single continuous face so antialiasing at
    // neighbouring cuts cannot leave pinholes in the repaired ring.
    const after = (u: number) => contact + (1 - contact) * u;
    fx.shape(ringFracture, {
      name: 'band', at: snap, dur: duration - snap, size: u => r * settle(after(u)) / 0.76,
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.21,
      alpha: u => Math.min(1, Math.max(0, (0.93 - after(u)) / 0.11)),
      p: { halfSpan: 3.6, width: u => width * 0.76 * weight(after(u)), join: 1,
        shine: calm ? -1.2 : u => shine(after(u)) },
    });
    let start = first;
    for (let i = 0; i < n; i++) {
      // Jitter boundaries rather than lengths: the last piece meets the first exactly.
      const end = first + step * (i + 1 + (i === n - 1 ? 0 : fx.rand.range(-0.17, 0.17)));
      const middle = (start + end) * 0.5;
      const reach = r * scatter * fx.rand.range(0.62, 1.05) * motion;
      const tilt = (i % 2 ? -1 : 1) * twist * fx.rand.range(0.4, 1) * motion;
      const power = fx.rand.range(1.9, 3.5);
      const gap = (t: number) => 1 - 0.27 * t - 0.73 * t ** power;
      const turn = (u: number) => middle + tilt * gap(u);
      // Rotate each piece about its own midpoint while its centre moves inward.
      fx.shape(ringFracture, {
        name: 'fragments', dur: snap, rot: turn, size: r / 0.76,
        pos: u => {
          const offset = r + reach * gap(u);
          return [offset * Math.cos(middle) - r * Math.cos(turn(u)),
            offset * Math.sin(middle) - r * Math.sin(turn(u))];
        },
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.21,
        p: { halfSpan: (end - start) / 2, width: u => width * 0.76 * weight(u * contact) },
      });
      const x = Math.cos(start), y = Math.sin(start);
      const size = ray * r * fx.rand.range(0.76, 1.2) * (calm ? 0.4 : 1);
      fx.ribbon({
        name: 'seams', at: snap, dur: 0.24, segments: 8, glow: 0.78,
        path: (s, u) => {
          const distance = r * (1 - 0.66 * width) + s * (1.28 * width * r + size * ease.outCubic(u));
          return [x * distance, y * distance];
        },
        width: u => r * width * 0.56 * (1 - u) ** 1.5,
        taper: s => Math.sin(s * Math.PI), color: ['accent', 'core', 'primary'],
      });
      fx.sprites({
        name: 'sparks', at: snap, emit: 0.045, from: { shape: 'point', at: [r * x, r * y] },
        count: sparks * fx.intensity, life: [0.18, 0.38], sprite: 'spark', dir: start, spread: 1.65,
        speed: [1.6 * r * motion, 4.1 * r * motion], drag: 4.8, gravity: 1.8 * motion,
        size: [0.052 * r, 0.084 * r], aspect: [1.5, 2.9], sizeOver: fall(0.26),
        color: ['core', 'accent', 'primary'], glow: 0.8,
      });
      start = end;
    }
    fx.sound('hit', { at: snap, volume: 0.74, pitch: 1.4 });
    fx.feel({ at: snap, shake: 0.065, hitstop: 18 });
    fx.signal('joined', snap);
  };
}

export default defineEffect({
  id: 'energy.broken-ring-snap', title: 'Broken ring pieces snapping together', category: 'energy',
  use: 'Play at the centre of a restored ward as its broken arcs snap into a single unbroken ring.',
  find: {
    en: ['broken ring pieces snapping together', 'shattered halo reassembles', 'ring fragments snap into place', 'repair a fractured circle', 'rejoin broken arcs'],
    zh: ['破碎圆环重新拼合', '光环碎片吸附复原', '断环修复', '弧段瞬间合拢'],
  },
  kind: 'rings', objects: [], elemental: true, events: ['debuff.clear'],
  timing: 'once', duration, extent: 2.38, extentMax: 4.6,
  params: {
    count: { default: 6, min: 3, max: 7, about: 'Number of matching fragments in the ring.' },
    radius: { default: 1.1, min: 0.78, max: 1.4, about: 'Radius of the joined circle in world units.' },
    width: { default: 0.31, min: 0.17, max: 0.43, about: 'Thickness of the bevelled band in ring radii.' },
    scatter: { default: 0.77, min: 0.38, max: 1.04, about: 'Initial separation in ring radii.' },
    twist: { default: 0.49, min: 0.08, max: 0.79, about: 'Maximum tilt of a loose arc in radians.' },
    snap: { default: 0.46, min: 0.3, max: 0.62, about: 'Seconds before the broken edges meet.' },
    sparks: { default: 4, min: 1, max: 8, about: 'Sparks released by each joint.' },
    ray: { default: 0.48, min: 0.18, max: 0.82, about: 'Length of the light escaping each seam in ring radii.' },
  },
  variants: {
    trinity: { about: 'Three thick amber arcs lock together to restore a heavy ward.',
      colors: ['#ffad32', '#a23516', '#fff4ad'], params: { count: 3, width: 0.43, snap: 0.58, ray: 0.74 } },
    silverThread: { about: 'A fine silver loop closes quickly with a quiet glint.',
      colors: ['#b1dafa', '#545ba3', '#f5ffff'], scale: 0.82, params: { width: 0.17, sparks: 1, snap: 0.31, scatter: 0.42 } },
    starburst: { about: 'Many scattered fragments reunite in a spray of long rays and sparks.',
      params: { count: 7, scatter: 1, twist: 0.7, sparks: 7, ray: 0.81 }, speed: 1.12 },
  },
  build: repair(false), reduced: repair(true),
});
