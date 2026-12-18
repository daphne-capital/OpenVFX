import { defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { plowPowder, plowStone } from '../../shapes/block-dust-plow.ts';

function smooth(t: number) {
  return ease.smooth(Math.max(0, Math.min(1, t)));
}

function pass(calm: boolean) {
  return function build(fx: Fx) {
    const { radius, width, length, sweep, grain, bank, spray, count } = fx.p as Record<
      'radius' | 'width' | 'length' | 'sweep' | 'grain' | 'bank' | 'spray' | 'count', number>;
    const span = radius * Math.sqrt(fx.intensity);
    const stone = width * span;
    const gap = 0.62 * width;
    const progress = (u: number) => smooth((u - 0.04) / sweep);
    const start = Math.max(-0.54, width * (1 + length) - 1.1);
    const front = (u: number) => calm ? 0.04 + progress(u) * 0.36 : start + progress(u) * (0.78 - start);
    const common = { front, gap, depth: gap + 0.26, grit: grain, bank };
    const size = (u: number) => span * (1 - smooth((u - 0.92) / 0.06));
    fx.shape(plowPowder, {
      name: 'dust', space: 'ground', dur: fx.duration, size, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: { ...common, decay: u => 0.23 + 0.87 * smooth((u - 0.65) / 0.28) },
    });
    fx.shape(plowPowder, {
      name: 'banks', space: 'ground', dur: fx.duration, size, color: 'accent', color2: 'secondary', color3: 'primary', glow: 0,
      p: { ...common, ridge: 1, decay: u => 0.12 + smooth((u - 0.73) / 0.23) },
    });
    // Advance each small burst to the actual corner at its time of contact.
    for (let i = 0; i < 9; i++) {
      const t = 0.04 + sweep * (i + 0.5) / 9;
      const side = i % 2 === 0 ? 1 : -1;
      const speed = spray * span * (calm ? 0.23 : 1.67);
      fx.sprites({
        name: 'spray', space: 'ground', at: t * fx.duration, count: count * fx.intensity / 9,
        from: { shape: 'disc', at: [span * front(t), stone * (side * 0.57 - 0.14)], r: stone * 0.105 },
        sprite: 'puff', life: [0.18, 0.32], dir: side * 1.67, spread: 0.85, speed: [speed * 0.4, speed],
        gravity: 0.42 * span, drag: 3, size: [stone * 0.055, stone * 0.135],
        sizeOver: u => (0.7 + 0.53 * ease.outCubic(u)) * (1 - smooth((u - 0.32) / 0.68)),
        color: ['accent', 'primary', 'secondary'], glow: 0,
      });
    }
    fx.shape(plowStone, {
      name: 'block', space: 'ground', dur: fx.duration,
      pos: u => [span * front(u) - stone * length, 0],
      size: u => stone * (1 - smooth((u - 0.72) / 0.21)),
      color: 'accent', color2: 'secondary', color3: 'core', glow: 0,
      p: { lengthRatio: length, rise: 0.29 },
    });
    fx.sound('whoosh', { at: 0.06, volume: 0.52 });
    fx.sound('hit', { at: (0.04 + sweep) * fx.duration, volume: 0.26 });
  };
}

export default defineEffect({
  id: 'earth.block-dust-plow',
  title: 'Block clearing a dust path',
  category: 'earth',
  use: 'Place at the middle of a dusty floor as a sliding block pushes the powder aside and leaves a clean lane behind it.',
  find: {
    en: ['moving block clearing dust path', 'sliding stone pushes dirt aside', 'crate scraping through powder', 'block plowing a clean trail', 'puzzle block dust wake'],
    zh: ['方块移动扫开灰尘', '石块推开尘土', '箱子滑过地面的擦痕', '滑块清出道路', '推箱子扬尘'],
  },
  events: ['dash'],
  timing: 'once', duration: 1.55, extent: 2.5, extentMax: 3.55,
  kind: 'sweep', objects: ['block'],
  params: {
    radius: { default: 2.32, min: 1.65, max: 3, about: 'Half-span of the dusty surface and its sliding track.' },
    width: { default: 0.35, min: 0.25, max: 0.45, about: 'Breadth of the block and the lane it clears relative to the patch.' },
    length: { default: 0.53, min: 0.35, max: 0.74, about: 'Length of the stone along its direction of travel.' },
    sweep: { default: 0.59, min: 0.4, max: 0.68, about: 'Fraction of the play spent pushing dust before the block stops.' },
    grain: { default: 21, min: 12, max: 36, about: 'Number of powder clumps per patch radius.' },
    bank: { default: 0.057, min: 0.033, max: 0.09, about: 'Thickness of the two ridges rolled up beside the clean track.' },
    spray: { default: 1.1, min: 0.48, max: 1.85, about: 'Outward speed of the corner plumes in patch radii per second.' },
    count: { default: 54, min: 18, max: 99, about: 'Number of loose puffs kicked out along the track.' },
  },
  variants: {
    sandstone: { about: 'A heavy ochre slab rolls thick ridges through coarse desert sand.', colors: ['#dfac6e', '#986040', '#ffda90', '#fff1c9'], speed: 0.78, params: { width: 0.43, grain: 13, bank: 0.085, length: 0.68 } },
    chalk: { about: 'A narrow block cuts quickly through fine white chalk with very little spray.', colors: ['#a7bbd6', '#566078', '#e4efff'], speed: 1.3, params: { grain: 34, width: 0.26, count: 20, sweep: 0.43 } },
    snowplow: { about: 'A broad, short blade throws fans of fresh snow out to both sides.', colors: ['#88cbef', '#436cab', '#ffe58b', '#f9ffff'], params: { length: 0.36, width: 0.45, spray: 1.8, count: 96 }, parts: { spray: { colors: '#d4f6ff' } } },
  },
  build: pass(false),
  reduced: pass(true),
});
