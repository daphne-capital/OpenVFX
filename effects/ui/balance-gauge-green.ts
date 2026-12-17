import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import {
  balanceGaugeFill,
  balanceGaugeHousing,
  balanceLockRing,
  balancePointer,
} from '../../shapes/ui-balance-gauge-green.ts';

type Params =
  | 'gaugeWidth'
  | 'gaugeHeight'
  | 'sweetZone'
  | 'startTilt'
  | 'swayCycles'
  | 'ticks'
  | 'lockGlow'
  | 'sparks';

// One-shot balance confirmation: gauge pops in off-balance, needle rocks into center, turns green & locks, then clears.
const DUR = 1.35;
const LOCK_START = 0.38;
const LOCK_FULL = 0.50;

/** Shared builder for normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.gaugeWidth;
  const H = fx.p.gaugeHeight;
  const zone = fx.p.sweetZone;
  const tilt = fx.p.startTilt;
  const cycles = fx.p.swayCycles;
  const ticks = Math.round(fx.p.ticks);
  const lockGlow = fx.p.lockGlow;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Per-seed starting side (left or right) and slight tilt jitter so every seed feels alive yet centers cleanly.
  const side = fx.rand.next() < 0.5 ? -1 : 1;
  const tiltJit = clamp01(tilt + (fx.rand.next() - 0.5) * 0.14);
  const startPos = side * Math.max(0.24, Math.min(0.92, tiltJit));

  // Isotropic square quad sized to fit both gaugeWidth and gaugeHeight with safe UV margin for bezel, fulcrum & glow.
  const quad = Math.max(W * 0.7, H * 1.65);
  const barW = (W * 0.5) / quad;
  const barH = (H * 0.5) / quad;

  // Normalized balance needle position (-1..+1): starts far off-center, rocks decisively across center, then locks dead-center at u = 0.42.
  const holdStartU = 0.08;
  const settleU = 0.42;
  const needleNorm = (u: number): number => {
    if (u <= holdStartU) return startPos;
    if (u >= settleU) return 0;
    const t = clamp01((u - holdStartU) / (settleU - holdStartU));
    if (calm) {
      return startPos * (1 - ease.outCubic(t));
    }
    const env = Math.pow(1 - t, 0.72) * (1 - ease.in(clamp01((t - 0.74) / 0.26)));
    return startPos * Math.cos(t * cycles * Math.PI * 2.0) * env;
  };

  // Green lock-on wave progress: 0 while rocking off-center, sweeps 0 -> 1 cleanly as the needle settles in the sweet spot.
  const lockWave = (u: number): number => {
    if (u <= LOCK_START) return 0;
    return ease.outCubic(clamp01((u - LOCK_START) / (LOCK_FULL - LOCK_START)));
  };

  // Clean intro/outro scale envelope: pops in briskly by u = 0.07, holds through green confirmation, shrinks to 0 by u = 0.90 (no ghosts).
  const bodyScale = (u: number): number => {
    if (u < 0.07) return 0.28 + 0.72 * ease.outBack(u / 0.07);
    if (u < 0.76) return 1;
    const v = 1 - ease.in(clamp01((u - 0.76) / 0.14));
    return v < (flat ? 0.18 : 0.02) ? 0 : v;
  };
  const bodyAlpha = (u: number): number => (bodyScale(u) > 0 ? 1 : 0);

  // Subtle celebratory scale pop right when the gauge turns green.
  const lockPop = (u: number): number => {
    if (calm || u < LOCK_START || u > 0.64) return 1;
    const d = (u - 0.45) / 0.07;
    return 1 + 0.075 * Math.min(1.4, lockGlow) * Math.exp(-d * d);
  };

  // ---- 1. Horizontal balance gauge housing (`gaugeFrame`, listed in `objects`) ----
  fx.shape(balanceGaugeHousing, {
    name: 'gaugeFrame',
    size: (u) => quad * bodyScale(u) * lockPop(u),
    color: 'secondary',
    color2: 'accent',
    color3: 'good',
    glow: soft ? 0.18 * Math.min(1.5, lockGlow) : 0,
    alpha: bodyAlpha,
    p: {
      barW,
      barH,
      zone,
      ticks,
      locked: lockWave,
      glow: lockGlow,
    },
  });

  // ---- 2. Illuminating balance fill bar sweeping from amber into green (`gaugeFill`) ----
  fx.shape(balanceGaugeFill, {
    name: 'gaugeFill',
    size: (u) => quad * bodyScale(u) * lockPop(u),
    color: 'good',
    color2: 'accent',
    color3: 'gold',
    glow: soft ? 0.26 * Math.min(1.4, lockGlow) : 0.06,
    alpha: bodyAlpha,
    p: {
      barW: barW * 0.93,
      barH: barH * 0.76,
      zone,
      pos: needleNorm,
      locked: lockWave,
      glow: lockGlow,
    },
  });

  // ---- 3. Luminous sweep trail behind the rocking balance indicator (`sweepTrail`) ----
  const trackHalfW = W * 0.46;
  const trailW = H * (0.34 + 0.1 * Math.min(1.4, lockGlow)) * (flat ? 1.12 : 1);
  const trailFade = (u: number): number => {
    if (u < 0.04) return ease.out(u / 0.04);
    if (u < 0.42) return 1;
    const v = 1 - ease.in(clamp01((u - 0.42) / 0.12));
    return v < (flat ? 0.16 : 0.02) ? 0 : v;
  };
  fx.ribbon({
    name: 'sweepTrail',
    path: (s, u) => {
      const sc = bodyScale(u);
      const uTail = Math.max(0, u - (calm ? 0.08 : 0.1));
      const xHead = needleNorm(u) * trackHalfW * sc;
      const xTail = needleNorm(uTail) * trackHalfW * sc;
      return [xTail + (xHead - xTail) * s, 0];
    },
    width: (u) => trailW * trailFade(u),
    taper: (s) => Math.sin(s * Math.PI * 0.92) ** 0.65,
    color: ['accent', 'good', 'core'],
    alpha: (u) => (trailFade(u) > 0 ? 1 : 0),
    glow: soft ? 0.56 : 0.14,
    segments: 16,
  });

  // ---- 4. Sliding vertical equilibrium pointer (`balanceNeedle`) ----
  const pointerQuad = H * 1.18;
  const pointerPos = (u: number): Vec2 => [needleNorm(u) * trackHalfW * bodyScale(u) * lockPop(u), 0];
  fx.shape(balancePointer, {
    name: 'balanceNeedle',
    pos: pointerPos,
    size: (u) => pointerQuad * bodyScale(u) * (1 + 0.18 * Math.exp(-Math.pow((u - 0.44) / 0.07, 2))),
    color: 'good',
    color2: 'accent',
    color3: 'core',
    glow: soft ? 0.34 : 0.1,
    alpha: bodyAlpha,
    p: {
      height: 0.7,
      width: 0.27 * (flat ? 1.14 : 1),
      locked: lockWave,
      glow: lockGlow,
    },
  });

  // ---- 5. Green lock-on confirmation shockwave ring & center light (`lockPulse`) ----
  const pulseQuad = quad * (1.04 + 0.1 * Math.min(1.8, lockGlow));
  const pulseScale = (u: number): number => {
    if (u < LOCK_START || u > 0.78) return 0;
    return bodyScale(u);
  };
  fx.shape(balanceLockRing, {
    name: 'lockPulse',
    size: (u) => pulseQuad * pulseScale(u),
    color: 'good',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 0.38 * Math.min(1.4, lockGlow) : 0.12,
    alpha: (u) => (pulseScale(u) > 0 ? 1 : 0),
    p: {
      barW: barW * 0.76,
      barH: barH * 0.88,
      expand: (u) => 0.26 * (0.65 + 0.35 * lockGlow) * ease.outCubic(clamp01((u - LOCK_START) / 0.34)),
      width: keys(
        [0, 0],
        [LOCK_START, 0],
        [LOCK_START + 0.04, 0.056 * (0.75 + 0.25 * lockGlow)],
        [0.64, 0.02],
        [0.72, 0],
        [1, 0],
      ),
      star: keys(
        [0, 0],
        [LOCK_START + 0.01, 0],
        [LOCK_START + 0.07, (0.20 + 0.06 * lockGlow) * (0.8 + 0.55 * zone)],
        [0.6, 0.06],
        [0.68, 0],
        [1, 0],
      ),
    },
  });

  fx.light({
    name: 'lockPulse',
    dur: DUR * 0.88,
    color: 'good',
    intensity: keys([0, 0.15], [LOCK_START, 0.3 * lockGlow], [0.46, 1.3 * lockGlow], [0.85, 0.15], [1, 0]),
    radius: W * 1.35,
  });

  // ---- 6. Celebratory green confirmation sparks & buoyant motes (`sweetSparks`) ----
  const sparkCount = fx.p.sparks * fx.intensity;
  const sparkSizeOver = pix
    ? keys([0, 0.45], [0.16, 1], [0.7, 0.76], [1, 0])
    : keys([0, 0.34], [0.16, 1], [1, 0.08]);
  const sparkAlphaOver = pix ? undefined : fade(0.08, 0.34);

  if (sparkCount > 0) {
    // Crisp sparks bursting cleanly above the top bezel of the green gauge with real downward gravity.
    fx.sprites({
      name: 'sweetSparks',
      at: DUR * 0.4,
      sprite: 'spark',
      count: Math.max(3, sparkCount * 0.55),
      emit: 0.09,
      life: [0.22, 0.34],
      from: { shape: 'line', from: [-W * 0.42, H * 0.78], to: [W * 0.42, H * 0.78] },
      dir: Math.PI / 2,
      spread: 1.25,
      speed: calm ? [0.7, 1.25] : [1.25, 2.25],
      gravity: 2.3,
      drag: 2.0,
      size: [0.046 * Math.sqrt(chunk), 0.074 * Math.sqrt(chunk)],
      aspect: [2.0, 3.3],
      rot: 'velocity',
      sizeOver: sparkSizeOver,
      alphaOver: sparkAlphaOver,
      color: ['core', 'good', 'accent'],
      glow: soft ? 0.78 : 0.16,
    });

    // Buoyant confirmation motes rising cleanly above the green sweet spot.
    fx.sprites({
      name: 'sweetSparks',
      at: DUR * 0.42,
      sprite: 'mote',
      count: Math.max(3, sparkCount * 0.45),
      emit: 0.12,
      life: [0.24, 0.38],
      from: { shape: 'line', from: [-W * (0.24 + 0.35 * zone), H * 0.68], to: [W * (0.24 + 0.35 * zone), H * 0.68] },
      dir: Math.PI / 2,
      spread: 1.05,
      speed: calm ? [0.45, 0.85] : [0.7, 1.35],
      gravity: -1.65,
      drag: 1.75,
      size: [0.048 * Math.sqrt(chunk), 0.08 * Math.sqrt(chunk)],
      sizeOver: sparkSizeOver,
      alphaOver: sparkAlphaOver,
      wobble: { amp: calm ? 0.02 : 0.08, freq: 1.3 },
      color: ['good', 'secondary', 'accent'],
      glow: soft ? 0.68 : 0.12,
    });
  }

  // ---- Sound & camera feel ----
  if (!calm) {
    fx.feel({ at: DUR * 0.41, shake: 0.04, zoom: 0.015 });
  }
  fx.sound('whoosh', { at: 0.04, pitch: 1.25, volume: 0.35 });
  fx.sound('coin', { at: DUR * 0.41, pitch: 1.25, volume: 0.55 });
  fx.sound('sparkle', { at: DUR * 0.43, pitch: 1.12, volume: 0.4 });
}

export default defineEffect({
  id: 'ui.balance-gauge-green',
  title: 'Balance Gauge Turns Green',
  category: 'ui',
  use: 'A horizontal balance meter rocks from off-center into its center sweet spot, sweeping vibrant green with a lock-on ring and sparkles; place over a character, HUD bar or equilibrium minigame.',
  find: {
    en: [
      'balance gauge turns green',
      'balance meter green',
      'equilibrium gauge',
      'balance bar lock',
      'green sweet spot',
      'trim meter',
      'poise gauge',
      'stability bar',
      'center lock gauge',
    ],
    zh: ['平衡条变绿', '平衡仪表变绿', '平衡槽锁定', '绿色平衡区', '稳定条', '居中成功', '平衡指示器'],
  },
  events: ['ui.confirm', 'ui.ready', 'checkpoint'],
  timing: 'once',
  duration: DUR,
  extent: 1.95,
  extentMax: 3.1,
  elemental: true,
  kind: 'hud',
  objects: ['gaugeFrame'],
  params: {
    gaugeWidth: {
      default: 2.5,
      min: 1.4,
      max: 3.3,
      about: 'Total width of the horizontal balance gauge bar in units.',
    },
    gaugeHeight: {
      default: 0.62,
      min: 0.34,
      max: 0.84,
      about: 'Height of the balance gauge housing and illuminated meter track in units.',
    },
    sweetZone: {
      default: 0.28,
      min: 0.14,
      max: 0.5,
      about: 'Fraction of the gauge width marked as the center green equilibrium sweet spot.',
    },
    startTilt: {
      default: 0.74,
      min: 0.25,
      max: 0.92,
      about: 'How far off-center the indicator needle starts before rocking back into balance.',
    },
    swayCycles: {
      default: 1.35,
      min: 0.4,
      max: 2.4,
      about: 'Damped oscillation cycles of the needle before locking dead-center: 0.4 smooth glide, 2.4 lively rock.',
    },
    ticks: {
      default: 10,
      min: 4,
      max: 18,
      about: 'Number of graduated division tick marks along the balance gauge; rounded to a whole number.',
    },
    lockGlow: {
      default: 1.0,
      min: 0.25,
      max: 1.8,
      about: 'Size and brightness of the green lock-on wave, center flare and confirmation ring.',
    },
    sparks: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Celebratory sparks and rising motes bursting when the balance gauge turns green; 0 for none.',
    },
  },
  variants: {
    emeraldLock: {
      about: 'Vivid emerald-mint equilibrium lock with a generous sweet spot, bright confirmation wave and lively sparks.',
      colors: ['#2ee878', '#144233', '#9bffb8', '#f0fff6'],
      glow: 1.2,
      params: { gaugeWidth: 2.65, sweetZone: 0.4, lockGlow: 1.55, sparks: 28 },
    },
    tightropeTrim: {
      about: 'Slim high-precision tightrope balance bar with a narrow target zone, brisk multi-rock settle and crisp cyan trim.',
      colors: ['#38f29b', '#1b2c47', '#4de8ff', '#ffffff'],
      speed: 1.15,
      params: { gaugeWidth: 2.8, gaugeHeight: 0.38, sweetZone: 0.16, startTilt: 0.88, swayCycles: 2.2, ticks: 16 },
    },
    craftEquilibrium: {
      about: 'Warm alchemy balance bar settling slowly into lime-green equilibrium with a hefty frame and soft glow.',
      colors: ['#8ef03c', '#4a3118', '#ffd152', '#fffbe6'],
      speed: 0.82,
      params: { gaugeHeight: 0.72, sweetZone: 0.34, swayCycles: 0.8, ticks: 8, lockGlow: 1.35, sparks: 12 },
    },
    compactHud: {
      about: 'Clean compact HUD indicator settling swiftly with minimal glow and no sparks for uncluttered interfaces.',
      colors: ['#44e066', '#283645', '#d0e2f2', '#ffffff'],
      speed: 1.2,
      params: { gaugeWidth: 1.65, gaugeHeight: 0.42, swayCycles: 0.5, lockGlow: 0.4, sparks: 0 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
