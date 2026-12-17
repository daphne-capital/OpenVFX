import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { driftingOrb } from '../../shapes/drifting-orbs.ts';

const period = 8;
const close = { size: keys([0, 1], [0.24, 0.9], [0.72, 0], [1, 0]) };

function drift(fx: Fx<'count' | 'radius' | 'spread' | 'gathering' | 'sway' | 'pulse' | 'haze'>, calm: boolean) {
  const { count, radius, spread, gathering, sway, pulse, haze } = fx.p;
  const k = Math.sqrt(fx.intensity);
  fx.sound('sparkle', { volume: 0.16, pitch: 0.84 });
  const roles: Role[] = ['primary', 'accent', 'secondary'];
  const phase = fx.rand.angle();
  const movement = calm ? 0.12 : 1;
  const n = Math.round(count);

  // Keep depth stable while the loose formation contracts along its long axis.
  for (let i = 0; i < n; i++) {
    const angle = phase + i * 2.4;
    const depth = (i + 1) / n;
    const distance = spread * Math.sqrt(1.05 - depth);
    const tint = roles[i % roles.length] ?? 'primary';
    const pos = (u: number): [number, number] => {
      const t = TAU * u;
      const pull = gathering * (0.5 - 0.5 * movement * Math.cos(t + 0.45 * Math.sin(angle)));
      const a = angle + 0.25 * movement * Math.sin(t + depth);
      return [
        distance * Math.cos(a) * (1 - pull) + sway * movement * Math.sin(t + angle),
        distance * Math.sin(a) * (0.72 - 0.28 * pull) + sway * movement * Math.cos(2 * t + angle),
      ];
    };
    const size = (u: number) => k * radius * (0.72 + 0.36 * depth)
      * (1 + pulse * movement * Math.sin(TAU * u * 2 + angle));
    fx.shape(driftingOrb, {
      name: depth <= 1 / 3 ? 'farLights' : depth <= 2 / 3 ? 'middleLights' : 'nearLights',
      dur: period, pos, close, size: u => 3.8 * size(u),
      color: tint, color2: 'primary', color3: 'core', p: { haze }, glow: 0.64,
    });
  }
}

export default defineEffect({
  id: 'ambient.drifting-orbs',
  title: 'Drifting orbs',
  category: 'ambient',
  use: 'Place behind the action where distant lights should drift close together and slowly part again.',
  find: {
    en: ['distant orbs drifting near together', 'gathering lights', 'floating cluster of lights', 'wandering wisps'],
    zh: ['远处漂浮的光球', '聚拢的光点', '游动的光团'],
  },
  events: [],
  timing: 'loop',
  duration: period,
  release: 0.8,
  extent: 1.9,
  extentMax: 3.5,
  kind: 'glow',
  objects: [],
  elemental: true,
  params: {
    count: { default: 8, min: 3, max: 12, about: 'Number of distant lights.' },
    radius: { default: 0.155, min: 0.08, max: 0.19, about: 'Size of the nearest orb.' },
    spread: { default: 1.52, min: 0.95, max: 2.1, about: 'Reach when the lights drift apart.' },
    gathering: { default: 0.55, min: 0.18, max: 0.78, about: 'Fraction of the horizontal gap closed at the closest pass.' },
    sway: { default: 0.14, min: 0.04, max: 0.31, about: 'Width of the looping detour each light takes.' },
    pulse: { default: 0.17, min: 0.03, max: 0.36, about: 'How much each orb swells as it travels.' },
    haze: { default: 1, min: 0.65, max: 1.5, about: 'Width of the coloured halo around each heart.' },
  },
  variants: {
    trio: { about: 'Three large lights keep close for a small beacon.', params: { count: 3, radius: 0.19, spread: 0.95 }, speed: 0.75 },
    fireflies: { about: 'A broad scattering of tiny golden lights weaves through a clearing.', colors: ['#ffd53d', '#eb880c', '#c3ff75'], params: { count: 12, radius: 0.085, sway: 0.28, pulse: 0.36 }, speed: 1.55 },
    mist: { about: 'Pale blue lights hang in deep haze for a quiet shore.', colors: ['#6faaff', '#6263df', '#95ffef'], params: { count: 5, gathering: 0.24, haze: 1.5, radius: 0.17 }, speed: 0.5 },
  },
  build(fx) { drift(fx, false); },
  reduced(fx) { drift(fx, true); },
});
