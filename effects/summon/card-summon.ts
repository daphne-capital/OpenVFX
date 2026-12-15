import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { summonCard } from '../../shapes/summon-card.ts';

type Params = 'cardSize' | 'columnHeight' | 'motes' | 'ringRadius' | 'flare' | 'fallout' | 'riseHeight' | 'spread';

const UP = Math.PI / 2;
const DURATION = 1.2;
// Card finishes turning face-up and flares bright at 0.30 s; creature appears on 'arrived' at 0.52 s.
const FLIP_END = 0.30;
const DISSOLVE_START = 0.36;
const ARRIVED = 0.52;

/**
 * Shared builder for normal and reduced-motion plays. `calm` lifts the card smoothly without snappy burst overshoot,
 * drops radial flare streaks and camera feel, and lets the column and floor ring settle softly while keeping the
 * `'arrived'` signal and every sound.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const cardSz = fx.p.cardSize;
  const colH = fx.p.columnHeight;
  const moteCount = fx.p.motes;
  const ringR = fx.p.ringRadius;
  const flareAmt = fx.p.flare;
  const fallCount = fx.p.fallout;
  const riseH = fx.p.riseHeight;
  const spreadW = fx.p.spread;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  // Zero glow in flat/pixel themes avoids premultiplied-alpha translucency; alphaOver stays 1 so flat themes shrink cleanly.
  const spriteGlow = flat ? 0 : 0.95;
  const accentGlow = flat ? 0 : 1;
  const softBoost = soft ? 1.4 : 1;
  const flatAccentBoost = flat ? 1.45 : 1;
  const flatShrink = keys([0, 0.3], [0.14, 1], [0.76, 0.85], [0.92, 0.32], [1, 0]);
  const softSize = keys([0, 0.32], [0.16, 1], [0.78, 0.85], [1, 0.22]);

  // ---- 1. Reveal starburst & bloom drawn BEHIND the card so the card face silhouette stays crisp at 0.30 s.
  if (flareAmt > 0.02) {
    const flareSize = 1.38 * (0.5 + 0.5 * cardSz) * flareAmt * (0.9 + 0.1 * k);
    if (soft) {
      fx.shape(glow, {
        name: 'flare',
        at: FLIP_END - 0.02,
        dur: 0.26,
        pos: [0, riseH],
        size: ramp(0.55 * flareSize, 1.22 * flareSize, ease.outCubic),
        color: 'accent',
        color2: 'core',
        alpha: keys([0, 0], [0.18, 0.72], [1, 0]),
        glow: 0.85,
        p: { radius: 0.86, power: 1.9 },
      });
    }
    fx.shape(burst, {
      name: 'flare',
      at: FLIP_END - 0.01,
      dur: 0.25,
      pos: [0, riseH],
      size: flat
        ? (u) => flareSize * keys([0, 0.3], [0.22, 1.0], [0.65, 0.72], [1, 0])(u)
        : ramp(0.45 * flareSize, 1.18 * flareSize, ease.outExpo),
      rot: calm ? 0 : fx.rand.angle(),
      color: 'accent',
      color2: 'core',
      alpha: flat ? 1 : keys([0, 0], [0.15, 0.86], [0.45, 0.72], [1, 0]),
      glow: flat ? 0 : 0.72,
      p: { spikes: 8, sharp: 2.3, inner: ramp(0.28, 0.09), radius: 0.84, jitter: 0.24 },
    });
  }

  // ---- 2. Glowing rectangular card: rises face-down, flips face-up in 0.3 s, flares bright, then dissolves upward.
  const cardDur = 0.74;
  const cardBase = 1.16 * cardSz * (0.92 + 0.08 * k);
  const flipEndU = FLIP_END / cardDur;
  const disStartU = DISSOLVE_START / cardDur;
  const cardPos = (u: number): readonly [number, number] => {
    const liftU = Math.min(1, u / flipEndU);
    const y0 = 0.30 * cardSz;
    const hover = calm ? 0 : 0.10 * Math.max(0, (u - flipEndU) / (1 - flipEndU));
    return [0, y0 + (riseH - y0) * ease.outCubic(liftU) + hover];
  };
  const cardFlip = (u: number): number => ease.inOut(Math.min(1, u / flipEndU));
  const cardFlare = (u: number): number => {
    if (u < flipEndU * 0.82) return 0;
    const peakU = flipEndU + 0.08;
    if (u < peakU) return ease.out((u - flipEndU * 0.82) / (peakU - flipEndU * 0.82));
    return Math.max(0, 1 - (u - peakU) / (1 - peakU)) * 0.85;
  };
  const cardDissolve = (u: number): number => (u <= disStartU ? 0 : ease.inOut((u - disStartU) / (1 - disStartU)));
  const cardScale = calm
    ? keys([0, 0.76], [flipEndU, 1.0], [1, 1.0])
    : keys([0, 0.72], [flipEndU * 0.5, 0.95], [flipEndU, 1.10], [disStartU + 0.06, 1.0], [1, 1.0]);

  fx.shape(summonCard, {
    name: 'card',
    at: 0,
    dur: cardDur,
    pos: cardPos,
    size: (u) => cardBase * cardScale(u),
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: 1,
    glow: flat ? 0 : 0.42,
    p: { flip: cardFlip, flare: cardFlare, dissolve: cardDissolve },
  });

  // Radial reveal sparks darting outward from the card edges in front of the card at 0.30 s.
  if (flareAmt > 0.02 && !calm) {
    fx.sprites({
      name: 'flare',
      sprite: 'spark',
      at: FLIP_END,
      count: Math.max(4, Math.round(12 * flareAmt * k)),
      emit: 0.04,
      life: [0.18, 0.28],
      from: { shape: 'ring', r: 0.46 * cardSz, at: [0, riseH] },
      speed: [2.8 * flareAmt, 4.8 * flareAmt],
      drag: 5.5,
      size: [0.06 * softBoost, 0.095 * softBoost],
      aspect: [2.2, 3.8],
      sizeOver: flat ? keys([0, 0.8], [0.45, 1], [1, 0]) : fall(0.35),
      alphaOver: flat ? 1 : fall(0.4),
      color: ['core', 'accent'],
      glow: accentGlow,
    });
  }

  // ---- 3. Column of streaming motes rising as the card dissolves upward (real buoyant negative gravity).
  const colScale = colH / 2.2;
  const colLaunch = calm ? 0.76 : 1;
  if (soft) {
    fx.shape(glow, {
      name: 'column',
      at: DISSOLVE_START,
      dur: 0.74,
      pos: (u) => [0, riseH * 0.55 + 0.62 * colH * ease.outCubic(Math.min(1, u * 1.55))],
      size: [
        (u) => (0.62 * spreadW + 0.40 * cardSz) * keys([0, 0.5], [0.28, 1.0], [1, 0.6])(u),
        (u) => (0.68 * colH) * keys([0, 0.35], [0.35, 1.0], [1, 0.85])(u),
      ],
      color: 'primary',
      color2: 'core',
      alpha: keys([0, 0], [0.22, fx.look.backdrop === 'light' ? 0.28 : 0.48], [0.68, 0.26], [1, 0]),
      glow: 0.9,
      p: { radius: 0.86, power: 1.9 },
    });
  }

  const mainMotes = Math.max(5, Math.round(moteCount * 0.40 * n));
  const secMotes = Math.max(4, Math.round(moteCount * 0.24 * n));
  const accMotes = Math.max(4, Math.round(moteCount * 0.24 * n));
  const streamSparks = Math.max(3, Math.round(moteCount * 0.16 * n));

  // Primary streaming column motes soaring upward from the dissolving card.
  fx.sprites({
    name: 'column',
    sprite: 'mote',
    at: DISSOLVE_START,
    count: mainMotes,
    emit: 0.24,
    life: [0.42, 0.54],
    from: { shape: 'box', w: 0.82 * spreadW + 0.26 * cardSz, h: 0.86 * cardSz, at: [0, riseH] },
    dir: UP,
    spread: 0.22,
    speed: [2.2 * colScale * colLaunch, 3.8 * colScale * colLaunch],
    drag: 1.15,
    gravity: -3.8 * colScale,
    wobble: calm ? undefined : { amp: 0.08, freq: 2.2 },
    size: [0.072 * softBoost, 0.124 * softBoost],
    sizeOver: flat ? flatShrink : softSize,
    alphaOver: flat ? 1 : fade(0.08, 0.32),
    color: ['core', 'primary', 'primary'],
    glow: spriteGlow,
  });

  // Vertical light streaks inside the column so the upward stream reads immediately as a rising pillar.
  fx.sprites({
    name: 'column',
    sprite: 'spark',
    at: DISSOLVE_START + 0.02,
    count: streamSparks,
    emit: 0.24,
    life: [0.36, 0.48],
    from: { shape: 'box', w: 0.68 * spreadW + 0.2 * cardSz, h: 0.72 * cardSz, at: [0, riseH * 0.95] },
    dir: UP,
    spread: 0.12,
    speed: [2.8 * colScale * colLaunch, 4.4 * colScale * colLaunch],
    drag: 1.2,
    gravity: -3.6 * colScale,
    size: [0.05 * softBoost, 0.078 * softBoost],
    aspect: [2.4, 3.8],
    sizeOver: flat ? flatShrink : softSize,
    alphaOver: flat ? 1 : fade(0.1, 0.34),
    color: ['core', 'primary'],
    glow: spriteGlow,
  });

  // Secondary colour body motes streaming up along the column edges for lush depth and 2nd-colour reach.
  fx.sprites({
    name: 'column',
    sprite: 'mote',
    at: DISSOLVE_START + 0.02,
    count: secMotes,
    emit: 0.26,
    life: [0.40, 0.52],
    from: { shape: 'box', w: 0.98 * spreadW + 0.28 * cardSz, h: 0.78 * cardSz, at: [0, riseH * 0.88] },
    dir: UP,
    spread: 0.30,
    speed: [1.75 * colScale * colLaunch, 3.2 * colScale * colLaunch],
    drag: 1.15,
    gravity: -3.2 * colScale,
    wobble: calm ? undefined : { amp: 0.1, freq: 1.9 },
    size: [0.068 * softBoost, 0.118 * softBoost],
    sizeOver: flat ? flatShrink : softSize,
    alphaOver: flat ? 1 : fade(0.08, 0.32),
    color: 'secondary',
    glow: spriteGlow,
  });

  // Accent sparkling flares streaming upward inside the column.
  fx.sprites({
    name: 'column',
    sprite: 'flare',
    at: DISSOLVE_START + 0.02,
    count: accMotes,
    emit: 0.24,
    life: [0.40, 0.52],
    from: { shape: 'box', w: 0.92 * spreadW + 0.24 * cardSz, h: 0.80 * cardSz, at: [0, riseH * 0.96] },
    dir: UP,
    spread: 0.26,
    speed: [2.3 * colScale * colLaunch, 3.9 * colScale * colLaunch],
    drag: 1.15,
    gravity: -4.0 * colScale,
    size: [0.082 * softBoost * flatAccentBoost, 0.132 * softBoost * flatAccentBoost],
    sizeOver: flat ? flatShrink : softSize,
    rot: [0, TAU],
    spin: calm ? 0 : [-1.8, 1.8],
    alphaOver: flat ? 1 : fade(0.08, 0.32),
    color: 'accent',
    glow: accentGlow,
  });

  // ---- 4. Ring of light landing on the floor around the arrival spot (space: 'ground').
  const ringQuad = ringR / 0.78;
  const ringAt = ARRIVED - 0.06;
  const ringDur = flat ? 0.46 : 0.54;
  if (flat) {
    fx.shape(solidRing, {
      name: 'ring',
      space: 'ground',
      at: ringAt,
      dur: ringDur,
      size: ringQuad,
      color: 'secondary',
      color2: 'primary',
      alpha: 1,
      glow: 0,
      p: { radius: ramp(0.18, 0.78, ease.outCubic), width: ramp(0.20, 0) },
    });
    fx.shape(solidRing, {
      name: 'ring',
      space: 'ground',
      at: ringAt + 0.04,
      dur: ringDur * 0.80,
      size: ringQuad * 0.76,
      color: 'accent',
      color2: 'core',
      alpha: 1,
      glow: 0,
      p: { radius: ramp(0.14, 0.74, ease.outCubic), width: ramp(0.16, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'ring',
      space: 'ground',
      at: ringAt,
      dur: ringDur,
      size: ringQuad,
      color: 'secondary',
      color2: 'primary',
      alpha: keys([0, 0], [0.12, 0.95], [0.65, 0.55], [1, 0]),
      glow: 0.85,
      p: { radius: ramp(0.16, 0.76, ease.outCubic), width: ramp(0.16, 0.03, ease.out), bloom: 0.75 },
    });
    fx.shape(ring, {
      name: 'ring',
      space: 'ground',
      at: ringAt + 0.04,
      dur: ringDur * 0.82,
      size: ringQuad * 0.76,
      color: 'accent',
      color2: 'core',
      alpha: keys([0, 0], [0.15, 0.88], [0.65, 0.45], [1, 0]),
      glow: 0.95,
      p: { radius: ramp(0.12, 0.72, ease.outCubic), width: ramp(0.12, 0.025, ease.out), bloom: 0.7 },
    });
    fx.shape(glow, {
      name: 'ring',
      space: 'ground',
      at: ringAt,
      dur: ringDur * 0.88,
      size: ringQuad * 0.88,
      color: 'secondary',
      color2: 'primary',
      alpha: keys([0, 0], [0.18, fx.look.backdrop === 'light' ? 0.3 : 0.55], [1, 0]),
      glow: 0.85,
      p: { radius: 0.84, power: 1.9 },
    });
  }

  // ---- 5. A few motes arcing outward and falling gently around the landing spot under real downward gravity.
  if (fallCount >= 0.5) {
    const fallPrimary = Math.max(2, Math.round(fallCount * 0.55 * n));
    const fallAccent = Math.max(2, Math.round(fallCount * 0.45 * n));
    fx.sprites({
      name: 'fallout',
      sprite: 'mote',
      at: ARRIVED - 0.02,
      count: fallPrimary,
      emit: 0.14,
      life: [0.44, 0.52],
      from: { shape: 'ring', r: 0.58 * ringR, at: [0, 0.86 * riseH] },
      dir: UP,
      spread: 2.5,
      speed: calm ? [0.85, 1.5] : [1.45, 2.55],
      drag: 1.45,
      gravity: 5.6,
      wobble: calm ? undefined : { amp: 0.08, freq: 2.0 },
      size: [0.068 * softBoost, 0.112 * softBoost],
      sizeOver: flat ? flatShrink : softSize,
      alphaOver: flat ? 1 : fade(0.08, 0.34),
      color: ['primary', 'secondary'],
      glow: spriteGlow,
    });
    fx.sprites({
      name: 'fallout',
      sprite: 'flare',
      at: ARRIVED,
      count: fallAccent,
      emit: 0.14,
      life: [0.42, 0.50],
      from: { shape: 'ring', r: 0.64 * ringR, at: [0, 0.96 * riseH] },
      dir: UP,
      spread: 2.6,
      speed: calm ? [0.8, 1.45] : [1.35, 2.4],
      drag: 1.45,
      gravity: 5.2,
      wobble: calm ? undefined : { amp: 0.09, freq: 2.1 },
      size: [0.078 * softBoost * flatAccentBoost, 0.122 * softBoost * flatAccentBoost],
      sizeOver: flat ? flatShrink : softSize,
      rot: [0, TAU],
      spin: calm ? 0 : [-1.5, 1.5],
      alphaOver: flat ? 1 : fade(0.08, 0.34),
      color: 'accent',
      glow: accentGlow,
    });
  }

  // ---- 6. Scene light, arrival signal, feel, and sounds.
  fx.light({
    name: 'light',
    at: 0.02,
    dur: 1.08,
    pos: [0, riseH],
    color: 'primary',
    intensity: keys([0, 0.3], [FLIP_END / 1.08, 1.6], [ARRIVED / 1.08, 1.45], [1, 0]),
    radius: Math.max(ringR * 2.4, colH * 1.4) + 1,
  });

  fx.signal('arrived', ARRIVED);

  if (!calm) {
    fx.feel({ at: FLIP_END, zoom: 0.02 });
    fx.feel({ at: ARRIVED, shake: 0.14, zoom: 0.03 });
  }
  fx.sound('whoosh', { at: 0.04, pitch: 1.15, volume: 0.55 });
  fx.sound('sparkle', { at: FLIP_END, pitch: 1.2, volume: 0.7 });
  fx.sound('rise', { at: DISSOLVE_START, pitch: 1.05, volume: 0.65 });
  fx.sound('pop', { at: ARRIVED, pitch: 0.9, volume: 0.6 });
}

export default defineEffect({
  id: 'summon.card-summon',
  title: 'Card summon',
  category: 'summon',
  use: 'A glowing card rises face-down, flips and flares bright, then dissolves upward into a column of motes as a floor ring lands on the arrived signal. Play it at the creature\'s spot.',
  find: {
    en: ['card summon', 'summon card', 'card flip', 'tcg summon', 'creature summon', 'play card', 'deckbuilder', 'card reveal'],
    zh: ['卡牌召唤', '召唤卡牌', '翻牌召唤', '出牌特效', '生物登场', '卡组召唤'],
  },
  events: ['spawn', 'spell.cast'],
  timing: 'once',
  duration: DURATION,
  extent: 2.8,
  center: [0, 0.85],
  // At columnHeight 3.6, ringRadius 2.2, cardSize 1.65, flare 1.7 and riseHeight 1.55 together, the column reaches ~5.5 units from center.
  extentMax: 5.6,
  elemental: true,
  params: {
    cardSize: { default: 1, min: 0.55, max: 1.65, about: 'Size of the rising and flipping summon card in units.' },
    columnHeight: { default: 2.2, min: 1.1, max: 3.6, about: 'Height the upward column of streaming motes reaches as the card dissolves, in units.' },
    motes: { default: 32, min: 10, max: 64, about: 'Number of glowing motes streaming upward in the summoning column.' },
    ringRadius: { default: 1.35, min: 0.7, max: 2.2, about: 'Radius of the ring of light that lands on the floor as the creature arrives, in units.' },
    flare: { default: 1, min: 0, max: 1.7, about: 'Size and brightness of the starburst flare when the card flips face-up; 0 for none.' },
    fallout: { default: 14, min: 0, max: 32, about: 'Number of glowing motes that arc outward and fall around the landing spot; 0 for none.' },
    riseHeight: { default: 0.95, min: 0.5, max: 1.55, about: 'How high above the origin the card lifts while flipping face-up, in units.' },
    spread: { default: 0.55, min: 0.25, max: 1.1, about: 'Width of the rising mote column around the dissolving card, in units.' },
  },
  variants: {
    legendary: {
      about: 'A golden legendary summon: a huge radiant card, towering column of gold-and-amber motes, wide floor ring and dazzling flare.',
      colors: ['#ffd84d', '#d97706', '#fff4b8'],
      params: { cardSize: 1.35, columnHeight: 3.1, motes: 52, ringRadius: 1.85, flare: 1.5, fallout: 24 },
    },
    arcane: {
      about: 'A violet spellcaster summon: bright magenta-and-cyan mana motes streaming from a sleek card in a brisk narrow column.',
      colors: ['#c084fc', '#5b21b6', '#38f2ff'],
      params: { cardSize: 0.95, columnHeight: 2.7, motes: 42, spread: 0.35, flare: 1.25 },
    },
    shadow: {
      about: 'A dark underworld summon: deep crimson-and-violet card dissolve with heavy falling sparks and no bright reveal flare.',
      colors: ['#e11d48', '#4c1d95', '#fb7185'],
      params: { cardSize: 1.15, columnHeight: 1.9, flare: 0, fallout: 26, ringRadius: 1.6 },
    },
    nature: {
      about: 'A woodland creature summon: fresh emerald-and-sunlight card bloom with a wide gentle column and lush falling motes.',
      colors: ['#34d399', '#15803d', '#fde047'],
      params: { cardSize: 1.05, columnHeight: 2.4, spread: 0.95, fallout: 22, riseHeight: 1.15 },
    },
    quick: {
      about: 'A brisk common-card drop: compact card, short column and minimal fallout for fast turn-by-turn plays.',
      scale: 0.78,
      speed: 1.2,
      params: { cardSize: 0.72, columnHeight: 1.4, motes: 16, ringRadius: 0.95, fallout: 6, flare: 0.6 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
