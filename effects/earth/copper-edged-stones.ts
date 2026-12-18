import { bump, defineEffect, ease, fade, fall, keys, pulse, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { copperStoneRim, facetedDarkStone, stoneChamberRim } from '../../shapes/copper-edged-stones.ts';

type CopperStoneParams =
  | 'stoneCount'
  | 'stoneScale'
  | 'rimWidth'
  | 'rimHeat'
  | 'chamberDim'
  | 'spinSpeed'
  | 'facetSharpness'
  | 'sparkRate';

/** 2 s period divides cleanly at 15 fps (toon) and 12 fps (pixel). */
const PERIOD = 2;
const ATTACK = 0.16;
const RELEASE = 0.5;

interface StoneSpec {
  readonly x: number;
  readonly y: number;
  readonly sx: number;
  readonly sy: number;
  readonly rot: number;
  readonly seed: number;
  readonly spinDir: number;
}

/** Chiseled dark stone cluster layouts for counts 1..4 (back stones first, main stone in front). */
const STONE_LAYOUTS: Record<number, readonly StoneSpec[]> = {
  1: [{ x: 0, y: 0, sx: 1.24, sy: 1.18, rot: 0.12, seed: 0.17, spinDir: 1 }],
  2: [
    { x: 0.58, y: 0.24, sx: 0.86, sy: 0.82, rot: 0.42, seed: 0.63, spinDir: -1 },
    { x: -0.34, y: -0.14, sx: 1.12, sy: 1.04, rot: -0.18, seed: 0.19, spinDir: 1 },
  ],
  3: [
    { x: 0.66, y: 0.34, sx: 0.78, sy: 0.74, rot: 0.52, seed: 0.78, spinDir: -1 },
    { x: -0.68, y: -0.22, sx: 0.82, sy: 0.76, rot: -0.44, seed: 0.41, spinDir: -1 },
    { x: 0.04, y: -0.04, sx: 1.06, sy: 0.98, rot: 0.1, seed: 0.14, spinDir: 1 },
  ],
  4: [
    { x: -0.68, y: 0.56, sx: 0.74, sy: 0.68, rot: -0.38, seed: 0.89, spinDir: -1 },
    { x: 0.7, y: 0.54, sx: 0.72, sy: 0.68, rot: 0.46, seed: 0.61, spinDir: 1 },
    { x: -0.66, y: -0.54, sx: 0.74, sy: 0.7, rot: 0.32, seed: 0.33, spinDir: 1 },
    { x: 0.68, y: -0.54, sx: 0.76, sy: 0.7, rot: -0.24, seed: 0.12, spinDir: -1 },
  ],
};

/** Solid shrink-close over the release so both flat and soft themes vanish cleanly before e = 0.55. */
function closeScale(e: number): number {
  if (e < 0.1) return 1 + 0.04 * ease.out(e / 0.1);
  if (e >= 0.54) return 0;
  return 1.04 * (1 - ease.in((e - 0.1) / 0.44));
}

function buildCopperStones(fx: Fx<CopperStoneParams>, calm: boolean): void {
  const { stoneScale, rimWidth, rimHeat, chamberDim, facetSharpness, sparkRate } = fx.p;
  const stoneCount = Math.max(1, Math.min(4, Math.round(fx.p.stoneCount)));
  const spinTurns = calm ? 0 : Math.max(0, Math.min(2, Math.round(fx.p.spinSpeed)));

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'gold' : 'core');

  const k = Math.sqrt(fx.intensity);
  const scale = stoneScale * (0.85 + 0.15 * k);
  const stones = STONE_LAYOUTS[stoneCount] ?? STONE_LAYOUTS[3]!;

  // Deterministic per-play rotation & seed offset so different seeds show distinct stone cuts.
  const clusterRot = (fx.rand.next() - 0.5) * 0.42;
  const seedShift = fx.rand.next();
  const cosR = Math.cos(clusterRot);
  const sinR = Math.sin(clusterRot);
  const place = (lx: number, ly: number): [number, number] => [
    (lx * cosR - ly * sinR) * scale,
    (lx * sinR + ly * cosR) * scale,
  ];

  const shapeClose = {
    size: (e: number) => (closeScale(e) < 0.22 ? 0 : closeScale(e)),
    alpha: soft ? keys([0, 1], [0.36, 1], [0.52, 0]) : 1,
    p: { scale: keys([0, 1], [0.42, 0.92], [0.52, 0]) },
  };
  const shrinkOut = { size: keys([0, 1], [0.34, 0]) };

  const chamberQuad = (1.36 + 0.68 * chamberDim + (stoneCount === 4 ? 0.16 : 0)) * scale;
  const chamberParams = {
    scale: 1,
    chamberDim,
    rimHeat,
    calm: calm ? 1 : 0,
  };
  const effRimWidth = pixel ? Math.max(rimWidth, 0.068) : rimWidth;

  // ---- Flat-theme crisp scale-in opening (prevents half-transparent grey fade during ATTACK).
  if (flat) {
    const grow = (u: number): number => 0.34 + 0.66 * ease.outBack(u);
    fx.shape(stoneChamberRim, {
      name: 'chamberShade',
      loop: false,
      dur: ATTACK,
      size: (u) => chamberQuad * grow(u),
      color: 'secondary',
      color2: 'accent',
      color3: 'gold',
      glow: 0.08,
      p: chamberParams,
      close: shapeClose,
    });
    for (let i = 0; i < stones.length; i += 1) {
      const s = stones[i]!;
      const [px, py] = place(s.x, s.y);
      const stoneSeed = (s.seed + seedShift) % 1;
      const baseRot = s.rot + clusterRot;
      fx.shape(facetedDarkStone, {
        name: 'stones',
        loop: false,
        dur: ATTACK,
        pos: [px, py],
        size: [(u) => s.sx * scale * grow(u), (u) => s.sy * scale * grow(u)],
        rot: baseRot,
        color: 'secondary',
        color2: 'gold',
        color3: 'accent',
        glow: 0,
        p: {
          scale: 1,
          sharpness: facetSharpness,
          rimHeat,
          shapeSeed: stoneSeed,
          calm: 1,
        },
        close: shapeClose,
      });
      fx.shape(copperStoneRim, {
        name: 'copperRim',
        loop: false,
        dur: ATTACK,
        pos: [px, py],
        size: [(u) => s.sx * scale * grow(u), (u) => s.sy * scale * grow(u)],
        rot: baseRot,
        color: 'gold',
        color2: 'accent',
        color3: hot('copperRim'),
        glow: 0.14,
        p: {
          scale: 1,
          rimWidth: effRimWidth,
          sharpness: facetSharpness,
          rimHeat,
          shapeSeed: stoneSeed,
          calm: 1,
          glow: 0,
        },
        close: shapeClose,
      });
    }
  }

  const loopAt = flat ? ATTACK : 0;

  // 1. Recessed stone-chamber surround dimming gently toward the outer edge.
  fx.shape(stoneChamberRim, {
    name: 'chamberShade',
    at: loopAt,
    size: chamberQuad,
    color: 'secondary',
    color2: 'accent',
    color3: 'gold',
    glow: soft ? 0.36 : 0.08,
    p: chamberParams,
    close: shapeClose,
  });

  // 2 & 3. Interleaved back-to-front chiseled dark stones (`stones`, object part) and their matching gleaming
  // copper edge rims (`copperRim`), so foreground dark stones cleanly occlude background stones and rims.
  for (let i = 0; i < stones.length; i += 1) {
    const s = stones[i]!;
    const [px, py] = place(s.x, s.y);
    const stoneSeed = (s.seed + seedShift) % 1;
    const baseRot = s.rot + clusterRot;
    const stoneRot = spinTurns > 0 ? (u: number) => baseRot + s.spinDir * spinTurns * TAU * u : baseRot;
    fx.shape(facetedDarkStone, {
      name: 'stones',
      at: loopAt,
      pos: [px, py],
      size: [s.sx * scale, s.sy * scale],
      rot: stoneRot,
      color: 'secondary',
      color2: 'gold',
      color3: 'accent',
      glow: 0,
      p: {
        scale: 1,
        sharpness: facetSharpness,
        rimHeat,
        shapeSeed: stoneSeed,
        calm: calm ? 1 : 0,
      },
      close: shapeClose,
    });
    fx.shape(copperStoneRim, {
      name: 'copperRim',
      at: loopAt,
      pos: [px, py],
      size: [s.sx * scale, s.sy * scale],
      rot: stoneRot,
      color: 'gold',
      color2: 'accent',
      color3: hot('copperRim'),
      glow: soft ? 0.82 : 0.14,
      p: {
        scale: 1,
        rimWidth: effRimWidth,
        sharpness: facetSharpness,
        rimHeat,
        shapeSeed: stoneSeed,
        calm: calm ? 1 : 0,
        glow: soft ? 0.78 : 0,
      },
      close: shapeClose,
    });
  }

  // 4. Sweeping metallic edge arcs gliding tightly along the primary stone's chiseled bevel contour.
  const mainStone = stones[stones.length - 1]!;
  const [mx, my] = place(mainStone.x, mainStone.y);
  const arcCount = calm ? 1 : 2;
  const arcTurns = calm ? 0 : spinTurns + 1;
  const arcSpan = spinTurns > 0 ? 2.15 : 1.3;
  const arcW = (0.042 + effRimWidth * 0.46) * (0.72 + 0.28 * rimHeat) * Math.sqrt(scale);
  const arcRx = mainStone.sx * 0.62 * scale;
  const arcRy = mainStone.sy * 0.62 * scale;
  const arcBaseRot = mainStone.rot + clusterRot;
  const cosM = Math.cos(arcBaseRot);
  const sinM = Math.sin(arcBaseRot);
  for (let i = 0; i < arcCount; i += 1) {
    const startPhase = i * Math.PI + seedShift * TAU;
    fx.ribbon({
      name: 'edgeArcs',
      at: loopAt,
      head: 1,
      tail: 0,
      width: arcW,
      taper: (s) => Math.min(1, Math.pow(s, 0.65) * (1 - s) * 2.4),
      color: own('edgeArcs') ? ['gold', 'secondary'] : soft ? ['accent', 'gold', 'core'] : ['accent', 'gold'],
      alpha: soft ? 0.9 : 1,
      glow: soft ? 0.86 : 0.15,
      segments: 18,
      close: { size: closeScale, alpha: keys([0, 1], [0.36, 0]) },
      path: (s, u) => {
        const theta = startPhase + arcTurns * TAU * u + (s - 0.5) * arcSpan;
        const hexMod = 0.94 + 0.06 * Math.cos(6 * theta);
        const lx = Math.cos(theta) * arcRx * hexMod;
        const ly = Math.sin(theta) * arcRy * hexMod;
        return [mx + lx * cosM - ly * sinM, my + lx * sinM + ly * cosM];
      },
    });
  }

  // 5. Fine metallic copper/hot glint sparks drifting off the lit stone edges (life 0.5 divides PERIOD = 2).
  const rate = sparkRate * (calm ? 0.45 : 1) * fx.intensity;
  const spawnRad = (stoneCount === 1 ? 0.82 : stoneCount === 4 ? 1.02 : 0.92) * scale;
  const sparkSpeed = (0.38 + 0.35 * rimHeat + 0.28 * spinTurns) * Math.sqrt(scale);
  fx.sprites({
    name: 'rimSparks',
    sprite: 'spark',
    rate,
    life: [0.3, 0.5],
    from: { shape: 'ring', r: spawnRad },
    speed: [sparkSpeed * 0.45, sparkSpeed],
    drag: 2.0,
    // Real buoyant upward lift so gravity: 0 visibly changes the spark trajectories.
    gravity: -1.15 * (0.7 + 0.3 * rimHeat),
    orbit: spinTurns > 0 ? spinTurns * 1.45 : 0,
    size: pixel ? [0.056, 0.084] : [0.052, 0.09],
    aspect: pixel ? [1.3, 1.8] : [1.4, 2.6],
    sizeOver: keys([0, 0.4], [0.22, 1], [0.76, 0.82], [1, 0]),
    alphaOver: pixel ? undefined : fade(0.14, 0.34),
    color: own('rimSparks') ? ['gold', 'secondary'] : soft ? ['core', 'accent', 'gold'] : ['accent', 'gold'],
    glow: soft ? 0.88 : 0.14,
    close: shrinkOut,
  });

  // 6. Pulsing metallic rim light centred on the stones.
  fx.light({
    name: 'rimLight',
    at: loopAt,
    pos: [0, 0],
    color: 'gold',
    intensity: (u) => (0.42 + 0.28 * pulse(1)(u)) * (0.6 + 0.4 * rimHeat),
    radius: (2.2 + 0.6 * chamberDim) * scale,
    close: { alpha: fall(0) },
  });

  // Crisp metallic spark flick on stop(), finishing well before RELEASE ends.
  const stopSparks = Math.max(5, Math.round(sparkRate * 0.45 * (calm ? 0.5 : 1) * fx.intensity));
  fx.sprites({
    name: 'rimSparks',
    when: 'stop',
    sprite: 'mote',
    count: stopSparks,
    emit: 0.06,
    life: [0.16, 0.24],
    from: { shape: 'ring', r: spawnRad * 0.9 },
    speed: [0.55, 1.3],
    drag: 2.5,
    gravity: -0.9,
    size: pixel ? [0.056, 0.08] : [0.052, 0.088],
    sizeOver: bump(0.35),
    alphaOver: pixel ? undefined : fade(0.08, 0.32),
    color: own('rimSparks') ? ['gold', 'secondary'] : ['core', 'gold'],
    glow: soft ? 0.82 : 0.12,
  });

  if (!calm) {
    fx.feel({ at: 0.02, shake: 0.03 + 0.015 * spinTurns, zoom: 0.012 });
  }

  fx.sound('shield', { at: 0.02, pitch: 0.82, volume: 0.42 });
  fx.sound('charge', { at: 0.08, loop: true, pitch: 0.7 + 0.15 * rimHeat + 0.12 * spinTurns, volume: 0.22 });
  fx.sound('sparkle', { when: 'stop', pitch: 0.96, volume: 0.36 });
}

export default defineEffect({
  id: 'earth.copper-edged-stones',
  title: 'Copper-Edged Dark Stones',
  category: 'earth',
  use: 'Chiseled dark stones catch a gleaming metallic copper edge highlight with sweeping rim glints; place on monoliths, masonry props, or spinning molten relics.',
  find: {
    en: [
      'copper edge on dark stones',
      'copper edged stones',
      'metallic stone rim',
      'dark stones copper glow',
      'spinning stone glowing hot edge',
      'stone chamber dimming to edge',
    ],
    zh: ['暗石铜边', '铜边黑石', '金属石缘光晕', '暗石铜光', '炽边旋转石'],
  },
  events: ['ui.target', 'buff.defense', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  extent: 2.3,
  extentMax: 3.4,
  elemental: true,
  kind: 'rim',
  objects: ['chamberShade', 'stones'],
  params: {
    stoneCount: {
      default: 3,
      min: 1,
      max: 4,
      about: 'Number of chiseled dark stones in the cluster; rounded to a whole number.',
    },
    stoneScale: {
      default: 1,
      min: 0.65,
      max: 1.35,
      about: 'Overall size of the dark stones, copper rims and recessed chamber surround.',
    },
    rimWidth: {
      default: 0.085,
      min: 0.045,
      max: 0.155,
      about: 'Thickness of the gleaming metallic copper edge tracing each stone contour.',
    },
    rimHeat: {
      default: 1,
      min: 0.4,
      max: 1.8,
      about: 'Brightness and outer halo reach of the metallic copper edge sheen.',
    },
    chamberDim: {
      default: 0.35,
      min: 0.15,
      max: 1,
      about: 'Width and depth of the dark recessed stone chamber surround dimming toward the edge.',
    },
    spinSpeed: {
      default: 0,
      min: 0,
      max: 2,
      about: 'Full turns per cycle the stones spin; rounded to a whole number (0 holds them still).',
    },
    facetSharpness: {
      default: 0.65,
      min: 0.25,
      max: 1,
      about: 'How sharply chiseled and angular the stone faces and metallic rim corners appear.',
    },
    sparkRate: {
      default: 14,
      min: 4,
      max: 36,
      about: 'Metallic copper glint sparks drifting off the lit stone edges each second.',
    },
  },
  variants: {
    spinningHot: {
      about: 'A single faceted stone spinning briskly with a blazing molten-hot glowing edge and flying sparks.',
      colors: ['#ff6a1a', '#2c1e22', '#ffd24d', '#fff4cc'],
      speed: 1.35,
      params: {
        stoneCount: 1,
        stoneScale: 1.15,
        spinSpeed: 1,
        rimWidth: 0.145,
        rimHeat: 1.75,
        chamberDim: 0.25,
        facetSharpness: 0.85,
        sparkRate: 34,
      },
    },
    chamberDim: {
      about: 'Four dark masonry stones framing a dim stone chamber whose warm glow fades smoothly toward the outer edge.',
      colors: ['#c8844c', '#262b36', '#6b7a94', '#f2dfc8'],
      speed: 0.75,
      params: {
        stoneCount: 4,
        stoneScale: 1.12,
        chamberDim: 1,
        rimWidth: 0.06,
        rimHeat: 0.65,
        spinSpeed: 0,
        sparkRate: 6,
      },
      parts: { edgeArcs: { off: true } },
    },
    verdigrisPatina: {
      about: 'Weathered dark temple stones edged in luminous oxidised verdigris teal with slow patina sparks.',
      colors: ['#3fd6b0', '#2a2d38', '#d48246', '#e8fff7'],
      speed: 0.85,
      params: {
        stoneCount: 3,
        rimWidth: 0.11,
        rimHeat: 1.25,
        facetSharpness: 0.95,
        chamberDim: 0.5,
        sparkRate: 18,
      },
    },
    mineralRim: {
      about: 'A broad turquoise mineral band traces the uneven edge of a single slate gray stone.',
      colors: ['#149896', '#a9a5a2', '#6ae6b5', '#def6bf'],
      speed: 0.55,
      glow: 0.1,
      params: { stoneCount: 1, stoneScale: 1.3, rimWidth: 0.15, rimHeat: 0.65, facetSharpness: 0.74 },
      parts: {
        chamberShade: { off: true },
        edgeArcs: { off: true },
        rimSparks: { off: true },
        rimLight: { off: true },
      },
    },
    coolingGold: {
      about: 'A gold highlight sweeps around a faceted rim, darkening to deep red in its wake.',
      colors: ['#ffbe14', '#610409', '#940008', '#ffdf50'],
      speed: 0.65,
      glow: 0.12,
      params: { stoneCount: 1, stoneScale: 1.28, rimWidth: 0.15, rimHeat: 0.62, facetSharpness: 0.5 },
      parts: {
        chamberShade: { off: true },
        stones: { off: true },
        edgeArcs: { off: true },
        rimSparks: { off: true },
        rimLight: { off: true },
      },
    },
    dampMoss: {
      about: 'A wet sheen on a moss-green stone slowly dims as the light recedes along its edges.',
      colors: ['#244836', '#75be80', '#193825', '#cefff3'],
      speed: 0.65,
      glow: 0.12,
      params: {
        stoneCount: 1,
        stoneScale: 1.32,
        chamberDim: 0.9,
        rimWidth: 0.055,
        rimHeat: 0.62,
        facetSharpness: 0.78,
      },
      parts: {
        chamberShade: { colors: ['#16261c', '#0b1c15', '#233e28'] },
        edgeArcs: { off: true },
        rimSparks: { off: true },
      },
    },
    forgeBrand: {
      about: 'Two heavy dark basalt slabs with a broad hammered-copper bevel and bright forge sparks, free of outer shade.',
      colors: ['#e07b39', '#382a2e', '#ffb65c', '#fff0d4'],
      params: {
        stoneCount: 2,
        stoneScale: 1.2,
        rimWidth: 0.14,
        rimHeat: 1.5,
        facetSharpness: 0.4,
        sparkRate: 26,
      },
      parts: { chamberShade: { off: true } },
    },
  },
  build(fx) {
    buildCopperStones(fx, false);
  },
  reduced(fx) {
    buildCopperStones(fx, true);
  },
});
