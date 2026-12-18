import { defineEffect, ease } from '../../core/index.ts';
import { turningRuneLeaf } from '../../shapes/turning-rune-leaf.ts';

function smooth(n: number) {
  const t = Math.max(0, Math.min(n, 1));
  return t * t * (3 - 2 * t);
}

function leaf(calm: boolean): Parameters<typeof defineEffect>[0]['build'] {
  return function build(fx) {
    const { radius, breadth, curl, tilt, turnTime, strokeSize, count } = fx.p as Record<'radius' | 'breadth' | 'curl' | 'tilt' | 'turnTime' | 'strokeSize' | 'count', number>;
    const reach = radius * Math.sqrt(fx.intensity);
    const turn = (u: number) => smooth((u - turnTime + 0.23) / 0.46);
    const size = (u: number) => reach * ease.outCubic(Math.min(1, u / 0.21)) * smooth((0.97 - u) / 0.21);
    const rot = (u: number) => tilt + (calm ? 0.038 : 0.34) * Math.sin(5.6 * u - 1.4);
    const face = (u: number) => Math.cos(calm ? 0.32 * turn(u) : 0.18 + 2.91 * turn(u));
    const charge = (u: number) => u * (calm ? 3.5 : 11);
    const p = { breadth, curl, face, strokeSize, charge };
    fx.shape(turningRuneLeaf, {
      name: 'leaf', size, rot, color: 'primary', color2: 'secondary', color3: 'accent',
      p, glow: 0,
    });
    fx.shape(turningRuneLeaf, {
      name: 'runes', size, rot, color: 'core', color2: 'accent', glow: 0.42,
      p: { ...p, signs: 1 },
    });
    fx.sprites({
      name: 'pollen', sprite: 'flare', count: count * fx.intensity, at: 0.18, emit: 1.17,
      from: { shape: 'disc', r: reach * 0.6 }, life: [0.32, 0.64],
      speed: calm ? 0.08 : [0.32, 0.82], gravity: -0.45, drag: 1.5,
      size: [0.09, 0.17], sizeOver: u => Math.sin(Math.PI * u),
      color: ['accent', 'core', 'primary'], glow: 0.72,
    });
    fx.sound('chime' as Parameters<typeof fx.sound>[0], { at: 0.13 });
  };
}

export default defineEffect({
  id: 'arcane.turning-rune-leaf',
  title: 'Glowing runes on a turning leaf',
  category: 'arcane',
  use: 'Play over a forest charm as it unlocks to reveal three luminous signs on both faces of a turning leaf.',
  find: {
    en: ['glowing runes on turning leaf', 'flipping enchanted leaf', 'forest charm', 'luminous glyphs on foliage'],
    zh: ['翻转的叶片上符文发光', '魔法树叶', '森林护符', '叶脉符印'],
  },
  events: ['spell.cast'],
  timing: 'once', duration: 2.25, extent: 1.84, extentMax: 3.1,
  kind: 'glow', objects: ['leaf'], elemental: true,
  params: {
    radius: { default: 1.68, min: 1.22, max: 2.18, about: 'Half the length of the leaf including its stem and pollen envelope.' },
    breadth: { default: 0.48, min: 0.34, max: 0.62, about: 'Width of the blade and its engraved signs.' },
    curl: { default: 0.12, min: -0.18, max: 0.23, about: 'How far the tip and stem curl away from the midrib.' },
    tilt: { default: -0.44, min: -1.1, max: 0.85, about: 'Angle of the resting leaf from upright in radians.' },
    turnTime: { default: 0.46, min: 0.33, max: 0.64, about: 'Fraction of the reveal when the leaf turns edge-on.' },
    strokeSize: { default: 0.029, min: 0.019, max: 0.041, about: 'Thickness of the glowing strokes cut into the blade.' },
    count: { default: 24, min: 8, max: 46, about: 'Number of luminous pollen grains shed during the turn.' },
  },
  variants: {
    spring: { about: 'A broad green blessing with a slow turn and abundant golden pollen.', colors: ['#80df63', '#155f43', '#ffd46a'], speed: 0.8, params: { breadth: 0.61, count: 42, turnTime: 0.61 } },
    frost: { about: 'A narrow upright silver-blue ward with sparse drifting lights.', colors: ['#58baff', '#253b90', '#97fff5'], params: { tilt: 0.1, breadth: 0.35, count: 10, curl: -0.15 } },
    ember: { about: 'A small, quick copper charm with bold strokes for a fire spell.', colors: ['#ff8545', '#932640', '#ffda50'], scale: 0.78, speed: 1.35, params: { strokeSize: 0.04, tilt: 0.76, turnTime: 0.35 } },
  },
  build: leaf(false),
  reduced: leaf(true),
});
