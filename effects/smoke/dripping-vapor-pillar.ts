import { defineEffect, keys } from '../../core/index.ts';
import { vaporPillar } from '../../shapes/dripping-vapor-pillar.ts';

export default defineEffect({
  id: 'smoke.dripping-vapor-pillar',
  title: 'Dripping vapor pillar',
  category: 'smoke', kind: 'vapour', objects: [], elemental: true,
  use: 'Place at an overhead leak where heavy vapor hangs in a column and sheds falling drops of condensation.',
  find: {
    en: ['dripping vapor pillar falling', 'falling column of mist', 'condensation dripping from steam', 'cold vapor leak', 'dripping fog plume'],
    zh: ['下落的滴水雾柱', '蒸汽凝结滴水', '下沉冷雾', '冷凝水滴落'],
  },
  events: ['weather.rain'],
  timing: 'loop', duration: 2, release: 0.55,
  center: [0, -1.85], extent: 3.2, extentMax: 4.4,
  params: {
    length: { default: 2.6, min: 1.9, max: 3.15, about: 'Length of the hanging mist in units.' },
    width: { default: 1, min: 0.64, max: 1.45, about: 'Half-width of the vapor bank at its source.' },
    curl: { default: 0.68, min: 0.15, max: 1, about: 'Sideways roll of the folds in the vapor.' },
    rate: { default: 9, min: 4, max: 18, about: 'Condensation drops shed per second.' },
    dropSize: { default: 0.123, min: 0.075, max: 0.16, about: 'Radius of the larger beads in units.' },
    pull: { default: 4.4, min: 2.4, max: 6, about: 'Downward acceleration of the drops before world gravity.' },
    spread: { default: 0.34, min: 0.14, max: 0.62, about: 'Spacing of the wet strands as a share of the bank width.' },
  },
  variants: {
    seep: { about: 'A narrow, slow trickle from a cold pipe.', params: { width: 0.66, rate: 4, spread: 0.18, curl: 0.3 }, speed: 0.74 },
    downpour: { about: 'A wide leaking vent sheds a dense shower of heavy drops.', params: { width: 1.4, rate: 18, dropSize: 0.125, pull: 5.7, spread: 0.57 } },
    frost: { about: 'Short icy folds curl tightly above suspended beads of meltwater.', colors: ['#89d8f4', '#3d6ca6', '#e2ffff'], params: { length: 2, curl: 1, pull: 2.4, dropSize: 0.12 } },
  },
  build(fx) {
    const { length, width, curl, rate, dropSize, pull, spread } = fx.p as Record<
      'length' | 'width' | 'curl' | 'rate' | 'dropSize' | 'pull' | 'spread', number>;
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const calm = fx.reduced;
    const phase = fx.rand.next() * 2 * Math.PI;
    const w = width * k;
    const lip = spread * w;
    const close = { size: keys([0, 1], [0.32, 0]) };
    const flow = Math.sign(fx.look.gravity) * (calm ? 0 : 2 * Math.PI);
    fx.shape(vaporPillar, {
      name: 'vapor', dur: 2, pos: [0, -0.43 * length], size: [w, 0.51 * length],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.12,
      p: { phase, curl, drift: u => flow * u, swell: u => 1 + (calm ? 0.02 : 0.08) * Math.sin(2 * Math.PI * u + phase) },
      close: { size: keys([0, 1], [0.28, 0.82], [0.71, 0]) },
    });
    // Mist billows away from alternate shoulders, leaving the middle clear for the beads.
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'wisps', sprite: 'puff', rate: 6 * fx.intensity, life: [0.72, 1],
        from: { shape: 'point', at: [side * 0.29 * w, -length * (side < 0 ? 0.21 : 0.38)] },
        dir: side < 0 ? Math.PI : 0, speed: [0.08 * w, 0.46 * w], spread: 0.3,
        gravity: pull * (calm ? 0.24 : 0.65), size: [0.14 * w, 0.32 * w],
        sizeOver: keys([0, 0], [0.32, 1], [0.65, 0.8], [1, 0]),
        color: ['secondary', 'primary', 'accent'], alpha: flat ? 0.82 : 0.48, close,
      });
    }
    fx.sprites({
      name: 'drops', sprite: 'drop', rate: rate * fx.intensity, life: [0.86, 1],
      from: { shape: 'line', from: [-lip, -0.69 * length], to: [lip, -0.61 * length] },
      gravity: pull * (calm ? 0.55 : 1), speed: 0, rot: -Math.PI / 2,
      size: [dropSize * 0.78 * k, dropSize * k], aspect: [1.16, 1.65],
      sizeOver: keys([0, 0], [0.23, 1], [0.81, 1], [1, 0]),
      color: ['accent', 'core', 'primary'], glow: 0.42, close,
    });
    fx.sound('rain', { loop: true, volume: 0.18 + 0.012 * rate });
  },
});
