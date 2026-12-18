import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { stageOval, stageShaft } from '../../shapes/overlapping-stage-beam-glow.ts';

type Params = 'height' | 'spacing' | 'reach' | 'width' | 'sweep' | 'poolDepth' | 'flare' | 'rays';

const choreography = (calm: boolean) => (fx: Fx<Params>): void => {
  const { height, spacing, reach, width, sweep, poolDepth, flare, rays } = fx.p as Record<Params, number>;
  const phase = TAU * fx.rand.next();
  const flat = fx.look.solid > 0;
  const energy = Math.sqrt(fx.intensity);
  const radius = width * (0.84 + 0.16 * energy);
  const travel = calm ? 0 : sweep;
  const toe = (u: number) => reach + travel * 0.62 * Math.cos(TAU * u + phase);
  const shift = (u: number) => travel * Math.sin(TAU * u + phase);
  const box = Math.max(spacing + 0.16 * radius, reach + 1.2 * travel + radius) + 0.16;
  const shutter = keys([0, 1], [0.16, 0.96], [0.62, 0.12], [0.71, 0]);
  const close = { p: { iris: shutter }, alpha: keys([0, 1], [0.71, 1], [0.72, 0]) };
  const optics = { span: spacing, toe, shift, radius, ribs: Math.round(rays), phase, iris: 1 };

  for (const side of [-1, 1]) {
    fx.shape(stageShaft, {
      name: side < 0 ? 'leftBeam' : 'rightBeam', pos: [0, height / 2], size: [box, height * 0.62],
      color: side < 0 ? 'primary' : 'accent', color2: 'secondary', color3: 'core',
      glow: flat ? 0 : 0.53, p: { ...optics, side }, close,
    });
  }
  fx.shape(stageShaft, {
    name: 'overlap', pos: [0, height / 2], size: [box, height * 0.62],
    color: 'accent', color2: 'primary', color3: 'core', glow: flat ? 0 : 0.78,
    p: { ...optics, side: 0 }, close,
  });

  for (const side of [-1, 1]) {
    const color = side < 0 ? 'primary' : 'accent';
    const foot = (u: number): [number, number] => [shift(u) - side * toe(u), 0];
    fx.shape(stageOval, {
      name: 'pools', space: 'ground', pos: foot, size: [radius * 1.25, radius * poolDepth * 1.25],
      color, color2: 'secondary', color3: 'core', glow: 0.42, p: { focus: 0.67 },
      close: { size: shutter },
    });
    const lamp = side * spacing;
    const size = flare * (0.8 + 0.2 * energy);
    const dim = { size: keys([0, 1], [0.49, 0.78], [0.73, 0]) };
    if (flat) {
      fx.shape(disc, {
        name: 'lamps', pos: [lamp, height], size: [size * 0.88, size * 0.48], color,
        color2: 'secondary', p: { hole: -0.1, radius: 0.6, bloom: 0 }, close: dim,
      });
    } else {
      fx.shape(glow, {
        name: 'lamps', pos: [lamp, height], size: [size * 1.45, size], color,
        glow: 0.88, p: { radius: 0.96, power: 2 }, close: dim,
      });
    }
    fx.shape(disc, {
      name: 'lamps', pos: [lamp, height], size: [size * 0.59, size * 0.27],
      color: 'core', color2: color, glow: 0.61, p: { hole: -0.1, radius: 0.55, bloom: 0 }, close: dim,
    });
  }
  fx.sound('sweep', { volume: 0.34, pitch: 0.85 });
  fx.sound('pop', { when: 'stop', at: 0.23, volume: 0.19, pitch: 0.69 });
};

export default defineEffect({
  id: 'light.overlapping-stage-beam-glow',
  title: 'Overlapping stage beam glow',
  category: 'light', kind: 'glow', objects: [],
  use: 'Cross two spotlights above a performer’s feet and set a hold for a timed victory cue, or stop them when the show ends.',
  find: {
    en: ['overlapping stage beam glow', 'crossed spotlights', 'concert light cones', 'twin follow spots', 'stage haze', 'sweeping show lights'],
    zh: ['舞台光束重叠发光', '交叉聚光灯', '演唱会灯光', '双束追光', '舞台烟雾光柱'],
  },
  events: ['victory'], timing: 'sustained', duration: 4, release: 0.6,
  center: [0, 2.1], extent: 2.95, extentMax: 4.1,
  params: {
    height: { default: 4.2, min: 3.2, max: 5.2, about: 'Height of both light sources above the stage.' },
    spacing: { default: 1.52, min: 0.85, max: 2.15, about: 'Distance from the centre line to each overhead light.' },
    reach: { default: 1.08, min: 0.58, max: 1.65, about: 'How far each beam lands beyond the centre of the stage.' },
    width: { default: 0.9, min: 0.6, max: 1.32, about: 'Radius of each cone at floor level.' },
    sweep: { default: 0.46, min: 0, max: 0.74, about: 'Travel of the two spots in a cycle, 0 for stationary beams.' },
    poolDepth: { default: 0.29, min: 0.15, max: 0.48, about: 'Depth of each floor ellipse relative to its width.' },
    flare: { default: 0.41, min: 0.24, max: 0.64, about: 'Size of the glowing light at the top of each beam.' },
    rays: { default: 5, min: 2, max: 9, about: 'Number of fine rays visible in each soft shaft of light.' },
  },
  variants: {
    encore: { about: 'Wide pink and blue fans move quickly for a concert finale.', colors: ['#ff398d', '#6820d0', '#28e9ff'], speed: 1.7, params: { width: 1.22, sweep: 0.73, spacing: 2 } },
    awards: { about: 'Still amber follow spots meet low over a podium.', colors: ['#ffb331', '#cc5a16', '#ffea93'], params: { reach: 0.62, sweep: 0, spacing: 1.86, poolDepth: 0.44 } },
    nightclub: { about: 'Narrow violet and mint beams rake across a low ceiling.', colors: ['#8e65ff', '#4031ae', '#27ffb7'], params: { width: 0.61, height: 3.3, reach: 1.52, flare: 0.26 }, speed: 1.3 },
  },
  build: choreography(false), reduced: choreography(true),
});
