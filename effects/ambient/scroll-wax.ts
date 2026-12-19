import { defineEffect, keys } from '../../core/index.ts';
import { vellum, moltenLip, waxThreads } from '../../shapes/scroll-wax.ts';

export default defineEffect({
  id: 'ambient.scroll-wax',
  category: 'ambient',
  title: 'Dark wax trickling down a scroll',
  use: 'Centre on a decree as hot wax spills over the top roll and slowly obscures the writing.',
  find: {
    en: ['dark wax trickles down scroll', 'black sealing wax running down parchment', 'molten wax drips on a letter', 'cursed scroll', 'wax rivulets over writing'],
    zh: ['黑蜡沿卷轴流下', '熔化的封蜡滴在羊皮纸上', '蜡液覆盖字迹', '诅咒卷轴'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 3.8, extent: 2.4, extentMax: 3.2,
  kind: 'drops', objects: ['scroll'],
  params: {
    radius: { default: 2.4, min: 1.5, max: 3.2, about: 'Half-size of the scroll and wax together.' },
    lines: { default: 9, min: 5, max: 13, about: 'Number of lines of script underneath the wax.' },
    count: { default: 5, min: 2, max: 7, about: 'Number of hanging wax beads.' },
    spread: { default: 0.41, min: 0.26, max: 0.48, about: 'Distance from the middle to the outermost drip in scroll radii.' },
    thickness: { default: 1, min: 0.62, max: 1.38, about: 'Thickness of the molten lip, trails and rounded tips.' },
    reach: { default: 1.18, min: 0.62, max: 1.29, about: 'Length of the longest run in scroll radii.' },
    flow: { default: 1, min: 0.74, max: 1.55, about: 'Rate at which the hot wax creeps across the writing.' },
    gloss: { default: 0.76, min: 0.18, max: 1, about: 'Reflection strength along the wet edges and beads.' },
  },
  variants: {
    tar: { about: 'Two thick, slow drops of pitch crawl down a sparsely written page.', params: { lines: 5, count: 2, spread: 0.26, thickness: 1.38, flow: 0.76, gloss: 0.26 }, speed: 0.82 },
    scarlet: { about: 'Red wax spills in a broad fringe over a royal decree.', params: { count: 7, spread: 0.48, thickness: 0.81, flow: 1.32 }, parts: { lip: { colors: ['#ce262e', '#580e24', '#ffad75'] }, drips: { colors: ['#ce262e', '#580e24', '#ffad75'] } } },
    frost: { about: 'Silvery wax sets in short glossy drops on a midnight scroll.', colors: ['#96eaff', '#355389', '#f3fffe'], parts: { scroll: { colors: ['#273861', '#161733', '#6476af'] } }, params: { count: 4, reach: 0.66, gloss: 1, lines: 12, flow: 1.5 } },
  },
  build(fx) {
    const { radius, lines, count, spread, thickness, reach, flow, gloss } = fx.p as Record<
      'radius' | 'lines' | 'count' | 'spread' | 'thickness' | 'reach' | 'flow' | 'gloss', number>;
    const seed = fx.rand.range(1, 57);
    const calm = fx.reduced;
    const fold = keys([0, calm ? 1 : 0.55], [0.09, 1], [0.8, 1], [0.93, calm ? 0.8 : 0.11]);
    const end = keys([0, 1], [0.87, 1], [0.92, 0.73], [0.97, 0]);
    const size = (u: number) => radius * Math.sqrt(fx.intensity) * end(u);
    const sign = fx.look.gravity < 0 ? -1 : 1;
    const progress = (u: number) => calm ? 0.51 + u * 0.06 : u;
    const wax = { seed, fold, sign, thickness, spread, gloss, progress };
    fx.shape(vellum, {
      name: 'scroll', size, color: fx.recoloured('scroll') ? 'primary' : 'gold', color2: 'secondary', color3: fx.recoloured('scroll') ? 'accent' : 'core', glow: 0,
      p: { fold, seed, lines: Math.round(lines), natural: fx.recoloured('scroll') ? 0 : 1 },
    });
    fx.shape(waxThreads, {
      name: 'drips', size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { ...wax, count: Math.round(count), reach, flow, natural: fx.recoloured('drips') ? 0 : 1,
        pull: Math.min(1, Math.abs(fx.look.gravity)), drift: 0.072 * Math.tanh(fx.look.wind / 21) },
    });
    fx.shape(moltenLip, {
      name: 'lip', size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { ...wax, natural: fx.recoloured('lip') ? 0 : 1 },
    });
    fx.sound('hit', { at: 0.09, volume: 0.09 });
  },
});
