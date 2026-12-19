import { defineEffect, ease, keys } from '../../core/index.ts';
import { pressureRow } from '../../shapes/crushed-ice-seam.ts';

export default defineEffect({
  id: 'ice.crushed-ice-seam', title: 'Crushed ice seam rising', category: 'ice',
  use: 'Place at the midpoint of a fracture where two ice sheets buckle and squeeze a ridge of broken ice upwards.',
  find: {
    en: ['crushed ice seam rising', 'ice pressure ridge', 'pack ice buckling', 'ice rubble heaving up', 'frozen ground splitting open'],
    zh: ['碎冰缝隆起', '冰脊挤压抬升', '浮冰碰撞', '冰面开裂', '碎冰涌出'],
  },
  events: ['hit.heavy', 'spell.cast'], timing: 'once', duration: 1.65, elemental: true,
  kind: 'growth', objects: [], center: [0, 0.65], extent: 2.45, extentMax: 3.2,
  params: {
    span: { default: 2.2, min: 1.5, max: 2.95, about: 'Half the length of the fracture on the ice.' },
    height: { default: 1.85, min: 1.1, max: 2.55, about: 'Height of the largest upturned slabs.' },
    blocks: { default: 11, min: 7, max: 16, about: 'Number of broken plates across the ridge.' },
    lean: { default: 0.57, min: 0.12, max: 0.92, about: 'How far the plates tip over their neighbours.' },
    rise: { default: 0.54, min: 0.31, max: 0.8, about: 'Seconds for the pressure to lift the outer plates.' },
    chips: { default: 36, min: 12, max: 68, about: 'Loose splinters thrown clear of the seam.' },
    throw: { default: 4.8, min: 3, max: 6.2, about: 'Launch speed of the fastest splinters in units per second.' },
  },
  variants: {
    floes: { about: 'A few heavy slabs roll up slowly along a broad fault in sea ice.', params: { span: 2.9, blocks: 7, lean: 0.88, rise: 0.79, chips: 17 }, speed: 0.82 },
    powder: { about: 'A shallow brittle crust bursts into a spray of fine chips underfoot.', params: { height: 1.12, blocks: 16, chips: 65, throw: 5.9, rise: 0.32 }, speed: 1.24 },
    blueRift: { about: 'A narrow blue crevasse pushes up steep columns of deep glacier ice.', colors: ['#358ee7', '#173878', '#6ee9f9', '#efffff'], params: { span: 1.55, height: 2.52, lean: 0.24, blocks: 8 } },
  },
  build(fx) {
    const { span, height, blocks, lean, rise, chips, throw: launch } = fx.p as Record<'span' | 'height' | 'blocks' | 'lean' | 'rise' | 'chips' | 'throw', number>;
    const k = Math.sqrt(fx.intensity);
    const width = span * k;
    const peak = height * k * (fx.reduced ? 0.74 : 1);
    const salt = fx.rand.range(0.1, 12);
    const phase = fx.rand.angle();
    const crack = (s: number) => 0.048 * k * (Math.sin(27 * s + phase) + 0.56 * Math.sin(61 * s));
    for (const side of [-1, 1]) {
      fx.ribbon({
        name: 'fault', dur: 1.56, segments: 30,
        path: s => [side * s * width, crack(s)],
        head: u => ease.outCubic(Math.min(1, u * 4)), tail: u => ease.in(Math.max(0, (u - 0.68) / 0.32)),
        width: keys([0, 0.035 * k], [0.18, 0.21 * k], [0.62, 0.16 * k], [1, 0]),
        taper: s => 1 - s * s, color: ['secondary', 'primary', 'accent'], glow: 0.08,
      });
    }
    // The rear plates are forced up first; the finer rubble piles against their feet.
    for (let row = 0; row < 3; ++row) {
      const at = 0.07 + row * 0.058;
      const dur = 1.44 - at + row * 0.048;
      const half = peak * (row === 0 ? 0.54 : row === 1 ? 0.32 : 0.15);
      const base = 0.77 * half - row * 0.062 * k;
      fx.shape(pressureRow, {
        name: row === 0 ? 'plates' : row === 1 ? 'rubble' : 'grit', at, dur,
        size: [width * (0.95 + row * 0.035) * 1.08, half * 1.32], pos: [0, base],
        color: row === 1 ? 'accent' : 'primary', color2: row === 2 ? 'primary' : 'secondary',
        color3: row === 0 ? 'accent' : 'core', glow: 0.035,
        p: {
          salt: salt + row * 3.7, cells: Math.round(blocks * (1 + 0.54 * row)), lean,
          lift: u => Math.min(1.04, u * dur / rise),
          loss: u => Math.max(0, (u - 0.59) / 0.41),
        },
      });
    }
    const speed = launch * k * (fx.reduced ? 0.6 : 1);
    fx.sprites({
      name: 'splinters', sprite: 'shard', at: 0.1 + 0.32 * rise, emit: rise * 0.61, count: chips * fx.intensity,
      from: { shape: 'line', from: [-0.61 * width, 0.37 * peak], to: [0.61 * width, 0.37 * peak] },
      life: [0.37, 0.68], dir: Math.PI / 2, spread: 1.06, speed: [0.7 * speed, speed],
      gravity: 8.4 * k, drag: 0.66, size: [0.044 * k, 0.096 * k], aspect: [1.05, 1.9],
      sizeOver: keys([0, 0.32], [0.14, 1], [0.58, 0.88], [1, 0]),
      color: ['core', 'accent', 'primary'], glow: 0.24,
    });
    fx.feel({ shake: 0.11 });
    fx.sound('hit', { at: 0.065, pitch: 0.7 });
    fx.sound('sparkle', { at: 0.12 + 0.44 * rise, pitch: 1.25, volume: 0.38 });
  },
});
