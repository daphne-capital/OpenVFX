import { clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { slideSkid } from '../../shapes/slide-dust.ts';

type Params = 'spray' | 'streakLength' | 'streakWidth' | 'slideSpeed' | 'puffSize' | 'lift' | 'grit' | 'stopPuff';

/** One second: a whole number of drawings at 15 fps (toon) and 12 fps (pixel); every particle life divides it. */
const PERIOD = 1;
/** Opening slide-in duration for the floor skid streak (attack is 0 so flat/pixel themes never dither frame 1). */
const OPEN = 0.14;
const RELEASE = 0.55;
/** Backward (-x) fan base direction. */
const BACK = Math.PI;

function make(fx: Fx<Params>, calm: boolean): void {
  const n = fx.intensity;
  const len = fx.p.streakLength;
  const wid = fx.p.streakWidth;
  const puffK = fx.p.puffSize;
  const lift = fx.p.lift;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;

  /** Live slide strength: follows handle.set('speed', v), falling back to the slideSpeed parameter. */
  const liveSpeed = (): number => Math.max(0, Math.min(1.5, fx.input('speed', fx.p.slideSpeed)));
  const speedNorm = (): number => clamp01(liveSpeed());

  // Scale stream particles by live `speed` so dust and grit visibly thin out and die away as the slide slows.
  const followSpeed = (p: Particle): void => {
    const spd = liveSpeed();
    const s = clamp01(spd * 1.15);
    if (spd <= 0.02 || p.r[3] > s) {
      p.alpha = 0;
      p.size = 0;
    } else {
      const k = Math.min(1.25, 0.35 + 0.65 * spd);
      p.size *= k;
      if (soft) p.alpha *= s;
    }
  };

  // Standing particles shrink cleanly on stop so flat/pixel themes leave no grey ghosts or checkerboards.
  const shrinkClose = { size: keys([0, 1], [0.34, 0]) };
  const dustAlpha = fade(0.08, 0.45);
  const dustGrow = keys([0, 0.42], [0.24, 1], [0.74, 1.28], [1, 0.45]);
  const puffBase = puffK * (soft ? 1.24 : pixel ? 0.88 : 0.96);
  const spraySpeed = Math.min(1.45, Math.max(0.42, fx.p.slideSpeed));

  // ---- 1. Pale feathered skid streak on the floor behind the sliding feet (ground space).
  // Opening copy grows cleanly from the heel with full alpha (zero checkerboard on frame 1 in pixel/toon), then hands off seamlessly to the loop.
  const skidSpec = {
    name: 'skid', space: 'ground' as const, pos: [-len * 0.5, 0] as const, size: [len * 0.62, wid * 0.95] as const,
    color: fx.recoloured('skid') ? 'secondary' as const : 'primary' as const,
    color2: fx.recoloured('skid') ? 'accent' as const : 'core' as const,
    color3: fx.recoloured('skid') ? 'primary' as const : 'secondary' as const,
    alpha: () => (soft ? 0.88 : 1) * (0.28 + 0.72 * speedNorm()),
    glow: soft ? 0.3 : 0,
  };
  fx.shape(slideSkid, {
    ...skidSpec, loop: false, dur: OPEN,
    alpha: (u) => u >= 1 - 1e-8 ? 0 : skidSpec.alpha(),
    p: { reach: ramp(0.3, 1, ease.outCubic), speed: liveSpeed, scroll: 0 },
  });
  fx.shape(slideSkid, {
    ...skidSpec, at: OPEN,
    p: { reach: 1, speed: liveSpeed, scroll: calm ? 0 : 3 },
    close: soft
      ? { alpha: keys([0, 1], [0.58, 0]), p: { reach: keys([0, 1], [0.6, 0.12]) } }
      : { size: keys([0, 1], [0.46, 0]) },
  });

  // ---- 2. Steady low dust plume fanning backward (-x) and gently upward from the sliding heels.
  const dustHot = fx.recoloured('dust') ? 'accent' : 'core';
  const dustRate = fx.p.spray * (calm ? 0.5 : 0.86) * n;
  fx.sprites({
    name: 'dust', sprite: 'puff', rate: dustRate, life: [0.34, 0.5],
    from: { shape: 'box', w: 0.28, h: 0.1, at: [-0.1, 0.08] },
    dir: BACK - 0.3 * lift, spread: 0.38,
    speed: [2.6 * spraySpeed, 4.4 * spraySpeed], drag: 1.4, gravity: 1.1,
    size: [0.17 * puffBase, 0.29 * puffBase], sizeOver: dustGrow, spin: [-2.4, 2.4],
    color: [dustHot, 'primary', 'secondary'], alpha: soft ? 0.76 : 1, alphaOver: dustAlpha,
    glow: soft ? 0.24 : 0, each: followSpeed, close: shrinkClose,
  });

  // Opening kick when the character drops into the slide.
  fx.sprites({
    name: 'dust', loop: false, sprite: 'puff', count: Math.max(5, Math.round(fx.p.spray * 0.3 * n)), emit: 0.08,
    life: [0.28, 0.42], from: { shape: 'box', w: 0.24, h: 0.08, at: [-0.04, 0.08] },
    dir: BACK - 0.34 * lift, spread: 0.48,
    speed: [2.7 * spraySpeed, 4.6 * spraySpeed], drag: 1.65, gravity: 1.2,
    size: [0.18 * puffBase, 0.29 * puffBase], sizeOver: dustGrow, spin: [-2.6, 2.6],
    color: [dustHot, 'primary', 'secondary'], alpha: soft ? 0.82 : 1, alphaOver: dustAlpha,
    glow: soft ? 0.28 : 0, each: followSpeed,
  });

  // ---- 3. Low ground-skimming friction streaks zipping back along the skid.
  const streakRate = fx.p.spray * (calm ? 0.24 : 0.46) * n;
  fx.sprites({
    name: 'streaks', sprite: 'spark', rate: streakRate, life: [0.15, 0.25],
    from: { shape: 'box', w: 0.3, h: 0.1, at: [-0.14, 0.06] },
    dir: BACK - 0.14 * lift, spread: 0.18,
    speed: [3.8 * spraySpeed, 6.2 * spraySpeed], drag: 1.9, gravity: 0.7,
    size: [0.042, 0.068], aspect: calm ? [1.8, 2.6] : [3.2, 5.2], sizeOver: fall(0.22),
    color: [fx.recoloured('streaks') ? 'secondary' : 'core', 'primary', 'accent'], alpha: soft ? 0.9 : 1, alphaOver: fade(0.06, 0.38),
    glow: soft ? 0.72 : 0.08, each: followSpeed, close: shrinkClose,
  });

  // ---- 4. Grit and pebbles flicking out above and behind the dust plume, arcing down under real gravity.
  const gritRate = fx.p.spray * 0.65 * fx.p.grit * n;
  if (!calm && gritRate > 0) {
    fx.sprites({
      name: 'grit', sprite: 'shard', rate: gritRate, life: [0.28, 0.5],
      from: { shape: 'box', w: 0.24, h: 0.08, at: [-0.08, 0.09] },
      dir: BACK - 0.62 * lift, spread: 0.44,
      speed: [3.2 * spraySpeed, 5.2 * spraySpeed], drag: 0.85, gravity: 10.5,
      size: soft ? [0.068, 0.11] : [0.056, 0.09], aspect: [1.15, 1.85], sizeOver: fall(0.32), spin: [-10, 10],
      color: ['core', 'primary', 'accent'], alpha: soft ? 0.96 : 1, alphaOver: fade(0.04, 0.3),
      glow: soft ? 0.5 : 0, each: followSpeed, close: shrinkClose,
    });
  }

  // ---- 5. Stopping finale: a crisp rising last puff of dust and grit where the slide halts.
  const stopAmt = fx.p.stopPuff;
  if (stopAmt > 0) {
    const stopCount = Math.max(5, Math.round(9 * stopAmt * Math.sqrt(n)));
    fx.sprites({
      name: 'dust', when: 'stop', sprite: 'puff', count: stopCount, emit: 0.06, life: [0.24, 0.36],
      from: { shape: 'box', w: 0.36, h: 0.14, at: [-0.12, 0.1] },
      dir: BACK - 0.65 * lift, spread: 1.0,
      speed: [1.2, 2.5], drag: 2.8, gravity: 0.9,
      size: [0.18 * puffBase * (0.7 + 0.3 * stopAmt), 0.3 * puffBase * (0.7 + 0.3 * stopAmt)],
      sizeOver: keys([0, 0.4], [0.22, 1], [0.74, 1.05], [1, 0]),
      spin: [-2.2, 2.2], color: ['core', 'primary', 'secondary'],
      alpha: soft ? 0.88 : 1, alphaOver: fade(0.06, 0.42), glow: soft ? 0.28 : 0,
    });
    if (!calm && fx.p.grit > 0) {
      fx.sprites({
        name: 'grit', when: 'stop', sprite: 'shard', count: Math.max(3, Math.round(6 * stopAmt * fx.p.grit * Math.sqrt(n))),
        emit: 0.04, life: [0.2, 0.32], from: { shape: 'box', w: 0.24, h: 0.08, at: [-0.04, 0.08] },
        dir: BACK - 0.66 * lift, spread: 0.72, speed: [2.0, 3.6], drag: 1.2, gravity: 9.5,
        size: soft ? [0.064, 0.1] : [0.055, 0.088], sizeOver: ramp(1, 0, ease.in), spin: [-9, 9],
        color: ['primary', 'secondary', 'accent'], alpha: soft ? 0.95 : 1, alphaOver: fade(0.04, 0.32),
        glow: soft ? 0.42 : 0,
      });
    }
  }

  // ---- Subtle warm friction light low at the heels for lit hosts.
  fx.light({
    name: 'light', pos: [-0.25, 0.15], color: 'primary',
    // Friction pulses with the three passing streaks in each loop.
    intensity: (u) => (0.48 + (calm ? 0.03 : 0.13) * Math.sin(6 * Math.PI * u)) * speedNorm(),
    radius: len * 1.1,
    close: { alpha: keys([0, 1], [0.58, 0]) },
  });

  // ---- Feel & sound.
  fx.feel({ shake: 0.035 * Math.min(1, fx.p.slideSpeed) });
  fx.sound('whoosh', { volume: 0.38, pitch: 1.15 });
  fx.sound('rain', { loop: true, volume: 0.3, pitch: 1.55 });
  fx.sound('pop', { when: 'stop', volume: 0.32, pitch: 0.82 });
}

export default defineEffect({
  id: 'footstep.slide-dust',
  title: 'Slide dust',
  category: 'footstep',
  use: 'A character slides or skids along the ground: place it at their feet facing their travel (+x), drive handle.set("speed", 0..1) as they slow, and stop() when they halt for a final dust puff.',
  find: {
    en: ['slide dust', 'skid', 'skid trail', 'slide kick', 'ground slide', 'heel skid', 'braking dust', 'slope slide'],
    zh: ['滑铲尘土', '急停扬尘', '刹车烟尘', '地面滑行', '脚底尘土', '滑行拖尾'],
  },
  events: ['slide'],
  timing: 'reactive',
  duration: PERIOD,
  attack: 0,
  release: RELEASE,
  extent: 1.75,
  center: [-0.95, 0.25],
  extentMax: 3.4,
  elemental: true,
  params: {
    spray: { default: 24, min: 6, max: 54, about: 'Dust puffs, friction streaks and grit bits kicked back per second.' },
    streakLength: { default: 1.85, min: 0.6, max: 3.4, about: 'Length of the pale feathered skid streak left on the floor behind the feet, in units.' },
    streakWidth: { default: 0.42, min: 0.16, max: 0.78, about: 'Width of the floor skid streak, in units.' },
    slideSpeed: { default: 1, min: 0.15, max: 1.5, about: 'Default slide strength from a slow scuff (0.15) to a hard skid (1.5); live handle.set("speed", v) overrides it.' },
    puffSize: { default: 1, min: 0.5, max: 1.8, about: 'Size of the kicked-up dust clouds.' },
    lift: { default: 1, min: 0.4, max: 1.8, about: 'How high the dust and grit fan upward off the floor.' },
    grit: { default: 1, min: 0, max: 2.5, about: 'Amount of sharp pebbles and dirt shards flicking out of the spray; 0 for pure dust.' },
    stopPuff: { default: 1, min: 0, max: 2.5, about: 'Size and fullness of the final dust puff when the slide stops; 0 for none.' },
  },
  variants: {
    snow: {
      about: 'A cold powder skid across snow: pale icy billows with a wide soft track and no grit.',
      colors: ['#e8f7ff', '#8cd4ff', '#ffffff'],
      params: { spray: 36, puffSize: 1.35, streakWidth: 0.58, grit: 0 },
      parts: { grit: { off: true } },
    },
    mud: {
      about: 'A wet muddy skid: heavy low-flying clods of grit and a thick warm track with no bright streaks.',
      colors: ['#a87442', '#5c3818', '#e0b379'],
      params: { spray: 18, grit: 2.2, lift: 0.7, streakWidth: 0.6, puffSize: 0.85 },
      parts: { streaks: { off: true } },
    },
    sand: {
      about: 'A dry desert slide: warm golden dust fanning wide and high behind a long feathered track.',
      colors: ['#f5c969', '#c48329', '#fff0b8'],
      params: { spray: 38, streakLength: 2.8, lift: 1.35, grit: 1.5 },
    },
    spark: {
      about: 'A high-speed power slide: blazing friction streaks and flying sparks over a thin seared track.',
      colors: ['#ff9c38', '#ff4724', '#fff299'], glow: 1.5,
      params: { streakWidth: 0.24, streakLength: 2.6, grit: 1.8, slideSpeed: 1.35, puffSize: 0.7 },
    },
    light: {
      about: 'A gentle heel scuff: sparse small puffs, a short narrow track and a quiet stop puff.',
      speed: 0.85,
      params: { spray: 10, streakLength: 0.9, streakWidth: 0.22, puffSize: 0.65, grit: 0.4, stopPuff: 0.5 },
    },
  },
  source: 'platformers/heel-skid-trail',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
