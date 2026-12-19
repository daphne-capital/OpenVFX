import { defineEffect } from '../../core/index.ts';
import { petalStain } from '../../shapes/petal-stain.ts';

export default defineEffect({
  id: 'nature.fading-petal-stain',
  title: 'Fading petal stain',
  category: 'nature',
  use: 'Play on the ground where a crushed flower left a petal print that slowly fades in place.',
  find: {
    en: ['fading petal stain imprint', 'pressed petal mark', 'flower pigment fading away', 'petal print on the ground', 'drying blossom stain'],
    zh: ['渐隐的花瓣印记', '花瓣汁液印痕', '地面花瓣印', '褪色花渍'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 2.4, elemental: true,
  // A turned square can reach its half-diagonal, even where the paper is bare.
  extent: 2, extentMax: 2.85,
  kind: 'glyph', objects: [],
  params: {
    radius: { default: 1.4, min: 0.85, max: 2, about: 'Half-size of the square carrying the print.' },
    breadth: { default: 0.64, min: 0.42, max: 0.84, about: 'Breadth of the petal across its shoulders.' },
    cleft: { default: 0.22, min: 0.04, max: 0.38, about: 'Depth of the notch between the top lobes.' },
    pool: { default: 0.068, min: 0.025, max: 0.14, about: 'Width of the pooled dye at the edge.' },
    veins: { default: 7, min: 3, max: 11, about: 'Number of fine veins in the fan, rounded to an odd count.' },
    grain: { default: 0.62, min: 0.12, max: 1, about: 'Roughness of the paper and its broken edge.' },
    hold: { default: 0.14, min: 0.03, max: 0.38, about: 'Fraction of the lifetime the print stays wet.' },
    tilt: { default: -0.48, min: -1.3, max: 1.3, about: 'Angle of the imprint from upright in radians.' },
  },
  variants: {
    cherry: { about: 'A wide, deeply split pink blossom print for spring paths.', colors: ['#f96697', '#912353', '#ffc7d5'], params: { breadth: 0.82, cleft: 0.37, tilt: 0.36, veins: 9 } },
    iris: { about: 'A narrow violet stroke of dye with a long wet edge.', colors: ['#7667cb', '#382669', '#bdc7ff'], params: { breadth: 0.44, pool: 0.12, hold: 0.32, cleft: 0.05, veins: 5 } },
    saffron: { about: 'A small golden print that dries quickly on rough ground.', colors: ['#e59425', '#a24417', '#ffe885'], speed: 1.4, params: { radius: 1, grain: 1, tilt: 1.1, hold: 0.04, pool: 0.04 } },
  },
  build(fx) {
    const { radius, breadth, cleft, pool, veins, grain, hold, tilt } = fx.p as Record<'radius' | 'breadth' | 'cleft' | 'pool' | 'veins' | 'grain' | 'hold' | 'tilt', number>;
    const stamp = { size: radius * Math.sqrt(fx.intensity), rot: tilt + fx.rand.range(-0.12, 0.12), space: 'ground' as const, glow: 0 };
    const paper = { breadth, cleft, pool, veins, grain, bend: fx.rand.range(-0.09, 0.09), phase: fx.rand.range(0, 4) };
    const dry = (u: number) => Math.max(0, (u - hold) / (0.95 - hold));
    // Lift off the last traces of dye before the plate is retired.
    const finish = (u: number) => Math.min(1, (1 - u) / 0.16);
    fx.shape(petalStain, { ...stamp, alpha: finish, name: 'wash', dur: 2.18, color: 'primary', color2: 'secondary', color3: 'accent',
      p: { ...paper, plate: 0, dry } });
    fx.shape(petalStain, { ...stamp, alpha: finish, name: 'tideMark', dur: 2.4, color: 'secondary', color2: 'primary',
      p: { ...paper, plate: 1, dry } });
    fx.shape(petalStain, { ...stamp, alpha: finish, name: 'veins', dur: 2.3, color: 'accent', color2: 'secondary',
      p: { ...paper, plate: 2, dry } });
    fx.sound('hit', { volume: 0.12, pitch: 1.18 });
  },
});
