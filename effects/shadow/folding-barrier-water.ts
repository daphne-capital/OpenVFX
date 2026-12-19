import { defineEffect, ease } from '../../core/index.ts';
import { barrierReflection } from '../../shapes/folding-barrier-water.ts';

export default defineEffect({
  id: 'shadow.folding-barrier-water',
  title: 'Folding barrier shadow on water',
  category: 'shadow',
  use: 'Centre on the water beside a retractable waterfront gate to cast its folding lattice across the waves.',
  find: {
    en: ['folding barrier water shadow', 'scissor gate reflection', 'accordion gate shadow on rippling water', 'retractable fence over a canal'],
    zh: ['折叠护栏水面阴影', '伸缩门倒影', '河面上的栅栏影子', '波光中的剪叉门'],
  },
  events: ['level.start'],
  timing: 'once', duration: 3.2,
  extent: 3.2, extentMax: 4.5,
  kind: 'shadow', objects: ['water'],
  params: {
    radius: { default: 3.2, min: 1.8, max: 4.5, about: 'Half the width of the patch of water.' },
    bays: { default: 4, min: 3, max: 6, about: 'Number of scissor crosses between the gate posts.' },
    height: { default: 0.26, min: 0.17, max: 0.35, about: 'Half the projected height of the open lattice in water radii.' },
    thickness: { default: 0.03, min: 0.019, max: 0.042, about: 'Half the width of each cast bar in water radii.' },
    fold: { default: 0.65, min: 0.3, max: 0.76, about: 'Fraction of the rail travel taken up when folded.' },
    slant: { default: 0.24, min: -0.32, max: 0.36, about: 'Sideways cast of the gate from foot to top.' },
    chop: { default: 0.036, min: 0.009, max: 0.063, about: 'Horizontal distortion of the shadow by the waves.' },
    rows: { default: 15, min: 9, max: 21, about: 'Number of travelling wave bands across the pool.' },
    current: { default: 3, min: 1, max: 5, about: 'Wave bands passing a post on each cycle.' },
  },
  variants: {
    canal: { about: 'A low three-bay gate moving slowly over still green canal water.',
      colors: ['#37bea8', '#12556b', '#97ecce'], speed: 0.72,
      params: { bays: 3, height: 0.19, chop: 0.011, rows: 10, current: 1 } },
    breakwater: { about: 'A heavy harbour barrier in fast, choppy blue surf.',
      colors: ['#479ed6', '#253567', '#a3e6ff'], speed: 1.25,
      params: { height: 0.33, thickness: 0.041, chop: 0.059, fold: 0.72, current: 5 } },
    sundown: { about: 'A long reversed shadow on copper water with fine golden ripples.',
      colors: ['#f18454', '#653663', '#ffcf76'],
      params: { slant: -0.31, bays: 5, fold: 0.41, thickness: 0.021, rows: 19 } },
  },
  build(fx) {
    const { radius, bays, height, thickness, fold, slant, chop, rows, current } = fx.p as Record<
      'radius' | 'bays' | 'height' | 'thickness' | 'fold' | 'slant' | 'chop' | 'rows' | 'current', number>;
    const phase = fx.rand.range(0, Math.PI * 2);
    const motion = fx.reduced ? 0.17 : 1;
    const waterline = (u: number) => ease.smooth(Math.max(0, Math.min(1, u / 0.18, (0.95 - u) / 0.21)));
    const plane = {
      space: 'ground' as const, dur: fx.duration, glow: 0,
      size: (u: number) => radius * Math.sqrt(fx.intensity) * Math.min(1, waterline(u) * 6),
    };
    const water = {
      phase, aperture: waterline, bays: Math.round(bays), height, thickness, slant, rows,
      chop: chop * motion,
      flow: (u: number) => fx.reduced ? 0 : Math.PI * 2 * u * current,
      fold: (u: number) => fold * (fx.reduced ? 0.25 : ease.smooth(Math.max(0, Math.min(1, (u - 0.21) / 0.47)))),
    };
    fx.shape(barrierReflection, { ...plane, name: 'water', color: 'primary', color2: 'secondary', color3: 'accent',
      p: { ...water, pass: 0 } });
    fx.shape(barrierReflection, { ...plane, name: 'lattice', color: 'secondary', color2: 'primary', color3: 'accent',
      p: { ...water, pass: 1 } });
    fx.shape(barrierReflection, { ...plane, name: 'crests', color: 'accent', color2: 'core', color3: 'primary',
      p: { ...water, pass: 2 } });
    fx.sound('water', { at: 0.18, volume: 0.16 });
  },
});
