import { defineEffect, TAU, type Fx } from '../../core/index.ts';
import { soupBowl, soupGarnish, stirredBroth, woodLadle } from '../../shapes/liquid-wooden-spoon-swirl.ts';

function build(fx: Fx) {
  const { radius, depth, reach, length, head, curl, richness, gloss, count, swing } = fx.p as Record<
    'radius' | 'depth' | 'reach' | 'length' | 'head' | 'curl' | 'richness' | 'gloss' | 'count' | 'swing', number>;
  const size = radius * Math.sqrt(fx.intensity);
  const phase = (fx.rand.next() - 0.5) * 1.7 - 0.7;
  const offset = fx.rand.next() * TAU;
  const turn = (u: number) => phase + (fx.reduced ? 0.17 * Math.sin(TAU * u) : TAU * u + swing * Math.sin(TAU * u));
  const spoonBox = Math.max(0.88 * length + reach * depth, 0.76 * length + reach) + 0.11;
  const close = { size: (u: number) => Math.max(0, 1 - u * 1.24) ** 2 };
  fx.shape(soupBowl, { name: 'bowl', size, close, glow: 0, color: 'accent', color2: 'secondary', color3: 'core', p: { depth } });
  fx.shape(stirredBroth, {
    name: 'broth', size, close, glow: 0, color: fx.recoloured('broth') ? 'primary' : 'gold', color2: 'secondary', color3: 'core',
    p: { depth, turn, reach, curl: u => curl + 0.53 * Math.sin(TAU * u), richness, gloss },
  });
  fx.shape(soupGarnish, {
    name: 'garnish', size, close, glow: 0, color: 'secondary', color2: 'accent', color3: 'core',
    p: { depth, turn: u => turn(u) - 0.38 - 0.11 * Math.sin(TAU * u), offset, count: Math.round(count) },
  });
  fx.shape(woodLadle, {
    name: 'spoon', size: size * spoonBox, close, glow: 0, color: fx.recoloured('spoon') ? 'primary' : 'gold', color2: 'secondary', color3: 'core',
    p: { depth, turn, reach, length, head, spoonBox },
  });
  fx.sound('whoosh', { volume: 0.17, pitch: 0.74 });
  fx.sound('pop', { at: 0.52, volume: 0.12, pitch: 0.86 });
}

export default defineEffect({
  id: 'liquid.wooden-spoon-swirl', category: 'liquid', title: 'Wooden spoon stirring soup',
  use: 'Center on a bowl during cooking to draw a wooden spoon pulling glossy ribbons of cream through broth.',
  find: {
    en: ['wooden spoon swirling glossy soup', 'stir soup', 'stirring broth', 'cream spiral', 'soup bowl', 'cooking swirl'],
    zh: ['木勺搅拌浓汤', '搅汤', '汤碗', '奶油漩涡', '汤面油光'],
  },
  events: ['water.splash'], kind: 'vortex', objects: ['bowl', 'spoon'],
  timing: 'loop', duration: 3, release: 0.5, extent: 2.35, extentMax: 3.05, center: [0.24, 0.24],
  params: {
    radius: { default: 1.8, min: 1.2, max: 2.1, about: 'Scale of the bowl and its contents in world units.' },
    depth: { default: 0.73, min: 0.55, max: 0.84, about: 'Apparent depth of the bowl viewed from above.' },
    reach: { default: 0.41, min: 0.26, max: 0.5, about: 'Radius of the stirring path relative to the bowl.' },
    length: { default: 1.04, min: 0.82, max: 1.16, about: 'Length of the carved handle in bowl radii.' },
    head: { default: 0.18, min: 0.14, max: 0.215, about: 'Width of the spoon cup relative to the bowl.' },
    curl: { default: 10, min: 6, max: 15, about: 'How tightly the liquid winds around the spoon.' },
    richness: { default: 0.53, min: 0.12, max: 1, about: 'Breadth of the pale cream folded into the soup.' },
    gloss: { default: 0.85, min: 0.24, max: 1.3, about: 'Strength of the reflections on the liquid ridges.' },
    count: { default: 5, min: 2, max: 8, about: 'Number of herb and oil clusters carried by the current.' },
    swing: { default: 0.32, min: 0.05, max: 0.75, about: 'How much the stroke slows on the far side of each turn.' },
  },
  variants: {
    darkChocolate: {
      about: 'Show thick folds of glossy dark chocolate turning slowly without the utensil or herbs.',
      colors: ['#80381f', '#2c0d0a', '#ad7452', '#ffdfb6'],
      parts: { spoon: { off: true }, garnish: { off: true } }, speed: 0.65,
      params: { richness: 0.16, gloss: 1.22, curl: 8, depth: 0.84 },
    },
    tomatoBisque: {
      about: 'Swirl a wide ribbon of cream through red tomato bisque with a few basil leaves.',
      colors: ['#ed4c22', '#912d12', '#e5d7be', '#fff1c0'],
      parts: { garnish: { colors: ['#4a9c24', '#25602c', '#b1ce55'] }, spoon: { colors: '#bd722f' } },
      params: { richness: 0.97, count: 3, curl: 7, head: 0.2 },
    },
    gardenPea: {
      about: 'Stir a small bowl of green pea soup in brisk, tight circles.',
      colors: ['#9bb93a', '#386327', '#97babb', '#fff9ca'], speed: 1.3,
      params: { radius: 1.42, reach: 0.29, count: 7, curl: 13, gloss: 0.55 },
      parts: { spoon: { colors: '#d69045' } },
    },
  },
  build, reduced: build,
});
