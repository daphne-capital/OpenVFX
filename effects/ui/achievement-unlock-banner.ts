import { bump, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { unlockBadge, unlockGlint, unlockPlaque } from '../../shapes/ui-achievement-unlock-banner.ts';

type Params =
  | 'slideDistance'
  | 'overshootDepth'
  | 'entrySpeed'
  | 'plaqueWidth'
  | 'badgeScale'
  | 'glintWidth'
  | 'tickCount'
  | 'sparkleCount';

// Snappy 1.55 s unlock toast: brisk edge slide with overshoot, glint & confetti celebration, clean hold, smooth exit.
const DURATION = 1.55;
// Plaque full height in units: gives a bold ~2.7:1 achievement banner that reads clearly even at 96px.
const PLAQUE_H = 1.08;
// Quad padding factor matching unlockPlaque's 0.72 vertical box half-height so halos and outlines stay well inside the quad.
const QUAD_PAD_Y = 1 / 0.72;

/**
 * Horizontal plaque displacement over absolute effect time t (seconds):
 * slides in rapidly from +slideDistance, overshoots past 0 to -overshootDepth, rebounds gently, then rests at 0.
 */
function slideX(t: number, settleT: number, dist: number, overshoot: number, calm: boolean): number {
  if (calm) return 0;
  if (t <= 0) return dist;
  if (t >= settleT) return 0;
  const p = t / settleT;
  const arrival = dist * (1 - ease.outCubic(Math.min(1, p / 0.5)));
  let bounce = 0;
  if (p > 0.26 && overshoot > 0) {
    const q = (p - 0.26) / 0.74;
    bounce = -overshoot * Math.sin(q * Math.PI * 2) * (1 - q) * (1 - q) * 1.65;
  }
  return arrival + bounce;
}

/** Shared builder for both normal and reduced-motion (`calm`) plays so the two stay in lockstep. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const solidFlag = flat ? 1 : 0;
  const lightBg = fx.look.backdrop === 'light';

  const dist = fx.p.slideDistance;
  const overshoot = fx.p.overshootDepth;
  const speed = fx.p.entrySpeed;
  const fullW = fx.p.plaqueWidth;
  const halfW = fullW * 0.5;
  const halfH = PLAQUE_H * 0.5;
  const quadW = halfW + 0.28 * (halfH * QUAD_PAD_Y);
  const quadH = halfH * QUAD_PAD_Y;
  const asp = quadW / quadH;

  // Timing milestones driven by entrySpeed so faster entries land, ring and glint earlier.
  const settleT = Math.min(0.56, Math.max(0.18, 0.35 / speed));
  const landT = settleT * 0.52;
  const glintAt = settleT * 0.82;
  const glintDur = 0.42;
  // Banner finishes cleanly before DURATION so 12 fps pixel theme ends completely empty with zero pop.
  const bannerDur = 1.44;
  const exitStartU = 0.73;

  // Sculpted badge seated on the left of the plaque; shift nameplate start when badgeScale grows so bars never collide.
  const badgeLocalX = -halfW + 0.6;
  const badgeR = 0.52 * fx.p.badgeScale;
  const badgeQuad = badgeR / 0.72;
  const badgeUvX = (badgeLocalX + Math.max(0, badgeR - 0.52) * 0.85) / quadW;

  // Smooth exit: soft themes fade out cleanly while gently rising; flat themes collapse crisply in scale at full
  // alpha (snapping to 0 cleanly before becoming a tiny pixel dot) with the badge staying locked inside the plaque.
  const plaquePos = (u: number): [number, number] => {
    const t = u * bannerDur;
    const x = slideX(t, settleT, dist, overshoot, calm);
    const lift = !calm && !flat && u > exitStartU ? 0.16 * ease.in((u - exitStartU) / (1 - exitStartU)) : 0;
    return [x, lift];
  };
  const exitScaleX = (u: number): number => {
    if (flat && u > exitStartU) {
      const e = (u - exitStartU) / (1 - exitStartU);
      const s = 1 - ease.in(e);
      return s < 0.36 ? 0 : 0.45 + 0.55 * s;
    }
    if (calm && u < 0.1) return 0.86 + 0.14 * ease.outCubic(u / 0.1);
    return 1;
  };
  const plaqueSizeX = (u: number): number => quadW * exitScaleX(u);
  const plaqueSizeY = (u: number): number => {
    if (flat && u > exitStartU) {
      const e = (u - exitStartU) / (1 - exitStartU);
      const s = 1 - ease.in(e);
      return s < 0.36 ? 0 : quadH * s;
    }
    if (!flat && u > exitStartU) {
      const e = (u - exitStartU) / (1 - exitStartU);
      return quadH * (1 - 0.16 * ease.in(e));
    }
    if (u < 0.07) return quadH * (0.8 + 0.2 * ease.outCubic(u / 0.07));
    return quadH;
  };
  // Enter quickly so frame 1 already shows the sliding plaque clearly on soft themes too.
  const plaqueAlpha = flat ? 1 : keys([0, 0.32], [0.045, 1], [exitStartU, 1], [1, 0]);
  const rimPulse = (u: number): number => {
    const t = u * bannerDur;
    const d1 = Math.abs(t - landT);
    const d2 = Math.abs(t - (glintAt + glintDur * 0.34));
    return Math.max(Math.max(0, 1 - d1 / 0.14), Math.max(0, 1 - d2 / 0.17) * 0.85);
  };

  // ---- 1. Lacquered unlock plaque (primary frame + title bar, secondary recessed lacquer, accent pinstripe + sub-bar)
  fx.shape(unlockPlaque, {
    name: 'plaque',
    at: 0,
    dur: bannerDur,
    pos: plaquePos,
    size: [plaqueSizeX, plaqueSizeY],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.32 : 0,
    alpha: plaqueAlpha,
    p: {
      bevel: 0.14,
      border: 0.09,
      badgeX: badgeUvX,
      gloss: 0.72,
      solid: solidFlag,
      pulse: rimPulse,
    },
  });

  // ---- 2. Sculpted achievement badge emblem (primary rim, core 5-point star, accent enamel interior)
  const badgePos = (u: number): [number, number] => {
    const [px, py] = plaquePos(u);
    const sx = exitScaleX(u);
    return [px + badgeLocalX * (sx > 0 ? sx : 1), py];
  };
  const badgeSize = (u: number): number => {
    const t = u * bannerDur;
    let pop = 1;
    if (!calm) {
      if (t < landT * 0.65) {
        pop = 0.66 + 0.34 * ease.out(t / Math.max(0.05, landT * 0.65));
      } else if (t < landT + 0.22) {
        const p = (t - landT * 0.65) / Math.max(0.12, landT * 0.35 + 0.22);
        pop = 0.92 + 0.08 * ease.outBack(Math.min(1, p)) + 0.12 * bump(0.35)(Math.min(1, p));
      }
    } else if (u < 0.12) {
      pop = 0.84 + 0.16 * ease.outCubic(u / 0.12);
    }
    if (flat && u > exitStartU) {
      const e = (u - exitStartU) / (1 - exitStartU);
      const s = 1 - ease.in(e);
      return s < 0.36 ? 0 : badgeQuad * pop * s;
    }
    if (!flat && u > exitStartU) {
      const e = (u - exitStartU) / (1 - exitStartU);
      return badgeQuad * pop * (1 - 0.12 * ease.in(e));
    }
    return badgeQuad * pop;
  };
  const badgeFlash = (u: number): number => {
    const t = u * bannerDur;
    const hitT = glintAt + glintDur * 0.22;
    const dt = Math.abs(t - hitT);
    return dt < 0.14 ? ease.out(1 - dt / 0.14) : 0;
  };
  fx.shape(unlockBadge, {
    name: 'badge',
    at: 0,
    dur: bannerDur,
    pos: badgePos,
    size: badgeSize,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 0.38 : 0,
    alpha: plaqueAlpha,
    p: {
      radius: 0.72,
      rim: 0.13,
      star: 0.4,
      gloss: 0.62,
      solid: solidFlag,
      flash: badgeFlash,
    },
  });

  // ---- 3. Crisp badge unlock ring popping outward as the plaque locks into place
  const ringPos = (u: number): [number, number] => {
    const t = landT + u * 0.32;
    return [slideX(t, settleT, dist, overshoot, calm) + badgeLocalX, 0];
  };
  if (flat) {
    fx.shape(solidRing, {
      name: 'unlockRing',
      at: landT,
      dur: 0.3,
      pos: ringPos,
      size: badgeR * 2.0,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0,
      p: {
        radius: ramp(0.32, 0.92, ease.outCubic),
        width: keys([0, 0.2], [0.62, 0.12], [0.92, 0.04], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'unlockRing',
      at: landT,
      dur: 0.32,
      pos: ringPos,
      size: badgeR * 2.1,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0.68,
      alpha: keys([0, 0.75], [0.22, 0.78], [1, 0]),
      p: {
        radius: ramp(0.34, 0.92, ease.outCubic),
        width: ramp(0.11, 0.025, ease.out),
        bloom: 0.65,
      },
    });
  }

  // ---- 4. Diagonal metallic glint sweeping across badge emblem and lacquered plaque
  const glintSpan = asp + 0.85;
  const glintPos = (u: number): [number, number] => {
    const t = glintAt + u * glintDur;
    return [slideX(t, settleT, dist, overshoot, calm), 0];
  };
  fx.shape(unlockGlint, {
    name: 'glint',
    at: glintAt,
    dur: glintDur,
    pos: glintPos,
    size: [quadW, quadH],
    color: 'core',
    color2: 'accent',
    color3: 'primary',
    glow: soft ? 0.85 : 0,
    alpha: flat ? 1 : fade(0.08, 0.12),
    p: {
      bevel: 0.14,
      pos: ramp(-glintSpan, glintSpan, ease.inOut),
      width: fx.p.glintWidth,
      tilt: 0.56,
      solid: solidFlag,
    },
  });

  // ---- 5. Celebratory paper ticks shed cleanly from the plaque's upper corners, tumbling downward under real gravity
  const totalTicks = fx.p.tickCount * k * (calm ? 0.5 : 1) * (pix ? 0.72 : 1);
  const tickAt = settleT * 0.74;
  const tickSizeOver = flat
    ? keys([0, 0.35], [0.14, 1], [0.74, 0.85], [0.9, 0.45], [0.901, 0])
    : keys([0, 0.3], [0.14, 1], [0.75, 0.9], [1, 0.2]);
  const tickAlpha = flat ? fade(0, 0) : fade(0.04, 0.26);
  const tickGravity = calm ? 1.8 : 3.9;

  const leftTicks = totalTicks * 0.52;
  const rightTicks = totalTicks * 0.48;
  const leftColors: readonly Role[] = lightBg ? ['primary', 'accent', 'secondary'] : ['core', 'primary', 'accent'];
  const rightColors: readonly Role[] = lightBg ? ['accent', 'primary', 'secondary'] : ['core', 'accent', 'primary'];

  const emitCornerTicks = (
    count: number,
    atX: number,
    dir: number,
    color: readonly Role[],
  ): void => {
    fx.sprites({
      name: 'ticks',
      at: tickAt,
      sprite: 'shard',
      count,
      emit: 0.12,
      life: [0.48, 0.76],
      from: { shape: 'box', w: halfW * 0.52, h: 0.14, at: [atX, halfH * 0.92] },
      dir,
      spread: calm ? 0.65 : 1.05,
      speed: calm ? [1.0, 1.9] : pix ? [2.4, 3.9] : [2.2, 3.8],
      gravity: tickGravity,
      drag: 1.65,
      size: pix ? [0.055, 0.085] : [0.08, 0.128],
      aspect: [1.45, 2.2],
      sizeOver: tickSizeOver,
      rot: [0, Math.PI],
      spin: calm ? [-2, 2] : [-7.5, 7.5],
      wobble: { amp: calm ? 0.04 : 0.11, freq: 3.1 },
      color,
      alphaOver: tickAlpha,
      glow: soft ? 0.72 : 0,
    });
  };
  emitCornerTicks(leftTicks, -halfW * 0.56, Math.PI * 0.64, leftColors);
  emitCornerTicks(rightTicks, halfW * 0.56, Math.PI * 0.36, rightColors);

  // ---- 6. Twinkling celebratory sparkles popping around the badge emblem as the metallic glint flashes across it
  const sparkCount = fx.p.sparkleCount * k * (calm ? 0.5 : 1) * (pix ? 0.75 : 1);
  const sparkSizeOver = flat
    ? keys([0, 0.2], [0.28, 1], [0.72, 0.55], [0.721, 0])
    : bump(0.28);
  fx.sprites({
    name: 'sparkles',
    at: glintAt + 0.05,
    sprite: 'flare',
    count: sparkCount,
    emit: 0.14,
    life: [0.32, 0.54],
    from: { shape: 'ring', r: badgeR * 0.88, at: [badgeLocalX, 0] },
    speed: calm ? [0.45, 0.95] : [1.0, 2.2],
    drag: 3.1,
    gravity: -0.75,
    size: pix ? [0.08, 0.13] : [0.115, 0.21],
    sizeOver: sparkSizeOver,
    rot: pix ? 0 : [0, 1.5],
    spin: pix ? 0 : [-2.5, 2.5],
    color: lightBg ? ['accent', 'primary', 'secondary'] : ['core', 'accent', 'primary'],
    alphaOver: flat ? fade(0, 0) : fade(0.06, 0.35),
    glow: soft ? 0.92 : 0,
  });

  // ---- 7. Celebratory point light pulsing on the badge emblem
  fx.light({
    name: 'light',
    at: 0,
    dur: bannerDur,
    pos: [badgeLocalX, 0],
    color: 'primary',
    intensity: keys([0, 0.25], [landT / bannerDur, 1.35], [(glintAt + 0.14) / bannerDur, 1.55], [exitStartU, 0.7], [1, 0]),
    radius: fullW * 1.4,
  });

  // Subtle tactile pop feel when the plaque settles into place.
  fx.feel({ at: landT, shake: 0.08, zoom: 0.018 });

  // Layered celebratory audio: edge slide whoosh, badge lock chime, metallic glint sparkle.
  fx.sound('whoosh', { at: 0, volume: 0.5, pitch: 1.18 });
  fx.sound('coin', { at: landT, volume: 0.85, pitch: 1.04 });
  fx.sound('sparkle', { at: glintAt + 0.05, volume: 0.7, pitch: 1.12 });
}

export default defineEffect({
  id: 'ui.achievement-unlock-banner',
  title: 'Achievement Unlock Banner',
  category: 'ui',
  use: 'An achievement or milestone is unlocked: play near a screen corner or top bar to slide in a lacquered unlock plaque with a glinting badge emblem and celebratory paper ticks.',
  find: {
    en: [
      'achievement unlock banner',
      'achievement toast',
      'unlock plaque',
      'trophy popup',
      'badge unlock',
      'milestone banner',
      'lacquered plaque',
      'ui reward',
    ],
    zh: ['成就解锁横幅', '成就弹窗', '奖杯解锁', '徽章横幅', '漆面铭牌', '里程碑提示'],
  },
  events: ['achievement', 'reward.big', 'level.complete'],
  timing: 'once',
  duration: DURATION,
  extent: 3.1,
  // At plaqueWidth 3.7, slideDistance 2.2, overshootDepth 0.65, badgeScale 1.55, the plaque quad enters from right edge ~4.45
  // and corner paper ticks fan out to ~4.2 units.
  extentMax: 4.85,
  source: 'achievement-unlock-banner/lacquered-plaque-edge-slide',
  params: {
    slideDistance: {
      default: 1.2,
      min: 0.3,
      max: 2.2,
      about: 'How far from the right the lacquered plaque slides in before resting, in units.',
    },
    overshootDepth: {
      default: 0.26,
      min: 0,
      max: 0.65,
      about: 'How far past center the plaque overshoots on its elastic bounce; 0 settles cleanly with no bounce.',
    },
    entrySpeed: {
      default: 1,
      min: 0.5,
      max: 1.8,
      about: 'How fast the plaque slides in and settles; higher values snap in earlier and hold longer.',
    },
    plaqueWidth: {
      default: 2.9,
      min: 1.7,
      max: 3.7,
      about: 'Full width of the lacquered unlock plaque, in units.',
    },
    badgeScale: {
      default: 1,
      min: 0.55,
      max: 1.55,
      about: 'Scale of the sculpted badge emblem and its unlock ring on the left side of the plaque.',
    },
    glintWidth: {
      default: 0.28,
      min: 0.1,
      max: 0.55,
      about: 'Width of the diagonal metallic glint band sweeping across the badge and plaque.',
    },
    tickCount: {
      default: 18,
      min: 0,
      max: 44,
      about: 'Celebratory paper ticks shed from the plaque corners; 0 for none.',
    },
    sparkleCount: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Twinkling sparkles popping around the badge emblem as the glint crosses it; 0 for none.',
    },
  },
  variants: {
    platinum: {
      about: 'A rare platinum-tier banner: icy silver-cyan lacquer, an oversized emblem, wide glint and dense confetti.',
      colors: ['#d8f4ff', '#264b78', '#6ce8ff'],
      params: { plaqueWidth: 3.3, badgeScale: 1.32, glintWidth: 0.44, tickCount: 34, sparkleCount: 18 },
      volume: 1.2,
    },
    compact: {
      about: 'A sleek, quick notification banner: narrower plaque, fast snap entry and light ticks for frequent unlocks.',
      speed: 1.35,
      params: { plaqueWidth: 1.9, slideDistance: 0.7, overshootDepth: 0.14, entrySpeed: 1.45, tickCount: 8, sparkleCount: 5 },
      volume: 0.75,
    },
    emerald: {
      about: 'A lush emerald-and-gold lacquer plaque with a deep elastic bounce and no expanding badge ring.',
      colors: ['#ffd95a', '#125e46', '#4ef09c'],
      params: { overshootDepth: 0.52, slideDistance: 1.7, badgeScale: 1.15, glintWidth: 0.36 },
      parts: { unlockRing: { off: true } },
    },
    crimson: {
      about: 'A dramatic crimson boss-clear banner: heavy deliberate entry, large gilded crest and fiery confetti shower.',
      colors: ['#ff943d', '#6e1024', '#ff3b5c'],
      speed: 0.82,
      params: { plaqueWidth: 3.2, slideDistance: 1.8, entrySpeed: 0.7, badgeScale: 1.35, tickCount: 30 },
      sounds: { coin: 'heavy', sparkle: 'rise' },
    },
    minimal: {
      about: 'A quiet, crisp interface toast with zero bounce and no confetti ticks, leaving only the plaque, badge and glint.',
      params: { overshootDepth: 0, tickCount: 0, sparkleCount: 0, slideDistance: 0.65 },
      parts: { unlockRing: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
