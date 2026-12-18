import { defineEffect, ease, fall } from '../../core/index.ts';
import { fingerIce } from '../../shapes/finger-ice.ts';

export default defineEffect({
  id: 'ice.finger-frost',
  title: 'Ice spreading across fingers',
  category: 'ice',
  use: 'Center on an open hand when a freezing spell creeps from the wrist to the fingertips and grows crystal claws.',
  find: {
    en: ['ice crystals spread across fingers', 'frost creeping up a hand', 'frozen fingertips', 'crystal claws', 'frostbite'],
    zh: ['冰晶沿手指蔓延', '手掌结霜', '指尖冻结', '冰晶爪', '冻伤'],
  },
  events: ['spell.cast'],
  timing: 'once',
  elemental: true,
  duration: 1.8,
  extent: 2.24,
  extentMax: 2.65,
  kind: 'creep',
  objects: ['hand'],
  params: {
    fan: { default: 1, min: 0.73, max: 1.35, about: 'How far apart the fingertips spread.' },
    reach: { default: 1, min: 0.76, max: 1.06, about: 'Finger length relative to the palm.' },
    facets: { default: 4, min: 2, max: 7, about: 'Pairs of frost fronds along each finger.' },
    crown: { default: 1, min: 0.48, max: 1.21, about: 'Length of the crystal points above the nails.' },
    spreadTime: { default: 1.02, min: 0.68, max: 1.22, about: 'Seconds for the ice to reach the last finger.' },
    stagger: { default: 0.14, min: 0.035, max: 0.23, about: 'Delay from the middle finger to each neighbour.' },
    chips: { default: 5, min: 2, max: 9, about: 'Loose ice slivers shed by each fingertip.' },
  },
  variants: {
    splinters: { about: 'Long split talons fan wide and scatter a shower of splinters.', params: { fan: 1.34, crown: 1.2, chips: 9, facets: 2 }, scale: 1.13 },
    numb: { about: 'A slow violet frost inches across a close hand in fine veins.', params: { spreadTime: 1.22, stagger: 0.22, fan: 0.75, facets: 7, crown: 0.5 }, hue: 52, speed: 0.78 },
    snap: { about: 'A small hand freezes almost all at once for a quick status cue.', params: { spreadTime: 0.69, stagger: 0.04, chips: 3, reach: 0.79 }, scale: 0.72, speed: 1.36 },
  },
  build(fx) {
    const { fan, reach, facets, crown, spreadTime, stagger, chips } = fx.p as Record<
      'fan' | 'reach' | 'facets' | 'crown' | 'spreadTime' | 'stagger' | 'chips', number>;
    const size = 2.1 * Math.sqrt(fx.intensity);
    const life = 1.74;
    const end = 1.24 + 2 * stagger;
    const front = (u: number) => -0.24 + (end + 0.24) * Math.min(1, u * life / spreadTime);
    const frame = (u: number) => size * (0.82 + 0.18 * ease.outCubic(Math.min(1, u * 7))) * (1 - ease.outCubic(Math.max(0, (u - 0.79) / 0.21)));
    const common = { dur: life, size: (u: number) => 1.1 * frame(u), alpha: (u: number) => Math.min(1, u * 10, (1 - u) * 5) };
    const p = { fan, reach, facets, crown, stagger, front };
    fx.shape(fingerIce, { ...common, name: 'hand', color: 'secondary', color2: 'primary', color3: 'accent', glow: 0, p: { ...p, layer: 0 } });
    fx.shape(fingerIce, { ...common, name: 'rime', color: 'primary', color2: 'accent', color3: 'core', glow: 0.11, p: { ...p, layer: 1 } });
    fx.shape(fingerIce, { ...common, name: 'crystals', color: 'secondary', color2: 'primary', color3: 'core', glow: 0.24, p: { ...p, layer: 2 } });

    const tips = [[-0.22, -0.366, -0.666, 0.043], [-0.268, 0.015, -0.385, 0.56], [-0.078, 0.015, -0.098, 0.69],
      [0.112, 0.015, 0.181, 0.602], [0.302, -0.01, 0.443, 0.402]] as const;
    for (let i = 0; i < tips.length; i++) {
      const [bx, by, tx, ty] = tips[i]!;
      const x = size * (bx + (tx - bx) * fan);
      const y = size * (by + (ty - by) * reach);
      const at = spreadTime * (1.22 + Math.abs(i - 2) * stagger + i * 0.018) / (end + 0.24);
      fx.sprites({ name: 'chips', at, sprite: 'shard', count: chips * fx.intensity, emit: 0.12, life: [0.21, 0.4],
        from: { shape: 'disc', at: [x, y], r: 0.085 }, speed: [0.55, 1.58], gravity: 2.8, drag: 2,
        size: [0.035, 0.068], aspect: [1.2, 2.2], sizeOver: fall(0.19), color: ['core', 'accent', 'primary'], glow: 0.56 });
    }
    fx.sound('hit', { at: spreadTime * 0.73 });
  },
});
