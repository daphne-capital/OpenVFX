import { defineEffect, keys } from '../../core/index.ts';
import { escapingShade, lookingGlass, mirrorBezel, mirrorSweep } from '../../shapes/mirror-escape.ts';

const duration = 2.4;

function play(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const { breadth, rim, reach, bulk, folds, escape, shine, gaze } = fx.p as Record<'breadth' | 'rim' | 'reach' | 'bulk' | 'folds' | 'escape' | 'shine' | 'gaze', number>;
  const span = 2.1 * Math.sqrt(fx.intensity);
  const open = keys([0, 0], [0.07, 0.85], [0.14, 1], [0.76, 1], [0.83, 0.89], [0.92, 0.22], [0.965, 0]);
  const size = (u: number) => span * open(u);
  const travel = (u: number) => {
    const f = Math.max(0, Math.min(1, (u - 0.21) / escape));
    return calm ? 0.24 + f * 0.47 : f * f * (3 - 2 * f);
  };
  const shift = (u: number) => Math.sin(u * (calm ? 0.6 : 3.8));
  fx.shape(lookingGlass, {
    name: 'glass', dur: duration, size, color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
    p: { breadth, slide: shift },
  });
  fx.shape(mirrorBezel, {
    name: 'frame', dur: duration, size, color: 'accent', color2: 'secondary', color3: 'core', glow: 0,
    p: { breadth, rim, turn: shift },
  });
  fx.shape(escapingShade, {
    name: 'shadow', dur: duration, size, color: 'secondary', color2: 'accent', color3: 'core', glow: 0,
    p: {
      breadth, reach, bulk, folds, gaze, travel, phase: (u) => u * (calm ? 1 : 8),
      release: (u) => {
        const f = Math.max(0, Math.min(1, (u - 0.21 - 0.75 * escape) / 0.27));
        return (calm ? 0.28 : 0.89) * f * f * (3 - 2 * f);
      },
    },
  });
  fx.shape(mirrorSweep, {
    name: 'glint', dur: duration, size, color: 'primary', color2: 'core', glow: 0.12,
    p: { breadth, shine, slide: (u) => -0.62 - 0.32 * travel(u) + 0.08 * shift(u) },
  });
  fx.sound('whoosh', { at: duration * (0.21 + escape * 0.28) });
}

export default defineEffect({
  id: 'shadow.mirror-escape',
  title: 'Shadow slipping out of a mirror',
  category: 'shadow',
  use: 'Place at the threshold of a haunted mirror when its reflection breaks free and leans out to the right.',
  find: {
    en: ['shadow shifting out of mirror', 'haunted looking glass', 'reflection coming to life', 'shadow emerging from mirror', 'ghost crossing glass'],
    zh: ['黑影从镜子里钻出', '镜中鬼影', '镜中倒影逃脱', '闹鬼的镜子'],
  },
  events: ['spawn'],
  timing: 'once',
  duration,
  extent: 2.05,
  extentMax: 2.28,
  kind: 'shadow',
  objects: ['glass', 'frame', 'glint'],
  params: {
    breadth: { default: 0.42, min: 0.35, max: 0.54, about: 'Half-width of the oval mirror relative to the scene.' },
    rim: { default: 0.14, min: 0.09, max: 0.19, about: 'Thickness of the cut outer bezel.' },
    reach: { default: 0.82, min: 0.68, max: 0.95, about: 'How far the head travels away from the glass.' },
    bulk: { default: 1, min: 0.75, max: 1.1, about: 'Size of the head, shoulders and trailing mantle.' },
    folds: { default: 4, min: 2, max: 7, about: 'Number of torn folds along the tail of the shadow.' },
    escape: { default: 0.46, min: 0.28, max: 0.58, about: 'Fraction of the play spent leaving the glass.' },
    shine: { default: 0.08, min: 0.04, max: 0.16, about: 'Width of the two reflected streaks on the pane.' },
    gaze: { default: 1, min: 0.55, max: 1.32, about: 'Size of the two points of light in the face.' },
  },
  variants: {
    specter: { about: 'A narrow silver mirror gives up a slight, slow blue specter.', colors: ['#8ddfff', '#383a87', '#a3ffef'], speed: 0.78, params: { breadth: 0.36, bulk: 0.78, escape: 0.57, folds: 6 } },
    ambush: { about: 'A broad, red-eyed shadow lunges from a bronze frame for a sudden encounter.', colors: ['#ef7748', '#601c4e', '#ffb245', '#ff3621'], speed: 1.4, params: { bulk: 1.09, gaze: 1.3, reach: 0.94, escape: 0.29, rim: 0.18 } },
    pool: { about: 'A frameless violet pool releases a ragged reflection with a long train.', colors: ['#dca5ff', '#451866', '#9367ff'], parts: { frame: { off: true } }, params: { breadth: 0.53, shine: 0.14, folds: 7, reach: 0.92 } },
  },
  build(fx) { play(fx, false); },
  reduced(fx) { play(fx, true); },
});
