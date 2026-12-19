import { defineEffect, ease, keys } from '../../core/index.ts';
import { enamelScrape } from '../../shapes/enamel-scrape.ts';

export default defineEffect({
  id: 'impact.red-paint-scrape',
  title: 'Red paint scraped to dark primer',
  category: 'impact',
  use: 'Place on a painted surface where a glancing blow strips red enamel and exposes the dark coat underneath.',
  find: {
    en: ['dark coat showing through red', 'red paint scrape', 'scratched enamel', 'chipped red paint', 'exposed dark primer', 'paint flakes', 'undercoat showing through'],
    zh: ['红漆下露出深色底漆', '红漆刮痕', '漆面剥落', '露底漆', '掉漆碎片'],
  },
  events: ['hit.light', 'bullet.impact'],
  timing: 'once', duration: 1.35, extent: 1.75, extentMax: 2.4,
  kind: 'sweep', objects: ['enamel'],
  params: {
    radius: { default: 1.52, min: 1.05, max: 1.95, about: 'Half-size of the painted patch in units.' },
    breadth: { default: 0.19, min: 0.085, max: 0.27, about: 'Half-width of the exposed coat relative to the patch.' },
    tooth: { default: 1, min: 0.38, max: 1.65, about: 'How deeply the torn edge bites into the paint.' },
    bevel: { default: 0.023, min: 0.012, max: 0.045, about: 'Thickness of the bright fractured lip around the gouge.' },
    depth: { default: 0.2, min: 0.09, max: 0.48, about: 'Light reaching the exposed lower coat.' },
    travel: { default: 0.35, min: 0.2, max: 0.55, about: 'Seconds for the scrape to cross the enamel.' },
    flakes: { default: 18, min: 8, max: 36, about: 'Number of enamel flakes broken loose along the cut.' },
    throwSpeed: { default: 2.5, min: 1.4, max: 3.6, about: 'Top ejection speed of the flakes in units per second.' },
  },
  variants: {
    hairline: { about: 'A fast, narrow key scratch through glossy paint.', params: { breadth: 0.085, tooth: 0.4, bevel: 0.012, flakes: 8, travel: 0.2 } },
    stripped: { about: 'A slow deep gouge that tears off large patches of brittle lacquer.', params: { breadth: 0.27, tooth: 1.55, bevel: 0.04, depth: 0.1, travel: 0.53, flakes: 34 } },
    marine: { about: 'A chipped turquoise finish with a coppery exposed edge for salt-worn hulls.', colors: ['#13c3ae', '#243751', '#ffa457'], params: { bevel: 0.038, breadth: 0.145, throwSpeed: 1.6 } },
  },
  build(fx) {
    const { radius, breadth, tooth, bevel, depth, travel, flakes, throwSpeed } = fx.p as Record<
      'radius' | 'breadth' | 'tooth' | 'bevel' | 'depth' | 'travel' | 'flakes' | 'throwSpeed', number>;
    const k = Math.sqrt(fx.intensity);
    const angle = 0.19 + 0.12 * Math.sin(fx.rand.angle());
    const size = keys([0, 0], [0.09, radius * k], [0.7, radius * k], [0.97, 0]);
    const wipe = keys([0, -1.1], [0.68, -1.1], [0.89, 1.1]);
    const cut = (u: number) => -0.87 + 1.8 * ease.out(Math.min(1, Math.max(0, (u * 1.35 - 0.09) / travel)));
    const layers = { dur: 1.35, size, rot: angle, glow: 0 };
    const coat = fx.recoloured('enamel') ? 'primary' : 'bad';
    fx.shape(enamelScrape, {
      ...layers, name: 'enamel', color: coat, color2: 'secondary', color3: 'accent',
      p: { pass: 0, wipe, bands: fx.recoloured('enamel') ? 0.92 : 0 },
    });
    fx.shape(enamelScrape, {
      ...layers, name: 'primer', color: 'secondary', color2: 'accent', color3: 'core',
      p: { pass: 1, cut, breadth, tooth, depth, edge: bevel, wipe },
    });
    // A fresh group breaks away at each contact along the moving tool edge.
    for (let i = 0; i < 5; i++) {
      const f = (i + 0.5) / 5;
      const x = (f * 1.24 - 0.62) * radius * k;
      const y = ((i % 2 ? -1 : 1) * breadth * 0.65 + 0.08 * (f - 0.5)) * radius * k;
      const at = 0.09 + travel * (1 - Math.sqrt(1 - (f * 1.24 + 0.25) / 1.8));
      fx.sprites({
        name: 'flakes', at, emit: 0.055, sprite: 'shard', count: flakes * fx.intensity / 5,
        from: { shape: 'point', at: [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)] },
        dir: angle + (i % 2 ? -1.14 : 1.38), spread: 1.2, speed: [throwSpeed * 0.76, throwSpeed * 1.35],
        gravity: 4.6, drag: 1.75, life: [0.34, 0.54], spin: [-10, 10], size: [0.055, 0.105], aspect: [1.1, 1.75],
        sizeOver: keys([0, 0.6], [0.16, 1], [0.6, 0.91], [1, 0]), color: ['accent', fx.recoloured('flakes') ? 'primary' : 'bad', 'secondary'], glow: 0,
      });
    }
    fx.sound('hit', { at: 0.09, volume: 0.42 });
    fx.feel({ shake: 0.045 });
  },
});
