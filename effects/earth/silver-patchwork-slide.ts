import { defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { patchwork, scuffedSand } from '../../shapes/silver-patchwork-slide.ts';

function smooth(x: number) {
  return ease.smooth(Math.max(0, Math.min(1, x)));
}

function slide(calm: boolean) {
  return function build(fx: Fx) {
    const { radius, travel, size, panels, curl, glide, count, grain, throwSpeed } = fx.p as Record<
      'radius' | 'travel' | 'size' | 'panels' | 'curl' | 'glide' | 'count' | 'grain' | 'throwSpeed', number>;
    const span = radius * Math.sqrt(fx.intensity);
    const phase = fx.rand.range(0, Math.PI * 2);
    const reach = travel * (calm ? 0.28 : 1);
    const progress = (u: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, (u - 0.045) / glide)), 1.65);
    const x = (u: number) => reach * (2 * progress(u) - 1);
    const y = (u: number) => 0.038 * Math.sin(x(u) * 4 + phase);
    const front = (u: number) => x(u) + size * 0.7;
    const reveal = (u: number) => smooth(u / 0.088) * (1 - smooth((u - 0.72) / 0.17));
    const bed = (u: number) => span * (1 - smooth((u - 0.87) / 0.096));
    const imprint = { start: -reach - 0.58 * size, front, track: size * 0.445, grain, phase,
      erosion: (u: number) => 0.9 * (1 - smooth(u / 0.075)) + 1.12 * smooth((u - 0.68) / 0.285) };
    fx.shape(scuffedSand, {
      name: 'sand', space: 'ground', dur: fx.duration, size: bed, glow: 0,
      color: fx.recoloured('sand') ? 'primary' : 'gold', color2: 'accent', p: imprint,
    });
    fx.shape(scuffedSand, {
      name: 'furrow', space: 'ground', dur: fx.duration, size: bed, glow: 0,
      color: fx.recoloured('furrow') ? 'secondary' : 'gold', color2: 'secondary', p: { ...imprint, layer: 1 },
    });
    fx.shape(scuffedSand, {
      name: 'ridges', space: 'ground', dur: fx.duration, size: bed, glow: 0,
      color: fx.recoloured('ridges') ? 'accent' : 'gold', color2: 'core', p: { ...imprint, layer: 2 },
    });
    // Loose sand leaves the lip in short bursts, following the deceleration of the sheet.
    for (let i = 0; i < 10; i++) {
      const t = 0.055 + glide * (i + 0.2) / 10;
      const side = i % 2 ? 1 : -1;
      const v = span * throwSpeed * (calm ? 0.33 : 1) * (1 - 0.045 * i);
      fx.sprites({
        name: 'grains', space: 'ground', at: t * fx.duration, sprite: 'mote', count: count * fx.intensity / 10,
        from: { shape: 'disc', at: [span * (front(t) + side * size * 0.08), span * (y(t) + side * size * 0.36)], r: span * size * 0.13 },
        life: [0.19, 0.38], dir: side * 1.84, spread: 1.18, speed: [0.45 * v, v], gravity: span * 1.9, drag: 3,
        size: [0.017 * span, 0.041 * span], sizeOver: u => (1 - u * u),
        color: fx.recoloured('grains') ? ['primary', 'accent', 'secondary'] : 'gold', glow: 0,
      });
    }
    fx.shape(patchwork, {
      name: 'patchwork', space: 'ground', dur: fx.duration, size: u => span * size * reveal(u),
      pos: u => [span * x(u), span * y(u)], color: 'primary', color2: 'secondary',
      color3: fx.recoloured('patchwork') ? 'accent' : 'core', glow: 0,
      p: { panels: Math.round(panels), neutral: fx.recoloured('patchwork') ? 0 : 0.87,
        curl: u => curl * (calm ? 0.23 : 1) * (1 - 0.87 * progress(u)),
        phase: u => phase + progress(u) * (calm ? 1 : 12), sheen: u => -1.05 + progress(u) * 2.24 },
    });
    fx.sound('whoosh', { at: 0.055, volume: 0.43 });
    fx.sound('hit', { at: fx.duration * (glide + 0.045), volume: 0.18 });
  };
}

export default defineEffect({
  id: 'earth.silver-patchwork-slide',
  title: 'Silver patchwork sliding on sand',
  category: 'earth',
  use: 'Place at the midpoint of a skid to send a stitched silver sheet across sand, throwing grains off its corners and pressing a striped track.',
  find: {
    en: ['silver patchwork sliding on sand', 'stitched metal quilt skid', 'silver panels skimming a dune', 'patchwork sheet dragging through sand', 'metallic fabric sand trail'],
    zh: ['银色拼布在沙地上滑行', '拼接金属片滑过沙丘', '银色拼缝布扬沙', '金属布滑行沙痕'],
  },
  events: ['dash'],
  timing: 'once', duration: 1.6, extent: 2.48, extentMax: 3.3,
  kind: 'sweep', objects: ['patchwork'],
  params: {
    radius: { default: 2.45, min: 1.65, max: 3.2, about: 'Half-size of the sandy patch in world units.' },
    travel: { default: 0.41, min: 0.24, max: 0.5, about: 'Distance from the midpoint to either end of the slide in patch radii.' },
    size: { default: 0.42, min: 0.31, max: 0.54, about: 'Size of the stitched sheet and its imprint relative to the sand.' },
    panels: { default: 3, min: 2, max: 5, about: 'Number of metal panels across the two outer rows.' },
    curl: { default: 0.16, min: 0.035, max: 0.24, about: 'Lift of the loose trailing edge as it catches air.' },
    glide: { default: 0.62, min: 0.4, max: 0.69, about: 'Fraction of the play spent sliding before the sheet settles.' },
    count: { default: 90, min: 40, max: 150, about: 'Total number of grains shed from the leading corners.' },
    grain: { default: 35, min: 18, max: 55, about: 'Sand texture grains per radius, from coarse gravel to fine sand.' },
    throwSpeed: { default: 1.47, min: 0.7, max: 2.1, about: 'Speed of loose sand thrown sideways in patch radii per second.' },
  },
  variants: {
    foil: { about: 'A small curled foil scrap skitters quickly over fine sand.', speed: 1.28, params: { size: 0.32, panels: 2, curl: 0.24, glide: 0.46, count: 48, grain: 50 } },
    chainMail: { about: 'A wide heavy mesh of steel plates drags a deep track through coarse sand.', speed: 0.8, params: { size: 0.53, panels: 5, curl: 0.04, travel: 0.32, grain: 21, count: 142 }, parts: { patchwork: { colors: ['#92a5b6', '#334559', '#d2e0eb', '#edf7ff'] } } },
    copper: { about: 'A copper patchwork runner throws a high spray of black volcanic grit.', colors: ['#494051', '#231c28', '#97828d', '#ffe1bd'], parts: { patchwork: { colors: ['#cf7237', '#7c2e26', '#f59146', '#ffe4ab'] } }, params: { throwSpeed: 2.05, travel: 0.48, count: 130 } },
  },
  build: slide(false),
  reduced: slide(true),
});
