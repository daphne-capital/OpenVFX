import { clamp01, defineEffect, keys } from '../../core/index.ts';
import { clearedPane, sootCrust } from '../../shapes/soot-shedding-glass.ts';

export default defineEffect({
  id: 'ambient.soot-shedding-glass',
  title: 'Soot falling off glass',
  category: 'ambient',
  use: 'Centre on a smoke-blackened window as the residue breaks loose and the clear glass catches the light.',
  find: {
    en: ['falling soot leaving clean glass', 'soot falling off glass', 'black dust crumbling off a window', 'clear a smoke stained pane', 'ash flakes off a visor'],
    zh: ['烟灰从玻璃上脱落', '积炭剥落露出干净玻璃', '窗户上的黑灰掉落', '清除玻璃上的烟渍'],
  },
  events: ['ui.confirm'],
  timing: 'once', duration: 2.4,
  extent: 2.26, extentMax: 3.16, center: [0, -0.38],
  kind: 'grains', objects: ['pane'],
  params: {
    radius: { default: 2.14, min: 1.55, max: 2.73, about: 'Half size of the glass and its soot deposit.' },
    height: { default: 0.69, min: 0.48, max: 0.84, about: 'Height of the pane in half-size units.' },
    clearing: { default: 1.32, min: 0.92, max: 1.53, about: 'Seconds for the coating to break away from top to bottom.' },
    roughness: { default: 0.12, min: 0.035, max: 0.19, about: 'Unevenness of the tracks where the soot lets go.' },
    count: { default: 6, min: 3, max: 10, about: 'Number of loose grains in each crumbling patch.' },
    flakeSize: { default: 0.074, min: 0.047, max: 0.105, about: 'Half width of the largest soot flakes in units.' },
    grain: { default: 12, min: 5, max: 21, about: 'Texture frequency of the soot crust across the glass.' },
    reflection: { default: 0.095, min: 0.046, max: 0.18, about: 'Width of the diagonal reflection on the clean glass.' },
  },
  variants: {
    furnaceDoor: {
      about: 'Thick flakes drop from a tall firebox window lit by the furnace.',
      params: { height: 0.83, grain: 6, flakeSize: 0.103, count: 9 }, parts: { pane: { colors: ['#ed913f', '#9a4534', '#ffdfa2'] } },
    },
    windscreen: {
      about: 'A broad windscreen clears quickly in a shower of powdered soot.',
      params: { radius: 2.67, height: 0.48, clearing: 0.94, grain: 20, flakeSize: 0.052, roughness: 0.055 },
    },
    spyglass: {
      about: 'A small lens sheds sparse clumps slowly under a broad reflection.',
      params: { radius: 1.58, height: 0.82, clearing: 1.52, roughness: 0.18, count: 3, reflection: 0.17 },
    },
  },
  build(fx) {
    const { radius, height, clearing, roughness, count, flakeSize, grain, reflection } = fx.p as Record<
      'radius' | 'height' | 'clearing' | 'roughness' | 'count' | 'flakeSize' | 'grain' | 'reflection', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const phase = fx.rand.range(0, 6.28);
    const calm = fx.reduced;
    const start = 0.13;
    const margin = 1.45 * roughness;
    const sweep = (u: number) => clamp01((u * fx.duration - start) / clearing);
    const open = keys([0, 1], [0.82, 1], [0.91, 0.73], [0.98, 0]);
    const size = (u: number) => r * open(u);
    fx.shape(clearedPane, {
      name: 'pane', dur: fx.duration, size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { height, band: reflection, shine: u => calm ? -0.32 : -0.96 + 1.41 * sweep(u) },
    });
    const tinted = fx.recoloured('soot');
    fx.shape(sootCrust, {
      name: 'soot', dur: fx.duration, size, material: 'smoke', color: 'accent',
      color2: tinted ? 'primary' : 'secondary', color3: tinted ? 'secondary' : 'dark', glow: 0,
      p: { height, grain, phase, rough: roughness, progress: u => (1 + 2 * margin) * sweep(u) - margin },
    });

    // Match each release to the same two waves as the crust. Only the free grains take wind and gravity.
    const columns = 7;
    const rows = 6;
    const carbon = fx.recoloured('flakes') ? 'primary' : 'dark';
    const weight = flakeSize * Math.sqrt(fx.intensity) * (fx.look.theme.pixel > 0 ? 0.78 : 1.5) / Math.sqrt(fx.look.chunk);
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        const x = 1.66 * ((col + fx.rand.range(0.31, 0.69)) / columns - 0.5);
        const depth = (row + fx.rand.range(0.23, 0.77)) / rows;
        const lanes = 0.61 * Math.sin(x * 6.4 + phase) + 0.39 * Math.sin(x * 15 - phase);
        const at = start + clearing * (depth + margin + roughness * lanes) / (1 + 2 * margin);
        const y = (1 - 2 * depth) * (height - 0.077);
        const fine = (row + col) % 3 === 0;
        const width = weight * (fine ? 0.63 : 1);
        fx.sprites({
          name: fine ? 'dust' : 'flakes', at, emit: 0.085, count: count * fx.intensity,
          from: { shape: 'box', w: 1.66 * r / columns, h: 0.1 * r, at: [x * r, y * r] },
          sprite: fine ? 'mote' : 'shard', life: [0.35, 0.62], speed: calm ? 0 : [0.06, 0.44],
          gravity: (calm ? 2.4 : 10.6) * (fine ? 0.61 : 1), drag: 1.25,
          rot: [-3, 3], spin: calm ? 0 : [-6, 6], size: [width * 0.5, width], aspect: [0.66, 1.45],
          sizeOver: u => 1 - u ** 4, alphaOver: u => 1 - u ** 4, glow: 0,
          material: 'smoke', color: fine ? ['secondary', 'accent'] : [carbon, carbon, 'secondary'],
        });
      }
    }
    fx.sound('sweep', { at: start + clearing * 0.15, volume: 0.26, pitch: 0.72 });
  },
});
