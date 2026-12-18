import { defineEffect } from '../../core/index.ts';

// Hold each heat level for a full beat. Only the last, cold sliver shrinks away.
function heat(u: number, beats: number, depth: number) {
  const stage = Math.floor(Math.min(1, u / 0.9) * beats);
  return (1 - depth * stage / beats) * Math.min(1, (1 - u) * 10);
}

export default defineEffect({
  id: 'fire.stepped-embers',
  title: 'Stepped dimming fire embers',
  category: 'fire',
  use: 'Place where a heavy blow scatters a dying fire so the last cinders lift free and lose their heat in distinct steps.',
  find: {
    en: ['stepped dimming fire embers', 'embers cooling in stages', 'dying fire sparks', 'stair step ember fade', 'fading cinders'],
    zh: ['阶梯式变暗的火星', '分段熄灭的余烬', '逐级冷却的炭火', '飘起的火星'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.6, elemental: true,
  extent: 1.65, extentMax: 2.45, center: [0, 0.74],
  kind: 'motes', objects: [],
  params: {
    count: { default: 34, min: 18, max: 56, about: 'Number of cinders in the rising cloud.' },
    radius: { default: 0.87, min: 0.45, max: 1.24, about: 'Half span of the pockets of hot ash.' },
    size: { default: 0.105, min: 0.075, max: 0.15, about: 'Width of the individual glowing flakes.' },
    buoyancy: { default: 1.5, min: 0.65, max: 2.2, about: 'Upward acceleration of loose embers.' },
    drift: { default: 0.48, min: 0.18, max: 0.75, about: 'How fast the flakes fan out from each pocket.' },
    steps: { default: 4, min: 2, max: 7, about: 'Number of abrupt drops in brightness before extinction.' },
    cooling: { default: 0.87, min: 0.55, max: 0.97, about: 'Fraction of the initial heat lost in the stepped drops.' },
    life: { default: 1.42, min: 1.05, max: 1.5, about: 'Seconds the longest lived embers stay alight.' },
  },
  variants: {
    banked: { about: 'A wide, low bed of heavy coals dims in two long beats.', params: { steps: 2, count: 22, size: 0.145, radius: 1.18, buoyancy: 0.68, drift: 0.2 } },
    updraft: { about: 'A narrow chimney sends a thick shower of fine sparks aloft.', params: { radius: 0.46, count: 54, size: 0.078, buoyancy: 2.15, steps: 6 } },
    ghostFire: { about: 'Cold blue flecks hang above a spent magical fire.', colors: ['#57caf7', '#5943c2', '#77ffe3'], speed: 0.72, params: { drift: 0.72, steps: 3, cooling: 0.72 } },
  },
  build(fx) {
    const { count, radius, size, buoyancy, drift, steps, cooling, life } = fx.p as Record<
      'count' | 'radius' | 'size' | 'buoyancy' | 'drift' | 'steps' | 'cooling' | 'life', number>;
    const beats = Math.round(steps);
    const dim = (u: number) => heat(u, beats, cooling);
    const shrink = (u: number) => (0.45 + 0.55 * Math.sqrt(dim(u))) * Math.min(1, (1 - u) * 10);
    const n = count * fx.intensity;
    const flake = size * (1 - 0.24 * fx.look.solid);
    const lean = fx.rand.range(-0.12, 0.12);
    for (let i = -1; i <= 1; i++) {
      const x = radius * (0.65 * i + lean);
      const y = fx.rand.range(-0.07, 0.08);
      const from = { shape: 'disc' as const, at: [x, y] as [number, number], r: radius * 0.32 };
      const cloud = { shape: 'disc' as const, at: [x, y + (i === 0 ? 0.38 : 0.19)] as [number, number], r: radius * 0.45 };
      const weight = i === 0 ? 0.44 : 0.28;
      fx.sprites({
        name: 'coals', from, count: n * weight * 0.74, sprite: 'shard',
        life: life * 0.81, speed: [0.03, drift * 0.36], drag: 2.4, gravity: -buoyancy * 0.24,
        size: [size * 0.8, size * 1.35], rot: [-0.52, 0.52], aspect: [1.15, 1.95],
        color: 'secondary', sizeOver: shrink, alphaOver: dim, glow: 0.48,
      });
      fx.sprites({
        name: 'embers', from: cloud, count: n * weight, sprite: 'mote', life,
        speed: [drift * 0.25, drift], gravity: -buoyancy * 0.84, drag: 2.25,
        size: [flake * 0.64, flake * 1.25], aspect: [1, 1.45], rot: [-2.8, 2.8],
        color: i === 0 ? 'accent' : 'primary', alphaOver: dim, sizeOver: shrink, glow: 0.82,
      });
      fx.sprites({
        name: 'sparks', from, at: life * 0.055, count: n * weight * 0.7, sprite: 'spark',
        life: life * 0.84, speed: [drift * 0.5, drift * 1.28], gravity: -buoyancy * 1.35, drag: 1.85,
        size: [size * 0.42, size * 0.76], aspect: [1.35, 2.45],
        color: ['core', 'accent', 'accent'], alphaOver: dim, sizeOver: shrink, glow: 0.86,
      });
    }
    fx.sound('hit', { volume: 0.12, pitch: 1.4 });
  },
});
