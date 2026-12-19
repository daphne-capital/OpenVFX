import { defineEffect, ease, keys } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { dippedBeam, parkedCoupe } from '../../shapes/engine-shutdown.ts';

type Controls = 'body' | 'reach' | 'spread' | 'drain' | 'radius' | 'count' | 'push' | 'rise' | 'cloud';

export default defineEffect({
  id: 'vehicle.engine-shutdown', category: 'vehicle', title: 'Exhaust clears as headlights dim',
  use: 'Play at the centre of a parked car facing right when the ignition cuts and its last exhaust drifts away.',
  find: {
    en: ['exhaust dissipates as headlights dim', 'engine shutdown', 'car turns off', 'tailpipe smoke clears', 'headlamps fade as engine stops'],
    zh: ['熄火时尾气消散车灯变暗', '汽车熄火', '关闭发动机', '排气管最后一缕烟', '车前灯渐灭'],
  },
  kind: 'vapour', objects: ['car'], events: ['charge.release'], timing: 'once', duration: 1.9,
  extent: 3.05, extentMax: 4.25,
  params: {
    body: { default: 1.24, min: 0.95, max: 1.53, about: 'Size of the car and spacing of the light and exhaust anchors.' },
    reach: { default: 1.98, min: 1.12, max: 2.75, about: 'How far the headlights reach before power cuts.' },
    spread: { default: 0.49, min: 0.31, max: 0.72, about: 'Half-width of the fan at the end of each beam.' },
    drain: { default: 0.68, min: 0.47, max: 0.79, about: 'Fraction of the shutdown until both lamps go dark.' },
    radius: { default: 0.16, min: 0.1, max: 0.23, about: 'Radius of each lit headlamp.' },
    count: { default: 15, min: 7, max: 27, about: 'Number of puffs in the last exhaust stroke.' },
    push: { default: 2.76, min: 1.55, max: 3.55, about: 'Speed of exhaust leaving the pipe.' },
    rise: { default: 1.04, min: 0.26, max: 1.85, about: 'Buoyancy that separates the wisps from the rolling plume.' },
    cloud: { default: 0.32, min: 0.21, max: 0.46, about: 'Radius of an expanding exhaust puff.' },
  },
  variants: {
    coldStart: { about: 'A cold engine leaves a thick white cloud under slow blue headlights.', colors: ['#93dfff', '#406490', '#e3feff'], params: { cloud: 0.44, count: 24, rise: 1.58, drain: 0.78 }, speed: 0.83 },
    lowBattery: { about: 'Short amber beams quickly collapse to pinpoints on a weak battery.', colors: ['#ffba50', '#a6492b', '#ffe3a2'], params: { reach: 1.24, radius: 0.11, drain: 0.48, push: 1.79, count: 9 } },
    highBeams: { about: 'Broad white beams illuminate the road ahead of a large touring car.', params: { body: 1.46, spread: 0.7, reach: 2.68, radius: 0.21, cloud: 0.25 }, parts: { beams: { colors: ['#daeeff', '#609dfa', '#fffefa'] } } },
  },
  build(fx) {
    const { body, reach, spread, drain, radius, count, push, rise, cloud } = fx.p as Record<Controls, number>;
    const flat = fx.look.solid > 0;
    const k = Math.sqrt(fx.intensity);
    const motion = fx.reduced ? 0.57 : 1;
    const jet = fx.rand.range(-0.14, 0.1);
    const cut = fx.duration * drain;
    const dim = (u: number) => 1 - ease.smooth(Math.max(0, (u - 0.11) / 0.89));
    const nose = 0.79 * body;
    const pipe = -0.94 * body;
    const exhaustY = -0.278 * body;
    const width = cloud * (flat ? 0.76 : 1.28) * Math.sqrt(k);
    const pulse = 0.29 * cut;

    // Start with the trailing edge of the previous stroke already clear of the bumper.
    fx.sprites({
      name: 'exhaust', sprite: 'puff', count: count * 0.42 * fx.intensity,
      from: { shape: 'disc', r: 0.15 * body, at: [pipe - 0.37 * body, exhaustY + 0.07] },
      dir: Math.PI + jet, spread: 0.35, speed: [push * motion * 0.36, push * motion * 0.65],
      drag: 1.85, gravity: -rise * motion * 1.45, life: [0.84, 1.22], rot: [-3, 3], spin: [-motion, motion],
      size: [0.64 * width, 1.1 * width], sizeOver: keys([0, 0.89], [0.38, 1.25], [0.94, flat ? 0 : 1.4], [1, 0]),
      material: 'smoke', color: ['secondary', 'primary', 'accent'], alpha: flat ? 1 : 0.61,
      alphaOver: flat ? 1 : keys([0, 1], [0.52, 0.47], [0.94, 0]), glow: 0,
    });
    // The last two strokes lose pressure as the electrical supply drains.
    for (const last of [false, true]) {
      const s = width * (last ? 0.78 : 1);
      const speed = push * motion * (last ? 0.68 : 1);
      fx.sprites({
        name: last ? 'wisps' : 'exhaust', sprite: 'puff', count: count * fx.intensity * (last ? 0.58 : 1),
        at: last ? pulse * 0.74 : 0, emit: last ? 0.14 : pulse * 0.7,
        from: { shape: 'disc', r: last ? 0.046 : 0.115, at: [pipe - (last ? 0 : 0.14), exhaustY] },
        dir: Math.PI + jet, spread: last ? 0.65 : 0.38, speed: [0.67 * speed, speed], drag: 1.82,
        gravity: -rise * motion * (last ? 2.28 : 1), life: last ? [1.04, 1.35] : [1.14, 1.55],
        rot: [-3, 3], spin: [-1.3 * motion, 1.3 * motion], wobble: { amp: 0.07 * motion, freq: 1.6 },
        size: [s * 0.65, s * 1.18], sizeOver: keys([0, last ? 0.27 : 0.55], [0.34, 1.08], [0.56, 1.22], [0.94, flat ? 0 : 1.34], [1, 0]),
        color: last ? ['secondary', 'primary', 'accent'] : ['secondary', 'primary', 'core'], material: 'smoke',
        alpha: flat ? 1 : 0.72, alphaOver: flat ? 1 : keys([0, 0.78], [0.18, 1], [0.54, 0.55], [0.93, 0]), glow: 0,
      });
    }

    for (const side of [-1, 1]) {
      const y = side * 0.288 * body;
      const length = (u: number) => reach * Math.sqrt(dim(u));
      fx.shape(dippedBeam, {
        name: 'beams', dur: cut, pos: u => [nose + 0.44 * length(u), y + side * 0.065 * length(u)],
        rot: side * 0.147, size: [u => 0.56 * length(u), u => spread * Math.sqrt(dim(u))],
        color: 'primary', color2: 'secondary', color3: 'accent', p: { throat: 0.72 * radius / spread },
        glow: flat ? 0 : 0.76, alpha: flat ? 1 : u => 0.96 * dim(u),
      });
    }

    // Keep the chassis stationary until the filaments die; clear the prop before the final wisps.
    const retire = (u: number) => ease.smooth(Math.max(0, Math.min(1, (u - drain) / (0.96 - drain))));
    const chassis = (u: number) => body * (flat ? 1 - retire(u) : 1);
    fx.shape(parkedCoupe, {
      name: 'car', size: [chassis, u => chassis(u) * 0.58], color: 'primary', color2: 'secondary', color3: 'accent',
      p: { charge: u => dim(Math.min(1, u / drain)) }, alpha: flat ? 1 : u => 1 - retire(u), glow: 0,
    });
    for (const side of [-1, 1]) {
      const y = side * 0.288 * body;
      const lens = (u: number) => radius * Math.sqrt(k * dim(u));
      if (!flat) fx.shape(glow, {
        name: 'headlights', pos: [nose, y], dur: cut, size: u => 3.3 * lens(u), color: 'primary', color2: 'accent',
        p: { power: 1.7 }, glow: 0.92, alpha: dim,
      });
      fx.shape(disc, {
        name: 'headlights', pos: [nose, y], dur: cut, size: [u => 1.23 * lens(u), u => 1.81 * lens(u)],
        color: 'accent', color2: 'core', p: { radius: 0.6, hole: -0.1, bloom: 0 }, glow: 0.87,
        alpha: flat ? 1 : u => Math.sqrt(dim(u)),
      });
      fx.light({ name: 'headlights', dur: cut, pos: [nose, y], radius: reach, color: 'primary', intensity: u => k * dim(u) });
    }
    fx.sound('hit', { volume: 0.17, pitch: 0.52 });
    fx.sound('pop', { at: pulse * 0.74, volume: 0.14, pitch: 0.57 });
  },
});
