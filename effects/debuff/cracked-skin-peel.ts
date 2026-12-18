import { defineEffect, ease } from '../../core/index.ts';
import { peelingSkin, sheddingHand } from '../../shapes/cracked-skin-peel.ts';

export default defineEffect({
  id: 'debuff.cracked-skin-peel',
  title: 'Cracked skin peeling off',
  category: 'debuff',
  use: 'Place on a character’s hand as a dry skin curse takes hold, or hide the hand to shed skin over a sprite.',
  find: {
    en: ['cracked skin peeling off', 'dry skin flaking', 'shedding skin', 'split epidermis', 'chapped hand', 'skin peeling away'],
    zh: ['皮肤龟裂脱落', '干燥脱皮', '手背开裂', '蜕皮', '皮屑剥落'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.8, extent: 1.65, extentMax: 2.15,
  kind: 'peel', objects: ['hand'],
  params: {
    radius: { default: 1.44, min: 1.05, max: 1.8, about: 'Half-height of the hand and attached skin in effect units.' },
    spread: { default: 1, min: 0.52, max: 1.55, about: 'How far the fingers splay apart.' },
    patch: { default: 0.49, min: 0.36, max: 0.56, about: 'Area of dry skin as a fraction of the hand scale.' },
    cells: { default: 2.45, min: 1.7, max: 4.6, about: 'Number of fracture cells per patch radius.' },
    split: { default: 0.064, min: 0.027, max: 0.115, about: 'How far the cracks open between adjacent flakes.' },
    curl: { default: 0.29, min: 0.14, max: 0.48, about: 'Depth of the rolled edges showing the underside.' },
    period: { default: 1.25, min: 0.91, max: 1.39, about: 'Seconds for the crack front and peel to cross the patch.' },
    count: { default: 17, min: 6, max: 32, about: 'Number of dry flecks that break free.' },
    drift: { default: 1.1, min: 0.5, max: 1.7, about: 'Speed of flakes leaving the skin.' },
  },
  variants: {
    sunburn: { about: 'A slow broad peel with pale curls against sunburnt skin.', colors: ['#da805f', '#883549', '#ffd69c', '#fff1ca'], params: { cells: 2.2, period: 1.38, curl: 0.46, count: 8 } },
    frostbite: { about: 'Fine ice-blue cracks break into a quick shower of brittle flakes.', colors: ['#90bde8', '#423377', '#cbfaff'], params: { cells: 4.45, count: 30, drift: 1.6, period: 0.95, split: 0.1 } },
    molt: { about: 'A close green and gold molt for layering over a creature’s own hide.', colors: ['#85ac4c', '#264939', '#ffdc80'], objects: false, params: { patch: 0.56, split: 0.04, cells: 2.55, drift: 0.6 } },
  },
  build(fx) {
    const { radius, spread, patch, cells, split, curl, period, count, drift } = fx.p as Record<
      'radius' | 'spread' | 'patch' | 'cells' | 'split' | 'curl' | 'period' | 'count' | 'drift', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const seed = fx.rand.range(1, 23);
    const angle = fx.rand.range(-0.13, 0.13);
    const scale = (t: number) => r * (0.74 + 0.26 * ease.outCubic(Math.min(t / 0.21, 1)))
      * (1 - ease.smooth(Math.max(0, Math.min(1, (t - period * 0.9) / 0.42))));
    fx.shape(sheddingHand, {
      name: 'hand', dur: fx.duration, size: u => scale(u * fx.duration), rot: angle,
      color: 'primary', color2: 'secondary', color3: 'accent', p: { spread }, glow: 0,
    });
    const skin = {
      dur: period, size: (u: number) => patch * scale(u * period), rot: angle,
      pos: (u: number): [number, number] => [0, -0.14 * scale(u * period)], glow: 0,
    };
    const film = { cells, split, curl, seed, age: (u: number) => 1.34 * u };
    fx.shape(peelingSkin, { ...skin, name: 'scales', color: 'accent', color2: 'primary', color3: 'core', p: film });
    fx.shape(peelingSkin, { ...skin, name: 'curls', color: 'accent', color2: 'secondary', color3: 'core', p: { ...film, underside: 1 } });

    const motion = fx.reduced ? 0.35 : 1;
    fx.sprites({
      name: 'flakes', sprite: 'shard', at: period * 0.38, emit: period * 0.45,
      count: count * fx.intensity, life: [0.28, 0.54],
      from: { shape: 'disc', r: patch * r * 0.54, at: [0, -0.14 * r] },
      speed: [1.05 * drift * motion, 1.85 * drift * motion], drag: 1.2, gravity: 3.9 * motion,
      size: [0.034 * r, 0.063 * r], aspect: [1.15, 1.65], rot: [-3, 3], spin: [-8 * motion, 8 * motion],
      sizeOver: u => Math.min(1, 7 * u) * (1 - ease.in(u)), color: ['core', 'accent', 'primary'], glow: 0,
    });
    fx.sound('hit', { at: period * 0.16, volume: 0.17, pitch: 1.64 });
    fx.sound('whoosh', { at: period * 0.43, volume: 0.12, pitch: 1.58 });
  },
});
