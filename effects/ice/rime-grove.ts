import { bump, clamp01, defineEffect, ease, fade } from '../../core/index.ts';
import { rimePine } from '../../shapes/rime-pine.ts';

const duration = 2.4;

export default defineEffect({
  id: 'ice.rime-grove', title: 'Freezing wind through pines', category: 'ice',
  use: 'Place at the foot of a grove when a cold front blows across it and coats the branches in ice.',
  find: {
    en: ['freezing air band glazing trees', 'cold front sweeping through pines', 'ice wind', 'frost on branches', 'forest freeze', 'rime covered evergreens'],
    zh: ['寒气带掠过树林', '松树结冰', '冰风扫过森林', '树枝挂霜', '雾凇'],
  },
  events: ['spell.cast'], elemental: true, timing: 'once', duration,
  kind: 'sweep', objects: ['pines'], center: [0, 1.37], extent: 2.55, extentMax: 3.25,
  params: {
    spacing: { default: 1.42, min: 1.05, max: 1.86, about: 'Distance between neighbouring trunks in units.' },
    height: { default: 3.05, min: 2.2, max: 3.85, about: 'Height of the central pine in units.' },
    depth: { default: 0.19, min: 0.08, max: 0.32, about: 'Thickness of ice along each sloping bough relative to the crown.' },
    crossing: { default: 1.18, min: 0.78, max: 1.52, about: 'Seconds for the front to cross the grove.' },
    breadth: { default: 0.54, min: 0.28, max: 0.85, about: 'Half-height of the flowing band of air in units.' },
    count: { default: 12, min: 4, max: 25, about: 'Number of loose crystals swept off each crown.' },
    curl: { default: 0.17, min: 0.04, max: 0.33, about: 'Height of the rolling crest in the gust.' },
  },
  variants: {
    whiteout: { about: 'A thick rush of ice sweeps through tightly packed trees.', params: { breadth: 0.85, count: 24, depth: 0.3, spacing: 1.1, crossing: 0.86 } },
    hoarfrost: { about: 'A quiet breath leaves a thin silver crust on tall, widely spaced pines.', colors: ['#81b1cc', '#264674', '#beeaff', '#ffffff'], params: { spacing: 1.76, height: 3.72, depth: 0.1, crossing: 1.5, count: 5, breadth: 0.3 } },
    dusk: { about: 'A violet squall rolls low across a stand of dwarf pines at twilight.', colors: ['#8371ed', '#3b277a', '#fb93da', '#fff4ce'], params: { height: 2.25, curl: 0.31, spacing: 1.22, breadth: 0.38 } },
  },
  build(fx) {
    const { spacing, height, depth, crossing, breadth, count, curl } = fx.p as Record<'spacing' | 'height' | 'depth' | 'crossing' | 'breadth' | 'count' | 'curl', number>;
    const reach = spacing + 0.92;
    const start = 0.11;
    const calm = fx.reduced;
    const strength = Math.sqrt(fx.intensity);
    const phase = fx.rand.angle();
    const front = (time: number) => reach * (2 * (time - start) / crossing - 1);

    // Work from the back row forward. Each shell follows the same front in world space.
    for (const side of [-1, 1, 0]) {
      const x = spacing * side;
      const half = height * (side === 0 ? 0.5 : fx.rand.range(0.33, 0.425));
      const radius = 0.52 * half;
      const base = side === 0 ? 0 : fx.rand.range(0.03, 0.2);
      const seed = fx.rand.next();
      const arrival = start + crossing * (x + reach) / (2 * reach);
      const melt = (u: number) => ease.inOut(clamp01((duration * u - 1.74 - side * 0.09) / 0.47));
      const pos = [x, base + half] as const;
      const size = [radius, half] as const;
      const end = 2.21 + side * 0.09;
      const vanish = (u: number) => clamp01((end - duration * u) / 0.12);
      fx.shape(rimePine, {
        name: 'pines', dur: duration, pos, size, color: 'secondary', color2: 'primary',
        p: { seed, melt }, alpha: u => Math.min(clamp01(u / 0.055), vanish(u)), glow: 0,
      });
      fx.shape(rimePine, {
        name: 'glaze', dur: duration, pos, size, color: 'primary', color2: 'accent', color3: 'core',
        p: { seed, melt, depth, coat: 1, front: u => (front(duration * u) - x) / radius }, alpha: vanish, glow: 0.16,
      });
      fx.sprites({
        name: 'crystals', at: arrival, count: count * fx.intensity, emit: 0.19,
        from: { shape: 'line', from: [x - radius * 0.5, base + half * 0.64], to: [x + radius * 0.23, base + half * 1.85] },
        sprite: 'shard', life: [0.26, 0.58], speed: calm ? [0.1, 0.32] : [0.6, 2.5], dir: 0.15, spread: 1.1,
        gravity: 3, drag: 2.4, size: [0.044, 0.086], aspect: [1, 1.7], sizeOver: bump(0.18),
        color: ['core', 'accent', 'primary'], glow: 0.55,
      });
      fx.sound('chime', { at: arrival, pitch: 1.1 + 0.16 * side, volume: 0.24 });
    }

    // Different lengths and phases let the streams separate at the leading edge and braid in the wake.
    for (let i = -2; i <= 2; i++) {
      const offset = i * (i < 0 ? 0.35 : 0.47);
      const lag = 0.038 * Math.abs(i);
      const wave = phase + i * 1.2;
      const length = 0.44 - 0.08 * Math.abs(i) + fx.rand.range(-0.07, 0.045);
      const envelope = fade(0.14, 0.31);
      fx.ribbon({
        name: 'gust', at: start + lag, dur: crossing * (1 + length), segments: 34,
        head: u => clamp01(u * (1 + length)), tail: u => clamp01(u * (1 + length) - length),
        path: (s, u) => [reach * (2 * s - 1), height * 0.42 + breadth * offset + curl * (calm ? 0.18 : 1) * Math.sin(8.5 * s - 3 * u + wave)],
        width: u => (i === 0 ? 0.23 : Math.abs(i) === 1 ? 0.105 : 0.056) * strength * envelope(u),
        taper: s => Math.sin(Math.PI * s) ** 0.45,
        color: i % 2 ? ['secondary', 'primary', 'accent'] : ['primary', 'core', 'accent'], glow: 0.47,
      });
    }
    fx.sound('wind', { at: start, volume: 0.48, pitch: 1.18 / crossing });
  },
});
