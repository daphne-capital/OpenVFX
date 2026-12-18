import { defineEffect, fall } from '../../core/index.ts';
import { gildedFiligree } from '../../shapes/gilded-filigree.ts';

export default defineEffect({
  id: 'ambient.gilded-filigree-decay',
  title: 'Corroding gold leaf filigree',
  category: 'ambient',
  use: 'Place over an ornate lock or seal as tarnish eats through its gilded scrollwork and the last flecks fall away.',
  find: {
    en: ['corroding gold leaf filigree pattern', 'tarnished gold scrollwork', 'peeling gilt ornament', 'oxidizing floral seal'],
    zh: ['金箔花纹腐蚀', '鎏金卷草纹剥落', '金色花饰氧化'],
  },
  events: ['shield.break'],
  timing: 'once',
  duration: 2.4,
  extent: 2.25,
  extentMax: 3.05,
  kind: 'peel',
  objects: [],
  params: {
    radius: { default: 2.1, min: 1.45, max: 2.85, about: 'Radius of the gilded pattern in units.' },
    petals: { default: 6, min: 4, max: 8, about: 'Number of paired scrolls around the rosette.' },
    width: { default: 1, min: 0.75, max: 1.42, about: 'Weight of the chased gold lines.' },
    curl: { default: 1, min: 0.75, max: 1.12, about: 'How far each scroll curls away from its stem.' },
    grain: { default: 12, min: 5, max: 23, about: 'Number of corrosion pits across a radius.' },
    onset: { default: 0.16, min: 0.05, max: 0.32, about: 'Share of the play before the corrosion advances.' },
    flakes: { default: 28, min: 10, max: 52, about: 'Number of loose foil chips shed by the seal.' },
    chipSize: { default: 0.059, min: 0.04, max: 0.085, about: 'Half-width of the loose chips.' },
  },
  variants: {
    quatrefoil: { about: 'Four heavy lobes with broad patches of tarnish for an old lock.', params: { petals: 4, width: 1.4, grain: 5, curl: 1.1 } },
    silverLace: { about: 'A fine eight-point silver inlay for a frost seal.', colors: ['#bad8ea', '#36536c', '#ecfcff'], params: { petals: 8, width: 0.81, grain: 20 }, speed: 0.8 },
    brittle: { about: 'A small fragile emblem that breaks quickly into large chips.', scale: 0.72, speed: 1.5, params: { onset: 0.06, flakes: 50, chipSize: 0.081, petals: 5 } },
  },
  build(fx) {
    const k = Math.sqrt(fx.intensity);
    const { radius, petals, width, curl, grain, onset, flakes, chipSize } = fx.p;
    const span = radius * k;
    const dur = 2.24;
    const wear = (u: number) => -0.12 + 1.24 * Math.max(0, (u - onset) / (1 - onset));
    const weight = width * (fx.look.theme.pixel > 0 ? 1 : 1.14 + 0.24 * fx.look.solid);
    for (const heart of [0, 1]) {
      fx.shape(gildedFiligree, {
        name: heart ? 'rosette' : 'scrolls', dur, size: span,
        color: heart ? 'secondary' : 'gold', color2: 'core', color3: heart ? 'gold' : 'secondary', glow: 0,
        p: { petals: Math.round(petals), width: weight, curl, grain, wear, heart },
      });
    }
    // The pierced centre breaks loose as the tarnish reaches the rosette.
    fx.sprites({
      name: 'flakes', sprite: 'shard', count: flakes * fx.intensity,
      at: dur * (onset + 0.34 * (1 - onset)), emit: 0.59,
      dir: 0, spread: Math.PI * 2,
      life: [0.31, 0.52], speed: [1.05 * span, 2.15 * span], gravity: 3.6 * k, drag: 1.8,
      size: [chipSize * 0.9, chipSize * 1.5], aspect: [1.1, 2.1], sizeOver: fall(0.48),
      rot: [-3.14, 3.14], color: ['core', 'gold', 'secondary'], glow: 0,
    });
    fx.sound('hit', { at: dur * onset });
  },
});
