import { defineEffect, keys } from '../../core/index.ts';
import { cinchLine, cinchPost } from '../../shapes/rope-cinch.ts';

export default defineEffect({
  id: 'ambient.rope-cinch',
  title: 'Coiled rope tightening around a post',
  category: 'ambient',
  use: 'Centre on the binding point when a mooring line pulls taut or a rope trap locks around a stake.',
  find: {
    en: ['coiled rope tightening around post', 'cinch rope around a stake', 'mooring line pulled taut', 'tighten a lashing', 'rope binding a pole'],
    zh: ['绳索绕柱收紧', '缆绳拉紧', '绳圈勒紧木桩', '系紧绳结'],
  },
  events: ['ui.confirm'],
  timing: 'once',
  duration: 1.6,
  extent: 1.8,
  extentMax: 1.8,
  kind: 'cord',
  objects: ['post'],
  params: {
    turns: { default: 3, min: 2, max: 5, about: 'Number of full rope passes across the front of the post.' },
    radius: { default: 0.27, min: 0.2, max: 0.34, about: 'Post radius as a fraction of the framing half-width.' },
    thickness: { default: 0.054, min: 0.039, max: 0.064, about: 'Half-width of the rope and its bound tips.' },
    slack: { default: 0.31, min: 0.17, max: 0.39, about: 'Extra radius of the loose coils before the tug.' },
    draw: { default: 0.48, min: 0.32, max: 0.62, about: 'Fraction of the play spent drawing the turns tight.' },
    lay: { default: 0.106, min: 0.07, max: 0.17, about: 'Distance between twists in the braided cord.' },
    height: { default: 0.74, min: 0.6, max: 0.83, about: 'Half-length of the visible timber below its cut face.' },
  },
  variants: {
    dockside: {
      about: 'A thick flax hawser settles slowly over a weathered dock piling.',
      colors: ['#e8ae59', '#72432d', '#fff1a8'], parts: { post: { colors: ['#865635', '#462c2a', '#d7a365'] } },
      params: { turns: 4, thickness: 0.063, radius: 0.32, draw: 0.6, lay: 0.14 },
    },
    snare: {
      about: 'Two loose loops snap shut quickly around a slim stake for a trap trigger.',
      speed: 1.32, params: { turns: 2, radius: 0.2, slack: 0.39, draw: 0.33, height: 0.62 },
      colors: ['#eb5947', '#60254e', '#ffe985'],
    },
    fineLashing: {
      about: 'Five close turns of fine blue line bind a tall spar.',
      params: { turns: 5, thickness: 0.04, lay: 0.075, slack: 0.2, height: 0.82 },
      colors: ['#63dbca', '#244267', '#d5f4ff'],
    },
  },
  build(fx) { drawCinch(fx, false); },
  reduced(fx) { drawCinch(fx, true); },
});

function drawCinch(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const { radius, slack, draw, height, thickness, lay } = fx.p as Record<'radius' | 'slack' | 'draw' | 'height' | 'thickness' | 'lay', number>;
  const turns = Math.round(fx.p.turns!);
  const k = Math.sqrt(fx.intensity);
  const finish = 0.085 + draw;
  // Keep the lowest hanging turn on the timber even with a short stake.
  const clearance = height - 0.32*(radius+0.78*thickness+slack) - thickness;
  const spacing = Math.min(0.085, Math.max(0.012, 2*clearance/(turns-1) - 2.06*thickness));
  const size = keys([0, 0], [0.055, 1.46*k], [0.11, 1.8*k], [0.755, 1.8*k], [0.815, 1.62*k], [0.9, 0.46*k], [0.955, 0]);
  const pull = (u: number) => {
    const t = Math.min(1, Math.max(0, (u-0.085)/draw));
    const eased = t*t*(3-2*t);
    return calm ? 0.68+0.32*eased : eased;
  };
  const coil = (face: number) => fx.shape(cinchLine, {
    name: face === 2 ? 'tails' : 'coils', dur: 1.6, size, glow: 0,
    color: 'primary', color2: 'secondary', color3: 'core',
    p: {
      face, turns, thick: thickness, lay, pull,
      radius: (u: number) => radius+0.78*thickness+slack*(1-pull(u)),
      pitch: (u: number) => 2.06*thickness + (1-pull(u))*spacing,
      reach: (u: number) => 0.9-Math.min(0.16,0.84-radius-slack-thickness)*(1-pull(u)),
    },
  });
  coil(0);
  fx.shape(cinchPost, {
    name: 'post', dur: 1.6, size, glow: 0, color: 'secondary', color2: 'accent', color3: 'core',
    p: { radius, height },
  });
  coil(2);
  coil(1);
  fx.sound('whoosh', { at: 1.6*(finish-0.2) });
  fx.sound('hit', { at: 1.6*finish });
  fx.signal('taut', 1.6*finish);
}
