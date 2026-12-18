import { clamp01, defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { dewGlint } from '../../shapes/grass-glint.ts';

type Params = 'length' | 'tufts' | 'height' | 'bend' | 'recovery' | 'glints' | 'radius' | 'wake' | 'curl';

function meadow(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const phase = fx.rand.next() * TAU;
  const ground = (t: number) => p.curl * Math.sin(TAU * (t - 0.16)) - p.height * 0.58;
  const x = (t: number) => (t - 0.5) * p.length;
  const close = { size: keys([0, 1], [0.18, 0.88], [0.72, 0]), alpha: keys([0, 1], [0.34, 1], [0.68, 0]) };
  const tufts = Math.round(p.tufts * (0.72 + 0.28 * k));
  // A bend front goes through the roots, then each blade springs slightly past upright.
  for (let i = 0; i < tufts; i++) {
    const t = (i + 0.2 + fx.rand.next() * 0.6) / tufts;
    const root = ground(t) + (fx.rand.next() - 0.5) * p.height * 0.36;
    const tall = p.height * (0.74 + 0.45 * fx.rand.next()) * (0.75 + 0.25 * clamp01(6 * Math.min(t, 1 - t)));
    for (let j = -1; j <= 1; j++) {
      const lean = j * 0.52 + (fx.rand.next() - 0.5) * 0.36;
      const blade = tall * (j === 0 ? 1 : 0.53 + 0.37 * fx.rand.next());
      const offset = j * 0.045 * p.height;
      const delay = t * 0.84 + 0.018 * fx.rand.next();
      fx.ribbon({
        name: 'grass', segments: 6, width: (0.08 + fx.rand.next() * 0.055) * k * Math.sqrt(p.height),
        color: j === 0 ? ['secondary', 'primary', 'accent'] : j < 0 ? ['secondary', 'secondary', 'primary'] : ['primary', 'accent'],
        taper: s => (1 - s) * (0.84 + 1.65 * s), close,
        path(s, u) {
          const age = ((u - delay + 1.05) % 1) / p.recovery;
          const press = Math.min(1, age * 6) * Math.pow(1 - clamp01((age - 0.25) / 0.75), 2);
          const spring = 0.16 * Math.sin(Math.PI * clamp01((age - 0.74) / 0.26));
          const bend = calm ? 0 : p.bend * (press - spring);
          const sway = (calm ? 0.018 : 0.09) * Math.sin(phase + TAU * (u - t));
          const dx = (lean + sway) * (1 - 0.8 * bend) * s * s + bend * s;
          return [x(t) + offset + blade * dx, root + blade * s * (1 - bend * (0.68 + 0.24 * s))];
        },
      });
    }
  }

  const pathY = (t: number) => ground(t) + p.height * (1.08 + 0.12 * Math.sin(phase + TAU * 2 * t));
  const wave = (u: number) => calm ? 0.6 + 0.025 * Math.sin(u * TAU) : u;
  // Split the wake at the loop seam so it never draws a line back across the field.
  for (const lap of [0, 1]) {
    fx.ribbon({
      name: 'wake', width: p.radius * 0.32 * k, color: ['accent', 'primary', 'accent'], segments: 24,
      glow: 0.72, close, taper: s => Math.sin(Math.PI * s),
      path(s, u) {
        const t = clamp01((wave(u) + lap - (1 - s) * p.wake) / 0.84);
        return [x(t), pathY(t)];
      },
      tail: u => clamp01(1 - (wave(u) + lap) / p.wake),
      head: u => clamp01(1 - (wave(u) + lap - 0.84) / p.wake),
    });
  }
  const count = Math.max(3, Math.round(p.glints * k));
  for (let i = 0; i < count; i++) {
    const lag = i / count;
    const jitter = i === 0 ? 0 : (fx.rand.next() - 0.5) * p.height * 0.52;
    const twinkle = TAU * fx.rand.next();
    const size = p.radius * k * (i === 0 ? 1.48 : (0.74 + fx.rand.next() * 0.36) * (1 - 0.48 * lag));
    const travel = (u: number) => ((wave(u) + 1 - p.wake * lag) % 1) / 0.84;
    fx.shape(dewGlint, {
      name: 'glints', color: i % 2 ? 'secondary' : 'primary', color2: 'core', glow: 0.85, close,
      pos(u) {
        const t = travel(u);
        return [x(t), pathY(t) + jitter];
      },
      size(u) {
        const t = travel(u);
        const shine = calm ? 0.87 + 0.13 * Math.cos(twinkle + TAU * u) : 0.84 + (i === 0 ? 0.12 : 0.26) * Math.cos(twinkle + TAU * 3 * u);
        // Pad the quad for antialiasing as the points shrink to subpixel size.
        return 1.55 * size * shine * clamp01(Math.min(t, 1 - t) * 14);
      },
      rot: u => 0.15 * Math.sin(twinkle + TAU * u), p: { haze: fx.look.solid > 0 ? 0 : 0.67 },
    });
  }
  fx.sound('sparkle', { volume: 0.16, loop: true });
}

export default defineEffect({
  id: 'trail.grass-glint', title: 'Grass glint trail', category: 'trail',
  use: 'Place at the centre of a grassy path to show tiny glints skimming the tips as the blades bend and recover.',
  find: {
    en: ['tiny glint trail over grass', 'sparkling meadow path', 'dew glints on grass', 'grass tips twinkling'],
    zh: ['草地微光拖尾', '草尖闪光', '掠过草丛的星光', '露珠闪烁'],
  },
  events: ['ambient.fireflies'], timing: 'loop', duration: 3, release: 0.5,
  extent: 2.85, extentMax: 3.85, kind: 'trail', objects: ['grass'], elemental: true,
  params: {
    length: { default: 4.4, min: 3.2, max: 5.6, about: 'Distance the light travels across the meadow.' },
    tufts: { default: 16, min: 9, max: 22, about: 'Number of little fans of grass along the path.' },
    height: { default: 0.77, min: 0.48, max: 1.1, about: 'Height of the standing grass blades.' },
    bend: { default: 0.44, min: 0.12, max: 1, about: 'How far the light presses the blades towards the ground.' },
    recovery: { default: 0.28, min: 0.15, max: 0.52, about: 'Fraction of a cycle before a bent blade stands upright again.' },
    glints: { default: 9, min: 4, max: 15, about: 'Number of tiny reflections following the leading glint.' },
    radius: { default: 0.21, min: 0.13, max: 0.34, about: 'Size of the glints and thickness of the thread between them.' },
    wake: { default: 0.35, min: 0.22, max: 0.55, about: 'Fraction of a cycle the tail trails behind the leading light.' },
    curl: { default: 0.23, min: 0.06, max: 0.45, about: 'Height of the rolling rise in the path.' },
  },
  variants: {
    glowingLoop: {
      about: 'A long luminous lime wake repeats across dense grass to guide the way at night.',
      colors: ['#54d880', '#155746', '#ddfa73', '#fffdd4'], params: { radius: 0.31, glints: 14, tufts: 20, wake: 0.53 },
      parts: { wake: { glow: 1.4 } },
    },
    springBack: {
      about: 'Tall grass flattens in a moving track and slowly springs back after the traveller passes.',
      colors: ['#78ac42', '#325e37', '#c9dd70'], speed: 0.74,
      params: { bend: 1, recovery: 0.5, height: 1.06, curl: 0.08 },
      parts: { glints: { off: true }, wake: { off: true } },
    },
    frost: {
      about: 'Sparse, large icy reflections skim low frozen turf in a short quick run.',
      colors: ['#349ac4', '#334c96', '#8cdaf6'], speed: 1.32,
      params: { tufts: 15, height: 0.7, glints: 5, radius: 0.33, wake: 0.23, length: 4.1 },
    },
  },
  build(fx) { meadow(fx, false); },
  reduced(fx) { meadow(fx, true); },
});
