import { defineEffect, keys } from '../../core/index.ts';
import { pouchDew } from '../../shapes/pouch-dew.ts';

function swing(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const p = fx.p;
  const phase = fx.rand.range(0, Math.PI * 2);
  const wave = (u: number) => Math.PI * 2 * u + phase;
  const arc = p.sway! * (1 - 0.43 * p.flatness!) * (calm ? 0.12 : 1);
  const count = Math.min(8, Math.max(1, Math.round(p.count! * Math.sqrt(fx.intensity))));
  const shared = {
    angle: (u: number) => arc * Math.sin(wave(u)),
    ripple: (u: number) => arc * 0.15 * Math.sin(wave(u) - 0.88),
    width: p.fullness!, flat: p.flatness!, braid: p.cordSize!,
    count, radius: p.beadSize!,
    lightTurn: (u: number) => (calm ? 0.12 : 1) * Math.cos(wave(u) - 0.4),
  };
  const layer = {
    dur: 3, size: 1.65, glow: 0,
    close: { size: keys([0, 1], [0.14, 0.97], [0.52, 0.34], [0.76, 0], [1, 0]) },
  };
  fx.shape(pouchDew, {
    ...layer, name: 'cloth', color: 'secondary', color2: 'primary', color3: 'accent', p: { ...shared, layer: 0 },
  });
  fx.shape(pouchDew, {
    ...layer, name: 'drawstring', color: 'accent', color2: 'core', color3: 'accent', p: { ...shared, layer: 1 },
  });
  fx.shape(pouchDew, {
    ...layer, name: 'droplets', color: 'primary', color2: 'accent', color3: 'core', p: { ...shared, layer: 2 },
  });
  fx.sound('whoosh', { volume: 0.14, pitch: 0.8 });
}

export default defineEffect({
  id: 'water.swaying-pouch-droplets',
  title: 'Swaying pouch with water droplets',
  category: 'water',
  use: 'Place at the centre of a hanging drawstring bag to show rain beading on its fabric as it swings.',
  find: {
    en: ['swaying pouch water droplets', 'wet drawstring bag', 'water beads on swinging sack', 'rain on cloth pouch'],
    zh: ['摇摆布袋上的水滴', '湿漉漉的束口袋', '布袋上凝结的水珠', '挂袋摇晃'],
  },
  events: ['pickup.item'],
  timing: 'loop', duration: 3, release: 0.45,
  extent: 1.65, extentMax: 1.65,
  kind: 'drops', objects: ['cloth', 'drawstring'],
  params: {
    sway: { default: 0.21, min: 0, max: 0.26, about: 'Swing angle in radians, with 0 for a stationary surface.' },
    fullness: { default: 0.50, min: 0.41, max: 0.56, about: 'Width of the cloth below the gathered neck.' },
    flatness: { default: 0, min: 0, max: 1, about: 'Unfold the gathered bag into a flat cloth panel, from 0 for a pouch to 1 for fabric.' },
    cordSize: { default: 0.029, min: 0.018, max: 0.043, about: 'Thickness of the hanging loop and knotted tie.' },
    count: { default: 6, min: 3, max: 8, about: 'Number of beads clinging to the weave.' },
    beadSize: { default: 0.086, min: 0.058, max: 0.103, about: 'Radius of the water beads on the fabric.' },
  },
  variants: {
    fabric: {
      about: 'Show drops at rest on a flat swatch of indigo cloth after rain.',
      params: { flatness: 1, sway: 0, fullness: 0.56, count: 8, beadSize: 0.102 },
      parts: { drawstring: { off: true }, cloth: { colors: ['#686da9', '#313765', '#e4ba89'] } },
    },
    drizzle: {
      about: 'Use a slim moss green bag dotted with fine beads for a light shower.',
      params: { count: 8, beadSize: 0.06, fullness: 0.42, sway: 0.11, cordSize: 0.02 },
      colors: ['#86ecf7', '#32826f', '#ffdc8b', '#f4ffff'], speed: 0.72,
    },
    soaked: {
      about: 'Swing a heavy rust coloured sack with three large drops catching the light.',
      params: { count: 3, beadSize: 0.103, fullness: 0.56, sway: 0.26, cordSize: 0.041 },
      parts: { cloth: { colors: ['#e99050', '#863848', '#ffd899'] }, droplets: { colors: ['#4bcaff', '#285592', '#e9ffff'] } },
      speed: 1.32,
    },
  },
  build(fx) { swing(fx, false); },
  reduced(fx) { swing(fx, true); },
});
