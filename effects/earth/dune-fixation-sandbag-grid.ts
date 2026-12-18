import { bump, clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { duneCheckerMesh, duneMeshRoll, duneSandbagRow } from '../../shapes/earth-dune-fixation-sandbag-grid.ts';

type Param =
  | 'rollSpeed'
  | 'panelSize'
  | 'meshTension'
  | 'stripLength'
  | 'stripWidth'
  | 'sandbagSize'
  | 'dust'
  | 'grains';

/** Total play duration in seconds (a clean multiple of 1/3 s for stepped themes). */
const DURATION = 1.5;
/** Pieces the unroll path is cut into for emitting sand puffs and kicked grains right at the roll contact line. */
const PIECES = 6;
/** Margin factor on the shape quad so the outer sandbags, ripple and glow never clip at the quad border. */
const QUAD_X = 1 / 0.9;
const QUAD_Y = 1 / 0.68;

/**
 * Dune fixation sandbag grid: a roll of woven straw mesh unspools across a bare dune crest, unfurling its checkerboard
 * panels one row at a time while sandbag rows pin each column flat and kick up sand puffs and grains.
 * `calm` is the reduced-motion version: a slower, smooth unfurl with soft settling dust and no camera shake or grain spray.
 */
function buildGrid(fx: Fx<Param>, calm: boolean): void {
  const { rollSpeed, panelSize, meshTension, stripLength, stripWidth, sandbagSize, dust, grains } = fx.p;
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const soft = fx.look.edge > 0.2;
  const chunk = Math.sqrt(fx.look.chunk);

  // How long the roll takes to travel from the left edge to the right edge of the strip.
  // Higher rollSpeed unspools earlier, leaving the full taut grid visible longer before settling into the sand.
  const baseRoll = calm ? 0.88 : 0.82;
  const rollDur = Math.min(1.06, Math.max(0.42, baseRoll / rollSpeed));
  const halfLen = stripLength * 0.5;
  const halfWid = stripWidth * 0.5;

  // Grid cell counts derived from strip dimensions and panelSize (bold, readable squares even in pixel art).
  const cols = Math.max(3, Math.min(7, Math.round(stripLength / (0.74 * panelSize))));
  const rows = Math.max(2, Math.min(4, Math.round(stripWidth / (0.58 * panelSize))));

  // Unroll progress 0..1 across the active strip lifetime, easing out cleanly as the roll seats the final row.
  const stripDur = 1.40;
  const rollFrac = clamp01(rollDur / stripDur);
  const progressAt = (u: number): number => {
    const t = clamp01(u / Math.max(rollFrac, 0.05));
    return calm ? ease.smooth(t) : ease.outCubic(t);
  };
  // End-of-effect sink into the dune sand: holds steady after unrolling, then tucks column-by-column cleanly away
  // before stripDur ends so flat and pixel themes never leave a grey ghost or stray bar on the last stepped frame.
  const sinkAt = (u: number): number => {
    const start = Math.max(rollFrac + 0.04, 0.68);
    if (u <= start) return 0;
    return ease.smooth(clamp01((u - start) / (0.95 - start)));
  };

  // Helper so a part given one colour of its own is not washed out toward white by 'core'.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const quadHalfW = halfLen * QUAD_X;
  const quadHalfH = halfWid * QUAD_Y;

  // 1. Woven checkerboard mesh strip lying on the dune surface.
  fx.shape(duneCheckerMesh, {
    name: 'checkerMesh',
    space: 'ground',
    dur: stripDur,
    size: [quadHalfW, quadHalfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.22 : 0,
    p: {
      progress: progressAt,
      cols,
      rows,
      tension: calm ? Math.min(meshTension, 0.7) : meshTension,
      sink: sinkAt,
      solid: flat ? 1 : 0,
      line: chunk,
    },
  });

  // 2. Pinned sandbag anchor rows dropping along the top and bottom borders as each column unfurls.
  fx.shape(duneSandbagRow, {
    name: 'sandbags',
    space: 'ground',
    dur: stripDur,
    size: [quadHalfW, quadHalfH],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    glow: soft ? 0.18 : 0,
    p: {
      progress: progressAt,
      cols,
      bagBulk: sandbagSize,
      sink: sinkAt,
      solid: flat ? 1 : 0,
    },
  });

  // 3. Taut tension seam ribbon riding the exact unfurl crease where the roll presses the mesh flat.
  const seamWidth = (0.07 + 0.08 * meshTension) * (flat ? chunk : 1);
  const rollXAt = (u: number): number => lerp(-halfLen, halfLen, calm ? ease.smooth(u) : ease.outCubic(u));
  fx.ribbon({
    name: 'tensionSeam',
    space: 'ground',
    dur: rollDur,
    path: (s, u) => {
      const y = lerp(-halfWid * 0.96, halfWid * 0.96, s);
      const bow = Math.sin(s * Math.PI) * (0.04 + 0.10 * meshTension) * (1 - 0.5 * u);
      return [rollXAt(u) - bow, y];
    },
    width: keys([0, seamWidth * 0.4], [0.12, seamWidth], [0.82, seamWidth * 0.75], [0.95, 0]),
    taper: (s) => 0.55 + 0.45 * Math.sin(s * Math.PI),
    color: own('tensionSeam') ? ['primary', 'secondary'] : ['accent', hot('tensionSeam'), 'accent'],
    alpha: flat ? 1 : fall(0.75),
    glow: soft ? 0.95 : 0.2,
    segments: 16,
  });

  // 4. Cylindrical roll of woven straw mesh unspooling along +x, rotating and thinning as its strip pays out.
  const rollBoxHalfW = 0.42 + 0.05 * stripLength;
  const rollBoxHalfH = halfWid * 1.22;
  const totalSpin = (stripLength / 0.34) * (calm ? 0.5 : 1);
  fx.shape(duneMeshRoll, {
    name: 'meshRoll',
    space: 'ground',
    dur: rollDur + 0.06,
    pos: (u) => {
      const t = clamp01((u * (rollDur + 0.06)) / rollDur);
      return [rollXAt(t), 0];
    },
    size: [rollBoxHalfW, rollBoxHalfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.28 : 0,
    p: {
      // Pops in quickly at start, thins gradually as straw pays out, then shrinks shut cleanly as the last row seats.
      radius: (u) => {
        if (u < 0.07) return lerp(0.22, 0.78, ease.out(u / 0.07));
        if (u < 0.84) return lerp(0.78, 0.40, (u - 0.07) / 0.77);
        return lerp(0.40, 0, ease.in(clamp01((u - 0.84) / 0.14)));
      },
      spin: (u) => totalSpin * (calm ? ease.smooth(u) : ease.outCubic(u)),
      tension: meshTension,
      solid: flat ? 1 : 0,
      line: chunk,
    },
  });

  // Subtle travelling light under the roll front, shared under the meshRoll part.
  fx.light({
    name: 'meshRoll',
    dur: rollDur,
    color: 'primary',
    intensity: keys([0, 0], [0.15, 1.1], [0.85, 0.8], [1, 0]),
    radius: 2.2 + 0.4 * stripWidth,
  });

  // Staggered pieces along the roll's travel so dust puffs, grains and pin glints emit right behind the moving roll.
  const share = (total: number, i: number): number =>
    Math.round((total * (i + 1)) / PIECES) - Math.round((total * i) / PIECES);

  // Time when the roll passes normalized travel fraction s (inverse of outCubic / smooth).
  const timeAt = (s: number): number => {
    const c = clamp01(s);
    const inv = calm ? c : 1 - Math.cbrt(1 - c);
    return rollDur * inv;
  };

  // 5. Sand dust puffs kicked up along the dune as the roll presses each panel down.
  const dustTotal = calm ? Math.round(dust * 0.45) : Math.round(dust);
  if (dustTotal >= 1) {
    const puffLifeMax = calm ? 0.34 : 0.46;
    const puffScale = 1 / Math.sqrt(fx.look.chunk);
    for (let i = 0; i < PIECES; i += 1) {
      const count = share(dustTotal, i);
      if (count > 0) {
        const s0 = i / PIECES;
        const s1 = (i + 1) / PIECES;
        const at = timeAt(s0);
        const emit = Math.max(0.02, timeAt(s1) - at);
        const maxLife = Math.max(0.15, Math.min(puffLifeMax, stripDur - at - emit - 0.04));
        fx.sprites({
          name: 'sandPuffs',
          sprite: 'puff',
          count: count * n,
          at,
          emit,
          life: [maxLife * 0.62, maxLife],
          from: { shape: 'line', from: [lerp(-halfLen, halfLen, s0), -halfWid * 0.78], to: [lerp(-halfLen, halfLen, s1), halfWid * 0.78] },
          dir: Math.PI * 0.68,
          spread: 1.85,
          speed: calm ? [0.35, 0.85] : [0.85, 2.05],
          drag: 3.1,
          gravity: calm ? 0.9 : 2.1,
          size: pix ? [0.14 * puffScale, 0.23 * puffScale] : [0.18 * puffScale, 0.30 * puffScale],
          sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.75, 0.7], [1, 0]) : keys([0, 0.45], [0.25, 1.2], [1, 0]),
          rot: [0, 6.28],
          spin: [-1.4, 1.4],
          color: ['primary', 'secondary'],
          alpha: flat ? 0.92 : 0.76,
          alphaOver: pix ? undefined : fade(0.15, 0.45),
          glow: soft ? 0.25 : 0,
        });
      }
    }
  }

  // 6. Kicked sand grains and straw flecks flung up from under the rolling mesh and falling back with real gravity.
  const grainTotal = calm ? Math.round(grains * 0.35) : Math.round(grains);
  if (grainTotal >= 1) {
    const grainLifeMax = calm ? 0.30 : 0.50;
    for (let i = 0; i < PIECES; i += 1) {
      const count = share(grainTotal, i);
      if (count > 0) {
        const s0 = i / PIECES;
        const s1 = (i + 1) / PIECES;
        const at = timeAt(s0);
        const emit = Math.max(0.02, timeAt(s1) - at);
        const maxLife = Math.max(0.16, Math.min(grainLifeMax, stripDur - at - emit - 0.04));
        fx.sprites({
          name: 'sandGrains',
          sprite: 'shard',
          count: count * n,
          at,
          emit,
          life: [maxLife * 0.6, maxLife],
          from: { shape: 'line', from: [lerp(-halfLen, halfLen, s0), -halfWid * 0.72], to: [lerp(-halfLen, halfLen, s1), halfWid * 0.72] },
          dir: Math.PI * 0.56,
          spread: 1.55,
          speed: calm ? [0.8, 1.7] : [2.1, 4.3],
          drag: 1.4,
          gravity: calm ? 5.0 : 10.5,
          size: pix ? [0.05, 0.08] : [0.06, 0.105],
          aspect: pix ? [1, 1.15] : [1.3, 2.3],
          sizeOver: keys([0, 0.6], [0.15, 1], [0.78, 0.85], [1, 0]),
          rot: 'velocity',
          spin: [-6, 6],
          color: ['accent', 'primary', 'secondary'],
          alphaOver: pix ? undefined : fall(0.65),
          glow: soft ? 0.45 : 0,
        });
      }
    }
  }

  // 7. Crisp pin-lock glints popping at the anchored grid corners as each column seats taut into the dune.
  const glintCount = Math.max(4, Math.min(18, Math.round(cols * (1.2 + 0.5 * meshTension))));
  for (let i = 0; i < PIECES; i += 1) {
    const count = share(glintCount, i);
    if (count > 0) {
      const s0 = i / PIECES;
      const s1 = (i + 1) / PIECES;
      const at = timeAt(s0) + 0.05;
      const emit = Math.max(0.02, timeAt(s1) - timeAt(s0));
      const maxLife = Math.max(0.14, Math.min(0.32, stripDur - at - emit - 0.05));
      const gs = (0.85 + 0.3 * meshTension) * (soft ? 1.4 : 1);
      fx.sprites({
        name: 'pinGlints',
        sprite: 'flare',
        count: count * n,
        at,
        emit,
        life: [maxLife * 0.65, maxLife],
        from: {
          shape: 'box',
          w: Math.max(0.2, stripLength / PIECES),
          h: stripWidth * 0.9,
          at: [lerp(-halfLen, halfLen, (s0 + s1) * 0.5), 0],
        },
        speed: [0.1, 0.35],
        drag: 3,
        size: [0.065 * gs, 0.11 * gs],
        sizeOver: keys([0, 0.25], [0.25, 1], [0.7, 0.8], [1, 0]),
        color: own('pinGlints') ? ['primary', 'secondary'] : [hot('pinGlints'), 'accent'],
        alphaOver: pix ? undefined : bump(0.35),
        glow: soft ? 0.9 : 0.2,
      });
    }
  }

  if (!calm) {
    fx.feel({ at: rollDur * 0.85, shake: 0.14 });
  }
  fx.sound('sweep', { at: 0, pitch: 0.72 + 0.22 * rollSpeed, volume: 0.85 });
  fx.sound('heavy', { at: rollDur * 0.32, pitch: 0.85, volume: 0.55 });
  fx.sound('heavy', { at: rollDur * 0.78, pitch: 0.78, volume: 0.7 });
}

export default defineEffect({
  id: 'earth.dune-fixation-sandbag-grid',
  title: 'Dune fixation sandbag grid',
  category: 'earth',
  kind: 'peel',
  objects: ['checkerMesh', 'sandbags', 'meshRoll'],
  use: 'A roll of woven straw mesh unspools across a bare dune crest, unfurling checkerboard squares and pinning each row flat with sandbags.',
  find: {
    en: [
      'dune fixation', 'sandbag grid', 'straw checkerboard', 'mesh unroll', 'sand barrier',
      'desert fortification', 'woven grid', 'dune stabilization', 'sandbag row',
    ],
    zh: ['治沙草方格', '沙袋网格', '草格展开', '固沙网格', '沙丘防风格', '沙袋固定'],
  },
  events: ['spawn', 'land.heavy'],
  timing: 'once',
  duration: DURATION,
  extent: 2.5,
  // At stripLength 4.8 (half 2.4) + quad margin & kicked grains (~1.1), everything stays inside 3.6 units.
  extentMax: 3.6,
  elemental: true,
  params: {
    rollSpeed: {
      default: 1,
      min: 0.55,
      max: 1.8,
      about: 'How fast the straw mesh roll unspools across the dune: 0.55 a slow heavy unroll, 1.8 a rapid snap.',
    },
    panelSize: {
      default: 1,
      min: 0.62,
      max: 1.65,
      about: 'Size of each checkerboard mesh square: 0.62 fine tight cells, 1.65 wide coarse panels.',
    },
    meshTension: {
      default: 0.65,
      min: 0.1,
      max: 1.5,
      about: 'How taut the woven mesh pulls as it unrolls: 0.1 slack undulating weave, 1.5 crisp stretched strands and press ripple.',
    },
    stripLength: {
      default: 3.8,
      min: 2.6,
      max: 4.8,
      about: 'Length of the unrolled checkerboard strip along the dune, in units.',
    },
    stripWidth: {
      default: 1.75,
      min: 1.2,
      max: 2.3,
      about: 'Width of the mesh strip across the dune, in units.',
    },
    sandbagSize: {
      default: 1,
      min: 0.5,
      max: 1.7,
      about: 'Bulk of the sandbag anchors pinning the grid borders: 0.5 slim bolsters, 1.7 heavy plump bags.',
    },
    dust: {
      default: 18,
      min: 0,
      max: 42,
      about: 'Sand dust puffs kicked up beneath the advancing roll; 0 for none.',
    },
    grains: {
      default: 26,
      min: 0,
      max: 60,
      about: 'Loose sand grains and straw flecks flung up and falling back with gravity; 0 for none.',
    },
  },
  variants: {
    goldenStraw: {
      about: 'Warm sunlit straw mesh and ochre sandbags unrolling across dry desert sand with dense dust.',
      colors: ['#eab84d', '#9e6228', '#fff0a6', '#fffbe6'],
      params: { dust: 32, grains: 42, panelSize: 1.15 },
    },
    mossReinforced: {
      about: 'Bio-stabilised green reed lattice pinned by bulky dark-earth sandbags under high tension.',
      colors: ['#5bc95b', '#346e3c', '#d5f774', '#f2ffe0'],
      params: { panelSize: 0.72, sandbagSize: 1.4, meshTension: 1.25 },
    },
    rapidBarrier: {
      about: 'A fast, wide emergency fortification strip slapped down with heavy sandbags and light dust.',
      speed: 1.3,
      params: { rollSpeed: 1.65, stripLength: 4.5, stripWidth: 1.95, sandbagSize: 1.45, dust: 6 },
    },
    floatingStemGrid: {
      about: 'A loose grid of woven green stems with straw ties hangs unsupported in soft ripples.',
      colors: ['#84ad45', '#386a49', '#e5b855', '#fffcd3'],
      speed: 0.78,
      params: { meshTension: 0.1, stripLength: 3.5, stripWidth: 2.3, panelSize: 0.9, rollSpeed: 1.25, dust: 0, grains: 0 },
      parts: { meshRoll: { off: true }, sandbags: { off: true }, tensionSeam: { off: true }, pinGlints: { off: true } },
    },
    fineLattice: {
      about: 'A compact, tightly woven synthetic blue-and-gold mesh strip laid cleanly with no sand puffs.',
      colors: ['#52c4ff', '#285ca6', '#ffe066'],
      params: { panelSize: 0.65, stripLength: 2.7, meshTension: 1.35, dust: 0 },
      parts: { sandPuffs: { off: true } },
    },
  },
  source: 'dune-fixation-sandbag-grid/checker-mesh-unroll-strip',
  build(fx) {
    buildGrid(fx, false);
  },
  reduced(fx) {
    buildGrid(fx, true);
  },
});
