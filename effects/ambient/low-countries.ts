import { bump, defineEffect, ease, fade, keys } from '../../core/index.ts';
import { stripes } from '../../shapes/ambient-stripes.ts';

export default defineEffect({
  id: 'ambient.low-countries',
  title: 'Striped field sweep',
  category: 'ambient',
  kind: 'sweep',
  objects: ['beds', 'blooms'],
  use: 'A scene opens on rows of flower beds or crops: parallel bands slide in one after another, ripen from deep to pale colour and slide out. Play it over the field area.',
  find: {
    en: ['striped field sweep', 'flower fields', 'bulb fields', 'tulip rows', 'crop stripes', 'field reveal', 'landscape bands', 'colour sweep'],
    zh: ['条纹花田', '花田扫过', '郁金香花田', '田垄', '农田条纹', '色带划过'],
  },
  events: ['level.start', 'scene.change', 'checkpoint'],
  timing: 'once',
  duration: 2.4,
  extent: 3.2,
  // At fieldWidth 3.6 and rise 1.4 the field is 3.6 wide and drifts 0.7 either way of the middle.
  extentMax: 4.6,
  source: 'low-countries/striped-field-sweep',
  params: {
    stripes: { default: 7, min: 3, max: 12, about: 'How many bands of flowers lie across the field.' },
    sweepSpeed: { default: 1.3, min: 0.95, max: 2.2, about: 'How fast the bands slide in and out one after another; faster takes less of the effect\'s time.' },
    fieldWidth: { default: 2.6, min: 1.6, max: 3.6, about: 'Half the width of the field in units.' },
    fieldHeight: { default: 1.6, min: 1, max: 2.4, about: 'Half the height of the field in units.' },
    planted: { default: 0.8, min: 0.45, max: 0.95, about: 'How much of each band is flowers; the rest is bare ground between bands.' },
    bloom: { default: 1, min: 0.35, max: 1, about: 'How far the colours turn from deep to pale as the bands ripen: 0.35 stays deep.' },
    haze: { default: 6, min: 0, max: 16, about: 'How many big puffs of mist hang over the field; 0 for none.' },
    petals: { default: 14, min: 0, max: 32, about: 'How many petals drift up off the field; 0 for none.' },
    rise: { default: 0.8, min: 0, max: 1.4, about: 'How far the field slides down the frame as the camera rises, in units; 0 holds it still.' },
  },
  variants: {
    tulips: {
      about: 'Red and yellow tulip beds: deep red rows that ripen to pale pink and bright yellow.',
      colors: { secondary: '#b3121f', primary: '#ff6f8f', accent: '#ffd23a', core: '#ffe9ef' },
    },
    lavender: {
      about: 'Lavender rows in violet and mauve with a thick mist and many petals.',
      colors: { secondary: '#4b2a8f', primary: '#a77bdc', accent: '#dcc8ff', core: '#f6efff' },
      params: { stripes: 10, haze: 14, petals: 28 },
    },
    quick: {
      about: 'A fast, narrow sweep: a few wide bands slide through in a flash, with no mist or petals.',
      params: { stripes: 4, sweepSpeed: 2.2, planted: 0.9, fieldHeight: 1.2, haze: 0, petals: 0, rise: 0.3 },
    },
    wide: {
      about: 'A wide, slow, high view: many thin bands over a broad field, with the camera climbing far.',
      params: { stripes: 12, sweepSpeed: 0.95, fieldWidth: 3.6, fieldHeight: 2.2, planted: 0.6, rise: 1.4 },
    },
    colorBands: {
      about: 'Bright coloured bands drifting outward across the frame and sliding away, with no mist or petals.',
      colors: { secondary: '#0077ff', primary: '#ff2e93', accent: '#ffd000', core: '#8b5cf6' },
      params: { stripes: 7, sweepSpeed: 1.0, fieldWidth: 3.1, fieldHeight: 1.8, planted: 0.85, bloom: 1, haze: 0, petals: 0, rise: 0 },
    },
    bluePetals: {
      about: 'Blue flower rows with bright blue petals lifting off the field.',
      colors: { secondary: '#143d8c', primary: '#3b82f6', accent: '#60a5fa', core: '#dbeafe' },
      params: { stripes: 8, petals: 32, haze: 2, bloom: 0.9, rise: 0.5 },
      parts: { petals: { size: 1.8 } },
    },
  },
  build(fx) {
    const k = Math.sqrt(fx.intensity);
    const W = fx.p.fieldWidth * k;
    const H = fx.p.fieldHeight * k;
    const D = Math.min(2.2 / fx.p.sweepSpeed, 2.3);
    const drift = (u: number): [number, number] => [0, fx.p.rise * (0.5 - ease.out(u))];
    // One sweep: every band slides in from its side, ripens, and leaves from the other side. Even rows and odd rows
    // are two parts so a game can colour them apart. Both end with every band gone.
    const field = (parity: number, name: string, c0: 'secondary', c1: 'primary', c2: 'core' | 'accent', at: number) => {
      fx.shape(stripes, {
        name, at, dur: D, pos: drift, size: [W * 1.12, H * 1.12], color: c0, color2: c1, color3: c2,
        alpha: keys([0, 1], [0.96, 1], [1, 0]), glow: 0.3,
        p: {
          stripes: Math.round(fx.p.stripes), fill: fx.p.planted, parity, order: 0.6,
          reveal: keys([0, 0], [0.5, 1], [1, 1]), leave: keys([0, 0], [0.55, 0], [0.97, 1], [1, 1]),
          shift: keys([0.1, 0], [0.65, fx.p.bloom]),
        },
      });
    };
    field(0, 'beds', 'secondary', 'primary', 'core', 0);
    field(1, 'blooms', 'secondary', 'primary', 'accent', 0.06);

    // Mist hanging over the field, drifting up.
    if (fx.p.haze >= 1) {
      fx.sprites({
        name: 'haze', sprite: 'puff', at: 0.1, count: fx.p.haze * fx.intensity, emit: 0.5, life: [1, 1.6],
        from: { shape: 'box', w: 2 * W, h: 2 * H }, dir: Math.PI / 2, spread: 0.6, speed: [0.1, 0.35], drag: 0.5,
        size: [0.9, 1.4], sizeOver: bump(0.6), rot: [0, 6.28], color: ['accent', 'core'], alpha: 0.35, alphaOver: fade(0.35, 0.5), glow: 0.1,
      });
    }

    // Petals lifted off the rows once they are in bloom.
    if (fx.p.petals >= 1) {
      fx.sprites({
        name: 'petals', sprite: 'mote', at: 0.4, count: fx.p.petals * fx.intensity, emit: 0.6, life: [0.7, 1.1],
        from: { shape: 'box', w: 2 * W, h: 2 * H }, dir: Math.PI / 2, spread: 1.4, speed: [0.2, 0.8], drag: 0.8, gravity: -0.5,
        size: [0.07, 0.12], sizeOver: bump(0.3), color: ['core', 'accent', 'primary'], glow: 0.6,
      });
    }

    fx.feel({});
    fx.sound('sweep');
  },
});
