import { defineEffect, keys, type Fx } from '../../core/index.ts';
import { trailStone } from '../../shapes/trail-stone-flip.ts';

function smooth(x: number) {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

function waystones(motion: number) {
  return function build(fx: Fx) {
    const { count, spacing, radius, bend, lift, sweep, flip, grit, blaze } = fx.p as
      Record<'count' | 'spacing' | 'radius' | 'bend' | 'lift' | 'sweep' | 'flip' | 'grit' | 'blaze', number>;
    const n = Math.round(count);
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.range(-0.32, 0.32);
    const dur = fx.duration;
    // Lay stones along a dogleg, then send the reversal from the far end back to the start.
    for (let i = n - 1; i >= 0; i--) {
      const s = i / (n - 1);
      const x = (i - (n - 1) / 2) * spacing;
      const y = bend * (0.95 * (s - 0.5) + 0.43 * Math.sin(6.28 * s + phase)) + fx.rand.range(-0.06, 0.06);
      const r = radius * fx.rand.range(0.94, 1.04) * (0.92 + 0.08 * k);
      const lean = fx.rand.range(-0.12, 0.12);
      const at = 0.22 + (1 - s) * sweep;
      const land = at + flip;
      const end = dur - 0.09 - 0.14 * s;
      const size = (u: number) => r * smooth((u * dur - 0.09 * s) / 0.17) * smooth((end - u * dur) / 0.34);
      const progress = (u: number) => Math.max(0, Math.min(1, (u * dur - at) / flip));
      const arc = (u: number) => Math.sin(Math.PI * progress(u)) * motion;
      const tilt = (u: number) => {
        const t = progress(u);
        if (!motion) return t < 0.5 ? 0 : Math.PI;
        return Math.PI * (t + 0.068 * Math.sin(2 * Math.PI * t));
      };
      const squash = (u: number) => motion * Math.sin(Math.PI * Math.max(0, Math.min(1, (u * dur - land) / 0.15)));
      fx.ribbon({
        name: 'footings', dur: end, color: ['secondary', 'primary', 'secondary'], glow: 0,
        path: (t, u) => [x + (2 * t - 1) * size(u * end / dur) * (1.03 - 0.32 * arc(u * end / dur)), y - r * 0.67],
        width: u => size(u * end / dur) * 0.38, taper: t => Math.sqrt(4 * t * (1 - t)),
      });
      fx.shape(trailStone, {
        name: 'markers', dur, pos: u => [x - 0.23 * r * arc(u), y - 0.67 * (r - size(u)) + lift * arc(u) - 0.06 * r * squash(u)],
        size: [u => size(u) * (1 + 0.09 * squash(u)), u => size(u) * (1 - 0.12 * squash(u))],
        rot: u => lean + arc(u) * 0.31, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
        p: { turn: tilt, grain: fx.rand.range(0.1, 0.95), bevel: 0.19, blaze },
      });
      if (motion) {
        fx.ribbon({
          name: 'turnWake', at, dur: flip, color: ['secondary', 'primary', 'core'],
          path: t => [x + r * 1.04 * Math.cos(Math.PI * t), y + r * 0.15 + (lift + 0.94 * r) * Math.sin(Math.PI * t)],
          width: u => 0.24 * r * Math.sin(Math.PI * u), taper: t => 0.46 + t * 0.54,
          head: u => smooth(u / 0.78), tail: u => smooth((u - 0.28) / 0.72), glow: 0.35,
        });
      }
      for (const side of [-1, 1]) {
        fx.sprites({
          name: 'chips', at: land, count: grit * fx.intensity * 0.5, sprite: 'shard',
          from: { shape: 'point', at: [x + side * 0.61 * r, y - 0.56 * r] },
          dir: side > 0 ? 0.85 : Math.PI - 0.85, spread: 0.86,
          life: [0.19, 0.36], speed: [1.25, 2.8], gravity: 11, drag: 2.8,
          size: [0.09 * r, 0.17 * r], sizeOver: keys([0, 0.6], [0.18, 1], [1, 0]),
          color: ['core', 'accent', 'secondary'], glow: 0.12,
        });
      }
      fx.sound('hit', { at: land, pitch: 0.71 + 0.27 * s, volume: 0.32 });
    }
  };
}

export default defineEffect({
  id: 'earth.trail-stone-flip', title: 'Trail stones flipping backward', category: 'earth',
  use: 'Place at the midpoint of a trail when its carved stone markers flip back to point the way out.',
  find: {
    en: ['trail stone markers flipping backward', 'waystones reverse direction', 'turn over arrow stones', 'backtracking path markers'],
    zh: ['小径石路标向后翻转', '石头箭头反向', '折返路线标记', '翻转指路石'],
  },
  events: ['hit.heavy'], timing: 'once', duration: 2.1, extent: 3.15, extentMax: 4.55,
  kind: 'jolt', objects: ['markers', 'footings'],
  params: {
    count: { default: 5, min: 3, max: 6, about: 'Number of carved stones along the trail.' },
    spacing: { default: 1.19, min: 1.08, max: 1.46, about: 'Distance between adjacent trail markers.' },
    radius: { default: 0.61, min: 0.46, max: 0.68, about: 'Half size of each rough slab and its footing.' },
    bend: { default: 1.23, min: 0.35, max: 1.85, about: 'Depth of the bends in the winding path.' },
    lift: { default: 0.65, min: 0.28, max: 1.05, about: 'Height of a turning stone above its socket.' },
    sweep: { default: 0.79, min: 0.34, max: 0.95, about: 'Seconds for the reversal to reach the first stone.' },
    flip: { default: 0.45, min: 0.31, max: 0.55, about: 'Seconds for one slab to turn and settle.' },
    grit: { default: 8, min: 3, max: 15, about: 'Chips shaken loose as each marker lands.' },
    blaze: { default: 1, min: 0.68, max: 1.15, about: 'Size of the arrow cut into each face.' },
  },
  variants: {
    canyon: { about: 'Three broad sandstone blocks turn slowly at a fork in the trail.',
      colors: ['#cd8654', '#593648', '#ffeda1'], params: { count: 3, radius: 0.68, spacing: 1.44, flip: 0.55, grit: 14 } },
    frost: { about: 'A quick ripple runs through a long, low line of icy blue markers.',
      colors: ['#80b4db', '#2b416d', '#dcfff9'], params: { count: 6, bend: 0.4, lift: 0.34, sweep: 0.44, radius: 0.5 }, speed: 1.18 },
    lostRoad: { about: 'Mossy stones kick high along a winding trail through the woods.',
      colors: ['#7b9778', '#243943', '#ffdf70'], params: { lift: 1.04, bend: 1.78, count: 4, blaze: 1.14, sweep: 0.92 } },
  },
  build: waystones(1), reduced: waystones(0),
});
