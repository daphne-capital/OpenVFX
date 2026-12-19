import { defineEffect, fade, keys, TAU } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { powderMoth, wickFire } from '../../shapes/dusty-moth-circling-flame.ts';

type Param = 'radius' | 'depth' | 'span' | 'beats' | 'dust' | 'grain' | 'flameSize' | 'breadth';

export default defineEffect({
  id: 'ambient.dusty-moth-circling-flame',
  title: 'Dusty moth circling a flame',
  category: 'ambient',
  use: 'Place at the centre of a candle flame for a single night moth shedding powder with every wingbeat.',
  find: {
    en: ['dusty moth circling flame', 'moth shedding wing dust', 'powdery moth fluttering around candlelight', 'insect drawn to fire'],
    zh: ['飞蛾绕火', '飞蛾扑火', '飞蛾绕着烛火飞舞', '蛾翼洒落鳞粉'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop', duration: 3, release: 0.65,
  extent: 2.35, extentMax: 3,
  kind: 'orbit', objects: ['moth'], elemental: true,
  params: {
    radius: { default: 1.56, min: 1.32, max: 1.96, about: 'Mean distance from the flame on the long axis.' },
    depth: { default: 0.77, min: 0.61, max: 1, about: 'Height of the flight ellipse relative to its width.' },
    span: { default: 0.64, min: 0.46, max: 0.82, about: 'Half the width of the moth with both wings open.' },
    beats: { default: 12, min: 7, max: 16, about: 'Whole wingbeats and releases of powder per circuit.' },
    dust: { default: 9, min: 4, max: 16, about: 'Grains of loose wing powder shaken off per beat.' },
    grain: { default: 0.065, min: 0.04, max: 0.095, about: 'Size of the largest flakes of wing dust.' },
    flameSize: { default: 0.88, min: 0.58, max: 1.08, about: 'Size of the central flame and its light.' },
    breadth: { default: 0.92, min: 0.6, max: 1.24, about: 'Width of the flame from a thin taper to a broad tongue.' },
  },
  variants: {
    candle: {
      about: 'A small russet moth shakes fine gold powder over a slender candle flame.',
      colors: ['#ffb83f', '#a43827', '#f39e68', '#fff8c4'], params: { span: 0.48, breadth: 0.62, radius: 1.35, grain: 0.045 },
    },
    ghostFire: {
      about: 'A pale moth glides in a wide, slow circle around a blue spirit flame.',
      colors: ['#59edff', '#36449d', '#bbffe3', '#faffff'], speed: 0.72, params: { radius: 1.94, depth: 0.64, span: 0.8, beats: 7, dust: 5 },
    },
    cinderDance: {
      about: 'A frantic moth scatters thick flecks over a gusty fire.',
      params: { beats: 15, dust: 15, grain: 0.083, depth: 0.96, flameSize: 1.04, breadth: 1.16 }, speed: 1.16,
    },
  },
  build(fx) {
    const { radius, depth, span, beats, dust, grain, flameSize, breadth } = fx.p as Record<Param, number>;
    const calm = fx.reduced;
    const phase = fx.rand.range(0, TAU);
    const tilt = fx.rand.range(0, TAU);
    const wingbeats = Math.round(beats);
    const k = Math.sqrt(fx.intensity);
    const close = { size: keys([0, 1], [0.17, 0.94], [0.74, 0]) };
    const angle = (u: number) => phase + (calm ? 0.11 * Math.sin(TAU * u) : TAU * u + 0.12 * Math.sin(3 * TAU * u + tilt));
    const position = (u: number): Vec2 => {
      const a = angle(u);
      const r = radius * (1 + 0.09 * Math.sin(3 * a + tilt) + 0.04 * Math.cos(5 * a));
      return [r * Math.cos(a), depth * r * Math.sin(a) + 0.1 * Math.cos(2 * a + tilt)];
    };
    const flicker = (u: number) => TAU * (calm ? 1 : 4) * u + tilt;
    const flame = (u: number) => flameSize * (0.88 + 0.12 * k + (calm ? 0.01 : 0.05) * Math.sin(flicker(u)));
    if (fx.look.edge > 0.2) {
      fx.shape(glow, {
        name: 'flame', size: u => 1.92 * flame(u), color: 'secondary', color2: 'primary',
        glow: 0.86, alpha: 0.63, p: { power: 2.3 }, close,
      });
    }
    fx.shape(wickFire, {
      name: 'flame', size: flame, color: 'primary', color2: 'secondary', color3: 'core',
      p: { breadth, curl: flicker }, glow: 0.34, close,
    });

    // Each downstroke frees a cloud of scales. Once loose, they drift independently of the moth.
    const scaleSize = grain * (fx.look.edge > 0.2 ? 1.78 : 0.83);
    for (let i = 0; i < wingbeats; i++) {
      const u = (i + 0.24) / wingbeats;
      const [x, y] = position(u);
      const reach = span * 0.38;
      const drift = fx.rand.range(-0.24, 0.24) * span;
      const dx = drift * Math.cos(angle(u));
      const dy = drift * Math.sin(angle(u));
      fx.sprites({
        name: 'dust', at: u * fx.duration, count: dust * fx.intensity, emit: 0.5 * fx.duration / wingbeats,
        from: { shape: 'disc', at: [x + dx, y + dy], r: reach },
        sprite: 'mote', life: [0.49, 0.96], gravity: 0.92, speed: [0.06, 0.33], drag: 0.72,
        size: [scaleSize * 0.54, scaleSize], sizeOver: keys([0, 0.72], [0.2, 1], [0.82, 0.64], [1, 0]),
        color: ['core', 'accent', 'primary'], alphaOver: fade(0.1, 0.56), glow: 0.42,
        close: { size: keys([0, 1], [0.33, 0]) },
      });
    }
    fx.shape(powderMoth, {
      name: 'moth', pos: position, rot: u => angle(u) + 0.26 * Math.sin(3 * angle(u) + tilt),
      size: u => span * (1 - 0.09 * Math.sin(angle(u))), color: 'accent', color2: 'secondary', color3: 'core',
      p: {
        spread: u => calm ? 0.91 + 0.04 * Math.sin(TAU * u) : 0.77 + 0.23 * Math.cos(wingbeats * TAU * u),
        bank: u => 0.085 * Math.sin(2 * angle(u) + tilt),
      },
      close: { size: keys([0, 1], [0.15, 0.88], [0.58, 0]) },
    });
    fx.sound('charge', { loop: true, pitch: 0.83, volume: 0.055 });
  },
});
