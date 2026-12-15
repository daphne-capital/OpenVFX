import { bump, clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { glow, burst } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { henshinBelt, henshinBuckle, henshinCoin, henshinPlates } from '../../shapes/ambient-tokusatsu.ts';

type Param = 'coinSpin' | 'flashWidth' | 'plateSpeed' | 'plates' | 'reach' | 'span' | 'buckle' | 'sparks';

const UP = Math.PI / 2;
/** Whole transformation, seconds: coin 0..0.3, click at 0.3, belt and light run 0.3..1.0, plates 0.6..1.7. */
const TOTAL = 1.75;
const CLICK = 0.3;
const PLATES_AT = 0.6;
const PLATES_DUR = 1.1;

/** The transformation: a coin flicked into a belt buckle, a click, light along the belt and up the body, then plates. */
function henshin(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  // Half the body's width in units: a character is about one unit wide.
  const span = 0.6 * fx.p.span;
  const T = fx.p.reach;
  const bk = fx.p.buckle;
  const fw = fx.p.flashWidth;
  const speed = calm ? fx.p.plateSpeed * 0.7 : fx.p.plateSpeed;
  const spins = calm ? 1 : fx.p.coinSpin;
  const count = Math.round(fx.p.plates);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  // How long the plates take to all be in, as a share of their layer; the gleam and the fade follow.
  const fin = Math.min(0.62, 0.5 / speed);
  const landed = PLATES_AT + PLATES_DUR * fin;
  const chest: [number, number] = [0, 0.1 + 0.6 * T];
  const sparkSize = keys([0, 1], [0.6, 0.8], [1, 0]);
  const sparkAlpha = pix ? undefined : fall(0.4);

  // ---- the coin: flicked up from the hand, it spins down into the buckle

  const flight = (u: number): number => ease.smooth(clamp01(u));
  fx.shape(henshinCoin, {
    name: 'coin', dur: CLICK,
    pos: (u) => [lerp(-1.1 * span, 0, flight(u)), lerp(0.55, 0.02, u) + 0.95 * Math.sin(Math.PI * u) * (0.6 + 0.4 * T / 1.3)],
    size: [(u) => Math.max(0.05, Math.abs(Math.cos(TAU * spins * u))) * 0.32 * bk, (u) => 0.26 * bk * keys([0, 1], [0.8, 1], [1, 0.4])(u)],
    rot: (u) => -0.5 * (1 - u), color: 'gold', color2: 'core', color3: 'accent', glow: 0.5,
    alpha: fall(0.85), p: { radius: 0.8 },
  });

  // ---- the belt and its buckle, waiting, then lit by the click

  const wait = 0.28;
  const litAt = CLICK / TOTAL;
  fx.shape(henshinBuckle, {
    name: 'buckle', pos: [0, 0], size: (u) => 0.5 * bk * (u < litAt ? 0.8 + 0.2 * ease.out(Math.min(1, u / 0.1)) : 1 + 0.22 * bump(0.03)((u - litAt) / 0.25) - 0.6 * ease.in(Math.max(0, (u - 0.88) / 0.12))),
    color: 'accent', color2: 'core', color3: 'secondary', glow: 0.8,
    alpha: (u) => Math.min(1, u / 0.06) * (u > 0.9 ? 1 - (u - 0.9) / 0.1 : 1),
    p: { radius: 0.5, ring: 0.14, emblem: 0.3, bloom: 1, lit: (u) => (u < litAt ? wait * 0.2 : 1 - 0.3 * ease.in(clamp01((u - 0.7) / 0.3))) },
  });
  fx.shape(henshinBelt, {
    name: 'belt', at: CLICK, dur: TOTAL - CLICK, pos: [0, 0], size: [1.8 * span, 0.5],
    color: 'primary', color2: 'core', color3: 'secondary', glow: 0.7,
    alpha: fall(0.7, ease.out),
    p: {
      reach: (u) => 0.14 + 0.5 * ease.outCubic(clamp01(u / 0.28)),
      width: Math.min(0.4, 0.17 * Math.sqrt(chunk)),
      segments: 9,
      lit: keys([0, 1], [0.3, 0.7], [1, 0.2]),
    },
  });

  // ---- light running up both sides of the body

  const reachY = 1.05 * T;
  const surgeW = 0.15 * Math.sqrt(chunk);
  for (const side of [-1, 1]) {
    fx.ribbon({
      name: 'surge', at: CLICK + 0.06, dur: 0.62,
      path: (s, u) => [side * span * (0.35 + 0.65 * ease.out(s)) + 0.03 * Math.sin(s * 9 - u * 12), 0.1 + s * reachY],
      head: ramp(0.02, 1, ease.outCubic), tail: keys([0, 0], [0.6, 0.1], [1, 0.9]),
      width: keys([0, 0.4 * surgeW], [0.2, surgeW], [0.7, 0.9 * surgeW], [1, 0.3 * surgeW]),
      color: ['secondary', 'secondary', 'primary', 'core'], glow: 0.9, alpha: fall(0.6),
    });
  }

  // ---- the click: a flash at the buckle

  const ringSpec = (at: number, centre: [number, number], size: number, partName: string): void => {
    if (flat) {
      fx.shape(solidRing, {
        name: partName, at, dur: 0.34, pos: centre, size, color: 'accent', color2: 'core', color3: 'primary', glow: 0,
        p: { radius: ramp(0.3, 0.92, ease.outCubic), width: ramp(0.07 * chunk * Math.sqrt(fw), 0) },
      });
    } else {
      fx.shape(ring, {
        name: partName, at, dur: 0.34, pos: centre, size: size * 1.2, color: 'accent', color2: 'core', color3: 'primary', glow: 0.8,
        alpha: fall(0.25, ease.out),
        p: { radius: ramp(0.15 / 1.2, 0.92 / 1.2, ease.outCubic), width: ramp(0.16 * Math.sqrt(fw) / 1.2, 0.02 / 1.2, ease.out), bloom: 0.8 },
      });
    }
  };
  ringSpec(CLICK, [0, 0], 1.1 * bk, 'flash');
  if (!calm) {
    fx.shape(burst, {
      name: 'flash', at: CLICK, dur: 0.16, pos: [0, 0], size: ramp(0.8 * bk * (0.7 + 0.3 * fw), 1.25 * bk * (0.7 + 0.3 * fw), ease.outExpo),
      rot: fx.rand.angle(), color: 'core', color2: 'primary', alpha: fall(0.3), glow: 0.9,
      p: { spikes: 8, sharp: 2.4 / fw, inner: ramp(0.35, 0.12), jitter: 0.25, radius: 0.95 },
    });
  }
  if (soft) {
    fx.shape(glow, {
      name: 'flash', at: CLICK, dur: 0.5, pos: [0, 0], size: ramp(0.9 * bk, 1.7 * bk, ease.outCubic), color: 'primary', color2: 'core',
      alpha: keys([0, 0], [0.1, 0.8], [1, 0]), glow: 1, p: { power: 1.8 },
    });
  }
  fx.sprites({
    name: 'sparks', at: CLICK, sprite: 'spark', count: fx.p.sparks * 0.5 * n, emit: 0.03, life: [0.22, 0.45],
    from: { shape: 'disc', r: 0.1 }, speed: [2.5, 6.5], drag: 4.5, size: [0.06, 0.1], aspect: pix ? [1.2, 2] : [2.5, 4.5],
    sizeOver: fall(0.3), alphaOver: sparkAlpha, color: ['core', 'primary', 'accent'], glow: 1,
  });

  // ---- the plates slide over the chest, bottom first, then gleam and let go

  fx.shape(henshinPlates, {
    name: 'plates', at: PLATES_AT, dur: PLATES_DUR, pos: [0, 0.6 * T + 0.05], size: [1.0 * span, 0.6 * T],
    color: 'primary', color2: 'core', color3: 'accent', glow: 0.5,
    alpha: (u) => (u < 0.78 ? 1 : fall(0.78)(u)),
    p: {
      count, gap: 0.04, waist: 0.5, shoulder: 0.98,
      slide: (u) => clamp01(u / fin),
      gleam: (u) => clamp01((u - fin) / 0.22),
      lit: (u) => bump(fin + 0.04)(u) * 0.6,
    },
  });

  // ---- the finish: a ring from the chest and sparks off the seams of the plates

  ringSpec(landed, chest, 1.6 * Math.max(span, 0.8), 'flare');
  fx.sprites({
    name: 'sparks', at: landed, sprite: 'spark', count: fx.p.sparks * n, emit: 0.05, life: [0.3, 0.6],
    from: { shape: 'box', w: 1.5 * span, h: 0.8 * T, at: chest }, speed: [1.5, 5], drag: 3.5, size: [0.06, 0.11], aspect: pix ? [1.2, 2] : [2.2, 4],
    sizeOver: sparkSize, alphaOver: sparkAlpha, color: ['core', 'primary', 'accent', 'secondary'], glow: 1,
  });
  fx.sprites({
    name: 'sparks', at: landed, sprite: 'mote', count: fx.p.sparks * 0.5 * n, emit: 0.2, life: [0.5, 0.8],
    from: { shape: 'box', w: 1.3 * span, h: 0.6 * T, at: chest }, dir: UP, spread: 0.6, speed: [0.4, 1.2], gravity: -1.2, drag: 0.8,
    size: [0.06, 0.1], sizeOver: keys([0, 0.3], [0.2, 1], [0.7, 0.8], [1, 0]), alphaOver: pix ? undefined : fade(0.15, 0.4),
    color: ['primary', 'accent', 'core'], glow: 1,
  });

  fx.light({ name: 'light', at: CLICK, dur: 0.5, pos: [0, 0.2], color: 'primary', intensity: keys([0, 0], [0.1, 2], [1, 0]), radius: 3.5 });
  fx.light({ name: 'light', at: landed, dur: 0.6, pos: chest, color: 'accent', intensity: keys([0, 0], [0.15, 2.2], [1, 0]), radius: 5.5 });
  fx.feel(calm ? {} : { shake: 0.12, hitstop: 40 });
  fx.feel(calm ? {} : { at: landed, shake: 0.25, zoom: 0.03 });

  fx.sound('coin');
  fx.sound('hit', { at: CLICK, pitch: 0.9 });
  fx.sound('rise', { at: CLICK + 0.1, volume: 0.6 });
  fx.sound('sweep', { at: PLATES_AT, volume: 0.5 });
  fx.sound('sparkle', { at: landed, volume: 0.8 });
}

export default defineEffect({
  id: 'ambient.tokusatsu',
  title: 'Henshin belt transformation',
  category: 'ambient',
  use: 'A hero transforms: a coin clicks into a belt buckle, light runs up the body and armour plates slide on. Play it with the origin at the hero\'s waist buckle.',
  find: {
    en: ['transformation', 'henshin', 'transform', 'hero transform', 'belt buckle', 'armour up', 'power up', 'costume change', 'suit up', 'coin click', 'tokusatsu'],
    zh: ['变身', '变身腰带', '特摄', '装甲', '换装', '腰带', '英雄变身'],
  },
  events: ['pickup.powerup', 'levelup'],
  timing: 'once',
  duration: TOTAL,
  source: 'tokusatsu/coin-click-transform',
  extent: 2.5,
  center: [0, 0.85],
  extentMax: 4.8,
  params: {
    coinSpin: { default: 3, min: 1, max: 8, about: 'How many times the coin turns over on its way into the buckle.' },
    flashWidth: { default: 1, min: 0.4, max: 2.5, about: 'Width of the click\'s starburst and shock ring: 0.4 thin needles, 2.5 fat blades.' },
    plateSpeed: { default: 1, min: 0.7, max: 2, about: 'How fast the armour plates slide in: the plates arrive sooner and the finish comes earlier.' },
    plates: { default: 4, min: 2, max: 6, about: 'Number of armour plates stacked up the chest. Rounded to a whole number.' },
    reach: { default: 1.3, min: 0.9, max: 2.2, about: 'How tall the body is: how high the light runs and how tall the plate stack stands, in units.' },
    span: { default: 1, min: 0.6, max: 1.6, about: 'How wide the body is: the belt, the plates and where the coin comes from.' },
    buckle: { default: 1, min: 0.6, max: 1.8, about: 'Size of the buckle, the coin and the click flash.' },
    sparks: { default: 16, min: 0, max: 40, about: 'How many sparks the click and the finish throw; 0 for none.' },
  },
  variants: {
    scarlet: {
      about: 'A red and gold hero: a hot red belt and armour with golden sparks.',
      colors: { primary: '#ff2b2b', secondary: '#a80f1d', accent: '#ffc83d', core: '#fff0c8' }, params: { flashWidth: 1.6, plates: 5 },
    },
    cosmic: {
      about: 'A deep-space hero in blue and violet with a slow coin and a tall, many-plated suit.',
      colors: ['#3d7bff', '#7a3dff', '#7ff6ff', '#e8f4ff'], params: { coinSpin: 6, plates: 6, reach: 1.9, plateSpeed: 0.8 },
    },
    mini: {
      about: 'A small, quick transformation for a tiny sidekick: a short body, few plates and a handful of sparks.',
      scale: 0.65, params: { plates: 3, sparks: 7, plateSpeed: 1.6, coinSpin: 2 },
    },
    plain: {
      about: 'A restrained version: no coin, no sparks, only the light along the belt and the plates sliding on.',
      params: { sparks: 0, flashWidth: 0.5 }, parts: { coin: { off: true }, sparks: { off: true } },
    },
  },
  build(fx) {
    henshin(fx, false);
  },
  reduced(fx) {
    henshin(fx, true);
  },
});
