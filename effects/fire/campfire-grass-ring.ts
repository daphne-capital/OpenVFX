import { defineEffect, keys } from '../../core/index.ts';
import { scorch } from '../../shapes/matter.ts';
import { burntSward, hearthFlame, hearthWood, singedTufts } from '../../shapes/campfire-grass-ring.ts';

export default defineEffect({
  id: 'fire.campfire-grass-ring',
  title: 'Burnt grass around a campfire',
  category: 'fire',
  use: 'Place at a campsite to surround the fire with a ragged circle of blackened turf and singed grass.',
  find: {
    en: ['burnt grass circle around campfire', 'scorched grass ring', 'charred turf', 'campfire burn mark', 'singed grass', 'fire pit'],
    zh: ['篝火周围烧焦的草圈', '焦黑草地', '篝火烧痕', '营火余烬'],
  },
  events: ['fire.burn'],
  timing: 'sustained', duration: 2, release: 0.7,
  extent: 2.25, extentMax: 3.05,
  kind: 'rings', objects: ['logs', 'grass'], elemental: true,
  params: {
    radius: { default: 1.5, min: 1.1, max: 2, about: 'Distance from the fire to the burnt grass roots.' },
    band: { default: 0.29, min: 0.17, max: 0.4, about: 'Thickness of the ash band relative to the patch.' },
    roughness: { default: 0.95, min: 0.32, max: 1.24, about: 'How deeply the fire cuts into the edge of the turf.' },
    tufts: { default: 31, min: 19, max: 55, about: 'Number of clumps along the burn line.' },
    blade: { default: 0.19, min: 0.095, max: 0.215, about: 'Length of the surviving grass tips relative to the patch.' },
    flameSize: { default: 0.64, min: 0.36, max: 0.86, about: 'Half-height of the central flame in units.' },
    flicker: { default: 0.8, min: 0.18, max: 1.3, about: 'Sideways bend of the tongues of flame.' },
    sparks: { default: 8, min: 2, max: 18, about: 'Embers lifting from the logs each second.' },
  },
  variants: {
    abandoned: {
      about: 'Leave just the blackened footprint of a cold campsite.',
      parts: { flame: { off: true }, sparks: { off: true }, coals: { off: true }, logs: { off: true } },
      saturation: 0.17, params: { band: 0.38, tufts: 26 }, volume: 0,
    },
    bonfire: {
      about: 'A tall fire showers a broad patch of stubble with sparks.',
      colors: ['#fa8024', '#9c3318', '#ffce55'], params: { flameSize: 0.86, sparks: 17, radius: 1.86, blade: 0.105, band: 0.37 },
    },
    kindling: { about: 'A little cooking fire burns in a narrow gap in long grass.', params: { radius: 1.11, flameSize: 0.39, tufts: 30, blade: 0.21, sparks: 3, band: 0.19 } },
  },
  build(fx) {
    const { radius, band, roughness, tufts, blade, flameSize, flicker, sparks } = fx.p as Record<
      'radius' | 'band' | 'roughness' | 'tufts' | 'blade' | 'flameSize' | 'flicker' | 'sparks', number>;
    const k = Math.sqrt(fx.intensity);
    const seed = fx.rand.range(0.2, 8);
    const phase = fx.rand.angle();
    const size = radius * k / 0.685;
    const close = { size: keys([0, 1], [0.28, 0.96], [0.84, 0]) };
    const edge = { seed, rough: roughness };
    const tint = fx.recoloured('ash') ? 1 : 0;
    fx.shape(burntSward, {
      name: 'ash', space: 'ground', size, close, color: 'primary', color2: 'secondary', color3: 'accent',
      p: { ...edge, band, tint, warmth: u => 0.76 + 0.21 * Math.sin(phase + 4 * Math.PI * u) },
    });
    fx.shape(singedTufts, {
      name: 'grass', space: 'ground', size, close, color: 'primary', color2: 'secondary', color3: 'accent',
      p: { ...edge, tufts: Math.round(tufts), blade },
    });
    const log = radius * 0.38 * k;
    fx.shape(scorch, {
      name: 'coals', space: 'ground', size: log * 1.44, color: 'secondary', color2: 'primary', color3: 'accent',
      p: { heat: u => 0.59 + 0.18 * Math.sin(phase + 6 * Math.PI * u) },
      close: { size: keys([0, 1], [0.65, 0]) },
    });
    const skew = fx.rand.range(-0.13, 0.13);
    for (const angle of [0.55, -0.51]) {
      fx.shape(hearthWood, {
        name: 'logs', space: 'ground', size: [log, log * 0.24], rot: angle + skew,
        color: 'primary', color2: 'secondary', color3: 'accent', p: { grain: phase + angle },
        close: { size: keys([0, 1], [0.58, 0]) },
      });
    }
    const h = flameSize * k;
    for (const side of [-1, 1, 0]) {
      const height = h * (side === 0 ? 1 : side < 0 ? 0.55 : 0.68);
      fx.shape(hearthFlame, {
        name: 'flame', size: [height * 0.88, height], pos: [side * h * 0.34, height * 0.72],
        color: 'core', color2: 'primary', color3: 'secondary', glow: 0.48,
        p: { width: 0.55, sway: fx.reduced ? 0.1 : flicker, speed: fx.reduced ? 0.5 : 1.5 + side * 0.5 },
        close: { size: keys([0, 1], [0.36, 0]) },
      });
    }
    fx.sprites({
      name: 'sparks', sprite: 'spark', rate: sparks * fx.intensity, life: [0.52, 1],
      from: { shape: 'disc', r: h * 0.39 }, speed: [0.22, 0.83], gravity: -2.6 * h, drag: 0.68,
      size: [0.036 * k, 0.064 * k], aspect: [1.2, 2.1], sizeOver: keys([0, 0.45], [0.3, 1], [1, 0]),
      color: ['core', 'accent', 'primary'], glow: 0.9, close: { size: keys([0, 1], [0.32, 0]) },
    });
    fx.sound('fire', { loop: true, volume: 0.32 });
  },
});
