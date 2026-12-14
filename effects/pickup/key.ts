import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { relicDisc, relicRays } from '../../shapes/relic-rays.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'rays' | 'hold' | 'rayLength' | 'rayWidth' | 'spin' | 'height' | 'discSize' | 'twinkles';

const DURATION = 1.6;
// Phase timings: the glow rises overhead over RISE, holds proudly for `hold`, then folds & shrinks into the player.
const RISE = 0.28;
const ROOM = 1.2;
const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Both normal and reduced-motion versions share one builder; `calm` holds the ray fan still and softens motion. */
function make(fx: Fx<Params>, calm: boolean): void {
  const H = fx.p.height;
  const hold = fx.p.hold;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;

  // Schedule: rise [0..RISE], hold [RISE..closeAt], fold & shrink into player [closeAt..endAt].
  const closeAt = RISE + hold;
  const closeDur = Math.min(0.28, Math.max(0.16, DURATION - 0.1 - closeAt));
  const endAt = closeAt + closeDur;
  const pulseAt = RISE + hold * 0.42;
  const pulseDur = Math.min(0.38, Math.max(0.22, hold * 0.42));

  // Keep gold pure on light backdrops (where neon's `core` turns dark navy, which would smudge a golden relic glow).
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.gold) ? 'core' : 'gold';
  const phase = fx.rand.angle();

  // Overhead y-position over the full hero span [0..endAt]: rises from player to overhead H, holds, then drops into player.
  const yAt = (t: number): number => {
    if (t < RISE) return 0.2 + (H - 0.2) * ease.outCubic(t / RISE);
    if (t < closeAt) return H + (calm ? 0 : 0.03 * Math.sin(((t - RISE) / Math.max(hold, 0.1)) * TAU));
    const e = clamp01((t - closeAt) / closeDur);
    return H + (0.14 - H) * ease.in(e);
  };

  // Single mid-hold pulse envelope (0..1..0) centred at pulseAt + pulseDur * 0.35.
  const pulseAtTime = (t: number): number => {
    const x = (t - pulseAt) / pulseDur;
    if (x <= 0 || x >= 1) return 0;
    return bump(0.35)(x);
  };

  // ---- Turning fan of light rays behind the overhead item: opens on arrival, turns slowly, folds shut into player.
  const rayStart = 0.1;
  const raySpan = Math.max(0.2, endAt - rayStart);
  const rayReach = fx.p.rayLength * k;
  const spinRate = calm ? 0 : fx.p.spin * TAU;
  fx.shape(relicRays, {
    name: 'rays', at: rayStart, dur: raySpan,
    pos: (u) => [0, yAt(rayStart + u * raySpan)],
    size: rayReach,
    color: 'gold', color2: hot, color3: 'gold', glow: flat ? 0 : 0.82,
    p: {
      rays: Math.round(fx.p.rays),
      open: (u) => {
        const t = rayStart + u * raySpan;
        if (t < RISE + 0.12) return ease.outBack(clamp01((t - rayStart) / (RISE + 0.12 - rayStart))) * 0.94;
        if (t < closeAt) return 0.94 + 0.06 * pulseAtTime(t);
        const e = clamp01((t - closeAt) / (closeDur * 0.85));
        return 0.94 * (1 - ease.in(e));
      },
      fold: (u) => {
        const t = rayStart + u * raySpan;
        if (t < RISE + 0.08) return 0.35 + 0.65 * ease.outCubic(clamp01((t - rayStart) / (RISE + 0.08 - rayStart)));
        if (t < closeAt) return 1 + 0.1 * pulseAtTime(t);
        const e = clamp01((t - closeAt) / (closeDur * 0.78));
        return Math.max(0, 1 - ease.inCubic(e));
      },
      rayWidth: fx.p.rayWidth,
      spin: (u) => phase + spinRate * (u * raySpan),
      pulse: (u) => pulseAtTime(rayStart + u * raySpan),
      solid: flat ? 1 : 0,
    },
  });

  // ---- Soft gold disc of light: rises with the item, swells overhead, pulses once mid-hold, shrinks into the player.
  const discQuad = fx.p.discSize * 1.45 * k;
  fx.shape(relicDisc, {
    name: 'disc', dur: endAt,
    pos: (u) => [0, yAt(u * endAt)],
    size: discQuad,
    color: 'gold', color2: hot, color3: 'gold', glow: flat ? 0 : 0.78,
    p: {
      radius: (u) => {
        const t = u * endAt;
        if (t < RISE) return 0.22 + 0.46 * ease.outBack(t / RISE);
        if (t < closeAt) return 0.68 + 0.14 * pulseAtTime(t);
        const e = clamp01((t - closeAt) / (closeDur * 0.92));
        return 0.68 * (1 - ease.in(e));
      },
      pulse: (u) => pulseAtTime(u * endAt),
      solid: flat ? 1 : 0,
    },
  });

  // ---- Single proud pulse ring expanding once off the overhead disc mid-hold.
  const pulseRingSize = fx.p.discSize * 2.35 * k;
  if (flat) {
    const w0 = (0.14 * Math.sqrt(chunk)) / ROOM;
    const minW = fx.look.theme.pixel > 0 ? 0.09 / ROOM : 0.04 / ROOM;
    fx.shape(solidRing, {
      name: 'pulseRing', at: pulseAt, dur: pulseDur, pos: [0, H], size: pulseRingSize * ROOM,
      color: 'gold', color2: hot, glow: 0,
      p: {
        radius: ramp(0.24 / ROOM, 0.86 / ROOM, ease.outCubic),
        width: keys([0, w0], [0.45, Math.max(minW, w0 * 0.55)], [0.78, minW], [0.92, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'pulseRing', at: pulseAt, dur: pulseDur, pos: [0, H], size: pulseRingSize * ROOM,
      color: 'gold', color2: hot, glow: 0.82, alpha: keys([0, 0], [0.16, 0.85], [0.75, 0.35], [1, 0]),
      p: {
        radius: ramp(0.24 / ROOM, 0.88 / ROOM, ease.outCubic),
        width: ramp(0.11 / ROOM, 0.02 / ROOM, ease.out),
        bloom: 0.75,
      },
    });
  }

  // ---- Twinkles shimmering around the overhead ray halo during the hold, placed outside the centre disc so they read cleanly.
  if (fx.p.twinkles >= 1) {
    const twinkleScale = (0.85 + 0.25 * fx.p.discSize) / Math.pow(chunk, 0.22);
    const twinkleSpan = Math.max(0.18, hold * 0.78);
    const twinkleRingR = Math.max(0.58, fx.p.discSize * 1.55);
    fx.sprites({
      name: 'twinkles', sprite: 'flare', count: Math.round(fx.p.twinkles * fx.intensity),
      at: RISE * 0.75, emit: twinkleSpan, life: [0.28, 0.42],
      from: { shape: 'ring', r: twinkleRingR, at: [0, H] },
      speed: calm ? [0.12, 0.28] : [0.22, 0.55], drag: 2.2, gravity: -0.95,
      size: [0.16 * twinkleScale, 0.26 * twinkleScale],
      sizeOver: keys([0, 0.1], [0.3, 1], [0.7, 0.85], [1, 0]),
      alphaOver: fade(0.08, 0.28), spin: calm ? 0 : [-2.5, 2.5],
      color: [hot, hot, 'gold'], glow: 1,
    });
  }

  // ---- Small absorption sparkle right on the player as the overhead light shrinks back in (finishes cleanly before 1.54 s).
  const absorbAt = closeAt + closeDur * 0.65;
  const absorbDur = Math.max(0.12, DURATION - 0.1 - absorbAt);
  const sparkScale = 1 / Math.pow(chunk, 0.28);
  fx.sprites({
    name: 'absorb', sprite: 'flare', count: Math.round(6 * fx.intensity),
    at: absorbAt, emit: 0.03, life: [absorbDur * 0.55, absorbDur * 0.88],
    from: { shape: 'disc', r: 0.12, at: [0, 0.16] },
    speed: calm ? [0.5, 1.0] : [0.95, 2.1], drag: 4.5, gravity: -1.1,
    size: [0.095 * sparkScale, 0.155 * sparkScale], sizeOver: bump(0.28),
    alphaOver: fade(0.05, 0.35), spin: calm ? 0 : [-4, 4],
    color: [hot, 'gold'], glow: 0.95,
  });
  fx.sprites({
    name: 'absorb', sprite: 'mote', count: Math.round(5 * fx.intensity),
    at: absorbAt, emit: 0.03, life: [absorbDur * 0.5, absorbDur * 0.84],
    from: { shape: 'disc', r: 0.14, at: [0, 0.16] },
    speed: [0.45, 1.2], drag: 3.2, gravity: -1.3,
    size: [0.048 * sparkScale, 0.078 * sparkScale], sizeOver: fall(0.35),
    alphaOver: fade(0.06, 0.35), color: ['gold', hot], glow: 0.85,
  });

  // ---- Warm overhead golden light that rises, pulses once and fades as it absorbs into the player.
  fx.light({
    name: 'light', dur: endAt, pos: [0, H], color: 'gold',
    intensity: (u) => {
      const t = u * endAt;
      if (t < RISE) return 1.1 * ease.out(t / RISE);
      if (t < closeAt) return 1.1 + 0.65 * pulseAtTime(t);
      return 1.1 * (1 - ease.in(clamp01((t - closeAt) / closeDur)));
    },
    radius: rayReach * 2 + 1.2,
  });

  // ---- Proud fanfare cues: rising shimmer, arrival sparkle, hold pulse chime, and final absorb twinkle.
  fx.sound('rise', { volume: 0.55, pitch: 1.1 });
  fx.sound('sparkle', { at: RISE * 0.85, volume: 0.7, pitch: 1.05 });
  fx.sound('coin', { at: pulseAt, volume: 0.45, pitch: 1.25 });
  fx.sound('sparkle', { at: absorbAt, volume: 0.5, pitch: 1.4 });
  if (!calm) {
    fx.feel({ at: RISE * 0.85, zoom: 0.018 });
  }
}

export default defineEffect({
  id: 'pickup.key',
  title: 'Key item pickup',
  category: 'pickup',
  use: 'A key, relic or quest item is found: a golden halo and turning fan of light rays rise and hold proudly overhead, pulse once, then fold into the player.',
  find: {
    en: ['key pickup', 'key item', 'relic pickup', 'quest item', 'treasure hold', 'important item', 'overhead rays', 'item fanfare'],
    zh: ['钥匙拾取', '重要道具', '任务道具', '圣物获得', '高举光束', '道具获得'],
  },
  events: ['pickup.key', 'pickup.item'],
  timing: 'once',
  duration: DURATION,
  extent: 1.8,
  center: [0, 0.95],
  // At height 1.85 and rayLength 2.3, rays reach y = 4.15 (3.20 above center 0.95); single-param max rayLength 2.3 reaches 2.50 (74% of 3.4).
  extentMax: 3.4,
  params: {
    rays: { default: 8, min: 4, max: 16, about: 'Number of light rays in the turning overhead fan; rounded to a whole number.' },
    hold: { default: 0.95, min: 0.35, max: 1.1, about: 'Seconds the overhead rays and gold disc hold proudly before folding into the player.' },
    rayLength: { default: 1.45, min: 0.65, max: 2.3, about: 'Reach of the overhead fan of light rays, in units.' },
    rayWidth: { default: 0.48, min: 0.2, max: 0.78, about: 'Angular fullness of each ray: 0.2 is slim needles, 0.78 broad sunbeams.' },
    spin: { default: 0.22, min: -0.7, max: 0.7, about: 'Turns per second the fan of rays rotates; negative turns the other way, 0 holds still.' },
    height: { default: 1.15, min: 0.55, max: 1.85, about: 'Height above the origin where the item glow and rays hold overhead, in units.' },
    discSize: { default: 0.46, min: 0.24, max: 0.85, about: 'Radius of the glowing gold disc behind the overhead item, in units.' },
    twinkles: { default: 10, min: 0, max: 26, about: 'Number of twinkling sparkles appearing around the overhead glow during the hold.' },
  },
  variants: {
    relic: {
      about: 'An ancient sacred relic: twelve broad golden-amber sunbeams turning high overhead with a large glowing disc.',
      colors: ['#ffd23f', '#ff8c1a', '#fff9d6'],
      params: { rays: 12, rayLength: 1.9, rayWidth: 0.62, discSize: 0.68, height: 1.4, twinkles: 18 },
      pitch: 0.88, volume: 1.2,
    },
    quick: {
      about: 'A snappy key pickup for brisk games: brief hold, six slim rays and swift absorption with no pulse ring.',
      speed: 1.25,
      params: { hold: 0.4, rays: 6, rayLength: 1.0, rayWidth: 0.34, twinkles: 6 },
      parts: { pulseRing: { off: true } },
    },
    crystal: {
      about: 'A mystical blue-violet quest crystal: ten slender rays spinning backward with diamond starlight twinkles.',
      colors: ['#5ce1ff', '#5e3bff', '#e8fdff'],
      shapes: { flare: 'diamond' },
      params: { rays: 10, rayWidth: 0.28, spin: -0.4, twinkles: 16 },
      pitch: 1.2,
    },
    cursed: {
      about: 'A forbidden dark relic: six crimson-violet rays turning slowly with sinking motes and a dimmed centre disc.',
      colors: ['#c43bff', '#6e0d2e', '#ff9ae6'],
      gravity: -1.5, pitch: 0.72,
      params: { rays: 6, rayWidth: 0.54, spin: -0.18, twinkles: 14 },
      parts: { disc: { opacity: 0.45 } },
    },
    emerald: {
      about: 'A forest emblem or key gem: lush emerald rays pulsing overhead with a wide halo and abundant twinkles.',
      colors: ['#4be878', '#147d4a', '#d8ffe2'],
      pitch: 1.1,
      params: { rays: 8, rayLength: 1.65, discSize: 0.6, twinkles: 16, spin: 0.35 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
