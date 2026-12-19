import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { lanternCap, lanternSpots, lanternStem } from '../../shapes/cycling-mushroom-spots.ts';

type Controls = 'radius' | 'height' | 'girth' | 'dome' | 'count' | 'spotSize' | 'cycles' | 'wave';

const paint = (calm: boolean) => (fx: Fx<Controls>): void => {
  const { radius, height, girth, dome, count, spotSize, cycles, wave } = fx.p as Record<Controls, number>;
  const start = fx.rand.next();
  const turns = calm ? 1 : Math.round(cycles);
  const close = { size: keys([0, 1], [0.14, 0.98], [0.48, 0.36], [0.72, 0]) };
  const power = Math.sqrt(fx.intensity);
  // A half-grown cap in front of the taller one, with its own place in the colour wave.
  for (const [side, scale, foot, lag] of [[-0.45, 1, 0.05, 0], [0.93, 0.58, -0.06, 0.36]] as const) {
    const x = radius * side;
    const r = radius * scale;
    const stalk = height * scale;
    const y = foot + stalk;
    const lean = (side < 0 ? 0.085 : -0.12) + fx.rand.range(-0.04, 0.04);
    const phase = (u: number) => start + u * turns - lag;
    const bow = (side < 0 ? 1 : -1) * fx.rand.range(0.15, 0.37);
    // All three layers shrink toward the same point at the lip on release.
    const cap = {
      pos: [x, y] as const, size: [1.12*r, 1.1*r*dome] as const, close,
    };
    fx.shape(lanternStem, {
      name: 'stalks', pos: [x, y], size: [0.45*r, 1.06*stalk], close,
      color: 'primary', color2: 'secondary', color3: 'core', p: { bow, girth },
    });
    fx.shape(lanternCap, {
      ...cap, name: 'caps', color: 'primary', color2: 'secondary', color3: 'accent', p: { lean, phase },
    });
    fx.shape(lanternSpots, {
      ...cap, name: 'spots', color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.12,
      p: { lean, phase, wave, radius: spotSize * Math.min(1.12, 0.7+0.3*power), count: Math.round(count), light: power },
    });
  }
  fx.sound('sparkle', { volume: 0.17, pitch: 0.84 });
};

export default defineEffect({
  id: 'ambient.cycling-mushroom-spots', title: 'Colour cycling mushroom spots', category: 'ambient',
  use: 'Place at ground level in a cavern or enchanted forest to run a continuous wave of colour across two spotted mushroom caps.',
  find: {
    en: ['colour cycling mushroom spots', 'color changing mushroom dots', 'rainbow toadstool caps', 'bioluminescent fungi loop'],
    zh: ['蘑菇斑点循环变色', '彩色发光菌盖', '幻彩蘑菇', '变色蘑菇光斑'],
  },
  events: ['ambient.fireflies'], kind: 'glow', objects: ['stalks', 'caps'], elemental: true,
  timing: 'loop', duration: 6, release: 0.6, extent: 1.95, extentMax: 2.65, center: [0, 1.3],
  params: {
    radius: { default: 1.12, min: 0.84, max: 1.36, about: 'Half-width of the large cap and spacing of the pair.' },
    height: { default: 1.56, min: 1.22, max: 1.94, about: 'Height of the taller stalk to the lip of its cap.' },
    girth: { default: 0.46, min: 0.32, max: 0.58, about: 'Thickness of the curved stalks and their collars.' },
    dome: { default: 1, min: 0.76, max: 1.24, about: 'Vertical stretch of each bell and its spots.' },
    count: { default: 7, min: 3, max: 7, about: 'Number of luminous spots on each mushroom.' },
    spotSize: { default: 1, min: 0.68, max: 1.16, about: 'Diameter of the spots relative to their usual size.' },
    cycles: { default: 2, min: 1, max: 4, about: 'Whole colour cycles in six seconds.' },
    wave: { default: 0.42, min: 0, max: 0.86, about: 'Colour lag across each cap, with 0 for synchronized spots.' },
  },
  variants: {
    lanterns: { about: 'Tall amber bells cycle slowly together along a woodland trail.', colors: ['#ff9251', '#b42e59', '#ffe98d'],
      params: { height: 1.9, dome: 1.21, radius: 0.92, wave: 0, cycles: 1 } },
    tidepool: { about: 'Broad low caps ripple with fast waves of blue and sea green.', colors: ['#3cdeff', '#694cdf', '#72ffae'],
      params: { radius: 1.31, height: 1.26, dome: 0.78, wave: 0.74, cycles: 3, spotSize: 0.82 } },
    candy: { about: 'Three oversized pink and mint spots chase each other on squat, thick stalks.', colors: ['#ff64ba', '#9151ee', '#56ffd8'],
      params: { count: 3, spotSize: 1.16, girth: 0.58, height: 1.34, cycles: 4 } },
  },
  build: paint(false), reduced: paint(true),
});
