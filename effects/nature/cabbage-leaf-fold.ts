import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { cabbageWeb } from '../../shapes/cabbage-web.ts';

function build(fx: Fx) {
  const { size, breadth, fold, crinkle, ribs, turns, drift, drop } = fx.p as Record<
    'size' | 'breadth' | 'fold' | 'crinkle' | 'ribs' | 'turns' | 'drift' | 'drop', number>;
  const calm = fx.reduced;
  const { gravity, wind, floor, lift } = fx.look;
  const lean = fx.rand.range(-0.62, -0.14);
  const seedAngle = fx.rand.range(0, TAU);
  const phase = fx.rand.range(-0.2, 0.2);
  const scale = size * Math.sqrt(fx.intensity);
  const life = keys([0, 0], [0.04, 0.74], [0.1, 1], [0.76, 1], [0.83, 0.76], [0.93, 0], [1, 0]);
  const flap = (u: number) => calm ? 0.32 * Math.sin(Math.PI*u) : Math.sin(TAU*u+phase) ** 2;
  const pos = (u: number): Vec2 => {
    const travel = u * (0.48 + 0.52*u);
    const x = (calm ? 0.16 : 1) * drift * Math.sin(TAU*u*1.32) + wind*0.09*travel;
    const y = travel * (0.12*lift - drop*gravity*(calm ? 0.68 : 1));
    return [x, Math.max(floor?.y ?? -Infinity, y)];
  };
  const pose = {
    dur: fx.duration, pos, glow: 0,
    size: (u: number) => scale * life(u),
    rot: (u: number) => lean + (calm ? 0.25*u : TAU*turns*u - 0.24*Math.sin(2*TAU*u)),
  };
  const web = {
    bow: (u: number) => 0.25*flap(u) - 0.09,
    pleat: crinkle, veins: Math.round(ribs), seedAngle,
  };
  fx.shape(cabbageWeb, {
    ...pose, name: 'blade', color: 'primary', color2: 'secondary', color3: 'core',
    p: { ...web, panel: 0, spread: u => -breadth*(0.83 + 0.15*Math.cos(TAU*u+phase)), tilt: -0.065 },
  });
  fx.shape(cabbageWeb, {
    ...pose, name: 'fold', color: 'accent', color2: 'primary', color3: 'core',
    p: { ...web, panel: 1, spread: u => breadth*Math.cos(fold*flap(u)),
      tilt: u => -0.18*flap(u), seedAngle: seedAngle + 1.2 },
  });
  fx.shape(cabbageWeb, {
    ...pose, name: 'midrib', color: 'core', color2: 'accent', p: { ...web, panel: 2 },
  });
  fx.sound('whoosh', { at: 0.32, pitch: 1.72, volume: 0.12 });
  fx.sound('sweep', { at: 1.29, pitch: 1.52, volume: 0.08 });
}

export default defineEffect({
  id: 'nature.cabbage-leaf-fold', category: 'nature', title: 'Tumbling cabbage leaf',
  use: 'Play where a torn cabbage leaf breaks loose to let its crinkled blade fold over itself and tumble down.',
  find: {
    en: ['cabbage leaf tumbling and folding', 'crinkled cabbage leaf', 'loose vegetable leaf', 'folding savoy cabbage', 'tumbling greens'],
    zh: ['卷心菜叶翻滚折叠', '包菜叶飘落', '卷曲的菜叶', '白菜叶翻飞'],
  },
  events: ['item.drop'], kind: 'debris', objects: [], elemental: true,
  timing: 'once', duration: 2, center: [0, -0.7], extent: 2.02, extentMax: 2.72,
  params: {
    size: { default: 1.32, min: 0.85, max: 1.58, about: 'Reach of the blade from its centre.' },
    breadth: { default: 0.79, min: 0.52, max: 0.86, about: 'Fan width on each side of the cut rib.' },
    fold: { default: 2.26, min: 1.1, max: 2.82, about: 'Maximum hinge angle in radians as the front flap curls across the back.' },
    crinkle: { default: 0.062, min: 0.018, max: 0.092, about: 'Depth of the puckers around the scalloped margin.' },
    ribs: { default: 5, min: 3, max: 7, about: 'Number of branching ribs down each side of the blade.' },
    turns: { default: 1.18, min: 0.35, max: 1.85, about: 'End-over-end revolutions during the tumble.' },
    drift: { default: 0.43, min: 0.08, max: 0.78, about: 'Sideways reach as the leaf catches air.' },
    drop: { default: 1.75, min: 0.45, max: 2.5, about: 'Distance of descent in still air at normal gravity.' },
  },
  variants: {
    savoy: { about: 'A ruffled green outer leaf wraps itself tight on each turn.',
      colors: ['#79b743', '#154b37', '#c3e473', '#fff7ce'], params: { crinkle: 0.09, fold: 2.68, ribs: 7, breadth: 0.86 } },
    redCabbage: { about: 'A compact purple wedge twists quickly off a chopping board.',
      colors: ['#b04195', '#4b2059', '#e18fc0', '#ffebe9'], speed: 1.32, params: { turns: 1.8, size: 0.98, drift: 0.7 } },
    napa: { about: 'A long pale inner leaf opens gently in a slow tumble.', speed: 0.8,
      colors: ['#bfde68', '#65a344', '#e7ef97', '#fffde7'], params: { breadth: 0.54, fold: 1.68, turns: 0.64, crinkle: 0.03 } },
  },
  build, reduced: build,
});
