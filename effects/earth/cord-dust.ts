import { defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';

type Param = 'span' | 'gauge' | 'slack' | 'shake' | 'frequency' | 'count' | 'grain' | 'throwSpeed' | 'settle';
const duration = 1.32;

function shakeOut(fx: Fx<Param>, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const width = 1.32 * p.gauge * k;
  const pulse = calm ? 1.1 : p.frequency;
  const strength = p.shake * k * (calm ? 0.24 : 1);
  const wave = (s: number, t: number) => {
    const bow = 4 * s * (1 - s);
    const phase = TAU * (pulse * t - 0.6 * s);
    const decay = Math.exp(-2.9 * t);
    return bow * (-p.slack + strength * decay * (Math.sin(phase) + 0.36 * Math.sin(phase + TAU * s)));
  };
  const cord = (s: number, t: number): Vec2 => [(s - 0.5) * p.span, wave(s, t)];
  const close = keys([0, 0.78], [0.06, 1], [0.65, 1], [0.88, 0]);
  const tuck = keys([0, 0], [0.68, 0], [0.79, 0.15], [0.88, 0.5]);
  const ends = { head: (u: number) => 1 - tuck(u), tail: tuck };
  const turns = Math.round(p.span / (p.gauge * 2.3));
  // A continuous dark lay under two strands that alternately cross the front of the rope.
  fx.ribbon({
    name: 'cord', ...ends, dur: duration, segments: 48, path: (s, u) => cord(s, u * duration),
    color: 'secondary', width: u => width * close(u), taper: () => 1, glow: 0,
  });
  for (const side of [-1, 1]) {
    fx.ribbon({
      name: 'cord', ...ends, dur: duration, segments: 96, color: side > 0 ? 'primary' : 'accent', glow: 0,
      path: (s, u) => {
        const [x, y] = cord(s, u * duration);
        return [x, y + side * 0.22 * width * Math.sin(TAU * turns * s) * close(u)];
      },
      width: u => 0.49 * width * close(u),
      taper: s => 0.66 + 0.34 * side * Math.cos(TAU * turns * s),
    });
  }

  // The second toss comes off the returning bend, not the original resting line.
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 7; i++) {
      const s = 0.1 + 0.8 * (i + fx.rand.next() * 0.8) / 7;
      const at = (0.6 * s + 0.11 + fx.rand.next() * 0.23 + j * 0.5) / (calm ? 3.3 : pulse);
      const from = { shape: 'line' as const, from: cord(s - 0.05, at), to: cord(s + 0.05, at) };
      const speed = p.throwSpeed * (0.62 + 0.38 * Math.sin(Math.PI * s)) * (0.55 + 0.52 * fx.rand.next()) * (calm ? 0.43 : 1);
      const size = p.grain * k / Math.sqrt(fx.look.chunk);
      fx.sprites({
        name: 'flecks', sprite: 'mote', at, from, count: p.count * fx.intensity * (j ? 0.05 : 0.093),
        dir: (j ? -1 : 1) * Math.PI / 2, spread: 1.95, speed: [speed * 0.34, speed],
        life: j ? [0.32, 0.6] : [0.46, 0.83], gravity: p.settle, drag: 2.2,
        size: [size * 0.58, size * 1.35], aspect: [0.72, 1.55], rot: [0, TAU], spin: [-7, 7],
        sizeOver: keys([0, 0.68], [0.13, 1], [0.55, 0.84], [1, 0]),
        color: j ? ['accent', 'primary', 'secondary'] : ['core', 'primary', 'accent'], glow: 0.12,
      });
      if (j === 0) {
        fx.sprites({
          name: 'powder', sprite: 'puff', at: at + 0.012, from, count: p.count * fx.intensity / 28,
          life: [0.3, 0.58], dir: Math.PI / 2, spread: 2.4, speed: [0.22 * speed, 0.54 * speed],
          gravity: 0.38 * p.settle, drag: 3, size: [size * 1.2, size * 2.5],
          sizeOver: keys([0, 0.2], [0.31, 1], [1, 0]), alpha: 0.45,
          alphaOver: u => 1 - ease.in(u), rot: [0, TAU], spin: [-2, 2], color: ['primary', 'secondary'], glow: 0,
        });
      }
    }
  }
  fx.sound('whoosh', { at: 0.05, volume: 0.38, pitch: 1.36 });
  fx.sound('sweep', { at: 0.16, volume: 0.24, pitch: 1.2 });
}

export default defineEffect({
  id: 'earth.cord-dust', title: 'Dust shaken off a cord', category: 'earth',
  use: 'Place midway between two tie points when a line snaps taut and shakes loose its dust.',
  find: {
    en: ['dust flecks shaking off cord', 'shake dust off a rope', 'plucked clothesline', 'dusty twine vibrating'],
    zh: ['绳子抖落灰尘', '绳索震动', '晾衣绳扬尘', '麻绳弹起尘粒'],
  },
  kind: 'cord', objects: ['cord'], events: ['hit.light'], timing: 'once', duration,
  extent: 2.45, extentMax: 3.3,
  params: {
    span: { default: 4, min: 2.6, max: 5, about: 'Distance between the two fixed ends.' },
    gauge: { default: 0.17, min: 0.11, max: 0.25, about: 'Thickness of the twisted cord.' },
    slack: { default: 0.18, min: 0.04, max: 0.55, about: 'How low the middle hangs at rest.' },
    shake: { default: 0.59, min: 0.24, max: 0.95, about: 'Height of the first travelling bend.' },
    frequency: { default: 3.7, min: 2.9, max: 5, about: 'Oscillations per second before the cord settles.' },
    count: { default: 86, min: 40, max: 150, about: 'Number of loose grains across both throws.' },
    grain: { default: 0.085, min: 0.06, max: 0.13, about: 'Size of each flake and the powder around it.' },
    throwSpeed: { default: 4, min: 2, max: 5.4, about: 'Speed at which the flecks leave the braid.' },
    settle: { default: 5, min: 2, max: 7, about: 'Weight of the dust as it drifts down.' },
  },
  variants: {
    hemp: { about: 'A thick heavy rope sheds a shower of sandy grit.', colors: ['#dfa560', '#814627', '#ffda8b'], params: { gauge: 0.25, slack: 0.48, count: 135, grain: 0.11, frequency: 3 } },
    tripwire: { about: 'A taut fine wire flicks a sparse scattering of pale dust high into the air.', colors: ['#9bd3eb', '#405979', '#e8f6ff'], params: { gauge: 0.11, slack: 0.04, count: 45, frequency: 5, throwSpeed: 5.3 }, parts: { powder: { off: true } } },
    flour: { about: 'A short kitchen string releases a dense soft fall of flour.', colors: ['#fff0ce', '#aa8d78', '#ead8bc'], params: { span: 2.8, throwSpeed: 2.35, grain: 0.125, count: 144, settle: 3.2 }, speed: 0.78 },
  },
  build(fx) { shakeOut(fx, false); },
  reduced(fx) { shakeOut(fx, true); },
});
