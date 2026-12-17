import { clamp01, defineEffect, ease, type Fx } from '../../core/index.ts';
import { dawnLandscape } from '../../shapes/shadow-dawn-sweep.ts';

type Control = 'trees' | 'height' | 'length' | 'travel' | 'rise' | 'sunSize' | 'slope' | 'ridge';

function sunrise(fx: Fx<Control>, calm: boolean) {
  const { trees, height, length, travel, rise, sunSize, slope, ridge } = fx.p;
  const phase = fx.rand.next();
  const day = (u: number) => calm ? .43 : ease.smooth(clamp01((u - .065) / rise));
  const size = (u: number) => 2.6 * Math.sqrt(fx.intensity) *
    ease.outCubic(clamp01(u / .16)) * ease.smooth(clamp01((.98 - u) / .19));
  const parts = ['sun', 'meadow', 'shadows', 'pines'] as const;
  for (const [layer, name] of parts.entries()) {
    const sunlight = name === 'sun' || name === 'meadow';
    fx.shape(dawnLandscape, {
      name, size, glow: 0,
      color: sunlight && !fx.recoloured(name) ? 'gold' : 'primary',
      color2: 'secondary', color3: name === 'sun' ? 'core' : 'accent',
      p: {
        layer, phase, trees: Math.round(trees), height, reach: length, travel,
        day, sunSize, slope, ridge,
      },
    });
  }
  fx.sound('sweep', { pitch: .68, volume: .23 });
}

export default defineEffect({
  id: 'shadow.dawn-sweep',
  title: 'Long sweeping shadows at dawn',
  category: 'shadow',
  kind: 'shadow',
  objects: ['meadow', 'pines', 'sun'],
  use: 'Centre this sunrise over a clearing as a new day begins and the shadows swing across the grass.',
  find: {
    en: ['long sweeping shadows at dawn', 'pine shadows at sunrise', 'morning light across a hillside'],
    zh: ['黎明掠过草地的长影', '日出松树投影', '晨光下的山坡'],
  },
  events: ['level.start'],
  timing: 'once',
  duration: 4.2,
  extent: 2.65,
  params: {
    trees: { default: 4, min: 2, max: 6, about: 'Number of pines casting shadows.' },
    height: { default: .34, min: .2, max: .44, about: 'Height of the trees above the horizon.' },
    length: { default: .92, min: .54, max: 1.2, about: 'Length of the earliest shadows down the hill.' },
    travel: { default: .52, min: .21, max: .68, about: 'How far the low sun swings to either side.' },
    rise: { default: .77, min: .42, max: .88, about: 'Fraction of the scene spent crossing the sky.' },
    sunSize: { default: .25, min: .16, max: .31, about: 'Radius of the rising sun.' },
    slope: { default: .09, min: -.21, max: .21, about: 'Tilt of the grassy skyline.' },
    ridge: { default: .15, min: 0, max: 1, about: 'Reach of the neighbouring hill shadow, 0 for none.' },
  },
  variants: {
    meadow: {
      about: 'A long slope shadow sweeps off a green meadow below two small firs.',
      colors: ['#ffdd7a', '#264254', '#85b353', '#fffde5'],
      params: { ridge: 1, trees: 2, height: .22, slope: -.2, length: .66, travel: .42 },
    },
    frost: {
      about: 'A pale winter sun creeps over a dense stand of tall pines.',
      colors: ['#ffdcc0', '#35335e', '#8dc9ed', '#fffff8'], speed: .78,
      params: { sunSize: .17, trees: 6, height: .43, length: 1.1, travel: .28 },
    },
    solstice: {
      about: 'A huge red sun sends three shadows racing across a copper field.',
      colors: ['#ff7546', '#692344', '#eead4d', '#ffe68a'],
      params: { trees: 3, travel: .67, rise: .54, sunSize: .31, slope: -.08 },
    },
  },
  build(fx) { sunrise(fx, false); },
  reduced(fx) { sunrise(fx, true); },
});
