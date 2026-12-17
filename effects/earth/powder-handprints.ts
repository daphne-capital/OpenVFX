import { defineEffect, keys } from '../../core/index.ts';
import { powderPrint } from '../../shapes/powder-handprints.ts';

export default defineEffect({
  id: 'earth.powder-handprints',
  title: 'Powder handprints',
  category: 'earth',
  use: 'Place between two handholds to show a climber’s chalk prints wearing away after a grab.',
  find: {
    en: ['fading powder handprints', 'chalky palm marks', 'dusty fingerprints', 'climbing chalk residue'],
    zh: ['消散的粉末手印', '粉笔掌印', '攀岩镁粉印迹'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 2,
  extent: 1.9,
  extentMax: 2.6,
  kind: 'grains',
  objects: [],
  params: {
    size: { default: 1.85, min: 1.3, max: 2.5, about: 'Half-width of the surface carrying the prints in units.' },
    gap: { default: 0.43, min: 0.38, max: 0.5, about: 'Distance of each palm from the centre as a fraction of size.' },
    tilt: { default: 0.14, min: -0.17, max: 0.36, about: 'Angle of each hand in radians.' },
    grain: { default: 1.5, min: 0.55, max: 2.4, about: 'Relative coarseness of the powder.' },
    pressure: { default: 1, min: 0.85, max: 1.24, about: 'How much powder sticks to the surface.' },
    linger: { default: 0.24, min: 0.07, max: 0.49, about: 'Fraction of the play before the chalk starts to wear away.' },
    count: { default: 34, min: 8, max: 72, about: 'Number of loose grains that spring off the surface.' },
    circle: { default: 0, min: 0, max: 1, about: 'Use palm prints at zero or a single powder ring above half.' },
  },
  variants: {
    whiteRing: {
      about: 'A circle of white powder fades away to mark a temporary boundary.',
      colors: ['#eeeef1', '#9197a5', '#ffffff'], params: { circle: 1, grain: 1.35, linger: 0.32 },
    },
    flour: {
      about: 'Pale flour clings to a worktop in two close, heavy handprints.',
      colors: ['#fceabd', '#b49670', '#fffdf7'], params: { gap: 0.39, pressure: 1.2, count: 60 }, speed: 0.75,
    },
    soot: {
      about: 'Widely spaced ashen marks crumble quickly after touching a burnt wall.',
      colors: ['#53515c', '#32303a', '#9d9694'], params: { gap: 0.5, grain: 2, tilt: -0.1, linger: 0.1 }, speed: 1.3,
    },
  },
  build(fx) {
    const { size, gap, tilt, grain, pressure, linger, count, circle } = fx.p;
    for (const scatter of [0, 1]) {
      fx.shape(powderPrint, {
        name: scatter ? 'specks' : 'prints', size, dur: scatter ? 1.36 : 1.94,
        color: 'primary', color2: 'secondary', color3: 'accent',
        p: {
          gap, tilt, grain, press: pressure, circle, scatter,
          wear: scatter
            ? keys([0, -0.1], [0.3, 0.04], [1, 0.85])
            : keys([0, 0.09], [linger, 0.13], [0.78, 0.55], [1, 1.58]),
        },
      });
    }
    fx.sprites({
      name: 'dust', sprite: 'mote', count: count * fx.intensity, emit: 0.14, life: [0.34, 0.85],
      from: { shape: 'ring', r: size * (circle > 0.5 ? 0.64 : 0.48) },
      speed: [0.42, 1.55], gravity: 1.55, drag: 4, size: [0.019, 0.052],
      sizeOver: keys([0, 0.8], [0.19, 1], [1, 0]), color: ['accent', 'primary', 'secondary'],
    });
    fx.sound('hit', { volume: 0.25, pitch: 0.86 });
  },
});
