import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { serpentPlate, serpentSkull } from '../../shapes/tech-silver-serpent-exhaust.ts';

type Control = 'links' | 'bend' | 'girth' | 'beats' | 'radius' | 'thrust' | 'lift';

function vent(fx: Fx<Control>, calm: boolean): void {
  const { links, bend, girth, beats, radius, thrust, lift } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const count = Math.round(links);
  const chugs = Math.round(beats);
  const tau = 2 * Math.PI;
  const phase = fx.rand.next() * tau;
  const pose = keys([0, 0], [0.1, 1], [0.73, 1], [0.91, 0]);
  const wave = (s: number, u: number) => -0.88 * s - bend * Math.sin(tau * s)
    + (calm ? 0.055 : 0.31) * Math.sin(phase + tau * (u * 1.6 - s)) * Math.sin(2.5 * s);
  const step = 3.28 / count;
  const length = (i: number, u: number) => Math.hypot(step, wave(i / count, u) - wave((i + 1) / count, u));
  const quad = 1.19 * k; // Include the transparent border of both metal shapes.
  const metal = fx.recoloured('serpent') ? 0 : 0.93;

  // Each sleeve spans two consecutive hinges. Fit its length and angle to those
  // hinges rather than laying equal-size discs along the moving spine.
  for (let i = count - 1; i >= 0; i--) {
    const a = i / count;
    const b = (i + 1) / count;
    const thickness = girth * (0.36 - 0.24 * a * a);
    fx.shape(serpentPlate, {
      name: 'serpent', dur: 2.4,
      pos: u => [-(a + b) * 1.64 * k * pose(u), (-0.41 + (wave(a, u) + wave(b, u)) / 2) * k * pose(u)],
      rot: u => Math.atan2(wave(a, u) - wave(b, u), step),
      size: [u => (length(i, u) * 0.89 + thickness * 0.08) * pose(u) * quad, u => thickness * pose(u) * quad],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { silver: metal, glint: u => Math.sin(phase + tau * (u - a)) },
    });
  }
  fx.shape(serpentSkull, {
    name: 'serpent', dur: 2.4, pos: u => [0.55 * k * pose(u), -0.41 * k * pose(u)],
    size: [u => 0.65 * quad * pose(u), u => 0.47 * quad * pose(u)],
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { silver: metal, gape: u => (calm ? 0.02 : 0.065) * (1 + Math.sin((u * 2.4 - 0.27) * tau * (chugs - 1) / 1.05)) },
  });

  // Compress the gas into packets, with fine spray leading the heavier vapour.
  const cloud = radius * k * (flat ? 0.76 : 1.28);
  const jet = thrust * k * (calm ? 0.61 : 1);
  for (let j = 0; j < chugs; j++) {
    const at = 0.27 + j * 1.05 / (chugs - 1);
    const pressure = 0.87 + 0.26 * fx.rand.next();
    fx.sprites({
      name: 'jets', at, sprite: 'spark', count: 5 * fx.intensity, emit: 0.048,
      life: [0.17, 0.32], dir: 2.28, spread: 0.48, gravity: -lift, drag: 2.7,
      speed: [2.7 * jet, 4.2 * jet], size: [0.048 * k, 0.086 * k], aspect: [1.4, 2.7],
      sizeOver: keys([0, 0.58], [0.19, 1], [0.85, 0]),
      color: ['core', 'accent', 'secondary'], glow: flat ? 0 : 0.72,
    });
    fx.sprites({
      name: 'puffs', at: at + 0.025, sprite: 'puff', count: 7 * fx.intensity, emit: 0.088,
      from: { shape: 'disc', at: [0, 0], r: 0.055 * k },
      life: [0.65, 0.92], dir: 2.52, spread: 0.35, drag: 2.1, gravity: -lift * k,
      speed: [3.3 * jet * pressure, 4.7 * jet * pressure], rot: [0, tau], spin: [-1.4, 1.4],
      size: [cloud * 0.72, cloud * 1.14],
      sizeOver: flat ? keys([0, 0.19], [0.32, 1], [0.58, 1.16], [0.91, 0])
        : u => 0.24 + 1.18 * ease.outCubic(u),
      color: ['core', 'accent', 'primary', 'secondary', 'secondary'], alpha: flat ? 1 : 0.82,
      alphaOver: flat ? 1 : fade(0.08, 0.42), glow: 0,
    });
    fx.sound('pop', { at, pitch: 0.54 * pressure, volume: 0.31 });
  }
}

export default defineEffect({
  id: 'tech.silver-serpent-exhaust',
  title: 'Silver serpent exhaust', category: 'tech',
  use: 'Place at the neck vent of a right-facing mechanical snake as it flexes and fires a train of exhaust puffs.',
  find: {
    en: ['articulated silver serpent exhaust puffs', 'mechanical snake', 'segmented metal viper', 'robot serpent steam vent', 'pulsing exhaust smoke'],
    zh: ['银色机械蛇排气', '关节蛇', '金属蛇喷烟', '蒸汽脉冲', '尾气烟团'],
  },
  events: ['spawn'], timing: 'once', duration: 2.4,
  kind: 'vapour', objects: ['serpent'], center: [-1.08, 0.14], extent: 2.55, extentMax: 3.4,
  params: {
    links: { default: 12, min: 8, max: 14, about: 'Number of interlocking armour plates from neck to tail.' },
    bend: { default: 0.59, min: 0.28, max: 0.84, about: 'Depth of the S bend along the articulated spine.' },
    girth: { default: 1, min: 0.72, max: 1.28, about: 'Thickness of the tapered metal sleeves.' },
    beats: { default: 4, min: 2, max: 6, about: 'Number of pressure strokes in the exhaust sequence.' },
    radius: { default: 0.32, min: 0.19, max: 0.45, about: 'Size of the rolling clouds leaving the vent.' },
    thrust: { default: 1, min: 0.6, max: 1.38, about: 'Launch speed of the gas and hot flecks.' },
    lift: { default: 2.4, min: 0.7, max: 4.1, about: 'Buoyancy of the exhaust packets after they separate.' },
  },
  variants: {
    brass: { about: 'A heavy brass automaton coughs out two thick clouds.', colors: ['#edb754', '#875035', '#a6ffff'], params: { links: 9, beats: 2, radius: 0.44, girth: 1.24 } },
    racer: { about: 'A slender racing snake vents six short pulses in rapid succession.', speed: 1.35, params: { links: 14, girth: 0.74, beats: 6, bend: 0.32, radius: 0.22, thrust: 1.29 } },
    venom: { about: 'A coiled green viper releases lingering toxic gas.', colors: ['#90ec62', '#226558', '#ffce29'], speed: 0.82, params: { bend: 0.81, thrust: 0.69, lift: 1.2, radius: 0.4 } },
  },
  build(fx) { vent(fx, false); },
  reduced(fx) { vent(fx, true); },
});
