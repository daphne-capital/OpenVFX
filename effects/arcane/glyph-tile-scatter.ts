import { defineEffect, ease, keys } from '../../core/index.ts';
import { glyphTile } from '../../shapes/arcane-glyph-tile.ts';

export default defineEffect({
  id: 'arcane.glyph-tile-scatter',
  title: 'Glyph tile scatter',
  category: 'arcane',
  use: 'Play at the centre of a broken seal or cleared puzzle group to scatter its coloured rune tiles.',
  find: {
    en: ['colored glyph tiles scatter', 'rune tile burst', 'flying symbol squares', 'magic tiles fly apart', 'puzzle piece scatter'],
    zh: ['彩色符文方块四散', '符文砖飞散', '魔法方块爆开', '消除符号方块'],
  },
  events: ['hit.heavy', 'hit.crit'],
  timing: 'once', duration: 1.05, extent: 2.55, extentMax: 3.55,
  kind: 'spray', objects: [], elemental: true,
  params: {
    count: { default: 8, min: 5, max: 12, about: 'Number of inscribed tiles thrown from the centre.' },
    radius: { default: 2.1, min: 1.45, max: 2.95, about: 'Reach of the outermost tiles in units.' },
    tileSize: { default: 0.38, min: 0.27, max: 0.5, about: 'Half-size of a tile before its corners are clipped.' },
    spin: { default: 2.3, min: 0.35, max: 5.5, about: 'Maximum turn in radians as each tile spins away.' },
    stroke: { default: 0.09, min: 0.06, max: 0.14, about: 'Thickness of the inset symbols relative to their tiles.' },
    bend: { default: 0.24, min: 0.04, max: 0.55, about: 'Angle swept by the curved flight paths in radians.' },
    wake: { default: 0.16, min: 0.075, max: 0.25, about: 'Width in units of each trailing brushstroke.' },
    sparks: { default: 16, min: 6, max: 30, about: 'Number of sparks released as the seal breaks.' },
  },
  variants: {
    relics: {
      about: 'Five large brass and jade seals drift apart slowly for a rare reward.',
      colors: ['#28bf95', '#23678c', '#ffba41', '#ffedb1'], speed: 0.76,
      params: { count: 5, tileSize: 0.5, spin: 0.55, radius: 1.8, sparks: 9 },
    },
    pinwheel: {
      about: 'A dense wheel of tiny tiles spins out on broad curling tails.',
      params: { count: 12, spin: 5.2, bend: 0.55, wake: 0.17, tileSize: 0.29, radius: 2.75 },
    },
    quickClear: {
      about: 'A compact pink and yellow snap clears a small puzzle match without long trails.',
      colors: ['#ff547c', '#8733ad', '#ffd34f', '#fff3de'], speed: 1.45, scale: 0.8,
      params: { count: 6, radius: 1.48, sparks: 24, stroke: 0.12 }, parts: { wakes: { off: true } },
    },
  },
  build(fx) {
    const { count, radius, tileSize, spin, stroke, bend, wake, sparks } = fx.p as Record<
      'count' | 'radius' | 'tileSize' | 'spin' | 'stroke' | 'bend' | 'wake' | 'sparks', number>;
    const calm = fx.reduced;
    const k = Math.sqrt(fx.intensity);
    const n = Math.max(3, Math.round(count * Math.min(1.25, k) * (calm ? 0.72 : 1)));
    const phase = fx.rand.angle();
    const hand = fx.rand.next() < 0.5 ? -1 : 1;
    const roles = ['primary', 'secondary', 'accent'] as const;
    const first = Math.floor(fx.rand.next() * 4);
    const flights = Array.from({ length: n }, (_, i) => {
      const side = i % 2 === 0 ? 1 : -1;
      const heading = phase + (i + 0.48 * (fx.rand.next() - 0.5)) * 2 * Math.PI / n;
      const reach = radius * k * ((side > 0 ? 0.82 : 0.56) + fx.rand.next() * 0.18) * (calm ? 0.78 : 1);
      const arc = hand * bend * (0.6 + fx.rand.next() * 0.4) * (calm ? 0.1 : 1);
      const start = 0.08 * fx.rand.next();
      const dur = 0.77 + 0.17 * fx.rand.next();
      const tilt = (fx.rand.next() - 0.5) * 0.6;
      const turn = side * spin * (0.5 + 0.5 * fx.rand.next()) * (calm ? 0.08 : 1);
      const size = 1.45 * tileSize * k * (0.89 + 0.2 * fx.rand.next());
      const pos = (u: number): [number, number] => {
        const t = ease.outCubic(u);
        const r = reach * (calm ? 0.79 + 0.21 * t : 0.055 + 0.8 * t + 0.145 * u);
        const a = heading + arc * (t - 1);
        return [r * Math.cos(a), r * Math.sin(a)];
      };
      return { pos, start, dur, tilt, turn, size, color: roles[i % 3]!, trim: roles[(i + 1) % 3]! };
    });

    for (const { start, dur, pos, color } of flights) {
      fx.ribbon({
        name: 'wakes', at: start, dur, color: ['secondary', color], glow: 0.42,
        head: 1, tail: 0,
        path: (s, u) => pos(u - (1 - s) * Math.min(u, 0.33)),
        width: keys([0, 0], [0.14, wake * k], [0.34, wake * k * 0.87], [0.58, 0], [1, 0]),
        taper: s => s * (2 - s),
      });
    }
    // Small enamel splinters leave the opening between the moving tiles.
    const speed = radius * k * (calm ? 1.1 : 3.7);
    fx.sprites({
      name: 'sealSparks', at: 0.12, count: sparks * fx.intensity, emit: 0.08, life: [0.23, 0.47],
      from: { shape: 'ring', r: radius * 0.09 * k }, sprite: 'shard', spread: 0.36,
      speed: [speed * 0.42, speed], gravity: 1.3, drag: 4.6, size: [tileSize * 0.12, tileSize * 0.21],
      aspect: [1.3, 2.4], sizeOver: keys([0, 0.65], [0.17, 1], [0.6, 0.52], [1, 0]),
      color: ['core', 'accent', 'primary'], glow: 0.48,
    });

    for (const [i, tile] of flights.entries()) {
      const { start, dur, pos, tilt, turn, size, color, trim } = tile;
      fx.shape(glyphTile, {
        name: 'tiles', at: start, dur, pos, rot: u => tilt + turn * (1 - (1 - u) ** 2),
        size: keys([0, 0], [0.14, size * 0.76], [0.26, size * 1.04], [0.39, size], [0.63, size * 0.97], [0.83, size * 0.62], [1, 0]),
        color, color2: trim, color3: 'core', glow: 0.06,
        p: { sigil: (i + first) % 4, weight: stroke, glint: u => 0.34 * Math.cos(tilt + turn * u) },
      });
    }
    fx.sound('hit');
    fx.feel({ shake: 0.08 });
  },
});
