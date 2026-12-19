import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import { ring, burst } from '../../shapes/basic.ts';
import { rainTread } from '../../shapes/rain-tread.ts';

export default defineEffect({
  id: 'footstep.rain-sparks',
  title: 'Sparking footstep in light rain',
  category: 'footstep',
  use: 'Play at each boot strike on wet pavement to kick sparks and beads of water through a patch of drizzle.',
  find: {
    en: ['footsteps sparking in light rain', 'wet boot sparks', 'sparking footsteps in drizzle', 'puddle splash with sparks', 'electric shoe print'],
    zh: ['小雨中脚步溅出火花', '雨中脚印', '靴底火星', '踩水溅起火花'],
  },
  events: ['footstep', 'water.splash'],
  timing: 'once', duration: 0.78, extent: 1.68, extentMax: 2.12, center: [0, 0.36],
  kind: 'spray', objects: [], elemental: true,
  params: {
    sole: { default: 1, min: 0.7, max: 1.25, about: 'Size of the boot impression and spacing of the two strikes.' },
    angle: { default: 0.53, min: -0.88, max: 1.06, about: 'Turn the footprint clockwise from upright in radians.' },
    count: { default: 17, min: 7, max: 32, about: 'Sparks cast by the heel and toe together.' },
    speed: { default: 6.4, min: 3.8, max: 8.1, about: 'Launch speed of the longest sparks in units per second.' },
    rain: { default: 27, min: 10, max: 48, about: 'Number of passing rain streaks.' },
    beads: { default: 13, min: 5, max: 24, about: 'Water beads flicked off the two sides of the sole.' },
    radius: { default: 1.28, min: 0.84, max: 1.65, about: 'Radius of the outer puddle ripple.' },
    linger: { default: 0.6, min: 0.4, max: 0.69, about: 'Seconds before the last wet tread marks dissolve.' },
  },
  variants: {
    liveWire: { about: 'A long electric blue spray bursts from a charged boot.', colors: ['#53e9ff', '#5355de', '#fff28a'], params: { speed: 8, count: 30, beads: 8 } },
    tiptoe: { about: 'A small quick step leaves a faint print and a few short sparks.', scale: 0.8, speed: 1.24, params: { sole: 0.76, speed: 4.2, count: 8, radius: 0.9, linger: 0.44 } },
    deepPuddle: { about: 'Dense rain and a broad splash surround a heavy heel strike.', params: { rain: 46, beads: 24, radius: 1.63, sole: 1.18, angle: -0.62 }, parts: { sparks: { colors: ['#ffac37', '#fa5432', '#fff28d'] } } },
  },
  build(fx) {
    const { sole, angle, count, speed, rain, beads, radius, linger } = fx.p as Record<'sole' | 'angle' | 'count' | 'speed' | 'rain' | 'beads' | 'radius' | 'linger', number>;
    const size = sole * Math.sqrt(fx.intensity);
    const turn = angle + fx.rand.range(-0.085, 0.085);
    const dx = Math.sin(turn) * size, dy = Math.cos(turn) * size;
    const calm = fx.reduced ? 0.62 : 1;
    const flat = fx.look.solid > 0;

    // Fine rain behind the raised spray, with a few drops already close to the ground.
    fx.sprites({ name: 'drizzle', sprite: 'spark', count: Math.round(rain * fx.intensity), emit: 0.41,
      from: { shape: 'box', at: [0.13, 1.17], w: 2.56, h: 1.06 }, dir: -1.77, spread: 0.055,
      speed: 4.1 * calm, gravity: 13 * calm, life: [0.2, 0.29], rot: 'velocity',
      size: flat ? [0.023, 0.036] : [0.035, 0.051], aspect: [4.2, 5.8], sizeOver: fade(0.17, 0.26),
      color: ['secondary', 'accent', 'primary'], alpha: 0.88, glow: 0.42 });

    // The ripples sit behind the sole, while the spray crosses over it.
    const strikes = [
      { side: -1, at: 0, pos: [-0.37 * dx, -0.37 * dy] },
      { side: 1, at: 0.085, pos: [0.27 * dx, 0.27 * dy] },
    ] as const;
    for (const { side, at, pos } of strikes) {
      const heel = side < 0;
      const r = radius * (heel ? 1 : 0.76);
      fx.shape(ring, { name: 'ripples', at, pos, space: 'ground', dur: heel ? 0.51 : 0.48,
        size: [r * 1.13, r * 0.59], color: heel ? 'secondary' : 'primary', color2: 'accent', glow: 0.36,
        alpha: flat ? 1 : fall(0.22), p: { radius: ramp(0.13, 0.88, ease.outCubic),
          width: flat ? keys([0, 0.14], [0.44, 0.075], [0.72, 0.05], [0.9, 0]) : ramp(0.12, 0, ease.out), bloom: 0.35 } });
    }
    fx.shape(rainTread, { name: 'print', space: 'ground', dur: linger, size: [0.39 * size, 0.72 * size], rot: -turn,
      color: 'secondary', color2: 'primary', color3: 'core', glow: 0.32, alpha: flat ? 1 : fall(0.61),
      p: { press: u => Math.min(1, u * linger / 0.115), wear: keys([0, 0], [0.55, 0], [1, 1]) } });

    for (const { side, at, pos } of strikes) {
      const heel = side < 0;
      fx.shape(burst, { name: 'contact', at, pos, dur: 0.155, rot: fx.rand.range(-0.6, 0.6),
        size: u => size * calm * 0.46 * (1 - u * u), color: 'accent', color2: 'core', glow: 0.94,
        p: { spikes: 7, inner: ramp(0.36, 0.04), sharp: 2.3 } });
      fx.sprites({ name: 'splash', sprite: 'mote', at, emit: 0.055, count: Math.round(beads * fx.intensity / 2),
        from: { shape: 'disc', at: pos, r: 0.12 * size }, dir: Math.PI / 2 - side * 0.88, spread: 0.66,
        life: [0.21, 0.39], speed: [2.3 * calm, 4.1 * calm], gravity: 13 * calm, drag: 1.2,
        size: flat ? [0.048, 0.083] : [0.078, 0.132], sizeOver: fall(0.52), aspect: [1, 1.45], rot: 'velocity',
        color: ['core', 'accent', 'accent', 'secondary'], glow: 0.55 });
      // The heel scrapes back and low; the toe throws a taller fan off the front edge.
      const launch = speed * calm * (heel ? 0.85 : 1);
      fx.sprites({ name: 'sparks', at, sprite: 'spark', emit: 0.038,
        from: { shape: 'line', from: [pos[0] - 0.14 * dy, pos[1] + 0.14 * dx],
          to: [pos[0] + 0.14 * dy, pos[1] - 0.14 * dx] },
        count: Math.round(count * (heel ? 0.41 : 0.59) * fx.intensity),
        dir: Math.PI / 2 - side * (heel ? 0.85 : 0.56) + fx.rand.range(-0.11, 0.11),
        spread: heel ? 1.2 : 1.68, speed: [launch * 0.54, launch], drag: 2.8, gravity: 9.6 * calm,
        life: [0.22, 0.38], rot: 'velocity', size: flat ? [0.034, 0.058] : [0.046, 0.082],
        aspect: fx.reduced ? 1.4 : 2.1, velocityStretch: { amount: 0.52, max: 5 },
        sizeOver: fall(0.17), color: ['core', 'accent', 'primary', 'secondary'], glow: 0.92 });
    }
    fx.sound('pop', { volume: 0.38, pitch: 0.88 });
    fx.sound('sparkle', { at: 0.085, volume: 0.24, pitch: 1.42 });
  },
});
