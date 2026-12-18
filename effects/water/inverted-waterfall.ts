import { defineEffect, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';

type Params = 'height' | 'width' | 'flare' | 'ripple' | 'rush' | 'spray' | 'foam';
const tau = Math.PI * 2;

function makeBuild(calm: boolean) {
  return function build(fx: Fx<Params>) {
    const { height, width, flare, ripple, rush, spray, foam } = fx.p as Record<Params, number>;
    const strength = Math.sqrt(fx.intensity);
    const breadth = width * (0.8 + 0.2 * strength);
    const phase = fx.rand.next();
    const drift = calm ? 0.22 : 1;
    const close = {
      size: keys([0, 1], [0.25, 0.84], [0.7, 0], [1, 0]),
      alpha: keys([0, 1], [0.4, 1], [0.69, 0], [1, 0]),
    };
    const settle = { size: keys([0, 1], [0.32, 0], [1, 0]) };

    // The near and far halves of the source pool pull in towards the throat.
    for (let i = 0; i < 4; i++) {
      const side = i % 2 ? 1 : -1;
      const reach = breadth * (i < 2 ? 1.12 : 0.87);
      fx.ribbon({ name: 'pool', close, segments: 16, width: breadth * (i < 2 ? 0.061 : 0.041),
        path: (s, u) => {
          const a = (s - 0.5) * 2.95 + 0.18 * Math.sin(tau * (u + phase)) * drift;
          const r = reach * (1 + 0.035 * drift * Math.sin(tau * (2 * s + u + i / 4)));
          return [r * Math.sin(a), side * r * 0.134 * Math.cos(a) - 0.025];
        }, taper: s => Math.sin(Math.PI * s) ** 0.65,
        color: i < 2 ? ['secondary', 'primary', 'secondary'] : ['primary', 'core', 'accent'], glow: 0.12 });
    }

    // A continuous sheet behind the broken strands keeps the water connected below the lip.
    fx.ribbon({ name: 'curtain', segments: 38, close, width: breadth, glow: 0.04,
      path: (s, u) => [breadth * (0.08 * s * s + ripple * 0.38 * drift * Math.sin(tau * (s * 1.25 - u + phase))), height * 0.824 * s],
      taper: s => (0.96 + 0.7 * (1 - s) ** 9 + flare * 0.58 * s ** 4) * (1 - s ** 6),
      color: ['primary', 'accent', 'accent', 'primary'] });

    // An expanding foot, a narrow middle and a ragged lip shared by each run of water and its highlights.
    for (let i = 0; i < 9; i++) {
      const lane = (i - 4) / 4;
      const bias = fx.rand.next();
      const top = height * (0.84 + 0.13 * bias + 0.03 * Math.cos(i * 2.4));
      const x = lane * breadth * 0.45;
      const path = (s: number, u: number): Vec2 => {
        const wave = tau * (s * 1.35 - u + phase);
        const sway = ripple * (0.44 * Math.sin(wave) + 0.22 * Math.sin(2 * wave + i * 0.6) +
          0.34 * Math.sin(tau * (s * 3 - u + bias))) * (0.45 + 0.55 * drift);
        const bend = 1 + 0.96 * (1 - s) ** 10 + flare * s ** 4;
        return [x * bend + breadth * (sway + 0.09 * s * s),
          top * s * (1 + 0.031 * drift * Math.sin(tau * (u + bias))) - 0.035];
      };
      fx.ribbon({ name: i % 2 ? 'folds' : 'curtain', path, width: breadth * (i % 2 ? 0.077 : 0.128),
        taper: s => (1 + 0.78 * (1 - s) ** 6) * (1 - s ** 7) ** 0.65,
        segments: 21, close, glow: 0.07,
        color: i % 2 ? ['primary', 'accent', 'primary'] : ['secondary', 'primary', 'secondary'] });

      for (let j = 0; j < 2; j++) {
        const offset = (j * 0.5 + bias) % 1;
        const rise = (u: number) => ((offset + (calm ? 1 : 2) * u) % 1) ** rush;
        const length = 0.15 + 0.18 * fx.rand.next();
        fx.ribbon({ name: 'currents', close, segments: 7,
          path: (s, u) => path(Math.max(0, Math.min(1, rise(u) + (s - 0.65) * length)), u),
          taper: s => Math.sin(Math.PI * s) ** 0.55 * (0.38 + s),
          width: u => breadth * (j ? 0.05 : 0.095) * Math.sin(Math.PI * rise(u)) ** 0.55,
          color: j ? ['accent', 'core'] : ['primary', 'core', 'core'], glow: 0.28 });
      }
    }

    fx.sprites({ name: 'foam', sprite: 'mote', rate: 96 * fx.intensity, life: [0.26, 0.5],
      from: { shape: 'box', w: breadth * 1.65, h: 0.13, at: [0, 0.035] },
      gravity: -2.3 * drift, speed: [0.08, 0.55 * drift], dir: Math.PI / 2, spread: 1.45,
      size: [foam * 0.45, foam], sizeOver: keys([0, 0], [0.22, 1], [0.55, 0.84], [1, 0]),
      color: ['primary', 'core', 'accent'], glow: 0.26, close: settle });
    fx.sprites({ name: 'spray', sprite: 'spark', rate: spray * fx.intensity, life: [0.29, 0.5],
      from: { shape: 'box', w: breadth * (0.86 + flare * 0.74), h: height * 0.095, at: [breadth * 0.07, height * 0.885] },
      dir: Math.PI / 2, spread: 1.16, speed: [height * 0.23 * drift, height * 0.51 * drift], gravity: -height * 0.65 * drift,
      size: [0.05 * strength, 0.096 * strength], aspect: [1.15, 2.1], close: settle,
      sizeOver: keys([0, 0], [0.27, 1], [0.59, 0.86], [1, 0]), color: ['primary', 'core', 'accent'], glow: 0.32 });
    fx.sound('rain', { loop: true, volume: Math.min(0.82, 0.46 * strength) });
  };
}

export default defineEffect({
  id: 'water.inverted-waterfall', title: 'Inverted waterfall', category: 'water',
  use: 'Place at the waterline where a pool flows upward into a skyward curtain of spray.',
  find: {
    en: ['inverted waterfall climbing skyward', 'reverse waterfall', 'water flowing uphill', 'rising cascade', 'anti-gravity waterfall'],
    zh: ['倒流的瀑布', '逆流而上的瀑布', '向天空升起的水幕', '反重力瀑布'],
  },
  events: ['portal.open'], kind: 'liquid', objects: [], elemental: true,
  timing: 'loop', duration: 2, attack: 0.16, release: 0.62, center: [0, 2.1], extent: 2.65, extentMax: 3.65,
  params: {
    height: { default: 4.15, min: 3.1, max: 5.1, about: 'Height of the waterfall above the pool.' },
    width: { default: 1.65, min: 1.05, max: 2.35, about: 'Width of the water at its narrow waist.' },
    flare: { default: 0.53, min: 0.1, max: 1.1, about: 'How far the top fans out as the water breaks apart.' },
    ripple: { default: 0.079, min: 0.025, max: 0.15, about: 'Sideways curl of each fold of water.' },
    rush: { default: 1.4, min: 0.8, max: 2.2, about: 'How strongly the streaks accelerate towards the sky.' },
    spray: { default: 68, min: 24, max: 125, about: 'Number of airborne droplets shed each second.' },
    foam: { default: 0.114, min: 0.06, max: 0.19, about: 'Size of the bubbles rolling over the source pool.' },
  },
  variants: {
    spring: { about: 'A narrow slow spring with a quiet surface for a hidden grotto.', speed: 0.7, params: { width: 1.05, height: 3.25, spray: 30, ripple: 0.04, foam: 0.075 } },
    torrent: { about: 'A broad turbulent cataract that breaks into heavy spray.', speed: 1.2, params: { width: 2.25, flare: 0.92, spray: 122, foam: 0.17, rush: 1.9 } },
    moonlit: { about: 'A tall indigo veil with silver streaks for a moonlit lake.', colors: ['#6091eb', '#323576', '#a5eaff', '#effaff'], params: { height: 4.85, flare: 0.18, ripple: 0.046, width: 1.38 } },
  },
  build: makeBuild(false), reduced: makeBuild(true),
});
