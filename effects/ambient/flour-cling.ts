import { defineEffect, keys } from '../../core/index.ts';
import { flourCling } from '../../shapes/flour-cling.ts';

export default defineEffect({
  id: 'ambient.flour-cling',
  title: 'Flour on cloth',
  category: 'ambient',
  use: 'Play at the centre of an apron or tea towel as a brush of flour catches in the creases.',
  find: {
    en: ['flour motes clinging to cloth', 'flour dust on apron', 'powder sticking to fabric', 'dusty kitchen towel'],
    zh: ['面粉粘在布上', '围裙沾上面粉', '布料上的粉末', '面粉微粒'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 2,
  extent: 1.6,
  kind: 'motes',
  objects: ['cloth'],
  params: {
    count: { default: 13, min: 8, max: 20, about: 'Number of speck sites across half the swatch.' },
    grain: { default: 0.24, min: 0.13, max: 0.34, about: 'Size of flour crumbs relative to their spacing.' },
    spread: { default: 0.35, min: 0.21, max: 0.5, about: 'Breadth of the diagonal dust print.' },
    settle: { default: 0.48, min: 0.25, max: 0.69, about: 'Fraction of the play spent coating the weave.' },
    folds: { default: 3, min: 1.5, max: 4.6, about: 'Number of ripples across the cloth.' },
    flutter: { default: 0.085, min: 0.02, max: 0.13, about: 'Sideways flex as the cloth takes the dust.' },
    hem: { default: 0.08, min: 0.045, max: 0.15, about: 'Inset of the running stitch from the edge.' },
  },
  variants: {
    paleSpecks: {
      about: 'Scattered pale specks catch on dark linen with no underlying smear.',
      colors: { primary: '#477187', secondary: '#242437', accent: '#b8d6d4', core: '#fff9db' },
      params: { count: 10, grain: 0.29, spread: 0.44, folds: 2 }, parts: { dustPrint: { off: true } },
    },
    bakersApron: {
      about: 'A dense swath of fine flour coats a rumpled blue work apron.',
      colors: { primary: '#4592be', secondary: '#233357', accent: '#ddcfaf', core: '#fff5df' },
      params: { count: 19, spread: 0.48, folds: 4.2, settle: 0.3 },
    },
    cocoa: {
      about: 'A narrow streak of coarse cocoa crumbs sticks to a light tea towel.',
      colors: { primary: '#ffdfac', secondary: '#b98c76', accent: '#9c5e3e', core: '#50291e' },
      params: { count: 8, grain: 0.33, spread: 0.23, flutter: 0.03, settle: 0.61 },
    },
    soilInWeave: {
      about: 'Crumbs of dry soil catch in the weave of a light canvas cloth.',
      colors: { primary: '#fff0dc', secondary: '#bdaba2', accent: '#78665d', core: '#823418' },
      params: { count: 12, grain: 0.32, spread: 0.45, settle: 0.38, folds: 2.1, flutter: 0.04, hem: 0.095 },
      parts: {
        dustPrint: { off: true },
        specks: { colors: { primary: '#a43c20' }, blend: 'multiply', brightness: 0.55, saturation: 1.25 },
      },
    },
    dustySteel: {
      about: 'Fine tan dust sticks to the ridges and grooves of a corrugated steel sheet.',
      colors: { primary: '#c2d1dc', secondary: '#152639', accent: '#738493', core: '#ffdda1' },
      params: { count: 20, grain: 0.15, spread: 0.47, settle: 0.42, folds: 4.5, flutter: 0.02, hem: 0.045 },
      parts: {
        dustPrint: { colors: { core: '#b28759', accent: '#ae7846' } },
        specks: { colors: { primary: '#e8b26a' } },
      },
    },
  },
  build(fx) {
    const { count, grain, spread, settle, folds, flutter, hem } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const size = keys([0, 0], [0.09, 1.63 * k], [0.16, 1.55 * k], [0.76, 1.55 * k], [0.96, 0]);
    const p = { count: Math.max(1, count * k), grain, spread, settle, folds, flutter, hem };
    fx.shape(flourCling, {
      name: 'cloth', dur: 2, size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0, p,
    });
    fx.shape(flourCling, {
      name: 'dustPrint', dur: 2, size, color: 'core', color2: 'accent', glow: 0,
      p: { ...p, layer: 1, chalk: fx.recoloured('dustPrint') ? 0 : 1 },
    });
    fx.shape(flourCling, {
      name: 'specks', dur: 2, size, color: 'core', color2: 'primary', glow: 0,
      p: { ...p, layer: 2, chalk: fx.recoloured('specks') ? 0 : 1 },
    });
    fx.sound('whoosh');
  },
});
