import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { tubeDischarge, tubeGlass } from '../../shapes/tube-wave-flicker.ts';

type Controls = 'length' | 'radius' | 'speed' | 'wake' | 'bands' | 'flicker' | 'collar';

function tube(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { length, radius, speed, wake, bands, flicker, collar } = fx.p;
    const power = Math.sqrt(fx.intensity);
    const size: [number, number] = [length * 0.62, radius * 2.5 * power];
    const close = { size: keys([0, 1], [0.18, 0.94], [0.65, 0.12], [0.82, 0]) };
    const seed = fx.rand.next();
    const passes = calm ? 1 : Math.round(speed);
    const tail = calm ? 1.15 : wake;
    // Leave room for the entire wake to exit before a fresh front enters the sleeve.
    const head = (u: number) => {
      const cycle = (u * passes + seed * 0.09) % 1;
      return -1.25 + (2.52 + tail) * cycle;
    };
    const wave = {
      head, tail, bands: calm ? 1 : Math.round(bands), ripple: calm ? 0.08 : flicker,
      phase: (u: number) => seed + (calm ? 0 : 0.14 * Math.sin(2 * Math.PI * passes * u)),
    };
    fx.shape(tubeDischarge, {
      name: 'spill', size, close, color: 'primary', color2: 'accent', glow: 0.85,
      alpha: fx.look.solid > 0 ? 1 : 0.78, p: { ...wave, layer: 0, spread: fx.look.solid > 0 ? 0.86 : 1 },
    });
    fx.shape(tubeGlass, { name: 'glass', size, close, color: 'secondary', color2: 'primary', color3: 'core', glow: 0 });
    fx.shape(tubeDischarge, {
      name: 'wake', size, close, color: 'primary', color2: 'accent', color3: 'core', glow: 0.2,
      p: { ...wave, layer: 1 },
    });
    fx.shape(tubeDischarge, {
      name: 'front', size, close, color: 'core', color2: 'accent', glow: 0.42, p: { ...wave, layer: 2 },
    });
    fx.shape(tubeGlass, {
      name: 'terminals', size, close, color: 'secondary', color2: 'accent', color3: 'primary', glow: 0,
      p: { terminal: 1, collar },
    });
    fx.sound('hum' as Parameters<typeof fx.sound>[0], { loop: true, pitch: 0.86 + 0.09 * passes, volume: 0.25 });
  };
}

export default defineEffect({
  id: 'light.tube-wave-flicker',
  title: 'Flicker wave down a tube',
  category: 'light',
  use: 'Center on a powered conduit and point its positive x axis downstream to send fast flickering bands of light along the glass.',
  find: {
    en: ['fast wave flicker down tube', 'flicker wave down a tube', 'fluorescent tube rolling flicker', 'light racing through a conduit', 'travelling neon discharge', 'plasma pulse along a pipe'],
    zh: ['灯管快速波动闪烁', '荧光管滚动频闪', '沿管道流动的光脉冲', '霓虹灯管放电波', '等离子光波穿过管道'],
  },
  events: ['objective'],
  timing: 'loop', duration: 2, attack: 0.1, release: 0.36,
  extent: 2.5, extentMax: 3.5, elemental: true,
  kind: 'pathpulse', objects: ['glass', 'terminals'],
  params: {
    length: { default: 4, min: 2.5, max: 5.6, about: 'Length of the glass between the terminals in units.' },
    radius: { default: 0.29, min: 0.18, max: 0.46, about: 'Radius of the bore and its luminous front in units.' },
    speed: { default: 4, min: 2, max: 5, about: 'Number of discharges sent down the tube every two seconds, rounded to whole passes.' },
    wake: { default: 1.05, min: 0.56, max: 1.55, about: 'Length of the trailing glow in half tube lengths.' },
    bands: { default: 3, min: 1, max: 5, about: 'Number of bright ribs in the wake, rounded to the nearest whole rib.' },
    flicker: { default: 0.83, min: 0.15, max: 1, about: 'Depth of the dark gaps that interrupt the luminous wake.' },
    collar: { default: 0.13, min: 0.07, max: 0.19, about: 'Length of each crimped terminal in half tube lengths.' },
  },
  variants: {
    coolant: {
      about: 'A broad turquoise wave rolls slowly through a thick coolant line.',
      colors: ['#19eab8', '#104d67', '#70fff2', '#ebfff8'], params: { radius: 0.43, speed: 2, wake: 1.48, bands: 2, flicker: 0.35 },
    },
    faultySign: {
      about: 'Short fractured pink pulses chase across a narrow sign tube with small end caps.',
      colors: ['#ff429c', '#51155e', '#ff9351', '#fff5e0'], params: { radius: 0.2, speed: 5, wake: 0.75, bands: 4, flicker: 1, collar: 0.08 },
    },
    powerCell: {
      about: 'Amber charge builds in a short wide cell with heavy terminals and a single trailing band.',
      colors: ['#ffa323', '#67322d', '#ffe859', '#fffde9'], params: { length: 2.65, radius: 0.39, collar: 0.19, bands: 1, wake: 1.3, speed: 3 },
    },
  },
  build: tube(false),
  reduced: tube(true),
});
