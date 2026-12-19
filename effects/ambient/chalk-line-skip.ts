import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import { chalkRub, pavementSplit } from '../../shapes/ambient-chalk-line-skip.ts';

export default defineEffect({
  id: 'ambient.chalk-line-skip',
  title: 'Chalk line across a crack',
  category: 'ambient',
  use: 'Place at a crack in the pavement to draw a chalk boundary that skips the gap and resumes on the far side.',
  find: {
    en: ['chalk line breaks across crack', 'chalk skips a fissure', 'interrupted chalk stroke', 'sidewalk chalk over broken paving'],
    zh: ['粉笔线在裂缝处断开', '粉笔划过地缝', '断续粉笔痕', '路面粉笔划线'],
  },
  events: ['checkpoint', 'level.start'],
  timing: 'once', duration: 1.85, extent: 2.55, extentMax: 3.4,
  kind: 'trace', objects: ['crack'],
  params: {
    reach: { default: 2.35, min: 1.65, max: 3.15, about: 'Distance from the split to each end of the line.' },
    gap: { default: 0.105, min: 0.055, max: 0.19, about: 'Width of the fissure as a fraction of the full stroke length.' },
    width: { default: 0.32, min: 0.17, max: 0.49, about: 'Width of the chalk face relative to its powder bed.' },
    grain: { default: 0.62, min: 0.15, max: 0.94, about: 'How much rough pavement shows through the chalk.' },
    strokeTime: { default: 0.84, min: 0.54, max: 1.12, about: 'Seconds to draw the line, including the skip.' },
    count: { default: 14, min: 5, max: 28, about: 'Loose grains knocked away at each edge of the break.' },
  },
  variants: {
    hairline: { about: 'A quick, fine mark across a narrow seam.', params: { gap: 0.056, width: 0.18, count: 6, strokeTime: 0.56 }, colors: ['#efe9d1', '#544749', '#e4b876'] },
    playground: { about: 'A wide, powdery stripe left by a chunky stick of pink chalk.', params: { width: 0.48, grain: 0.83, count: 25, reach: 1.91 }, colors: ['#ff91b4', '#584064', '#ffcfa2'] },
    washout: { about: 'A slow survey mark interrupted by a wide break in the road.', params: { gap: 0.185, reach: 2.94, strokeTime: 1.08, grain: 0.31 }, colors: ['#ffd456', '#604241', '#e78845'] },
  },
  build(fx) {
    const { reach, gap, width, grain, strokeTime, count } = fx.p as Record<
      'reach' | 'gap' | 'width' | 'grain' | 'strokeTime' | 'count', number>;
    const salt = fx.rand.angle();
    const radius = reach / 0.94;
    const weight = width * (0.8 + 0.2 * Math.sqrt(fx.intensity));
    const calm = fx.reduced;
    const start = 0.06;
    const life = 1.68;
    const fade = fall(0.74, ease.inOut);
    const flat = fx.look.solid > 0;
    fx.shape(pavementSplit, {
      name: 'crack', space: 'ground', size: [radius * 0.66, radius * 0.81], dur: 1.79,
      color: 'secondary', color2: 'accent', color3: 'primary', glow: 0,
      alpha: flat ? 1 : fall(0.73),
      p: { gap, salt, weight: keys([0, 0.24], [0.08, 1], [0.74, 1], [0.93, 0]) },
    });

    // Travel continuously through the empty interval. The two banks, not the pen, define the ends.
    const front = (u: number) => Math.min(1, u * life / strokeTime);
    fx.shape(chalkRub, {
      name: 'chalk', space: 'ground', at: start, dur: life, size: [radius, radius * 0.29],
      color: 'primary', color2: 'core', color3: 'accent', glow: 0,
      alpha: flat ? 1 : fade,
      p: {
        salt, gap, grain, height: 0.29 / 0.81,
        width: u => weight * (calm ? ease.out(front(u)) * fade(u) : 1),
        head: calm ? 0.94 : u => 0.94 * Math.min(2 * front(u) - 1, fade(u)),
        tail: calm ? -0.94 : u => -0.94 * fade(u),
      },
    });

    for (const bank of [-1, 1]) {
      const x = bank * (gap + 0.055);
      const at = start + strokeTime * (0.5 + x / 1.88);
      fx.sprites({
        name: 'crumbs', space: 'ground', at, emit: 0.055, count: count * fx.intensity,
        from: { shape: 'point', at: [radius * x, 0] }, sprite: 'mote',
        dir: bank < 0 ? Math.PI : 0, spread: 2.85, speed: [0.38, calm ? 0.74 : 2.15], drag: 4,
        life: [0.23, 0.49], size: [0.023, 0.061], sizeOver: fall(0.12),
        color: ['core', 'accent', 'primary'], glow: 0,
      });
      fx.sound(bank < 0 ? 'sweep' : 'hit', { at: bank < 0 ? start : at, pitch: bank < 0 ? 1.3 : 1.65, volume: bank < 0 ? 0.21 : 0.09 });
    }
  },
});
