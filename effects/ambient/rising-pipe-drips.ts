import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { dripConduit } from '../../shapes/drip-conduit.ts';

type Params = 'span' | 'gauge' | 'spread' | 'rate' | 'radius' | 'buoyancy' | 'stretch' | 'fizz';

function leak(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const width = p.span * p.spread;
  const shrink = { size: keys([0, 1], [0.32, 0], [1, 0]) };
  const r = p.radius / Math.sqrt(fx.look.chunk);
  const lift = p.buoyancy * (calm ? 0.36 : 1);
  const origin = { shape: 'line' as const, from: [-width, 0] as const, to: [width, 0] as const };
  fx.shape(dripConduit, {
    name: 'pipe', pos: [0, -0.63 * p.gauge], size: [p.span, p.gauge],
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    close: { size: keys([0, 1], [0.19, 0.96], [0.76, 0], [1, 0]) },
  });

  // Condensation clings to the crown even when the airborne drops drift away.
  for (let i = -1; i <= 1; i++) {
    const phase = fx.rand.next();
    const w = p.radius * (i === 0 ? 1.7 : 1.2);
    fx.shape(disc, {
      name: 'beads', pos: [i * width * 0.78, 0], color: 'secondary', color2: 'core',
      size: [w, u => w * (0.54 + (calm ? 0 : 0.28 * Math.sin((u * (i + 3) + phase) * Math.PI * 2)))],
      p: { radius: 0.86, hole: -0.2, bloom: 0.2 }, glow: 0.08, close: shrink,
    });
  }

  fx.sprites({
    name: 'drips', sprite: 'drop', rate: p.rate * fx.intensity, from: origin,
    life: 1, gravity: -lift, size: [r * 1.02, r * 1.64], aspect: p.stretch, rot: Math.PI / 2,
    sizeOver: keys([0, 0], [0.17, 0.78], [0.33, 1], [0.76, 0.96], [0.93, 0.67], [1, 0]),
    color: ['primary', 'accent', 'core'], glow: 0.14, close: shrink,
  });
  fx.sprites({
    name: 'bubbles', sprite: 'ring', rate: p.fizz * fx.intensity, from: origin,
    life: 1, gravity: -lift * 0.88, size: [r * 0.81, r * 1.32],
    sizeOver: keys([0, 0], [0.2, 0.65], [0.73, 1], [0.89, 1.12], [1, 0]),
    color: ['accent', 'primary', 'core'], glow: 0.12, close: shrink,
  });
  fx.sound('pop', { at: 0.26, pitch: 1.3, volume: 0.13 });
}

export default defineEffect({
  id: 'ambient.rising-pipe-drips',
  title: 'Rising metal pipe drips',
  category: 'ambient',
  use: 'Place at the top seam of a submerged metal pipe where beads of leaking coolant float upward.',
  find: {
    en: ['rising metal pipe drips', 'reverse gravity leak', 'coolant droplets floating up', 'underwater pipe leak'],
    zh: ['金属管道水滴上升', '反重力漏水', '冷却液水珠上浮', '水下管道漏气'],
  },
  events: ['water.splash'],
  timing: 'loop', duration: 2, release: 0.52,
  center: [0, 0.94], extent: 1.85, extentMax: 2.65,
  kind: 'spray', objects: ['pipe'],
  params: {
    span: { default: 1.55, min: 1, max: 2.1, about: 'Half the length of the pipe in units.' },
    gauge: { default: 0.39, min: 0.25, max: 0.55, about: 'Thickness of the pipe and its collars.' },
    spread: { default: 0.48, min: 0.16, max: 0.58, about: 'Share of the pipe length that leaks.' },
    rate: { default: 8, min: 3, max: 16, about: 'Liquid drops escaping each second.' },
    radius: { default: 0.127, min: 0.082, max: 0.18, about: 'Size of the wet beads and loose drops.' },
    buoyancy: { default: 5.2, min: 2.8, max: 6.7, about: 'Upward acceleration of the escaping fluid.' },
    stretch: { default: 1.19, min: 1, max: 1.65, about: 'Length of each drip relative to its width.' },
    fizz: { default: 5, min: 2, max: 19, about: 'Hollow bubbles emerging each second.' },
  },
  variants: {
    metalBubbles: {
      about: 'Air bubbles rise from a thick steel pipe without any liquid drips.',
      params: { gauge: 0.51, fizz: 13, radius: 0.15, spread: 0.56 },
      parts: {
        drips: { off: true }, pipe: { colors: ['#91b2c4', '#344659', '#e7f9ff'] },
        beads: { colors: ['#489aba', '#bcedff'] }, bubbles: { colors: ['#4294bc', '#79dedf', '#29619a'] },
      },
    },
    pinhole: {
      about: 'A narrow jet of small gold droplets escapes a pinhole in a brass line.',
      colors: ['#ffc759', '#883e2b', '#ff9027'], params: { spread: 0.16, radius: 0.09, gauge: 0.26, buoyancy: 6.6, rate: 14 },
    },
    oil: {
      about: 'Large slow green globules float off a leaking oil line.',
      colors: ['#76ce82', '#1f5361', '#cdff65'], speed: 0.72,
      params: { rate: 5, stretch: 1.05, radius: 0.18, buoyancy: 3.6, fizz: 2 },
    },
  },
  build(fx) { leak(fx, false); },
  reduced(fx) { leak(fx, true); },
});
