import { defineEffect, keys } from '../../core/index.ts';
import { silverSprig } from '../../shapes/silver-sprig.ts';

export default defineEffect({
  id: 'light.silver-leaf-shine',
  title: 'Silver shine fading on leaves',
  category: 'light',
  use: 'Place over a newly revealed herb to let a silver reflection slip down its leaves and fade away.',
  find: {
    en: ['silver shine fading on leaves', 'fading leaf glint', 'moonlight on a sprig', 'shiny foliage', 'herb discovery'],
    zh: ['叶片银光渐隐', '树叶上的银色反光', '枝叶微光', '发现草药'],
  },
  events: ['pickup.item'],
  timing: 'once', duration: 1.8, extent: 1.55, extentMax: 2.05,
  kind: 'sweep', objects: ['leaves'],
  params: {
    pairs: { default: 3, min: 1, max: 3, about: 'Pairs of leaves along the stem below the terminal leaf.' },
    radius: { default: 1.55, min: 1.1, max: 2.05, about: 'Overall radius of the illuminated sprig.' },
    length: { default: 0.58, min: 0.46, max: 0.66, about: 'Length of each leaf relative to the sprig radius.' },
    breadth: { default: 0.17, min: 0.105, max: 0.215, about: 'Half width of the curved leaf blades.' },
    angle: { default: 1.14, min: 0.86, max: 1.36, about: 'Opening angle in radians between leaves and stem.' },
    band: { default: 0.38, min: 0.2, max: 0.64, about: 'Width of the reflection as a fraction of a blade.' },
    linger: { default: 0.68, min: 0.45, max: 0.81, about: 'Fraction of the play before the silver sheen dies away.' },
  },
  variants: {
    frost: { about: 'Three broad leaves catch a slow pool of icy blue light.', colors: ['#69c8ce', '#11394c', '#4aaea6', '#f4ffff'], params: { pairs: 1, breadth: 0.215, band: 0.64, linger: 0.81 }, speed: 0.75 },
    autumn: { about: 'A copper branch catches a brief amber glint at harvest.', colors: ['#ef893c', '#8e2336', '#f8bd42', '#fff2bc'], params: { pairs: 2, angle: 1.31, band: 0.26, linger: 0.48 } },
    willow: { about: 'Narrow jade leaves reflect a soft stripe without any sharp glints.', colors: ['#56d6a4', '#104659', '#a3cc73', '#d7fff2'], params: { angle: 0.88, breadth: 0.105, length: 0.66 }, parts: { glints: { off: true } } },
  },
  build(fx) {
    const { pairs, radius, length, breadth, angle, band, linger } = fx.p;
    const reach = radius * Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const show = keys([0, 0.14], [0.13, 1], [0.76, 1], [0.94, 0.18], [0.98, 0]);
    const size = (u: number) => reach * (flat ? show(u) : 1);
    const phase = (u: number) => Math.min(1, u / linger);
    const specular = keys([0, 0], [0.16, 1], [0.43, 0.94], [0.8, 0.42], [1, 0]);
    const p = { pairs: Math.round(pairs), blade: length, breadth, angle, band, phase, strength: (u: number) => specular(phase(u)) };
    fx.shape(silverSprig, {
      name: 'leaves', dur: 1.8, size, color: 'primary', color2: 'secondary', color3: 'accent',
      alpha: flat ? 1 : show, glow: 0, p: { ...p, layer: 0 },
    });
    fx.shape(silverSprig, {
      name: 'sheen', dur: 1.8, size, color: fx.recoloured('sheen', true) ? 'primary' : 'core', color2: 'primary', glow: 0.32,
      alpha: flat ? 1 : u => specular(phase(u)),
      p: { ...p, layer: 1, silver: fx.recoloured('sheen') ? 0 : 1, band: u => band * (flat ? 0.12 + 0.88 * specular(phase(u)) : 1) },
    });
    fx.shape(silverSprig, {
      name: 'glints', dur: 1.8, size, color: 'core', color2: 'primary', glow: 0.78,
      alpha: flat ? 1 : u => specular(phase(u)),
      p: { ...p, layer: 2, silver: fx.recoloured('glints') ? 0 : 1 },
    });
    fx.sound('sparkle', { at: 0.31 * linger, volume: 0.32 });
  },
});
