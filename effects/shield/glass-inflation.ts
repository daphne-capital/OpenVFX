import { defineEffect, ease } from '../../core/index.ts';
import { glassReflection, glassWall } from '../../shapes/glass-inflation.ts';

const duration = 1.6;
const phase = (u: number, start: number, end: number): number =>
  ease.smooth(Math.min(1, Math.max(0, (u - start) / (end - start))));

export default defineEffect({
  id: 'shield.glass-inflation',
  title: 'Clear glass sphere inflating',
  category: 'shield',
  use: 'Play at the centre of a new barrier as a bead of clear glass swells around its occupant.',
  find: {
    en: ['clear glass sphere inflating', 'transparent orb swelling', 'blown glass bubble', 'expanding glass shell'],
    zh: ['透明玻璃球膨胀', '吹制玻璃泡', '玻璃护罩扩张', '透明球体变大'],
  },
  events: ['spell.cast'],
  // At maximum rebound the rotated reflection quad reaches sqrt(2) times its half-size.
  timing: 'once', duration, extent: 1.6, extentMax: 3.26,
  kind: 'bubbles', objects: [], elemental: true,
  params: {
    radius: { default: 1.24, min: 0.7, max: 1.88, about: 'Radius in units when the glass has settled.' },
    inflate: { default: 0.94, min: 0.5, max: 1.12, about: 'Seconds for a bead to reach its widest point.' },
    thickness: { default: 0.053, min: 0.031, max: 0.085, about: 'Thickness of the glass wall relative to its size.' },
    arc: { default: 0.34, min: 0.17, max: 0.45, about: 'Span of the curved window reflected in the glass.' },
    breadth: { default: 0.077, min: 0.042, max: 0.109, about: 'Width of the highlights on the blown surface.' },
    angle: { default: 0.66, min: -1.15, max: 1.25, about: 'Direction of the window from vertical in radians.' },
    rebound: { default: 0.056, min: 0, max: 0.115, about: 'Extra radius at full breath; 0 for no overshoot.' },
  },
  variants: {
    bead: { about: 'A small quick bead of glass with a tight reflection.', params: { radius: 0.76, inflate: 0.56, arc: 0.2 }, speed: 1.3 },
    crystal: { about: 'A thick crystal globe with a wide reflection on the right.', params: { thickness: 0.082, angle: -0.85, arc: 0.42, breadth: 0.1 } },
    gossamer: { about: 'A large thin shell that fills slowly without bouncing.', params: { radius: 1.68, inflate: 1.1, thickness: 0.034, rebound: 0 }, speed: 0.83 },
  },
  build(fx) {
    const { radius, inflate, thickness, arc, breadth, angle, rebound } = fx.p as
      Record<'radius' | 'inflate' | 'thickness' | 'arc' | 'breadth' | 'angle' | 'rebound', number>;
    const flat = fx.look.solid > 0 ? 1 : 0;
    const calm = fx.reduced;
    const key = angle + (fx.rand.next() - 0.5) * 0.32;
    const end = inflate / duration;
    const blown = (u: number) => phase(u, 0, end);
    const release = (u: number) => phase(u, 0.74, 0.955);
    const size = (u: number) => {
      const start = calm ? 0.54 : 0.105;
      const spring = calm ? 0 : rebound * (1 - phase(u, end, end + 0.115));
      const growth = start + (1 + spring - start) * blown(u);
      return radius * Math.sqrt(fx.intensity) / 0.91 * growth * (1 - phase(u, 0.91, 0.975));
    };
    const rot = (u: number) => key + (calm ? 0 : 0.23 * (1 - blown(u)));
    const highlight = (u: number) => size(u) * (1 - phase(u, 0.887, 0.9));
    const alpha = (u: number) => flat ? 1 : 1 - release(u);
    fx.shape(glassWall, {
      name: 'wall', dur: duration, size, alpha, color: 'primary', color2: 'secondary', color3: 'core',
      rot: u => rot(u) - 0.644, glow: 0.08,
      p: { flat, thickness: u => thickness * (1.4 - 0.4 * blown(u)), loss: release },
    });
    // The far surface catches light later and on the opposite side of the sphere.
    fx.shape(glassReflection, {
      name: 'caustic', dur: duration, size: highlight, alpha, rot: u => rot(u) + Math.PI + 0.17,
      color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.17,
      p: {
        flat, pane: 0, distance: u => 0.69 + 0.054 * blown(u),
        arc: u => 1.34 * arc * (1 - phase(u, 0.76, 0.93)) + 0.001,
        breadth: u => breadth * (0.24 + 0.55 * phase(u, 0.13, end)) * (1 - release(u)) + 0.001,
      },
    });
    fx.shape(glassReflection, {
      name: 'window', dur: duration, size: highlight, alpha, rot,
      color: 'accent', color2: 'primary', color3: 'core', glow: 0.24,
      p: {
        flat, pane: 1, distance: u => 0.56 + 0.069 * blown(u),
        arc: u => arc * (0.54 + 0.46 * blown(u)) * (1 - phase(u, 0.8, 0.95)) + 0.001,
        breadth: u => breadth * (1 - release(u)) + 0.001,
      },
    });
    fx.sound('shield', { volume: 0.48 });
    fx.sound('pop', { at: inflate, volume: 0.19 });
  },
});
