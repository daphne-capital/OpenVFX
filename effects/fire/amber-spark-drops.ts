import { defineEffect, fade, fall, keys, type Fx, type Role } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';

type Params = 'count' | 'speed' | 'spread' | 'pour' | 'dropSize' | 'streak' | 'flareSize' | 'taper';

function spray(fx: Fx<Params>, calm: boolean) {
  const { count, speed, spread, pour, dropSize, streak, flareSize, taper } = fx.p;
  const up = Math.PI / 2;
  const scale = Math.sqrt(fx.intensity);
  const travel = (calm ? 0.5 : 1) * scale;
  const width = (calm ? 1.45 : 1) * scale / Math.sqrt(Math.max(1, fx.look.chunk));
  const soft = fx.look.edge > 0.2;
  const metal = (part: string, role: Role): Role => fx.look.element || fx.recoloured(part) ? role : 'gold';
  const heat = metal('ignition', 'primary');
  const gleam = keys([0, 0.28], [0.19, 1], [0.52, 0.52], [1, 0]);
  fx.shape(burst, {
    name: 'ignition', dur: calm ? 0.32 : 0.2, size: u => flareSize * scale * gleam(u),
    color: heat, color2: 'core', rot: fx.rand.angle(), glow: 0.84,
    p: { spikes: 6, sharp: 2.6, inner: 0.23, jitter: 0.32 },
  });
  fx.light({ name: 'ignition', dur: 0.28, radius: 2.4 * flareSize * scale, color: heat, intensity: gleam });

  // Short, wide spatter burns out before the heavy drops turn over.
  fx.sprites({
    name: 'sparks', sprite: 'spark', count: count * 1.55 * fx.intensity, emit: pour * 0.38,
    life: [0.16, 0.35], dir: up, spread: spread * 2.6, gravity: 14 * travel,
    speed: [speed * 0.52 * travel, speed * 1.17 * travel], drag: 2.4,
    size: [0.068 * width, 0.115 * width], aspect: [streak * 0.6, streak * 1.25],
    sizeOver: fall(0.27), alphaOver: fade(0.04, 0.35), glow: 0.9,
    color: ['core', metal('sparks', 'accent'), metal('sparks', 'secondary')],
  });

  // Successive pulses close the fan. The same particle goes from a fine jet to a
  // fat pearl at the crest, then stretches with its velocity on the way down.
  const bulge = keys([0, 0.28], [0.23, 0.54], [0.46, 1], [0.72, 0.94], [0.87, 0.68], [1, 0]);
  const needle = keys([0, 1], [0.25, 0.4], [0.46, 0], [1, 0]);
  const bead = metal('drops', 'primary');
  const rim = metal('drops', 'secondary');
  const amber = !fx.look.element && !fx.recoloured('drops');
  for (let i = 0; i < 3; i++) {
    const phase = i / 2;
    const jet = speed * travel * (1 - 0.12 * phase);
    fx.sprites({
      name: 'drops', sprite: 'drop', count: fx.intensity * count * (0.44 - phase * 0.21),
      at: 0.028 + pour * phase * 0.8, emit: pour * 0.2, life: [0.79, 0.89],
      dir: up, spread: spread * (1 - taper * phase), speed: [jet * (0.87 - 0.1 * phase), jet],
      gravity: 2.16 * jet, rot: 'velocity', size: [dropSize * 0.72 * width, dropSize * 1.16 * width],
      sizeOver: bulge, alphaOver: fade(0.04, 0.23), glow: soft ? 0.54 : 0.12,
      color: ['core', metal('drops', 'accent'), bead, rim, bead],
      each(p) {
        if (amber) {
          const cooling = Math.min(1, p.u * 1.5);
          p.rgb[1] *= 1 - cooling * 0.43;
          p.rgb[2] *= 1 - cooling * 0.72;
        }
        p.aspect = 1.18 + 0.74 * streak * needle(p.u) + Math.max(0, p.u - 0.52) * 1.9;
      },
    });
  }
  fx.sprites({
    name: 'glints', sprite: 'flare', count: count * 0.52 * fx.intensity, at: 0.06,
    emit: pour * 0.78, dir: up, spread, speed: [speed * 0.74 * travel, speed * travel],
    gravity: 17 * travel, life: [0.52, 0.71], size: [0.155 * width, 0.31 * width],
    sizeOver: keys([0, 0], [0.32, 0], [0.6, 1], [0.77, 0.42], [1, 0]),
    color: [metal('glints', 'primary'), 'core', metal('glints', 'accent')], glow: 0.94,
  });
  fx.feel({ shake: 0.055 });
  fx.sound('hit', { volume: 0.32, pitch: 1.55 });
  fx.sound('sparkle', { at: pour * 0.72, volume: 0.58, pitch: 1.18 });
}

export default defineEffect({
  id: 'fire.amber-spark-drops', title: 'Amber spark drops', category: 'fire',
  use: 'Play at a hot metal strike to throw bright sparks that swell into falling amber drops.',
  find: {
    en: ['bright spark amber drops', 'molten spark shower', 'golden droplets', 'spark fountain narrowing to drops', 'hot metal spatter'],
    zh: ['明亮火花变成琥珀色液滴', '金色火花喷泉', '熔金飞溅', '火星凝成金滴'],
  },
  kind: 'spray', objects: [], events: ['hit.light', 'bullet.impact'], elemental: true,
  timing: 'once', duration: 1.32, center: [0, 0.55], extent: 2.65, extentMax: 4.2,
  params: {
    count: { default: 16, min: 8, max: 28, about: 'Number of molten drops and the matching density of fine sparks.' },
    speed: { default: 8.3, min: 6.2, max: 9.7, about: 'Launch speed in units per second, increasing the height of the arc.' },
    spread: { default: 0.78, min: 0.32, max: 1.06, about: 'Opening angle of the first fan of drops in radians.' },
    pour: { default: 0.22, min: 0.1, max: 0.38, about: 'Seconds from the first spray to the last jet.' },
    dropSize: { default: 0.245, min: 0.13, max: 0.34, about: 'Radius of each pearl at the top of its arc.' },
    streak: { default: 4.8, min: 2.5, max: 7, about: 'Length of the bright needles before they round into drops.' },
    flareSize: { default: 0.85, min: 0.42, max: 1.3, about: 'Radius of the star at the hot contact point.' },
    taper: { default: 0.48, min: 0.1, max: 0.94, about: 'Fraction of the initial opening angle lost by the last jet.' },
  },
  variants: {
    narrowingFountain: {
      about: 'A wide fountain closes to a slender stream of heavy drops as the spark supply runs out.',
      params: { count: 24, spread: 0.98, taper: 0.94, pour: 0.38, streak: 6.6, dropSize: 0.22 },
    },
    copperSlag: {
      about: 'A low splash of large copper beads for a hammer blow on the forge.',
      colors: ['#ff9539', '#c43b15', '#ffcd68', '#fff4c2'],
      params: { count: 13, spread: 1.06, speed: 6.3, dropSize: 0.34, streak: 3.3, flareSize: 1.18 }, speed: 0.84,
    },
    silverJet: {
      about: 'A tight silver spray with long bright needles for a cutting torch.',
      colors: ['#a4e6ff', '#5287e8', '#dbfaff'], parts: { glints: { off: true } },
      params: { spread: 0.34, count: 20, speed: 9.4, dropSize: 0.15, flareSize: 0.5, streak: 7 },
    },
  },
  build: fx => spray(fx, false),
  reduced: fx => spray(fx, true),
});
