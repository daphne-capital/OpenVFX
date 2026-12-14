import { clamp01, defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { blockFlips, blockGrid, blockTiles } from '../../shapes/block-dissolve.ts';

type Param = 'blocks' | 'hold' | 'closing' | 'pop' | 'sweep' | 'flip' | 'bevel' | 'tint';

const EXTENT = 4;
/** Half the screen height in effect units at default framing (extent with an 8% margin), so `UNIT` scales tile size. */
const UNITS = EXTENT * 1.08;
/** Clean margins at start and end so the transition draws zero pixels at age 0 and just before it ends, even sped up. */
const START_PAD = 0.005;
const END_PAD = 0.01;
const ACTIVE_SPAN = 1 - START_PAD - END_PAD;

/**
 * Shared builder for full-motion and reduced-motion (`calm`).
 * Covers the screen block by block in a scattered seeded order, holds full cover across `[a, b]` with `'covered'` at
 * the midpoint, then reveals the new scene block by block in an independent seeded order.
 */
function transition(fx: Fx<Param>, calm: boolean): void {
  const { blocks, hold, closing, pop, sweep, flip, bevel, tint } = fx.p;
  const a = (1 - hold) * closing;
  const b = a + hold;
  const seed = fx.rand.next();
  const px = fx.look.theme.pixel;
  const recol = fx.recoloured('blocks') ? 1 : 0;

  /** Normalised timeline inside the clean active window, 0..1. */
  const timeline = (u: number): number => clamp01((u - START_PAD) / ACTIVE_SPAN);

  /** Gentle S-curve so blocks pop briskly from the start and settle smoothly without bunching in the middle. */
  const pace = (x: number): number => 0.68 * x + 0.32 * ease.inOut(x);

  /** Progress 0..1 of the current phase (or calm fade opacity 0..1 when reduced). */
  const prog = (u: number): number => {
    const t = timeline(u);
    if (calm) {
      if (t <= 0 || t >= 1) return 0;
      if (t < a) return ease.inOut(t / a);
      if (t <= b) return 1;
      return ease.inOut(1 - (t - b) / (1 - b));
    }
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    if (t < a) return pace(t / a);
    if (t <= b) return 1;
    return pace((t - b) / (1 - b));
  };

  /** +1 covering/holding, -1 revealing, 0 calm reduced-motion fade. */
  const phase = (u: number): number => {
    if (calm) return 0;
    return timeline(u) > b ? -1 : 1;
  };

  const coverAt = fx.duration * (START_PAD + ACTIVE_SPAN * a);
  const coveredAt = fx.duration * (START_PAD + ACTIVE_SPAN * ((a + b) * 0.5));
  const revealAt = fx.duration * (START_PAD + ACTIVE_SPAN * b);

  const shared = { prog, phase, rows: blocks, pop, sweep, flip, units: UNITS, px, seed };

  fx.post(blockTiles, {
    name: 'blocks',
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    p: { ...shared, tint, recol },
  });

  if (!calm) {
    // Cover and reveal flip waves are separate timed flash layers under the shared `flips` part so the run-time
    // flash limiter counts both bright waves accurately if transitions are triggered rapidly back-to-back.
    const coverSpan = ACTIVE_SPAN * a;
    const revealSpan = ACTIVE_SPAN * (1 - b);
    const coverU = START_PAD + coverSpan;
    const revealU = START_PAD + ACTIVE_SPAN * b;
    const coverProg = (u: number): number => {
      const t = clamp01((u * coverU - START_PAD) / coverSpan);
      return t <= 0 ? 0 : t >= 1 ? 1 : pace(t);
    };
    const revealProg = (u: number): number => {
      const t = clamp01((u * (1 - revealU)) / revealSpan);
      return t <= 0 ? 0 : t >= 1 ? 1 : pace(t);
    };
    fx.post(blockFlips, {
      name: 'flips',
      flash: true,
      at: 0,
      dur: coverAt,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      p: { ...shared, prog: coverProg, phase: 1 },
    });
    fx.post(blockFlips, {
      name: 'flips',
      flash: true,
      at: revealAt,
      dur: fx.duration - revealAt,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      p: { ...shared, prog: revealProg, phase: -1 },
    });
  }

  fx.post(blockGrid, {
    name: 'grid',
    color: 'accent',
    color2: 'secondary',
    color3: 'primary',
    alpha: bevel > 0.001 ? 1 : 0,
    p: { ...shared, bevel },
  });

  fx.signal('covered', coveredAt);
  fx.feel({ at: coverAt, shake: 0.05, zoom: 0.014 });
  fx.sound('sweep', { volume: 0.65, pitch: 0.92 });
  fx.sound('pop', { at: coverAt * 0.45, volume: 0.5, pitch: 1.05 });
  fx.sound('sweep', { at: revealAt, volume: 0.6, pitch: 1.25 });
  fx.sound('pop', { at: revealAt + (fx.duration - revealAt) * 0.3, volume: 0.45, pitch: 1.32 });
}

export default defineEffect({
  id: 'transition.block-dissolve',
  title: 'Pixel dissolve',
  category: 'transition',
  use: 'Change scene or level with a retro tile wipe: square blocks pop in to cover the screen, the game swaps scenes on the "covered" signal, and the blocks clear in a new order.',
  find: {
    en: ['pixel dissolve', 'block dissolve', 'checkerboard transition', 'tile wipe', 'retro transition', 'mosaic transition', 'scene change'],
    zh: ['像素溶解', '方块转场', '棋盘格转场', '复古转场', '马赛克转场', '场景切换'],
  },
  events: ['scene.change', 'level.complete', 'level.start'],
  timing: 'transition',
  duration: 1.2,
  extent: EXTENT,
  params: {
    blocks: { default: 10, min: 4, max: 24, about: 'Number of square blocks spanning the screen height: 4 for oversized chunky tiles, 24 for fine mosaic grains.' },
    hold: { default: 0.18, min: 0.05, max: 0.55, about: 'Share of the transition spent holding full cover while the game swaps scenes.' },
    closing: { default: 0.5, min: 0.2, max: 0.8, about: 'Share of the moving time spent covering rather than revealing: low snaps shut and clears slowly, high covers slowly and pops open.' },
    pop: { default: 0.26, min: 0.06, max: 0.55, about: 'How long each block takes to scale and flip into place, as a share of the dissolve phase: low snaps on abruptly, high animates many blocks at once.' },
    sweep: { default: 0.25, min: 0, max: 1, about: 'How strongly blocks sweep diagonally across the screen instead of scattering at random: 0 is pure scattered noise, 1 is a diagonal checkerboard wave.' },
    flip: { default: 0.45, min: 0, max: 1, about: 'How much each block squashes horizontally like a flipping card as it pops on: 0 is a plain square scale-in, 1 is a crisp card flip.' },
    bevel: { default: 0.1, min: 0, max: 0.28, about: 'Thickness of the retro bevel border drawn along settled blocks, as a share of each block: 0 for none.' },
    tint: { default: 0.26, min: 0, max: 1, about: 'How much the dark tiles take on the theme\'s colours in the default palette: 0 is plain dark ink, 1 is full theme checkerboard. A recolour colours the tiles outright.' },
  },
  variants: {
    retro: {
      about: 'Chunky 8-bit arcade dissolve: oversized dark tiles with hairline borders that snap in abruptly with no flip.',
      params: { blocks: 6, pop: 0.09, flip: 0, bevel: 0.07, tint: 0.14, sweep: 0 },
    },
    wave: {
      about: 'A sweeping diagonal checkerboard curtain of vibrant cyan and violet tiles that rolls cleanly across the screen.',
      colors: ['#18c8ff', '#5c2dff', '#ff4fd8'],
      params: { blocks: 12, sweep: 1, flip: 0.85, pop: 0.35, bevel: 0.2 },
    },
    mosaic: {
      about: 'Fine mosaic dissolve: dense small tiles with crisp golden borders that scatter slowly across the screen.',
      colors: ['#1c2340', '#38467a', '#ffd24a'],
      speed: 0.75,
      params: { blocks: 20, pop: 0.42, bevel: 0.24, sweep: 0.1, hold: 0.25 },
    },
    quick: {
      about: 'A brisk room-change dissolve at nearly double speed with chunky blocks, a short hold and snappy flips.',
      speed: 1.8,
      params: { blocks: 8, hold: 0.1, pop: 0.18, flip: 0.7 },
    },
    whiteout: {
      about: 'A bright dissolve to white in ivory tiles and warm gold highlights, for dream shifts or teleportation.',
      colors: ['#ffffff', '#e6e8f4', '#ffca4a'],
      params: { blocks: 11, sweep: 0.45, pop: 0.32, bevel: 0.16 },
    },
  },
  source: 'transitions/dither-fade',
  build(fx) {
    transition(fx, false);
  },
  reduced(fx) {
    transition(fx, true);
  },
});
