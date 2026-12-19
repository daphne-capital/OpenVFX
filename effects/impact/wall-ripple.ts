import { defineEffect, keys } from '../../core/index.ts';
import { wallRelief } from '../../shapes/wall-relief.ts';

const duration = 1.8;

function ripple(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const { radius, roundness, courses, depth, waves, settle, joints } = fx.p as Record<'radius' | 'roundness' | 'courses' | 'depth' | 'waves' | 'settle' | 'joints', number>;
  const reach = radius * Math.sqrt(fx.intensity);
  const scale = keys([0, 0.74], [0.09, 1], [0.75, 1], [0.93, 0]);
  const pressure = keys([0, 0], [0.14, 1], [0.48, 0.86], [1, 0]);
  const size = (u: number) => reach * scale(u);
  const p = {
    roundness, courses: Math.round(courses), waves, joints,
    front: (u: number) => {
      const t = Math.min(1, u / settle);
      return calm ? 0.26 + 0.16 * t : 0.04 + 1.02 * (1.4 * t - 0.4 * t * t);
    },
    lift: (u: number) => depth * (calm ? 0.42 : 1) * pressure(Math.min(1, u / settle)),
  };
  fx.shape(wallRelief, {
    name: 'wall', dur: duration, size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { ...p, pass: 0 },
  });
  fx.shape(wallRelief, {
    name: 'troughs', dur: duration, size, color: 'secondary', color2: 'accent', glow: 0,
    p: { ...p, pass: 1 },
  });
  fx.shape(wallRelief, {
    name: 'crests', dur: duration, size, color: 'accent', color2: 'core', glow: 0,
    p: { ...p, pass: 2 },
  });
  fx.sound('hit', { pitch: 0.64 });
}

export default defineEffect({
  id: 'impact.wall-ripple',
  title: 'Wall ripple',
  category: 'impact',
  use: 'Place at the point of contact to make a solid wall buckle in outward waves and settle flat again.',
  find: {
    en: ['wall surface rippling and smoothing', 'brick wall undulation', 'masonry flexes', 'solid surface ripple', 'wall settles flat'],
    zh: ['墙面波动后恢复平整', '砖墙涟漪', '墙体起伏', '表面抚平'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration, extent: 2.2, extentMax: 3.2,
  kind: 'deform', objects: ['wall'],
  params: {
    radius: { default: 2.2, min: 1.5, max: 3.2, about: 'Half size of the patch of wall in units.' },
    courses: { default: 5, min: 3, max: 8, about: 'Number of staggered rows of blocks.' },
    depth: { default: 1, min: 0.55, max: 1.35, about: 'How far the surface bulges out of alignment.' },
    waves: { default: 2.7, min: 1.45, max: 4, about: 'Number of folds per patch radius.' },
    settle: { default: 0.69, min: 0.42, max: 0.81, about: 'Fraction of the play before the last fold flattens.' },
    roundness: { default: 0.05, min: 0.02, max: 0.68, about: 'Corner radius from square wall to rounded loaf.' },
    joints: { default: 1, min: 0, max: 1, about: 'Strength of the mortar grooves, 0 for an unbroken surface.' },
  },
  variants: {
    dough: {
      about: 'Broad soft folds relax into a smooth mound of bread dough after kneading.',
      colors: { primary: '#ffda91', secondary: '#ad5729', accent: '#ffe8ba', core: '#fff8e1' },
      params: { roundness: 0.68, joints: 0, waves: 1.55, depth: 0.82, settle: 0.59 }, speed: 0.8,
    },
    fortress: {
      about: 'A heavy impact heaves three courses of massive slate blocks out of line.',
      colors: ['#97b5c9', '#475377', '#66cfcc'], params: { courses: 3, depth: 1.3, waves: 2, radius: 2.8 },
    },
    steelPanel: {
      about: 'A smooth steel wall bows at the point of impact and sends bright ripples outward.',
      colors: { primary: '#8496a8', secondary: '#293a4c', accent: '#c7e3f5', core: '#ffffff' },
      params: { joints: 0, roundness: 0.02, depth: 1.18, waves: 2.85, settle: 0.76, radius: 2.2 },
    },
    tremor: {
      about: 'A quick shiver travels through a close weave of small red bricks.',
      colors: ['#ff8755', '#963342', '#ffb845'], params: { courses: 8, waves: 3.8, settle: 0.56 }, speed: 1.3,
    },
  },
  build(fx) { ripple(fx, false); },
  reduced(fx) { ripple(fx, true); },
});
