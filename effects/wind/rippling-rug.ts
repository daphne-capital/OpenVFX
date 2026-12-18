import { defineEffect, keys } from '../../core/index.ts';
import { ripplingRug } from '../../shapes/rippling-rug.ts';

function weave(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const p = fx.p as Record<'length' | 'depth' | 'waves' | 'border' | 'tassels' | 'fringe' | 'lift' | 'surge', number>;
  const strength = Math.sqrt(fx.intensity);
  const cloth = {
    size: p.length * strength,
    glow: 0,
    close: { size: keys([0, 1], [0.16, 0.96], [0.68, 0.17], [0.86, 0]) },
  };
  const fold = {
    depth: p.depth, waves: p.waves, trim: p.border, knots: Math.round(p.tassels), fringe: p.fringe,
    lift: p.lift * (calm ? 0.23 : 1), breeze: calm ? 0.55 : 1,
    phase: (u: number) => Math.PI * 2 * (calm ? u : 2*u + p.surge*Math.sin(2*Math.PI*u)),
  };
  fx.shape(ripplingRug, { ...cloth, name: 'fringe', color: 'core', color2: 'accent', p: { ...fold, layer: 2 } });
  fx.shape(ripplingRug, { ...cloth, name: 'weave', color: 'secondary', color2: 'primary', color3: 'accent', p: { ...fold, layer: 0 } });
  fx.shape(ripplingRug, { ...cloth, name: 'diamonds', color: 'accent', color2: 'secondary', color3: 'core', p: { ...fold, layer: 1 } });
  fx.shape(ripplingRug, { ...cloth, name: 'gusts', color: 'secondary', color2: 'primary', p: { ...fold, layer: 3 } });
  fx.sound('wind' as Parameters<typeof fx.sound>[0], { loop: true });
}

export default defineEffect({
  id: 'wind.rippling-rug',
  title: 'Rug rippling in the wind',
  category: 'wind',
  use: 'Place at the centre of a fringed rug to let gusts lift its weave in travelling folds.',
  find: {
    en: ['rug rippling from wind', 'windblown carpet', 'billowing woven rug', 'fluttering tassels', 'flying carpet'],
    zh: ['风吹地毯起伏', '飘动的地毯', '飞毯', '流苏随风摆动'],
  },
  kind: 'deform',
  objects: ['weave', 'diamonds', 'fringe'],
  events: ['weather.storm'],
  timing: 'loop', duration: 3, release: 0.5,
  extent: 2.2, extentMax: 2.9,
  params: {
    length: { default: 2.2, min: 1.55, max: 2.9, about: 'Half span of the rug and the breeze around it, in units.' },
    depth: { default: 0.34, min: 0.25, max: 0.41, about: 'Width across the weave as a share of the span.' },
    lift: { default: 0.13, min: 0.055, max: 0.18, about: 'How high the passing gust lifts the loose end.' },
    waves: { default: 1.55, min: 0.78, max: 2.35, about: 'Number of rolling folds from one end to the other.' },
    surge: { default: 0.08, min: 0.01, max: 0.21, about: 'How much the wind speeds up and eases off each cycle.' },
    border: { default: 0.105, min: 0.07, max: 0.14, about: 'Width of the double woven border.' },
    tassels: { default: 11, min: 6, max: 16, about: 'Number of knotted tassels on each end.' },
    fringe: { default: 0.105, min: 0.06, max: 0.145, about: 'Length of the free threads beyond each hem.' },
  },
  variants: {
    runner: { about: 'A narrow crimson runner with a low rolling wave for a draughty hall.', colors: ['#c54345', '#651b35', '#efb653', '#ffeabe'], params: { depth: 0.25, lift: 0.07, waves: 1.1, tassels: 7 }, speed: 0.72 },
    flyingCarpet: { about: 'A broad indigo carpet with gold knots and a deep billow for a flying mount.', colors: ['#7450cf', '#312060', '#ffb342', '#fff4bb'], params: { depth: 0.4, lift: 0.18, waves: 0.95, fringe: 0.14 }, speed: 1.24 },
    doormat: { about: 'A small plain mat with short, choppy ripples for a windy doorstep.', scale: 0.68, colors: ['#cf9862', '#713b2c', '#ffdc91'], parts: { diamonds: { off: true } }, params: { waves: 2.25, border: 0.075, fringe: 0.065, lift: 0.09 } },
  },
  build(fx) { weave(fx, false); },
  reduced(fx) { weave(fx, true); },
});
