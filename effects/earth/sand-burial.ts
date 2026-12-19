import { defineEffect } from '../../core/index.ts';
import { pavingStone, sandDrift } from '../../shapes/sand-burial.ts';

function smooth(t: number) {
  const s = Math.min(1, Math.max(0, t));
  return s * s * (3 - 2 * s);
}

export default defineEffect({
  id: 'earth.sand-burial', title: 'Loose sand burying rock plates', category: 'earth',
  use: 'Play at the centre of a patch of paving when loose sand pours down and buries the stones.',
  find: {
    en: ['loose sand burying rock plates', 'sand piling over flagstones', 'sandfall covering paving', 'stones swallowed by a dune'],
    zh: ['流沙掩埋石板', '沙粒堆积', '沙土覆盖石砖', '沙堆淹没石块'],
  },
  events: ['hit.heavy'], timing: 'once', duration: 2.6, extent: 2.35, extentMax: 2.85,
  kind: 'debris', objects: ['plates'], elemental: true,
  params: {
    width: { default: 1, min: 0.73, max: 1.18, about: 'Width of the paving and the bank that spreads across it.' },
    tiles: { default: 3, min: 2, max: 6, about: 'Number of separate plates in each course.' },
    tilt: { default: 0.11, min: 0, max: 0.54, about: 'Rocking angle in radians; 0 keeps the plates still.' },
    sink: { default: 0.21, min: 0, max: 0.32, about: 'How far the paving beds down under the load; 0 prevents settling.' },
    depth: { default: 0.48, min: 0.22, max: 0.76, about: 'Thickness of the exposed stone edges.' },
    pour: { default: 1.42, min: 0.94, max: 1.64, about: 'Seconds of falling sand before the bank settles.' },
    grains: { default: 260, min: 70, max: 440, about: 'Number of grains in the falling streams.' },
    size: { default: 0.043, min: 0.028, max: 0.065, about: 'Radius of the larger grains, including those in the drift.' },
    ridge: { default: 0.065, min: 0.018, max: 0.11, about: 'Height of ripples along the advancing crest.' },
  },
  variants: {
    rockingTiles: {
      about: 'Small paving tiles tip back and forth independently as they work loose, without the sandfall.',
      params: { tiles: 5, tilt: 0.51, width: 0.9, depth: 0.32, sink: 0 },
      parts: { bank: { off: true }, grains: { off: true } },
    },
    avalanche: {
      about: 'A broad rush of coarse sand swallows two pairs of heavy slabs in quick succession.',
      params: { tiles: 2, grains: 420, pour: 0.98, size: 0.06, width: 1.15, depth: 0.71 }, speed: 1.2,
    },
    desert: {
      about: 'Fine golden sand trickles onto dark slate in a narrow desert passage.',
      colors: ['#edaa48', '#67483a', '#ffe196', '#fff6d9'],
      params: { width: 0.8, grains: 340, size: 0.032, ridge: 0.028, pour: 1.62 }, speed: 0.84,
    },
  },
  build(fx) {
    const { width, tiles, tilt, sink, depth, pour, grains, size, ridge } = fx.p as
      Record<'width' | 'tiles' | 'tilt' | 'sink' | 'depth' | 'pour' | 'grains' | 'size' | 'ridge', number>;
    const n = Math.round(tiles);
    const k = Math.sqrt(fx.intensity);
    const w = width * k;
    const span = 2.72 * w / n;
    const peak = 0.09 * Math.sin(fx.rand.angle());
    const dur = 2.52;
    const close = (u: number) => 1 - smooth((u - 0.79) / 0.2);
    const appear = (u: number) => smooth(u / 0.075) * close(u);
    const load = (u: number) => smooth((u * dur - 0.29) / (pour + 0.15));

    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < n; i++) {
        const seed = fx.rand.angle();
        const side = (i + row) % 2 === 0 ? 1 : -1;
        const x = (i - (n - 1) / 2 + (0.5 - row) * 0.13) * span;
        const y = (-0.13 - 0.36 * row + 0.03 * Math.sin(seed)) * k;
        const angle = (u: number) => {
          const t = Math.max(0, u - 0.04 * i - 0.055 * row);
          const rock = Math.sin(t * (19 + 2.4 * Math.cos(seed))) * smooth(t * 9);
          return side * tilt * (fx.reduced ? 0.16 : 1) * (rock * (1 - smooth((t - 0.47) * 3)) + 0.34 * smooth(t * 2));
        };
        fx.shape(pavingStone, {
          name: 'plates', dur, rot: angle,
          pos: u => [x * close(u), (y - (1 - row) * sink * load(u) * k + Math.abs(Math.sin(angle(u))) * span * 0.43) * close(u)],
          size: [u => span * 0.59 * appear(u), u => (0.24 + 0.07 * depth) * k * appear(u)],
          color: 'secondary', color2: 'primary', color3: 'core', glow: 0,
          p: { cut: 0.14 + 0.07 * Math.cos(seed), depth },
        });
      }
    }
    // Later showers meet the rising bank sooner; each stream fans out toward its own slip face.
    for (let j = 0; j < 5; j++) {
      const f = j / 4;
      const x = (peak * 2.32 + 0.28 * Math.sin(j * 2.1)) * w;
      const half = (0.36 + 0.45 * f) * w;
      const flight = 0.515 - 0.118 * smooth(f);
      fx.sprites({
        name: 'grains', sprite: 'mote', at: 0.08 + j * pour / 5, emit: pour * 0.21,
        from: { shape: 'line', from: [x - half, 1.71 * k], to: [x + half, 1.77 * k] },
        count: grains * fx.intensity / 5, life: [flight * 0.91, flight * 1.08], gravity: 19 * k,
        dir: 0, spread: 6.28, speed: [0.06 * w, 0.62 * w], size: [size * 0.62, size * 1.32],
        sizeOver: u => smooth(u * 6) * smooth((1 - u) * 7), aspect: [1, 1.32],
        color: ['accent', 'primary', 'core', 'primary'], glow: 0,
      });
    }
    fx.shape(sandDrift, {
      name: 'bank', dur, size: [u => 2.32 * w * appear(u), u => 1.56 * k * appear(u)],
      color: 'primary', color2: 'accent', color3: 'core', glow: 0,
      p: { load, ridge, grain: 1.04 / size, peak },
    });
    fx.sprites({
      name: 'grit', sprite: 'shard', at: 0.37, emit: pour * 0.84, count: grains * 0.24 * fx.intensity,
      from: { shape: 'line', from: [-1.21 * w, -0.39 * k], to: [1.21 * w, -0.39 * k] },
      life: [0.21, 0.39], dir: Math.PI / 2, spread: 2.45, speed: [1.2 * k, 2.85 * k], gravity: 15 * k,
      size: [size * 0.68, size * 1.4], sizeOver: u => 1 - u * u, color: ['core', 'accent', 'secondary'], glow: 0,
    });
    fx.sound('hit', { at: 0.13, volume: 0.28, pitch: 0.76 });
    fx.sound('whoosh', { at: 0.32, volume: 0.32, pitch: 0.72 });
    fx.sound('hit', { at: 0.29 + pour * 0.63, volume: 0.16, pitch: 0.58 });
    fx.feel({ shake: 0.055 });
  },
});
