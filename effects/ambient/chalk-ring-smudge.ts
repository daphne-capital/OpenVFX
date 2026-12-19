import { defineEffect, keys, TAU } from '../../core/index.ts';
import { chalkRub } from '../../shapes/ambient-chalk-ring-smudge.ts';

export default defineEffect({
  id: 'ambient.chalk-ring-smudge',
  title: 'Chalk ring smudged away',
  category: 'ambient',
  use: 'Place at the centre of a chalk floor marker when a checkpoint clears or a puzzle resets.',
  find: {
    en: ['chalk ring smudged away', 'erase chalk circle', 'rub out floor marking', 'chalk dust wipe', 'smeared chalk line'],
    zh: ['擦掉粉笔圈', '抹去粉笔圆环', '擦除地面标记', '粉笔灰拖痕'],
  },
  events: ['checkpoint', 'level.start'],
  timing: 'once', duration: 1.72,
  extent: 2.42, extentMax: 3.27,
  kind: 'sweep', objects: [],
  params: {
    radius: { default: 1.4, min: 0.85, max: 1.9, about: 'Radius of the original circle in floor units.' },
    width: { default: 0.15, min: 0.09, max: 0.23, about: 'Chalk stroke thickness as a share of the radius.' },
    tooth: { default: 0.86, min: 0.35, max: 1.25, about: 'Amount of crumbling and grain in the line.' },
    slope: { default: 0.24, min: -0.52, max: 0.52, about: 'Tilt of the wiping edge, with positive values clearing the bottom first.' },
    drag: { default: 0.34, min: 0.13, max: 0.4, about: 'Distance the cloth drags the powder in circle radii.' },
    sweep: { default: 1.36, min: 0.9, max: 1.52, about: 'Seconds for the cloth and its powder trail to pass.' },
    crumbs: { default: 64, min: 24, max: 108, about: 'Number of loose chalk crumbs left by the wipe.' },
  },
  variants: {
    blackboard: { about: 'A broad white chalk line scraped into long dusty stripes.', colors: ['#e3eee2', '#94aaa7', '#fcfff2'], params: { width: 0.21, slope: -0.38, drag: 0.4, crumbs: 98 } },
    quickRub: { about: 'A small, fine marking wiped away with one quick stroke.', params: { radius: 1, width: 0.1, drag: 0.15, sweep: 0.95, crumbs: 30 } },
    sidewalk: { about: 'A large pink pavement circle that crumbles under a slow diagonal wipe.', colors: ['#fe92ac', '#b25789', '#ffe3ac'], params: { radius: 1.74, tooth: 1.2, slope: 0.5, sweep: 1.52 } },
  },
  build(fx) {
    const { radius, width, tooth, slope, drag, sweep, crumbs } = fx.p as Record<
      'radius' | 'width' | 'tooth' | 'slope' | 'drag' | 'sweep' | 'crumbs', number>;
    const grain = fx.rand.range(1, 19);
    const reach = fx.reduced ? drag * 0.48 : drag;
    const size = 1.72 * radius;
    const dur = sweep + 0.1;
    const front = (u: number) => -1.38 + 4.1 * Math.max(0, u * dur - 0.1) / sweep;
    const p = { front, width, tooth, slope, drag: reach, grain };
    fx.shape(chalkRub, {
      name: 'smear', space: 'ground', size, dur, color: 'accent', color2: 'secondary', color3: 'primary',
      p: { ...p, rub: 1 }, alpha: keys([0, 1], [0.84, 1], [1, 0]), glow: 0,
    });
    fx.shape(chalkRub, {
      name: 'chalk', space: 'ground', size, dur, color: 'primary', color2: 'secondary', color3: 'core',
      p: { ...p, rub: 0 }, alpha: keys([0, 1], [0.71, 1], [0.81, 0], [1, 0]), glow: 0,
    });
    // Release crumbs only as the moving edge reaches their original piece of chalk.
    const stations = 16;
    const crumbSize = radius / Math.sqrt(Math.max(1, fx.look.chunk));
    const phase = fx.rand.angle();
    for (let i = 0; i < stations; i++) {
      const a = phase + TAU * i / stations;
      const x = Math.cos(a), y = Math.sin(a);
      const contact = x + slope * y + 0.07 * Math.sin(y * 5 + grain);
      const at = 0.1 + sweep * (contact + 1.38) / 4.1;
      fx.sprites({
        name: 'crumbs', space: 'ground', at, emit: 0.055, sprite: 'mote', count: crumbs * fx.intensity / stations,
        from: { shape: 'disc', at: [radius * x, radius * y], r: radius * width * 0.55 },
        dir: 0, spread: 1.1, speed: [reach * radius * 2, reach * radius * 6], drag: 5,
        life: [0.22, 0.47], size: [0.022 * crumbSize, 0.052 * crumbSize], sizeOver: u => 1 - u * u,
        color: ['core', 'accent', 'secondary'], glow: 0,
      });
    }
    fx.sound('sweep', { at: 0.12, pitch: 1.14 / sweep, volume: 0.34 });
  },
});
