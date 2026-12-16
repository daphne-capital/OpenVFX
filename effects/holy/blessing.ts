import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { blessingCone } from '../../shapes/blessing-cone.ts';

type Param = 'coneWidth' | 'coneHeight' | 'sparkles' | 'feathers' | 'glints' | 'shafts' | 'ringRadius' | 'fallSpeed';

// Padding around ring quads so soft-theme halos are never clipped by the quad edges.
const ROOM = 1.24;
const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/**
 * Shared builder for normal and reduced-motion versions.
 * `calm` keeps the descending golden cone, gentle floor ring and warm chime while easing drift and shimmer.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const W = fx.p.coneWidth;
  const H = fx.p.coneHeight;
  const R = fx.p.ringRadius;
  const n = fx.intensity;
  const k = Math.sqrt(fx.intensity);
  const fallK = fx.p.fallSpeed * (calm ? 0.6 : 1);
  const soft = fx.look.edge > 0.2;

  // Use core as the white-hot highlight only when it is lighter than gold in the default un-recoloured palette;
  // over a light background some themes darken core to an ink colour, where gold stays luminous.
  // Whenever the effect or a part is recoloured, map across primary, secondary, accent and core so every colour
  // in a game's list shows across both dark and light backdrops.
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.gold) ? 'core' : 'gold';
  const palette = (part: string): readonly [Role, Role, Role, Role] => (
    fx.recoloured(part) ? ['primary', 'secondary', 'accent', 'core'] : ['gold', 'gold', hot, hot]
  );

  // ---- 1. Soft descending cone of light (0.00..1.38 s): opens gently from above onto the character, then narrows shut.
  // Positioned so the curved base lands cleanly over the character's feet (y = 0) and floor ring.
  const [coneMain, coneSec, coneAcc] = palette('cone');
  const coneHalfW = W * 1.3 * k;
  const coneHalfH = H * 0.56;
  fx.shape(blessingCone, {
    name: 'cone', dur: 1.38,
    pos: [0, coneHalfH - 0.34],
    size: [coneHalfW, coneHalfH],
    color: coneMain, color2: coneAcc, color3: coneSec,
    glow: soft ? 0.9 : 0,
    alpha: soft ? keys([0, 0.1], [0.18, 0.78], [0.68, 0.66], [0.96, 0], [1, 0]) : 1,
    p: {
      top: 0.24,
      bottom: 0.9,
      open: soft
        ? keys([0, 0.22], [0.22, 1], [0.7, 1], [1, 0.32])
        : keys([0, 0.14], [0.22, 1], [0.7, 1], [0.89, 0]),
      drop: ramp(0.22, 1, ease.outCubic),
      shafts: Math.round(fx.p.shafts),
      shimmer: calm ? 0 : 0.4,
    },
  });

  // ---- 2. Gentle ring on the floor (0.08..1.38 s): glows softly beneath the character and closes cleanly.
  // In flat themes, keep width above the ink-outline threshold while thinning cleanly to the end of its duration
  // with full opacity, so `ring`'s d = 0 contour never leaves a hair-thin ink circle or alpha ghost in toon.
  const [ringMain, ringSec, ringAcc] = palette('floorRing');
  const ringQuad = R * 1.18 * ROOM * k;
  const baseThick = 0.14 / ROOM;
  const ringWidthCurve = soft
    ? keys([0, 0.02], [0.22, baseThick], [0.68, baseThick * 0.85], [1, 0])
    : keys([0, 0.06], [0.18, 0.13], [0.76, 0.115], [1, 0.04]);
  fx.shape(ring, {
    name: 'floorRing', space: 'ground', at: 0.08, dur: soft ? 1.3 : 0.98,
    size: ringQuad,
    color: ringSec, color2: ringMain, glow: soft ? 0.85 : 0,
    alpha: soft ? keys([0, 0], [0.22, 0.84], [0.68, 0.7], [1, 0]) : 1,
    p: {
      radius: keys([0, 0.55 / ROOM], [0.26, 0.84 / ROOM], [0.75, 0.88 / ROOM], [1, 0.92 / ROOM]),
      width: ringWidthCurve,
      bloom: 0.9,
    },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'floorRing', space: 'ground', at: 0.1, dur: 1.28,
      size: R * 1.38 * k,
      color: ringMain, color2: ringAcc, glow: 0.9,
      alpha: keys([0, 0], [0.24, 0.45 * fx.look.edge], [0.68, 0.34 * fx.look.edge], [1, 0]),
      p: { power: 1.75 },
    });
  }

  // ---- 3. Small feathers of light drifting down through the cone over ~0.8 s and settling onto the body.
  // Real gravity with gentle air drag makes them float down like feathers and obey Styling.gravity / Styling.wind.
  const [fMain, fSec, fAcc] = palette('feathers');
  if (fx.p.feathers >= 1) {
    fx.sprites({
      name: 'feathers', sprite: 'petal', at: 0.08, count: fx.p.feathers * n, emit: 0.52,
      life: [0.68, 0.86],
      from: { shape: 'box', w: W * 1.15, h: 0.95, at: [0, H * 0.68] },
      dir: -Math.PI / 2, spread: 0.32, speed: [0.65 * fallK, 1.25 * fallK],
      gravity: 5.6 * fallK, drag: 1.25,
      wobble: calm ? undefined : { amp: 0.2, freq: 1.6 },
      size: [0.1, 0.155], aspect: [1.75, 2.35],
      // Tilted softly like floating feathers rather than horizontal darts.
      rot: [0.45, 1.25], spin: calm ? [-0.25, 0.25] : [-1.15, 1.15],
      sizeOver: keys([0, 0.2], [0.15, 1], [0.74, 0.86], [1, 0]),
      alphaOver: soft ? fade(0.1, 0.28) : 1,
      color: [fAcc, fMain, fSec], glow: soft ? 0.95 : 0,
    });
  }

  // ---- 4. Sparkles drifting down through the cone over ~0.8 s onto the body (real gravity + drag).
  const [sMain, sSec, sAcc] = palette('sparkles');
  const starCount = fx.p.sparkles * 0.65 * n;
  const moteCount = fx.p.sparkles * 0.35 * n;
  fx.sprites({
    name: 'sparkles', sprite: 'star', at: 0.06, count: starCount, emit: 0.56,
    life: [0.66, 0.84],
    from: { shape: 'box', w: W * 1.35, h: 1.05, at: [0, H * 0.66] },
    dir: -Math.PI / 2, spread: 0.3, speed: [0.55 * fallK, 1.15 * fallK],
    gravity: 5.0 * fallK, drag: 1.2,
    wobble: calm ? undefined : { amp: 0.11, freq: 1.8 },
    size: [0.09, 0.145],
    rot: [-0.15, 0.15], spin: calm ? 0 : [-0.5, 0.5],
    sizeOver: keys([0, 0.18], [0.15, 1], [0.72, 0.84], [1, 0]),
    alphaOver: soft ? fade(0.1, 0.28) : 1,
    color: [sAcc, sMain, sSec], glow: soft ? 1 : 0,
  });
  fx.sprites({
    name: 'sparkles', sprite: 'mote', at: 0.06, count: moteCount, emit: 0.56,
    life: [0.62, 0.8],
    from: { shape: 'box', w: W * 1.45, h: 1.1, at: [0, H * 0.64] },
    dir: -Math.PI / 2, spread: 0.35, speed: [0.45 * fallK, 1.0 * fallK],
    gravity: 4.5 * fallK, drag: 1.2,
    wobble: calm ? undefined : { amp: 0.12, freq: 1.6 },
    size: [0.06, 0.1],
    sizeOver: keys([0, 0.2], [0.16, 1], [0.74, 0.78], [1, 0]),
    alphaOver: soft ? fade(0.1, 0.3) : 1,
    color: [sMain, sSec], glow: soft ? 1 : 0,
  });

  // ---- 5. Tiny crisp landing glints popping on the character body as sparkles and feathers land (0.44..1.38 s).
  const [gMain, , gAcc, gCore] = palette('glints');
  if (fx.p.glints >= 1) {
    fx.sprites({
      name: 'glints', sprite: 'star', at: 0.42, count: fx.p.glints * n, emit: 0.66,
      life: [0.2, 0.3],
      from: { shape: 'box', w: W * 1.18, h: 1.08, at: [0, 0.58] },
      speed: [0.06, 0.22], drag: 3,
      size: [0.15, 0.24],
      rot: [-0.08, 0.08],
      sizeOver: keys([0, 0.2], [0.28, 1], [0.72, 0.82], [1, 0]),
      alphaOver: soft ? fall(0.45) : 1,
      color: [gCore, gAcc, gMain], glow: soft ? 1 : 0,
    });
  }
  if (soft) {
    fx.shape(glow, {
      name: 'glints', at: 0.4, dur: 0.96,
      pos: [0, 0.62],
      size: [W * 1.0 * k, 1.05 * k],
      color: gMain, color2: gAcc, glow: 0.95,
      alpha: keys([0, 0], [0.28, 0.44 * fx.look.edge], [0.68, 0.28 * fx.look.edge], [1, 0]),
      p: { power: 1.85 },
    });
  }

  // ---- 6. Warm divine light & chimes (calm and soft, no camera shake).
  fx.light({
    name: 'light', dur: 1.42, pos: [0, 0.9], color: palette('light')[0],
    intensity: keys([0, 0], [0.22, 1.6], [0.66, 1.35], [1, 0]),
    radius: (W * 2.5 + 1.5) * k,
  });
  fx.sound('sparkle', { at: 0.02, pitch: 0.85, volume: 0.75 });
  fx.sound('heal', { at: 0.14, pitch: 1.05, volume: 0.62 });
  fx.sound('sparkle', { at: 0.64, pitch: 1.18, volume: 0.45 });
}

export default defineEffect({
  id: 'holy.blessing',
  title: 'Blessing',
  category: 'holy',
  kind: 'lightcast',
  objects: [],
  use: 'A gentle blessing descends from above onto a character and settles on their body. Play it at their feet.',
  find: {
    en: ['blessing', 'holy blessing', 'divine light', 'light beam', 'feathers of light', 'grace', 'sanctify', 'anoint', 'holy buff'],
    zh: ['祝福', '圣光祝福', '神圣之光', '圣光降临', '光羽祝福', '恩赐'],
  },
  events: [],
  timing: 'once',
  duration: 1.5,
  extent: 2.55,
  center: [0, 1],
  // At coneWidth 2.2, coneHeight 4.5, ringRadius 2.1, fallSpeed 1.7.
  extentMax: 4.1,
  params: {
    coneWidth: { default: 1.15, min: 0.55, max: 2.2, about: 'Half-width of the descending cone of light at the floor, in units; 1.15 wraps one character.' },
    coneHeight: { default: 3.2, min: 2, max: 4.5, about: 'Height above the character where the cone of light opens, in units.' },
    sparkles: { default: 20, min: 4, max: 48, about: 'Number of sparkles drifting down through the cone of light.' },
    feathers: { default: 10, min: 0, max: 24, about: 'Number of small glowing feathers floating gently down through the cone (0 for none).' },
    glints: { default: 12, min: 0, max: 28, about: 'Number of tiny glints popping on the character body as the blessing lands (0 for none).' },
    shafts: { default: 4, min: 1, max: 8, about: 'Number of light shafts inside the descending cone; rounded to a whole number.' },
    ringRadius: { default: 1.1, min: 0.5, max: 2.1, about: 'Radius of the gentle glowing ring on the floor beneath the character, in units.' },
    fallSpeed: { default: 1, min: 0.5, max: 1.7, about: 'How briskly the feathers and sparkles drift down through the cone.' },
  },
  variants: {
    seraphic: {
      about: 'A grand angelic blessing: a wide, tall cathedral beam of warm ivory-gold filled with abundant feathers and bright landing glints.',
      colors: ['#fff0a6', '#f0b23a', '#ffffff'],
      params: { coneWidth: 1.85, coneHeight: 4.1, feathers: 22, sparkles: 34, glints: 24, ringRadius: 1.8 },
    },
    moonlight: {
      about: 'A silver-blue lunar blessing: cool pale light with crisp narrow shafts, diamond sparkles and no feathers.',
      colors: ['#9bd6ff', '#4b78d6', '#eef7ff'],
      shapes: { mote: 'diamond' },
      params: { coneWidth: 0.85, shafts: 6, feathers: 0, sparkles: 36, glints: 16 },
    },
    verdant: {
      about: 'A forest spirit blessing: sunlit emerald light drifting slow glowing petals and soft glints onto the ground.',
      colors: ['#8ef56b', '#2e9e4c', '#e6ffad'],
      speed: 0.82,
      params: { feathers: 18, sparkles: 16, fallSpeed: 0.72, ringRadius: 1.35 },
    },
    radiant: {
      about: 'A focused royal anointing: a narrow intense golden beam with a compact floor ring and brisk cascading sparkles.',
      colors: ['#ffd43b', '#ff8c1a', '#fff9d6'],
      params: { coneWidth: 0.65, ringRadius: 0.7, shafts: 2, fallSpeed: 1.5, sparkles: 34 },
    },
    whisper: {
      about: 'A quiet, humble ward: a pale lavender veil of soft sparkles settling gently with no floor ring and few feathers.',
      colors: ['#d4b8ff', '#7d56c2', '#f7eeff'],
      opacity: 0.85,
      params: { coneWidth: 0.9, feathers: 3, sparkles: 14, glints: 8 },
      parts: { floorRing: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
