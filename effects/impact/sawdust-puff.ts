import { defineEffect, fall, keys } from '../../core/index.ts';

export default defineEffect({
  id: 'impact.sawdust-puff',
  title: 'Sawdust puff',
  category: 'impact',
  use: 'Play at the cutting edge as a saw tooth or chisel bites into a board and throws up a tiny tuft of sawdust.',
  find: {
    en: ['tiny woodworking dust puffs', 'sawdust puff', 'wood dust', 'chisel chips', 'saw blade cutting wood', 'sanding dust'],
    zh: ['木工粉尘', '木屑飞溅', '锯木扬尘', '刨花', '打磨木粉'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 0.56,
  extent: 0.64,
  extentMax: 0.94,
  center: [0, 0.15],
  kind: 'vapour',
  objects: [],
  params: {
    count: { default: 16, min: 8, max: 30, about: 'How many loose grains spray out of the cut.' },
    radius: { default: 0.125, min: 0.085, max: 0.17, about: 'Radius of each billow of powder.' },
    speed: { default: 2.3, min: 1.55, max: 3.1, about: 'How fast the dust leaves the cutting edge.' },
    spread: { default: 1.1, min: 0.55, max: 1.42, about: 'How far the spray fans out to either side in radians.' },
    flakes: { default: 5, min: 2, max: 10, about: 'Number of larger wood flakes tumbling through the dust.' },
    grain: { default: 0.034, min: 0.024, max: 0.049, about: 'Width of the loose grains and splinters.' },
    hang: { default: 0.42, min: 0.29, max: 0.47, about: 'Seconds the finest powder hangs over the cut.' },
  },
  variants: {
    impact: {
      about: 'A tiny low puff of earth dust for a light impact on a dry surface.',
      colors: ['#c8a580', '#85624d', '#f4ddba'], scale: 0.82, speed: 1.3,
      params: { spread: 1.42, speed: 1.85, count: 11 }, parts: { flakes: { off: true } },
    },
    sanding: {
      about: 'A pale, slow veil of fine powder for sanding a board smooth.',
      colors: ['#f4d399', '#b5855c', '#fff1cd'], speed: 0.8,
      params: { speed: 1.6, radius: 0.16, grain: 0.024, hang: 0.47, count: 26 }, parts: { flakes: { off: true } },
    },
    gouge: {
      about: 'A tight fountain of coarse reddish chips for a deep cut into hardwood.',
      colors: ['#de8748', '#8c4031', '#ffc582'], params: { spread: 0.66, flakes: 10, grain: 0.047, radius: 0.09, speed: 2.85 },
    },
  },
  build(fx) {
    const { count, radius, speed, spread, flakes, grain, hang } = fx.p;
    const flat = fx.look.solid > 0;
    const r = radius / fx.look.chunk;
    const up = Math.PI / 2;
    const shadePowder = !fx.recoloured('powder');
    const shadeFlakes = !fx.recoloured('flakes');
    const swell = keys([0, 0.22], [0.18, 0.9], [0.43, 1.08], [0.75, 0.8], [1, 0]);

    // Two low shoulders part before the finer dust lifts through the gap.
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'powder', sprite: 'puff', count: 4 * fx.intensity, emit: 0.045,
        dir: up + side * spread, spread: 0.32, speed: [0.62 * speed, speed], drag: 6.4, gravity: 0.75,
        life: [0.55 * hang, 0.85 * hang], size: [0.75 * r, 1.2 * r], sizeOver: swell,
        color: shadePowder ? 'gold' : 'secondary', alpha: flat ? 0.85 : 0.8, alphaOver: fall(0.38), glow: 0,
        each(p) {
          if (shadePowder) p.rgb = [p.rgb[0] * 0.78, p.rgb[1] * 0.64, p.rgb[2] * 0.6];
        },
      });
    }
    fx.sprites({
      name: 'flour', sprite: 'puff', at: 0.026, emit: 0.045, count: 7 * fx.intensity,
      dir: up - 0.19, spread: spread * 0.7, speed: [0.4 * speed, 0.96 * speed], drag: 6, gravity: -0.58,
      life: [0.72 * hang, hang], size: [0.65 * r, 1.12 * r], sizeOver: swell,
      color: fx.recoloured('flour') ? 'primary' : ['core', 'gold', 'gold'], alpha: flat ? 0.95 : 0.74, alphaOver: fall(0.28), glow: 0,
    });
    fx.sprites({
      name: 'grains', sprite: 'mote', count: count * fx.intensity, emit: 0.055,
      dir: up, spread: spread * 1.2, speed: [0.85 * speed, 1.53 * speed], drag: 5.1, gravity: 3.6,
      life: [0.21, 0.43], size: [0.57 * grain, 1.1 * grain], sizeOver: fall(0.42),
      color: fx.recoloured('grains') ? 'accent' : ['core', 'gold'], glow: 0,
    });
    fx.sprites({
      name: 'flakes', sprite: 'shard', at: 0.018, count: flakes * fx.intensity, emit: 0.06,
      dir: up + 0.28, spread, speed: [1.14 * speed, 1.52 * speed], drag: 3.6, gravity: 8.6,
      life: [0.25, 0.39], size: [0.72 * grain, 1.08 * grain], aspect: [1.65, 2.55],
      rot: [-2, 2], spin: [-16, 16], sizeOver: keys([0, 0.28], [0.17, 0.9], [0.52, 1], [1, 0]),
      color: shadeFlakes ? 'gold' : 'accent', glow: 0,
      each(p) {
        if (shadeFlakes) p.rgb = [p.rgb[0] * 0.59, p.rgb[1] * 0.4, p.rgb[2] * 0.31];
      },
    });
    fx.sound('hit', { volume: 0.18 });
  },
});
