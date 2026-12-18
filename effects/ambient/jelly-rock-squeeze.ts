import { defineEffect } from '../../core/index.ts';
import { heldBoulder, jellyGrip, jellyMantle } from '../../shapes/jelly-rock-squeeze.ts';

function smooth(u: number) {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
}

export default defineEffect({
  id: 'ambient.jelly-rock-squeeze',
  title: 'Jelly creature squeezing a rock',
  category: 'ambient',
  use: 'Place at the centre of a slime attack to show a translucent creature clutch a boulder until it cracks.',
  find: {
    en: ['translucent creature squeezing rock', 'slime hugging a stone', 'gelatinous monster crushing boulder', 'jelly arms gripping rock'],
    zh: ['半透明生物挤压岩石', '史莱姆抱紧石头', '果冻怪捏碎岩石', '透明触手抓石头'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.8,
  extent: 1.85,
  extentMax: 2.3,
  kind: 'figure',
  objects: ['rock', 'mantle', 'arms'],
  params: {
    radius: { default: 1.72, min: 1.24, max: 2.04, about: 'Overall reach of the creature and its grip.' },
    rock: { default: 1, min: 0.78, max: 1.13, about: 'Size of the stone cradled between the arms.' },
    breadth: { default: 1, min: 0.83, max: 1.16, about: 'Width of the soft bell above the stone.' },
    eyes: { default: 1, min: 0.78, max: 1.28, about: 'Size of the eyes that squint under strain.' },
    thickness: { default: 1, min: 0.79, max: 1.24, about: 'Thickness of the curling arms and fingertips.' },
    pressure: { default: 0.96, min: 0.65, max: 1.08, about: 'How tightly the arms pull in and squash the bell.' },
    clutch: { default: 0.43, min: 0.32, max: 0.53, about: 'Fraction of the play before the grip reaches full pressure.' },
    chips: { default: 6, min: 2, max: 12, about: 'Stone chips ejected from each side at contact.' },
  },
  variants: {
    tidePool: { about: 'A wide sea jelly hugs a small pebble in the shallows.', colors: ['#2cdbd5', '#193974', '#77fdeb'], params: { rock: 0.79, breadth: 1.15, eyes: 1.24, chips: 3 } },
    crusher: { about: 'A thick purple brute grinds a large boulder in a single hard squeeze.', colors: ['#bd73f5', '#492869', '#ffb958'], params: { rock: 1.12, pressure: 1.08, thickness: 1.22, chips: 12, clutch: 0.33 } },
    hatchling: { about: 'A small bright green hatchling makes a slow, gentle grab.', scale: 0.72, speed: 0.82, colors: ['#8dd932', '#24554a', '#f1fc87'], params: { breadth: 0.86, eyes: 1.27, pressure: 0.71, clutch: 0.52, chips: 2 } },
  },
  build(fx) {
    const { radius, rock, breadth, eyes, thickness, pressure, clutch, chips } = fx.p as Record<
      'radius' | 'rock' | 'breadth' | 'eyes' | 'thickness' | 'pressure' | 'clutch' | 'chips', number>;
    const reach = radius * Math.sqrt(fx.intensity);
    const tilt = fx.rand.range(-0.092, 0.092);
    const cut = fx.rand.range(-0.13, 0.13);
    const size = (u: number) => reach * (1 - (1 - Math.min(1, u / 0.17)) ** 3) * (1 - smooth((u - 0.73) / 0.21));
    const grip = (u: number) => pressure * smooth((u - 0.16) / (clutch - 0.16)) * (1 - smooth((u - 0.62) / 0.2));
    fx.shape(jellyMantle, { name: 'mantle', dur: 1.8, size, color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
      p: { grip, breadth, eyes, tilt, clarity: 0.51 } });
    fx.shape(heldBoulder, { name: 'rock', dur: 1.8, size, color: 'secondary', color2: 'accent', color3: 'core', glow: 0,
      p: { grip, rock, cut } });
    fx.shape(jellyGrip, { name: 'arms', dur: 1.8, size, color: 'primary', color2: 'accent', color3: 'core', glow: 0,
      p: { grip, rock, thickness, clarity: 0.58 } });
    const at = 1.8 * clutch;
    for (const side of [-1, 1]) {
      fx.sprites({ name: 'chips', at, sprite: 'shard', count: chips * fx.intensity, emit: 0.08,
        from: { shape: 'point', at: [side * reach * rock * 0.54, -0.12 * reach] },
        dir: side > 0 ? 0.55 : Math.PI - 0.55, spread: 0.8, speed: [reach * 1.06, reach * 1.64],
        gravity: 3.2 * reach, drag: 1.7, life: [0.3, 0.5], size: [0.037 * reach, 0.066 * reach],
        sizeOver: u => 1 - u * u, color: ['core', 'accent', 'secondary'], glow: 0.16 });
    }
    fx.sound('hit', { at, volume: 0.53, pitch: 0.78 });
    fx.feel({ at, shake: 0.07 * pressure });
  },
});
