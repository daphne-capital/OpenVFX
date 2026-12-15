import { clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { lootGlintStar, rarityColumn } from '../../shapes/beam-loot-drop-rarity-beam.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'beamHeight'
  | 'columnWidth'
  | 'tierRichness'
  | 'baseRadius'
  | 'glintSize'
  | 'ribbonTwist'
  | 'motes'
  | 'sparks';

// 1.0 s: an exact whole number of frames in toon (15) and pixel (12), matching "over about a second".
const DURATION = 1.0;
const ROOM = 1.16;
const UP = Math.PI / 2;

/** Shared builder for both normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const H = fx.p.beamHeight;
  const W = fx.p.columnWidth;
  const rich = fx.p.tierRichness;
  const baseR = fx.p.baseRadius;
  const glintS = fx.p.glintSize;
  const twist = fx.p.ribbonTwist;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // ---- 1. Dungeon-floor rarity halo rings expanding around the dropped item (space: 'ground')
  const haloSize = baseR * k;
  if (flat) {
    // Primary drop ring racing outward across the dungeon floor.
    fx.shape(solidRing, {
      name: 'baseHalo',
      space: 'ground',
      dur: 0.56,
      size: haloSize,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0,
      p: {
        radius: ramp(0.18, 0.94, ease.outCubic),
        width: keys([0, 0.14 * Math.sqrt(chunk)], [0.22, 0.115 * Math.sqrt(chunk)], [0.86, 0]),
      },
    });
    // Secondary inner rarity collar pulsing softly and contracting cleanly as the beam thins.
    fx.shape(solidRing, {
      name: 'baseHalo',
      space: 'ground',
      at: 0.06,
      dur: 0.68,
      size: haloSize * 0.66,
      color: 'secondary',
      color2: 'primary',
      glow: 0,
      p: {
        radius: keys([0, 0.32], [0.26, 0.82], [0.72, 0.68], [1, 0.22]),
        width: keys([0, 0.08 * Math.sqrt(chunk)], [0.25, 0.11 * Math.sqrt(chunk)], [0.84, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'baseHalo',
      space: 'ground',
      dur: 0.6,
      size: haloSize * ROOM,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0.85,
      alpha: fall(0.22, ease.out),
      p: {
        radius: ramp(0.16 / ROOM, 0.94 / ROOM, ease.outCubic),
        width: ramp(0.15 / ROOM, 0.022 / ROOM, ease.out),
        bloom: 0.85,
      },
    });
    fx.shape(ring, {
      name: 'baseHalo',
      space: 'ground',
      at: 0.06,
      dur: 0.72,
      size: haloSize * 0.66 * ROOM,
      color: 'secondary',
      color2: 'primary',
      glow: 0.65,
      alpha: keys([0, 0], [0.18, 0.8], [0.68, 0.55], [1, 0]),
      p: {
        radius: keys([0, 0.3 / ROOM], [0.28, 0.82 / ROOM], [0.75, 0.66 / ROOM], [1, 0.24 / ROOM]),
        width: ramp(0.12 / ROOM, 0.025 / ROOM, ease.out),
        bloom: 0.7,
      },
    });
  }

  // ---- 2. Tall vertical rarity light column rising from y = 0 and thinning smoothly to a fine line
  const beamDur = 0.86;
  const colHalfW = (0.95 * W + 0.34) * k;
  const colHalfH = (0.56 * H + 0.14) * k;
  // Anchor the column's floor pedestal (yBot = -0.90 in uv) right at y = 0.
  const colPosY = 0.90 * colHalfH;
  const peakUvW = Math.min(0.54, (0.66 * W) / Math.max(colHalfW, 0.1));

  if (soft) {
    fx.shape(glow, {
      name: 'beam',
      dur: 0.78,
      pos: [0, 0.36 * H * k],
      size: [(1.25 * W + 0.45) * k, (0.52 * H + 0.3) * k],
      color: 'primary',
      color2: 'core',
      alpha: keys([0, 0], [0.16, calm ? 0.38 : 0.62], [0.55, 0.42], [1, 0]),
      glow: 1,
      p: { power: 1.75 },
    });
  }

  fx.shape(rarityColumn, {
    name: 'beam',
    dur: beamDur,
    pos: [0, colPosY],
    size: [colHalfW, colHalfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: soft ? 0.88 : 0,
    alpha: flat ? 1 : keys([0, 0.25], [0.08, 1], [0.68, 0.92], [1, 0]),
    p: {
      rise: ramp(0.14, 1, ease.outExpo),
      // Opens briskly to full columnWidth, holds briefly, then thins gracefully into a fine needle before vanishing.
      width: (u) => {
        if (u < 0.15) return peakUvW * (0.48 + 0.52 * ease.outCubic(u / 0.15));
        const t = clamp01((u - 0.15) / 0.78);
        return peakUvW * ((1 - t) ** 1.38);
      },
      core: (u) => 0.32 + 0.22 * clamp01((u - 0.2) / 0.6),
      stripes: rich,
      scroll: calm ? ramp(0, 0.65) : ramp(0, 1.85),
      open: keys([0, 0.65], [0.08, 1], [0.88, 1], [1, 0]),
    },
  });

  // ---- 3. Twin helical ascending rarity ribbons orbiting gracefully outside the rising column
  const ribH = (0.94 * H) * k;
  const ribR = (0.92 * W + 0.40) * k;
  const ribW = (0.14 + 0.08 * W) * k * (pix ? 0.95 : Math.min(1.2, Math.sqrt(chunk)));
  for (const side of [-1, 1] as const) {
    const phase0 = side > 0 ? 0 : Math.PI;
    fx.ribbon({
      name: 'ribbons',
      at: 0.04,
      dur: calm ? 0.70 : 0.66,
      segments: 26,
      path: (s, u) => {
        const climb = ease.outCubic(u);
        const y = 0.08 + s * ribH * (0.34 + 0.66 * climb);
        // Sweeping outer helix that tapers smoothly inward toward the spire tip as the beam thins.
        const radius = ribR * (0.95 - 0.45 * s) * (1 - 0.42 * ease.in(u));
        const ang = phase0 + (s * twist * 1.4 + (calm ? 0.4 : 1.15) * u) * TAU * 0.5;
        return [Math.cos(ang) * radius, y];
      },
      head: ramp(0.14, 1, ease.outCubic),
      tail: ramp(0, 1, ease.inCubic),
      width: keys([0, ribW * 0.42], [0.22, ribW], [0.74, ribW * 0.38], [1, 0]),
      taper: (s) => Math.sin(clamp01(s) * Math.PI) ** 0.7,
      color: ['core', 'accent', 'primary'],
      alpha: 1,
      glow: soft ? 0.85 : 0,
    });
  }

  // ---- 4. Faceted 4-point loot glint star flashing at the item's touchdown spot on the floor
  const glintDur = 0.72;
  fx.shape(lootGlintStar, {
    name: 'glint',
    dur: glintDur,
    pos: [0, 0.14 * k],
    size: glintS * k,
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.92 : 0,
    alpha: flat ? 1 : keys([0, 0.3], [0.1, 1], [0.68, 0.85], [1, 0]),
    p: {
      radius: keys([0, 0.25], [0.14, 0.94], [0.42, 0.68], [0.62, 0.78], [0.94, 0]),
      pinch: keys([0, 0.30], [0.2, 0.20], [1, 0.15]),
      rot: calm ? 0 : ramp(0, 0.42, ease.outCubic),
      facets: 0.42 + 0.2 * Math.min(1.5, rich),
    },
  });

  // ---- 5. Buoyant luminous rarity motes climbing inside and around the column (negative gravity!)
  if (fx.p.motes >= 1) {
    const riseSpeed = (0.75 + 0.42 * H) * k;
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      at: 0.04,
      emit: 0.26,
      count: fx.p.motes * n,
      life: [0.30, 0.46],
      from: { shape: 'box', w: (1.15 * W + 0.38) * k, h: 0.32 * k, at: [0, 0.2 * k] },
      dir: UP,
      spread: 0.36,
      speed: calm ? [riseSpeed * 0.45, riseSpeed * 0.75] : [riseSpeed * 0.65, riseSpeed * 1.15],
      drag: 0.6,
      gravity: -(calm ? 1.4 : 2.8) * k,
      size: [0.068, 0.118],
      sizeOver: pix
        ? keys([0, 0.55], [0.18, 1], [0.72, 0.75], [1, 0])
        : keys([0, 0.35], [0.18, 1], [0.76, 0.75], [1, 0.15]),
      alphaOver: pix ? undefined : fade(0.12, 0.38),
      wobble: calm ? undefined : { amp: 0.08, freq: 1.5 },
      color: ['core', 'accent', 'primary', 'secondary'],
      glow: 1,
    });
  }

  // ---- 6. Touchdown floor sparks bursting radially outward and arcing back down under real gravity
  if (fx.p.sparks >= 1) {
    const sparkTop = (3.4 + 1.45 * baseR) * k;
    fx.sprites({
      name: 'sparks',
      sprite: 'spark',
      at: 0.01,
      emit: calm ? 0.07 : 0.04,
      count: fx.p.sparks * n,
      life: [0.24, 0.46],
      from: { shape: 'ring', r: (0.28 * baseR + 0.12) * k, at: [0, 0.1 * k] },
      dir: UP,
      spread: 2.6,
      speed: calm ? [sparkTop * 0.36, sparkTop * 0.62] : [sparkTop * 0.56, sparkTop],
      drag: 2.8,
      gravity: (calm ? 4.4 : 7.8) * k,
      size: [0.068, 0.115],
      aspect: [2.4, 4.4],
      sizeOver: pix ? keys([0, 0.6], [0.16, 1], [0.72, 0.72], [1, 0]) : fall(0.35),
      alphaOver: pix ? undefined : fall(0.45),
      color: ['core', 'accent', 'primary', 'secondary'],
      glow: 1,
    });
  }

  // ---- 7. Light, gentle drop feel, and rewarding chime audio
  fx.light({
    name: 'light',
    dur: 0.85,
    pos: [0, 0.5 * k],
    color: 'primary',
    radius: (2.6 + baseR) * k,
    intensity: keys([0, 0.35], [0.14, calm ? 1.25 : 2.0], [0.55, 1.05], [1, 0]),
  });

  fx.feel(calm ? { at: 0.02, hitstop: 20 } : { at: 0.02, shake: 0.14, hitstop: 25, zoom: 0.025 });
  fx.sound('coin', { at: 0.0, volume: 0.72, pitch: 0.96 });
  fx.sound('rise', { at: 0.03, volume: 0.65, pitch: 1.15 });
  fx.sound('sparkle', { at: 0.14, volume: 0.55, pitch: 1.25 });
}

export default defineEffect({
  id: 'beam.loot-drop-rarity-beam',
  title: 'Loot Drop Rarity Beam',
  category: 'beam',
  source: 'loot-drop-rarity-beam/rarity-beam-column-rise',
  use: 'A dropped item lands on the floor and throws up a tall rarity-coloured column of light that thins to a fine glowing line before fading. Place at the item\'s floor position.',
  find: {
    en: [
      'loot drop',
      'rarity beam',
      'loot pillar',
      'legendary drop',
      'item beam',
      'epic loot',
      'treasure column',
      'drop light',
      'arpg loot',
    ],
    zh: ['掉落光柱', '稀有度光束', '装备掉落', '传说光柱', '宝箱光柱', '战利品光束'],
  },
  events: ['item.drop', 'reward.big', 'pickup.item'],
  timing: 'once',
  duration: DURATION,
  extent: 2.6,
  // At beamHeight 4.2 + motes rising up to ~4.7 (3.7 above center y = 1.0) and baseRadius 2.3 * ROOM 1.16 (3.67 below center).
  extentMax: 4.5,
  center: [0, 1.0],
  elemental: true,
  params: {
    beamHeight: {
      default: 2.8,
      min: 1.4,
      max: 4.2,
      about: 'Height the rarity light column rises above the dropped item, in units.',
    },
    columnWidth: {
      default: 0.62,
      min: 0.25,
      max: 0.95,
      about: 'Starting width of the rarity light column before it thins to a fine line, in units.',
    },
    tierRichness: {
      default: 0.85,
      min: 0.15,
      max: 1.5,
      about: 'Strength of the ascending twin tier stripes, secondary sheen and glint facets along the column.',
    },
    baseRadius: {
      default: 1.45,
      min: 0.7,
      max: 2.3,
      about: 'Radius of the dungeon-floor halo rings expanding around the dropped item, in units.',
    },
    glintSize: {
      default: 0.9,
      min: 0.45,
      max: 1.55,
      about: 'Size of the four-point loot glint star flashing at the item touchdown point, in units.',
    },
    ribbonTwist: {
      default: 1.15,
      min: 0.35,
      max: 2.2,
      about: 'How tightly the twin ascending rarity ribbons spiral around the rising column.',
    },
    motes: {
      default: 18,
      min: 0,
      max: 40,
      about: 'Buoyant luminous motes rising up along the rarity column; 0 for none.',
    },
    sparks: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Touchdown sparks bursting outward across the dungeon floor as the item lands; 0 for none.',
    },
  },
  variants: {
    common: {
      about: 'A modest common-tier drop: short, narrow pale silver beam with low sheen, sparse motes and no spiral ribbons.',
      colors: ['#c8d4e0', '#6d7b8c', '#e6eef5', '#ffffff'],
      speed: 1.2,
      params: { beamHeight: 1.6, columnWidth: 0.3, tierRichness: 0.25, baseRadius: 0.85, glintSize: 0.55, motes: 6, sparks: 6 },
      parts: { ribbons: { off: true } },
    },
    rare: {
      about: 'A sapphire rare-tier drop: crisp blue light column with bright ice-cyan glint star and steady rising motes.',
      colors: ['#3b9eff', '#1246a8', '#7cf2ff', '#edfaff'],
      params: { beamHeight: 2.7, columnWidth: 0.52, tierRichness: 0.85, motes: 20, sparks: 16 },
    },
    epic: {
      about: 'A royal violet epic-tier drop: tall ornate column with tight swirling ribbons, wide floor rings and rich amethyst sheen.',
      colors: ['#b55cff', '#4b169e', '#ff66d9', '#f7ebff'],
      speed: 0.92,
      params: { beamHeight: 3.4, columnWidth: 0.68, tierRichness: 1.35, baseRadius: 1.9, ribbonTwist: 1.85, motes: 28, sparks: 22 },
      shake: 1.3,
    },
    legendary: {
      about: 'A towering molten-gold legendary drop: broad sky-high pillar, huge star flare, wide floor rings and a shower of golden sparks.',
      colors: ['#ff941a', '#b33800', '#ffe45e', '#fffbe0'],
      speed: 0.85,
      params: { beamHeight: 4.0, columnWidth: 0.88, tierRichness: 1.45, baseRadius: 2.2, glintSize: 1.45, ribbonTwist: 1.6, motes: 36, sparks: 32 },
      shake: 1.8,
    },
    mythic: {
      about: 'An ethereal jade-emerald mythic drop: slender soaring beam with brisk ribbons and dense rising motes, leaving the floor clean of sparks.',
      colors: ['#26e8a8', '#0d6b5c', '#a6ff4d', '#ebfff8'],
      speed: 1.15,
      params: { beamHeight: 3.7, columnWidth: 0.42, tierRichness: 1.1, ribbonTwist: 2.0, motes: 34 },
      parts: { sparks: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
