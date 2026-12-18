import { defineEffect, ease, fall } from '../../core/index.ts';
import { runeCleft } from '../../shapes/rune-cleft.ts';

export default defineEffect({
  id: 'destruction.rune-seal-split',
  title: 'Carved runes split with a white crack',
  category: 'destruction',
  use: 'Place over a ward or locked door when a white fissure cuts through its carved symbols and breaks the stone seal in two.',
  find: {
    en: ['carved symbols splitting white crack', 'engraved rune stone breaking apart', 'shatter magic seal', 'glowing fissure in glyphs', 'broken ward'],
    zh: ['雕刻符文裂开白光', '石印碎裂', '白色裂缝', '魔法封印破碎', '石刻符号开裂'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.05,
  extent: 2.05,
  extentMax: 2.65,
  kind: 'branch',
  objects: ['seal'],
  params: {
    radius: { default: 1.14, min: 0.85, max: 1.45, about: 'Half the height of the intact octagonal seal.' },
    groove: { default: 0.05, min: 0.035, max: 0.069, about: 'Width of the chisel cuts in the stone face.' },
    jag: { default: 1, min: 0.48, max: 1.48, about: 'How far the fracture bites sideways at each turn.' },
    vein: { default: 0.053, min: 0.029, max: 0.085, about: 'Width of the hot white edge on each broken half.' },
    gap: { default: 0.36, min: 0.17, max: 0.53, about: 'How far the halves slip apart as the seal gives way.' },
    split: { default: 0.34, min: 0.23, max: 0.48, about: 'Seconds until the descending crack breaks through the foot of the seal.' },
    chips: { default: 16, min: 6, max: 30, about: 'Number of loose flecks flung out of the cleft.' },
    throw: { default: 3.9, min: 2.2, max: 5.4, about: 'Speed of the chips as the two halves release.' },
  },
  variants: {
    sunTablet: { about: 'A broad gold temple tablet parts slowly along a molten seam.', colors: ['#e89433', '#673327', '#ffe098', '#fffde1'], params: { radius: 1.39, split: 0.47, groove: 0.064, vein: 0.08 }, speed: 0.85 },
    frostLock: { about: 'A thin blue ice lock bursts wide and scatters a fan of chips.', colors: ['#3ba2d7', '#173670', '#9cfaff', '#ffffff'], params: { split: 0.24, gap: 0.51, chips: 29, throw: 5, jag: 1.43 } },
    hairline: { about: 'A small curse seal opens a narrow hairline fracture with only a few crumbs.', params: { radius: 0.89, gap: 0.18, chips: 6, vein: 0.031, throw: 2.4 }, hue: 105, speed: 1.25 },
  },
  build(fx) {
    const p = fx.p;
    const k = Math.sqrt(fx.intensity);
    const size = p.radius * (1.65 / 0.78) * k;
    const span = 0.95;
    const phase = (u: number, start: number, end: number) => Math.min(1, Math.max(0, (u * span - start) / (end - start)));
    const tip = (u: number) => 0.9 - 1.8 * phase(u, 0.075, p.split);
    const gap = (u: number) => p.gap * ease.outCubic(phase(u, p.split - 0.024, p.split + 0.37));
    const shrink = (u: number) => 1 - ease.outCubic(phase(u, 0.62, 0.94));
    const heat = (u: number) => 1 - phase(u, p.split + 0.06, 0.75);
    const halves = [-1, 1].map(side => ({ side, gap, tip, shrink, heat, jag: p.jag, groove: p.groove }));
    for (const cut of halves) {
      fx.shape(runeCleft, {
        name: 'seal', dur: span, size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
        p: cut,
      });
    }
    for (const cut of halves) {
      fx.shape(runeCleft, {
        name: 'crack', dur: span, size, color: fx.recoloured('crack', true) ? 'primary' : 'core', color2: 'primary', glow: 0.42,
        p: { ...cut, fire: 1, vein: u => p.vein * (0.38 + 0.62 * heat(u)) },
      });
    }
    fx.sprites({
      name: 'chips', sprite: 'shard', at: p.split - 0.025, emit: 0.065, count: p.chips * fx.intensity,
      speed: [p.throw * 0.6 * k, p.throw * k], drag: 1.8, gravity: 6, life: [0.27, 0.49],
      size: [0.048, 0.104], aspect: [1.25, 2.15], sizeOver: fall(0.45), color: ['core', 'accent', 'secondary'], glow: 0.14,
    });
    fx.feel({ at: p.split, shake: 0.14, hitstop: 28 });
    fx.sound('hit', { at: p.split });
  },
});
