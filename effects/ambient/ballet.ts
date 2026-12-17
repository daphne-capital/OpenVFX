import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import { lightRings } from '../../shapes/ambient-ballet.ts';
import { glow, ring } from '../../shapes/basic.ts';

const UP = Math.PI / 2;
/** Seconds from the first turn until the last ring has drained away. */
const DURATION = 3;

export default defineEffect({
  id: 'ambient.ballet',
  title: 'Ballet ring of light',
  category: 'ambient',
  kind: 'orbit',
  objects: [],
  use: 'A dancer, or any character, spins on the spot: arcs of light follow each arm round and the rings stack into a column over the head before they fade. Play it on the character, at their feet.',
  find: {
    en: ['ballet', 'pirouette', 'spin', 'ring of light', 'light trails', 'dancer', 'twirl', 'arm trails', 'halo column', 'level up rings'],
    zh: ['芭蕾', '旋转', '光环', '光之环', '舞者', '光轨', '转圈', '旋转光轨'],
  },
  events: ['levelup', 'achievement'],
  timing: 'once',
  duration: DURATION,
  extent: 2.6,
  center: [0, 2],
  extentMax: 4.3,
  source: 'ballet/ring-of-light',
  params: {
    turns: { default: 5, min: 2, max: 8, about: 'How many times she turns, and so how many rings of light are left stacked. Rounded to a whole number.' },
    armHeight: { default: 1.3, min: 0.6, max: 1.6, about: 'Height of her extended arms above the floor, in units: where each new ring is born.' },
    reach: { default: 0.9, min: 0.5, max: 1.5, about: 'How far her arms reach, which is the radius of every ring, in units.' },
    fade: { default: 1.4, min: 0.4, max: 3, about: 'How long a finished ring takes to thin away, counted in turns: a short number drains the column as it grows, a long one leaves it standing.' },
    tail: { default: 0.7, min: 0.25, max: 1, about: 'How much of the ring each arm\'s arc lights behind its tip: 1 joins the two arcs into a whole ring.' },
    spacing: { default: 0.38, min: 0.2, max: 0.4, about: 'Gap between the stacked rings, in units.' },
    width: { default: 0.16, min: 0.08, max: 0.36, about: 'Thickness of the light, in units.' },
    tilt: { default: 0.28, min: 0.15, max: 0.45, about: 'How open the rings are to the eye: small is seen edge on, large is seen from above.' },
    sparkle: { default: 10, min: 0, max: 30, about: 'Motes of light rising from the top of the column per second; 0 for none.' },
    flick: { default: 14, min: 0, max: 40, about: 'Sparks flung off her fingertips per second; 0 for none.' },
  },
  variants: {
    fouette: {
      about: 'A string of fast turns: eight tight, thin rings in a tall narrow column.',
      params: { turns: 8, spacing: 0.25, width: 0.1, tail: 0.45, fade: 0.8 }, speed: 1.1,
    },
    halo: {
      about: 'A slow, grand turn: two wide, thick golden rings that linger.',
      colors: ['#ffc247', '#b3541a', '#ffe9a8', '#fffaf0'], params: { turns: 2, reach: 1.4, spacing: 0.4, width: 0.3, tail: 1, fade: 2.6, sparkle: 20 },
    },
    starlight: {
      about: 'A cool night version: pale blue rings with plenty of rising motes and no flung sparks.',
      colors: ['#7fb4ff', '#3a2fa8', '#c9a8ff', '#f2f8ff'], params: { sparkle: 28, flick: 0, tilt: 0.38 }, parts: { sparks: { off: true } },
    },
    ember: {
      about: 'A fire dance: orange rings with long arcs and a shower of sparks thrown from the fingertips.',
      colors: ['#ff7a1a', '#a02600', '#ffd24a', '#fff2c8'], params: { flick: 40, tail: 1, width: 0.22, sparkle: 4 },
    },
    warmToBlue: {
      about: 'Sweeping arm ribbons that start warm amber-orange and cool into vivid blue as they trail and fade.',
      colors: [{ at: 0, color: '#ff9624' }, { at: 0.35, color: '#ff7e38' }, { at: 0.7, color: '#33adff' }, { at: 1, color: '#0d74ff' }],
      glow: 1.15,
      params: { turns: 3, reach: 1.28, spacing: 0.3, width: 0.3, tail: 0.95, tilt: 0.35, fade: 1.7, sparkle: 8, flick: 0 },
      parts: { sparks: { off: true }, pivot: { off: true }, column: { colors: '#2b9aff' } },
    },
    underwater: {
      about: 'Buoyant aqua-teal light rings rising slowly through a soft caustic glow with drifting bubble-like motes.',
      colors: ['#14c9d9', '#064e6b', '#4de8d6', '#b8f7ff'],
      speed: 0.72,
      glow: 1.25,
      params: { turns: 4, armHeight: 0.8, reach: 1.05, spacing: 0.4, width: 0.26, tail: 1, tilt: 0.34, fade: 1.6, sparkle: 30, flick: 0 },
      parts: { sparks: { off: true }, pivot: { off: true }, motes: { size: 1.5, colors: '#a8f5ff' } },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const turns = Math.round(fx.p.turns);
    const R = fx.p.reach;
    const y0 = fx.p.armHeight;
    const step = fx.p.spacing;
    const tilt = fx.p.tilt;
    const top = y0 + step * turns;
    // The quad holds every ring at its highest and widest, with room for the glow round the line.
    const lo = y0 - tilt * R - 0.6;
    const hi = top + tilt * R + 0.6;
    const cy = (lo + hi) / 2;
    const totalProg = turns + fx.p.fade;
    // One column of rings: each is swept by two arcs as it is born, then holds and thins away.
    fx.shape(lightRings, {
      name: 'rings', pos: [0, cy], size: [R + 0.6, (hi - lo) / 2], color: 'core', color2: 'primary', color3: 'secondary', glow: 1,
      alpha: keys([0, 1], [0.85, 1], [0.97, 0]),
      p: { turns, prog: (u: number) => totalProg * Math.min(1, u / 0.92), y0: y0 - cy, step, reach: R, tilt, width: fx.p.width, tail: fx.p.tail, fade: fx.p.fade },
    });

    // The point she turns on: a ring on the floor that holds while she spins, then closes.
    fx.shape(ring, {
      name: 'pivot', space: 'ground', size: 0.9, alpha: keys([0, 1], [0.85, 1], [0.97, 0]), color: 'accent', color2: 'core', glow: 0.8,
      p: { radius: ramp(0.35, 0.6, ease.outCubic), width: keys([0, 0], [0.08, 0.1], [0.75, 0.1], [0.95, 0]), bloom: 1 },
    });
    if (soft) {
      // A faint column of light standing over her while the rings stack, draining as they do.
      fx.shape(glow, {
        name: 'column', pos: [0, (top + 0.3) / 2], size: [R + 0.3, (top + 0.8) / 2], color: 'accent', color2: 'core', glow: 1,
        alpha: keys([0, 0], [0.35, 0.22], [0.7, 0.16], [1, 0]), p: { power: 1.8 },
      });
    }
    // Sparks flung off the fingertips along the arm line while she turns.
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: 0.05, dur: DURATION * 0.55, rate: fx.p.flick * n, life: [0.25, 0.5],
      from: { shape: 'line', from: [-R, y0], to: [R, y0] }, dir: UP, spread: 3, speed: [0.8, 2], gravity: 2, drag: 1.5,
      size: [0.04, 0.07], aspect: [2, 3.5], sizeOver: keys([0, 1], [0.7, 0.8], [1, 0]), alphaOver: fade(0.05, 0.3), color: ['core', 'accent'], glow: 1,
    });
    // Motes lifting off the top of the column, drifting up as the glow drains.
    fx.sprites({
      name: 'motes', sprite: 'mote', at: 0.4, dur: DURATION * 0.55, rate: fx.p.sparkle * n, life: [0.7, 1.3],
      from: { shape: 'disc', r: R * 0.7, at: [0, y0 + step * turns * 0.6] }, dir: UP, spread: 1, speed: [0.1, 0.5], gravity: -0.5, drag: 0.4,
      size: [0.04, 0.08], sizeOver: keys([0, 0.4], [0.2, 1], [0.8, 0.8], [1, 0]), alphaOver: fade(0.15, 0.35), wobble: { amp: 0.12, freq: 0.9 },
      color: ['core', 'accent', 'primary'], glow: 1,
    });
    fx.light({ name: 'column', pos: [0, top * 0.5], color: 'primary', intensity: keys([0, 0], [0.3, 0.8], [0.7, 0.6], [1, 0]), radius: 3 + top });

    fx.sound('sweep', { volume: 0.6 });
    fx.sound('sparkle', { at: DURATION * 0.45, volume: 0.35 });
  },
});
