import { bump, clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { burst, disc, glow, ring } from '../../shapes/basic.ts';
import { crackWeb, glassPane } from '../../shapes/destruction-crack.ts';

/** The pane is wider than it is tall, like a window; this is its width over its height. */
const WIDE = 1.3;
/** The shapes draw the frame 0.92 of the way to the quad's edge. */
const FRAME = 0.92;
/** How long the whole effect plays, in seconds. */
const LIFE = 1.9;

export default defineEffect({
  id: 'destruction.destruction',
  title: 'Star crack',
  category: 'destruction',
  use: 'Something small hits a pane of glass, a screen, a visor or a mirror and cracks it without breaking it. Play it at the point of impact, with the pane centred on it.',
  find: {
    en: ['star crack', 'cracked glass', 'glass crack', 'shatter', 'cracks', 'window crack', 'broken screen', 'impact crack', 'bullet hole glass', 'spiderweb crack'],
    zh: ['星形裂纹', '玻璃裂开', '裂纹', '玻璃碎裂', '屏幕碎裂', '蛛网裂痕'],
  },
  events: ['break.glass'],
  timing: 'once',
  duration: LIFE,
  extent: 2.5,
  // At size 3 the pane is 3.9 units half-wide; the chips and glints stay inside it.
  extentMax: 4.4,
  elemental: true,
  source: 'destruction/star-crack-ring',
  params: {
    cracks: { default: 9, min: 5, max: 16, about: 'How many long cracks star out from the point of impact: few is a clean star, many is a dense web.' },
    rings: { default: 2, min: 1, max: 4, about: 'How many crooked ring cracks join the long ones as the front passes: 1 is a loose star, 4 a tight web.' },
    size: { default: 1.7, min: 1, max: 3, about: 'Half the height of the pane in units; the pane is a third wider than tall and the cracks race to its frame.' },
    speed: { default: 1, min: 0.5, max: 2, about: 'How hard the pebble strikes: the faster, the quicker the cracks race out to the frame.' },
    crooked: { default: 0.5, min: 0, max: 1, about: 'How crooked the cracks run: 0 is ruler-straight, 1 is jagged and wandering.' },
    thickness: { default: 1, min: 0.5, max: 2, about: 'How thick the cracks are; 2 is wide, bright fractures, 0.5 hairlines.' },
    star: { default: 1, min: 0.4, max: 1.8, about: 'Size of the white star that blooms at the point of impact.' },
    chips: { default: 8, min: 0, max: 24, about: 'How many chips of glass spring from the impact and fall; 0 for none.' },
    chipSpeed: { default: 2.6, min: 1, max: 5, about: 'Top speed of the chips in units per second: how far they are thrown before they fall.' },
    glints: { default: 10, min: 2, max: 24, about: 'How many bright glints of glass dust sparkle across the pane as the cracks settle.' },
  },
  variants: {
    bulletproof: {
      about: 'Thick laminated glass that takes a heavy round: a few fat white cracks, a big star and almost no chips.',
      scale: 1.1, params: { cracks: 6, rings: 1, thickness: 1.8, star: 1.5, chips: 2, crooked: 0.2 }, shake: 1.6,
    },
    frost: {
      about: 'Ice on a pane: pale blue hairline cracks racing slowly and wandering in a tight web, with a sparkle of frost.',
      colors: ['#bfe8ff', '#5fb4ff', '#eafaff'],
      params: { cracks: 13, rings: 4, thickness: 0.6, speed: 0.6, crooked: 0.9, glints: 20, chips: 0 }, parts: { shock: { off: true } },
    },
    screen: {
      about: 'A cracked phone or monitor: tight, fast, straight green-white fractures over a small bright pane with no chips.',
      colors: { primary: '#9dffb0', secondary: '#1f6b3a', accent: '#e8fff0', core: '#ffffff' },
      scale: 0.7, params: { cracks: 12, rings: 3, crooked: 0.1, speed: 1.8, thickness: 0.7, chips: 0 },
    },
    shattering: {
      about: 'A pane about to go: a wide, dense, red-hot web with chips raining off it and a hard shake.',
      colors: ['#ff6a3d', '#c21d1d', '#ffe3a8'],
      params: { cracks: 15, rings: 3, crooked: 0.7, chips: 22, chipSpeed: 4.4, size: 2.4, speed: 1.4, thickness: 1.0, glints: 22 }, shake: 2,
    },
  },
  build(fx) {
    const k = Math.sqrt(fx.intensity);
    const P = fx.p.size * k; // half the pane's height, in units
    const quad: readonly [number, number] = [(P * WIDE) / FRAME, P / FRAME];
    const race = 0.46 / fx.p.speed; // seconds for the front to reach the frame
    const raced = (u: number, at: number, dur: number): number => ease.outCubic(clamp01((u * dur - at) / race));
    const R = Math.min(P * 0.9, 1.7) * fx.p.star; // size of the star

    // The pane: a frame and a faint tint, with two glints that slide across it as the cracks spread.
    fx.shape(glassPane, {
      name: 'pane', dur: LIFE, size: quad, color: 'secondary', color2: 'core', glow: 0.5,
      alpha: keys([0, 1], [0.8, 1], [1, 0]),
      p: { slide: ramp(0.15, 0.85, ease.smooth), glint: 0.045, frame: 0.045, tint: 0.16 },
    });

    // The white flash and star that bloom where the pebble lands, and the small crushed spot that stays.
    if (fx.look.edge > 0.2) {
      fx.shape(glow, {
        name: 'star', dur: 0.14, size: ramp(0.7 * R, 1.4 * R, ease.outExpo), color: 'core', color2: 'core', alpha: fall(0.25), glow: 1,
      });
    } else {
      fx.shape(disc, {
        name: 'star', dur: 0.1, size: ramp(0.4 * R, 0.8 * R, ease.outExpo), color: 'core', color2: 'core', alpha: fall(0.4), glow: 1,
        p: { radius: 0.8, bloom: 0 },
      });
    }
    fx.shape(burst, {
      name: 'star', dur: 0.3, size: ramp(0.35 * R, 1.25 * R, ease.outExpo), rot: fx.rand.angle(), color: 'core', color2: 'accent',
      alpha: fall(0.45), glow: 0.9, p: { spikes: Math.max(6, Math.round(fx.p.cracks)), sharp: 2.4, inner: ramp(0.3, 0.1), jitter: 0.5 },
    });
    fx.shape(burst, {
      name: 'star', at: 0.1, dur: LIFE - 0.4, size: 0.34 * R, rot: fx.rand.angle(), color: 'accent', color2: 'core',
      alpha: keys([0, 0], [0.04, 1], [0.7, 1], [1, 0]), glow: 0.6, p: { spikes: 5, sharp: 1.2, inner: 0.35, jitter: 0.6 },
    });

    // The shock: a thin ring that outruns the cracks, then is gone.
    fx.shape(ring, {
      name: 'shock', dur: race * 0.9, size: quad[1] * 1.15, color: 'accent', color2: 'core', alpha: fall(0.3, ease.out), glow: 0.7,
      p: { radius: ramp(0.08, 0.95, ease.outCubic), width: ramp(0.1, 0.015, ease.out) },
    });

    // The cracks: they race out to the frame and cool from white to the main colour, then fade as the pane rests.
    const cracksAt = 0.02;
    fx.shape(crackWeb, {
      name: 'cracks', at: cracksAt, dur: LIFE - cracksAt, size: quad, color: 'core', color2: 'primary', color3: 'accent', glow: 0.9,
      alpha: keys([0, 1], [0.8, 1], [1, 0]),
      p: {
        reach: (u) => raced(u, 0, LIFE - cracksAt),
        count: Math.round(fx.p.cracks), rings: Math.round(fx.p.rings), jag: fx.p.crooked,
        width: 0.05 * fx.p.thickness,
        heat: (u) => 0.3 + 0.6 * (1 - ease.outCubic(clamp01((u * (LIFE - cracksAt) - race * 0.3) / 0.9))),
      },
    });

    // Chips of glass that jump from the impact and fall, and glints that sparkle over the pane as it settles.
    if (fx.p.chips >= 1) {
      fx.sprites({
        name: 'chips', sprite: 'shard', at: 0.02, count: fx.p.chips * fx.intensity, emit: race * 0.5, life: [0.45, 0.8],
        from: { shape: 'disc', r: 0.25 * P }, speed: [0.4 * fx.p.chipSpeed, fx.p.chipSpeed], drag: 2.2, gravity: 4.5,
        size: [0.07, 0.13], rot: [0, 6.28], spin: [-6, 6], sizeOver: fall(0.45), alphaOver: fall(0.6),
        color: ['accent', 'core', 'primary'], glow: 0.8,
      });
    }
    fx.sprites({
      name: 'glints', sprite: 'spark', at: race * 0.5, count: fx.p.glints * fx.intensity, emit: race * 1.2, life: [0.3, 0.6],
      from: { shape: 'box', w: P * WIDE * 0.9, h: P * 0.9 }, speed: [0, 0.4], gravity: 1.5, size: [0.06, 0.11], aspect: [1.5, 2.5],
      sizeOver: bump(0.35), color: ['core', 'accent', 'primary'], glow: 1,
    });

    fx.light({ name: 'light', dur: 0.4, color: 'primary', radius: 4.5 * P / 1.7, intensity: keys([0, 1.6], [0.2, 0.8], [1, 0]) });
    fx.feel({ shake: 0.22, hitstop: 45 });
    fx.sound('hit');
    fx.sound('sparkle', { at: race * 0.8, volume: 0.5 });
  },
});
