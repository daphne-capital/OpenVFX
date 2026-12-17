import { defineEffect, fall, keys } from '../../core/index.ts';
import { fusedSandBank, fusedSandRails } from '../../shapes/sand-glass-grid.ts';

export default defineEffect({
  id: 'earth.sand-glass-grid',
  title: 'Glowing glass grid in sand',
  category: 'earth',
  use: 'Place at a desert impact to fuse a lattice of luminous glass tubes through the sand.',
  find: {
    en: ['glowing glass grid in sand', 'vitrified sand lattice', 'lightning fused silica', 'desert glass conduits', 'fulgurite grid'],
    zh: ['沙中发光玻璃网格', '雷击熔沙', '沙地玻璃管', '闪电熔岩网'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.6,
  extent: 2.55,
  extentMax: 3.15,
  kind: 'glow',
  objects: ['sand'],
  params: {
    radius: { default: 2.55, min: 1.85, max: 3.2, about: 'Half-size of the sand bank and its fused veins.' },
    lanes: { default: 2, min: 0, max: 3, about: 'Pairs of flanking tubes on each axis; 0 leaves one winding glass tube.' },
    gauge: { default: 0.043, min: 0.031, max: 0.067, about: 'Thickness of each round glass tube relative to the bank.' },
    tilt: { default: 0.71, min: 0.48, max: 0.94, about: 'Depth of the sand patch as seen from above.' },
    ridges: { default: 6, min: 3, max: 10, about: 'Number of wind ripples per radius of sand.' },
    fuseTime: { default: 0.43, min: 0.22, max: 0.68, about: 'Seconds for the hot front to reach the outer junctions.' },
    grains: { default: 34, min: 12, max: 60, about: 'Number of sand grains kicked up by the strike.' },
  },
  variants: {
    sandStrike: {
      about: 'A sharp strike throws up grit and fuses a single twisting glass tube in the sand.',
      params: { lanes: 0, gauge: 0.067, grains: 58, fuseTime: 0.24, tilt: 0.84 },
      colors: { primary: '#ff9438', secondary: '#994321', accent: '#ffdd70', core: '#fffbe0', gold: '#e8b161' },
    },
    fineMesh: {
      about: 'A delicate mesh of turquoise filaments spreads slowly through pale sand.',
      params: { lanes: 3, gauge: 0.031, fuseTime: 0.65, tilt: 0.9, ridges: 9, grains: 14 },
      colors: { primary: '#26eeda', secondary: '#165884', accent: '#45c7fc', gold: '#ffd388' },
    },
    kiln: {
      about: 'A broad red-hot grate burns across low dunes with a heavy shower of sparks.',
      params: { lanes: 1, gauge: 0.065, grains: 54, tilt: 0.53, ridges: 3 },
      colors: { primary: '#ff4b21', secondary: '#812049', accent: '#ffad23', gold: '#d99458' },
    },
  },
  build(fx) {
    const p = fx.p;
    const size = p.radius * Math.sqrt(fx.intensity);
    const lanes = Math.round(p.lanes);
    const span = lanes === 0 ? 0.82 : 1.09;
    const travel = p.fuseTime / 1.45;
    const sweep = (u: number) => span * u / travel;
    const reach = (u: number) => {
      const opening = Math.min(1, u / travel);
      const closing = Math.max(0, (u - 0.64) / 0.36);
      return span * Math.min(opening * (1.55 - 0.55 * opening), 1 - closing * closing) + 0.035;
    };
    const width = p.gauge * (lanes === 3 ? 0.8 : 1);
    const gauge = keys([0, width * 0.6], [0.18, width], [0.68, width], [1, 0]);
    const rails = { lanes, tilt: p.tilt, gauge, sweep, reach };
    const glassFade = keys([0, 1], [0.88, 1], [1, 0]);
    fx.shape(fusedSandBank, {
      name: 'sand', dur: 1.54, space: 'ground', size, color: fx.recoloured('sand') ? 'secondary' : 'gold', color2: 'gold', color3: 'accent', glow: 0,
      p: { tilt: p.tilt, ridges: p.ridges, bank: keys([0, 0.14], [0.07, 0.77], [0.21, 1], [0.72, 1], [0.93, 0.36], [1, 0]) },
      alpha: keys([0, 0.45], [0.1, 1], [0.8, 1], [1, 0]),
    });
    fx.shape(fusedSandRails, {
      name: 'radiance', dur: 1.45, space: 'ground', size, color: 'accent', color2: 'primary', glow: 0.88,
      p: { ...rails, spill: 1 }, alpha: fx.look.solid > 0 ? glassFade : keys([0, 0.8], [0.15, 1], [0.57, 0.85], [0.9, 0.18], [1, 0]),
    });
    fx.shape(fusedSandRails, {
      name: 'glass', dur: 1.45, space: 'ground', size, color: 'primary', color2: 'secondary', color3: 'core', glow: 0.14,
      p: rails, alpha: glassFade,
    });
    fx.sprites({
      name: 'grit', sprite: 'shard', count: p.grains * fx.intensity, emit: 0.11, life: [0.29, 0.65],
      dir: Math.PI / 2, spread: 1.55, speed: [size * 1.3, size * 2.6], drag: 2.1, gravity: size * 4.3,
      size: [0.023 * size, 0.046 * size], aspect: [1, 1.55], sizeOver: fall(0.12), color: ['core', 'gold', 'secondary'], glow: 0.15,
    });
    fx.sprites({
      name: 'sparks', sprite: 'spark', count: 0.52 * p.grains * fx.intensity, life: [0.15, 0.36],
      speed: [size * 2, size * 3.6], drag: 4, size: [size * 0.021, size * 0.035], aspect: [2, 4.5],
      sizeOver: fall(0), color: ['core', 'accent', 'primary'], glow: 0.85,
    });
    fx.feel({ shake: 0.11 });
    fx.sound('hit');
    fx.sound('sparkle', { at: p.fuseTime * 0.54 });
  },
});
