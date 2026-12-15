import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { dispelGlyphs, dispelRing, dispelSeal } from '../../shapes/dispel.ts';

type Params =
  | 'radius'
  | 'glyphs'
  | 'glyphSize'
  | 'ringWidth'
  | 'lift'
  | 'crack'
  | 'fragments'
  | 'sparks';

const DURATION = 0.8;
const UP = Math.PI / 2;
// Sweeping ring reaches 0.84 of its quad half-size so soft neon glow fades to 0 well before the quad edge.
const RING_MAX = 0.84;
// Ring sweep runs to 0.63 s; glyphs finish cracking and shrinking away by 0.69 s; all fragments gone by 0.76 s.
const RING_AT = 0.01;
const RING_DUR = 0.62;
const GLYPH_DUR = 0.68;
const RING_FRAC = RING_DUR / GLYPH_DUR;

/** Shared builder for full and reduced-motion versions so they stay in lockstep. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const n = fx.intensity;
  const glyphCount = fx.p.glyphs > 0 ? Math.max(1, Math.round(fx.p.glyphs)) : 0;
  const glyphSize = fx.p.glyphSize;
  const ringWidth = fx.p.ringWidth;
  const lift = fx.p.lift;
  const crack = fx.p.crack;
  const phase = fx.rand.next();
  const sealSpin = fx.rand.angle();

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;

  const ringQuad = R / RING_MAX;
  // Thin bright floor ring; slightly bolder in flat themes so pixel/toon lines never break into dots.
  // Reserve room for the full upper range even on small, heavily outlined seals.
  const normalWidth = Math.min(0.078, (flat ? 0.056 * Math.sqrt(chunk) : 0.048) * (3 / R) ** 0.35);
  const baseWidth = ringWidth <= 1 ? normalWidth * ringWidth
    : normalWidth + (ringWidth - 1) * Math.min(normalWidth, (0.115 - normalWidth) / 1.2);
  const sealQuad = Math.max(0.75, R * 0.36);

  // 1. Brief origin cancellation seal: snaps open and collapses as the ring launches, leaving clear air behind.
  fx.shape(dispelSeal, {
    name: 'seal', space: 'ground', at: 0, dur: calm ? 0.24 : 0.19,
    size: (u) => sealQuad * keys([0, 0.32], [0.24, 1], [1, 0])(u),
    color: 'primary', color2: 'secondary', color3: 'accent',
    glow: soft ? 0.75 : 0,
    p: {
      radius: 0.72,
      width: (u) => (flat ? 0.115 * Math.sqrt(chunk) : 0.09) * (1 - 0.75 * ease.in(u)),
      spin: calm ? sealSpin : ramp(sealSpin, sealSpin + 0.55, ease.outCubic),
    },
  });

  // 2. Thin bright sweeping floor cancellation ring (ground space), thinning crisply to 0 width at its outer reach.
  fx.shape(dispelRing, {
    name: 'ring', space: 'ground', at: RING_AT, dur: RING_DUR,
    size: ringQuad,
    color: 'primary', color2: 'secondary', color3: 'accent',
    glow: soft ? 0.9 : 0,
    p: {
      radius: (u) => 0.06 + (RING_MAX - 0.06) * (calm ? ease.out(u) : ease.outCubic(u)),
      width: (u) => baseWidth * keys([0, 0.7], [0.12, 1], [0.8, 0.68], [0.96, 0], [1, 0])(u),
      ticks: Math.max(6, Math.min(18, Math.round(8 + R * 1.5))),
      spin: calm ? 0 : 0.14,
    },
  });

  // 3. Floating arcane glyphs and runes rising in the ring's path, cracking and splitting as the ring passes.
  if (glyphCount > 0) {
    const densityFit = (10 / Math.max(10, glyphCount)) ** 0.35;
    const runeUvSize = 0.125 * glyphSize * densityFit * (flat ? Math.pow(chunk, 0.2) : 1) * (3 / Math.max(1.6, R)) ** 0.25;
    const liftUv = (calm ? 0.045 : 0.105) * lift;
    const crackShare = (calm ? 0.08 : 0.39) * crack;
    fx.shape(dispelGlyphs, {
      name: 'glyphs', at: RING_AT, dur: GLYPH_DUR,
      // Allow the outermost rune to float clear of the original floor quad.
      size: ringQuad * 1.24,
      color: 'primary', color2: 'secondary', color3: 'accent',
      glow: soft ? 0.75 : 0,
      p: {
        wave: (u) => {
          if (u <= RING_FRAC) {
            const w = u / RING_FRAC;
            return 0.06 + (RING_MAX - 0.06) * (calm ? ease.out(w) : ease.outCubic(w));
          }
          return RING_MAX + 0.34 * ((u - RING_FRAC) / (1 - RING_FRAC));
        },
        pad: 1.24, count: glyphCount,
        size: runeUvSize,
        lift: liftUv,
        crack: crackShare,
        phase,
      },
    });
  }

  // 4. Shattered rune fragments breaking off in two waves right where the sweeping ring cracks inner & outer glyphs.
  // Real downward gravity so a game's gravity, wind and floor options reach every fragment cleanly.
  const fragTotal = fx.p.fragments * n;
  if (fragTotal > 0) {
    const fragSizeOver = keys([0, 0.5], [0.15, 1], [0.72, 0.75], [1, 0]);
    const fragAlpha = flat ? undefined : fade(0.05, 0.35);
    const gScale = calm ? 1.1 : 2.6;
    const spdScale = calm ? 0.55 : 1;

    fx.sprites({
      name: 'fragments', sprite: 'shard', at: 0.12, count: fragTotal * 0.42, emit: 0.12,
      life: [0.26, 0.42],
      from: { shape: 'ring', r: R * 0.38, at: [0, 0.1 * lift] },
      speed: [0.65 * spdScale, 1.55 * spdScale],
      gravity: gScale, drag: 2.2,
      size: [0.095, 0.165], aspect: [1.15, 1.85],
      sizeOver: fragSizeOver, alphaOver: fragAlpha,
      rot: [0, 6.28], spin: calm ? [-2, 2] : [-9, 9],
      color: ['accent', 'secondary', 'primary'],
      glow: soft ? 0.75 : 0,
    });

    fx.sprites({
      name: 'fragments', sprite: 'shard', at: 0.26, count: fragTotal * 0.58, emit: 0.14,
      life: [0.22, 0.36],
      from: { shape: 'ring', r: R * 0.70, at: [0, 0.12 * lift] },
      speed: [0.55 * spdScale, 1.45 * spdScale],
      gravity: gScale, drag: 2.4,
      size: [0.09, 0.16], aspect: [1.15, 1.8],
      sizeOver: fragSizeOver, alphaOver: fragAlpha,
      rot: [0, 6.28], spin: calm ? [-2, 2] : [-8, 8],
      color: ['secondary', 'accent', 'primary'],
      glow: soft ? 0.75 : 0,
    });
  }

  // 5. Crisp cancellation glints rising lightly with buoyant negative gravity as magic dissolves.
  const sparkTotal = fx.p.sparks * n;
  if (sparkTotal > 0) {
    const sparkSizeOver = keys([0, 0.35], [0.16, 1], [0.7, 0.7], [1, 0]);
    const sparkAlpha = flat ? undefined : fade(0.08, 0.38);
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: 0.08, count: sparkTotal * 0.45, emit: 0.14,
      life: [0.24, 0.42],
      from: { shape: 'ring', r: R * 0.40 },
      dir: UP, spread: 0.9, speed: calm ? [0.4, 0.9] : [0.8, 1.6],
      gravity: calm ? -0.7 : -1.5, drag: 2.2,
      size: [0.065, 0.11], aspect: [1.9, 3.1],
      sizeOver: sparkSizeOver, alphaOver: sparkAlpha,
      color: ['core', 'accent', 'primary'],
      glow: soft ? 1 : 0,
    });
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: 0.24, count: sparkTotal * 0.55, emit: 0.15,
      life: [0.2, 0.36],
      from: { shape: 'ring', r: R * 0.72 },
      dir: UP, spread: 0.9, speed: calm ? [0.35, 0.8] : [0.7, 1.5],
      gravity: calm ? -0.7 : -1.4, drag: 2.4,
      size: [0.065, 0.11], aspect: [1.9, 3.0],
      sizeOver: sparkSizeOver, alphaOver: sparkAlpha,
      color: ['core', 'accent', 'secondary'],
      glow: soft ? 1 : 0,
    });
  }

  // 6. Clean chime light flash at cast, fading quickly as the air clears.
  fx.light({
    name: 'light', at: 0, dur: 0.5, color: 'primary', radius: R * 2.2 + 1.5,
    intensity: keys([0, 0.4], [0.1, calm ? 1.1 : 1.8], [0.6, 0.45], [1, 0]),
  });

  if (!calm) {
    fx.feel({ zoom: 0.015, hitstop: 20 });
  }

  // Sharp crystalline chime on cast, subtle sweep across the floor, and a crisp rune-crack snap.
  fx.sound('sparkle', { at: 0, volume: 0.8, pitch: 1.45 });
  fx.sound('sweep', { at: 0.02, volume: 0.45, pitch: 1.25 });
  fx.sound('pop', { at: 0.15, volume: 0.42, pitch: 1.65 });
}

export default defineEffect({
  id: 'arcane.dispel',
  title: 'Dispel',
  category: 'arcane',
  use: 'Magic is cancelled across an area: play at the centre of the dispel so a thin floor ring sweeps outward, cracking floating arcane glyphs into fading fragments and leaving still, clear air behind it.',
  find: {
    en: ['dispel', 'cancel magic', 'counterspell', 'anti-magic', 'nullify', 'purge', 'shatter runes', 'debuff clear', 'arcane dispel'],
    zh: ['驱散', '解除魔法', '法术消除', '反魔法', '破魔', '驱散光环', '消除减益'],
  },
  events: ['debuff.clear'],
  timing: 'once',
  duration: DURATION,
  extent: 3.6,
  // At max radius (5) the ring quad reaches 5 / 0.85 = 5.88 units, with fragments scattering slightly past 5.
  extentMax: 6.1,
  params: {
    radius: { default: 3, min: 1.4, max: 5, about: 'Reach of the sweeping floor dispel ring in units; about 3 clears a small group.' },
    glyphs: { default: 10, min: 0, max: 18, about: 'Number of floating arcane glyphs and runes that crack as the ring passes; 0 for none. Positive values round to at least one.' },
    glyphSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the floating runes and glyphs, as a multiple of their usual size.' },
    ringWidth: { default: 1, min: 0.5, max: 2.2, about: 'Thickness of the sweeping floor ring. Above 1, broad rings ease into the available space.' },
    lift: { default: 1, min: 0.2, max: 2, about: 'How high the floating runes rise in the ring path before cracking apart.' },
    crack: { default: 1, min: 0.2, max: 2, about: 'How wide each rune splits apart as the sweeping ring cracks it open.' },
    fragments: { default: 20, min: 0, max: 44, about: 'Total shattered rune fragments breaking off along the ring path; 0 for none.' },
    sparks: { default: 14, min: 0, max: 32, about: 'Crisp cancellation glints rising as magic dissolves; 0 for none.' },
  },
  variants: {
    purge: {
      about: 'A wide silver-and-ice mass purge: broad reach, dense runes, sharp high chime and many fragments.',
      colors: ['#9be7ff', '#3a6ea5', '#ffffff'],
      pitch: 1.35,
      params: { radius: 4.4, glyphs: 16, fragments: 34, sparks: 22 },
    },
    hexbreak: {
      about: 'A bold violet curse-breaker: thick sweeping ring, large runes and dramatic cracking splits.',
      colors: ['#c06bff', '#5b1e9c', '#ff70d9'],
      params: { ringWidth: 1.75, glyphSize: 1.45, crack: 1.85, glyphs: 12 },
    },
    sanctify: {
      about: 'A warm golden cleansing dispel: slower dignified sweep with high-floating runes and bright sparks.',
      colors: ['#ffe066', '#d97706', '#fff8c9'],
      speed: 0.8,
      params: { lift: 1.8, sparks: 28, ringWidth: 1.35 },
    },
    nullfield: {
      about: 'A crisp emerald anti-magic pulse: clean floor sweep and six runes with no origin seal or debris.',
      colors: ['#2ee69b', '#0d7055', '#c8ff6b'],
      params: { glyphs: 6, fragments: 0, sparks: 8, ringWidth: 0.85 },
      parts: { seal: { off: true } },
    },
    snap: {
      about: 'A tight, snappy counterspell: small radius, fast sweep and crisp chime for cancelling one caster.',
      speed: 1.45,
      volume: 0.75,
      params: { radius: 1.65, glyphs: 6, fragments: 10, sparks: 8 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
