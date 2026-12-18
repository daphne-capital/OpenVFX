import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { workLampDiodes, workLampFrame, workLampSpill } from '../../shapes/work-lamp-ring.ts';

type Controls = 'radius' | 'count' | 'band' | 'beats' | 'depth' | 'spill' | 'stand' | 'bulb';

function lampBuilder(motion: number) {
  return function build(fx: Fx<Controls>) {
    const { radius, count, band, beats, depth, spill, stand, bulb } = fx.p as Record<Controls, number>;
    const size = radius * Math.sqrt(fx.intensity);
    const angle = fx.rand.range(-Math.PI, Math.PI);
    const phase = fx.rand.range(-0.08, 0.08);
    const cycles = motion < 1 ? 1 : Math.round(beats);
    // The diodes lead the reflected spill. A short rise and slow decay join at zero slope.
    const pulse = (u: number) => {
      const t = (1 + u * cycles + phase) % 1;
      const f = t < 0.33 ? t / 0.33 : (1 - t) / 0.67;
      return 0.5 + motion * depth * (f * f * (3 - 2 * f) - 0.5);
    };
    const afterglow = (u: number) => pulse(u - 0.068 / cycles);
    const close = { size: keys([0, 1], [0.1, 0.96], [0.41, 0.43], [0.58, 0], [1, 0]) };
    fx.shape(workLampSpill, {
      name: 'halo', size, color: 'primary', color2: 'accent', glow: 0.75,
      p: { reach: spill, power: afterglow, angle }, close,
    });
    fx.shape(workLampFrame, {
      name: 'housing', size, color: 'secondary', color2: 'primary', color3: 'accent',
      p: { stand, power: afterglow }, glow: 0, close,
    });
    fx.shape(workLampDiodes, {
      name: 'ring', size, color: 'accent', color2: 'primary', color3: 'core', glow: 0.72,
      p: { count: Math.round(count), angle, band, power: pulse }, close,
    });
    fx.shape(disc, {
      name: 'bulb', size: u => size * bulb * (1.05 + 0.68 * pulse(u)),
      p: { radius: 0.53, hole: -0.2 }, color: 'primary', color2: 'accent', glow: 0.33, close,
    });
    fx.shape(disc, {
      name: 'bulb', size: u => size * bulb * (0.59 + 0.74 * pulse(u)),
      p: { radius: 0.5, hole: -0.2 }, color: 'core', color2: 'primary', glow: 0.48, close,
    });
    fx.sound('charge', { loop: true, volume: 0.13, pitch: 0.68 });
  };
}

export default defineEffect({
  id: 'light.work-lamp-ring',
  title: 'Throbbing work lamp ring',
  category: 'light',
  use: 'Place at the centre of a portable work light to mark an active repair station with a breathing ring of LEDs.',
  find: {
    en: ['throbbing work lamp light ring', 'pulsing workshop floodlight', 'breathing LED work light', 'portable repair lamp halo'],
    zh: ['工作灯脉动光环', '检修灯呼吸光圈', '便携式施工照明灯', '维修站环形灯'],
  },
  events: ['objective'],
  timing: 'loop', duration: 3, release: 0.48,
  extent: 1.7, extentMax: 2.35,
  kind: 'glow', objects: ['housing'],
  params: {
    radius: { default: 1.85, min: 1.3, max: 2.4, about: 'Overall half-size of the lamp and its surrounding light.' },
    count: { default: 16, min: 8, max: 24, about: 'Number of individual LED windows in the diffuser.' },
    band: { default: 0.144, min: 0.087, max: 0.18, about: 'Thickness of the luminous band at full power.' },
    beats: { default: 2, min: 1, max: 4, about: 'Whole pulses in each three-second cycle.' },
    depth: { default: 0.93, min: 0.3, max: 1, about: 'Difference between idle and peak lamp power.' },
    spill: { default: 0.29, min: 0.14, max: 0.39, about: 'Reach of the halo past the edge of the bezel.' },
    stand: { default: 0.74, min: 0.66, max: 0.87, about: 'Distance from the pivot to the feet of the stand.' },
    bulb: { default: 0.19, min: 0.1, max: 0.27, about: 'Size of the pilot light inside the reflector.' },
  },
  variants: {
    inspection: { about: 'A small cool inspection lamp with a slow, narrow ring.', colors: ['#66deff', '#234a85', '#b8ffec'], params: { radius: 1.4, band: 0.095, beats: 1, count: 22, depth: 0.43 } },
    roadside: { about: 'A tall amber roadside lamp with eight broad fast-pulsing panels.', colors: ['#ffaf30', '#8b401b', '#ff632b'], params: { stand: 0.86, band: 0.177, count: 8, beats: 4, spill: 0.37 } },
    retrofit: { about: 'A bright open ring for fitting over an existing lamp face.', parts: { housing: { off: true }, bulb: { off: true } }, params: { spill: 0.19, count: 12, band: 0.165 } },
  },
  build: lampBuilder(1),
  reduced: lampBuilder(0.18),
});
