import { clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { legSleeves } from '../../shapes/ui-exosuit.ts';

/** Seconds the whole effect takes. */
const DURATION = 1.4;
/** Seconds before the first sleeve starts to fold. */
const START = 0.08;
/** The calf stack's height in units: the sleeves share it, however many there are. */
const LEG = 1.5;
/** The light front runs from this far below the ankles to this far past the top, in leg heights, so every sleeve is shut as it passes. */
const FRONT_FROM = -0.4;
const FRONT_TO = 1.4;
/** Share of the effect's time where the armour is shown whole before it fades out. */
const DISSOLVE = 0.8;

export default defineEffect({
  id: 'ui.exosuits',
  title: 'Exosuit leg seal',
  category: 'ui',
  use: 'A wearer climbs into powered armour: play it at their feet; each calf sleeve folds shut, a thin light races up the seams and every latch clicks home. Good for equipping armour or entering a mech.',
  find: {
    en: ['exosuit', 'power armour', 'armor equip', 'leg sleeves', 'suit up', 'mech boarding', 'armour seal', 'latch click', 'equip armor'],
    zh: ['外骨骼', '动力装甲', '装备穿戴', '腿甲闭合', '机甲登入', '锁扣'],
  },
  events: ['ui.ready', 'pickup.powerup'],
  timing: 'once',
  duration: DURATION,
  extent: 2.2,
  center: [0, 0.8],
  extentMax: 3,
  params: {
    sleeves: { default: 3, min: 1, max: 5, about: 'Sleeves stacked up each calf, sharing its height. Rounded to a whole number.' },
    sealTime: { default: 0.55, min: 0.3, max: 0.85, about: 'Seconds the light takes to climb the legs, folding each sleeve shut as it goes: 0.3 a snap, 0.85 a slow close.' },
    band: { default: 0.3, min: 0.12, max: 0.6, about: 'Length of the racing light along the seams, as a share of the calf.' },
    beam: { default: 1, min: 0.5, max: 2.2, about: 'Thickness and glow of the light on the seams.' },
    stance: { default: 1, min: 0.75, max: 1.5, about: 'Distance between the two legs, in units.' },
    swing: { default: 1, min: 0.4, max: 1.6, about: 'How far each plate stands open before it folds shut.' },
    clicks: { default: 4, min: 1, max: 9, about: 'Sparks thrown from each latch as it clicks.' },
    vents: { default: 6, min: 0, max: 14, about: 'Puffs of steam let out at the ankles as the seal closes; 0 for none.' },
    lock: { default: 1, min: 0.5, max: 2, about: 'Size of the ring that pulses on the floor when the last latch locks.' },
  },
  variants: {
    heavy: {
      about: 'Heavy power armour: five slow, broad sleeves under thick light and a big locking ring.',
      scale: 1.2, params: { sleeves: 5, sealTime: 0.8, beam: 1.6, lock: 1.6, vents: 12 },
    },
    scout: {
      about: 'A light scout rig: one quick sleeve on each calf with a thin bright seam.',
      colors: ['#7cffd8', '#1fb8a0', '#e8fff8'], params: { sleeves: 1, sealTime: 0.32, beam: 0.6, clicks: 2, vents: 0 },
    },
    rusted: {
      about: 'A scavenged suit: dull orange plates grinding shut slowly, hissing steam and no racing light.',
      colors: ['#c96b2c', '#7a3b16', '#ffb46b'], params: { sleeves: 4, sealTime: 0.8, swing: 1.5, vents: 14, clicks: 7 }, parts: { seam: { off: true } },
    },
    stealth: {
      about: 'A dark covert suit: narrow violet light slips up closely set legs with no steam and no sparks.',
      colors: ['#8a5cff', '#3a1f8f', '#e6dcff'], params: { stance: 0.75, band: 0.5, beam: 0.6, vents: 0 }, parts: { clicks: { off: true } },
    },
  },
  source: 'exosuits/leg-sleeves-close',
  build(fx) {
    const n = Math.round(fx.p.sleeves);
    const sep = fx.p.stance;
    const closeTime = fx.p.sealTime;
    const band = fx.p.band;
    const beam = fx.p.beam;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    // Over a light backdrop every theme turns core deep, so the light's head is the main colour there.
    const hot: Role = fx.look.backdrop === 'light' ? 'primary' : 'core';

    /** The light front at layer time u, in leg heights: below the ankles at first, past the top at the end of the close. */
    const front = (u: number): number => {
      const e = clamp01((u * DURATION - START) / closeTime);
      return FRONT_FROM + (FRONT_TO - FRONT_FROM) * 0.5 * (e + ease.smooth(e));
    };
    /** Seconds at which the front passes a height f (0 the ankles, 1 the top). */
    const timeAt = (f: number): number => {
      let t = 0;
      while (t < DURATION && front(t / DURATION) < f) t += 0.005;
      return t;
    };
    // The armour stands whole until DISSOLVE, then goes: shrinking in flat styles, fading in soft ones.
    const standing = keys([0, 1], [DISSOLVE, 1], [1, 0]);

    // ---- the legs: stacked sleeves that fold shut as the front reaches them
    fx.shape(legSleeves, {
      name: 'sleeves', pos: [0, LEG / 2], size: sep / 2 + 0.75, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.25,
      alpha: standing,
      p: { len: LEG, sep, n, front, scale: 1, swing: fx.p.swing },
    });

    // ---- the light racing up the seam of each leg
    const lit = fall(0.8);
    for (const side of [-1, 1]) {
      fx.ribbon({
        name: 'seam', path: (s) => [side * sep / 2, s * LEG], head: (u) => clamp01(front(u)), tail: (u) => clamp01(front(u) - band),
        width: (0.12 * beam * (soft ? 1 : chunk)), color: ['accent', hot], alpha: lit, glow: 1, segments: 18, taper: (s) => 0.35 + 0.65 * s,
      });
    }

    // ---- latches clicking: sparks thrown from along each seam while the front climbs
    const first = timeAt(0.05);
    const span = Math.max(0.05, timeAt(1) - first);
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'clicks', sprite: 'spark', at: first, count: fx.p.clicks * n * fx.intensity, emit: span, life: [0.2, 0.45],
        from: { shape: 'line', from: [side * sep / 2, 0.1], to: [side * sep / 2, LEG - 0.1] }, dir: side > 0 ? 0.3 : Math.PI - 0.3, spread: 1.3, speed: [1.5, 4], gravity: 5, drag: 2,
        size: [0.05, 0.09], aspect: [2, 3.5], sizeOver: fall(0.3), color: ['core', 'accent', 'primary'], glow: 1,
      });
    }

    // ---- steam let out at the ankles as the seal closes
    fx.sprites({
      name: 'vents', sprite: 'puff', at: START, count: fx.p.vents * fx.intensity, emit: closeTime * 0.7, life: [0.6, 1],
      from: { shape: 'line', from: [-sep / 2 - 0.25, 0.08], to: [sep / 2 + 0.25, 0.08] }, dir: Math.PI / 2, spread: 1.2, speed: [0.3, 0.9], gravity: -0.3, drag: 1.2,
      size: [0.1, 0.2], sizeOver: pix ? fall(0.4) : ramp(0.7, 1.4, ease.out), alphaOver: pix ? undefined : fade(0.1, 0.6), alpha: 0.5, color: 'secondary', glow: 0.3,
    });

    // ---- the lock: a ring pulses on the floor as the last latch settles, and a soft light blooms along the legs
    const locked = timeAt(1);
    const ringSize = 0.65 * fx.p.lock * (0.8 + 0.5 * sep);
    if (flat) {
      fx.shape(solidRing, {
        name: 'lock', at: locked, dur: 0.4, space: 'ground', pos: [0, 0.05], size: ringSize, color: 'accent', color2: hot, glow: 0,
        p: { radius: ramp(0.3, 0.95, ease.outCubic), width: ramp(0.14 * chunk, 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'lock', at: locked, dur: 0.4, space: 'ground', pos: [0, 0.05], size: ringSize, color: 'accent', color2: hot, glow: 0.8, alpha: fall(0.2),
        p: { radius: ramp(0.3, 0.95, ease.outCubic), width: ramp(0.12, 0.02, ease.out), bloom: 0.8 },
      });
    }
    if (soft) {
      fx.shape(glow, {
        name: 'seam', at: locked - 0.1, dur: 0.6, pos: [0, LEG / 2], size: [sep / 2 + 0.7, LEG / 2 + 0.3], color: 'secondary', color2: 'accent', glow: 1,
        alpha: keys([0, 0], [0.25, 0.4], [1, 0]), p: { power: 1.8 },
      });
    }

    fx.light({ name: 'light', pos: [0, LEG / 2], color: 'accent', radius: 2.2, intensity: keys([0, 0], [0.2, 0.7], [0.55, 1.1], [1, 0]) });
    fx.sound('sweep', { at: START, volume: 0.5 });
    fx.sound('pop', { at: locked, volume: 0.6 });
    fx.feel({ at: locked, shake: 0.06 });
  },
});
