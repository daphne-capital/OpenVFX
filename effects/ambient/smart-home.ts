import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { wakingRing } from '../../shapes/ambient-waking-ring.ts';

type Param = 'radius' | 'wake' | 'width' | 'seeds' | 'flicker' | 'glow' | 'pulse' | 'motes';

/** Seconds the whole effect lasts. */
const DUR = 2;
/** Seconds the ring spends flickering, with its first dot lit, before the light starts to climb. */
const FLICKER = 0.35;
/** Seconds the ring takes to close at the end. */
const CLOSE = 0.3;

export default defineEffect({
  id: 'ambient.smart-home',
  title: 'Waking ring',
  category: 'ambient',
  use: 'A smart speaker or voice assistant hears its name: a ring of light wakes on the table and fills round. Play it at the spot the device stands, flat on the ground.',
  find: {
    en: ['waking ring', 'voice assistant', 'smart speaker', 'wake word', 'listening', 'light ring', 'smart home', 'ambient computing', 'activate'],
    zh: ['唤醒', '智能音箱', '语音助手', '光环', '智能家居', '聆听'],
  },
  events: ['ui.ready', 'ui.confirm'],
  timing: 'once',
  duration: DUR,
  extent: 2.6,
  center: [0, 0.35],
  extentMax: 5.6,
  source: 'smart-home/waking-ring',
  params: {
    radius: { default: 1.2, min: 0.6, max: 2, about: 'Radius of the ring on the counter, in units.' },
    wake: { default: 0.8, min: 0.4, max: 1.2, about: 'Seconds the light takes to climb all the way round: short is a snap, long a slow waking.' },
    width: { default: 1, min: 0.4, max: 2, about: 'Width of the ring and of its glow: 0.4 a fine line, 2 a broad band.' },
    seeds: { default: 1, min: 1, max: 4, about: 'How many dots the light starts from; each climbs its own share of the circle. Rounded to a whole number.' },
    flicker: { default: 3, min: 0, max: 6, about: 'How many times the ring flickers before the light climbs; 0 for none. Rounded to a whole number.' },
    glow: { default: 1, min: 0, max: 2, about: 'Strength of the warm light pooled inside the ring; 0 for none.' },
    pulse: { default: 1, min: 0, max: 1.5, about: 'Size of the ring that spreads out when the circle is complete; 0 for none.' },
    motes: { default: 6, min: 0, max: 16, about: 'Warm motes that drift up from the ring as it wakes; 0 for none.' },
  },
  variants: {
    ember: {
      about: 'A warm orange waking, slow, with many drifting motes: a fireside speaker.',
      colors: ['#ff8a2b', '#7a2a0a', '#ffd9a0', '#fff1d6'], params: { wake: 1.2, motes: 14, glow: 1.5 },
    },
    quick: {
      about: 'A fast, small wake with no flicker: the light snaps round a tight ring.',
      params: { radius: 0.8, wake: 0.4, flicker: 0, width: 0.7, motes: 2 }, speed: 1.2,
    },
    crown: {
      about: 'Four dots climb at once to close a broad ring, with a wide pulse at the end.',
      params: { seeds: 4, width: 1.6, pulse: 1.5, radius: 1.6, wake: 0.7 },
    },
    cold: {
      about: 'A cold blue wake in a hair-fine ring with no warm pool or motes: a quiet standby light.',
      colors: ['#58a8ff', '#1c3f8f', '#9fd4ff', '#e8f6ff'], params: { width: 0.5, glow: 0, motes: 0, flicker: 5 },
    },
  },
  build(fx) {
    const flat = fx.look.solid > 0;
    const R = fx.p.radius;
    const wake = fx.p.wake;
    const seeds = Math.max(1, Math.round(fx.p.seeds));
    const flicks = Math.round(fx.p.flicker);
    const W = 0.16 * fx.p.width * Math.sqrt(R);
    const glowK = fx.p.glow;
    const n = fx.intensity;
    // The quad is larger than the ring so its bloom is never cut off.
    const Q = R * 1.3 + W * 3;
    const done = FLICKER + wake;
    const close = DUR - CLOSE;
    const seconds = (u: number): number => u * DUR;
    /** The effect's time at layer time u of a layer that starts after the flicker. */
    const late = (u: number): number => FLICKER + u * (DUR - FLICKER);

    /** 1 while the ring is lit, 0 or dim in the off beats of its flicker. */
    const flick = (t: number): number => {
      if (flicks <= 0 || t >= FLICKER) return 1;
      return Math.floor((t / FLICKER) * flicks * 2) % 2 === 0 ? 1 : (flat ? 0 : 0.12);
    };
    /** How far round the light has climbed, 0 to 1, easing in and out. */
    const climb = (t: number): number => ease.smooth(clamp01((t - FLICKER) / wake));
    /** 1 until the ring closes, then 0. */
    const keep = (t: number): number => 1 - ease.in(clamp01((t - close) / CLOSE));

    // The ring: dark and dim at first, then filled with light round its circle, glowing warm when it is complete.
    fx.shape(wakingRing, {
      name: 'ring', space: 'ground', dur: DUR, size: Q, color: 'primary', color2: 'core', color3: 'secondary', glow: 0.7,
      alpha: (u) => flick(seconds(u)) * (flat ? 1 : keep(seconds(u))),
      p: {
        radius: R / Q,
        width: (u) => (W / Q) * (flat ? keep(seconds(u)) : 1),
        sweep: (u) => climb(seconds(u)),
        seeds,
        warm: (u) => ease.smooth(clamp01((seconds(u) - done) / 0.2)),
      },
    });

    // The front of the light climbing round, one for each dot. Soft themes draw a small glow; flat themes a solid dot.
    for (let j = 0; j < seeds; j++) {
      const at = (u: number): [number, number] => {
        const a = ((climb(seconds(u)) + 0.01 + j) / seeds) * Math.PI * 2;
        return [R * Math.sin(a), R * Math.cos(a)];
      };
      const head = Math.min(DUR, done + 0.15);
      const fade = (u: number): number => flick(u * head) * (1 - ease.in(clamp01((u * head - done) / 0.15)));
      if (flat) {
        fx.shape(disc, {
          name: 'head', space: 'ground', dur: head, pos: (u) => at(u * head / DUR), size: (u) => (0.5 * W + 0.04) * fade(u), color: 'core', color2: 'core',
          p: { radius: 0.9, bloom: 0 },
        });
      } else {
        fx.shape(glow, {
          name: 'head', space: 'ground', dur: head, pos: (u) => at(u * head / DUR), size: (u) => (0.9 * W + 0.2) * fade(u), color: 'core', color2: 'primary',
          alpha: fade, glow: 1, p: { power: 1.4 },
        });
      }
    }

    // The warm light pooled inside the ring as it fills; flat themes, with no soft light, get an inner ring instead.
    if (flat) {
      fx.shape(ring, {
        name: 'pool', space: 'ground', at: FLICKER, dur: DUR - FLICKER, size: R * (0.9 + 0.3 * Math.min(glowK, 1.5)) * (glowK > 0 ? 1 : 0),
        color: 'accent', color2: 'accent',
        p: {
          radius: 0.5,
          width: (u) => 0.12 * clamp01(u * 4) * keep(late(u)),
          bloom: 0,
        },
      });
    } else {
      fx.shape(glow, {
        name: 'pool', space: 'ground', at: FLICKER, dur: DUR - FLICKER, size: R * 0.95, color: 'secondary', color2: 'accent',
        alpha: (u) => Math.min(1, 0.45 * glowK) * ease.smooth(clamp01(u * (DUR - FLICKER) / (wake + 0.1))) * keep(late(u)),
        glow: 1, p: { power: 1.8 },
      });
    }

    // The ring that spreads out from the full circle.
    fx.shape(ring, {
      name: 'pulse', space: 'ground', at: done, dur: 0.5, size: R * 2.1 * fx.p.pulse, color: 'accent', color2: 'core',
      alpha: (u) => 1 - ease.in(u), glow: 0.8,
      p: { radius: (u) => 0.4 + 0.4 * ease.outCubic(u), width: (u) => 0.1 * (1 - 0.8 * u), bloom: 0.5 },
    });

    // Warm motes drifting up from the counter as the ring wakes.
    if (fx.p.motes >= 1) {
      fx.sprites({
        name: 'motes', sprite: 'mote', at: FLICKER, count: fx.p.motes * n, emit: Math.min(wake + 0.2, 0.8), life: [0.45, 0.7],
        from: { shape: 'box', w: R * 1.6, h: R * 0.3 }, dir: Math.PI / 2, spread: 0.6, speed: [0.3, 0.8], gravity: -0.8,
        size: [0.06, 0.1], sizeOver: (u) => 1 - u * u, alphaOver: (u) => Math.sin(Math.PI * Math.min(1, u * 1.2)), color: ['accent', 'core', 'primary'], glow: 1,
      });
    }

    fx.light({ name: 'pool', at: FLICKER, dur: DUR - FLICKER, color: 'primary', radius: 2 + 1.5 * R, intensity: (u) => 1.6 * glowK * ease.smooth(clamp01(u * 2)) * (1 - ease.in(u)) });
    fx.sound('rise', { at: FLICKER, volume: 0.6 });
    fx.sound('sparkle', { at: done, volume: 0.8 });
  },
});
