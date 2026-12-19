import { defineEffect, keys, type Fx } from '../../core/index.ts';
import { tutu } from '../../shapes/tutu-ripple.ts';

type Controls = 'radius' | 'drop' | 'folds' | 'ripple' | 'beats' | 'fringe' | 'waist';

function build(fx: Fx<Controls>) {
  const { radius, drop, folds, ripple, beats, fringe, waist } = fx.p as Record<Controls, number>;
  const calm = fx.reduced;
  const phase = fx.rand.angle();
  const travel = Math.PI * 2 * (calm ? 1 : Math.round(beats));
  const cloth = {
    size: radius * Math.sqrt(fx.intensity), dur: fx.duration, glow: 0,
    close: { size: keys([0, 1], [0.18, 0.94], [0.48, 0.51], [0.76, 0.06], [0.86, 0]) },
  };
  const p = {
    phase, drop, folds: Math.round(folds), waist, fringe,
    ripple: ripple * (calm ? 0.18 : 1),
    time: (u: number) => u * travel,
    drift: calm ? 0.06 : 1,
  };
  fx.shape(tutu, { ...cloth, name: 'fringe', color: 'accent', color2: 'primary', color3: 'core', p: { ...p, part: 0 } });
  fx.shape(tutu, { ...cloth, name: 'tulle', color: 'primary', color2: 'secondary', color3: 'core', p: { ...p, part: 1 } });
  fx.shape(tutu, { ...cloth, name: 'lace', color: 'accent', color2: 'secondary', color3: 'core', p: { ...p, part: 2 } });
  fx.shape(tutu, { ...cloth, name: 'sash', color: 'secondary', color2: 'accent', color3: 'core', p: { ...p, part: 3 } });
  fx.sound('sweep', { loop: true, volume: 0.12 });
}

export default defineEffect({
  id: 'ambient.tutu-ripple', title: 'Ballet skirt fringe rippling', category: 'ambient',
  use: 'Anchor the sash at a dancer’s waist during a turn to send a rolling wave through the tulle and its loose fringe.',
  find: {
    en: ['ballet skirt fringe rippling', 'fluttering tutu hem', 'ballerina tulle skirt', 'pirouette lace trim'],
    zh: ['芭蕾舞裙流苏起伏', '纱裙裙摆飘动', '芭蕾舞者旋转', '波浪蕾丝裙边'],
  },
  events: ['buff.speed'], timing: 'loop', duration: 3, release: 0.5,
  extent: 1.4, extentMax: 1.95, kind: 'deform', objects: ['sash', 'tulle'],
  params: {
    radius: { default: 1.4, min: 0.9, max: 1.95, about: 'Half span of the flared skirt including room for the flying tips.' },
    drop: { default: 0.42, min: 0.31, max: 0.57, about: 'Depth of the front hem below the waist in skirt radii.' },
    folds: { default: 15, min: 9, max: 22, about: 'Number of gathers fanning out across the front of the tutu.' },
    ripple: { default: 0.074, min: 0.025, max: 0.115, about: 'Lift of the travelling wave in skirt radii.' },
    beats: { default: 2, min: 1, max: 4, about: 'Number of wave beats in one three-second turn.' },
    fringe: { default: 0.1, min: 0.055, max: 0.17, about: 'Free length of the strands below the scalloped lace.' },
    waist: { default: 0.18, min: 0.12, max: 0.27, about: 'Half width of the fitted sash in skirt radii.' },
  },
  variants: {
    adagio: { about: 'Long soft folds sway slowly under a lilac sash.', colors: ['#d5befa', '#745393', '#fff2ee'], params: { folds: 10, beats: 1, drop: 0.55, ripple: 0.045 } },
    fouette: { about: 'A fast turn lifts a wide rose skirt nearly horizontal.', colors: ['#ffafca', '#aa386f', '#ffe4b5'], params: { beats: 4, radius: 1.68, drop: 0.32, ripple: 0.1, fringe: 0.065 } },
    swan: { about: 'Fine frosted pleats trail long featherlike threads for a gliding entrance.', colors: ['#def7ff', '#6486ba', '#f5feff'], params: { folds: 21, fringe: 0.16, waist: 0.14, radius: 1.19 } },
  },
  build, reduced: build,
});
