import { defineEffect, fall, keys, ramp } from '../../core/index.ts';
import { flagstoneBed } from '../../shapes/flagstone-bed.ts';

function mend(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const { radius, gap, slide, fault, thickness, chips, seam } = fx.p as Record<'radius' | 'gap' | 'slide' | 'fault' | 'thickness' | 'chips' | 'seam', number>;
  const scale = radius * Math.sqrt(fx.intensity);
  const contact = 0.12 + slide;
  const size = keys([0, 0.73 * scale], [0.12, scale], [0.76, scale], [0.93, 0.4 * scale], [1, 0]);
  fx.shape(flagstoneBed, {
    name: 'stones', space: 'ground', dur: 1.48, size, glow: 0,
    color: 'primary', color2: 'secondary', color3: 'accent',
    p: {
      gap: gap * (calm ? 0.39 : 1), fault, depth: thickness,
      travel: u => Math.max(0, (u * 1.48 - 0.12) / slide) * 1.17,
    },
  });
  fx.shape(flagstoneBed, {
    name: 'seam', space: 'ground', at: contact, dur: 0.35, size: scale,
    color: 'accent', color2: 'core', glow: calm ? 0 : 0.48,
    p: { weld: 1, fault, phase: ramp(0, 1.08), cut: keys([0, seam], [0.48, seam], [1, 0]) },
  });
  fx.sprites({
    name: 'chips', sprite: 'shard', at: contact - 0.06, count: chips * fx.intensity,
    emit: 0.095, life: [0.22, 0.46], gravity: 11 * scale, drag: 2.1,
    size: [0.024 * scale, 0.05 * scale], sizeOver: fall(0.25), aspect: [1, 1.8],
    dir: Math.PI / 2, spread: 2.85, speed: [1.4 * scale, (calm ? 1.65 : 3.1) * scale],
    color: ['accent', 'primary', 'secondary'], glow: 0,
  });
  fx.feel({ at: contact, shake: 0.14 });
  fx.sound('hit', { at: contact });
}

export default defineEffect({
  id: 'earth.flagstone-mend',
  title: 'Cracked floor stones sliding together',
  category: 'earth',
  use: 'Place at the centre of a broken path as the flagstones slide back together and the fracture seals.',
  find: {
    en: ['cracked floor stones sliding together', 'repair broken pavement', 'closing ground fissure', 'flagstones rejoining', 'mend shattered stone tiles'],
    zh: ['开裂的地砖滑动合拢', '修复石板路', '地缝闭合', '碎石地面复原'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.55, extent: 2.05, extentMax: 2.55,
  kind: 'deform', objects: ['stones'],
  params: {
    radius: { default: 2, min: 1.45, max: 2.5, about: 'Scale of the damaged patch of pavement.' },
    gap: { default: 0.24, min: 0.12, max: 0.32, about: 'How far apart the two banks start.' },
    slide: { default: 0.54, min: 0.32, max: 0.72, about: 'Seconds until the last course locks in place.' },
    fault: { default: 0.113, min: 0.052, max: 0.16, about: 'Width of the zigzags along the fracture.' },
    thickness: { default: 0.064, min: 0.024, max: 0.105, about: 'Depth of the exposed stone edges.' },
    chips: { default: 16, min: 6, max: 32, about: 'Number of chips knocked loose on contact.' },
    seam: { default: 0.049, min: 0.022, max: 0.09, about: 'Thickness of the mineral vein as it seals.' },
  },
  variants: {
    courtyard: { about: 'Pale limestone paving closes gently with very little grit.', colors: ['#e2c89b', '#836044', '#fff1c8'], params: { slide: 0.71, thickness: 0.035, chips: 6, gap: 0.15 } },
    basalt: { about: 'Thick volcanic slabs grind across a wide burning rift.', colors: ['#746880', '#382c48', '#ff913b'], params: { thickness: 0.1, gap: 0.31, chips: 32, seam: 0.085 }, speed: 0.85 },
    quickPatch: { about: 'A small section of fractured paving snaps back into place.', scale: 0.72, speed: 1.35, params: { slide: 0.33, fault: 0.15, chips: 9 } },
  },
  build(fx) { mend(fx, false); },
  reduced(fx) { mend(fx, true); },
});
