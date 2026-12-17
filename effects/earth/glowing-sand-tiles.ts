import { clamp01, defineEffect, ease, fade, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { sandCushion, sandTile } from '../../shapes/glowing-sand-tiles.ts';

type Param =
  | 'tileCount'
  | 'tileSize'
  | 'spread'
  | 'dropHeight'
  | 'buryDepth'
  | 'dustCount'
  | 'grainSize'
  | 'settleSpeed';

/** Total play length in seconds. All layers finish cleanly before this. */
const DURATION = 2.0;
/** Fraction of the tile's quad occupied by the beveled tile body. */
const TILE_FILL = 0.74;

/** Well-spaced normalized ground slots [x, y] so tiles read as distinct slabs rather than one stack. */
const SLOTS: readonly (readonly [number, number])[] = [
  [-0.58, 0.36],
  [0.54, 0.34],
  [-0.1, -0.02],
  [0.72, -0.26],
  [-0.7, -0.28],
  [0.14, 0.56],
  [0.06, -0.54],
];

function buildTiles(fx: Fx<Param>, calm: boolean): void {
  const count = Math.max(2, Math.min(7, Math.round(fx.p.tileCount)));
  const tileSize = fx.p.tileSize;
  const spread = fx.p.spread;
  const dropHeight = fx.p.dropHeight * (calm ? 0.32 : 1);
  const buryDepth = fx.p.buryDepth;
  const dustCount = fx.p.dustCount;
  const grainSize = fx.p.grainSize;
  const settleSpeed = fx.p.settleSpeed;

  const scale = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = Math.sqrt(fx.look.chunk);

  // ---- 1. Ground-plane rippled sand bed that cushions the settling tiles and falling sand dust.
  const bedW = spread * 1.48 * scale;
  const bedH = spread * 0.84 * scale;
  const bedGrow = (u: number): number => {
    const enter = ease.outCubic(clamp01(u / 0.14));
    const exit = flat ? 1 - ease.inCubic(clamp01((u - 0.78) / 0.14)) : 1 - 0.16 * ease.in(clamp01((u - 0.74) / 0.26));
    return Math.max(0, enter * exit);
  };
  fx.shape(sandCushion, {
    name: 'sandBed',
    at: 0,
    dur: 1.72,
    space: 'ground',
    pos: [0, -0.22 * scale],
    size: [(u) => bedW * bedGrow(u), (u) => bedH * bedGrow(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? 1 : fade(0.14, 0.3),
    glow: soft ? 0.14 : 0.04,
    p: {
      radius: 0.88,
      ripples: 0.52 + 0.58 * buryDepth,
      glow: (u) => keys([0, 0.28], [0.35, 0.76], [0.7, 0.54], [1, 0.2])(u),
      drift: (u) => (calm ? 0.15 : u * 1.15 * settleSpeed),
    },
  });

  // ---- 2. Soft luminous pool / ground ring spreading beneath the tiles as they touch down in the sand.
  const glowAt = 0.2 / Math.sqrt(settleSpeed);
  const glowDur = 1.5;
  if (soft) {
    fx.shape(glow, {
      name: 'tileGlow',
      at: glowAt,
      dur: glowDur,
      space: 'ground',
      pos: [0, -0.18 * scale],
      size: [
        (u) => spread * 1.32 * scale * keys([0, 0.3], [0.28, 1.0], [0.7, 0.88], [1, 0.45])(u),
        (u) => spread * 0.86 * scale * keys([0, 0.3], [0.28, 1.0], [0.7, 0.88], [1, 0.45])(u),
      ],
      color: 'accent',
      color2: 'primary',
      alpha: keys([0, 0], [0.24, 0.4], [0.62, 0.32], [1, 0]),
      glow: 0.68,
      p: { radius: 0.95, power: 2.1 },
    });
  } else {
    fx.shape(solidRing, {
      name: 'tileGlow',
      at: glowAt,
      dur: glowDur,
      space: 'ground',
      pos: [0, -0.18 * scale],
      size: [spread * 1.18 * scale, spread * 0.72 * scale],
      color: 'accent',
      color2: 'primary',
      alpha: 1,
      glow: 0,
      p: {
        radius: ramp(0.28, 0.88, ease.outCubic),
        width: keys([0, 0.22], [0.3, 0.18], [0.7, 0.11], [0.88, 0], [1, 0]),
      },
    });
  }
  fx.light({
    name: 'tileGlow',
    at: glowAt,
    dur: glowDur,
    pos: [0, -0.1],
    color: 'accent',
    intensity: keys([0, 0], [0.24, 0.95], [0.65, 0.58], [1, 0]),
    radius: spread * 2.0 * scale,
  });

  // ---- 3. Soft sand puffs kicked gently outward and settling across the bed as tiles touch down.
  const puffCount = Math.round((14 + count * 3 + buryDepth * 12) * fx.intensity);
  const puffMax = (0.2 + 0.11 * buryDepth) * scale / chunk;
  fx.sprites({
    name: 'sandPuffs',
    at: 0.2 / Math.sqrt(settleSpeed),
    emit: 0.42,
    space: 'ground',
    sprite: 'puff',
    count: puffCount,
    life: [0.48, 0.88],
    from: { shape: 'disc', r: spread * 0.74 * scale, at: [0, -0.2 * scale] },
    speed: [0.35 * spread * scale, 0.85 * spread * scale],
    drag: 3.2,
    gravity: 0.68 * settleSpeed,
    size: [puffMax * 0.54, puffMax],
    sizeOver: flat
      ? keys([0, 0], [0.18, 1], [0.66, 0.82], [0.9, 0], [1, 0])
      : keys([0, 0.22], [0.24, 1], [0.68, 0.88], [1, 0]),
    rot: [0, TAU],
    spin: calm ? 0 : [-1.6, 1.6],
    color: ['secondary', 'primary', 'accent'],
    alpha: flat ? 1 : 0.54,
    alphaOver: flat ? 1 : fade(0.14, 0.42),
    glow: soft ? 0.16 : 0,
  });

  // ---- 4. Glowing carved tiles descending and settling into the sand, sorted back-to-front by depth.
  const flipX = fx.rand.next() > 0.5 ? 1 : -1;
  const rotLayout = fx.rand.range(-0.22, 0.22);
  const cosR = Math.cos(rotLayout);
  const sinR = Math.sin(rotLayout);

  interface TilePlan {
    tx: number;
    ty: number;
    order: number;
    drop: number;
    tiltStart: number;
    tiltRest: number;
    sizeVar: number;
    variant: number;
  }
  const plans: TilePlan[] = [];
  for (let i = 0; i < count; i += 1) {
    const slot = SLOTS[i] ?? [0, 0];
    const rx = slot[0] * flipX + fx.rand.range(-0.1, 0.1);
    const ry = slot[1] + fx.rand.range(-0.08, 0.08);
    const tx = (rx * cosR - ry * sinR) * spread * 0.84 * scale;
    const ty = (rx * sinR + ry * cosR) * spread * 0.44 * scale - 0.16 * scale;
    plans.push({
      tx,
      ty,
      order: i,
      drop: dropHeight * fx.rand.range(0.84, 1.18) * scale,
      tiltStart: calm ? fx.rand.range(-0.07, 0.07) : fx.rand.range(-0.32, 0.32),
      tiltRest: fx.rand.range(-0.1, 0.1),
      sizeVar: fx.rand.range(0.9, 1.1),
      variant: (i % 2) * 0.72 + fx.rand.range(0, 0.22),
    });
  }
  // Draw farther (higher y) tiles first so nearer (lower y) tiles sit cleanly in front.
  plans.sort((a, b) => b.ty - a.ty);

  const quadW = (tileSize / TILE_FILL) * scale;
  const quadH = quadW * 0.8;
  const stagger = (calm ? 0.045 : 0.072) / Math.sqrt(settleSpeed);

  for (const plan of plans) {
    const tileAt = Math.min(0.38, plan.order * stagger);
    const tileDur = Math.min(1.56, 1.78 - tileAt);
    const landTime = 0.56 / settleSpeed;
    const landU = clamp01(landTime / tileDur);
    const sink = buryDepth * 0.16 * scale;

    const tilePos = (u: number): Vec2 => {
      const desc = u < landU ? 1 - ease.outCubic(u / Math.max(0.06, landU)) : 0;
      const nestle = u <= landU ? 0 : ease.out(clamp01((u - landU) / 0.36)) * sink;
      const swayX = calm ? 0 : Math.sin(u * 8 + plan.order * 1.9) * 0.06 * desc * spread;
      return [plan.tx + swayX, plan.ty + plan.drop * desc - nestle];
    };

    const tileRot = (u: number): number => {
      const t = ease.outCubic(clamp01(u / Math.max(0.08, landU * 1.05)));
      return lerp(plan.tiltStart, plan.tiltRest, t);
    };

    const tileScale = (u: number): number => {
      const popIn = ease.outCubic(clamp01(u / 0.1));
      const popOut = flat
        ? 1 - ease.inCubic(clamp01((u - 0.76) / 0.16))
        : 1 - 0.14 * ease.in(clamp01((u - 0.74) / 0.26));
      return plan.sizeVar * Math.max(0, popIn * popOut);
    };

    fx.shape(sandTile, {
      name: 'tiles',
      at: tileAt,
      dur: tileDur,
      pos: tilePos,
      rot: tileRot,
      size: [(u) => quadW * tileScale(u), (u) => quadH * tileScale(u)],
      color: 'primary',
      color2: 'accent',
      color3: 'secondary',
      alpha: flat ? 1 : fade(0.08, 0.24),
      glow: soft ? 0.38 : 0.1,
      p: {
        half: TILE_FILL,
        round: 0.11,
        glow: (u) => (u < landU
          ? lerp(0.45, 1.15, ease.in(u / Math.max(0.06, landU)))
          : lerp(1.15, 0.38, ease.out(clamp01((u - landU) / (1 - landU))))),
        bury: (u) => (u <= landU * 0.9 ? 0 : buryDepth * ease.outCubic(clamp01((u - landU * 0.9) / 0.42))),
        variant: plan.variant,
      },
    });
  }

  // ---- 5. Fine sand dust gently drifting and settling downward across the scene under real gravity.
  const dustGravity = 1.55 * settleSpeed;
  const dustBoxW = spread * 2.05 * scale;
  const dustBoxH = (dropHeight * 0.72 + 0.56) * scale;
  const dustBoxY = (dropHeight * 0.58 + 0.08) * scale;
  const dustSize = grainSize * scale / (flat ? Math.pow(fx.look.chunk, 0.45) : 1);
  const fineCount = Math.round(dustCount * 0.62 * fx.intensity);
  const coarseCount = Math.round(dustCount * 0.38 * fx.intensity);

  fx.sprites({
    name: 'sandDust',
    at: 0.02,
    emit: 0.62,
    sprite: 'mote',
    count: fineCount,
    life: [0.68, 1.12],
    from: { shape: 'box', w: dustBoxW, h: dustBoxH, at: [0, dustBoxY] },
    dir: -Math.PI / 2,
    spread: 0.6,
    speed: [0.05, 0.22],
    drag: 2.35,
    gravity: dustGravity,
    wobble: { amp: calm ? 0.04 : 0.17, freq: calm ? 0.75 : 1.55 },
    size: [dustSize * 0.72, dustSize * 1.08],
    sizeOver: flat
      ? keys([0, 0], [0.14, 1], [0.74, 0.86], [0.92, 0], [1, 0])
      : keys([0, 0.28], [0.18, 1], [0.74, 0.84], [1, 0]),
    color: ['primary', 'secondary', 'accent'],
    alpha: flat ? 1 : 0.78,
    alphaOver: flat ? 1 : fade(0.14, 0.34),
    glow: soft ? 0.34 : 0.06,
  });

  fx.sprites({
    name: 'sandDust',
    at: 0.08,
    emit: 0.56,
    sprite: 'shard',
    count: coarseCount,
    life: [0.62, 1.04],
    from: { shape: 'box', w: dustBoxW * 0.92, h: dustBoxH * 0.86, at: [0, dustBoxY - 0.06 * scale] },
    dir: -Math.PI / 2,
    spread: 0.52,
    speed: [0.07, 0.26],
    drag: 2.15,
    gravity: dustGravity * 1.16,
    wobble: { amp: calm ? 0.03 : 0.12, freq: 1.25 },
    size: [dustSize * 0.64, dustSize * 0.96],
    aspect: [1.0, 1.4],
    rot: [0, TAU],
    spin: calm ? 0 : [-2.4, 2.4],
    sizeOver: flat
      ? keys([0, 0], [0.14, 1], [0.72, 0.82], [0.9, 0], [1, 0])
      : keys([0, 0.32], [0.16, 1], [0.74, 0.82], [1, 0]),
    color: ['accent', 'accent', 'primary'],
    alpha: flat ? 1 : 0.82,
    alphaOver: flat ? 1 : fade(0.12, 0.32),
    glow: soft ? 0.44 : 0.08,
  });

  // ---- 6. Warm buoyant motes lifting softly off the glowing seams as the tiles nestle into the sand.
  fx.sprites({
    name: 'motes',
    at: 0.28 / Math.sqrt(settleSpeed),
    emit: 0.48,
    sprite: 'spark',
    count: Math.round((10 + count * 2.5) * fx.intensity),
    life: [0.54, 0.94],
    from: { shape: 'disc', r: spread * 0.72 * scale, at: [0, -0.1 * scale] },
    dir: Math.PI / 2,
    spread: 0.75,
    speed: [0.08, 0.32],
    drag: 2.0,
    gravity: -0.74 * settleSpeed,
    wobble: { amp: calm ? 0.03 : 0.13, freq: 2.0 },
    size: [0.054 * scale, 0.088 * scale],
    aspect: [1.1, 1.75],
    sizeOver: flat
      ? keys([0, 0], [0.18, 1], [0.7, 0.82], [0.9, 0], [1, 0])
      : keys([0, 0.2], [0.22, 1], [0.72, 0.84], [1, 0]),
    color: ['accent', 'primary', 'core'],
    alpha: flat ? 1 : 0.86,
    alphaOver: flat ? 1 : fade(0.14, 0.36),
    glow: soft ? 0.72 : 0.14,
  });

  // ---- Audio & subtle ground feel.
  fx.sound('whoosh', { at: 0.06, pitch: 0.74, volume: 0.55 });
  fx.sound('sparkle', { at: 0.34 / Math.sqrt(settleSpeed), pitch: 0.92, volume: 0.65 });
  fx.sound('sweep', { at: 0.2, pitch: 1.08, volume: 0.45 });
  fx.feel({ at: 0.34 / Math.sqrt(settleSpeed), shake: 0.04 });
  fx.signal('settled', 0.56 / Math.sqrt(settleSpeed));
}

export default defineEffect({
  id: 'earth.glowing-sand-tiles',
  title: 'Glowing tiles settling in sand',
  category: 'earth',
  use: 'Play on desert ground, temple floors, or puzzle boards as glowing carved tiles settle into soft sand amidst falling dust.',
  find: {
    en: [
      'glowing tiles settling in sand',
      'luminous tiles sinking in sand',
      'ancient desert tiles',
      'fine sand dust settling',
      'sand settling over runes',
      'glowing mosaic tiles',
    ],
    zh: [
      '沙中沉降的发光瓷砖',
      '发光石板落入沙地',
      '细沙尘埃缓缓沉降',
      '沙漠发光符文砖',
    ],
  },
  events: ['land', 'spawn', 'footstep'],
  kind: 'debris',
  objects: ['sandBed', 'tiles'],
  timing: 'once',
  duration: DURATION,
  extent: 2.5,
  extentMax: 4.1,
  elemental: true,
  params: {
    tileCount: { default: 4, min: 2, max: 7, about: 'Number of glowing tiles that descend and settle into the sand.' },
    tileSize: { default: 0.52, min: 0.34, max: 0.78, about: 'Half-width of each glowing carved tile, in units.' },
    spread: { default: 1.4, min: 0.8, max: 2.05, about: 'How wide the cluster of tiles and rippled sand bed spread across the ground.' },
    dropHeight: { default: 1.05, min: 0.38, max: 1.65, about: 'How high above the sand the tiles start before settling down.' },
    buryDepth: { default: 0.58, min: 0.15, max: 0.95, about: 'How deeply the settling sand crest covers the lower edges of the tiles.' },
    dustCount: { default: 92, min: 30, max: 185, about: 'How many fine sand dust grains gently settle downward.' },
    grainSize: { default: 0.072, min: 0.052, max: 0.12, about: 'Radius of the settling sand dust grains, in units.' },
    settleSpeed: { default: 1.0, min: 0.65, max: 1.55, about: 'How briskly the tiles drop and the fine sand dust settles downward.' },
  },
  variants: {
    fineSandDust: {
      about: 'A gentle veil of fine golden sand dust drifting and settling downward onto the ground with no tiles.',
      colors: ['#e8c078', '#b07b3e', '#fff0c2'],
      speed: 0.86,
      params: { dustCount: 185, grainSize: 0.072, dropHeight: 1.55, settleSpeed: 0.72, spread: 1.9, buryDepth: 0.8 },
      parts: {
        tiles: { off: true },
        tileGlow: { off: true },
        sandBed: { off: true },
        motes: { off: true },
        sandDust: { offset: [0, -0.35] },
        sandPuffs: { size: 1.15, opacity: 0.8 },
      },
    },
    ancientRelic: {
      about: 'Large turquoise rune tiles drop heavily and sink deep into warm ochre desert sand.',
      colors: ['#34e5d2', '#8f6239', '#b8fff6'],
      glow: 1.45,
      params: { tileCount: 3, tileSize: 0.76, buryDepth: 0.9, dropHeight: 1.45, settleSpeed: 1.38, dustCount: 125 },
    },
    sunlitMosaic: {
      about: 'A wide cluster of small sunlit amber tiles nestling lightly into pale bright sand.',
      colors: ['#ffba4a', '#d47b2a', '#fff4ba'],
      speed: 1.18,
      params: { tileCount: 7, tileSize: 0.36, spread: 1.88, dropHeight: 0.55, buryDepth: 0.32, dustCount: 68 },
    },
    emberAsh: {
      about: 'Glowing crimson tiles sinking slowly into settling volcanic ash with rising bright embers.',
      colors: ['#ff5729', '#6e4740', '#ffd46b'],
      glow: 1.4,
      params: { tileCount: 5, tileSize: 0.48, buryDepth: 0.74, dustCount: 150, grainSize: 0.058, settleSpeed: 0.84 },
      parts: { sandPuffs: { size: 1.2 } },
    },
    ultravioletSand: {
      about: 'A vivid ultraviolet glow spreading across rippled desert sand with drifting luminescent dust and violet motes.',
      colors: ['#d4a36a', '#9c6b3b', '#9b30ff', '#e8c5ff'],
      glow: 1.85,
      speed: 0.88,
      params: { spread: 1.62, buryDepth: 0.78, dustCount: 85, grainSize: 0.064, dropHeight: 0.75, settleSpeed: 0.82 },
      parts: {
        tiles: { off: true },
        sandBed: { size: 1.04 },
        tileGlow: { size: 1.25, colors: ['#953aff', '#6200ea', '#600dff'] },
        sandPuffs: { opacity: 0.55 },
        motes: { size: 1.05, colors: ['#8150ff', '#562cbf', '#c5bbff'] },
      },
    },
  },
  build(fx) { buildTiles(fx, false); },
  reduced(fx) { buildTiles(fx, true); },
});
