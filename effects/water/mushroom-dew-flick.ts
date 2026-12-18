import { defineEffect, keys, ramp } from '../../core/index.ts';
import { capBeads, dewCap } from '../../shapes/mushroom-dew-flick.ts';

export default defineEffect({
  id: 'water.mushroom-dew-flick',
  title: 'Mushroom dew flick',
  category: 'water',
  use: 'Place at the crown of a wet mushroom when something brushes past and flicks the dew to the right.',
  find: {
    en: ['water droplets brushed off mushroom', 'mushroom cap dew spray', 'flick rain off toadstool', 'brush past wet fungus'],
    zh: ['擦过蘑菇甩出水滴', '蘑菇帽上的露珠', '菌盖抖落雨水'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 1.06,
  extent: 1.56,
  center: [0.27, -0.1],
  extentMax: 2.15,
  kind: 'spray',
  objects: ['mushroom'],
  params: {
    breadth: { default: 1, min: 0.74, max: 1.21, about: 'Width of the spotted mushroom cap and the sweep over it.' },
    flex: { default: 0.11, min: 0.035, max: 0.18, about: 'How far the stalk bends under the passing brush.' },
    brushTime: { default: 0.25, min: 0.17, max: 0.34, about: 'Seconds for the brush to gather the last beads of water.' },
    count: { default: 10, min: 4, max: 19, about: 'Number of large drops thrown from the crown.' },
    radius: { default: 0.077, min: 0.049, max: 0.104, about: 'Size of the dew beads and flying drops.' },
    speed: { default: 3.65, min: 2.85, max: 4.4, about: 'Launch speed of the spray in units per second.' },
    spread: { default: 0.57, min: 0.22, max: 0.78, about: 'Angular spread of the fan of water.' },
  },
  variants: {
    rainSoaked: {
      about: 'A broad, heavy cap pitches a dense shower of fat raindrops.',
      params: { breadth: 1.19, count: 17, radius: 0.098, flex: 0.165, spread: 0.71 },
      parts: { mushroom: { colors: ['#e95741', '#822643', '#ffe6a6'] } },
    },
    gentleTouch: {
      about: 'A slow nudge sends just a few pearls drifting off a young mushroom.',
      params: { brushTime: 0.33, count: 4, speed: 2.95, breadth: 0.79, flex: 0.05 },
      speed: 0.82, parts: { mist: { off: true } },
    },
    frostDust: {
      about: 'A crisp brush scatters tiny cold beads in a narrow stream.',
      params: { spread: 0.27, radius: 0.051, speed: 4.22, count: 16, brushTime: 0.18 },
      colors: ['#89e9ff', '#5152bd', '#bee9ff'], speed: 1.24,
    },
  },
  build(fx) {
    const { breadth, flex, brushTime, count, radius, speed, spread } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const water = flat ? 'accent' : 'primary';
    const cap = flat ? 'primary' : 'accent';
    const size = 1.43 * k;
    const press = keys([0, 0], [0.32, -0.24], [0.84, 1], [1.5, -0.48], [2.1, 0.18], [2.65, 0]);
    const bend = (t: number) => flex * press(t / brushTime);
    const hold = keys([0, 1], [0.62, 1], [0.77, 0.89], [0.94, 0.1], [1, 0]);
    fx.shape(dewCap, {
      name: 'mushroom', dur: 1, size: u => size * hold(u),
      color: cap, color2: 'secondary', color3: flat ? 'accent' : 'core', glow: 0,
      p: { bend, breadth },
    });
    fx.shape(capBeads, {
      name: 'dew', dur: brushTime, size,
      color: water, color2: water, color3: 'core', glow: 0.12,
      p: { breadth, radius, bend: u => bend(u * brushTime), sweep: ramp(0, 1) },
    });
    // A bowed trace catches the beads from behind and clears the crown ahead of the spray.
    fx.ribbon({
      name: 'brush', dur: brushTime * 1.3,
      path: (s, u) => {
        const x = (s - 0.53) * 1.46;
        return [size * (breadth*x - 0.13 + bend(u * brushTime * 1.3)), size * (0.085 - 0.69*x*x + 0.17*x)];
      },
      head: u => Math.min(1, 1.46*u), tail: keys([0, 0], [0.45, 0], [1, 1]),
      width: keys([0, 0], [0.37, 0.105*k], [0.68, 0.074*k], [1, 0]), taper: s => Math.sin(Math.PI*s),
      color: [water, 'core', water], glow: 0.34,
    });
    // Each lens peels away at a different angle as the brush passes over it.
    for (let i = 0; i < 3; i++) {
      fx.sprites({
        name: 'drops', sprite: 'disc', at: brushTime * (0.54 + 0.17*i), emit: brushTime * 0.12,
        count: count * fx.intensity * [0.4, 0.35, 0.25][i]!, life: [0.48, 0.64],
        dir: 0.92 + (i-1) * spread * 0.74, spread: spread * 0.69,
        speed: [speed * (i === 1 ? 0.51 : 0.68)*k, speed*(i === 0 ? 0.89 : 1.08)*k], gravity: 9*k, drag: 0.54,
        size: [radius * 0.57*k, radius * (flat ? 0.91 : 1.3)*k], aspect: [1, 1.46],
        sizeOver: keys([0, 0.62], [0.2, 1], [0.65, 0.91], [1, 0]),
        color: flat ? water : ['core', water, water, water], glow: 0.16,
      });
    }
    fx.sprites({
      name: 'mist', sprite: 'mote', at: brushTime * 0.73, emit: 0.1,
      count: count * 1.6 * fx.intensity, life: [0.19, 0.39], dir: 0.7, spread: spread * 1.42,
      speed: [speed * 0.86*k, speed * 1.35*k], gravity: 8*k, drag: 1.45,
      size: [radius * 0.28*k, radius * 0.59*k], sizeOver: ramp(1, 0),
      color: ['core', water], glow: 0.38,
    });
    fx.sound('splash' as Parameters<typeof fx.sound>[0], { at: brushTime * 0.7 });
  },
});
