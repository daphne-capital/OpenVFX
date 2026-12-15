import { clamp01, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, disc, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { sextantGauge } from '../../shapes/ui-health-bar-drain-lag.ts';

type Param =
  | 'barWidth'
  | 'barHeight'
  | 'lagSeconds'
  | 'dropSpan'
  | 'ghostStrength'
  | 'arcLift'
  | 'ticks'
  | 'sparks';

// Two seconds: exact whole number of frames at 15 fps (toon: 30) and 12 fps (pixel: 24), so stepped themes never stutter.
const PERIOD = 2;
const OPEN = 0.22;
const RELEASE = 0.5;
const UP = Math.PI / 2;

/**
 * Smooth periodic drain-lag curve over `u` in 0..1 with `0` at both ends (`u = 0` and `u = 1`) so the loop closes
 * seamlessly with zero jump at period boundaries:
 * - 0 .. 0.14: crisp opening separation to full `dropSpan` (the fill drops!)
 * - 0.14 .. holdEnd: the pale copper ghost sliver hesitates at the old level (`lagSeconds`)
 * - holdEnd .. 0.94: slides smoothly down to meet the live fill level
 * - 0.94 .. 1.0: rests flush at 0 so the next cycle joins seamlessly.
 */
function ghostFraction(u: number, lagShare: number): number {
  const dropEnd = 0.14;
  const holdEnd = Math.min(0.76, dropEnd + lagShare * 0.72);
  const settleEnd = 0.94;
  if (u < dropEnd) return ease.outCubic(u / dropEnd);
  if (u < holdEnd) return 1 - 0.06 * ((u - dropEnd) / Math.max(holdEnd - dropEnd, 0.01));
  if (u < settleEnd) {
    const t = (u - holdEnd) / Math.max(settleEnd - holdEnd, 0.01);
    return 0.94 * (1 - ease.inOut(t));
  }
  return 0;
}

/** Smooth close curve over release (0..1): holds crisp briefly, then shrinks/thins cleanly to 0 before the end. */
function closeScale(e: number): number {
  if (e < 0.12) return 1 + 0.04 * ease.out(e / 0.12);
  return 1.04 * (1 - ease.in(Math.min(1, (e - 0.12) / 0.52)));
}

/**
 * Shared builder for normal and reduced-motion plays.
 * Reads live reactive inputs `health` (0..1, default 0.44) and `lag` (0..1, optional override) via `fx.input`.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const W = fx.p.barWidth * k;
  const H = fx.p.barHeight * k;
  const quadW = W * 1.15;
  const quadH = H * 1.65;
  const aspect = quadW / Math.max(quadH, 0.05);
  const lagShare = fx.p.lagSeconds;
  const dropSpan = fx.p.dropSpan;
  const ghostStr = fx.p.ghostStrength;
  const arcLift = fx.p.arcLift * k;
  const ticks = Math.round(fx.p.ticks);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Live reactive fill level (0..1) and ghost sliver trailing level (0..1).
  const liveFill = (): number => clamp01(fx.input('health', 0.44));
  const ghostAt = (u: number): number => {
    const f = liveFill();
    const explicitLag = fx.input('lag', -1);
    if (explicitLag >= 0) {
      return Math.max(f, clamp01(explicitLag));
    }
    const span = Math.min(dropSpan, 0.95 - f);
    return f + span * ghostFraction(u, lagShare);
  };

  // Convert normalised bar x (0..1) to world X along the rail's inner span (`[-0.88 * quadW, +0.88 * quadW]`).
  const innerHalfW = quadW * 0.88;
  const worldX = (normX: number): number => (normX * 2 - 1) * innerHalfW;

  // ---- 1. Opening snap-in: the brass sextant bar grows cleanly into place, handing off seamlessly to the loop at OPEN.
  const gaugeParams = {
    ticks,
    sliver: ghostStr,
    bevel: flat ? 0.16 * Math.sqrt(chunk) : 0.14,
    aspect,
    bloom: soft ? 1.0 : 0,
  };
  fx.shape(sextantGauge, {
    name: 'gaugeBar',
    loop: false,
    dur: OPEN,
    size: [quadW, quadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.5 : 0.05,
    alpha: flat ? 1 : keys([0, 0.62], [0.45, 1], [1, 1]),
    p: {
      ...gaugeParams,
      fill: liveFill,
      ghost: liveFill,
      open: (u) => (flat ? 0.32 + 0.68 * ease.outBack(u) : 0.55 + 0.45 * ease.outCubic(u)),
    },
  });

  // Standing reactive brass sextant gauge bar, repeating seamlessly every 2 s and closing cleanly over release.
  fx.shape(sextantGauge, {
    name: 'gaugeBar',
    at: OPEN,
    size: [quadW, quadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.52 : 0.05,
    p: {
      ...gaugeParams,
      fill: liveFill,
      ghost: ghostAt,
      open: 1,
    },
    close: flat
      ? {
        size: (e) => (closeScale(e) < 0.25 ? 0 : closeScale(e)),
        p: { open: (e) => Math.max(0, 1 - ease.in(Math.min(1, e / 0.58))) },
      }
      : {
        size: closeScale,
        alpha: keys([0, 1], [0.64, 0]),
      },
  });

  // ---- 2. Sextant afterimage arc: an asymmetric luminous wake sweeping from the hesitating ghost edge
  // smoothly down into the live fill tip, like the afterimage of a brass sextant arm swung too quickly.
  const ribbonW = (0.1 + 0.05 * ghostStr) * (flat ? Math.sqrt(chunk) : 1) * k;
  fx.ribbon({
    name: 'sextantArc',
    at: OPEN,
    segments: 22,
    path: (s, u) => {
      const fX = worldX(liveFill());
      const gX = worldX(ghostAt(u));
      const span = Math.max(0, gX - fX);
      const x = fX + s * span;
      // Asymmetric sextant sweep cresting near the swinging ghost arm (s ~ 0.65) and swooping down into the live tip.
      const skew = 0.42 + 0.85 * s;
      const arch = Math.sin(s * Math.PI) * skew * arcLift * Math.min(1, span / Math.max(innerHalfW * 0.42, 0.2));
      return [x, H * 0.58 + arch];
    },
    width: (u) => {
      const g = ghostAt(u) - liveFill();
      if (g < 0.015) return 0;
      const strength = Math.min(1, g / Math.max(dropSpan * 0.45, 0.06));
      return ribbonW * strength;
    },
    taper: (s) => 0.14 + 0.86 * Math.sin(s * Math.PI),
    color: ['accent', 'core', 'accent'],
    alpha: 1,
    glow: soft ? 0.88 : 0.2,
    close: { size: keys([0, 1], [0.42, 0]), alpha: keys([0, 1], [0.42, 1], [0.45, 0]) },
  });

  // ---- 3. Index needle pip: crisp glowing sextant pointer riding the sliding ghost trailing edge.
  const pipSize = (0.14 + 0.06 * ghostStr) * k;
  fx.shape(disc, {
    name: 'indexNeedle',
    at: OPEN,
    pos: (u) => [worldX(ghostAt(u)), 0],
    size: (u) => {
      const g = ghostAt(u) - liveFill();
      const s = Math.min(1, g / Math.max(dropSpan * 0.35, 0.05));
      return pipSize * (0.45 + 0.65 * s);
    },
    color: 'accent',
    color2: 'core',
    glow: soft ? 0.92 : 0.22,
    alpha: 1,
    p: { radius: 0.72, bloom: soft ? 1.1 : 0 },
    close: { size: keys([0, 1], [0.42, 0]) },
  });

  fx.light({
    name: 'indexNeedle',
    at: OPEN,
    color: 'accent',
    radius: W * 1.8,
    intensity: (u) => 0.55 + 0.75 * ghostFraction(u, lagShare),
    close: { alpha: keys([0, 1], [0.6, 0]) },
  });

  // ---- 4. Drop flash: crisp cut pulse right at the live-fill separation point at the start of each drop cycle.
  const flashSize = (H * 1.45 + 0.16) * k;
  if (flat) {
    fx.shape(solidRing, {
      name: 'dropFlash',
      at: OPEN,
      pos: () => [worldX(liveFill()), 0],
      size: flashSize,
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: {
        radius: (u) => 0.2 + 0.72 * ease.outCubic(Math.min(1, u / 0.24)),
        width: keys([0, 0], [0.02, 0.18 * chunk], [0.1, 0.13 * chunk], [0.24, 0], [1, 0]),
      },
      close: { size: keys([0, 1], [0.3, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'dropFlash',
      at: OPEN,
      pos: () => [worldX(liveFill()), 0],
      size: flashSize * 1.18,
      color: 'accent',
      color2: 'core',
      glow: 0.9,
      alpha: keys([0, 0], [0.04, calm ? 0.55 : 0.92], [0.26, 0], [1, 0]),
      p: {
        radius: (u) => (0.2 + 0.74 * ease.outCubic(Math.min(1, u / 0.26))) / 1.18,
        width: (u) => (0.16 - 0.13 * Math.min(1, u / 0.26)) / 1.18,
        bloom: 0.9,
      },
      close: { size: keys([0, 1], [0.3, 0]) },
    });
  }

  // Opening notch burst on play start.
  if (!calm) {
    fx.shape(burst, {
      name: 'dropFlash',
      loop: false,
      dur: 0.2,
      pos: [worldX(liveFill()), 0],
      size: flat
        ? keys([0, 0.3 * flashSize], [0.35, 0.9 * flashSize], [0.92, 0], [1, 0])
        : ramp(0.25 * flashSize, 0.95 * flashSize, ease.outExpo),
      color: 'accent',
      color2: 'core',
      alpha: flat ? 1 : keys([0, 0.9], [0.35, 0.8], [1, 0]),
      glow: soft ? 0.9 : 0.2,
      p: { spikes: 6, sharp: 2.1, inner: 0.24, jitter: 0.2 },
    });
  }

  // ---- 5. Drain sparks: fine copper filings shedding off the lagging sliver and falling under real gravity.
  // Max life 1.0 s divides PERIOD (2 s) cleanly so the stream closes seamlessly.
  const shrinkOut = { size: keys([0, 1], [0.32, 0]) };
  if (fx.p.sparks >= 1) {
    fx.sprites({
      name: 'drainSparks',
      sprite: 'spark',
      rate: fx.p.sparks * n,
      life: [0.45, 1.0],
      from: { shape: 'box', w: innerHalfW * 1.1, h: H * 0.7, at: [innerHalfW * 0.1, 0] },
      dir: -UP,
      spread: 1.4,
      speed: calm ? [0.25, 0.65] : [0.55, 1.45],
      drag: 1.8,
      gravity: 3.2,
      size: [0.05, 0.088],
      aspect: calm ? [1.8, 2.6] : [2.4, 3.8],
      sizeOver: pix
        ? keys([0, 0.5], [0.15, 1], [0.72, 0.85], [1, 0])
        : keys([0, 0.4], [0.15, 1], [0.76, 0.75], [1, 0]),
      alphaOver: pix ? undefined : fade(0.08, 0.35),
      color: ['core', 'accent', 'secondary'],
      glow: soft ? 0.88 : 0.2,
      close: shrinkOut,
    });
  }

  // ---- 6. Gauge motes: fine warm motes drifting upward off the recessed gauge rail under real buoyancy.
  // Max life 1.0 s divides PERIOD (2 s) cleanly so the stream closes seamlessly.
  fx.sprites({
    name: 'gaugeMotes',
    sprite: 'mote',
    rate: (calm ? 6 : 12) * n,
    life: [0.5, 1.0],
    from: { shape: 'box', w: innerHalfW * 1.65, h: H * 0.6 },
    dir: UP,
    spread: 0.7,
    speed: calm ? [0.18, 0.45] : [0.32, 0.85],
    drag: 1.5,
    gravity: -1.35,
    wobble: { amp: calm ? 0.02 : 0.07, freq: 1.4 },
    size: [0.055, 0.095],
    sizeOver: pix
      ? keys([0, 0.45], [0.18, 1], [0.72, 0.85], [1, 0])
      : keys([0, 0.35], [0.18, 1], [0.76, 0.8], [1, 0]),
    alphaOver: pix ? undefined : fade(0.1, 0.35),
    color: ['secondary', 'secondary', 'primary'],
    glow: soft ? 0.78 : 0.15,
    close: shrinkOut,
  });

  // ---- Ending when stopped: brief settling lift of motes finishing right with the closing rail (no lone dots after).
  fx.sprites({
    name: 'gaugeMotes',
    when: 'stop',
    sprite: 'mote',
    count: (calm ? 5 : 10) * n,
    emit: 0.05,
    life: [0.12, 0.2],
    from: { shape: 'box', w: innerHalfW * 1.1, h: H * 0.45 },
    dir: UP,
    spread: 1.0,
    speed: [0.8, 1.8],
    drag: 2.5,
    gravity: -1.2,
    size: [0.05, 0.085],
    sizeOver: keys([0, 1], [0.7, 0.9], [1, 0]),
    alphaOver: pix ? undefined : fade(0.05, 0),
    color: ['core', 'accent', 'secondary'],
    glow: soft ? 0.8 : 0.15,
  });

  // ---- Feel and sound: mechanical instrument click/whoosh on start and clean lock-in pop on stop.
  fx.feel(calm ? { hitstop: 20 } : { shake: 0.1, zoom: 0.01 });
  fx.sound('charge', { loop: true, volume: 0.35, pitch: 1.15 });
  fx.sound('sweep', { volume: 0.55, pitch: 1.08 });
  fx.sound('pop', { when: 'stop', volume: 0.48, pitch: 0.92 });
}

export default defineEffect({
  id: 'ui.health-bar-drain-lag',
  title: 'Health Bar Drain Lag',
  category: 'ui',
  use: 'A graduated brass-sextant health gauge whose pale lagging ghost sliver hesitates at the old health level before sweeping smoothly down in an arc into the rail. Drive live fill with handle.set("health", 0..1) and stop when healing or steady.',
  find: {
    en: ['health bar drain', 'damage lag', 'ghost sliver', 'hp bar', 'delayed drain', 'sextant gauge', 'vitality bar', 'bleed bar'],
    zh: ['血条延迟扣除', '血量残影', '扣血缓冲条', '生命值缓降', '血条反馈', '六分仪血条'],
  },
  events: ['player.lowhealth', 'debuff.bleed', 'debuff.poison'],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.7,
  center: [0, 0.05],
  // At barWidth 3, barHeight 0.65, arcLift 1.1 and sparks/motes drifting outward, reach stays within ~4.3 units.
  extentMax: 4.5,
  elemental: true,
  source: 'health-bar-drain-lag/brass-sextant-ghost-sliver',
  params: {
    barWidth: {
      default: 2.0,
      min: 1.1,
      max: 3.0,
      about: 'Half-width of the health gauge rail in units; 2 fits a prominent hero or boss health bar.',
    },
    barHeight: {
      default: 0.38,
      min: 0.22,
      max: 0.65,
      about: 'Half-height thickness of the graduated gauge rail in units.',
    },
    lagSeconds: {
      default: 0.35,
      min: 0.1,
      max: 0.65,
      about: 'Share of the drain cycle the ghost sliver hesitates at the old fill level before sweeping down.',
    },
    dropSpan: {
      default: 0.34,
      min: 0.14,
      max: 0.58,
      about: 'Width of the lagging ghost sliver as a share of the bar when no live lag input is supplied.',
    },
    ghostStrength: {
      default: 1.0,
      min: 0.35,
      max: 1.6,
      about: 'Prominence and glow weight of the copper ghost sliver, sweeping arc and trailing index pip.',
    },
    arcLift: {
      default: 0.55,
      min: 0.2,
      max: 1.1,
      about: 'Height of the sweeping sextant afterimage arc rising above the draining bar, in units.',
    },
    ticks: {
      default: 10,
      min: 4,
      max: 18,
      about: 'Number of graduated brass sextant scale ticks etched along the gauge rail; rounded to a whole number.',
    },
    sparks: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Fine filings and sparks shed per second from the sliding ghost edge; 0 for none.',
    },
  },
  variants: {
    copperSextant: {
      about: 'An antique brass-and-copper navigator gauge: sixteen fine vernier ticks, long hesitation and a high sweeping arc.',
      colors: ['#d48a3b', '#523420', '#ffe0a3', '#fff8e6'],
      params: { ticks: 16, lagSeconds: 0.48, arcLift: 0.78, ghostStrength: 1.25 },
    },
    bossVital: {
      about: 'A massive crimson-gold boss bar: wide thick rail, deep damage drop span, fierce falling sparks and heavier jolt.',
      colors: ['#e63946', '#4a1826', '#ffd166', '#fff7e0'],
      shake: 1.8,
      params: { barWidth: 2.65, barHeight: 0.52, dropSpan: 0.52, sparks: 28, ghostStrength: 1.4 },
    },
    cryoShield: {
      about: 'A sleek cyan-indigo energy shield drain: compact bar, snappy short hesitation, tall arc and no falling sparks.',
      colors: ['#38d9ff', '#243578', '#b8f5ff', '#ffffff'],
      speed: 1.25,
      params: { barWidth: 1.5, lagSeconds: 0.16, arcLift: 0.85, sparks: 0 },
      parts: { drainSparks: { off: true } },
    },
    toxicDrain: {
      about: 'A poisoned emerald bleed bar: slow creeping drain, thick glowing sliver and rising fumes without a sweeping arc.',
      colors: ['#63e639', '#1e5226', '#d8ff59', '#f5ffd9'],
      speed: 0.75,
      params: { lagSeconds: 0.55, ghostStrength: 1.45, dropSpan: 0.42 },
      parts: { sextantArc: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
