import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { polarCurtain } from '../../shapes/polar-curtain.ts';

type Params = 'span' | 'height' | 'folds' | 'wave' | 'rays' | 'lean' | 'drift';

function sky(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const scale = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const phase = TAU * fx.rand.next();
  const turn = (u: number) => calm ? 0.09 * Math.sin(TAU*u) : TAU*u + p.drift * Math.sin(TAU*u);
  const close = flat ? { p: { reach: keys([0, 1], [0.38, 0.44], [0.65, 0]) }, size: keys([0, 1], [0.23, 0.94], [0.5, 0.48], [0.66, 0]) }
    : { alpha: keys([0, 1], [0.42, 0.28], [0.82, 0]) };
  const size = [p.span * scale, 3.45 * scale] as const;
  const common = { phase, turn, folds: p.folds, wave: p.wave, rays: p.rays, lean: p.lean, height: p.height, flat: flat ? 1 : 0 };
  // The near and distant folds travel in opposite directions. Their different
  // pitches let the ridge disappear behind one bank and reappear at the next.
  fx.shape(polarCurtain, {
    name: 'farVeil', size, close, color: 'accent', color2: 'secondary', color3: fx.recoloured('farVeil') ? 'primary' : 'good',
    alpha: flat ? 1 : 0.63, glow: 0.65,
    p: { ...common, phase: phase + 2.1, turn: u => -turn(u), depth: 1,
      folds: 0.74*p.folds, wave: 0.76*p.wave, height: 0.84*p.height },
  });
  const painted = fx.recoloured('curtain');
  fx.shape(polarCurtain, {
    name: 'curtain', size, close, color: painted ? 'primary' : 'good',
    color2: painted ? 'secondary' : flat ? 'good' : 'primary',
    color3: painted || flat ? 'accent' : 'secondary', glow: 0.78, p: common,
  });
  fx.shape(polarCurtain, {
    name: 'fringe', size, close, color: fx.recoloured('fringe') ? 'primary' : 'good',
    color2: 'core', glow: 0.86, p: { ...common, hem: 1 },
  });
  fx.sound('portal', { loop: true, pitch: 0.72, volume: 0.12 });
}

export default defineEffect({
  id: 'light.northern-lights',
  title: 'Northern lights',
  category: 'light',
  use: 'Place in the night sky above the horizon for gently waving curtains of green polar light.',
  find: {
    en: ['waving green northern lights', 'aurora borealis', 'northern lights', 'rippling aurora', 'polar sky lights', 'aurora australis'],
    zh: ['绿色极光', '北极光', '极光光幕', '夜空中飘动的极光', '南极光'],
  },
  events: ['weather.storm'],
  timing: 'loop', duration: 8, attack: 0.5, release: 0.9,
  extent: 5, extentMax: 7,
  kind: 'glow', objects: [],
  params: {
    span: { default: 5, min: 3.6, max: 7, about: 'Half the width of the display in world units.' },
    height: { default: 1, min: 0.55, max: 1.3, about: 'How far rays climb above the lower edge.' },
    folds: { default: 1.8, min: 0.8, max: 3.3, about: 'Number of broad folds across the curtain.' },
    wave: { default: 0.23, min: 0.08, max: 0.34, about: 'Vertical swing of the ripples along each bank.' },
    rays: { default: 43, min: 12, max: 76, about: 'Density of fine rays running through the folds.' },
    lean: { default: 0.09, min: -0.24, max: 0.26, about: 'Sideways slant of the rays, negative to lean left.' },
    drift: { default: 0.34, min: -0.75, max: 0.85, about: 'How much the waves speed up and slow down during a cycle.' },
  },
  variants: {
    northernLights: { about: 'Tall emerald rays with violet tips spread slowly across a clear winter sky.',
      colors: ['#38f590', '#219eb1', '#9667ff'], params: { folds: 1.1, height: 1.27, rays: 60 }, speed: 0.75 },
    pinkStorm: { about: 'Sharp rose and indigo folds race across the sky during a magnetic storm.',
      colors: ['#ff538a', '#9035d6', '#6092ff'], params: { folds: 3, wave: 0.32, lean: -0.18 }, speed: 1.5 },
    dusk: { about: 'A low, nearly still blue veil traces a distant twilight horizon.',
      colors: ['#5cd6ff', '#514dc0', '#e798fd'], params: { height: 0.62, wave: 0.11, rays: 18 }, parts: { fringe: { off: true } }, speed: 0.5 },
  },
  build(fx) { sky(fx, false); },
  reduced(fx) { sky(fx, true); },
});
