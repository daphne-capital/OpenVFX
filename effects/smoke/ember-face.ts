import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { smokeVisage } from '../../shapes/smoke-visage.ts';

function apparition(motion: number) {
  return function build(fx: Fx) {
    const { radius, spin, curl, count, fleck, glare, bite } = fx.p as Record<
      'radius' | 'spin' | 'curl' | 'count' | 'fleck' | 'glare' | 'bite', number>;
    const k = Math.sqrt(fx.intensity);
    const span = k * radius;
    const phase = fx.rand.angle();
    const turn = spin * motion;
    const flat = fx.look.solid > 0;
    const swell = keys([0, 0.29], [0.16, 0.91], [0.36, 1], [0.68, 1.04], [1, 1.11]);
    const peel = keys([0, 0], [0.56, 0], [0.75, 0.32], [0.91, 0.92], [1, 1.55]);

    const smokeWidth = keys([0, 0], [0.21, 1], [0.55, 0.86], [0.86, 0.3], [1, 0]);
    fx.sprites({
      name: 'smoke', emit: 1.03, count: count * 0.72 * fx.intensity, sprite: 'puff',
      from: { shape: 'ring', r: 0.44 * span }, life: [0.52, 0.96],
      speed: [0.18 * span, 0.69 * span], orbit: [0.36 * turn, 0.63 * turn],
      gravity: -0.86 * motion * k, drag: 2.2,
      size: [span * (0.061 + curl * 0.24), span * (0.12 + curl * 0.65)],
      sizeOver: keys([0, 0], [0.31, 1], [0.61, 0.89], [1, 0]),
      alpha: flat ? 0.76 : 0.52, color: ['primary', 'secondary', 'secondary'], glow: 0,
    });

    // Different starting radii let the coils feed into the head instead of tracing a ring.
    for (let i = 0; i < 5; i++) {
      const start = phase + i * 1.257 + 0.16 * Math.sin(i * 3.7 + phase);
      const drift = 0.053 * Math.sin(start * 2.3);
      fx.ribbon({
        name: 'wisps', at: i * 0.038, dur: 1.72, segments: 44,
        tail: keys([0, 0], [0.62, 0], [0.83, 0.34], [0.97, 1]),
        path: (s, u) => {
          const a = start + turn * u + 3.1 * s + 0.12 * Math.sin(9 * s + turn * u);
          const r = span * (0.93 + drift - 0.55 * s + 0.05 * Math.sin(8 * s + start)) * swell(u);
          return [r * Math.cos(a), r * Math.sin(a)];
        },
        width: u => curl * span * smokeWidth(u) * (0.68 + drift * 3),
        taper: s => Math.sin(Math.PI * s) * (0.85 + 0.36 * Math.sin(17 * s + start) + 0.16 * Math.cos(31 * s)),
        color: i % 2 ? ['secondary', 'primary', 'secondary'] : ['primary', 'secondary', 'accent'],
        alpha: flat ? 1 : 0.58, glow: 0.12,
      });
    }
    fx.shape(smokeVisage, {
      name: 'face', dur: 1.91,
      size: u => span * swell(u) * (1 - 0.5 * Math.max(0, peel(u) - 0.75)),
      rot: u => 0.065 * Math.sin(phase + turn * u),
      color: 'secondary', color2: 'primary', color3: 'accent',
      p: { phase, turn: u => turn * u, bite, glare, erode: peel },
      alpha: keys([0, 0], [0.15, 1], [0.79, 1], [0.98, 0]), glow: 0.04,
    });
    fx.sprites({
      name: 'embers', at: 0.12, emit: 1.14, count: count * fx.intensity,
      from: { shape: 'ring', r: 0.53 * span }, sprite: 'spark', life: [0.38, 0.81],
      speed: [0.2 * span, 0.88 * span], orbit: [turn * 0.57, turn * 0.91], drag: 1.5,
      gravity: -1.2 * motion * k, size: [fleck * k * 0.66, fleck * k * (flat ? 1.13 : 1.48)], aspect: [1.2, 2.6],
      sizeOver: keys([0, 0], [0.16, 1], [0.53, 0.76], [1, 0]),
      color: ['core', 'accent', 'primary'], glow: 0.82,
    });
    fx.sound('hit', { at: 0.22, pitch: 0.56, volume: 0.36 });
  };
}

export default defineEffect({
  id: 'smoke.ember-face',
  title: 'Swirling smoke face with embers',
  category: 'smoke',
  kind: 'vapour', objects: [],
  use: 'Centre on a vanishing enemy to reveal a grinning face in curling smoke before it breaks up into embers.',
  find: {
    en: ['swirling smoke face embers', 'ghost face in smoke', 'grinning smoke apparition', 'smoky face with burning eyes', 'cinder spirit'],
    zh: ['旋转烟雾鬼脸与余烬', '烟雾中的鬼脸', '火星环绕的烟魂', '燃烧双眼', '烟雾狞笑'],
  },
  events: ['death.enemy', 'death.boss'],
  timing: 'once', duration: 2.18, extent: 2.15, extentMax: 2.76, elemental: true,
  params: {
    radius: { default: 1.75, min: 1.22, max: 2.25, about: 'Radius of the face and the wisps curling around it.' },
    spin: { default: 3.65, min: 1.2, max: 5.8, about: 'Radians the smoke turns during the apparition.' },
    curl: { default: 0.145, min: 0.075, max: 0.23, about: 'Thickness of each curl relative to the face.' },
    count: { default: 52, min: 18, max: 96, about: 'Number of embers spiralling off the cheeks.' },
    fleck: { default: 0.066, min: 0.043, max: 0.096, about: 'Half-width of the biggest burning flecks.' },
    glare: { default: 1, min: 0.55, max: 1.52, about: 'How widely the glowing eyes open.' },
    bite: { default: 1, min: 0.68, max: 1.52, about: 'How far the ends of the smouldering grin split apart.' },
  },
  variants: {
    inferno: { about: 'A furious orange face throws a storm of hot cinders.', colors: ['#e74920', '#461a31', '#ffcb46'], params: { spin: 5.3, count: 90, glare: 1.4, bite: 1.38 } },
    wraith: { about: 'A narrow-eyed blue spirit forms slowly in fine threads of mist.', colors: ['#7aa9df', '#25184d', '#89ffec'], speed: 0.72, params: { spin: 1.8, curl: 0.085, count: 21, glare: 0.61 } },
    imp: { about: 'A small, quick green grimace appears in a thick knot of fumes.', scale: 0.68, speed: 1.38, colors: ['#55ac75', '#28103d', '#def55c'], params: { curl: 0.215, bite: 1.51, fleck: 0.089 } },
  },
  build: apparition(1), reduced: apparition(0.18),
});
