import { bump, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';
import { paperRoll, paperSheet } from '../../shapes/ambient-backdrop-paper-roll.ts';

type Params =
  | 'sheetWidth'
  | 'dropLength'
  | 'rollDiameter'
  | 'dropSpeed'
  | 'gelWash'
  | 'floorCurl'
  | 'dustMotes'
  | 'floorPuffs';

const DURATION = 1.35;

/** Shared builder for full and reduced-motion versions (`calm` softens flutter and dust motion). */
function make(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.sheetWidth;
  const L = fx.p.dropLength;
  const diam = fx.p.rollDiameter;
  const speed = fx.p.dropSpeed;
  const wash = fx.p.gelWash;
  const curl = fx.p.floorCurl;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Steady unwinding drop duration inside DURATION, leaving clean settle & synced exit before end.
  const activeDur = Math.max(0.88, Math.min(1.18, 1.14 / Math.pow(speed, 0.35)));
  const dropEnd = Math.max(0.32, Math.min(0.64, 0.54 / Math.sqrt(speed)));

  const topY = L * 0.46;
  const botY = topY - L;
  const halfW = W * 0.5;

  // ---- 1. Unwinding flat, square-edged seamless paper sheet (`paperSheet`)
  const sheetHalfW = halfW / 0.72;
  const sheetHalfH = L / 1.44;
  const sheetCenterY = topY - 0.78 * sheetHalfH;

  const dropCurve = (u: number): number => {
    const p = Math.min(1, u / dropEnd);
    const fallP = ease.inOut(p);
    // Crisp floor-curl settle bounce right as the square hem lands
    const settle = !calm && u > dropEnd && u < dropEnd + 0.16
      ? Math.sin(((u - dropEnd) / 0.16) * Math.PI) * 0.03 * curl
      : 0;
    return Math.min(1, fallP + settle);
  };

  fx.shape(paperSheet, {
    name: 'paperSheet',
    at: 0.02,
    dur: activeDur - 0.04,
    pos: [0, sheetCenterY],
    size: [sheetHalfW, sheetHalfH],
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    glow: soft ? 0.38 * Math.min(wash, 1.3) : 0,
    alpha: flat ? 1 : keys([0, 0.85], [0.08, 0.98], [0.74, 0.95], [0.95, 0], [1, 0]),
    p: {
      width: 0.72,
      drop: dropCurve,
      curl: (u) => curl * ease.out(Math.min(1, u / Math.max(dropEnd, 0.2))),
      wash,
      ripple: calm ? 0.05 : (u) => (u < dropEnd ? 0.9 : Math.max(0, 1 - (u - dropEnd) * 4.5)),
      fade: flat ? keys([0, 0.95], [0.74, 1], [0.88, 0], [1, 0]) : keys([0, 0.95], [0.76, 1], [1, 0.1]),
    },
  });

  // ---- 2. Wall-mounted seamless paper cylinder in brackets (`paperRoll`)
  const rollHalfW = halfW / 0.78;
  const rollHalfH = Math.max(diam * 0.92, 0.28);

  fx.shape(paperRoll, {
    name: 'paperRoll',
    at: 0,
    dur: activeDur,
    pos: [0, topY],
    size: [rollHalfW, rollHalfH],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.45 : 0,
    alpha: flat ? 1 : keys([0, 0.96], [0.76, 0.96], [0.95, 0], [1, 0]),
    p: {
      width: 0.78,
      // Roll diameter visibly thins slightly as paper feeds down the wall
      radius: (u) => (diam * 0.5 / rollHalfH) * (1 - 0.16 * Math.min(1, u / dropEnd)),
      spin: calm ? 0 : (u) => Math.min(1, u / dropEnd) * 2.8 * speed,
      scale: flat ? keys([0, 1], [0.74, 1], [0.9, 0], [1, 0]) : keys([0, 1], [0.78, 1], [1, 0.2]),
    },
  });

  // ---- 3. Studio bracket clamp-release glints on both ends (`clampGlint`)
  for (const side of [-1, 1] as const) {
    fx.shape(burst, {
      name: 'clampGlint',
      at: 0,
      dur: 0.22,
      pos: [side * (halfW + 0.07), topY],
      size: ramp(0.16 * Math.sqrt(diam / 0.4), 0.46 * Math.sqrt(diam / 0.4), ease.outExpo),
      rot: side > 0 ? 0.35 : -0.35,
      color: 'accent',
      color2: 'core',
      glow: soft ? 0.95 : 0,
      alpha: flat ? keys([0, 1], [0.5, 1], [0.86, 0], [1, 0]) : fall(0.25, ease.out),
      p: {
        radius: flat ? keys([0, 0.85], [0.5, 0.95], [0.88, 0], [1, 0]) : 0.92,
        spikes: 6,
        sharp: 2.3,
        inner: ramp(0.28, 0.08),
        jitter: 0.25,
      },
    });
  }

  // ---- 4. Graceful outward-flaring air-draft ribbons streaming past both square sheet edges (`edgeDraft`)
  const draftDur = Math.max(0.38, activeDur * dropEnd + 0.16);
  for (const side of [-1, 1] as const) {
    const ribW = (0.088 + 0.03 * wash) * (flat ? Math.min(chunk, 1.25) : 1);
    fx.ribbon({
      name: 'edgeDraft',
      at: 0.03,
      dur: draftDur,
      segments: 16,
      path: (s, u) => {
        const yTop = topY - 0.06;
        const yCur = topY - L * Math.min(1, ease.inOut(u));
        const y = yTop + (yCur - yTop) * s;
        // Flare gracefully outward near the descending bottom corners as air slips around the falling paper
        const flare = 0.12 + 0.18 * Math.pow(s, 1.4) * (0.6 + 0.4 * ease.out(u));
        const flutter = calm ? 0 : Math.sin(s * Math.PI * 2.5 - u * TAU * 2) * 0.04 * (1 - u);
        return [side * (halfW + flare) + flutter, y];
      },
      head: ramp(0.18, 1, ease.outCubic),
      tail: keys([0, 0], [0.34, 0.08], [0.84, 0.68], [1, 1]),
      width: keys([0, 0], [0.14, ribW], [0.66, ribW * 0.72], [0.88, 0], [1, 0]),
      taper: (s) => Math.sin(s * Math.PI),
      color: side < 0 ? ['accent', 'primary', 'core'] : ['secondary', 'accent', 'core'],
      alpha: flat ? 1 : keys([0, 0.88], [0.7, 0.92], [1, 0]),
      glow: soft ? 0.82 : 0,
    });
  }

  // ---- 5. Studio floor dust puffs nudged sideways as the flat bottom hem lands (`floorPuffs`)
  const puffCount = Math.round(fx.p.floorPuffs * fx.intensity);
  const landAt = Math.min(0.64, 0.02 + activeDur * dropEnd * 0.78);
  const puffSizeOver = pix
    ? keys([0, 0.42], [0.18, 1], [0.68, 0.82], [1, 0])
    : keys([0, 0.35], [0.2, 1], [0.74, 0.88], [1, 0.1]);
  const puffAlphaOver = pix ? undefined : fade(0.1, 0.38);

  if (puffCount >= 1) {
    const half = Math.max(1, Math.round(puffCount * 0.5));
    for (const side of [-1, 1] as const) {
      fx.sprites({
        name: 'floorPuffs',
        at: landAt,
        sprite: 'puff',
        count: side < 0 ? half : Math.max(1, puffCount - half),
        emit: 0.14,
        life: [0.26, 0.44],
        from: { shape: 'line', from: [0, botY + 0.04], to: [side * halfW * 0.95, botY + 0.04] },
        dir: side > 0 ? 0.28 : Math.PI - 0.28,
        spread: 0.55,
        speed: calm ? [0.45, 0.95] : [0.75 * (0.7 + 0.4 * curl), 1.65 * (0.7 + 0.4 * curl)],
        gravity: 2.4,
        drag: 2.2,
        size: [0.13, 0.22],
        sizeOver: puffSizeOver,
        alphaOver: puffAlphaOver,
        color: ['secondary', 'primary'],
        glow: soft ? 0.25 : 0,
      });
    }
  }

  // ---- 6. Fine studio dust motes & paper fibres catching the overhead beam (`studioDust`)
  const moteCount = Math.round(fx.p.dustMotes * fx.intensity);
  if (moteCount >= 1) {
    fx.sprites({
      name: 'studioDust',
      at: 0.03,
      sprite: 'mote',
      count: moteCount,
      emit: Math.min(0.42, activeDur * 0.4),
      life: [0.4, Math.min(0.7, activeDur * 0.6)],
      from: { shape: 'box', w: W * 1.05, h: L * 0.72, at: [0, topY - L * 0.38] },
      dir: -Math.PI / 2,
      spread: 1.4,
      speed: calm ? [0.2, 0.5] : [0.35, 0.95],
      gravity: 1.6,
      drag: 1.8,
      wobble: calm ? undefined : { amp: 0.14, freq: 1.9 },
      size: [0.052, 0.088],
      sizeOver: pix ? keys([0, 0.45], [0.18, 1], [0.68, 0.8], [1, 0]) : bump(0.26),
      alphaOver: pix ? undefined : fade(0.12, 0.35),
      color: ['core', 'primary', 'secondary'],
      glow: soft ? 0.9 : 0,
    });
  }

  // ---- 7. Overhead studio softbox light, gentle release feel, and tactile unspool sounds
  fx.light({
    name: 'light',
    at: 0,
    dur: activeDur,
    pos: [0, topY - L * 0.3],
    color: 'accent',
    intensity: (u) => (0.55 + 0.55 * wash) * (1 - 0.55 * ease.in(u)),
    radius: Math.max(W, L) * 1.3 + 1,
  });

  fx.feel({
    at: 0.01,
    shake: Math.min(0.14, 0.055 * k),
    zoom: 0.008,
  });

  fx.sound('pop', { at: 0, pitch: 1.32, volume: 0.46 });
  fx.sound('sweep', { at: 0.04, pitch: 0.96, volume: 0.54 });
  fx.sound('whoosh', { at: landAt, pitch: 0.74, volume: 0.38 });
}

export default defineEffect({
  id: 'ambient.backdrop-paper-roll',
  title: 'Backdrop Paper Roll',
  category: 'ambient',
  kind: 'peel',
  objects: ['paperRoll'],
  source: 'backdrop-paper-roll/seamless-roll-drop-wall',
  use: 'A studio seamless paper roll mounted in wall brackets releases and unwinds straight down into a lit cyclorama backdrop with drifting dust and a floor-curl settle.',
  find: {
    en: [
      'paper roll',
      'backdrop',
      'seamless paper',
      'cyclorama',
      'studio wall',
      'photo studio',
      'unspool',
      'curtain drop',
      'banner unfurl',
    ],
    zh: ['背景纸', '影棚背景', '纸卷展开', '无影墙', '幕布垂落', '摄影棚'],
  },
  events: ['ui.confirm', 'level.start'],
  timing: 'once',
  duration: DURATION,
  extent: 1.85,
  extentMax: 2.55,
  elemental: true,
  params: {
    sheetWidth: { default: 1.9, min: 1, max: 2.8, about: 'Width of the seamless paper sheet and wall roll in units.' },
    dropLength: { default: 2.1, min: 1.2, max: 2.9, about: 'How far down the studio wall the seamless paper unwinds, in units.' },
    rollDiameter: { default: 0.42, min: 0.22, max: 0.64, about: 'Diameter of the rolled paper cylinder sitting in the top wall brackets, in units.' },
    dropSpeed: { default: 1, min: 0.5, max: 1.8, about: 'How briskly the paper unwinds down the wall after the grip releases.' },
    gelWash: { default: 0.75, min: 0.15, max: 1.4, about: 'Strength of the studio softbox colour wash and diagonal light sweep across the paper.' },
    floorCurl: { default: 0.6, min: 0.1, max: 1.2, about: 'Rounded lip curl and studio floor shadow along the flat bottom hem when it settles.' },
    dustMotes: { default: 16, min: 0, max: 38, about: 'Fine studio dust motes and paper fibres catching the overhead beam; 0 for none.' },
    floorPuffs: { default: 10, min: 0, max: 26, about: 'Soft puffs of studio floor dust nudged out when the bottom hem reaches the floor; 0 for none.' },
  },
  variants: {
    studioWhite: {
      about: 'A clean white studio cyclorama: crisp ivory seamless paper with soft warm key light and subtle floor shadow.',
      colors: ['#f2efe9', '#9b968e', '#ffd48a', '#ffffff'],
      params: { sheetWidth: 2.2, rollDiameter: 0.46, gelWash: 0.55, dustMotes: 14 },
    },
    chromaGreen: {
      about: 'A bright broadcast chroma-key drop: vivid emerald backdrop falling fast with sharp studio rim light and no dust motes.',
      colors: ['#32d96c', '#15753a', '#9dffb8', '#ffffff'],
      speed: 1.25,
      params: { dropSpeed: 1.55, sheetWidth: 2.4, gelWash: 0.9, dustMotes: 0 },
      parts: { studioDust: { off: true } },
    },
    sunsetGel: {
      about: 'A warm cyclorama sunset wash: amber and coral studio gels sweeping slowly down a tall, deeply curled sheet.',
      colors: ['#ff8547', '#8f2958', '#ffd95e', '#fff6d6'],
      speed: 0.82,
      params: { dropLength: 2.6, gelWash: 1.3, floorCurl: 1.05, dustMotes: 28, floorPuffs: 18 },
    },
    narrowBanner: {
      about: 'A compact portrait strip: a narrow paper roll dropping briskly with a heavy core and crisp edge draft.',
      colors: ['#74b8ff', '#2c4c8c', '#d4f1ff'],
      params: { sheetWidth: 1.15, rollDiameter: 0.56, dropSpeed: 1.4, floorCurl: 0.4, floorPuffs: 6 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
