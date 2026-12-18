import { defineEffect, keys } from '../../core/index.ts';
import { clothRime } from '../../shapes/cloth-rime.ts';

export default defineEffect({
  id: 'ice.cloth-rime',
  title: 'Frost crust forming on cloth',
  category: 'ice',
  use: 'Place at the centre of a scarf or sail as freezing air turns its woven folds rigid with frost.',
  find: {
    en: ['frost crust forming on cloth', 'fabric freezing over', 'rime creeping along woven threads', 'icy scarf fringe', 'frozen textile'],
    zh: ['布料表面结霜', '织物结冰', '霜花沿着纤维蔓延', '围巾冻硬', '冰霜覆盖布面'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.9, extent: 1.65, extentMax: 2.1,
  kind: 'creep', objects: ['cloth'], elemental: true,
  params: {
    radius: { default: 1.58, min: 1, max: 2.04, about: 'Half span of the cloth and its frost in game units.' },
    depth: { default: 0.50, min: 0.30, max: 0.59, about: 'Depth from the middle out to each stitched hem.' },
    fold: { default: 0.084, min: 0.03, max: 0.125, about: 'Height of the rolling folds under the ice.' },
    threads: { default: 16, min: 9, max: 23, about: 'Thread bundles per unit of the weave, including the fringe.' },
    crystals: { default: 3.2, min: 2.1, max: 6.4, about: 'Frost ferns per half span of cloth.' },
    tine: { default: 0.042, min: 0.019, max: 0.062, about: 'Thickness of the needles on each fern.' },
    coverage: { default: 0.73, min: 0.34, max: 1, about: 'Share of the cloth overtaken by the frozen crust.' },
    freezeTime: { default: 0.55, min: 0.31, max: 0.69, about: 'Fraction of the play before the ice stops advancing.' },
  },
  variants: {
    scarf: { about: 'A narrow rippled scarf with coarse tassels and a touch of rime.', params: { depth: 0.30, threads: 10, fold: 0.12, coverage: 0.44 } },
    hardFreeze: { about: 'A sudden deep freeze seals the entire cloth in a thick shell.', params: { freezeTime: 0.32, coverage: 1, tine: 0.055, crystals: 3.1 }, colors: ['#83c9fa', '#275387', '#baefff', '#f8ffff'] },
    lace: { about: 'Delicate lilac frost spreads slowly across a fine, nearly flat weave.', params: { threads: 22, fold: 0.035, crystals: 6, tine: 0.023, freezeTime: 0.68 }, colors: ['#afa4ff', '#54316b', '#f1b9ed', '#fff5fe'] },
  },
  build(fx) {
    const { radius, depth, fold, threads, crystals, tine, coverage, freezeTime } = fx.p;
    const phase = fx.rand.next() * 6.28;
    const size = keys([0, 0], [0.08, 1], [0.74, 1], [0.82, 0.82], [0.93, 0]);
    const span = radius * Math.sqrt(fx.intensity);
    const surface = {
      size: (u: number) => span * size(u),
      rot: -0.095,
    };
    const weave = {
      depth, fold, threads, crystals, tine, phase,
      reach: (u: number) => {
        const t = Math.min(1, Math.max(0, (u - 0.045) / (freezeTime - 0.045)));
        return -1.15 + (0.32 + 1.99 * coverage) * (t + 0.12 * Math.sin(Math.PI * t));
      },
    };
    fx.shape(clothRime, { ...surface, name: 'cloth', color: 'secondary', color2: 'primary', color3: 'accent', p: { ...weave, pass: 0 } });
    const flat = fx.look.solid > 0;
    fx.shape(clothRime, { ...surface, name: 'crust', color: flat ? 'accent' : 'primary', color2: 'secondary', color3: flat ? 'primary' : 'accent', p: { ...weave, pass: 1 } });
    fx.shape(clothRime, { ...surface, name: 'ferns', color: 'core', color2: 'core', color3: 'accent', glow: 0.28, p: { ...weave, pass: 2 } });
    fx.sound('sweep', { at: 0.09, pitch: 1.42, volume: 0.22 });
    fx.sound('sparkle', { at: freezeTime * 1.7, pitch: 1.27, volume: 0.35 });
  },
});
