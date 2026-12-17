import { defineEffect, ease, keys, ramp } from '../../core/index.ts';

export default defineEffect({
  id: 'smoke.airlock-dust-foam-blowout',
  title: 'Airlock dust foam blowout',
  category: 'smoke',
  use: 'Place at the failed seal of a pressurised hatch with +x pointing out into the vacuum.',
  find: {
    en: ['airlock dust foam blowout', 'decompression spray', 'hatch seal rupture', 'venting dust and froth'],
    zh: ['气闸喷出粉尘和泡沫', '舱门失压', '密封破裂喷射', '泄压尘雾'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.15,
  extent: 2.35,
  extentMax: 3.65,
  center: [1.65, 0],
  kind: 'spray',
  objects: ['seal'],
  params: {
    aperture: { default: 0.44, min: 0.25, max: 0.72, about: 'Half the height of the split between the two seal jaws.' },
    speed: { default: 12, min: 8, max: 15, about: 'Exit speed of the leading grit in units per second.' },
    spread: { default: 0.82, min: 0.42, max: 1.24, about: 'Opening angle of the fan of suspended dust and foam.' },
    billow: { default: 0.4, min: 0.25, max: 0.56, about: 'Radius of the largest rolling dust clump.' },
    foam: { default: 15, min: 8, max: 32, about: 'Number of foam cells torn free from the seal.' },
    radius: { default: 0.13, min: 0.08, max: 0.19, about: 'Radius of the largest beads of foam.' },
    grit: { default: 16, min: 7, max: 36, about: 'Number of loose dust grains flung ahead of the plume.' },
    vent: { default: 0.24, min: 0.12, max: 0.34, about: 'Seconds for the last froth to escape the gap.' },
  },
  variants: {
    dryBreach: {
      about: 'A sharp ochre blast of grit with only a few flecks of foam for a dusty cargo hold.',
      colors: ['#ffcd83', '#ab674c', '#fff1c4'], speed: 1.25, params: { grit: 32, foam: 8, radius: 0.085, vent: 0.13 },
    },
    coolant: {
      about: 'Large mint bubbles spill in a broad slow fan from a ruptured coolant lock.',
      colors: ['#68dfe4', '#2877ad', '#bfffe5'], speed: 0.82, params: { radius: 0.18, foam: 28, spread: 1.19, speed: 9, grit: 9 },
    },
    pinhole: {
      about: 'A narrow fast jet from a small split before the hatch fully gives way.',
      scale: 0.8, params: { aperture: 0.26, speed: 15, billow: 0.25, spread: 0.43, foam: 14, vent: 0.33 },
    },
  },
  build(fx) {
    const { aperture, speed, spread, billow, foam, radius, grit, vent } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const v = speed * k;
    const flat = fx.look.solid > 0;
    const puff = billow * k * (flat ? 1 / fx.look.chunk : 1.19);
    const bead = radius * k * (flat ? 0.94 : 1.48);
    const jet = vent + 0.16;

    // Each half of the gasket pulls back, exposing the two lips of the vent.
    for (const side of [-1, 1]) {
      for (const lip of [false, true]) {
        fx.ribbon({
          name: 'seal', dur: jet + 0.18,
          path: (s, u) => {
            const gap = aperture * ease.outCubic(Math.min(1, u * 4));
            const bevel = Math.max(0, 1 - s * 3);
            return [k * ((lip ? -0.025 : -0.115) - bevel * 0.1), side * k * (gap + 0.64 * s)];
          },
          width: keys([0, (lip ? 0.04 : 0.12) * k], [0.09, (lip ? 0.085 : 0.24) * k], [0.54, (lip ? 0.085 : 0.24) * k], [1, 0]),
          color: lip ? 'accent' : 'secondary', glow: 0,
        });
      }
    }

    // Slow, rounded backwash behind the faster leading spray.
    fx.sprites({
      name: 'dust', sprite: 'puff', count: 7 * fx.intensity, emit: vent, life: [0.53, 0.79],
      dir: 0, spread: spread * 1.24, speed: [v * 0.46, v * 0.93], drag: 3.65, gravity: -0.68,
      size: [puff * 0.58, puff], sizeOver: keys([0, 0.18], [0.25, 1], [0.58, 1.24], [1, 0]),
      color: 'secondary', glow: 0, alpha: flat ? 1 : 0.65,
      alphaOver: keys([0, 0.6], [0.18, 1], [0.52, 0.8], [1, 0]),
    });
    fx.sprites({
      name: 'dust', sprite: 'puff', count: 5 * fx.intensity, emit: vent * 0.8, life: [0.37, 0.63],
      dir: 0, spread: spread * 0.93, speed: [v * 0.44, v * 0.83], drag: 3.4, gravity: 0.75,
      size: [puff * 0.38, puff * 0.8], sizeOver: keys([0, 0.25], [0.34, 1.1], [0.65, 0.91], [1, 0]),
      color: 'primary', glow: 0.08, alpha: flat ? 1 : 0.74,
      alphaOver: keys([0, 0.7], [0.24, 1], [1, 0]),
    });

    // Streaks peel away from the mouth as pressure falls.
    for (const lane of [-1, 0, 1]) {
      const reach = v * (lane === 0 ? 0.2 : 0.145);
      fx.ribbon({
        name: 'jet', dur: jet, path: (s, u) => [s * reach, lane * k * (aperture * 0.87 + s * s * spread * 0.38) * ease.outCubic(Math.min(1, u * 3))],
        head: ramp(0.01, 1, ease.outCubic), tail: u => u ** 5,
        width: keys([0, 0.02 * k], [0.19, k * (lane === 0 ? 0.25 : 0.125)], [0.61, 0.09 * k], [1, 0]),
        taper: s => 1 - s * s, color: ['core', 'accent', 'primary'], glow: 0.26,
      });
    }
    fx.sprites({
      name: 'grit', sprite: 'spark', count: grit * fx.intensity, emit: vent * 0.55, life: [0.24, 0.54],
      dir: 0, spread: spread * 1.31, speed: [v * 0.75, v * 1.12], drag: 2.95, gravity: 3.8,
      size: [0.035 * k, 0.068 * k], aspect: [1.4, 3.7], sizeOver: keys([0, 0.6], [0.14, 1], [0.56, 0.78], [1, 0]),
      color: ['accent', 'primary', 'secondary'], glow: 0.35,
    });
    fx.sprites({
      name: 'foam', sprite: 'ring', count: foam * fx.intensity, emit: vent, life: [0.36, 0.71],
      dir: 0, spread, speed: [v * 0.41, v * 0.96], drag: 3.05, gravity: 1.9,
      size: [bead * 0.5, bead], sizeOver: keys([0, 0.3], [0.23, 1], [0.66, 1.1], [0.81, 0.84], [1, 0]),
      color: 'accent', glow: 0.14,
    });
    fx.sprites({
      name: 'foam', sprite: 'mote', count: foam * 0.68 * fx.intensity, emit: vent, life: [0.26, 0.59],
      dir: 0, spread: spread * 1.08, speed: [v * 0.32, v * 0.91], drag: 3.3, gravity: 2.4,
      size: [bead * 0.31, bead * (flat ? 0.72 : 0.61)], sizeOver: keys([0, 0.3], [0.24, 1], [0.59, 0.87], [1, 0]),
      color: ['core', 'accent', 'accent'], glow: 0.18,
    });
    fx.feel({ shake: 0.15 });
    fx.sound('hit');
    fx.sound('whoosh', { at: 0.04 });
  },
});
