import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { loopingStairs } from '../../shapes/shadow-looping-stairs.ts';

type Params = 'span' | 'steps' | 'pattern' | 'reach' | 'breadth' | 'sway' | 'pace';
const period = 6;

function passage(fx: Fx<Params>, calm: boolean): void {
  const { span, steps, pattern, reach, breadth, sway, pace } = fx.p;
  const phase = fx.rand.range(0, 2 * Math.PI);
  const cycles = Math.round(pace) * 2;
  const close = { size: keys([0, 1], [0.16, 0.94], [0.68, 0.13], [0.87, 0]) };
  const layer = { size: 3 * Math.sqrt(fx.intensity), dur: period, glow: 0, close };
  const shared = {
    span, steps, pattern,
    travel: (u: number) => calm ? 0.22 : cycles * u,
  };
  fx.shape(loopingStairs, {
    ...layer, name: 'arches', color: 'primary', color2: 'secondary', color3: 'accent',
    p: { ...shared, layer: 0 },
  });
  fx.shape(loopingStairs, {
    ...layer, name: 'stairs', color: 'primary', color2: 'secondary', color3: 'core',
    p: { ...shared, layer: 1 },
  });
  fx.shape(loopingStairs, {
    ...layer, name: 'runner', color: 'primary', color2: 'accent', color3: 'core',
    p: { ...shared, layer: 2 },
  });
  fx.shape(loopingStairs, {
    ...layer, name: 'shadow', color: fx.recoloured('shadow') ? 'secondary' : 'dark', color2: 'secondary',
    p: {
      ...shared, layer: 3, breadth,
      reach: u => reach * (0.79 - (calm ? 0.025 : 0.21) * Math.cos(u * Math.PI * 2)),
      lean: u => sway * (calm ? 0.11 : 1) * Math.sin(phase + u * Math.PI * 2),
    },
  });
  fx.sound('whoosh', { loop: true, volume: 0.13, pitch: 0.58 });
}

export default defineEffect({
  id: 'shadow.looping-stairs',
  title: 'Stretching shadow on looping stairs',
  category: 'shadow',
  use: 'Centre on a haunted stairwell to send a long walking shadow up a flight that never reaches its landing.',
  find: {
    en: ['stretching shadow on looping stairs', 'endless staircase', 'elongating human shadow', 'infinite stairwell', 'repeating archway corridor'],
    zh: ['循环楼梯上的拉长人影', '无限楼梯', '楼梯间的影子', '重复拱门走廊'],
  },
  events: ['ambient.dust'],
  timing: 'loop', duration: period, release: 0.65,
  extent: 3, kind: 'shadow', objects: ['arches', 'stairs', 'runner'],
  params: {
    span: { default: 0.81, min: 0.61, max: 0.94, about: 'Half-width of the passage relative to its frame.' },
    steps: { default: 6, min: 4, max: 9, about: 'Number of treads between successive archways.' },
    pattern: { default: 0.45, min: 0.06, max: 1, about: 'Strength of the diamond weave on the wall and carpet.' },
    reach: { default: 1.03, min: 0.77, max: 1.11, about: 'Distance the head of the shadow climbs at full stretch.' },
    breadth: { default: 1, min: 0.74, max: 1.23, about: 'Width of the projected figure relative to the staircase.' },
    sway: { default: 0.062, min: 0.012, max: 0.105, about: 'Sideways swing as the light moves behind the walker.' },
    pace: { default: 3, min: 1, max: 5, about: 'Pairs of steps passing beneath the walker in each loop.' },
  },
  variants: {
    patternedHallway: {
      about: 'A repeating red and gold carpet climbs through a bright patterned hallway without a walker.',
      colors: ['#ffe5a4', '#643747', '#c53548', '#ffce67'],
      params: { pattern: 1, steps: 4, span: 0.89, pace: 2 }, parts: { shadow: { off: true } },
    },
    cellar: {
      about: 'A squat shadow rocks on steep, narrow stone steps in a cold cellar.',
      colors: ['#78b7c3', '#11283e', '#599790', '#def8ee'],
      params: { steps: 9, reach: 0.8, breadth: 1.22, span: 0.64, pace: 1 }, parts: { runner: { off: true } },
    },
    pursuit: {
      about: 'A thin shadow races up broad violet steps as the light swings wildly.',
      colors: ['#ad87ff', '#261548', '#ff9761', '#fedcca'],
      params: { span: 0.93, breadth: 0.76, reach: 1.09, sway: 0.098, pace: 5, pattern: 0.12 }, speed: 1.32,
    },
  },
  build(fx) { passage(fx, false); },
  reduced(fx) { passage(fx, true); },
});
