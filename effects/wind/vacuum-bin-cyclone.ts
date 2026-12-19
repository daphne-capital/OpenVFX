import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { vacuumCase, vacuumSpiral, vacuumGrit } from '../../shapes/vacuum-bin-cyclone.ts';

type Controls = 'width' | 'hose' | 'filter' | 'throat' | 'pitch' | 'speed' | 'plume' | 'count' | 'grain';

function build(fx: Fx<Controls>) {
  const { width, hose, filter, throat, pitch, speed, plume, count, grain } = fx.p as Record<Controls, number>;
  const size = 2.2 * Math.sqrt(fx.intensity);
  const close = { size: keys([0, 1], [0.19, 0.97], [0.58, 0.36], [0.78, 0]) };
  const casing = { span: width, hose, filter };
  fx.shape(vacuumCase, {
    name: 'hose', size, close, color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
    p: { ...casing, plane: 0 },
  });
  fx.shape(vacuumCase, {
    name: 'chamber', size, close, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { ...casing, plane: 1 },
  });

  // One transit returns the stream to the intake. In calm mode the same helix barely breathes.
  const phase = fx.rand.next();
  const trips = Math.round(speed);
  const travel = (u: number) => fx.reduced ? 0.009 * Math.sin(TAU*u) : trips*u;
  const flow = { span: width, throat, pitch, phase, travel };
  fx.shape(vacuumSpiral, {
    name: 'cyclone', size, close, color: 'accent', color2: 'secondary', color3: 'primary', glow: 0.08,
    p: { ...flow, plume },
  });
  const grains = Math.ceil(count * Math.sqrt(fx.intensity) * (fx.reduced ? 0.54 : 1));
  for (let i = 0; i < grains; i += 8) {
    fx.shape(vacuumGrit, {
      name: 'lint', size, close, color: 'accent', color2: 'primary', color3: 'core', glow: 0.08,
      p: { ...flow, count: Math.min(8, grains-i), grain, salt: fx.rand.range(1, 92) },
    });
  }
  fx.shape(vacuumCase, {
    name: 'glass', size, close, color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
    p: { ...casing, plane: 3 },
  });
  fx.shape(vacuumCase, {
    name: 'motor', size, close, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { ...casing, plane: 2 },
  });
  fx.sound('whoosh', { volume: 0.32, pitch: 0.9 });
  fx.sound('rain', { loop: true, volume: 0.27, pitch: 0.65 + trips*0.16 });
  fx.sound('sweep', { when: 'stop', volume: 0.19, pitch: 0.72 });
}

export default defineEffect({
  id: 'wind.vacuum-bin-cyclone', category: 'wind', title: 'Vacuum cleaner dust cyclone',
  use: 'Place at the centre of a running bagless vacuum cleaner to show dust spiralling inside its clear bin.',
  find: {
    en: ['dust vortex inside vacuum cleaner', 'vacuum cleaner dust cyclone', 'lint spinning in a dust cup', 'bagless vacuum canister', 'cyclonic dust separator'],
    zh: ['吸尘器内的灰尘旋涡', '吸尘器集尘杯', '尘盒里的旋风', '旋风除尘器'],
  },
  events: ['absorb', 'ambient.dust'], kind: 'vortex', objects: ['hose', 'chamber', 'glass', 'motor'],
  timing: 'sustained', duration: 4, release: 0.65, extent: 2.2, elemental: true,
  params: {
    width: { default: 0.437, min: 0.32, max: 0.478, about: 'Half-width of the collector and the cyclone it holds.' },
    hose: { default: 0.062, min: 0.042, max: 0.09, about: 'Bore of the corrugated intake and wand.' },
    filter: { default: 0.28, min: 0.15, max: 0.42, about: 'Depth of the pleated separator under the motor.' },
    throat: { default: 0.29, min: 0.14, max: 0.58, about: 'Bottom radius as a fraction of the upper dust orbit.' },
    pitch: { default: 2.65, min: 1.55, max: 3.8, about: 'Number of windings between intake and bin floor.' },
    speed: { default: 2, min: 1, max: 4, about: 'Whole trips down the funnel per four-second cycle.' },
    plume: { default: 0.128, min: 0.07, max: 0.192, about: 'Thickness of the curling powder bands.' },
    count: { default: 48, min: 16, max: 80, about: 'Number of lint clumps carried through the spiral.' },
    grain: { default: 0.021, min: 0.012, max: 0.029, about: 'Size of individual specks inside the chamber.' },
  },
  variants: {
    fineDust: {
      about: 'A dense, fast sand-coloured cyclone for a bin filling with fine powder.',
      colors: ['#4eaec4', '#203553', '#dd9849', '#fff0bc'], params: { count: 80, grain: 0.014, speed: 3, pitch: 3.6, plume: 0.17 },
    },
    fluff: {
      about: 'Slow tufts of pale lint tumble around a broad plum collector.',
      colors: ['#bd70be', '#432665', '#f1b9a4', '#fff9e7'], params: { width: 0.47, grain: 0.029, count: 26, pitch: 1.7, speed: 1, throat: 0.58 },
    },
    compact: {
      about: 'A small narrow vacuum with a tight green spiral for a portable cleaner.',
      scale: 0.74, colors: ['#40c4a2', '#164462', '#bce642'], params: { width: 0.326, hose: 0.045, filter: 0.18, count: 34, throat: 0.17 },
    },
  },
  build, reduced: build,
});
