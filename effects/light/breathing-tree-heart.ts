import { defineEffect, TAU, type Fx, type Role } from '../../core/index.ts';
import { heartwood, treeRadiance, warmKernel } from '../../shapes/breathing-tree-heart.ts';

type Params = 'spread' | 'trunk' | 'chest' | 'radius' | 'depth' | 'inhale' | 'reach' | 'taper';

function breathe(fx: Fx<Params>, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const close = { size: (u: number) => Math.pow(Math.max(0, 1 - (u / 0.83) ** 2), 2) };
  const warm = (part: string): Role => fx.recoloured(part) ? 'primary' : 'gold';
  const pulse = (u: number) => {
    const t = u < p.inhale ? u / p.inhale : (1 - u) / (1 - p.inhale);
    return 0.5 - 0.5 * (calm ? 0.1 : p.depth) * Math.cos(TAU * 0.5 * t);
  };
  const after = (u: number) => pulse((u + 0.94) % 1);
  fx.shape(heartwood, {
    name: 'body', size: k, color: 'secondary', color2: 'accent', color3: warm('body'), close,
    p: { spread: p.spread, trunk: p.trunk, chest: p.chest, breath: after, shade: fx.recoloured('body') ? 1 : 0.4 },
  });
  fx.shape(treeRadiance, {
    name: 'halo', size: u => k * p.reach * (0.56 + 0.5 * after(u)), color: warm('halo'),
    color2: 'accent', glow: 0.72, close, p: { breath: after },
  });
  fx.shape(warmKernel, {
    name: 'seed', size: k * p.radius, color: warm('seed'), color2: 'core', color3: 'primary',
    glow: 0.18, close, p: { breath: pulse, taper: p.taper },
  });
  fx.sound('heal', { volume: 0.18, pitch: 0.72 });
}

export default defineEffect<Params>({
  id: 'light.breathing-tree-heart',
  title: 'Breathing Tree Heart',
  category: 'light',
  use: 'Mark a living tree with a warm light that swells and recedes inside its trunk, centered on the hollow.',
  find: {
    en: ['breathing warm glow inside tree', 'pulsing heartwood', 'spirit tree', 'luminous hollow'],
    zh: ['树干内呼吸暖光', '树心脉动', '发光树洞', '生命之树'],
  },
  events: [],
  timing: 'loop',
  duration: 4,
  release: 0.68,
  extent: 1,
  extentMax: 1.1,
  kind: 'glow',
  objects: ['body'],
  params: {
    spread: { default: 1, min: 0.78, max: 1.15, about: 'Width of the canopy and exposed roots.' },
    trunk: { default: 1, min: 0.8, max: 1.27, about: 'Thickness of the trunk or chest.' },
    chest: { default: 0, min: 0, max: 1, about: 'Use a torso above the halfway mark or a tree at zero.' },
    radius: { default: 0.31, min: 0.2, max: 0.41, about: 'Size of the luminous seed in the hollow.' },
    depth: { default: 0.94, min: 0.32, max: 1, about: 'How far the light swells with a breath.' },
    inhale: { default: 0.43, min: 0.26, max: 0.7, about: 'Fraction of each breath spent drawing air in.' },
    reach: { default: 0.71, min: 0.46, max: 0.96, about: 'Reach of the glow cast beyond the seed.' },
    taper: { default: 0.5, min: 0.04, max: 0.92, about: 'How sharply the seed narrows towards its tips.' },
  },
  variants: {
    chest: {
      about: 'A warm light in a breathing chest for meditation and healing.',
      params: { chest: 1, taper: 0.1, radius: 0.4 },
      colors: ['#ffa044', '#612938', '#f07540', '#ffefaa'],
    },
    moonlit: {
      about: 'A slender blue tree with a slow silver breath for moonlit woods.',
      params: { spread: 0.8, inhale: 0.6, taper: 0.85 }, speed: 0.7,
      colors: ['#82ebfc', '#28295e', '#787ffe', '#f3ffff'],
    },
    elder: {
      about: 'A broad old tree with a large golden heart and a long exhale.',
      params: { spread: 1.13, trunk: 1.26, radius: 0.4, reach: 0.94, inhale: 0.29 },
      colors: ['#ffa822', '#4b1637', '#d55028', '#ffffb8'],
    },
  },
  build(fx) { breathe(fx, false); },
  reduced(fx) { breathe(fx, true); },
});
