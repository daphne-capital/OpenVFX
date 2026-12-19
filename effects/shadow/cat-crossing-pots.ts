import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { copperRack, kitchenLight, prowlingShade } from '../../shapes/cat-crossing-pots.ts';

const duration = 3.6;

export default defineEffect({
  id: 'shadow.cat-crossing-pots',
  title: 'Cat shadow crossing hanging pots',
  category: 'shadow',
  use: 'Place at the centre of a kitchen rack to send a walking cat’s shadow across the hanging cookware.',
  find: {
    en: ['cat shadow crossing hanging pots', 'walking cat silhouette on kitchen wall', 'feline shadow passing over cookware', 'cat prowling past suspended saucepans'],
    zh: ['猫影掠过悬挂的锅具', '厨房墙上走过的猫影', '猫的剪影穿过吊锅', '翘尾巴的猫影'],
  },
  timing: 'once', duration, events: ['spawn'], kind: 'shadow', objects: ['lamplight', 'pots'],
  extent: 2.6, extentMax: 3.5,
  params: {
    radius: { default: 2.6, min: 1.6, max: 3.5, about: 'Half-width of the illuminated stretch of wall in units.' },
    catSize: { default: 1, min: 0.72, max: 1.17, about: 'Size of the projected cat relative to the pots.' },
    steps: { default: 3.3, min: 2.5, max: 4.6, about: 'Number of strides during the crossing.' },
    tail: { default: 1, min: 0.57, max: 1.26, about: 'Height of the curling tail above the rump.' },
    crossing: { default: 0.84, min: 0.62, max: 0.97, about: 'Fraction of the scene spent crossing the light.' },
    potWidth: { default: 1, min: 0.76, max: 1.12, about: 'Width of each pot relative to its place on the rack.' },
    drop: { default: 0.32, min: 0.22, max: 0.46, about: 'Distance from the hooks to the pot rims.' },
    swing: { default: 0.043, min: 0.01, max: 0.09, about: 'Sideways sway of the suspended pots.' },
  },
  variants: {
    kitten: {
      about: 'A little kitten trots across a low row of copper pans in firelight.',
      colors: ['#ec8542', '#65304a', '#ffda87'], speed: 1.22, params: { catSize: 0.74, steps: 4.5, drop: 0.45 },
    },
    moonlit: {
      about: 'A large cat stalks slowly past a still rack lit by the moon.',
      colors: ['#699df5', '#37285c', '#8aeee6'], speed: 0.76, params: { swing: 0.012, catSize: 1.16, steps: 2.6, tail: 0.63 },
    },
    startled: {
      about: 'A quick high-tailed dash leaves narrow pots rocking on their hooks.',
      params: { crossing: 0.62, tail: 1.24, potWidth: 0.77, swing: 0.09, drop: 0.26 }, speed: 1.16,
    },
  },
  build(fx) {
    const { radius, catSize, steps, tail, crossing, potWidth, drop, swing } = fx.p as Record<
      'radius' | 'catSize' | 'steps' | 'tail' | 'crossing' | 'potWidth' | 'drop' | 'swing', number>;
    const phase = fx.rand.range(0, 2 * Math.PI);
    const side = fx.rand.sign();
    const calm = fx.reduced;
    const flat = fx.look.solid > 0;
    const open = (u: number) => ease.smooth(clamp01(u / (calm ? 0.25 : 0.12))) * ease.smooth(clamp01((0.985 - u) / (calm ? 0.28 : 0.16)));
    const reach = radius * Math.sqrt(fx.intensity);
    // A stationary iris avoids moving the high-contrast rail and paws across the wall on close.
    const reveal = (u: number) => calm && flat ? 1.13 * open(u) - 0.05 : 1.1;
    const plane = { dur: duration, glow: 0, size: (u: number) => reach * (flat && !calm ? open(u) : 1), alpha: flat ? 1 : open };
    const progress = (u: number) => clamp01(0.5 + (u - 0.49) / crossing);
    const rack = {
      reveal, breadth: potWidth, drop, swing: swing * (calm ? 0.08 : 1),
      phase: (u: number) => phase + u * 12,
    };
    fx.shape(kitchenLight, { ...plane, name: 'lamplight', color: 'accent', color2: 'secondary', color3: 'primary', p: { reveal } });
    fx.shape(copperRack, { ...plane, name: 'pots', color: 'primary', color2: 'secondary', color3: 'core', p: rack });
    fx.shape(prowlingShade, {
      ...plane, name: 'shadow', color: 'secondary', color2: 'primary', color3: 'accent',
      p: {
        ...rack, side, cat: catSize, tail,
        travel: (u) => (progress(u) - 0.5) * (calm ? 0.55 : 1.85 + 1.1 * catSize),
        gait: (u) => phase + progress(u) * 2 * Math.PI * (calm ? 0.7 : steps),
      },
    });
    fx.sound('whoosh', { at: duration * (0.49 - 0.25 * crossing), pitch: 0.65, volume: 0.12 });
  },
});
