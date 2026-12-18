import { clamp01, defineEffect, ease, fall, keys } from '../../core/index.ts';
import { crushedSeam } from '../../shapes/crushing-metal-seam.ts';

export default defineEffect({
  id: 'impact.crushing-metal-seam',
  title: 'Crushing metal seam',
  category: 'impact',
  use: 'Place at the pinch point when armour buckles under a heavy blow and the crushed joint glows red.',
  find: {
    en: ['crushing metal red seam glow', 'buckling steel plates', 'pinched red hot weld', 'armour crush sparks', 'crumpling metal impact'],
    zh: ['金属挤压接缝发红', '钢板受压变形', '装甲压碎火花', '灼热焊缝'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.1,
  extent: 1.85,
  extentMax: 2.45,
  kind: 'glow',
  objects: ['plates'],
  params: {
    length: { default: 1.52, min: 0.95, max: 1.95, about: 'Half-length of the crushed joint and its two plates.' },
    height: { default: 1.18, min: 0.85, max: 1.54, about: 'Height of each sheet before it folds.' },
    buckle: { default: 0.18, min: 0.07, max: 0.29, about: 'Depth of the uneven teeth forced into the weld.' },
    pinchTime: { default: 0.23, min: 0.14, max: 0.36, about: 'Seconds until the plates strike and eject sparks.' },
    thickness: { default: 0.078, min: 0.045, max: 0.135, about: 'Width of the incandescent seam relative to the plate height.' },
    count: { default: 18, min: 6, max: 36, about: 'Number of sparks expelled from the ends of the joint.' },
    speed: { default: 3.9, min: 2.1, max: 5.2, about: 'Launch speed of the hot metal spray.' },
  },
  variants: {
    coldPress: { about: 'A slow blue press squeezes a thick block down to a hairline weld.', colors: ['#48dbff', '#1c344e', '#8aafcc'], speed: 0.82, params: { height: 1.48, thickness: 0.047, count: 8, pinchTime: 0.35 } },
    shearedFoil: { about: 'Thin foil kinks sharply and spits a quick shower of copper sparks.', colors: ['#ff7232', '#59252e', '#f5af72'], speed: 1.3, params: { height: 0.88, buckle: 0.28, length: 1.82, count: 32 } },
    weldOnly: { about: 'A wide hot tear opens over existing metal art without drawing the plates.', parts: { plates: { off: true } }, params: { thickness: 0.13, speed: 2.5, buckle: 0.24 } },
  },
  build(fx) {
    const { length, height, buckle, thickness, pinchTime, count, speed } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const dur = fx.duration;
    const hit = pinchTime / dur;
    const press = (u: number) => ease.in(clamp01(u / hit));
    const collapse = keys([0, 1], [0.6, 1], [0.78, 0.68], [0.9, 0.2], [0.96, 0]);
    const xSize = (u: number) => length * k * (0.92 + 0.08 * press(u)) * Math.sqrt(collapse(u));
    const ySize = (u: number) => height * k * collapse(u);
    const heat = keys([0, 0], [hit, 0], [hit + 0.06, 1], [hit + 0.18, 0.76], [0.7, 0.32], [0.93, 0]);
    const span = keys([0, 0], [hit, 0], [hit + 0.09, 1], [0.53, 0.98], [0.75, 0.76], [0.94, 0]);
    fx.shape(crushedSeam, {
      name: 'plates', dur, size: [xSize, ySize], color: 'secondary', color2: 'accent', color3: 'core', glow: 0,
      p: { press, buckle, steel: fx.recoloured('plates') ? 0 : 1 },
    });
    fx.shape(crushedSeam, {
      name: 'seam', dur, size: [xSize, ySize], color: fx.recoloured('seam') ? 'primary' : 'bad',
      color2: 'core', color3: 'accent', glow: 0.12,
      alpha: u => span(u) > 0 ? 1 : 0,
      p: { metal: 0, press, buckle, heat, span, thickness: u => thickness * (0.54 + 0.65 * heat(u)) },
    });
    for (const sign of [-1, 1]) {
      fx.sprites({
        name: 'sparks', at: pinchTime, sprite: 'spark', count: count * fx.intensity * 0.5, emit: 0.105,
        from: { shape: 'line', from: [sign * length * k * 0.58, 0], to: [sign * length * k * 0.86, 0] },
        dir: sign > 0 ? 0.12 : Math.PI - 0.12, spread: 1.75, speed: [speed * 0.55 * k, speed * k],
        life: [0.19, 0.47], drag: 3.8, gravity: 3.4, size: [0.04 * k, 0.068 * k], aspect: [1.7, 3.8],
        sizeOver: fall(0.18), color: ['core', fx.recoloured('sparks') ? 'primary' : 'bad', 'secondary'], glow: 0.78,
      });
    }
    fx.feel({ at: pinchTime, shake: 0.19, hitstop: 38 });
    fx.sound('heavy', { at: pinchTime, pitch: 0.84 });
    fx.sound('slash', { at: pinchTime + 0.045, pitch: 1.54, volume: 0.34 });
  },
});
