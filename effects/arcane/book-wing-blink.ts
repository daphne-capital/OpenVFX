import { clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { blinkWings, openBook } from '../../shapes/book-wing.ts';

type Params =
  | 'wingSpan'
  | 'riseHeight'
  | 'blinks'
  | 'echoSpread'
  | 'bookSize'
  | 'feathers'
  | 'ringRadius'
  | 'flapDepth';

const DURATION = 1.4;
const WING_START = 0.08;
const WING_DUR = 1.02;
const ROOM = 1.24;

/** Return evenly spaced blink timestamps (in seconds) safely below 3 Hz. */
function blinkTimes(count: number, calm: boolean): readonly number[] {
  if (calm) return [0.56];
  if (count <= 1) return [0.54];
  if (count === 2) return [0.38, 0.78];
  const out: number[] = [];
  for (let i = 0; i < count; i += 1) {
    out.push(0.26 + i * 0.34);
  }
  return out;
}

/** Shared builder for full and reduced-motion plays. `calm` keeps a single gentle phase pulse and removes shake. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const span = fx.p.wingSpan;
  const riseH = fx.p.riseHeight;
  const blinkCount = Math.max(1, Math.min(3, Math.round(fx.p.blinks)));
  const echoDist = fx.p.echoSpread;
  const bookSz = fx.p.bookSize;
  const featherN = fx.p.feathers;
  const ringR = fx.p.ringRadius;
  const flapAmp = fx.p.flapDepth;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const spriteGlow = flat ? 0 : 0.92;
  const flatShrink = keys([0, 0.32], [0.16, 1], [0.74, 0.85], [0.92, 0.28], [1, 0]);
  const softSize = keys([0, 0.35], [0.16, 1], [0.75, 0.85], [1, 0.18]);

  const times = blinkTimes(blinkCount, calm);
  const bookY = -0.44 * bookSz;

  /** Wing vertical position at effect time `t` (seconds), stepping upward crisp on each blink. */
  const wingYAt = (t: number): number => {
    const u = clamp01((t - WING_START) / WING_DUR);
    const smoothRise = ease.outCubic(clamp01(u * 1.18));
    let hop = 0;
    if (!calm) {
      for (let i = 0; i < times.length; i += 1) {
        const bt = times[i]!;
        hop += ease.outExpo(clamp01((t - bt) / 0.09)) * (0.14 / times.length);
      }
    }
    return -0.08 * bookSz + riseH * clamp01(smoothRise * 0.86 + hop);
  };

  // ---- 1. Open magical book at the base (declared in `objects: ['book']` so games can switch it off).
  fx.shape(openBook, {
    name: 'book',
    at: 0,
    dur: 1.12,
    pos: [0, bookY],
    size: [1.28 * bookSz, 0.86 * bookSz],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: 1,
    glow: flat ? 0 : 0.62,
    p: {
      open: keys([0, 0.16], [0.14, 1], [0.78, 1], [0.92, 0], [1, 0]),
      glow: keys([0, 0.40], [0.22, 1], [0.74, 0.88], [0.92, 0], [1, 0]),
      flutter: (u) => 0.38 + 0.45 * Math.sin(u * Math.PI * (calm ? 1.5 : 3.5)) * (1 - u * 0.5),
    },
  });

  // ---- 2. Rising light column, page rays and buoyant arcane motes welling up from the open spine.
  if (soft) {
    fx.shape(glow, {
      name: 'bookGlow',
      at: 0.02,
      dur: 1.06,
      pos: [0, bookY + 0.52 * riseH],
      size: [0.78 * bookSz + 0.25 * span, 0.58 * riseH + 0.5 * bookSz],
      color: 'accent',
      color2: 'primary',
      alpha: keys([0, 0], [0.18, fx.look.backdrop === 'light' ? 0.30 : 0.48], [0.72, 0.24], [1, 0]),
      glow: 0.9,
      p: { radius: 0.88, power: 1.9 },
    });
  }

  // Twin rising light-stream ribbons from the book crease so `bookGlow` reads sharply in flat/pixel themes too.
  const rayBaseW = (soft ? 0.11 : 0.095) * Math.sqrt(bookSz) * chunk;
  for (let side = -1; side <= 1; side += 2) {
    const lean = side * (0.28 * bookSz + 0.14 * span) + fx.rand.range(-0.07, 0.07);
    const sway = side * fx.rand.range(0.06, 0.14);
    fx.ribbon({
      name: 'bookGlow',
      at: 0.04,
      dur: 0.88,
      segments: 14,
      path: (s, u): Vec2 => {
        const y = bookY + 0.12 * bookSz + s * (0.72 * riseH + 0.35 * bookSz);
        const x = lean * s * (0.55 + 0.45 * s) + sway * Math.sin(s * Math.PI + u * 3.0) * (calm ? 0.3 : 1);
        return [x, y];
      },
      head: (u) => ease.outCubic(clamp01(u * 2.1)),
      tail: (u) => ease.in(clamp01((u - 0.34) / 0.66)),
      width: (u) => rayBaseW * keys([0, 0.55], [0.22, 1], [0.72, 0.65], [0.96, 0], [1, 0])(u),
      taper: (s) => Math.sin(s * Math.PI) ** 0.55,
      color: ['core', 'accent', 'primary'],
      alpha: 1,
      glow: flat ? 0 : 0.85,
    });
  }

  // Buoyant arcane motes rising from the open book pages (negative gravity responds to game `gravity` & `wind`).
  const moteCount = Math.max(5, Math.round(featherN * 0.60 * n));
  fx.sprites({
    name: 'bookGlow',
    sprite: 'mote',
    at: 0.05,
    count: moteCount,
    emit: 0.56,
    life: [0.32, 0.54],
    from: { shape: 'line', from: [-0.62 * bookSz, bookY + 0.14 * bookSz], to: [0.62 * bookSz, bookY + 0.14 * bookSz] },
    dir: Math.PI / 2,
    spread: 0.72,
    speed: calm ? [0.55, 1.10] : [0.85, 1.75],
    gravity: -2.2,
    drag: 2.1,
    wobble: calm ? undefined : { amp: 0.14, freq: 3.6 },
    size: [0.072 * Math.sqrt(bookSz), 0.128 * Math.sqrt(bookSz)],
    sizeOver: flat ? flatShrink : softSize,
    alphaOver: flat ? 1 : fade(0.08, 0.40),
    color: ['core', 'accent', 'primary'],
    glow: spriteGlow,
  });

  fx.light({
    name: 'bookGlow',
    at: 0.04,
    dur: 1.04,
    pos: [0, bookY + 0.25 * bookSz],
    color: 'accent',
    intensity: keys([0, 0], [0.20, 1.6], [0.72, 1.1], [1, 0]),
    radius: 2.6 * bookSz + 0.8,
  });

  // ---- 3. Main blinking feathered wings emerging from the book and rising with crisp phase-blinks.
  const wingSpread = (u: number): number => {
    const t = WING_START + u * WING_DUR;
    const unfold = keys([0, 0.14], [0.20, 0.92], [0.42, 1.0], [0.82, 0.98], [0.95, 0.55], [1, 0])(u);
    let pop = 0;
    for (let i = 0; i < times.length; i += 1) {
      const dt = t - times[i]!;
      if (dt > 0 && dt < 0.14) pop = Math.max(pop, Math.sin((dt / 0.14) * Math.PI) * 0.12);
    }
    return clamp01(unfold + pop);
  };

  const wingFlap = (u: number): number => {
    const cyc = calm ? 1.5 : 2.2 + 0.45 * blinkCount;
    const base = Math.sin(u * Math.PI * cyc - 0.55) * flapAmp;
    return Math.max(-1, Math.min(1, base));
  };

  const wingBlink = (u: number): number => {
    const t = WING_START + u * WING_DUR;
    // Final crisp blink-vanish cleanly before layer end so stepped flat/pixel themes end empty with zero pop.
    if (u >= 0.78) return ease.in(clamp01((u - 0.78) / 0.14));
    let b = 0;
    const halfWin = calm ? 0.09 : 0.068;
    const peak = calm ? 0.45 : 0.92;
    for (let i = 0; i < times.length; i += 1) {
      const dist = Math.abs(t - times[i]!);
      if (dist < halfWin) {
        const w = 1 - dist / halfWin;
        b = Math.max(b, ease.out(w) * peak);
      }
    }
    return clamp01(b);
  };

  fx.shape(blinkWings, {
    name: 'wings',
    at: WING_START,
    dur: WING_DUR,
    pos: (u): Vec2 => [0, wingYAt(WING_START + u * WING_DUR)],
    size: [span * 1.24, span * 0.98],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: 1,
    glow: flat ? 0 : 0.78,
    p: {
      spread: wingSpread,
      flap: wingFlap,
      blink: wingBlink,
      echo: 0,
    },
  });

  // ---- 4. Blinking wing afterimage echoes & crisp teleport blink rings at each blink moment.
  for (let i = 0; i < times.length; i += 1) {
    const bt = times[i]!;
    const by = wingYAt(bt);
    const sideDir = i % 2 === 0 ? 1 : -1;
    const driftX = (calm ? 0 : sideDir * 0.34 * echoDist) + fx.rand.range(-0.07, 0.07);
    const driftY = 0.68 * echoDist;
    const echoScale = 1.08 + 0.16 * echoDist;
    const echoAt = Math.max(WING_START + 0.04, bt - 0.02);
    const echoDur = Math.min(0.30, DURATION - 0.16 - echoAt);

    fx.shape(blinkWings, {
      name: 'wingEcho',
      at: echoAt,
      dur: echoDur,
      pos: (u): Vec2 => [driftX * ease.outCubic(u), by + driftY * ease.outCubic(u)],
      size: [span * 1.24 * echoScale, span * 0.98 * echoScale],
      color: 'secondary',
      color2: 'accent',
      color3: 'core',
      alpha: flat ? 1 : keys([0, 0.90], [0.28, 0.78], [0.82, 0.32], [1, 0]),
      glow: flat ? 0 : 0.86,
      p: {
        spread: ramp(0.96, 1.0, ease.out),
        flap: ramp(0.30 * flapAmp, 0.92 * flapAmp, ease.out),
        blink: ramp(0.10, 1.0, ease.in),
        echo: 1,
      },
    });

    const ringDur = Math.min(0.24, DURATION - 0.16 - bt);
    const burstRot = calm ? 0 : fx.rand.angle();
    if (flat) {
      fx.shape(solidRing, {
        name: 'blinkRing',
        at: bt,
        dur: ringDur,
        pos: [0, by],
        size: ringR * ROOM,
        color: 'accent',
        color2: 'core',
        glow: 0,
        p: {
          radius: ramp(0.16 / ROOM, 0.88 / ROOM, ease.outExpo),
          width: keys([0, 0.22], [0.30, 0.17], [0.76, 0.08], [0.95, 0], [1, 0]),
        },
      });
    } else {
      fx.shape(glow, {
        name: 'blinkRing',
        at: bt,
        dur: ringDur * 0.72,
        pos: [0, by],
        size: ringR * 0.92,
        color: 'core',
        color2: 'accent',
        alpha: keys([0, 0.70], [0.25, 0.48], [1, 0]),
        glow: 0.9,
        p: { radius: 0.88, power: 1.8 },
      });
      fx.shape(ring, {
        name: 'blinkRing',
        at: bt,
        dur: ringDur,
        pos: [0, by],
        size: ringR * ROOM,
        color: 'core',
        color2: 'accent',
        alpha: keys([0, 0.95], [0.32, 0.8], [1, 0]),
        glow: 0.95,
        p: {
          radius: ramp(0.14 / ROOM, 0.86 / ROOM, ease.outExpo),
          width: ramp(0.18 / ROOM, 0.04 / ROOM, ease.out),
        },
      });
    }

    fx.shape(burst, {
      name: 'blinkRing',
      at: bt,
      dur: ringDur * 0.72,
      pos: [0, by],
      size: flat
        ? (u) => ringR * 0.72 * keys([0, 0.4], [0.25, 1.0], [0.70, 0.55], [0.95, 0], [1, 0])(u)
        : ramp(0.28 * ringR, 0.82 * ringR, ease.outExpo),
      rot: burstRot,
      color: 'accent',
      color2: 'core',
      alpha: flat ? 1 : keys([0, 0.9], [0.3, 0.65], [1, 0]),
      glow: flat ? 0 : 0.88,
      p: { spikes: 6, sharp: 2.4, inner: ramp(0.26, 0.08), radius: 0.82, jitter: 0.2 },
    });

    fx.light({
      name: 'blinkRing',
      at: bt,
      dur: ringDur,
      pos: [0, by],
      color: 'primary',
      intensity: ramp(1.9, 0, ease.out),
      radius: 2.8 * ringR + 0.6,
    });

    // ---- 5. Luminous feathers & sparks shed outward on every blink (real falling gravity responds to game `gravity`).
    const perBlinkFeathers = Math.max(4, Math.round((featherN / times.length) * 0.90 * n));
    const maxLife = Math.min(0.38, DURATION - 0.18 - bt);
    const minLife = Math.max(0.16, maxLife * 0.56);

    fx.sprites({
      name: 'feathers',
      sprite: 'petal',
      at: bt,
      count: perBlinkFeathers,
      emit: 0.04,
      life: [minLife, maxLife],
      from: { shape: 'line', from: [-0.72 * span, by], to: [0.72 * span, by] },
      dir: Math.PI / 2,
      spread: 2.3,
      speed: calm ? [0.75, 1.45] : [1.15, 2.55],
      gravity: 2.1,
      drag: 3.1,
      wobble: calm ? undefined : { amp: 0.16, freq: 3.4 },
      size: [0.088 * Math.sqrt(span), 0.145 * Math.sqrt(span)],
      aspect: [1.7, 2.7],
      rot: 'velocity',
      spin: [-2.6, 2.6],
      sizeOver: flat ? flatShrink : softSize,
      alphaOver: flat ? 1 : fade(0.06, 0.40),
      color: ['core', 'primary', 'secondary'],
      glow: spriteGlow,
    });

    fx.sprites({
      name: 'feathers',
      sprite: 'spark',
      at: bt,
      count: Math.max(3, Math.round((featherN / times.length) * 0.50 * k)),
      emit: 0.03,
      life: [minLife * 0.68, maxLife * 0.78],
      from: { shape: 'disc', r: 0.42 * span, at: [0, by] },
      speed: calm ? [0.9, 1.7] : [1.4, 2.9],
      gravity: 1.5,
      drag: 4.1,
      size: [0.064 * Math.sqrt(span), 0.102 * Math.sqrt(span)],
      aspect: [2.0, 3.4],
      sizeOver: flat ? flatShrink : fall(0.32),
      alphaOver: flat ? 1 : fade(0.05, 0.38),
      color: ['core', 'accent', 'primary'],
      glow: spriteGlow,
    });
  }

  // ---- 6. Sounds & gentle arrival feel.
  fx.sound('sparkle', { at: 0.03, pitch: 1.05, volume: 0.65 });
  fx.sound('whoosh', { at: 0.12, pitch: 1.25, volume: 0.62 });
  for (let i = 0; i < times.length; i += 1) {
    fx.sound('pop', { at: times[i]!, pitch: 1.2 + i * 0.14, volume: 0.58 });
    if (!calm) {
      fx.feel({ at: times[i]!, shake: 0.05, zoom: 0.015 });
    }
  }
}

export default defineEffect({
  id: 'arcane.book-wing-blink',
  title: 'Blinking Wings from Book',
  category: 'arcane',
  kind: 'echo',
  objects: ['book'],
  use: 'Magical feathered wings emerge from an open book and phase-blink upward with afterimages: place at the book or caster.',
  find: {
    en: [
      'blinking wings emerging from book',
      'wings from book',
      'book wing blink',
      'grimoire wings',
      'wing blink',
      'teleport wings',
      'feathered blink',
      'magic book wings',
    ],
    zh: [
      '书本闪现羽翼',
      '魔导书翅膀闪烁',
      '书页飞出翅膀',
      '羽翼闪现',
      '翅膀瞬移',
      '魔法书羽翼',
    ],
  },
  events: ['spell.cast', 'teleport.out', 'spawn'],
  timing: 'once',
  duration: DURATION,
  extent: 2.55,
  center: [0, 0.50],
  extentMax: 4.45,
  elemental: true,
  params: {
    wingSpan: {
      default: 1.55,
      min: 0.9,
      max: 2.25,
      about: 'Half-width of the outstretched feathered wings emerging from the book, in units.',
    },
    riseHeight: {
      default: 1.15,
      min: 0.55,
      max: 1.85,
      about: 'How high above the open book the blinking wings ascend as they unfurl, in units.',
    },
    blinks: {
      default: 2,
      min: 1,
      max: 3,
      about: 'Number of crisp teleport phase-blinks the wings perform while rising; rounded to a whole number.',
    },
    echoSpread: {
      default: 0.45,
      min: 0.15,
      max: 0.9,
      about: 'Upward and lateral separation of the blinking wing afterimages, in units.',
    },
    bookSize: {
      default: 1.0,
      min: 0.6,
      max: 1.5,
      about: 'Scale of the open magical book and rising spine glow at the base of the effect.',
    },
    feathers: {
      default: 18,
      min: 6,
      max: 36,
      about: 'Number of luminous feathers and arcane motes shed from the wings and open book pages.',
    },
    ringRadius: {
      default: 1.15,
      min: 0.6,
      max: 1.85,
      about: 'Maximum radius of the blink pulse ring and flash bursting around the wings, in units.',
    },
    flapDepth: {
      default: 0.65,
      min: 0.15,
      max: 1.1,
      about: 'Amplitude of the wingbeat sweep from tucked emergence to full arched spread.',
    },
  },
  variants: {
    orangeBlueBlink: {
      about: 'Vivid orange-and-blue teleporting wings with no book: rapid blinking feathers and bright cyan-blue blink rings.',
      colors: ['#ff8400', '#007bff', '#5cc8ff'],
      parts: { book: { off: true } },
      params: { blinks: 3, wingSpan: 1.78, riseHeight: 0.92, bookSize: 0.65, echoSpread: 0.65, feathers: 26, ringRadius: 1.4, flapDepth: 0.85 },
      speed: 1.18,
      pitch: 1.2,
    },
    seraphGrimoire: {
      about: 'Grand sunlit grimoire: wide golden-white wings soaring slowly with one majestic blink and abundant luminous plumes.',
      colors: ['#ffd859', '#e8821c', '#fff4b8'],
      params: { blinks: 1, wingSpan: 2.0, riseHeight: 1.6, bookSize: 1.35, feathers: 30, ringRadius: 1.55, flapDepth: 0.95 },
      speed: 0.85,
      pitch: 0.9,
    },
    shadowTome: {
      about: 'Forbidden violet spellbook: tight spectral purple-crimson wings flickering fast with wide phase echoes.',
      colors: ['#9b38ff', '#3c0e78', '#ff3b8d'],
      params: { blinks: 3, wingSpan: 1.3, riseHeight: 1.1, echoSpread: 0.8, bookSize: 1.15, feathers: 22, ringRadius: 1.0, flapDepth: 0.45 },
      pitch: 0.8,
    },
    pocketSprite: {
      about: 'Compact fairy field-guide pop: small emerald-teal wings blinking briskly over a tiny book for quick UI cues.',
      colors: ['#1ec98e', '#0c6b7a', '#9af558'],
      blend: 'normal',
      params: { blinks: 2, wingSpan: 1.0, riseHeight: 0.7, echoSpread: 0.25, bookSize: 0.72, feathers: 12, ringRadius: 0.75, flapDepth: 0.55 },
      speed: 1.22,
      volume: 0.7,
      shake: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
