import { defineEffect } from '../../core/index.ts';
import { wheelRut } from '../../shapes/wheel-rut.ts';

export default defineEffect({
  id: 'water.muddy-wheel-tracks',
  title: 'Muddy wheel tracks',
  category: 'water',
  use: 'Place at the middle of a shallow crossing as a vehicle rolls through, leaving two wet chevron tracks along +x.',
  find: {
    en: ['muddy wheel tracks water', 'tire tread in puddles', 'wet tyre prints', 'waterlogged wheel ruts', 'vehicle tracks through mud'],
    zh: ['泥水车辙', '湿轮胎印', '车轮驶过水坑', '泥泞路面轮印'],
  },
  events: ['dash'],
  timing: 'once',
  duration: 2,
  extent: 2.4,
  extentMax: 2.9,
  kind: 'trace',
  objects: [],
  params: {
    length: { default: 2.4, min: 1.8, max: 2.9, about: 'Scale the length and footprint of the crossing.' },
    gauge: { default: 0.29, min: 0.225, max: 0.36, about: 'Set the distance from the axle centre to each wheel.' },
    tyre: { default: 0.115, min: 0.078, max: 0.145, about: 'Widen the rubber tread and its shoulder lugs.' },
    count: { default: 11, min: 7, max: 16, about: 'Set how many pairs of tread blocks print along each rut.' },
    water: { default: 0.095, min: 0.03, max: 0.15, about: 'Spread water farther out from the tread.' },
    bend: { default: 0.1, min: -0.17, max: 0.17, about: 'Steer the axle through a shallow bend to either side.' },
    travel: { default: 0.42, min: 0.25, max: 0.52, about: 'Set the fraction of the play spent rolling across the puddle.' },
  },
  variants: {
    wetFloor: {
      about: 'Narrow, closely spaced wet prints leave a thin silvery film on a smooth floor.',
      colors: ['#86bcc8', '#254256', '#597d8e', '#deffff'],
      params: { water: 0.03, bend: 0, tyre: 0.087, count: 15, gauge: 0.24 },
      parts: { ripples: { off: true } },
    },
    tractor: {
      about: 'A heavy tractor stamps broad clay lugs into deep standing water.',
      colors: ['#9ab9ad', '#542b19', '#c78b48', '#fff4ca'],
      params: { count: 7, gauge: 0.35, tyre: 0.145, travel: 0.51, water: 0.135 },
    },
    runoff: {
      about: 'Fast wheels cut a tight curve through a wide sheet of blue runoff.',
      colors: ['#49bcda', '#1b3659', '#38798e', '#defcff'],
      params: { bend: -0.17, travel: 0.26, water: 0.15, count: 9 },
      speed: 1.35,
    },
    lunarDust: {
      about: 'A rover presses twin rows of ash-gray chevrons into loose lunar dust.',
      colors: ['#53535b', '#a4a5ac', '#dedee1', '#ececef'],
      params: { bend: 0, gauge: 0.3, tyre: 0.125, count: 13, travel: 0.45, water: 0.03 },
      parts: { water: { off: true }, ripples: { off: true } },
      volume: 0,
      speed: 0.8,
    },
  },
  build(fx) { crossing(fx, 0); },
  reduced(fx) { crossing(fx, 1); },
});

function crossing(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: number) {
    const { length, gauge, tyre, count, water, bend, travel } = fx.p as Record<'length' | 'gauge' | 'tyre' | 'count' | 'water' | 'bend' | 'travel', number>;
    const size = length * Math.sqrt(fx.intensity);
    const p = { gauge, tyre, count: Math.round(count), water, bend, travel, calm };
    const alpha = (u: number) => Math.min(1, Math.max(0, (0.92 - u) / 0.09));
    const shared = { space: 'ground' as const, dur: 2, size, glow: 0, alpha };
    fx.shape(wheelRut, {
      ...shared, name: 'water', color: 'primary', color2: 'accent', color3: 'core', p: { ...p, pass: 0 },
    });
    fx.shape(wheelRut, {
      ...shared, name: 'treads', color: 'secondary', color2: 'accent', color3: 'primary', p: { ...p, pass: 1 },
    });
    fx.shape(wheelRut, {
      ...shared, name: 'ripples', color: 'core', color2: 'primary', p: { ...p, pass: 2 },
    });
    fx.sound('splash' as Parameters<typeof fx.sound>[0]);
}
