import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import { kilnBowl, kilnFracture } from '../../shapes/molten-bowl.ts';

export default defineEffect({
  id: 'fire.molten-bowl',
  title: 'Molten cracks on a bowl',
  category: 'fire',
  use: 'Centre on a ceramic offering bowl as heat splits the glaze and sparks rise from the rim.',
  find: {
    en: ['molten orange cracks on bowl', 'glowing pottery cracks', 'lava bowl', 'ceramic heat fracture', 'ember veins in a crucible'],
    zh: ['碗上的橙色熔岩裂纹', '陶碗发光裂缝', '熔岩碗', '瓷器热裂', '坩埚火花'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.65,
  extent: 1.65,
  extentMax: 2.3,
  kind: 'glow',
  objects: ['bowl'],
  elemental: true,
  params: {
    radius: { default: 1.5, min: 0.9, max: 2, about: 'Half-width of the vessel and its pattern of seams.' },
    depth: { default: 1, min: 0.72, max: 1.22, about: 'Height of the curved sides from shallow dish to deep bowl.' },
    cells: { default: 2.8, min: 1.8, max: 4.5, about: 'More cells break the glaze into smaller pieces.' },
    thickness: { default: 0.022, min: 0.012, max: 0.04, about: 'Width of molten material between the ceramic pieces.' },
    spreadTime: { default: 0.48, min: 0.22, max: 0.87, about: 'Seconds for heat to travel from the lip to the foot.' },
    sparks: { default: 15, min: 4, max: 34, about: 'How many hot flecks escape from the mouth.' },
    glaze: { default: 1, min: 0.3, max: 1.8, about: 'Strength of the vertical reflections on the fired glaze.' },
  },
  variants: {
    magma: {
      about: 'Thick orange lava fills broad gaps in a black volcanic bowl.',
      colors: ['#ff790b', '#602539', '#ffae40', '#fff3aa'], params: { thickness: 0.037, cells: 2.1, sparks: 30 },
    },
    frost: {
      about: 'A tall porcelain cup splinters slowly into fine blue ice crystals.',
      colors: ['#49dcff', '#475997', '#b5ecff'], params: { depth: 1.2, spreadTime: 0.8, cells: 4.2, thickness: 0.014 },
    },
    goldRepair: {
      about: 'Fine gold seams seal a shallow lacquer dish without flying sparks.',
      colors: ['#ffbd35', '#582d54', '#e69534'], params: { depth: 0.74, glaze: 1.7, thickness: 0.015 },
      parts: { sparks: { off: true } }, speed: 0.78,
    },
  },
  build(fx) {
    const { radius, depth, cells, thickness, spreadTime, sparks, glaze } = fx.p as Record<
      'radius' | 'depth' | 'cells' | 'thickness' | 'spreadTime' | 'sparks' | 'glaze', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const opening = (u: number) => 1.03 * Math.min(1, u * 1.65 / spreadTime);
    const size = (u: number) => r * ease.outCubic(Math.min(1, u / 0.16)) * ease.smooth(Math.min(1, Math.max(0, (0.97 - u) / 0.29)));
    const height = (u: number) => size(u) * depth;
    const heat = keys([0, 0.32], [0.2, 1], [0.44, 0.8], [0.53, 1], [0.73, 0.67], [1, 0.05]);
    const tint = fx.look.element !== null || fx.recoloured('cracks');
    fx.shape(kilnBowl, {
      name: 'bowl', size: [size, height], color: 'secondary', color2: 'primary', color3: 'accent',
      p: { heat, glaze }, glow: 0,
    });
    fx.shape(kilnFracture, {
      name: 'cracks', size: [size, height], color: tint ? 'primary' : 'gold', color2: tint ? 'secondary' : 'bad', color3: 'core',
      p: { cells, opening, heat, thickness, roughness: 0.055 }, glow: 0.46,
    });
    const y = r * depth * 0.29;
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: 0.2, count: sparks * fx.intensity, emit: 0.67,
      from: { shape: 'line', from: [-0.58 * r, y], to: [0.58 * r, y] },
      dir: Math.PI / 2, spread: 0.88, speed: [0.82 * r, 1.8 * r], gravity: -0.85 * r, drag: 1.8,
      life: [0.22, 0.52], size: [0.033 * r, 0.059 * r], aspect: [1.1, 2.4], sizeOver: fall(0.2),
      color: ['core', fx.look.element || fx.recoloured('sparks') ? 'primary' : 'gold', 'accent'], glow: 0.82,
    });
    fx.sound('hit', { at: 0.13, pitch: 1.28, volume: 0.5 });
    fx.feel({ shake: 0.07 });
  },
});
