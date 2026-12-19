import { defineEffect, keys } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { prismGlint, prismKey } from '../../shapes/prismatic-key.ts';

const turn = 2 * Math.PI;

export default defineEffect({
  id: 'pickup.prismatic-key',
  title: 'Floating color-shifting key',
  category: 'pickup',
  use: 'Place at the center of a floating quest key and stop when the player takes it.',
  find: {
    en: ['floating key shifting color', 'hovering rainbow key', 'iridescent skeleton key', 'color cycling key pickup', 'enchanted dungeon key'],
    zh: ['悬浮变色钥匙', '彩虹钥匙', '漂浮的魔法钥匙', '任务钥匙拾取'],
  },
  events: ['objective'],
  timing: 'loop', duration: 3, release: 0.52,
  extent: 2.15, extentMax: 2.9,
  kind: 'glow', objects: ['key'], elemental: true,
  params: {
    radius: { default: 1.28, min: 0.88, max: 1.63, about: 'Scale of the key, its glints and the pool beneath it.' },
    bow: { default: 0.34, min: 0.29, max: 0.4, about: 'Outer radius of the pierced grip relative to the key.' },
    cut: { default: 0.34, min: 0.26, max: 0.43, about: 'Reach of the two teeth away from the shaft.' },
    tilt: { default: -0.61, min: -1.06, max: 0.82, about: 'Resting angle from vertical in radians.' },
    float: { default: 0.145, min: 0.045, max: 0.21, about: 'Height of each bob as a fraction of the key radius.' },
    wash: { default: 0.32, min: 0.08, max: 0.67, about: 'Spread of the color cycle from the bow to the teeth.' },
    count: { default: 5, min: 3, max: 9, about: 'Number of star reflections twinkling around the key.' },
    glint: { default: 0.18, min: 0.12, max: 0.23, about: 'Length of the glint tips relative to the key.' },
  },
  variants: {
    treasury: { about: 'An upright gilded master key for a treasure vault.', colors: ['#ffb323', '#ed582c', '#fff497'], params: { tilt: 0, bow: 0.4, cut: 0.43, count: 8 } },
    moonlit: { about: 'A small silver-blue key hangs quietly in the air at a hidden door.', colors: ['#81acff', '#685bd1', '#acffef'], params: { tilt: 0.69, radius: 1, float: 0.07, count: 3 }, speed: 0.72 },
    wildMagic: { about: 'A long key with tightly spaced bands of shifting candy colors and large stars.', colors: ['#ff438c', '#8545ff', '#41ffbb'], params: { bow: 0.295, wash: 0.66, glint: 0.2, tilt: -0.97, float: 0.2 }, speed: 1.25 },
  },
  build(fx) {
    const { radius, bow, cut, tilt, float, wash, count, glint } = fx.p as Record<'radius' | 'bow' | 'cut' | 'tilt' | 'float' | 'wash' | 'count' | 'glint', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const start = fx.rand.range(0, 1);
    const sway = fx.rand.range(0, turn);
    const motion = fx.reduced ? 0.14 : 1;
    const bob = (u: number) => Math.sin(2 * turn * u + sway);
    const height = (u: number) => r * (0.075 + motion * float * bob(u));
    const phase = (u: number) => start + u;
    const close = { size: keys([0, 1], [0.16, 1.045], [0.68, 0], [1, 0]) };
    const pool = (u: number) => r * (0.51 - 0.085 * motion * bob(u));
    fx.shape(disc, {
      name: 'reflection', size: [pool, u => pool(u) * 0.18], pos: [0, -1.04*r],
      color: 'secondary', color2: 'accent', p: { radius: 0.67, hole: -0.1, bloom: 0.55 },
      glow: 0.18, close: { size: keys([0, 1], [0.44, 0], [1, 0]) },
    });
    const n = Math.max(2, Math.round(count * fx.intensity));
    for (let i = 0; i < n; i++) {
      const angle = turn * (i + fx.rand.range(-0.14, 0.14)) / n + sway;
      const delay = start + i * 0.382;
      const distance = r * fx.rand.range(0.81, 1.02);
      const pulse = (u: number) => (0.5 + 0.5 * Math.cos(turn * (2*u + delay))) ** 2;
      fx.shape(prismGlint, {
        name: 'glints', pos: u => [distance * Math.cos(angle), 0.45 * height(u) + 0.8 * distance * Math.sin(angle)],
        size: u => r * glint * (0.39 + 0.61 * (motion * pulse(u) + (1 - motion)*0.4)),
        color: i % 2 === 0 ? 'accent' : 'primary', color2: 'core', glow: 0.45,
        close: { size: keys([0, 1], [0.29, 0], [1, 0]) },
      });
    }
    fx.shape(prismKey, {
      name: 'key', size: r, pos: u => [0, height(u)], rot: u => tilt + motion * 0.109 * Math.cos(turn*u + sway),
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.12,
      p: { phase, bow, cut, wash }, close,
    });
    fx.sound('chime', { when: 'stop' });
  },
});
