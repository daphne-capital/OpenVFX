import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import { powderBank, twigCradle } from '../../shapes/nest-dust-rings.ts';

export default defineEffect({
  id: 'earth.nest-dust-rings',
  title: 'Nest dust rings',
  category: 'earth',
  use: 'Place at a disturbed nest to send two small ripples of loose dust out from under the twigs.',
  find: {
    en: ['small dust rings from nest', 'nest dust ripples', 'bird nest stirring', 'hatching dust puffs', 'powder rings'],
    zh: ['鸟巢扬起小尘圈', '鸟窝震动', '孵化尘环', '扩散的灰尘'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 1.12,
  extent: 1.52,
  extentMax: 2.06,
  kind: 'rings',
  objects: ['nest'],
  params: {
    radius: { default: 1.24, min: 0.95, max: 1.68, about: 'Outer reach of the leading dust ring.' },
    thickness: { default: 0.09, min: 0.055, max: 0.135, about: 'Breadth of the rolling powder banks.' },
    interval: { default: 0.24, min: 0.14, max: 0.32, about: 'Seconds between the two disturbances.' },
    nestSize: { default: 0.55, min: 0.36, max: 0.7, about: 'Half-size of the little woven bowl.' },
    count: { default: 22, min: 10, max: 38, about: 'Number of soft clumps shaken loose per pulse.' },
    clump: { default: 0.115, min: 0.075, max: 0.165, about: 'Size of the powder clumps rolling just behind the edge.' },
    scatter: { default: 1, min: 0.6, max: 1.28, about: 'How far loose grains skip beyond the nest.' },
  },
  variants: {
    palePulse: {
      about: 'Two pale powder rings pulse out of bare ground for a quiet warning.',
      colors: ['#eadfce', '#b5a993', '#fff9e7'], parts: { nest: { off: true }, grit: { off: true } },
      params: { thickness: 0.115, interval: 0.31, count: 30 }, speed: 0.78,
    },
    hatchling: {
      about: 'A large straw nest gives a close double shiver as the eggs stir.',
      colors: ['#de9b4b', '#8f4d32', '#ffe4a5'], params: { nestSize: 0.69, radius: 1.04, interval: 0.16, clump: 0.08 },
    },
    sandBurst: {
      about: 'A wide, quick spray of ochre grit marks a hard landing on dry sand.',
      colors: ['#e8b468', '#aa6036', '#ffda8c'], parts: { nest: { off: true } }, speed: 1.3,
      params: { radius: 1.62, scatter: 1.26, thickness: 0.065, count: 37, clump: 0.145 },
    },
  },
  build(fx) {
    const { radius, thickness, interval, nestSize, count, clump, scatter } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const span = radius * k;
    for (let i = 0; i < 2; i++) {
      const at = i * interval;
      const reach = span * (1 - 0.17 * i);
      const dur = 0.71 - 0.04 * i;
      fx.shape(powderBank, {
        name: 'dustRings', space: 'ground', at, dur, size: reach * 1.2,
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
        p: {
          radius: u => 0.21 + 0.6 * ease.outCubic(u),
          breadth: thickness, curl: i ? -0.32 : 0.39,
          crumble: keys([0, 0.68], [0.16, 0.08], [0.48, 0.28], [0.82, 0.96], [1, 1.8]),
        },
      });
      const puff = clump * (1 - 0.29 * fx.look.solid);
      fx.sprites({
        name: 'clumps', space: 'ground', at, sprite: 'puff', count: count * fx.intensity,
        life: [0.44, dur], speed: [4.3 * reach, 5.6 * reach], drag: 5.4,
        size: [puff * 0.52, puff], sizeOver: keys([0, 0.15], [0.31, 1], [0.62, 0.82], [1, 0]),
        color: ['secondary', 'primary', 'accent'], alphaOver: fall(0.55), glow: 0,
      });
      fx.sprites({
        name: 'grit', at: at + 0.035, sprite: 'mote', count: count * 0.65 * fx.intensity,
        life: [0.32, 0.62], speed: [2.3 * scatter * k, 4.2 * scatter * k],
        gravity: 2.5, drag: 3.7, size: [0.036, 0.066], sizeOver: fall(0.32),
        color: ['accent', 'primary', 'secondary'], glow: 0.1,
      });
      fx.sound('hit', { at, volume: i ? 0.1 : 0.17 });
    }
    const settle = keys([0, 0], [0.09, 1.05], [0.17, 1], [interval + 0.04, 1.05], [0.42, 1], [0.68, 1], [1, 0]);
    fx.shape(twigCradle, {
      name: 'nest', dur: 1.07, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      size: u => nestSize * k * settle(u),
      rot: u => 0.09 * Math.sin(23 * u) * (1 - u) * (1 - u),
      p: { weave: 0.06 },
    });
  },
});
