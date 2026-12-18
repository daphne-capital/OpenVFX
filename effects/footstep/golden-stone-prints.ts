import { defineEffect, ease, keys } from '../../core/index.ts';
import { stonePrint } from '../../shapes/golden-stone-prints.ts';

export default defineEffect({
  id: 'footstep.golden-stone-prints',
  title: 'Golden stone footprints',
  category: 'footstep',
  use: 'Place between two steps on a stone path to reveal a hidden route as gold light fills each print from heel to toe.',
  find: {
    en: ['stone footprints blooming gold light', 'golden footsteps', 'glowing barefoot tracks', 'magic trail on stone', 'gilded heel and toes'],
    zh: ['石头脚印绽放金光', '金色足迹', '发光的赤脚印', '石板上的魔法脚印', '金光引路'],
  },
  events: ['footstep'],
  timing: 'once', duration: 1.65, extent: 1.64, extentMax: 2.05,
  kind: 'glow', objects: ['stone'],
  params: {
    size: { default: 1, min: 0.78, max: 1.15, about: 'Scale of each carved footprint and its light.' },
    stride: { default: 0.79, min: 0.36, max: 1.2, about: 'Forward distance from the first heel to the second.' },
    stance: { default: 1.08, min: 0.95, max: 1.46, about: 'Sideways spacing of the two steps.' },
    interval: { default: 0.32, min: 0.14, max: 0.46, about: 'Seconds between the two stone taps.' },
    arch: { default: 0.185, min: 0.125, max: 0.235, about: 'Width of the bridge between heel and forefoot.' },
    bloom: { default: 0.115, min: 0.055, max: 0.145, about: 'How far the luminous edge spreads beyond the print.' },
    travel: { default: 0.36, min: 0.2, max: 0.54, about: 'Seconds for the gold seam to reach the tips of the toes.' },
    motes: { default: 9, min: 3, max: 18, about: 'Number of flecks shaken free by each step.' },
  },
  variants: {
    moonstone: { about: 'Cool silver tracks with a long wash of blue for a moonlit path.', colors: ['#84dfff','#30428d','#94b4ff','#f4ffff'], params: { travel: 0.54, bloom: 0.145, motes: 5 } },
    sprint: { about: 'Quick narrow steps with scattered flecks for a fleeing scout.', speed: 1.4, params: { size: 0.82, stride: 1.17, stance: 0.95, interval: 0.17, motes: 15 } },
    embers: { about: 'Heavy coals burn through the stone beneath a slow walker.', colors: ['#ff7324','#87283c','#ffbd38','#fff3b5'], params: { interval: 0.45, arch: 0.23, size: 1.13, motes: 17, stride: 0.48 } },
  },
  build(fx) {
    const { size, stride, stance, interval, arch, bloom, travel, motes } = fx.p as Record<'size' | 'stride' | 'stance' | 'interval' | 'arch' | 'bloom' | 'travel' | 'motes', number>;
    const flat = fx.look.solid > 0;
    const scale = size * Math.pow(fx.intensity, 0.16);
    const life = 1.13;
    const stamp = keys([0, 0.62], [0.085, 1.035], [0.16, 1], [0.68, 1], [0.8, 0.89], [0.96, 0]);
    for (const side of [-1, 1]) {
      const at = side < 0 ? 0 : interval;
      const pos = [side * stance * 0.5, side * stride * 0.5] as const;
      const rot = -side * fx.rand.range(0.08, 0.21);
      const base = { at, pos, rot, space: 'ground' as const, dur: life, size: (u: number) => scale * stamp(u) };
      const carving = { side, arch, grain: fx.rand.range(0, 8), front: (u: number) => -0.83 + 1.85 * Math.min(1, u * life / travel, Math.max(0, (0.88 - u) / 0.31)) };
      fx.shape(stonePrint, {
        ...base, name: 'bloom', color: 'gold', color2: 'accent', glow: flat ? 0 : 0.74,
        p: { ...carving, band: 2, reach: u => bloom * ease.outCubic(Math.min(1, u * 2.6)) * Math.max(0, Math.min(1, (0.62 - u) / 0.22)) },
        alpha: flat ? u => u < 0.62 ? 1 : 0 : keys([0, 0], [0.17, 0.8], [0.33, 0.65], [0.62, 0]),
      });
      fx.shape(stonePrint, {
        ...base, name: 'stone', color: 'secondary', color2: 'accent', color3: 'gold',
        p: { ...carving, band: 0 }, glow: 0,
      });
      fx.shape(stonePrint, {
        ...base, name: 'inlay', color: 'gold', color2: 'accent', color3: 'core',
        p: { ...carving, band: 1 }, glow: flat ? 0 : 0.32,
        alpha: flat ? 1 : keys([0, 1], [0.44, 1], [0.68, 0.74], [0.88, 0]),
      });
      fx.sprites({
        name: 'flecks', at: at + travel * 0.36, space: 'ground', sprite: 'flare', count: motes * fx.intensity,
        from: { shape: 'ring', at: pos, r: 0.48 * scale }, emit: 0.23, life: [0.28, 0.55],
        speed: [0.55 * scale, 1.42 * scale], drag: 3.4, spin: [-2, 2],
        size: [0.069 * scale, 0.126 * scale], sizeOver: keys([0, 0], [0.2, 1], [0.48, 0.84], [1, 0]),
        color: ['core', 'gold', 'accent'], glow: 0.78,
      });
      fx.light({ name: 'bloom', at, pos, dur: 0.72, radius: 0.89 * scale, color: 'gold', intensity: keys([0, 0], [0.35, 0.72], [1, 0]) });
      fx.sound('hit', { at, volume: 0.24, pitch: side < 0 ? 0.67 : 0.75 });
      fx.sound('sparkle', { at: at + travel * 0.58, volume: 0.32, pitch: side < 0 ? 1.08 : 1.32 });
    }
  },
});
