import { defineEffect, fall, ease } from '../../core/index.ts';
import { glareStrip } from '../../shapes/glare-strip.ts';

export default defineEffect({
  id: 'screen.glare-strip',
  title: 'Anti-glare sun strip',
  category: 'screen',
  use: 'Shade the top of the view when a driver lowers a tinted visor, then stop to clear the glass.',
  find: {
    en: ['dark tint band reducing glare', 'windshield sun strip', 'anti-glare visor', 'graduated windscreen tint', 'shade the top of the screen'],
    zh: ['挡风玻璃遮阳带', '防眩光深色渐变膜', '遮阳板滤光', '屏幕顶部遮光'],
  },
  events: ['shield.on'],
  timing: 'sustained',
  duration: 3,
  release: 0.42,
  extent: 4,
  kind: 'wash',
  objects: [],
  params: {
    depth: { default: 0.31, min: 0.15, max: 0.52, about: 'Fraction of the view shaded at the centre.' },
    density: { default: 0.86, min: 0.45, max: 0.98, about: 'Opacity of the darkest part of the film.' },
    bow: { default: 0.13, min: -0.12, max: 0.32, about: 'Extra depth towards the corners, negative for an inverted arc.' },
    feather: { default: 0.32, min: 0.05, max: 0.8, about: 'Fraction of the tint that grades back to clear glass.' },
    rim: { default: 0.012, min: 0.006, max: 0.04, about: 'Thickness of the polished edge in half-screen heights.' },
    reflection: { default: 0.22, min: 0, max: 0.55, about: 'Strength of the reflected streaks, 0 for none.' },
    start: { default: 0.32, min: 0.12, max: 0.85, about: 'Seconds for the filter to darken fully.' },
  },
  variants: {
    amber: { about: 'A narrow amber strip for a low evening sun.', colors: ['#8e491c', '#31162b', '#ffb856'], params: { depth: 0.19, bow: 0.03, feather: 0.16 } },
    polarised: { about: 'A deep ocean-blue tint without reflections for harsh daylight.', colors: ['#07566c', '#041630', '#54d3c2'], params: { depth: 0.46, density: 0.94, reflection: 0, feather: 0.57 } },
    smoked: { about: 'A charcoal racing visor with a pronounced curved lip.', colors: ['#413f53', '#181921', '#bdc8dc'], params: { bow: 0.31, rim: 0.027, reflection: 0.42, feather: 0.1 } },
  },
  build(fx) {
    const { depth, density, bow, feather, rim, reflection, start } = fx.p as Record<'depth' | 'density' | 'bow' | 'feather' | 'rim' | 'reflection' | 'start', number>;
    const phase = fx.rand.next() * 1.3 - 0.65;
    const strength = Math.sqrt(fx.intensity);
    const p = { depth, bow, feather, start, phase, rim: rim + 0.008 * (fx.look.chunk - 1) };
    const close = { alpha: fall(0, ease.out) };
    fx.post(glareStrip, {
      name: 'film', color: 'primary', color2: 'secondary', color3: 'accent',
      alpha: Math.min(0.98, density * strength), close,
      p: { ...p, layer: 0, tone: fx.recoloured('film') ? 1 : 0 },
    });
    fx.post(glareStrip, {
      name: 'lip', color: 'primary', color2: 'accent', alpha: 0.53 * strength, close,
      p: { ...p, layer: 1 },
    });
    fx.post(glareStrip, {
      name: 'reflection', color: 'accent', color2: 'primary', alpha: reflection * strength, close,
      p: { ...p, layer: 2 },
    });
    fx.sound('hit', { volume: 0.09, pitch: 1.6 });
  },
});
