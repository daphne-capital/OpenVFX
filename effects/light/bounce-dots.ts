import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { bounceBud } from '../../shapes/bounce-bud.ts';

type Params = 'height' | 'size' | 'squash' | 'count' | 'radius' | 'speed' | 'life' | 'ripple';

function hop(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const scale = Math.sqrt(fx.intensity);
  const size = p.size * scale;
  const height = p.height * scale * (calm ? 0.16 : 1);
  const dur = fx.duration;
  const beats = [0.1, 0.74, 1.28];
  const appear = keys([0, 0.12], [0.056, 1], [0.77, 1], [0.81, 1.06], [0.94, 0], [1, 0]);
  // Both arcs start just after the compression pose. Keep the feet on the ground as the body flattens.
  function lift(u: number): number {
    const t = u * dur;
    const a = t < beats[1]! ? 0 : 1;
    const start = beats[a]! + 0.06;
    const v = (t - start) / (beats[a + 1]! - start);
    return Math.max(0, 4 * v * (1 - v)) * (a === 0 ? 1 : 0.66);
  }
  const contact = (u: number) => Math.max(0, ...beats.map(t => 1 - Math.abs(u * dur - t) / 0.108));
  const squash = (u: number) => p.squash * (calm ? 0.3 : 1) * (contact(u) - 0.32 * lift(u));
  const tall = (u: number) => size * appear(u) * (1 - squash(u));
  const footprint = (u: number) => size * appear(u) * (1 - 0.48 * lift(u));
  fx.shape(disc, {
    name: 'shadow', space: 'ground', dur, size: [footprint, u => footprint(u) * 0.22],
    color: 'secondary', color2: 'primary', glow: 0, p: { radius: 0.86, hole: -0.2, bloom: 0 },
  });
  for (const [i, at] of beats.entries()) {
    const reach = scale * p.ripple * (calm ? 0.7 : 1);
    fx.shape(ring, {
      name: 'ripple', at, space: 'ground', dur: 0.36, size: [reach, reach * 0.32],
      color: 'accent', color2: 'primary', glow: 0.45, alpha: fall(0.38),
      p: { radius: ramp(0.21, 0.9, ease.outCubic), width: ramp(0.19, 0.01, ease.out) },
    });
    // Split the new lights into two fans so the face stays clear on the way back down.
    for (const side of [-1, 1]) {
      const speed = p.speed * scale * (calm ? 0.46 : 1);
      const soft = fx.look.edge > 0.2;
      const r = p.radius * scale * (soft ? 2.45 * Math.min(1, Math.sqrt(16 / p.count)) : 0.75);
      const angle = fx.rand.range(0.8, 0.94);
      fx.sprites({
        name: 'dots', at, emit: 0.095, sprite: soft ? 'glow' : 'disc', count: p.count * fx.intensity * 0.5,
        from: { shape: 'disc', r: size * 0.13, at: [side * size * 0.54, size * 0.22] },
        dir: side > 0 ? angle : Math.PI - angle, spread: 1.45,
        speed: [speed * 0.57, speed], gravity: -1.7 * scale, drag: 2.4, life: [p.life * 0.64, p.life],
        size: [r * 0.64, r * 1.15], sizeOver: keys([0, 0.17], [0.26, 1], [0.57, 0.87], [0.82, 0.5], [0.93, 0], [1, 0]),
        color: ['core', i === 1 ? 'primary' : 'accent', 'primary'], glow: 0.68, alphaOver: fall(0.58),
      });
    }
    fx.sound('pop', { at, pitch: 1 + i * 0.18, volume: 0.42 });
  }
  fx.shape(bounceBud, {
    name: 'character', dur, size: [u => size * appear(u) * (1 + squash(u)), tall],
    pos: u => [0, height * lift(u) + 0.72 * tall(u)],
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { flop: u => contact(u) - 0.32 * lift(u), blink: contact },
  });
}

export default defineEffect({
  id: 'light.bounce-dots',
  title: 'Bouncing character spawning glowing dots',
  category: 'light',
  use: 'Place at the feet of a new companion to have it hop twice and scatter glowing dots at each landing.',
  find: {
    en: ['bouncing character spawning glowing dots', 'jumping mascot emitting light particles', 'hopping creature', 'glowing dot bounce', 'cute landing sparkles'],
    zh: ['角色弹跳生成发光圆点', '小精灵蹦跳', '跳跃发光粒子', '落地光点飞溅'],
  },
  events: ['spawn', 'jump', 'land'],
  timing: 'once', duration: 2.1, extent: 1.72, extentMax: 2.33, center: [0, 1.03],
  kind: 'figure', objects: ['character', 'shadow'], elemental: true,
  params: {
    height: { default: 1.18, min: 0.55, max: 1.58, about: 'Height of the first jump in units, with a smaller rebound.' },
    size: { default: 0.68, min: 0.49, max: 0.85, about: 'Size of the hopping character and its footprint.' },
    squash: { default: 0.29, min: 0.09, max: 0.45, about: 'How far the character flattens at a landing.' },
    count: { default: 16, min: 6, max: 32, about: 'Number of glowing dots born at each bounce.' },
    radius: { default: 0.092, min: 0.06, max: 0.14, about: 'Typical radius of each dot in units.' },
    speed: { default: 4.6, min: 2.8, max: 5.7, about: 'Launch speed of the fastest dots in units per second.' },
    life: { default: 0.6, min: 0.34, max: 0.71, about: 'Seconds the longest glowing dots linger.' },
    ripple: { default: 1.12, min: 0.66, max: 1.53, about: 'Width from the landing point to the outer ripple.' },
  },
  variants: {
    skip: { about: 'A tiny quick skip with a handful of oversized dots.', speed: 1.32, params: { size: 0.5, height: 0.72, count: 8, radius: 0.135 } },
    moon: { about: 'A long high jump trailing a dense scatter of cool pinlights.', colors: ['#62cbff', '#5343c9', '#b2ffe8'], speed: 0.8, params: { height: 1.55, count: 30, radius: 0.065, life: 0.7 } },
    jelly: { about: 'A plump pink jumper squashes low into a wide golden landing ring.', colors: ['#ff779f', '#ae3291', '#ffdb63'], params: { size: 0.84, squash: 0.44, height: 0.64, ripple: 1.5, speed: 5.55 } },
  },
  build(fx) { hop(fx, false); },
  reduced(fx) { hop(fx, true); },
});
