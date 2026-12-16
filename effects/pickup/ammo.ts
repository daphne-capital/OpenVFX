import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ammoMark, tacticalRing } from '../../shapes/ammo.ts';
import { burst, glow } from '../../shapes/basic.ts';

type Params =
  | 'rounds'
  | 'emblemSize'
  | 'rise'
  | 'ringSize'
  | 'bracketSpan'
  | 'casings'
  | 'burst'
  | 'sparks';

const UP = Math.PI / 2;

function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const k = Math.sqrt(fx.intensity);
  const { rounds, emblemSize, rise, ringSize, bracketSpan, casings, burst: burstSpd, sparks } = fx.p;

  // ---- 1. Crisp pickup snap flash (`flash`) right at the origin (compact so cartridges read immediately).
  const flashDur = flat ? 0.13 : 0.15;
  if (!calm) {
    fx.shape(burst, {
      name: 'flash', at: 0, dur: flashDur,
      size: (u) => (0.48 + 0.28 * bump(0.26)(u)) * Math.sqrt(emblemSize) * k,
      rot: Math.PI / 4,
      color: 'primary', color2: 'core', glow: soft ? 0.88 : 0.1,
      alpha: flat ? keys([0, 1], [0.74, 1], [0.78, 0]) : keys([0, 0.85], [0.22, 1], [1, 0]),
      p: {
        radius: flat ? keys([0, 0.25], [0.28, 0.84], [0.72, 0.35], [0.76, 0], [1, 0]) : 0.84,
        spikes: 4, sharp: 2.3, inner: 0.22, jitter: 0,
      },
    });
  } else {
    fx.shape(burst, {
      name: 'flash', at: 0, dur: flashDur,
      size: 0.56 * Math.sqrt(emblemSize) * k,
      rot: Math.PI / 4,
      color: 'primary', color2: 'core', glow: soft ? 0.55 : 0.08,
      alpha: flat ? keys([0, 1], [0.72, 1], [0.76, 0]) : keys([0, 0.5], [0.3, 0.65], [1, 0]),
      p: {
        radius: flat ? keys([0, 0.45], [0.4, 0.7], [0.72, 0.38], [0.76, 0], [1, 0]) : 0.72,
        spikes: 4, sharp: 2.0, inner: 0.34, jitter: 0,
      },
    });
  }
  if (soft) {
    fx.shape(glow, {
      name: 'flash', at: 0, dur: 0.2,
      size: (u) => (0.85 + 0.42 * ease.outCubic(u)) * Math.sqrt(ringSize) * k,
      color: 'accent', color2: 'core', glow: 0.82,
      alpha: keys([0, calm ? 0.52 : 0.76], [0.2, calm ? 0.48 : 0.66], [1, 0]),
      p: { radius: 0.9, power: 2.1 },
    });
  }

  // ---- 2. Tactical notched lock-on ring (`ring`) snapping open around the pickup.
  const ringDur = flat ? 0.3 : 0.34;
  const ringQuad = 1.18 * ringSize * k;
  const ringPeakW = (pix ? 0.2 : flat ? 0.16 : 0.13) * Math.sqrt(chunk);
  fx.shape(tacticalRing, {
    name: 'ring', at: 0.01, dur: ringDur,
    size: ringQuad,
    rot: calm ? 0 : (u) => 0.18 * ease.outCubic(u),
    color: 'secondary', color2: 'accent', color3: 'core',
    glow: soft ? 0.72 : 0.08,
    alpha: flat ? 1 : keys([0, 0.95], [0.34, 0.9], [0.95, 0], [1, 0]),
    p: {
      radius: ramp(0.22, 0.86, ease.outCubic),
      width: flat
        ? keys([0, ringPeakW * 0.9], [0.22, ringPeakW], [0.62, ringPeakW * 0.62], [0.7, 0], [1, 0])
        : ramp(ringPeakW, 0.024, ease.out),
      ticks: 0.2,
      bloom: soft ? 0.72 : 0,
    },
  });

  // ---- 3. Tumbling brass casing shards (`casings`) hopping cleanly outward from the sides under real gravity.
  const casingCount = casings * fx.intensity;
  const casingSize = flat
    ? keys([0, 0.55], [0.16, 1], [0.68, 0.66], [0.74, 0], [1, 0])
    : keys([0, 0.45], [0.16, 1], [0.74, 0.72], [1, 0]);
  fx.sprites({
    name: 'casings', sprite: 'shard', at: 0.04, emit: 0.04,
    count: casingCount,
    life: [0.28, 0.44],
    from: { shape: 'ring', r: 0.54 * Math.sqrt(emblemSize) },
    dir: UP, spread: calm ? 0.95 : 2.1,
    speed: [2.15 * burstSpd, 3.45 * burstSpd],
    gravity: 8.2,
    drag: 1.35,
    size: [0.082, 0.122],
    aspect: pix ? 1.45 : [1.75, 2.45],
    rot: [0, Math.PI * 2],
    spin: calm ? [-2, 2] : [-12, 12],
    sizeOver: casingSize,
    alphaOver: flat ? fade(0, 0) : fade(0.05, 0.3),
    color: ['accent', 'primary', 'secondary'],
    glow: soft ? 0.74 : 0.08,
  });

  // ---- 4. Twin symmetrical reload brackets (`brackets`) sweeping upward cleanly outside the cartridges.
  const brkDur = calm ? 0.34 : 0.38;
  const brkW = (flat ? 0.145 : 0.15) * Math.sqrt(chunk) * (0.78 + 0.22 * Math.sqrt(bracketSpan));
  const brkRise = calm ? rise * 0.65 : rise;
  const brkTop = Math.max(0.55, brkRise * 1.25 + 0.24);
  const brkBot = -0.34;
  for (const side of [-1, 1] as const) {
    fx.ribbon({
      name: 'brackets', at: 0.05, dur: brkDur, segments: 18,
      path: (s, u) => {
        const pinch = calm ? 0.16 : 0.28;
        const spread = bracketSpan * (1.06 - 0.12 * ease.outCubic(u));
        const x = side * spread * (1 - pinch * Math.pow(s - 0.42, 2));
        const y = brkBot + (brkTop - brkBot) * s;
        return [x, y];
      },
      head: (u) => ease.outCubic(Math.min(1, u / 0.64)),
      tail: (u) => ease.inCubic(Math.max(0, (u - 0.16) / 0.7)),
      width: (u) => brkW * keys([0, 0.55], [0.22, 1], [0.72, 0.82], [0.86, 0], [1, 0])(u),
      taper: (s) => 0.4 + 0.6 * Math.sin(s * Math.PI),
      color: ['secondary', 'primary', 'accent'],
      alpha: flat ? 1 : keys([0, 0.95], [0.74, 0.95], [0.95, 0], [1, 0]),
      glow: soft ? 0.75 : 0.08,
    });
  }

  // ---- 5. Rising multi-round bullet cartridge emblem (`cartridges`) — object part, drawn crisp on top.
  const embDur = flat ? 0.54 : 0.56;
  const embQuad = 0.96 * emblemSize * k;
  // Flat themes step cleanly down to 54% before cutting off so toon/pixel shrink smoothly without a tiny speck or pop.
  const embScale = flat
    ? keys([0, 0.4], [0.15, 0.94], [0.28, 0.86], [0.66, 0.84], [0.82, 0.52], [0.84, 0], [1, 0])
    : keys([0, 0.32], [0.16, 0.94], [0.28, 0.85], [0.74, 0.86], [1, 0.96]);
  // Crisp magazine-load lift: quick rise, brief lock-in hold, slight upward release.
  const embLift = (u: number): number => {
    const h = calm ? rise * 0.55 : rise;
    const base = h * ease.outCubic(Math.min(1, u / 0.6));
    const kick = calm ? 0 : 0.08 * h * ease.inCubic(Math.max(0, (u - 0.6) / 0.4));
    return base + kick;
  };
  if (soft) {
    fx.shape(glow, {
      name: 'cartridges', at: 0.02, dur: 0.34,
      pos: (u) => [0, embLift(u) * 0.75],
      size: embQuad * 1.38,
      color: 'primary', color2: 'accent', glow: 0.65,
      alpha: keys([0, 0.35], [0.2, 0.52], [1, 0]),
      p: { radius: 0.88, power: 2.2 },
    });
  }
  fx.shape(ammoMark, {
    name: 'cartridges', at: 0.02, dur: embDur,
    pos: (u) => [0, embLift(u)],
    size: embQuad,
    rot: calm ? 0 : (u) => -0.07 * (1 - ease.outCubic(Math.min(1, u / 0.3))),
    color: 'primary', color2: 'accent', color3: 'secondary',
    glow: soft ? 0.48 : 0.05,
    alpha: flat ? 1 : keys([0, 0.78], [0.14, 1], [0.74, 0.98], [0.95, 0], [1, 0]),
    p: { size: embScale, rounds, gloss: 0.72 },
  });

  // ---- 6. Buoyant refill sparks (`sparks`) lifting around the outer edges of the emblem.
  const sparkCount = sparks * fx.intensity;
  const sparkSize = flat
    ? keys([0, 0.52], [0.2, 1], [0.68, 0.64], [0.75, 0], [1, 0])
    : keys([0, 0.42], [0.18, 1], [0.72, 0.68], [1, 0]);
  fx.sprites({
    name: 'sparks', sprite: 'mote', at: 0.06, emit: 0.06,
    count: sparkCount,
    life: [0.3, 0.46],
    from: { shape: 'ring', r: 0.62 * Math.sqrt(emblemSize), at: [0, 0.16] },
    dir: UP, spread: calm ? 0.3 : 0.85,
    speed: [1.35 * burstSpd, 2.35 * burstSpd],
    gravity: -2.8,
    drag: 1.65,
    size: [0.072, 0.114],
    sizeOver: sparkSize,
    alphaOver: flat ? fade(0, 0) : fall(0.32),
    color: ['core', 'accent', 'primary'],
    glow: soft ? 0.88 : 0.08,
  });

  // ---- 7. Scene light (`light`) pulsing warmly at the pickup spot.
  fx.light({
    name: 'light', at: 0, dur: 0.38, pos: [0, rise * 0.35],
    color: 'accent', radius: 2.1 + 0.6 * ringSize,
    intensity: keys([0, 0.92], [0.22, 0.78], [0.92, 0], [1, 0]),
  });

  // ---- Audio & subtle camera punch.
  fx.sound('pop', { at: 0, volume: 0.52, pitch: 1.15 });
  fx.sound('rise', { at: 0.05, volume: 0.38, pitch: 1.38 });
  if (!calm) fx.feel({ at: 0.02, zoom: 0.015 });
}

export default defineEffect({
  id: 'pickup.ammo',
  title: 'Ammo pickup',
  category: 'pickup',
  kind: 'glyph',
  objects: ['cartridges'],
  use: 'The player collects an ammo pack, magazine or shell box: play where the pickup lay for a rising cartridge emblem, tactical lock ring, reload brackets and tumbling brass casings.',
  find: {
    en: ['ammo pickup', 'ammunition pickup', 'bullet pickup', 'magazine collect', 'reload pickup', 'shells pickup', 'ammo crate', 'resupply', 'clip collect'],
    zh: ['弹药拾取', '子弹拾取', '弹匣补给', '补给弹药', '拾取子弹', '装填补给'],
  },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.64,
  extent: 1.85,
  center: [0, 0.22],
  extentMax: 2.95,
  elemental: true,
  params: {
    rounds: { default: 3, min: 1, max: 4, about: 'Number of bullet cartridges shown in the rising emblem, rounded to 1, 2, 3 or 4.' },
    emblemSize: { default: 1, min: 0.55, max: 1.65, about: 'Scale of the rising cartridge emblem.' },
    rise: { default: 0.55, min: 0.2, max: 1.15, about: 'How high the cartridge emblem and reload brackets lift on pickup, in units.' },
    ringSize: { default: 1.05, min: 0.55, max: 1.75, about: 'Radius of the tactical lock-on ring expanding around the pickup, in units.' },
    bracketSpan: { default: 0.86, min: 0.5, max: 1.38, about: 'Half-width between the twin reload brackets sweeping upward beside the cartridges, in units.' },
    casings: { default: 7, min: 0, max: 16, about: 'Number of tumbling brass casing shards hopping out under gravity; 0 for none.' },
    burst: { default: 1, min: 0.45, max: 1.75, about: 'Launch speed of the tumbling casing shards and buoyant refill sparks.' },
    sparks: { default: 8, min: 0, max: 18, about: 'Number of buoyant refill sparks rising from the pickup; 0 for none.' },
  },
  variants: {
    shotgun: {
      about: 'A punchy crimson-and-brass twin shotgun shell grab with a wider lock ring and heavy casing scatter.',
      colors: ['#e63946', '#8f1924', '#ffd166'],
      params: { rounds: 2, emblemSize: 1.15, ringSize: 1.25, casings: 12, burst: 1.35, sparks: 6 },
    },
    heavy: {
      about: 'A massive single-shell rocket or ordnance pickup with a slow, weighty rise and bold brackets.',
      colors: ['#ff8c1a', '#8f3400', '#ffe88a'],
      speed: 0.78,
      volume: 1.25,
      params: { rounds: 1, emblemSize: 1.4, rise: 0.85, ringSize: 1.45, bracketSpan: 1.1, casings: 10, sparks: 12 },
    },
    energy: {
      about: 'A sleek cyan-violet plasma cell recharge with buoyant rising sparks and no tumbling brass casings.',
      colors: ['#2eeeff', '#5b3dff', '#d6fbff'],
      pitch: 1.25,
      params: { rounds: 2, emblemSize: 1.05, rise: 0.75, casings: 0, sparks: 16, burst: 1.2 },
    },
    rifle: {
      about: 'A crisp military-olive four-round stripper clip pickup with tight, fast snap brackets.',
      colors: ['#b5c94d', '#586b20', '#fff29c'],
      speed: 1.2,
      params: { rounds: 4, emblemSize: 1.1, bracketSpan: 0.95, ringSize: 1.15, casings: 9, sparks: 6 },
    },
    quick: {
      about: 'A compact, quiet rapid-loot ammo grab with no brackets, suited for dense combat drops.',
      colors: ['#ffb732', '#b86214', '#fff5cc'],
      speed: 1.35,
      volume: 0.55,
      parts: { brackets: { off: true } },
      params: { rounds: 3, emblemSize: 0.72, rise: 0.35, ringSize: 0.75, casings: 4, sparks: 4, burst: 0.75 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
