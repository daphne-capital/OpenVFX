import { defineEffect, ease, fall, keys, TAU } from '../../core/index.ts';
import { triangleCarapace, tripleQuill } from '../../shapes/triangle-spines.ts';

export default defineEffect({
  id: 'shield.triangle-spines',
  title: 'Triangle shell grows three spines',
  category: 'shield',
  use: 'Centre on a defender when a block hardens into a three-pointed counterattack.',
  find: {
    en: ['triangle shell grows three spines', 'triangular shield sprouts spikes', 'three corner thorns', 'spiked counter guard'],
    zh: ['三角甲壳长出三根尖刺', '三角刺盾', '尖刺反击', '护盾生长'],
  },
  events: ['hit.blocked', 'shield.hit'],
  timing: 'once',
  duration: 1.2,
  attack: 0.44,
  extent: 2.12,
  extentMax: 2.85,
  kind: 'growth',
  objects: ['shell'],
  elemental: true,
  params: {
    radius: { default: 1.28, min: 0.95, max: 1.6, about: 'Size of the triangular shell before the spines emerge.' },
    opening: { default: 0.46, min: 0.24, max: 0.62, about: 'Fraction of the shield left open at the centre.' },
    length: { default: 0.96, min: 0.5, max: 1.42, about: 'Reach of each spine beyond its socket.' },
    breadth: { default: 0.19, min: 0.11, max: 0.28, about: 'Half-width of the spine at its base relative to shell size.' },
    growTime: { default: 0.32, min: 0.16, max: 0.52, about: 'Seconds for the three spines to extend and lock.' },
    sparks: { default: 5, min: 2, max: 10, about: 'Number of sparks thrown off each socket as it opens.' },
  },
  variants: {
    needles: {
      about: 'Long slender ice needles burst from a narrow rim for a quick riposte.',
      colors: ['#49cfff', '#3849ad', '#affffc'], speed: 1.24,
      params: { length: 1.38, breadth: 0.12, opening: 0.6, growTime: 0.2 },
    },
    bulwark: {
      about: 'A broad bronze guard with short teeth braces for a heavy blow.',
      colors: ['#d88b3e', '#78334a', '#ffda80'],
      params: { radius: 1.57, length: 0.56, breadth: 0.27, opening: 0.25, sparks: 9 },
    },
    briar: {
      about: 'A small green thorn shield grows slowly without the shower of sparks.',
      colors: ['#6cdb65', '#175466', '#eff98e'],
      params: { radius: 0.98, growTime: 0.51, length: 0.82 }, parts: { sparks: { off: true } },
    },
  },
  build(fx) {
    const { radius, opening, length, breadth, growTime, sparks } = fx.p as Record<
      'radius' | 'opening' | 'length' | 'breadth' | 'growTime' | 'sparks', number>;
    const k = Math.sqrt(fx.intensity);
    const turn = (fx.rand.next() - 0.5) * 0.25;
    const root = 0.69 * radius;
    const reach = (root + length) / 0.94;
    const start = 0.21;
    const lock = start + growTime;
    const close = keys([0, 1], [0.82, 1], [0.9, 0.45], [0.96, 0]);
    const open = keys([0, 0], [0.08, 0.88], [0.13, 1.04], [0.17, 1]);
    const retract = keys([0, 1], [0.68, 1], [0.81, 0]);
    const size = (u: number) => k * open(u) * close(u);
    const extension = (u: number) => ease.outCubic(Math.min(1, Math.max(0, (1.2 * u - start) / growTime))) * retract(u);

    // Both quads share the same pulse, so the sockets stay closed around the roots.
    fx.shape(tripleQuill, {
      name: 'spines', size: u => reach * size(u), rot: turn,
      color: 'accent', color2: 'secondary', color3: 'core', glow: 0.2,
      p: { root: root / reach, breadth: breadth * radius / reach, growth: extension },
      alpha: u => Math.min(1, extension(u) * 8),
    });
    fx.shape(triangleCarapace, {
      name: 'shell', size: u => radius * size(u), rot: turn,
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.12,
      p: { opening, gleam: u => (1.2 * u - lock) * 6 },
    });
    for (let i = 0; i < 3; i++) {
      const dir = turn + Math.PI / 2 + i * TAU / 3;
      fx.sprites({
        name: 'sparks', at: start, count: Math.round(sparks * fx.intensity), emit: 0.07,
        from: { shape: 'point', at: [k * root * Math.cos(dir), k * root * Math.sin(dir)] },
        sprite: 'spark', dir, spread: 2.6, speed: [2.5 * k, 4.6 * k], drag: 3.6, gravity: 1.6,
        life: [0.21, 0.42], size: [0.048, 0.085], aspect: [1.5, 2.8], sizeOver: fall(0.34),
        color: ['core', 'accent', 'primary'], glow: 0.7,
      });
    }
    fx.sound('shield', { volume: 0.62 });
    fx.sound('hit', { at: lock, pitch: 1.3, volume: 0.37 });
    fx.feel({ at: lock, shake: 0.055 });
  },
});
