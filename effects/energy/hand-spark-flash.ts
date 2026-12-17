import { clamp01, defineEffect, ease, fade, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { snapHand, sparkFlash } from '../../shapes/energy-hand-spark-flash.ts';

type Params =
  | 'flashSize'
  | 'handSize'
  | 'rays'
  | 'sparkCount'
  | 'sparkSpeed'
  | 'spread'
  | 'arcCount'
  | 'glintCount';

const DUR = 0.42;

/** Shared builder for normal and reduced-motion plays. `calm` removes recoil, jitter, shake and slows bursts. */
function make(fx: Fx<Params>, calm: boolean): void {
  const F = fx.p.flashSize;
  const H = fx.p.handSize;
  const rayN = Math.round(fx.p.rays);
  const sparkN = Math.round(fx.p.sparkCount);
  const topSpd = fx.p.sparkSpeed;
  const spread = fx.p.spread;
  const arcN = Math.round(fx.p.arcCount);
  const glintN = Math.round(fx.p.glintCount);

  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Hand sits slightly lower-left, angled up-right toward the fingertip spark flash point.
  const handPos: Vec2 = [-0.36 * H, -0.28 * H];
  const flashPos: Vec2 = [0.24 * H, 0.26 * H];

  // Clean shrink-in / shrink-out envelope so flat themes never leave a ghost or checkerboard.
  const handScale = (u: number): number => {
    if (u >= 0.9) return 0;
    const enter = u < 0.14 ? 0.55 + 0.45 * ease.outCubic(clamp01(u / 0.14)) : 1;
    const exit = u > 0.62 ? 1 - ease.in(clamp01((u - 0.62) / 0.28)) : 1;
    const v = enter * exit;
    return flat && v < 0.18 ? 0 : v;
  };

  // ---- 1. Snapping hand prop (hidden when `objects: false` or `parts: { hand: { off: true } }`).
  fx.shape(snapHand, {
    name: 'hand',
    at: 0,
    dur: 0.36,
    pos: (u) => {
      const kick = calm ? 0 : Math.sin(clamp01(u / 0.36) * Math.PI) * 0.08 * H;
      return [handPos[0] - kick * 0.7, handPos[1] - kick * 0.55];
    },
    size: (u) => H * handScale(u),
    rot: (u) => {
      if (calm) return 0;
      const snap = ease.outBack(clamp01(u / 0.28));
      return lerp(-0.12, 0.09, snap);
    },
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    glow: soft ? 0.32 : 0,
    alpha: flat ? 1 : fade(0.06, 0.24),
    p: {
      open: (u) => lerp(0.22, 1.0, ease.outCubic(clamp01(u / 0.24))),
      lit: (u) => Math.max(0, 1 - ease.out(clamp01((u - 0.08) / 0.46))),
      glowAmt: soft ? 1 : 0,
    },
  });

  // ---- 2. Brief fingertip spark starburst flash: snaps wide instantaneously, then pinches shut quickly.
  const flashEnv = (u: number): number => {
    if (u >= 0.9) return 0;
    const up = u < 0.2 ? 0.38 + 0.62 * ease.outExpo(clamp01(u / 0.2)) : 1;
    const down = u > 0.34 ? 1 - ease.in(clamp01((u - 0.34) / 0.56)) : 1;
    const v = up * down;
    return flat && v < 0.18 ? 0 : v;
  };
  const baseFlashRot = fx.rand.range(-0.32, 0.32);
  fx.shape(sparkFlash, {
    name: 'flash',
    at: 0.01,
    dur: 0.2,
    pos: flashPos,
    size: (u) => F * 1.18 * k * flashEnv(u),
    rot: (u) => baseFlashRot + (calm ? 0 : 0.2 * ease.outCubic(u)),
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    glow: soft ? 0.96 : 0.08,
    alpha: flat ? 1 : fade(0.05, 0.36),
    p: {
      open: (u) => {
        const up = ease.outExpo(clamp01(u / 0.22));
        const down = u > 0.4 ? 1 - ease.in(clamp01((u - 0.4) / 0.5)) : 1;
        return up * down;
      },
      rays: rayN,
      sharp: 0.78,
      glowAmt: soft ? 1 : 0,
    },
  });

  fx.light({
    name: 'flash',
    at: 0.01,
    dur: 0.22,
    pos: flashPos,
    color: 'primary',
    intensity: (u) => (1 - ease.out(clamp01(u))) * 1.25 * k,
    radius: F * 2.5,
  });

  // ---- 3. Crisp snap shock-ring popping outward just after the flash peak so the two read as separate beats.
  fx.shape(ring, {
    name: 'ring',
    at: 0.05,
    dur: 0.22,
    pos: flashPos,
    size: F * 1.05 * k,
    color: 'accent',
    color2: 'primary',
    glow: soft ? 0.86 : 0.05,
    alpha: (u) => (u >= 0.9 ? 0 : flat ? 1 : 1 - ease.in(clamp01((u - 0.35) / 0.55))),
    p: {
      radius: ramp(0.32, 0.92, ease.outCubic),
      width: (u) => {
        if (u >= 0.9) return 0;
        const w = lerp(0.15, 0.018, ease.out(clamp01(u / 0.9)));
        return flat && w < 0.036 ? 0 : w;
      },
      bloom: soft ? 1 : 0,
    },
  });

  // ---- 4. Brief jagged crackle arcs leaping from the snap point.
  if (arcN > 0) {
    const arcW = 0.058 * Math.sqrt(F) * (flat ? Math.sqrt(chunk) * (pix ? 0.74 : 0.9) : 1);
    for (let i = 0; i < arcN; i += 1) {
      const frac = arcN === 1 ? 0 : (i / (arcN - 1)) - 0.5;
      const baseAngle = 0.65 + frac * Math.min(spread, 4.6) * 0.74 + fx.rand.range(-0.22, 0.22);
      const arcLen = F * (0.72 + 0.36 * fx.rand.next()) * k;
      const kinkA = fx.rand.range(-0.24, 0.24) * F;
      const kinkB = fx.rand.range(-0.24, 0.24) * F;
      const cosA = Math.cos(baseAngle);
      const sinA = Math.sin(baseAngle);
      const perpX = -sinA;
      const perpY = cosA;

      fx.ribbon({
        name: 'arcs',
        at: 0.03 + (i % 2) * 0.02,
        dur: 0.21,
        segments: 12,
        path: (s, u) => {
          const reach = s * arcLen * (0.48 + 0.52 * ease.outExpo(clamp01(u / 0.45)));
          const jag =
            Math.sin(s * Math.PI) *
            (kinkA * Math.sin(s * Math.PI * 2.0) + kinkB * Math.sin(s * Math.PI * 3.0)) *
            (calm ? 0.45 : 1 + 0.2 * Math.sin(u * TAU * 2.0));
          return [
            flashPos[0] + cosA * reach + perpX * jag,
            flashPos[1] + sinA * reach + perpY * jag,
          ];
        },
        head: (u) => ease.outExpo(clamp01(u / 0.35)),
        tail: (u) => ease.in(clamp01((u - 0.22) / 0.64)),
        width: (u) => {
          if (u >= 0.88) return 0;
          const env = Math.sin(clamp01(u / 0.88) * Math.PI);
          return flat && env < 0.24 ? 0 : arcW * env;
        },
        taper: (s) => Math.pow(Math.sin(clamp01(s) * Math.PI), 0.55),
        color: i % 2 === 0 ? ['core', 'accent', 'secondary'] : ['core', 'primary', 'accent'],
        alpha: (u) => (u >= 0.88 ? 0 : flat ? 1 : 1 - ease.in(clamp01((u - 0.55) / 0.33))),
        glow: soft ? 0.95 : 0.08,
      });
    }
  }

  // ---- 5. Fast ballistic sparks snapping outward from the fingertips under real gravity.
  const pScale = Math.sqrt(F) * (pix ? 0.76 : 1);
  const sparkSizeCurve = pix
    ? keys([0, 0.58], [0.16, 1], [0.7, 0.68], [1, 0])
    : keys([0, 0.38], [0.14, 1], [0.7, 0.58], [1, 0]);
  const sparkAlphaCurve = flat ? undefined : fade(0.05, 0.36);

  fx.sprites({
    name: 'sparks',
    at: 0.03,
    sprite: 'spark',
    count: Math.max(4, Math.round(sparkN * k)),
    emit: 0.05,
    life: [0.16, 0.31],
    from: { shape: 'disc', r: 0.1 * F, at: flashPos },
    dir: 0.68,
    spread,
    speed: [topSpd * 0.42 * (calm ? 0.55 : 1), topSpd * (calm ? 0.55 : 1)],
    gravity: 4.8,
    drag: 3.8,
    rot: 'velocity',
    size: [0.062 * pScale, 0.11 * pScale],
    aspect: [2.2, 4.2],
    sizeOver: sparkSizeCurve,
    alphaOver: sparkAlphaCurve,
    color: ['core', 'primary', 'secondary'],
    glow: soft ? 0.96 : 0.1,
  });

  // ---- 6. Brief buoyant star glints twinkling briefly around the snap point.
  if (glintN > 0) {
    const glintSizeCurve = pix
      ? keys([0, 0.5], [0.22, 1], [0.72, 0.68], [1, 0])
      : keys([0, 0.2], [0.22, 1], [0.72, 0.65], [1, 0]);
    fx.sprites({
      name: 'glints',
      at: 0.05,
      sprite: 'flare',
      count: Math.max(2, Math.round(glintN * k)),
      emit: 0.06,
      life: [0.17, 0.29],
      from: { shape: 'ring', r: 0.36 * F, at: flashPos },
      dir: 0.85,
      spread: Math.min(spread * 1.15, TAU),
      speed: [0.55 * F * (calm ? 0.5 : 1), 1.45 * F * (calm ? 0.5 : 1)],
      gravity: -1.1,
      drag: 3.0,
      size: [0.078 * pScale, 0.135 * pScale],
      sizeOver: glintSizeCurve,
      alphaOver: sparkAlphaCurve,
      color: ['core', 'accent', 'secondary'],
      glow: soft ? 0.95 : 0.08,
    });
  }

  // ---- Audio & crisp snap feel.
  fx.sound('zap', { at: 0.01, pitch: 1.32, volume: 0.68 });
  fx.sound('sparkle', { at: 0.04, pitch: 1.24, volume: 0.54 });
  if (!calm) {
    fx.feel({ at: 0.02, shake: 0.07, hitstop: 20 });
  }
}

export default defineEffect({
  id: 'energy.hand-spark-flash',
  title: 'Brief hand spark flash',
  category: 'energy',
  kind: 'glints',
  objects: ['hand'],
  use: 'A quick, bright spark flash snaps off a hand with a crisp starburst, tiny shock ring, crackle arcs and a brief spray of sparks.',
  find: {
    en: [
      'brief hand spark flash',
      'hand spark flash',
      'finger snap spark',
      'quick hand spark',
      'palm spark flash',
      'static finger shock',
      'hand glint burst',
      'quick spell snap',
    ],
    zh: ['手部短暂火花闪光', '指尖火花一闪', '响指火花', '掌心电花闪光', '瞬间手部星火'],
  },
  events: ['charge.release', 'hit.light'],
  timing: 'once',
  duration: DUR,
  attack: 0.05,
  extent: 1.65,
  center: [0.05, 0.05],
  // At flashSize 1.6, handSize 1.35, sparkSpeed 13.5, spread 6.28.
  extentMax: 3.3,
  elemental: true,
  params: {
    flashSize: { default: 1.1, min: 0.55, max: 1.6, about: 'Radius of the fingertip spark flash and snap ring, in units.' },
    handSize: { default: 0.92, min: 0.5, max: 1.35, about: 'Size of the snapping hand silhouette, in units.' },
    rays: { default: 6, min: 4, max: 10, about: 'Number of sharp flare spikes in the spark flash; rounded to a whole number.' },
    sparkCount: { default: 18, min: 6, max: 42, about: 'Number of fast sparks bursting from the fingertips.' },
    sparkSpeed: { default: 7.5, min: 3.5, max: 13.5, about: 'Launch speed of the sparks in units per second; faster sparks travel further.' },
    spread: { default: 2.6, min: 0.6, max: 6.28, about: 'Width of the spark spray cone in radians; 6.28 sprays all round.' },
    arcCount: { default: 3, min: 0, max: 6, about: 'Number of brief jagged crackle arcs leaping from the flash; 0 for none.' },
    glintCount: { default: 7, min: 0, max: 18, about: 'Number of brief star glints lingering after the flash; 0 for none.' },
  },
  variants: {
    staticShock: {
      about: 'A sharp cyan-and-violet static snap with dense crackle arcs, fast needle sparks and electric jitter.',
      colors: ['#38e8ff', '#5b42ff', '#d9f9ff', '#ffffff'],
      jitter: 0.65,
      speed: 1.15,
      params: { arcCount: 6, sparkCount: 30, sparkSpeed: 10.5, rays: 8, glintCount: 4 },
    },
    ignite: {
      about: 'A hot amber-and-crimson ignition snap with a broad flash, wide ember spray and no electric crackle arcs.',
      colors: ['#ff881a', '#b81d13', '#ffe066', '#fff9e6'],
      params: { flashSize: 1.35, sparkCount: 28, spread: 3.8, arcCount: 0, glintCount: 12 },
    },
    subtle: {
      about: 'A compact, quiet fingertip glint with a tight flash, fewer sparks, no shock ring and half volume.',
      scale: 0.78,
      volume: 0.5,
      params: { flashSize: 0.65, sparkCount: 8, sparkSpeed: 4.5, arcCount: 1, glintCount: 3 },
      parts: { ring: { off: true } },
    },
    arcaneSnap: {
      about: 'A crisp gold-and-magenta spell snap with ten star rays, full-circle spark scatter and abundant lingering glints.',
      colors: ['#ff4fd8', '#6d28d9', '#ffd84d', '#fff8f0'],
      speed: 0.85,
      params: { rays: 10, spread: 6.28, flashSize: 1.25, glintCount: 16, sparkCount: 24 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
