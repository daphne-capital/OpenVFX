import { defineEffect, ease, fall } from '../../core/index.ts';
import { pipeBarrel, pipeClamp, pipeFracture, pipeWeld } from '../../shapes/pipe-patch.ts';

const duration = 2.2;
const settle = (t: number) => 1 - ease.outCubic(Math.max(0, Math.min(1, (t - 1.82) / 0.36)));

export default defineEffect({
  id: 'tech.pipe-patch',
  title: 'Glowing pipe repair',
  category: 'tech',
  use: 'Place at a split in a pressurized conduit as a two-piece clamp snaps over the leak and a weld seals the joint.',
  find: {
    en: ['patching glowing cracked pipe', 'repair ruptured conduit', 'weld leaking pipeline', 'seal a pipe with a clamp', 'hot fissure repair sleeve'],
    zh: ['修补发光的破裂管道', '焊接管道裂缝', '管道堵漏', '抱箍抢修', '修复能量管线'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration,
  extent: 2.32,
  extentMax: 2.48,
  elemental: true,
  kind: 'sweep',
  objects: ['pipe', 'clamp'],
  params: {
    span: { default: 1.63, min: 1.23, max: 1.93, about: 'Distance from the split to each pipe socket.' },
    bore: { default: 0.48, min: 0.34, max: 0.62, about: 'Radius of the pipe and its fitted sleeve.' },
    gap: { default: 0.043, min: 0.023, max: 0.077, about: 'Thickness of the light escaping through the fracture.' },
    breadth: { default: 0.65, min: 0.49, max: 0.82, about: 'Half the width of the clamp and its weld.' },
    travel: { default: 0.72, min: 0.34, max: 1.16, about: 'Distance each half of the clamp travels to the joint.' },
    lockTime: { default: 0.94, min: 0.7, max: 1.1, about: 'Seconds until the jaws meet and welding starts.' },
    count: { default: 24, min: 8, max: 52, about: 'Total sparks thrown from the four stages of the weld.' },
    flare: { default: 0.31, min: 0.16, max: 0.46, about: 'Length of the rays at the moving weld point.' },
  },
  variants: {
    quickFix: { about: 'A narrow service line gets a fast spot weld with only a few sparks.', speed: 1.35, params: { span: 1.29, bore: 0.35, breadth: 0.5, count: 9, lockTime: 0.72 } },
    furnace: { about: 'A large hot main gets a wide copper sleeve and a shower of molten spatter.', colors: ['#ff9130', '#622643', '#ffcf52', '#fff8db'], params: { bore: 0.6, breadth: 0.81, gap: 0.071, count: 48, flare: 0.42 } },
    coldSeal: { about: 'A pale cryogenic line closes slowly without throwing sparks.', colors: ['#66f7ed', '#29499e', '#9dcaff'], speed: 0.8, params: { span: 1.9, travel: 1.08, lockTime: 1.09, flare: 0.18 }, parts: { sparks: { off: true } } },
  },
  build(fx) {
    const { span, bore, gap, breadth, travel, lockTime, count, flare } = fx.p as Record<'span' | 'bore' | 'gap' | 'breadth' | 'travel' | 'lockTime' | 'count' | 'flare', number>;
    const k = Math.sqrt(fx.intensity);
    const closeAt = lockTime - 0.52;
    const pass = 0.55;
    const fullSize = (u: number) => 2.3 * settle(u * duration);
    fx.shape(pipeBarrel, {
      name: 'pipe', dur: duration, size: fullSize, color: 'secondary', color2: 'primary', color3: 'core',
      p: { bore, span },
    });
    fx.shape(pipeFracture, {
      name: 'crack', dur: lockTime, size: 0.85, color: 'accent', color2: 'primary', color3: 'core', glow: 0.68,
      p: { bore, gap: u => gap * (1 + 0.2 * Math.sin(u * 10)), heat: u => 0.8 + 0.48 * Math.sin(u * 8) ** 2 },
    });
    fx.shape(pipeClamp, {
      name: 'clamp', at: closeAt, dur: duration - closeAt,
      size: u => 2.3 * settle(closeAt + u * (duration - closeAt)),
      color: 'accent', color2: 'secondary', color3: 'core',
      p: { bore, breadth, travel, reveal: u => Math.min(1, u * (duration - closeAt) / 0.14),
        shut: u => Math.min(1, u * (duration - closeAt) / 0.52) ** 2 },
    });
    fx.shape(pipeWeld, {
      name: 'weld', at: lockTime, dur: duration - lockTime,
      size: u => 1.25 * settle(lockTime + u * (duration - lockTime)),
      color: 'primary', color2: 'accent', color3: 'core', glow: 0.72,
      p: {
        breadth, progress: u => Math.min(1, u * (duration - lockTime) / pass),
        flare: u => flare * k * Math.max(0, Math.min(1, (pass + 0.14 - u * (duration - lockTime)) / 0.14)),
      },
    });
    for (let i = 0; i < 4; i++) {
      const s = (i + 0.5) / 4;
      fx.sprites({
        name: 'sparks', at: lockTime + i * pass / 4, emit: pass / 4, sprite: 'spark', count: count * fx.intensity / 4,
        from: { shape: 'point', at: [(2 * s - 1) * (breadth - 0.045), 0] },
        life: [0.24, 0.42], dir: Math.PI * 0.55, spread: 1.12, gravity: 9, speed: [4.8, 7.6], drag: 1.6,
        size: [0.052, 0.094], aspect: [2.2, 4.5], sizeOver: fall(0.46), color: ['core', 'accent', 'primary'], glow: 0.95,
      });
    }
    fx.feel({ at: lockTime, shake: 0.12 });
    fx.sound('hit', { at: lockTime });
  },
});
