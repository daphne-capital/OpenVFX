import { clamp01, defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { creaseLift } from '../../shapes/crease-lift.ts';

type Controls = 'span' | 'depth' | 'lift' | 'split' | 'riseTime' | 'rules' | 'margin' | 'skew';
const duration = 1.8;

function paper(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { span, depth, lift, split, riseTime, rules, margin, skew } = fx.p as Record<Controls, number>;
    const tilt = (fx.rand.next() - 0.5) * 0.14;
    const peak = lift * Math.min(1.04, Math.sqrt(fx.intensity));
    const smooth = (t: number) => ease.smooth(clamp01(t));
    const angle = (u: number) => {
      const raised = smooth((u - 0.075) / riseTime) * (1 - smooth((u - 0.60) / 0.28));
      const settle = Math.max(0, u - riseTime - 0.075);
      const flex = Math.sin(settle * 32) * Math.exp(-settle * 11);
      return peak * (calm ? 0.52 + 0.24 * raised : 0.09 + raised * (0.91 - 0.12 * flex));
    };
    const size = (u: number) => span * Math.sqrt(fx.intensity) *
      ease.outCubic(clamp01(u / 0.15)) * (1 - smooth((u - 0.74) / 0.20));
    const base = { size, rot: tilt, dur: duration, glow: 0 };
    const p = { angle, depth, split, skew, rules: Math.round(rules), trim: margin };
    fx.shape(creaseLift, { ...base, name: 'shadow', color: 'secondary', p: { ...p, layer: 0 } });
    fx.shape(creaseLift, { ...base, name: 'paper', color: 'accent', color2: 'primary', color3: 'secondary',
      p: { ...p, layer: 1 } });
    fx.shape(creaseLift, { ...base, name: 'ruling', color: 'primary', color2: 'accent',
      p: { ...p, layer: 2 } });
    fx.shape(creaseLift, { ...base, name: 'crease', color: 'accent', color2: 'secondary', color3: 'core',
      p: { ...p, layer: 3, sweep: (u: number) => calm ? 0.5 : 1.28 - 1.56 * smooth((u - 0.12) / (riseTime + 0.19)) } });
    fx.sound('whoosh', { at: 0.16, volume: 0.14, pitch: 1.45 });
  };
}

export default defineEffect({
  id: 'ambient.crease-lift', title: 'Folded sheet lifting at crease', category: 'ambient',
  use: 'Place at the centre of a note or map when its old fold springs up and the two edges slide inward.',
  find: {
    en: ['folded sheet lifting at crease', 'paper tenting along fold', 'map crease rising', 'folded note springing up', 'paper ridge lift'],
    zh: ['折纸沿折痕隆起', '纸张中缝抬起', '折叠地图拱起', '纸页折痕弹起'],
  },
  events: ['ui.select'], timing: 'once', duration, extent: 2.1, extentMax: 2.8,
  kind: 'deform', objects: ['paper', 'ruling'],
  params: {
    span: { default: 2.1, min: 1.35, max: 2.8, about: 'Half-size of the area containing the sheet, in units.' },
    depth: { default: 0.72, min: 0.54, max: 0.96, about: 'Front to back length of the folded edge relative to span.' },
    lift: { default: 0.79, min: 0.42, max: 0.90, about: 'Peak angle of each face above the table, in radians.' },
    split: { default: 0.04, min: -0.10, max: 0.10, about: 'Shift the fold towards the right or left margin.' },
    riseTime: { default: 0.34, min: 0.18, max: 0.48, about: 'Fraction of the play spent lifting the ridge.' },
    rules: { default: 6, min: 3, max: 10, about: 'Number of ruled intervals down the sheet.' },
    margin: { default: 0.09, min: 0.045, max: 0.18, about: 'Inset of the side rules as a share of each panel.' },
    skew: { default: 0.19, min: 0.08, max: 0.24, about: 'How far the rear edge recedes to the right.' },
  },
  variants: {
    fieldMap: { about: 'A wide, unruled parchment map gently rises along a loose crease.',
      colors: ['#dba061', '#855034', '#ffe8ac'], parts: { ruling: { off: true } },
      params: { span: 2.65, depth: 0.56, lift: 0.52, split: -0.09, riseTime: 0.46 } },
    memo: { about: 'A small blue ruled slip snaps into a steep tent.', colors: ['#70bde7', '#385196', '#ecfaff'],
      speed: 1.35, params: { span: 1.55, lift: 0.89, depth: 0.94, rules: 9, riseTime: 0.20 } },
    invitation: { about: 'A rose card opens slowly with a wide inset border and a few lines.',
      colors: ['#e05b88', '#76294e', '#ffd6af'], speed: 0.76, params: { rules: 3, margin: 0.17, skew: 0.09, depth: 0.84 } },
  },
  build: paper(false), reduced: paper(true),
});
