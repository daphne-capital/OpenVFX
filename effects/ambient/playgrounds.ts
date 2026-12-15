import { bump, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';

/** One full swing, back and forth. 2 s is a whole number of drawings at 12 and at 15 frames a second. */
const PERIOD = 2;
/** Seconds the ending takes after stop(). */
const RELEASE = 0.6;
/** The seat never swings past this angle, however high it is pushed: the rope would go slack. */
const TOP = 1.45;
const TAU = Math.PI * 2;

/**
 * The seat's place at swing phase `phi` (radians, 0 at the lowest point going forward), for a rope `len` units long, a
 * swing `amp` radians high and a push `pump` that sends it higher forward than back. The origin is the lowest point of
 * the arc; the pivot is `len` above it.
 */
const swing = (phi: number, len: number, amp: number, pump: number): { pos: Vec2; angle: number } => {
  const s = Math.sin(phi);
  const angle = Math.max(-TOP, Math.min(TOP, amp * s * (1 + pump * s)));
  return { pos: [len * Math.sin(angle), len * (1 - Math.cos(angle))], angle };
};

export default defineEffect({
  id: 'ambient.playgrounds',
  title: 'Sunset swing',
  category: 'ambient',
  use: 'A swing in the evening light: a child pumping higher, the seat drawing a glowing trail through the haze. Play it on the dirt under the swing, as scenery, and stop it when the child gets off.',
  find: {
    en: ['swing', 'playground', 'sunset swing', 'child on a swing', 'swing trail', 'evening haze', 'childhood', 'pendulum', 'park'],
    zh: ['秋千', '游乐场', '夕阳', '荡秋千', '童年', '黄昏'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 3,
  center: [0, 1.3],
  // At the longest rope (3.2) and the widest swing the seat reaches 3.2 units to the side and the frame stands 3.3 up.
  extentMax: 4.6,
  params: {
    arcHeight: { default: 0.85, min: 0.35, max: 1.3, about: 'How high the swing goes, as the angle its rope reaches from straight down, in radians.' },
    ropeLength: { default: 2.4, min: 1.6, max: 3.2, about: 'Length of the ropes in units: a short, quick swing or a tall, slow-looking one.' },
    sunAngle: { default: 0.35, min: -0.1, max: 1.2, about: 'How high the evening sun sits behind the swing, as an angle above the horizon in radians.' },
    trailFade: { default: 0.5, min: 0.2, max: 0.9, about: 'How long the glowing trail behind the seat is, in seconds of swing: short is a comet, long wraps the whole arc.' },
    trailSteps: { default: 5, min: 2, max: 8, about: 'How many steps the trail fades in, each shorter and thinner than the one before. Rounded to a whole number.' },
    pump: { default: 0.15, min: 0, max: 0.5, about: 'How much higher each forward swing goes than each swing back, as the child pumps; 0 for an even swing.' },
    dust: { default: 10, min: 0, max: 26, about: 'How many puffs of dust the seat kicks up from the dirt each time it passes the bottom; 0 for none.' },
    haze: { default: 1, min: 0.5, max: 1.6, about: 'Size and strength of the evening sun and the motes drifting in its haze.' },
  },
  variants: {
    dusk: {
      about: 'Deep dusk: a violet sky, a low red sun and a long glowing trail.',
      colors: { primary: '#ff6a4a', secondary: '#5a2a8a', accent: '#ffb347', core: '#fff0c8' },
      params: { sunAngle: 0.05, trailFade: 0.8, haze: 1.4 },
    },
    highNoon: {
      about: 'Midday play: a small bright sun overhead, a short trail and a high, fast swing.',
      colors: ['#ffd23c', '#3a9bff', '#ffffff'],
      params: { sunAngle: 1.2, trailFade: 0.25, arcHeight: 1.15, haze: 0.6 },
    },
    gentle: {
      about: 'A slow, gentle swing for a toddler: low, even and quiet, with only a few motes.',
      params: { arcHeight: 0.45, pump: 0, trailSteps: 3, dust: 3 },
      speed: 0.7,
    },
    fireflies: {
      about: 'Night in the park: a pale moon, a green-gold trail and many motes drifting about.',
      colors: { primary: '#b8ff6a', secondary: '#2a6a5a', accent: '#fff08a', core: '#f4ffd8' },
      params: { haze: 1.6, sunAngle: 0.9, dust: 4 },
    },
    bareSeat: {
      about: 'Only the swing and its ropes: no trail, no dust and no haze.',
      parts: { trail: { off: true }, dust: { off: true }, haze: { off: true }, motes: { off: true } },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const L = fx.p.ropeLength;
    const A = fx.p.arcHeight;
    const pump = fx.p.pump;
    const TL = fx.p.trailFade;
    const steps = Math.max(2, Math.round(fx.p.trailSteps));
    const H = fx.p.haze;
    const soft = fx.look.edge > 0.2;
    const pix = fx.look.theme.pixel > 0;
    const chunk = Math.sqrt(fx.look.chunk);
    /** The seat at layer time u (0..1 over the period), `lag` seconds ago. */
    const at = (u: number, lag = 0): { pos: Vec2; angle: number } => swing(TAU * (u - lag / PERIOD), L, A, pump);
    const seat = (u: number): Vec2 => at(u).pos;
    const shrink = { size: keys([0, 1], [0.6, 0]) };
    // A ribbon is drawn at its alpha even at no width, so it goes out by alpha as well, once its width has closed.
    const closing = { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.45, 1], [0.5, 0]) };

    // The sun low behind the swing, and the haze round it. Where it sits is its angle above the horizon.
    const sa = fx.p.sunAngle;
    const sun: Vec2 = [0.2 + 1.3 * Math.cos(sa), 0.6 + 1.3 * Math.sin(sa)];
    if (soft) {
      fx.shape(glow, {
        name: 'haze', pos: sun, size: 1.5 * H, color: 'accent', color2: 'primary', glow: 1,
        alpha: (u) => (0.3 + 0.05 * Math.sin(TAU * u)) * Math.min(1, 0.6 + 0.4 * H), p: { power: 1.5 },
      });
    }
    fx.shape(disc, {
      name: 'haze', pos: sun, size: 0.5 * H * chunk, color: 'accent', color2: 'core', glow: 0.8,
      p: { radius: 0.7, bloom: 0.6 }, close: shrink,
    });

    // The packed dirt under the swing: a few flat dashes along the ground.
    for (let i = -3; i <= 3; i++) {
      fx.shape(disc, {
        name: 'ground', pos: [i * 0.55 + 0.13 * Math.sin(i * 7.3), -0.4 + 0.04 * Math.cos(i * 3.1)], size: [0.44 * chunk, 0.08 * chunk],
        color: 'secondary', color2: 'secondary', glow: 0, p: { radius: 0.55, bloom: 0 }, close: shrink,
      });
    }

    // The frame and ropes: the bar at the top, two ropes down to the seat. They ride the swing, so they are ribbons and shapes.
    fx.ribbon({
      name: 'frame', path: (s) => [-1.1 + 2.2 * s, L + 0.05], width: 0.16 * chunk, color: ['secondary', 'primary'], glow: 0, taper: () => 1, segments: 2, close: closing,
    });
    for (const side of [-1, 1]) {
      fx.ribbon({
        name: 'frame', path: (s, u) => {
          const p = seat(u);
          const a = at(u).angle;
          const x0 = side * 0.45;
          const x1 = p[0] + side * 0.2 * Math.cos(a);
          const y1 = p[1] + 0.06 + side * 0.2 * Math.sin(a);
          return [x0 + (x1 - x0) * s, L + (y1 - L) * s];
        },
        width: 0.09 * chunk, color: ['secondary', 'primary'], glow: 0, taper: () => 1, segments: 2, close: closing,
      });
    }

    // The glowing trail through the haze: the seat's own path a moment ago, cut into steps that each stand off the one
    // before, shorter and thinner. The newest step is hot, and the oldest thin and deep.
    const trailRoles = ['core', 'primary', 'accent', 'secondary'] as const;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * TL;
      const b = ((i + 0.82) / steps) * TL;
      const w = (0.34 * (1 - (0.75 * i) / steps)) * chunk;
      const role = trailRoles[i % trailRoles.length]!;
      fx.ribbon({
        name: 'trail', path: (s, u) => at(u, b - s * (b - a)).pos, width: w, color: [role, role === 'core' ? 'primary' : role],
        taper: (s) => 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, 0.15 + 0.85 * s)), glow: 0.9, segments: 8, close: closing,
      });
    }

    // The seat and the child on it, tilting with the rope.
    fx.shape(disc, {
      name: 'seat', pos: (u) => [seat(u)[0], seat(u)[1] + 0.02], size: [0.46 * chunk, 0.11 * chunk], rot: (u) => at(u).angle, color: 'primary', color2: 'secondary',
      glow: 0.3, p: { radius: 0.6, bloom: 0.2 }, close: shrink,
    });
    fx.shape(disc, {
      name: 'seat', pos: (u) => {
        const p = seat(u);
        const a = at(u).angle;
        return [p[0] - Math.sin(a) * 0.3, p[1] + Math.cos(a) * 0.3];
      },
      size: [0.19 * chunk, 0.3 * chunk], rot: (u) => at(u).angle, color: 'core', color2: 'accent', glow: 0.4, p: { radius: 0.6, bloom: 0.3 }, close: shrink,
    });

    // Dust kicked off the dirt each time the seat passes the bottom, going forward and back.
    if (fx.p.dust >= 1) {
      for (const t of [0, PERIOD / 2]) {
        fx.sprites({
          name: 'dust', sprite: 'puff', at: t, count: fx.p.dust * n, emit: 0.12, life: [0.35, 0.65], from: { shape: 'line', from: [-0.5, -0.38], to: [0.5, -0.38] },
          dir: Math.PI / 2, spread: 1.4, speed: [0.5, 1.6], gravity: 1.2, drag: 2, size: [0.08 * chunk, 0.16 * chunk], sizeOver: bump(0.25),
          alphaOver: pix ? undefined : fade(0.1, 0.5), color: ['secondary', 'accent'], glow: 0,
        });
      }
    }

    // Motes drifting in the haze: warm specks turning up and drifting away.
    fx.sprites({
      name: 'motes', sprite: 'mote', rate: 6 * H * n, life: [1, PERIOD], from: { shape: 'box', w: 2 * L * 0.8, h: 0.8 * L, at: [0, 0.55 * L] },
      dir: Math.PI / 2, spread: 3, speed: [0.05, 0.3], gravity: -0.15, drag: 0.3, wobble: { amp: 0.15, freq: 1 },
      size: [0.04 * chunk, 0.09 * chunk], sizeOver: pix ? keys([0, 0.3], [0.2, 1], [0.8, 0.8], [1, 0]) : keys([0, 0.3], [0.2, 1], [0.8, 0.8], [1, 0.2]),
      alphaOver: pix ? undefined : fade(0.2, 0.4), color: ['core', 'accent', 'primary'], glow: 1, close: shrink,
    });

    fx.light({ name: 'light', pos: sun, color: 'accent', radius: 3 * L, intensity: (u) => 0.5 + 0.1 * Math.sin(TAU * u) });
    fx.sound('sweep', { loop: true, volume: 0.25 });
  },
});
