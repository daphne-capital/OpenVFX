import { defineEffect, keys } from '../../core/index.ts';
import type { Fx, Origin } from '../../core/types.ts';

function cascade(fx: Fx, calm: boolean) {
  const { reach, travel, radius, spread, grit, loft } = fx.p as Record<'reach' | 'travel' | 'radius' | 'spread' | 'grit' | 'loft', number>;
  const n = Math.round(fx.p.count!);
  const k = Math.sqrt(fx.intensity);
  const motion = calm ? 0.42 : 1;
  const flat = fx.look.solid > 0;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    // The gaps close slightly as the reaction gathers speed.
    const at = travel * t * (1.18 - 0.18 * t);
    const x = reach * t;
    const r = radius * k * (0.86 + 0.18 * t + (i === n - 1 ? 0.14 : 0));
    const size = r * (flat ? 0.73 : 1.19);
    const up = Math.PI / 2;
    const from: Origin = { shape: 'point', at: [x, 0] };

    // Two short, opposing scuffs open out from the foot of the plume.
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'scuff', at, from, sprite: 'puff', count: 3 * fx.intensity,
        dir: side > 0 ? 0.16 : Math.PI - 0.16, spread: 0.14,
        speed: [2.8 * spread * motion, 4.8 * spread * motion], drag: 6, gravity: -0.7,
        life: [0.28, 0.41], size: [0.28 * size, 0.49 * size], aspect: [1.6, 2.1], rot: 0,
        sizeOver: keys([0, 0.4], [0.22, 1], [0.55, 0.86], [1, 0]),
        color: ['accent', 'secondary'], alphaOver: keys([0, 0.95], [0.35, 0.9], [1, 0]), glow: 0,
      });
    }
    fx.sprites({
      name: 'billows', at: at + 0.018, from, sprite: 'puff', count: 7 * fx.intensity,
      emit: 0.055, dir: up, spread: 0.96 * spread, speed: [1.1 * motion, 3.9 * motion], drag: 5,
      gravity: -loft * motion, life: [0.45, 0.66], size: [0.59 * size, 1.04 * size],
      sizeOver: keys([0, 0.23], [0.2, 0.91], [0.44, 1.12], [0.72, 0.9], [1, 0]),
      color: ['secondary', 'primary', 'secondary'], alphaOver: keys([0, 0.9], [0.44, 0.9], [0.69, 0.57], [1, 0]), glow: 0,
    });
    fx.sprites({
      name: 'crests', at: at + 0.045, from, sprite: 'puff', count: 4 * fx.intensity,
      dir: up - 0.24, spread: 0.76 * spread, speed: [2.4 * motion, 4.3 * motion], drag: 5,
      gravity: -loft * motion, life: [0.35, 0.54], size: [0.31 * size, 0.65 * size],
      sizeOver: keys([0, 0.15], [0.28, 1], [0.57, 0.97], [1, 0]),
      color: ['accent', 'accent', 'primary'], alphaOver: keys([0, 0.8], [0.32, 0.85], [1, 0]), glow: 0,
    });
    fx.sprites({
      name: 'grit', at, from, sprite: 'mote', count: grit * fx.intensity,
      dir: up - 0.14, spread: 1.94 * spread, speed: [3.4 * motion, 6.5 * motion], drag: 2.2,
      gravity: 16 * motion, life: [0.26, 0.46], size: [0.053 * k, 0.105 * k],
      sizeOver: keys([0, 0.8], [0.18, 1], [0.6, 0.82], [1, 0]), color: ['core', 'accent', 'secondary'], glow: 0,
    });
    fx.sound('hit', { at, volume: 0.2 + 0.1 * t, pitch: 0.78 + 0.29 * t });
  }
}

export default defineEffect({
  id: 'earth.chain-reaction-dust-puffs',
  title: 'Chain reaction dust puffs',
  category: 'earth',
  use: 'Place the first puff at ground level to send a quick succession of dusty impacts along the ground toward positive X.',
  find: {
    en: ['chain reaction dust puffs', 'staggered dust bursts', 'line of dust clouds', 'sequential ground impacts', 'domino dust trail'],
    zh: ['连锁扬尘', '一连串尘土爆开', '沿地面依次冒出的烟尘', '连环尘雾'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.56, extent: 2.72, center: [1.6, 0.45], extentMax: 3.65,
  kind: 'vapour', objects: [], elemental: true,
  params: {
    count: { default: 5, min: 3, max: 7, about: 'Number of ground bursts in the chain.' },
    reach: { default: 3.2, min: 2.1, max: 3.95, about: 'Distance from the first impact to the last.' },
    travel: { default: 0.69, min: 0.42, max: 0.78, about: 'Seconds for the reaction to reach the final puff.' },
    radius: { default: 0.43, min: 0.3, max: 0.56, about: 'Size of the rolling clumps of dust.' },
    spread: { default: 0.96, min: 0.56, max: 1.22, about: 'How wide the scuffs and spray fan out.' },
    loft: { default: 2.8, min: 0.8, max: 5.2, about: 'Buoyancy carrying the fine dust above the ground.' },
    grit: { default: 8, min: 3, max: 15, about: 'Loose grains thrown from each impact.' },
  },
  variants: {
    sand: { about: 'A long run of pale sand kicked up by a fast burrower.', colors: ['#dcaa65', '#976144', '#ffe2a1'], params: { count: 7, reach: 3.95, radius: 0.34, travel: 0.54 } },
    caveIn: { about: 'Three heavy slate clouds mark a slow cave collapse.', colors: ['#8995a0', '#48465d', '#c8ccd4'], params: { count: 3, radius: 0.56, grit: 15, loft: 4.8 }, speed: 0.8 },
    chalk: { about: 'Small, tightly spaced chalk puffs mark a short hopping path.', colors: ['#ece2d8', '#898194', '#fff6ee'], params: { reach: 2.1, spread: 0.62, radius: 0.31, travel: 0.46 }, parts: { grit: { off: true } } },
  },
  build(fx) { cascade(fx, false); },
  reduced(fx) { cascade(fx, true); },
});
