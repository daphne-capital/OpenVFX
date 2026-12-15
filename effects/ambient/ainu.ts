import { TAU, defineEffect, fade, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'buzz' | 'radius' | 'width' | 'tail' | 'rest' | 'shiver' | 'ripple' | 'motes';

/** The period, in seconds: a whole number of drawings at 12 fps (pixel) and 15 fps (toon). Every note divides it. */
const PERIOD = 2;
/** How quickly a note strikes, as a share of its length. */
const STRIKE = 0.07;

/**
 * The strength of the buzz at moment `u` of the period, 0 to 1: each of `notes` notes strikes at once and then dims
 * slowly, `tail` stretching how slowly. A note never quite ends before the next, so the halo is never out.
 */
function note(notes: number, tail: number, u: number): number {
  const ph = (u * notes) % 1;
  if (ph < STRIKE) return ph / STRIKE;
  return Math.exp(-((ph - STRIKE) * 3.2) / tail);
}

/** The halo, the tongue and the motes: shared by the full and the reduced-motion version. */
function buzz(fx: Fx<Params>, calm: boolean): void {
  const n = fx.intensity;
  const notes = Math.max(1, Math.round(fx.p.buzz));
  const R = fx.p.radius;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const level = (u: number): number => fx.p.rest + (1 - fx.p.rest) * note(notes, fx.p.tail, u);
  const quiet = calm ? 0.5 : 1;
  const ROOM = 1.5;

  // The halo: a ring of light round the player's tongue that strikes bright with each buzz and dims slowly between.
  // Flat themes cannot fade it, so there it breathes in width instead and never goes see-through.
  if (flat) {
    fx.shape(solidRing, {
      name: 'halo', size: R * ROOM, color: 'primary', color2: 'core', color3: 'accent', glow: 0,
      p: { radius: (u) => (0.62 + 0.1 * note(notes, fx.p.tail, u) * quiet) / ROOM * (R > 0 ? 1 : 1), width: (u) => (0.09 + 0.1 * level(u)) * fx.p.width * chunk / ROOM },
      close: { size: ramp(1, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'halo', size: R * ROOM, color: 'primary', color2: 'core', color3: 'accent', glow: 1,
      alpha: (u) => 0.25 + 0.75 * level(u),
      p: { radius: (u) => (0.62 + 0.06 * note(notes, fx.p.tail, u) * quiet) / ROOM, width: (u) => (0.05 + 0.08 * level(u)) * fx.p.width / ROOM, bloom: 1.3 },
      close: { size: ramp(1, 0), alpha: ramp(1, 0) },
    });
  }

  // A ripple leaves the halo with every buzz and thins out as it spreads.
  if (fx.p.ripple > 0 && !calm) {
    if (flat) {
      fx.shape(solidRing, {
        name: 'ripple', size: R * 1.9, color: 'secondary', color2: 'accent', color3: 'primary', glow: 0,
        p: {
          radius: (u) => (0.3 + 0.7 * (1 - Math.exp(-3 * ((u * notes) % 1)))) * (note(notes, fx.p.tail, u) > 0.02 ? 1 : 0.3),
          width: (u) => 0.07 * chunk * fx.p.ripple * Math.max(0, 1 - ((u * notes) % 1) * 1.6),
        },
        close: { size: ramp(1, 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'ripple', size: R * 1.9, color: 'secondary', color2: 'accent', color3: 'primary', glow: 0.9,
        alpha: (u) => 0.55 * fx.p.ripple * Math.max(0, 1 - ((u * notes) % 1) * 1.5) * Math.min(1, ((u * notes) % 1) / 0.05),
        p: { radius: (u) => 0.3 + 0.7 * (1 - Math.exp(-3 * ((u * notes) % 1))), width: (u) => 0.05 * (1 - 0.6 * ((u * notes) % 1)), bloom: 1 },
        close: { size: ramp(1, 0), alpha: ramp(1, 0) },
      });
    }
  }

  // A soft pool of light that swells a little with each note (soft themes only: it is see-through paint).
  if (soft) {
    fx.shape(glow, {
      name: 'breath', size: R * 1.25, color: 'secondary', color2: 'primary', glow: 1,
      alpha: (u) => 0.1 + 0.2 * level(u), p: { power: 1.7 },
      close: { size: ramp(1, 0), alpha: ramp(1, 0) },
    });
  }

  // The tongue: a thin strip, fixed at one end, that buzzes with each note and settles slowly.
  const amp = 0.26 * fx.p.shiver;
  fx.ribbon({
    name: 'tongue',
    path: (s, u) => [-0.4 + 0.95 * s, amp * s * s * note(notes, fx.p.tail, u) * Math.sin(TAU * (30 * u + s))],
    width: Math.max(0.05 * chunk, 0.07), taper: (s) => 0.7 + 0.3 * s, color: ['core', 'primary'], alpha: 1, glow: 0.8,
    close: { size: ramp(1, 0), alpha: ramp(1, 0) },
  });
  // The reed's holder, a small bar the tongue grows from.
  fx.ribbon({
    name: 'frame',
    path: (s, u) => [-0.62 + 0.28 * s, 0.03 * note(notes, fx.p.tail, u) * Math.sin(TAU * 30 * u)], width: Math.max(0.14 * chunk, 0.17), taper: () => 1, color: 'accent', alpha: 1, glow: 0.4,
    close: { size: ramp(1, 0), alpha: ramp(1, 0) },
  });

  // Motes lifted off the halo by the player's breath: they drift up and thin out, and a few more with each strike.
  const shrink = { size: keys([0, 1], [0.35, 0]) };
  fx.sprites({
    name: 'motes', sprite: 'mote', rate: 18 * fx.p.motes * n * quiet, life: [0.8, 1],
    from: { shape: 'ring', r: R * 0.62 }, dir: Math.PI / 2, spread: 1.0, speed: [0.1, 0.35], gravity: -0.5, drag: 0.4,
    size: [0.055, 0.11], sizeOver: pix || flat ? keys([0, 0.6], [0.2, 1], [0.7, 0.8], [1, 0]) : keys([0, 0.6], [0.2, 1], [1, 0.5]),
    alphaOver: pix || flat ? undefined : fade(0.2, 0.5), wobble: { amp: 0.06, freq: 1.2 }, color: ['core', 'secondary', 'primary', 'accent'], glow: 1, close: shrink,
  });
  if (!calm) {
    fx.sprites({
      name: 'motes', sprite: 'spark', rate: 8 * fx.p.motes * n, life: [0.3, 0.5],
      from: { shape: 'ring', r: R * 0.62 }, speed: [0.3, 0.8], drag: 2, size: [0.035, 0.06], aspect: [1.4, 2.2],
      sizeOver: keys([0, 0.4], [0.3, 1], [1, 0]), alphaOver: pix || flat ? undefined : fade(0.05, 0.5), color: ['accent', 'core'], glow: 1, close: shrink,
    });
  }

  fx.light({ name: 'halo', pos: [0, 0], color: 'primary', intensity: (u) => 0.25 + 0.55 * level(u), radius: 2.5 * R + 0.5 });
  fx.sound('charge', { loop: true, volume: 0.3, pitch: 1.2 });
}

export default defineEffect({
  id: 'ambient.ainu',
  title: 'Tongue buzz halo',
  category: 'ambient',
  use: 'A musician plucks a jaw harp, or any thin reed hums: play it at the instrument and stop it when the playing ends.',
  find: {
    en: ['jaw harp', 'mukkuri', 'buzz halo', 'humming reed', 'twang', 'string vibration', 'music pulse', 'pulsing halo', 'resonance', 'folk music'],
    zh: ['口弦', '嗡鸣光环', '共鸣', '音乐脉冲', '簧片', '民乐'],
  },
  events: ['buff.attack'],
  source: 'ainu/tongue-buzz-halo',
  timing: 'sustained',
  duration: PERIOD,
  release: 0.5,
  extent: 2.1,
  extentMax: 3.6,
  params: {
    buzz: { default: 3, min: 1, max: 6, about: 'Buzzes in each 2 second round: how often the tongue is struck and the halo pulses. Rounded to a whole number.' },
    radius: { default: 1, min: 0.6, max: 1.6, about: 'Size of the halo round the tongue, as a share of the usual size.' },
    width: { default: 1, min: 0.5, max: 2, about: 'Width of the halo\'s band: 0.5 a fine line, 2 a thick ring.' },
    tail: { default: 1, min: 0.3, max: 1.6, about: 'How slowly each buzz dims: 0.3 snaps out, 1.6 hangs on until the next.' },
    rest: { default: 0.25, min: 0, max: 0.6, about: 'How much of the halo stays lit between buzzes; 0 lets it die right down.' },
    shiver: { default: 1, min: 0.3, max: 1.8, about: 'How wide the tongue swings while it buzzes.' },
    ripple: { default: 1, min: 0, max: 1.8, about: 'Strength of the ring that spreads from the halo with each buzz; 0 for none.' },
    motes: { default: 1, min: 0.3, max: 3, about: 'How many motes of breath and light drift up off the halo.' },
  },
  variants: {
    ember: {
      about: 'A warm, low hum: a slow, glowing halo that never quite goes out.',
      colors: ['#ff9a3c', '#c2451f', '#ffd9a0'], params: { buzz: 2, tail: 1.5, rest: 0.45, shiver: 0.7 }, glow: 1.3,
    },
    frost: {
      about: 'A quick cold trill: many sharp buzzes, a thin halo and no ripples.',
      colors: ['#7fd6ff', '#3a7bff', '#e6fbff'], params: { buzz: 6, tail: 0.4, width: 0.6, rest: 0.05 }, parts: { ripple: { off: true } },
    },
    drone: {
      about: 'A long, wide drone: one heavy buzz at a time under a big halo and many motes.',
      params: { buzz: 1, radius: 1.5, width: 1.6, tail: 1.6, motes: 2.4, shiver: 1.5 },
    },
  },
  build(fx) {
    buzz(fx, false);
  },
  reduced(fx) {
    buzz(fx, true);
  },
});
