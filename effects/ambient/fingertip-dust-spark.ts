import { defineEffect, ease, keys, ramp } from '../../core/index.ts';
import { burst, disc } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'ambient.fingertip-dust-spark',
  title: 'Dusty spark between fingertips',
  category: 'ambient',
  use: 'Play midway between two fingertips, with the gap along x, as a tiny spark shakes loose a puff of powder.',
  find: {
    en: ['dusty spark between fingertips', 'powdery static snap', 'finger pinch dust puff', 'chalk dust spark', 'tiny spark shedding dust'],
    zh: ['指尖间的尘埃火花', '指尖静电', '指间粉尘', '捏指扬尘', '粉末微光'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 0.95, extent: 0.92, extentMax: 1.35,
  kind: 'spray', objects: [], elemental: true,
  params: {
    gap: { default: 1.14, min: 0.58, max: 1.75, about: 'Distance between the two contact points in units.' },
    width: { default: 0.043, min: 0.022, max: 0.078, about: 'Width of the thread joining the fingers.' },
    glint: { default: 0.32, min: 0.18, max: 0.49, about: 'Radius of the pinprick where the two threads meet.' },
    count: { default: 68, min: 26, max: 115, about: 'Number of fine grains shaken free.' },
    grain: { default: 0.037, min: 0.023, max: 0.055, about: 'Half-width of the larger grains in units.' },
    speed: { default: 3.6, min: 2.1, max: 5.1, about: 'Launch speed of the outermost powder grains in units per second.' },
    puff: { default: 0.13, min: 0.08, max: 0.19, about: 'Size of the soft clumps of dust behind the loose grains.' },
    settle: { default: 1.45, min: 0.5, max: 2.4, about: 'Downward acceleration as the dust settles.' },
  },
  variants: {
    chalk: {
      about: 'A thick chalky pinch that breaks into a dense cloud of pale flecks.',
      colors: ['#eadfc7', '#97847a', '#ffefd6'], params: { gap: 0.78, count: 108, puff: 0.18, grain: 0.043, speed: 2.8 },
    },
    pollen: {
      about: 'A loose golden spray of pollen that hangs in the air after a wide spark.',
      colors: ['#ffbd43', '#be6929', '#fff7a1'], params: { gap: 1.52, speed: 4.55, settle: 0.55, grain: 0.03 }, speed: 0.8,
    },
    flint: {
      about: 'A quick sharp flash with sparse heavy grit for striking flint.',
      params: { width: 0.074, glint: 0.46, grain: 0.05, count: 31, settle: 2.35, puff: 0.085 }, speed: 1.4,
    },
  },
  build(fx) {
    const { gap, width, glint, count, grain, speed, puff, settle } = fx.p as Record<
      'gap' | 'width' | 'glint' | 'count' | 'grain' | 'speed' | 'puff' | 'settle', number>;
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const strike = 0.08;
    const tilt = fx.rand.range(-0.32, 0.32);
    const pinch = keys([0, 0.25], [0.28, 1], [0.52, 0.84], [1, 0]);

    // Both ends are pinned. The thread draws inward, then breaks open at the pinch.
    for (const side of [-1, 1]) {
      const end = side * gap * 0.5;
      const bow = gap * fx.rand.range(0.025, 0.068) * side;
      fx.shape(disc, {
        name: 'contacts', pos: [end, 0], dur: 0.33,
        size: u => (0.062 + width) * 1.6 * k * (flat ? pinch(u) : 0.55 + 0.45 * pinch(u)),
        alpha: flat ? 1 : pinch, color: 'accent', color2: 'core',
        p: { hole: -0.1, radius: 0.49 }, glow: 0.45,
      });
      fx.ribbon({
        name: 'thread', at: 0.015, dur: 0.235, segments: 16,
        path: (s, u) => [end * (1 - s), bow * Math.sin(Math.PI * s) * (Math.cos(7 * s + tilt) + 0.5 - u)],
        head: u => ease.outCubic(Math.min(1, u / 0.28)) * (1 - Math.max(0, (u - 0.52) / 0.48)),
        tail: 0,
        width: u => width * k * pinch(u), taper: s => 0.55 + 0.45 * Math.sin(Math.PI * s),
        color: ['accent', 'primary', 'core'], glow: 0.5,
      });
    }

    // A few clumps catch the light behind two unequal fans of finer powder.
    const clump = puff * (flat ? 0.88 : 1.53);
    const speck = grain * (flat ? 0.93 : 1.42);
    fx.sprites({
      name: 'powder', at: strike, count: 12 * fx.intensity, emit: 0.085, life: [0.32, 0.58],
      sprite: 'puff', from: { shape: 'disc', r: 0.065 }, speed: [speed * 0.035, speed * 0.42],
      drag: 4.7, gravity: settle * 0.42, size: [clump * 0.52, clump],
      sizeOver: keys([0, 0.15], [0.28, 1], [0.55, 0.88], [1, 0]),
      color: ['primary', 'secondary', 'secondary'], alpha: flat ? 0.48 : 0.64, alphaOver: u => 1 - u * u, glow: 0,
    });
    for (const side of [-1, 1]) {
      const top = side === 1;
      const launch = speed * (top ? 1 : 0.68);
      fx.sprites({
        name: 'dust', at: strike, count: count * (top ? 0.6 : 0.4) * fx.intensity,
        sprite: 'mote', from: { shape: 'disc', r: 0.075 }, emit: 0.105, life: [0.4, 0.68],
        dir: side * Math.PI / 2 + tilt, spread: 2.68, speed: [launch * 0.09, launch], drag: 5.2, gravity: settle,
        size: [speck * 0.42, speck], sizeOver: keys([0, 0.5], [0.18, 1], [0.54, 0.86], [1, 0]),
        color: top ? ['accent', 'primary', 'secondary'] : ['primary', 'secondary'],
        alphaOver: u => 1 - u * u, glow: 0.04,
      });
    }
    fx.shape(burst, {
      name: 'glint', at: strike, dur: 0.19, rot: tilt, size: u => glint * k * pinch(u),
      p: { spikes: 4, sharp: 3.4, inner: ramp(0.28, 0.08), jitter: 0.14 },
      color: 'core', color2: 'accent', glow: 0.68,
    });
    fx.sound('hit', { at: strike, volume: 0.18, pitch: 1.65 });
  },
});
