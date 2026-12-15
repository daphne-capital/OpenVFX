import { defineEffect, ease, fall, keys, TAU } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { eyeShade, focusTicks, lensPair } from '../../shapes/nature-binoculars.ts';

// Seconds in all.
const DURATION = 1.8;
// The last stretch, in seconds, in which everything closes up to nothing.
const CLOSE = 0.3;

export default defineEffect({
  id: 'nature.birdwatching',
  title: 'Binocular focus',
  category: 'nature',
  use: 'A binocular or spotting-scope view coming into focus: two fields slide together into one sharp round view framed in black. Play it over the thing being watched, or on the player as they raise the glasses.',
  find: {
    en: ['binoculars', 'binocular view', 'focus', 'field glasses', 'scope', 'zoom in', 'birdwatching', 'lens', 'spyglass', 'sight'],
    zh: ['望远镜', '双筒望远镜', '对焦', '观鸟', '视野', '镜头', '瞄准'],
  },
  events: ['ui.confirm'],
  timing: 'once',
  duration: DURATION,
  extent: 2.4,
  extentMax: 4,
  source: 'birdwatching/twin-circles-align',
  params: {
    gap: { default: 1.3, min: 0.6, max: 2, about: 'How far from the middle each field starts, in units; the fields slide in from there.' },
    radius: { default: 0.8, min: 0.5, max: 1.4, about: 'Radius of each round field of view, in units.' },
    slide: { default: 0.9, min: 0.5, max: 1.2, about: 'Seconds the fields take to slide together, before the view snaps sharp.' },
    dark: { default: 0.85, min: 0, max: 1, about: 'How far the black rim closes round the view: 1 a tight dark frame, 0 for no dark rim.' },
    turn: { default: 0.5, min: 0, max: 1.5, about: 'Turns the ring of focus ticks makes as the view sharpens; 0 holds them still.' },
    ticks: { default: 24, min: 8, max: 40, about: 'Tick marks round the focus ring. Rounded to a whole number.' },
    glints: { default: 10, min: 0, max: 24, about: 'Glints thrown off the rim as the view snaps sharp; 0 for none.' },
    brass: { default: 0.12, min: 0.06, max: 0.22, about: 'Thickness of the brass hinge bar the fields slide along, in units.' },
  },
  variants: {
    dusk: {
      about: 'Evening watching: warm amber fields in a deeper dark, with slower ticks.',
      colors: ['#ffb347', '#c2571a', '#ffd9a0', '#fff1d6'], params: { dark: 1, turn: 0.25, glints: 4 }, brightness: 0.9,
    },
    nightScope: {
      about: 'A night-vision green view: a tight, dark frame and a quick snap.',
      colors: ['#6bff8f', '#1f7a3d', '#b8ff6b', '#eaffee'], params: { dark: 1, slide: 0.6, glints: 0, radius: 0.7 },
    },
    wide: {
      about: 'A wide, relaxed view: large fields that start far apart, with a light dark rim.',
      params: { gap: 1.9, radius: 1.2, dark: 0.4 }, scale: 0.8,
    },
    quick: {
      about: 'A fast raise of the glasses: a short slide, a snap and a burst of glints.',
      params: { slide: 0.5, turn: 1.2, glints: 22 }, speed: 1.2,
    },
  },
  build(fx) {
    const R = fx.p.radius;
    const gap = fx.p.gap;
    const meet = fx.p.slide;
    const n = fx.intensity;
    const ticks = Math.round(fx.p.ticks);
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    // Where the fields are as they slide: ahead of the meeting they travel with a soft start and stop.
    const sep = (u: number): number => gap * (1 - ease.inOut(Math.min(1, (u * DURATION) / meet)));
    // How sharp the view is: soft until a little before the meeting, then snapped in, with a touch of overshoot.
    const snap = (u: number): number => {
      const t = u * DURATION;
      return ease.out(Math.max(0, Math.min(1, (t - (meet - 0.2)) / 0.28)));
    };
    // The whole picture closes up to nothing over the last stretch, solid, so flat styles leave no ghost.
    const end = keys([0, 1], [1 - CLOSE / DURATION, 1], [1, 0]);
    const tSnap = meet;
    // The hinge folds away a moment after the fields meet.
    const hinge = (u: number): number => Math.max(0, Math.min(1, 1 - (u * DURATION - meet) / 0.3));
    // The age of the whole effect, 0 to 1, at a layer's own time u, for a layer that starts at `from` seconds and runs to the end.
    const whole = (from: number, u: number): number => (from + u * (DURATION - from)) / DURATION;

    // ---- the fields: two bright disks slide together and become one sharp view
    const quad = (u: number): number => (sep(u) + R) * 1.1;
    fx.shape(lensPair, {
      name: 'fields', size: (u) => quad(u) * end(u), color: 'core', color2: 'primary', color3: 'secondary', glow: 0.5,
      alpha: keys([0, 0], [0.08, 1], [1, 1]),
      p: { sep: (u) => sep(u) / quad(u), radius: (u) => R / quad(u), snap, rim: (u) => (0.07 * chunk * (R / quad(u))) / 0.8 },
    });

    // ---- the hinge: a brass bar the fields slide along, with its pivot in the middle
    fx.ribbon({
      name: 'hinge', segments: 4, head: 1, tail: 0, width: (u) => fx.p.brass * Math.sqrt(chunk) * hinge(u), taper: () => 1,
      path: (s, u) => [(2 * s - 1) * sep(u), 0], color: ['accent', 'accent', 'accent'], glow: 0.2, alpha: hinge,
    });
    fx.shape(disc, {
      name: 'hinge', size: (u) => 1.7 * fx.p.brass * Math.sqrt(chunk) * hinge(u), color: 'accent', color2: 'core', glow: 0.3,
      alpha: hinge, p: { radius: 0.8, hole: -1, bloom: 0.5 },
    });

    // ---- the dark rim falls in round the sharp view
    if (fx.p.dark > 0) {
      const hole = (u: number): number => {
        const k = ease.out(Math.max(0, Math.min(1, (u * (DURATION - tSnap)) / 0.4)));
        return 0.97 - (0.97 - 0.5) * k * (0.5 + 0.5 * fx.p.dark);
      };
      fx.shape(eyeShade, {
        name: 'vignette', at: tSnap, size: (u) => R * 2 * end(whole(tSnap, u)), color: 'secondary', glow: 0,
        alpha: (u) => Math.min(1, u * 12) * (0.35 + 0.65 * fx.p.dark) * end(whole(tSnap, u)),
        p: { hole, outer: 0.97 },
      });
    }

    // ---- the snap: a ring of light where the view comes into focus, a ring of focus ticks that turns and stops
    fx.shape(ring, {
      name: 'pulse', at: tSnap - 0.05, dur: 0.6, size: R * 1.9, color: 'accent', color2: 'core', glow: 0.9,
      alpha: fall(0.15, ease.out), p: { radius: (u) => 0.4 + 0.5 * ease.outCubic(u), width: (u) => (0.18 * chunk) * (1 - ease.out(u)) + 0.005 },
    });
    fx.shape(focusTicks, {
      name: 'focus', at: tSnap - 0.1, size: (u) => R * 1.7 * end(whole(tSnap - 0.1, u)), color: 'accent', color2: 'core', glow: 0.5,
      alpha: (u) => Math.min(1, u * 10) * end(whole(tSnap - 0.1, u)),
      p: {
        count: ticks, mid: 0.76, len: 0.15, width: 0.07 * chunk,
        turn: (u) => -TAU * fx.p.turn * ease.out(Math.min(1, (u * (DURATION - tSnap + 0.1)) / 0.9)),
      },
    });

    // ---- glints thrown off the rim as the view snaps
    fx.sprites({
      name: 'glints', sprite: 'flare', at: tSnap, count: fx.p.glints * n, emit: 0.08, life: [0.3, 0.55],
      from: { shape: 'ring', r: R }, speed: [0.6, 1.6], drag: 2.5, size: [0.07, 0.13], sizeOver: keys([0, 0.4], [0.25, 1], [1, 0]),
      alphaOver: pix ? undefined : fall(0.3), color: ['core', 'accent', 'primary'], glow: 1,
    });
    fx.sprites({
      name: 'glints', sprite: 'spark', at: tSnap, count: fx.p.glints * 0.5 * n, emit: 0.06, life: [0.2, 0.4],
      from: { shape: 'ring', r: R * 0.9 }, speed: [1, 2.2], drag: 3, size: [0.05, 0.08], aspect: [2, 3.5], sizeOver: fall(0.2),
      alphaOver: pix ? undefined : fall(0.2), color: ['core', 'primary'], glow: 1,
    });

    fx.light({ name: 'light', at: tSnap - 0.1, pos: [0, 0], color: 'core', intensity: keys([0, 0], [0.2, 0.9], [1, 0]), radius: 3 * R + 1, dur: 0.7 });

    fx.sound('sweep', { volume: 0.35 });
    fx.sound('sparkle', { at: tSnap, volume: 0.5 });
    fx.sound('pop', { at: tSnap, volume: 0.3 });
  },
});
