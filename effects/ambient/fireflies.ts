import { clamp01, defineEffect, ease, hash01, keys, lerp, TAU } from '../../core/index.ts';
import type { Closing, Fx, Particle, Rgb, Role } from '../../core/index.ts';

type Params = 'count' | 'area' | 'height' | 'blinkRate' | 'wander' | 'size' | 'glow' | 'darts';

/**
 * Six seconds: a whole number of drawings in every stepped theme (90 at 15 fps in toon, 72 at 12 fps in pixel),
 * so the wandering paths and blink cycles wrap without stutter or seam.
 */
const PERIOD = 6;
/** Seconds after stop() for the fireflies to wink out one by one. */
const RELEASE = 1.2;
/** Staggered groups so the fireflies fade out cohort by cohort on stop rather than all at once. */
const COHORTS = 5;
/** Sharpness of the periodic speed-surge warp used for short darting bursts (~0.55 s out of 6 s). */
const DART_K = 16;
const DART_NORM = Math.tanh(0.5 * DART_K);

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Periodic signed distance on a 0..1 circle, in [-0.5, 0.5). */
function wrapDelta(u: number, center: number): number {
  const d = (u - center) % 1;
  const w = d < 0 ? d + 1 : d;
  return w >= 0.5 ? w - 1 : w;
}

/**
 * Organic firefly blink over one cycle of `PERIOD / blinks` seconds:
 * quick warm rise (~0.18 s), glowing brightly for ~0.5 s, then a soft tail (~0.55 s) down to a dim rest.
 */
function blinkPulse(u: number, blinks: number, phase: number, calm: boolean): number {
  const cycleSec = PERIOD / blinks;
  const cyc = (u * blinks + phase) % 1;
  const t = (cyc < 0 ? cyc + 1 : cyc) * cycleSec;
  if (calm) {
    const span = Math.min(cycleSec * 0.72, 1.8);
    if (t >= span) return 0;
    return Math.sin((t / span) * Math.PI) ** 1.3;
  }
  const rise = Math.min(0.18, cycleSec * 0.14);
  const hold = Math.min(0.68, cycleSec * 0.42);
  const end = Math.min(1.22, cycleSec * 0.76);
  if (t >= end) return 0;
  if (t < rise) return ease.outCubic(t / rise);
  if (t < hold) return 1 - 0.1 * ((t - rise) / Math.max(1e-4, hold - rise));
  const tail = clamp01((t - hold) / Math.max(1e-4, end - hold));
  return 0.9 * (1 - ease.inOut(tail)) ** 1.35;
}

interface FireflyState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  blink: number;
  dart: number;
  scale: number;
}

/**
 * Pure closed-loop firefly position, velocity, blink intensity (0..1) and darting factor (0..1) at period phase `u`.
 * Every harmonic is an integer multiple of TAU so the 6 s loop closes identically in both normal and seamless play.
 */
function sampleFirefly(
  seed: number,
  id: number,
  u: number,
  halfW: number,
  halfH: number,
  wander: number,
  blinkRate: number,
  isDarter: boolean,
  calm: boolean,
  out: FireflyState,
): void {
  const h = (ch: number): number => hash01(seed, id, ch);

  // Softly scattered anchor across an organic meadow ellipse, leaving margin for wander and glow.
  const angle0 = h(1) * TAU;
  const rad = Math.sqrt(0.05 + 0.95 * h(2));
  const ax = Math.cos(angle0) * rad * halfW * 0.78;
  const ay = Math.sin(angle0) * rad * halfH * 0.78;

  // Periodic phase warp for darting fireflies: lazy drift most of the cycle, two short curved bursts per 6 s.
  let s = u;
  let dsdu = 1;
  let dart = 0;
  if (isDarter && !calm) {
    const c1 = h(14);
    const c2 = (c1 + 0.43 + 0.16 * h(16)) % 1;
    const amp = 0.16 + 0.06 * h(15);
    const d1 = wrapDelta(u, c1);
    const d2 = wrapDelta(u, c2);
    const th1 = Math.tanh(d1 * DART_K);
    const th2 = Math.tanh(d2 * DART_K);
    const w1 = 0.5 * (th1 / DART_NORM) - d1;
    const w2 = 0.5 * (th2 / DART_NORM) - d2;
    const dw1 = (0.5 * DART_K * (1 - th1 * th1)) / DART_NORM - 1;
    const dw2 = (0.5 * DART_K * (1 - th2 * th2)) / DART_NORM - 1;
    s = u + amp * (w1 + w2);
    dsdu = 1 + amp * (dw1 + dw2);
    dart = clamp01((dsdu - 1.15) / 1.85);
  }

  // Integer harmonics (1x, 2x, 3x) of the 6 s period give slow, looping, curving wander paths.
  const roam = calm ? 0.24 * wander : wander;
  const wxAmp = Math.min(halfW * 0.24 + 0.2 * roam, (0.35 + 0.22 * h(3)) * roam);
  const wyAmp = Math.min(halfH * 0.28 + 0.16 * roam, (0.28 + 0.18 * h(4)) * roam);
  const ph1 = h(5) * TAU;
  const ph2 = h(6) * TAU;
  const ph3 = h(7) * TAU;
  const ph4 = h(8) * TAU;
  const ph5 = h(9) * TAU;
  const ph6 = h(10) * TAU;

  const th = s * TAU;
  const th2 = th * 2;
  const th3 = th * 3;
  const dx = wxAmp * (0.58 * Math.sin(th + ph1) + 0.29 * Math.sin(th2 + ph2) + 0.13 * Math.cos(th3 + ph3));
  const dy = wyAmp * (0.56 * Math.cos(th + ph4) + 0.30 * Math.sin(th2 + ph5) + 0.14 * Math.sin(th3 + ph6));

  // Analytic velocity along the curving path (units per second), scaled by ds/du during darts.
  const k = (TAU / PERIOD) * dsdu;
  const vx = wxAmp * k * (0.58 * Math.cos(th + ph1) + 0.58 * Math.cos(th2 + ph2) - 0.39 * Math.sin(th3 + ph3));
  const vy = wyAmp * k * (-0.56 * Math.sin(th + ph4) + 0.60 * Math.cos(th2 + ph5) + 0.42 * Math.cos(th3 + ph6));

  // Individual blink rhythm: integer blinks per 6 s period, each firefly on its own phase.
  const baseBlinks = 1.6 + 1.4 * h(11);
  const blinks = Math.max(1, Math.round(baseBlinks * blinkRate));
  const blinkPhase = h(12);
  let blink = blinkPulse(u, blinks, blinkPhase, calm);
  if (dart > 0) blink = Math.max(blink, 0.35 + 0.65 * dart);

  out.x = ax + dx;
  out.y = ay + dy;
  out.vx = vx;
  out.vy = vy;
  out.blink = blink;
  out.dart = dart;
  out.scale = 0.76 + 0.42 * h(13);
}

/** Staggered closing curves so each cohort of fireflies winks out in turn well before the release ends. */
function cohortClose(index: number, total: number, soft: boolean): Closing {
  const start = (index / total) * 0.52;
  const end = Math.min(0.8, start + 0.28);
  const shrink = keys([0, 1], [start, 1], [end, 0]);
  return soft ? { size: keys([0, 1], [start, 1], [end, 0.3]), alpha: shrink } : { size: shrink };
}

/** Shared builder for full and reduced-motion versions so both stay in sync. */
function make(fx: Fx<Params>, calm: boolean): void {
  const halfW = fx.p.area * 0.5;
  const halfH = fx.p.height * 0.5;
  const wander = fx.p.wander;
  const blinkRate = fx.p.blinkRate;
  const sizeMul = fx.p.size;
  const glowMul = fx.p.glow;
  const dartShare = calm ? 0 : fx.p.darts;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const onDark = fx.look.backdrop === 'dark';

  // Use core for peak-blink glints where it is brighter than gold; on light neon backdrops core turns deep blue.
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.gold) ? 'core' : 'gold';
  // One fixed play seed so all layers (halos, bodies, glints, streaks) lock onto the exact same fireflies.
  const playSeed = Math.floor(fx.rand.next() * 0x7fffffff) + 1;

  const total = Math.max(6, Math.round(fx.p.count * fx.intensity));
  const dartCount = Math.round(total * dartShare * 0.85);
  const mainCount = Math.max(4, total - dartCount);
  const farCount = Math.max(4, Math.round(total * 0.45));

  // Sized to read clearly in every medium: soft themes add radial glow halos; flat & pixel use bolder bodies and star/cross glints.
  const bodySize = (soft ? 0.105 : pixel ? 0.088 : 0.112) * sizeMul;
  const haloReach = (0.31 + 0.2 * glowMul) * sizeMul;
  const glintBoost = soft ? 1.85 : pixel ? 1.9 + 0.45 * glowMul : 2.25 + 0.5 * glowMul;
  const state: FireflyState = { x: 0, y: 0, vx: 0, vy: 0, blink: 0, dart: 0, scale: 1 };

  // Brighten the firefly's own resolved colour toward warm white at peak blink on dark backdrops.
  const ignite = (p: Particle, b: number, strength: number): void => {
    if (!onDark) return;
    const lift = strength * b * b;
    p.rgb[0] = lerp(p.rgb[0], 1, lift);
    p.rgb[1] = lerp(p.rgb[1], 1, lift);
    p.rgb[2] = lerp(p.rgb[2], 1, lift * 0.85);
  };

  // ---- 1. Distant fireflies deeper in the meadow for soft atmospheric depth (2 staggered cohorts).
  for (let c = 0; c < 2; c += 1) {
    const n = Math.floor((farCount + c) / 2);
    if (n > 0) {
      const close = cohortClose(c * 2 + 1, COHORTS, soft);
      const idBase = 5000 + c * 500;
      fx.sprites({
        name: 'farFireflies', sprite: 'mote', count: n, life: PERIOD, from: { shape: 'point' }, speed: 0, drag: 1.5,
        size: bodySize * (soft ? 0.72 : 0.7), alphaOver: 1, color: 'gold', glow: 0.8, close,
        each(p) {
          sampleFirefly(playSeed, idBase + p.i, p.u, halfW * 1.02, halfH * 1.02, wander * 0.7, blinkRate * 0.8, false, calm, state);
          p.x += state.x;
          p.y += state.y;
          const b = state.blink;
          if (soft) {
            p.size *= state.scale * (0.55 + 0.52 * b);
            p.alpha = (onDark ? 0.14 : 0.24) + (onDark ? 0.56 : 0.52) * b;
          } else {
            p.size *= state.scale * (b > 0.12 ? 0.55 + 0.5 * b : 0.38);
            p.alpha = b > 0.12 ? 0.92 : (pixel ? 0 : 0.85);
          }
          ignite(p, b, 0.3);
        },
      });
    }
  }

  // ---- 2. Soft glow halos around each blinking firefly on soft-edged themes, staggered to fade one by one.
  if (soft) {
    const emitHaloCohort = (
      c: number,
      count: number,
      idBase: number,
      isDarter: boolean,
    ): void => {
      if (count <= 0) return;
      const close = cohortClose(c, COHORTS, true);
      fx.sprites({
        name: 'halos', sprite: 'glow', count, life: PERIOD, from: { shape: 'point' }, speed: 0, drag: 1.5,
        size: haloReach, alphaOver: 1, color: 'gold', glow: 1, close,
        each(p) {
          sampleFirefly(playSeed, idBase + p.i, p.u, halfW, halfH, wander, blinkRate, isDarter, calm, state);
          p.x += state.x;
          p.y += state.y;
          const b = state.blink;
          const strength = clamp01(0.32 + 0.28 * glowMul);
          p.size *= state.scale * (0.42 + 0.68 * b);
          p.alpha = (0.04 + strength * b) * (onDark ? 1 : 0.62);
        },
      });
    };

    for (let c = 0; c < COHORTS; c += 1) {
      emitHaloCohort(c, Math.floor((mainCount + c) / COHORTS), 1000 + c * 200, false);
    }
    for (let c = 0; c < 2; c += 1) {
      emitHaloCohort(c * 2 + 1, Math.floor((dartCount + c) / 2), 3000 + c * 200, true);
    }
  }

  // ---- 3. Main wandering fireflies: slow curving paths, rhythmic half-second blinks, dimming almost to nothing.
  for (let c = 0; c < COHORTS; c += 1) {
    const n = Math.floor((mainCount + c) / COHORTS);
    if (n > 0) {
      const close = cohortClose(c, COHORTS, soft);
      const idBase = 1000 + c * 200;
      fx.sprites({
        name: 'fireflies', sprite: 'mote', count: n, life: PERIOD, from: { shape: 'point' }, speed: 0, drag: 1.5,
        size: bodySize, alphaOver: 1, color: 'gold', glow: 0.95, close,
        each(p) {
          sampleFirefly(playSeed, idBase + p.i, p.u, halfW, halfH, wander, blinkRate, false, calm, state);
          p.x += state.x;
          p.y += state.y;
          const b = state.blink;
          if (soft) {
            p.size *= state.scale * (0.52 + 0.64 * b);
            p.alpha = (onDark ? 0.2 : 0.34) + (onDark ? 0.8 : 0.66) * b;
          } else {
            // Shrink cleanly to a tiny quiet dot between blinks instead of semi-transparent dithering.
            const swell = 0.5 + 0.64 * b * (0.85 + 0.15 * glowMul);
            p.size *= state.scale * swell;
            p.alpha = 1;
          }
          ignite(p, b, 0.78);
        },
      });
    }
  }

  // ---- 4. Darting fireflies: mostly drift and blink, with sudden short curved bursts and trailing motion streaks.
  for (let c = 0; c < 2; c += 1) {
    const n = Math.floor((dartCount + c) / 2);
    if (n > 0) {
      const close = cohortClose(c * 2 + 1, COHORTS, soft);
      const idBase = 3000 + c * 200;

      // Velocity-aligned dart streak trailing just behind the firefly during its burst.
      fx.sprites({
        name: 'darters', sprite: 'spark', count: n, life: PERIOD, from: { shape: 'point' }, speed: 0, drag: 1.5,
        size: bodySize * (soft ? 0.72 : 0.84), alphaOver: 1, color: 'gold', glow: 0.95, close,
        each(p) {
          sampleFirefly(playSeed, idBase + p.i, p.u, halfW, halfH, wander, blinkRate, true, calm, state);
          const speed = Math.hypot(state.vx, state.vy);
          const dirX = speed > 1e-4 ? state.vx / speed : 1;
          const dirY = speed > 1e-4 ? state.vy / speed : 0;
          const d = state.dart;
          const lag = 0.22 * sizeMul * d;
          p.x += state.x - dirX * lag;
          p.y += state.y - dirY * lag;
          p.rot = Math.atan2(dirY, dirX);
          p.aspect = 2.0 + 3.0 * d;
          if (d < 0.12) {
            p.size = 0;
            p.alpha = 0;
          } else {
            p.size *= state.scale * (0.48 + 0.72 * d);
            p.alpha = soft ? 0.88 * d : 1;
            ignite(p, d, 0.55);
          }
        },
      });

      // The darting firefly body itself.
      fx.sprites({
        name: 'darters', sprite: 'mote', count: n, life: PERIOD, from: { shape: 'point' }, speed: 0, drag: 1.5,
        size: bodySize * 1.06, alphaOver: 1, color: 'gold', glow: 1, close,
        each(p) {
          sampleFirefly(playSeed, idBase + p.i, p.u, halfW, halfH, wander, blinkRate, true, calm, state);
          p.x += state.x;
          p.y += state.y;
          const b = state.blink;
          const d = state.dart;
          const stretch = 1 + 1.25 * d;
          p.aspect = stretch;
          p.rot = !pixel || stretch >= 1.25 ? Math.atan2(state.vy, state.vx) : 0;
          if (soft) {
            p.size *= state.scale * (0.55 + 0.62 * b);
            p.alpha = (onDark ? 0.22 : 0.36) + (onDark ? 0.78 : 0.64) * b;
          } else {
            p.size *= state.scale * (0.52 + 0.64 * b);
            p.alpha = 1;
          }
          ignite(p, Math.max(b, d), 0.8);
        },
      });
    }
  }

  // ---- 5. Crisp peak-blink star/cross glints on the brightest blinks.
  for (let c = 0; c < COHORTS; c += 1) {
    const n = Math.floor((mainCount + c) / COHORTS);
    if (n > 0) {
      const close = cohortClose(c, COHORTS, soft);
      const idBase = 1000 + c * 200;
      fx.sprites({
        name: 'glints', sprite: 'flare', count: n, life: PERIOD, from: { shape: 'point' }, speed: 0, drag: 1.5,
        size: bodySize * glintBoost, alphaOver: 1, color: hot, glow: 1, close,
        each(p) {
          sampleFirefly(playSeed, idBase + p.i, p.u, halfW, halfH, wander, blinkRate, false, calm, state);
          p.x += state.x;
          p.y += state.y;
          const threshold = soft ? 0.56 : 0.38;
          const crest = clamp01((state.blink - threshold) / (1 - threshold));
          if (crest <= 0.05) {
            p.size = 0;
            p.alpha = 0;
            return;
          }
          p.size *= state.scale * (0.45 + 0.78 * ease.outCubic(crest));
          p.alpha = soft ? (onDark ? 0.92 : 0.76) * crest : 1;
          // Keep pixel crosses upright on the grid; gently tilt soft/toon stars.
          p.rot = pixel ? 0 : hash01(playSeed, idBase + p.i, 21) * 0.6 - 0.3;
        },
      });
    }
  }

  // ---- 6. Warm ambient light softly breathing over the meadow for hosts with lighting.
  fx.light({
    name: 'light', color: 'gold', radius: Math.max(halfW, halfH) * 1.8 + 1.5,
    intensity: (u) => (0.45 + 0.18 * Math.sin(u * TAU * 2) + 0.1 * Math.cos(u * TAU * 3)) * Math.min(1.6, 0.55 + 0.45 * glowMul),
    close: { alpha: keys([0, 1], [0.2, 0.85], [0.9, 0]) },
  });

  // Gentle night-meadow twinkles across the loop and a soft fading chime on stop.
  fx.sound('sparkle', { at: 0.12, volume: 0.22, pitch: 1.15 });
  fx.sound('sparkle', { at: 2.35, volume: 0.16, pitch: 1.32 });
  fx.sound('sparkle', { at: 4.45, volume: 0.18, pitch: 1.02 });
  fx.sound('sparkle', { when: 'stop', volume: 0.18, pitch: 0.85 });
}

export default defineEffect({
  id: 'ambient.fireflies',
  title: 'Fireflies',
  category: 'ambient',
  use: 'Small glowing fireflies drift, blink and occasionally dart over a meadow, swamp or garden at night; play it centred on the area and stop it when the player leaves.',
  find: {
    en: ['fireflies', 'lightning bugs', 'glow bugs', 'meadow lights', 'swamp lights', 'forest lights', 'night ambient', 'blinking lights', 'will o wisp'],
    zh: ['萤火虫', '流萤', '夜光虫', '森林光点', '沼泽光点', '夜晚氛围', '微光'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.4,
  // At defaults (area 5.8, height 4.4, wander 1, size 1, glow 1): anchor 2.26 + wander 0.57 + halo 0.60 ≈ 3.43.
  extent: 3.5,
  // At all parameters at max (area 12, height 8, wander 2, size 2, glow 2.2): anchor 4.68 + wander 1.14 + halo 1.77 ≈ 7.59.
  extentMax: 8.0,
  params: {
    count: { default: 22, min: 8, max: 48, about: 'Number of main fireflies wandering over the area.' },
    area: { default: 5.8, min: 2, max: 12, about: 'Width of the meadow or clearing the fireflies roam across, in units.' },
    height: { default: 4.4, min: 1, max: 8, about: 'Height of the volume the fireflies roam across, in units.' },
    blinkRate: { default: 1, min: 0.4, max: 2.5, about: 'How often each firefly blinks; 1 is every two to four seconds, 2.5 a lively twinkle.' },
    wander: { default: 1, min: 0.25, max: 2, about: 'How widely and briskly the fireflies curve along their paths; 0.25 barely drifts, 2 roams widely.' },
    size: { default: 1, min: 0.6, max: 2, about: 'Size of each firefly light, as a share of the usual size.' },
    glow: { default: 1, min: 0.2, max: 2.2, about: 'Strength and reach of the soft glow cast around each blinking firefly.' },
    darts: { default: 0.3, min: 0, max: 1, about: 'Share of fireflies that make short darting bursts along their paths; 0 leaves every light drifting slowly.' },
  },
  variants: {
    swamp: {
      about: 'Ghostly blue-green marsh lights drifting slowly low over a bog, with wide soft halos and no darting.',
      colors: ['#45ffd2', '#0b6e58', '#d4fff5'],
      params: { area: 7, height: 1.6, count: 16, blinkRate: 0.6, wander: 0.6, glow: 1.8, darts: 0 },
      parts: { glints: { off: true } },
    },
    swarm: {
      about: 'A thick midsummer swarm: dozens of brisk, darting golden fireflies blinking rapidly across a tall clearing.',
      colors: ['#ffe047', '#b87a00', '#fff8b8'],
      params: { count: 44, area: 6.5, height: 4.5, blinkRate: 2.1, wander: 1.6, darts: 0.75 },
    },
    fairy: {
      about: 'Enchanted violet and rose fae lights: large diamond sparkles with crisp star glints dancing in a compact glade.',
      colors: ['#ff7ae5', '#7e4bff', '#fff0ff'],
      shapes: { mote: 'diamond' },
      params: { count: 16, area: 3.6, height: 3.2, size: 1.5, glow: 1.5, blinkRate: 1.4, darts: 0.55 },
      parts: { glints: { size: 1.5 } },
    },
    lanterns: {
      about: 'Large, serene amber lights drifting lazily in a small garden, pulsing gently with long rests and no glints.',
      colors: ['#ff9c38', '#993d00', '#ffe3a8'],
      speed: 0.65,
      params: { count: 10, area: 3.2, height: 2.4, size: 1.8, glow: 1.7, blinkRate: 0.5, wander: 0.45, darts: 0 },
      parts: { glints: { off: true }, darters: { off: true } },
    },
    emberFlies: {
      about: 'Hot crimson-orange cinder flies zipping in frantic darting bursts with tight halos.',
      colors: ['#ff4f24', '#8f1100', '#ffda57'],
      params: { count: 28, area: 5.5, height: 3.5, size: 0.85, glow: 0.55, blinkRate: 1.8, wander: 1.5, darts: 1 },
      parts: { halos: { opacity: 0.6 } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
