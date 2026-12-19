import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { crystalMoth, scaleGlint } from '../../shapes/crystal-moth.ts';

const flight = 1.65;
const tau = 2 * Math.PI;

function build(fx: Fx) {
  const { radius, travel, weave, beats, tail, count, spread, glint, linger } = fx.p as Record<
    'radius' | 'travel' | 'weave' | 'beats' | 'tail' | 'count' | 'spread' | 'glint' | 'linger', number>;
  const calm = fx.reduced;
  const k = Math.sqrt(fx.intensity);
  const phase = fx.rand.range(-0.45, 0.45);
  const beat = (u: number) => (calm ? 1 : beats) * tau * u + phase;
  const fold = (u: number) => (calm ? 0.23 : 1) * (0.5 - 0.5 * Math.cos(beat(u))) ** 1.6;
  const arc = (u: number) => tau * u + phase;
  const route = (u: number): [number, number] => [
    (calm ? 0.35 : 1) * travel * (2 * u - 1 - 0.075 * Math.sin(tau * u)),
    (calm ? 0.24 : 1) * (1.4 * (u - 0.5) + weave * Math.sin(arc(u)) - 0.08 * fold(u)),
  ];
  const appear = fade(0.115, 0.17);
  const size = (u: number) => radius * k * ease.out(appear(u));
  const cant = (u: number) => -0.63 + (calm ? 0.05 : 0.32) * Math.cos(arc(u));

  // Sample the wing roots along the same curve as the moth; only loose scales drift.
  const n = Math.max(3, Math.round(count * k));
  const flash = keys([0, 0], [0.17, 0.57], [0.35, 1], [0.56, 0.38], [0.73, 0.59], [1, 0]);
  const glimmer = calm ? fade(0.3, 0.55) : flash;
  const scales = Array.from({ length: n }, (_, i) => {
    const s = 0.045 + 0.84 * (i + fx.rand.range(0.12, 0.62)) / n;
    const [x, y] = route(s);
    const band = i % 4 < 2 ? 0.37 : 0.84;
    const offset = (i % 2 ? -1 : 1) * spread * (band + fx.rand.range(-0.14, 0.14)) * size(s);
    const pos: [number, number] = [x - 0.46 * size(s) + offset * Math.cos(cant(s)),
      y - 0.38 * size(s) + offset * Math.sin(cant(s))];
    const at = flight * s;
    const dur = linger * fx.rand.range(0.72, 1);
    const r = glint * k * fx.rand.range(0.68, 1.24);
    const angle = fx.rand.range(-0.35, 0.35);
    return { i, pos, at, dur, r, angle };
  });
  for (const { i, pos, at, dur, r, angle } of scales) {
    if (i % 3 === 1) {
      fx.sprites({
        name: 'glints', at, from: { shape: 'point', at: pos }, sprite: 'star', count: 1,
        life: dur, rot: angle, size: r * 0.8, sizeOver: glimmer, color: ['accent', 'core', 'primary'], glow: 0.6,
      });
    }
    fx.sprites({
      name: 'dust', at, from: { shape: 'disc', at: pos, r: 0.11 * spread },
      sprite: 'mote', count: 3, life: [dur * 0.58, dur], gravity: 1.35, drag: 1.6,
      speed: [0.13, 1.24 * spread], size: [r * 0.19, r * 0.39], sizeOver: fade(0.11, 0.77),
      color: ['core', 'accent', 'secondary'], glow: 0.63,
    });
  }
  // Draw the bright, stationary glints above the batched floating dust.
  for (const { i, pos, at, dur, r, angle } of scales) {
    if (i % 3 !== 1) {
      fx.shape(scaleGlint, {
        name: 'glints', at, dur, pos, size: u => r * 1.36 * glimmer(u),
        rot: u => angle + (calm ? 0 : 0.48 * u), color: i % 2 ? 'accent' : 'primary', color2: 'core', glow: 0.56,
      });
    }
  }
  fx.shape(crystalMoth, {
    name: 'moth', dur: flight, pos: route, size, rot: cant, color: 'primary', color2: 'secondary',
    color3: 'accent', glow: 0.1, p: { fold, tail, gleam: u => 0.42 - 0.76 * Math.cos(beat(u)) },
  });
  fx.sound('sparkle', { at: 0.08, volume: 0.32, pitch: 1.18 });
  fx.sound('sparkle', { at: flight * 0.8, volume: 0.19, pitch: 1.45 });
}

export default defineEffect({
  id: 'ambient.crystal-moth', category: 'ambient', title: 'Crystal moth trailing sparkles',
  use: 'Place at the midpoint of a magical guide’s flight to lead the eye up and right with a glittering wake.',
  find: {
    en: ['crystal moth trailing sparkles', 'faceted moth', 'jewel wings', 'glittering moth flight', 'luna moth with a trail of fairy dust'],
    zh: ['水晶飞蛾拖着星光', '宝石蛾', '闪光粉尘尾迹', '晶莹的月蛾', '飞蛾振翅'],
  },
  events: ['pickup.key'], elemental: true, timing: 'once', duration: 2.25,
  extent: 2.65, extentMax: 3.42, kind: 'glints', objects: ['moth'],
  params: {
    radius: { default: 1.08, min: 0.74, max: 1.32, about: 'Half the span of the open wings.' },
    travel: { default: 1.52, min: 0.91, max: 1.95, about: 'Horizontal reach on each side of the flight midpoint.' },
    weave: { default: 0.56, min: 0.18, max: 0.93, about: 'Height of the swoop between the two climbs.' },
    beats: { default: 4.5, min: 2, max: 6, about: 'Wing beats during the crossing.' },
    tail: { default: 0.83, min: 0.63, max: 0.96, about: 'Length of the tapered hindwings in wing radii.' },
    count: { default: 26, min: 12, max: 38, about: 'Number of twinkles shed during the flight.' },
    spread: { default: 0.39, min: 0.18, max: 0.65, about: 'Width of the glitter wake in wing radii.' },
    glint: { default: 0.17, min: 0.11, max: 0.24, about: 'Radius of the brightest stars.' },
    linger: { default: 0.67, min: 0.42, max: 0.76, about: 'Seconds the longest sparkle hangs in the air.' },
  },
  variants: {
    moonstone: { about: 'A broad pale moth glides slowly over a tight silver trail.', speed: 0.78,
      colors: ['#8eeaff', '#545ab7', '#fff6ff'], params: { radius: 1.29, beats: 2.2, spread: 0.2, tail: 0.96 } },
    fireOpal: { about: 'A small swift messenger scatters a wide fan of amber sparks.', speed: 1.17,
      colors: ['#ff913b', '#b32361', '#ffe576'], params: { radius: 0.8, beats: 5.8, count: 36, spread: 0.61, weave: 0.85 } },
    emerald: { about: 'A green moth leaves sparse large glints on a nearly straight flight.',
      colors: ['#36e8ae', '#126080', '#daff96'], params: { count: 14, glint: 0.23, travel: 1.9, weave: 0.2, tail: 0.65 } },
  },
  build, reduced: build,
});
