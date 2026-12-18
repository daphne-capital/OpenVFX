import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { swapCounter, swapSquare } from '../../shapes/board-piece-swap.ts';

const duration = 1.12;
const unit = (n: number) => Math.max(0, Math.min(1, n));

function exchange(fx: Fx, calm: boolean) {
  const { spacing, radius, arc, travel, stamp, turn, trailWidth, tip, clicks } = fx.p as Record<'spacing' | 'radius' | 'arc' | 'travel' | 'stamp' | 'turn' | 'trailWidth' | 'tip' | 'clicks', number>;
  const k = Math.sqrt(fx.intensity);
  const half = spacing * 0.5 * k;
  const start = 0.16;
  const land = start + travel;
  const progress = (u: number) => ease.smooth(unit((u * duration - start) / travel));
  const show = keys([0, 0], [0.075, 1], [0.77, 1], [0.91, 0], [1, 0]);
  const settle = keys([0, 1], [0.035, 0.86], [0.115, 1.04], [0.18, 1]);
  const lift = (t: number) => Math.sin(t * Math.PI);

  for (const side of [-1, 1]) {
    fx.shape(swapSquare, {
      name: side < 0 ? 'leftTile' : 'rightTile', dur: duration, pos: [side * half, 0],
      size: [u => half * show(u), u => half * 0.86 * show(u)],
      color: 'secondary', color2: side < 0 ? 'primary' : 'accent', color3: 'core', glow: 0,
      p: { seat: 0.68 },
    });
  }

  const roll = Math.max(0, tip / 0.14);
  for (const side of [-1, 1]) {
    const first = side < 0;
    const color = first ? 'primary' : 'accent';
    const path = (t: number): [number, number] => {
      const upright = ease.smooth(unit(t * 5)) * (1 - ease.smooth(unit((t - 0.66) / 0.34)));
      const clearance = Math.max(arc * 0.64, radius * 1.05);
      return [
        side * half * ((1 - roll) * Math.cos(t * Math.PI) + roll * (1 - 2 * t)),
        -side * k * ((1 - roll) * arc * lift(t) + roll * clearance * upright),
      ];
    };
    const pos = (u: number): [number, number] => {
      const t = progress(u);
      return calm ? [side * half * (t < 0.5 ? 1 : -1), 0] : path(t);
    };
    const scale = (u: number) => {
      const t = progress(u);
      const bounce = settle(unit(u * duration - land));
      const hop = calm ? Math.abs(2 * t - 1) : (1 + 0.09 * lift(t)) * bounce;
      return radius * k * show(u) * hop;
    };
    fx.ribbon({
      name: first ? 'upperArc' : 'lowerArc', dur: duration,
      path: s => path(s), head: u => calm ? 1 : progress(u),
      tail: u => calm ? 0 : progress(u - 0.19),
      width: u => k * trailWidth * (calm ? 0.5 * show(u) : 1),
      taper: s => 0.38 + 0.62 * lift(s), color: ['secondary', color, 'core'], glow: 0.28,
    });
    fx.shape(swapCounter, {
      name: first ? 'diamond' : 'cross', dur: duration, pos, size: scale,
      color, color2: 'secondary', color3: 'core', glow: 0,
      p: {
        badge: first ? 0 : 1, stamp,
        angle: u => calm ? 0 : -side * turn * progress(u),
        tilt: u => calm ? 0.75 : 0.75 - 0.35 * roll + (tip + 0.35 * roll) * ease.out(unit(progress(u) * 4)),
      },
    });
    if (!calm) {
      fx.sprites({
        name: 'ticks', at: land, sprite: 'spark', count: clicks * fx.intensity,
        from: { shape: 'arc', r: radius * k * 0.85, at: [-side * half, 0], a0: 0.35, a1: 2.79 },
        life: [0.13, 0.23], gravity: 4, speed: [1.2, 2.3], drag: 4,
        size: [0.035, 0.059], aspect: [1.6, 2.4], sizeOver: u => 1 - u * u,
        color: ['core', color], glow: 0.4,
      });
    }
  }
  fx.sound('whoosh', { at: start, volume: 0.28, pitch: 1.4 });
  fx.sound('pop', { at: land, volume: 0.5, pitch: 0.84 });
}

export default defineEffect({
  id: 'ui.board-piece-swap',
  title: 'Board piece swap',
  category: 'ui',
  use: 'Play halfway between two adjacent board squares when their counters trade places.',
  find: {
    en: ['two board pieces swapping', 'swap tokens', 'puzzle piece exchange', 'counters trade places', 'swap adjacent tiles'],
    zh: ['两枚棋子交换位置', '棋盘换位', '相邻棋子互换', '交换棋子'],
  },
  events: ['ui.confirm', 'ui.select'],
  timing: 'once', duration, extent: 1.64, extentMax: 2.05,
  kind: 'orbit', objects: ['leftTile', 'rightTile', 'diamond', 'cross'],
  params: {
    spacing: { default: 1.46, min: 1.28, max: 1.9, about: 'Distance between the centres of the two board squares.' },
    radius: { default: 0.51, min: 0.36, max: 0.6, about: 'Outer size of each playing counter.' },
    arc: { default: 0.83, min: 0.61, max: 1.15, about: 'How far the two counters bow away from the board at the crossing.' },
    travel: { default: 0.53, min: 0.36, max: 0.63, about: 'Seconds from departure to the landing click.' },
    stamp: { default: 0.36, min: 0.23, max: 0.46, about: 'Size of the cross and diamond inlays.' },
    turn: { default: 1.57, min: 0, max: 5.5, about: 'Radians the inlays turn in transit, 0 for no spin.' },
    trailWidth: { default: 0.11, min: 0.06, max: 0.21, about: 'Width of the two curved tracks left in the air.' },
    tip: { default: 0, min: -0.27, max: 0.14, about: 'Change in face height as the counters tip toward or away from the viewer.' },
    clicks: { default: 5, min: 2, max: 9, about: 'Number of little strokes kicked up at each landing.' },
  },
  variants: {
    rollOff: {
      about: 'A lone diamond counter tips upright and rolls off its square into open space.',
      params: { tip: 0.14, turn: 5.5, arc: 0.61, travel: 0.62, radius: 0.59 },
      parts: { rightTile: { off: true }, cross: { off: true }, lowerArc: { off: true }, ticks: { off: true } },
    },
    quickTrade: {
      about: 'Two small counters dart across a compact board without a landing spray.',
      speed: 1.35, params: { spacing: 1.28, radius: 0.41, arc: 0.63, travel: 0.37, turn: 0 },
      parts: { ticks: { off: true } },
    },
    royalLeap: {
      about: 'A high, slow exchange with broad gold and violet tracks for a special move.',
      colors: ['#ffb526', '#493470', '#c786ff', '#fff2cb'], speed: 0.85,
      params: { arc: 1.13, trailWidth: 0.2, radius: 0.57, clicks: 8, spacing: 1.7 },
    },
  },
  build(fx) { exchange(fx, false); },
  reduced(fx) { exchange(fx, true); },
});
