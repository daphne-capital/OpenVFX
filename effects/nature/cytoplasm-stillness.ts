import { defineEffect, ease, TAU } from '../../core/index.ts';
import { cellCurrent, cellMembrane, cellNucleus } from '../../shapes/cytoplasm-stillness.ts';

export default defineEffect({
  id: 'nature.cytoplasm-stillness',
  title: 'Cytoplasm comes to rest',
  category: 'nature',
  use: 'Centre on a microscopic cell entering dormancy to show its granules streaming, slowing and stopping inside the intact membrane.',
  find: {
    en: ['cytoplasm flow fades to stillness', 'cytoplasmic streaming stops', 'cell dormancy', 'granules slowing inside a cell', 'cyclosis slows to a halt'],
    zh: ['细胞质流动逐渐静止', '胞质环流停止', '细胞休眠', '胞内颗粒减速'],
  },
  events: ['death.enemy'],
  timing: 'once', duration: 3.6, extent: 1.65, extentMax: 2.15,
  kind: 'grains', objects: ['membrane', 'nucleus'], elemental: true,
  params: {
    radius: { default: 1.55, min: 1.05, max: 2.05, about: 'Half-width of the cell drawing in units.' },
    depth: { default: 0.81, min: 0.61, max: 1, about: 'Height relative to the width of the cell.' },
    lobes: { default: 1, min: 0.4, max: 1.3, about: 'How far the membrane bulges between its folds.' },
    rim: { default: 0.052, min: 0.032, max: 0.075, about: 'Thickness of the outer membrane relative to the drawing radius.' },
    nucleus: { default: 0.26, min: 0.18, max: 0.32, about: 'Size of the nucleus relative to the cell.' },
    count: { default: 26, min: 12, max: 39, about: 'Number of granules in the circulating current.' },
    grain: { default: 0.052, min: 0.038, max: 0.073, about: 'Radius of the larger granules relative to the cell.' },
    turns: { default: 0.89, min: 0.36, max: 1.45, about: 'Revolutions the faster granules travel before resting.' },
    settle: { default: 0.64, min: 0.4, max: 0.78, about: 'Fraction of the play before the last granule stops.' },
  },
  variants: {
    frost: { about: 'A round blue cell with a few large granules that stop quickly.', colors: ['#52dad9', '#173b82', '#b1edff'], params: { depth: 0.98, count: 14, grain: 0.072, settle: 0.42 } },
    pond: { about: 'A long green pond cell with dense streams circulating under a thick wall.', colors: ['#88db66', '#155452', '#ffe476'], params: { depth: 0.63, rim: 0.07, count: 37, turns: 1.32, grain: 0.044 } },
    spore: { about: 'A small amber spore with a large nucleus and a sluggish current.', colors: ['#ff9d54', '#722044', '#ffe590'], params: { radius: 1.13, nucleus: 0.32, turns: 0.42, lobes: 0.5, count: 18 } },
  },
  build(fx) {
    const { radius, depth, lobes, rim, nucleus, count, grain, turns, settle } = fx.p as Record<
      'radius' | 'depth' | 'lobes' | 'rim' | 'nucleus' | 'count' | 'grain' | 'turns' | 'settle', number>;
    const phase = fx.rand.next() * TAU;
    // The cell holds completely still before the whole illustration scales away as one piece.
    const frame = (u: number) => radius * (1 - ease.smooth(Math.min(1, Math.max(0, (u - 0.84) / 0.14))));
    fx.shape(cellMembrane, {
      name: 'membrane', size: [frame, u => frame(u) * depth], color: 'primary', color2: 'secondary', color3: 'accent',
      p: { phase, rim, lobes },
    });
    fx.shape(cellNucleus, {
      name: 'nucleus', pos: u => [-0.115 * frame(u), 0.04 * frame(u) * depth], rot: -0.38,
      size: [u => frame(u) * nucleus * 1.35, u => frame(u) * nucleus * depth * 0.91 * 1.35],
      color: 'accent', color2: 'secondary', color3: 'core', p: { phase },
    });

    // Interleave the two kinds so both cross every lane. Each batch draws up to eight
    // grains with their wakes, sharing the membrane's coordinates as the cell closes.
    const total = Math.round(count * Math.sqrt(fx.intensity));
    const spacing = Math.min(1, Math.sqrt(26 / total));
    const calm = fx.reduced ? 0.14 : 1;
    for (let base = 0; base < total; base += 16) {
      for (let j = 0; j < 2 && base + j < total; j++) {
        const vesicle = j === 1;
        fx.shape(cellCurrent, {
          name: vesicle ? 'vesicles' : 'granules', size: [frame, u => frame(u) * depth],
          color: vesicle ? 'accent' : 'primary', color2: vesicle ? 'secondary' : 'core', color3: 'primary',
          p: { first: base + j, total, phase, grain: grain * spacing, lobes, settle, sweep: turns * TAU * calm, calm, spacing, depth },
        });
      }
    }
    fx.sound('hit', { volume: 0.13, pitch: 0.62 });
  },
});
