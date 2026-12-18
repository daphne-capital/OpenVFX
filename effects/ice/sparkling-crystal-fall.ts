import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';

type Controls = 'count' | 'width' | 'drop' | 'size' | 'length' | 'twist' | 'glint' | 'powder';

function shower(fx: Fx<Controls>, calm: boolean) {
  const p = fx.p;
  const n = Math.round(p.count * fx.intensity);
  const scale = Math.sqrt(fx.intensity) / (1 + 0.46 * fx.look.solid);
  const distance = p.drop * (calm ? 0.36 : 1);
  const emerge = keys([0, 0], [0.12, 1], [0.72, 1], [0.87, 0.72], [1, 0]);

  // Fine ice hangs behind the larger prisms, picking up the colour of the sky.
  fx.sprites({
    name: 'frost', sprite: 'shard', count: p.powder * fx.intensity, emit: 0.83, life: [0.78, 1.12],
    from: { shape: 'box', w: p.width, h: 0.82, at: [0, distance * 0.34] },
    gravity: distance * 1.22, speed: [0.04, 0.32], rot: [0, Math.PI], spin: calm ? 0 : [-2, 2],
    size: [0.035 * scale, 0.085 * scale], aspect: [1.2, 2.3], sizeOver: emerge,
    color: ['secondary', 'accent', 'primary'], glow: 0.46,
  });

  // Each pass over a prism has exactly the same launch and acceleration. The narrow
  // front cut turns through the broad back face just as the reflected star opens.
  const offset = fx.rand.next();
  for (let i = 0; i < n; i++) {
    const lane = (offset + i * 0.618034) % 1;
    const x = (lane - 0.5) * p.width;
    const y = distance * fx.rand.range(0.32, 0.5);
    const life = fx.rand.range(0.94, 1.22);
    const at = 0.78 * (i + fx.rand.next()) / n;
    const angle = Math.PI / 2 + fx.rand.range(-0.52, 0.52);
    const spin = fx.rand.range(-1, 1) * p.twist * (calm ? 0.15 : 1);
    const width = p.size * scale * fx.rand.range(0.63, 1.15);
    const length = p.length * fx.rand.range(0.78, 1.15);
    const catchAt = fx.rand.range(0.24, 0.72);
    const flight = {
      count: 1, at, life, from: { shape: 'point' as const, at: [x, y] as const },
      dir: 0, spread: 0, speed: fx.rand.range(-0.22, 0.22), gravity: 1.84 * distance / (life * life),
      sizeOver: emerge, rot: angle, spin,
    };
    fx.sprites({
      ...flight, name: 'crystals', sprite: 'diamond', size: width, aspect: length,
      color: i % 2 === 0 ? 'secondary' : 'accent', glow: 0.12,
    });
    fx.sprites({
      ...flight, name: 'facets', sprite: 'diamond', size: width * 0.64, aspect: length * 1.37,
      rot: angle - 0.24 / length, color: ['primary', 'core', 'primary'], glow: 0.24,
    });
    const flash = keys([0, 0], [catchAt - 0.15, 0], [catchAt, 1], [catchAt + 0.18, 0], [1, 0]);
    const tip = angle + spin * life * catchAt;
    const reach = width * length * 0.44;
    fx.sprites({
      ...flight, name: 'glints', sprite: 'star', size: width * p.glint * 0.87, sizeOver: flash,
      from: { shape: 'point', at: [x + reach * Math.cos(tip), y + reach * Math.sin(tip)] },
      rot: 0.12, spin: calm ? 0 : 0.28, color: 'core', glow: 1,
    });
  }
  fx.sound('sparkle', { at: 0.22, volume: 0.36, pitch: 1.2 });
  fx.sound('sparkle', { at: 0.82, volume: 0.24, pitch: 1.52 });
}

export default defineEffect({
  id: 'ice.sparkling-crystal-fall',
  title: 'Sparkling falling ice crystals',
  category: 'ice',
  use: 'Centre a brief shower of tumbling, glittering ice shards over a freezing spell or a patch of winter sky.',
  find: {
    en: ['sparkling falling ice crystals', 'falling ice in light', 'glittering ice shower', 'diamond dust', 'twinkling frost shards'],
    zh: ['闪闪发光的冰晶飘落', '阳光下落冰', '冰晶雨', '钻石尘', '闪烁的冰屑'],
  },
  events: ['spell.cast'],
  timing: 'once', duration: 2.08, extent: 2.85, extentMax: 3.55,
  elemental: true, kind: 'drops', objects: [],
  params: {
    count: { default: 17, min: 8, max: 28, about: 'Number of large crystals released in the shower.' },
    width: { default: 3.6, min: 1.8, max: 4.8, about: 'Width of the band where ice forms, in units.' },
    drop: { default: 3.6, min: 2, max: 4.6, about: 'Fall distance in units before the crystals dwindle away.' },
    size: { default: 0.204, min: 0.105, max: 0.255, about: 'Typical half-width of a prism in units.' },
    length: { default: 1.96, min: 1.25, max: 2.7, about: 'Length relative to width, from chunky hail to needles.' },
    twist: { default: 1.36, min: 0.2, max: 3, about: 'Maximum tumble speed in radians per second.' },
    glint: { default: 1.95, min: 1.1, max: 2.8, about: 'Reach of each star reflection in crystal half-widths.' },
    powder: { default: 46, min: 16, max: 80, about: 'Number of flecks of frost in the distance.' },
  },
  variants: {
    sunlit: {
      about: 'Broad chunks of falling ice catch warm sunlight on their faces as they turn.',
      params: { length: 1.52, size: 0.25, count: 15, glint: 2.55, powder: 36 },
      colors: ['#65d9ff', '#2363b3', '#46a7df', '#fff1ab'],
    },
    needles: {
      about: 'A narrow rush of long, nearly vertical splinters for a freezing strike.',
      params: { width: 1.9, length: 2.65, twist: 0.26, size: 0.115, count: 25 }, speed: 1.48,
    },
    diamondDust: {
      about: 'A wide, slow drift of fine glitter over a frosted clearing.',
      params: { powder: 80, width: 4.6, drop: 2.3, size: 0.145, glint: 2.6, count: 27 }, speed: 0.64,
    },
  },
  build(fx) { shower(fx, false); },
  reduced(fx) { shower(fx, true); },
});
