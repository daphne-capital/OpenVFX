import { defineEffect, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/types.ts';
import { trailHalo, trailPearl, trailSprig } from '../../shapes/glowing-spheres.ts';

const params = {
  count: { default: 3, min: 1, max: 5, about: 'Number of luminous balls in the flight.' },
  radius: { default: 0.32, min: 0.21, max: 0.5, about: 'Radius of the leading sphere in units.' },
  spread: { default: 1.18, min: 0.68, max: 1.42, about: 'Distance from the central path to the outside lanes.' },
  bend: { default: 0.46, min: 0.12, max: 0.79, about: 'Height of the wave traced by the trailing light.' },
  length: { default: 0.42, min: 0.23, max: 0.64, about: 'Fraction of a flight retained in each wake.' },
  width: { default: 1.26, min: 0.72, max: 1.8, about: 'Width of the bright ribbon in sphere radii.' },
  spin: { default: 1.4, min: 0.25, max: 3, about: 'Turns of the bright seam during a flight.' },
  returnArc: { default: 0, min: 0, max: 1, about: 'How far the spheres double back; 0 flies straight through and 1 returns home.' },
  fruit: { default: 0, min: 0, max: 1, about: 'Grow a leaf and stem while smoothing the seam; 0 leaves a glass ball.' },
};

function fly(fx: Fx<keyof typeof params>, calm: boolean) {
  const p = fx.p;
  const n = Math.round(p.count);
  const k = Math.sqrt(fx.intensity);
  const phase = fx.rand.range(-0.5, 0.5);
  const solid = fx.look.solid > 0;
  const tau = 2 * Math.PI;
  const scale = keys([0, 0], [0.11, 1.08], [0.19, 1], [0.77, 1], [0.88, 0.72], [0.975, 0]);
  const wake = keys([0, 0], [0.16, 1], [0.73, 1], [0.9, 0.5], [0.97, 0]);
  for (let i = 0; i < n; i++) {
    const lane = n === 1 ? 0 : (2 * i / (n - 1) - 1);
    const delay = Math.abs(lane) * 0.14 + Math.max(0, lane) * 0.07;
    const timing = { at: delay, dur: 1.36 };
    const spacing = 1 / (1 + 0.18 * Math.max(0, n - 3));
    const r = p.radius * (1 - 0.21 * Math.abs(lane)) * k * spacing;
    const offset = phase + (lane * 0.94 + fx.rand.range(-0.16, 0.16)) * spacing * (1 - 0.6 * p.returnArc);
    const path = (t: number): Vec2 => {
      const f = t - 0.045 * Math.sin(tau * t);
      const x = calm ? 0.15 + 0.19 * f : -2.38 + 4.76 * (f + p.returnArc * (Math.sin(Math.PI * t) - f));
      const wave = p.bend * Math.sin(tau * f + offset);
      const y = lane * p.spread + (calm ? 0.12 * wave : wave + p.returnArc * (0.5 - t) * 1.3);
      return [k * x, k * y];
    };
    // Sample the same past positions for both edges of the wake, even through a reversal.
    const history = (s: number, u: number): Vec2 => {
      const span = Math.min(p.length, u, (1 - u) * 2.45);
      if (!calm) return path(u - (1 - s) * span);
      const [x, y] = path(u);
      return [x - k * (1 - s) * span * 3.6, y + k * (1 - s) * lane * 0.17];
    };
    const width = (u: number) => r * p.width * wake(u);
    fx.ribbon({
      ...timing, name: 'wake', path: history, segments: 26, width: u => width(u) * 1.45,
      taper: s => Math.pow(s, 0.72), color: ['secondary', 'accent', 'primary'],
      glow: 0.35, alpha: solid ? 1 : 0.65,
    });
    fx.ribbon({
      ...timing, name: 'streak', path: history, segments: 26, width: u => width(u) * 0.53,
      taper: s => Math.sqrt(s), color: ['accent', 'primary', 'core'], glow: 0.86,
    });
    fx.shape(trailHalo, {
      ...timing, name: 'radiance', pos: path, size: u => r * (solid ? 1.78 : 2.94) * (0.65 + 0.35 * scale(u)),
      color: 'accent', glow: 0.86, alpha: solid ? 1 : 0.7,
      p: { weight: u => Math.min(1, scale(u)) },
    });
    fx.shape(trailPearl, {
      ...timing, name: 'spheres', pos: path, size: u => r * scale(u) / 0.88,
      color: 'primary', color2: 'secondary', color3: 'core', glow: 0.12,
      p: { angle: u => offset + tau * p.spin * u * (calm ? 0.05 : 1), fruit: p.fruit },
    });
    if (p.fruit > 0) {
      fx.shape(trailSprig, {
        ...timing, name: 'spheres', color: 'accent', color2: 'secondary',
        pos: u => {
          const [x, y] = path(u);
          return [x + 0.14 * r * scale(u), y + 1.13 * r * scale(u)];
        },
        size: u => r * 0.73 * scale(u) * p.fruit,
      });
    }
  }
  fx.sound('whoosh', { at: 0.08 });
  fx.sound('sparkle', { at: 0.36 });
}

export default defineEffect({
  id: 'trail.glowing-spheres',
  title: 'Glowing spheres with bright trails',
  category: 'trail',
  use: 'Place at the midpoint of a volley to send luminous spheres from left to right along waving trails.',
  find: {
    en: ['glowing spheres leave bright trails', 'light balls with luminous wakes', 'streaking orbs', 'wave of comet marbles'],
    zh: ['发光球体拖出明亮光带', '光球拖尾', '流光飞球', '一排带尾迹的光珠'],
  },
  events: ['projectile.fire', 'spell.cast'],
  timing: 'once', duration: 1.6, extent: 2.9, extentMax: 3.6,
  kind: 'glow', objects: ['spheres'], elemental: true,
  params,
  variants: {
    fruit: {
      about: 'A single ripe cherry with a green leaf trails warm light behind a fruit pickup.',
      colors: ['#ff4148', '#9a1246', '#ffb423', '#fff3bc'],
      parts: { spheres: { colors: { primary: '#ff3d36', secondary: '#90123e', accent: '#8ce833', core: '#fff0d2' } } },
      params: { count: 1, radius: 0.49, fruit: 1, bend: 0.68, length: 0.57 },
    },
    returnSpin: {
      about: 'A spinning violet ball hooks back to its thrower with a curling wake for a returning shot.',
      colors: ['#b37cff', '#5427c8', '#2acbff', '#fcfaff'],
      params: { count: 1, radius: 0.46, spin: 2.8, returnArc: 1, bend: 0.53, length: 0.29 },
    },
    cascade: {
      about: 'Five small golden beads leave long fine lines for a shower of shooting stars.',
      colors: ['#ffcf45', '#bc4811', '#ff861a', '#fffbd3'],
      params: { count: 5, radius: 0.23, spread: 1.38, width: 0.86, length: 0.62, bend: 0.23 },
    },
  },
  build(fx) { fly(fx, false); },
  reduced(fx) { fly(fx, true); },
});
