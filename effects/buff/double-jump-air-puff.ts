import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { airPuffRing } from '../../shapes/buff-double-jump-air-puff.ts';
import { ripple } from '../../shapes/warp.ts';

type Param =
  | 'ringRadius'
  | 'puffCount'
  | 'ringFade'
  | 'ringWidth'
  | 'lobes'
  | 'boostSparks'
  | 'liftHeight'
  | 'puffSize';

const UP = Math.PI / 2;
const DURATION = 0.48;
// Room around the scalloped ring inside its quad so lobes and outer haze never clip against the quad's edges.
const ROOM = 1.38;

/**
 * Shared builder for normal and reduced-motion plays. `calm` softens the launch pop, slows the outward puff burst,
 * removes the scene warp and shake, and keeps the double-jump silhouette and sounds clear.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const R = fx.p.ringRadius * k;
  const fadeShare = fx.p.ringFade;
  const widthScale = fx.p.ringWidth;
  const lobes = Math.round(fx.p.lobes);
  const lift = fx.p.liftHeight * k;
  const puffScale = fx.p.puffSize;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  // Flat themes enlarge small sprites via `chunk`; tame it slightly for puffs so they stay in proportion to the ring.
  const puffBase = puffScale / Math.sqrt(fx.look.chunk);

  // ---- 1. Underfoot compression pop (`flash`): snappy heel air-kick cushion that snaps hollow at t = 0.
  const popDur = calm ? 0.13 : 0.1;
  fx.shape(disc, {
    name: 'flash', space: 'ground', pos: [0, -0.18], dur: popDur,
    size: ramp(0.28 * R, (calm ? 0.56 : 0.66) * R, ease.outCubic),
    color: 'primary', color2: 'core', glow: soft ? 0.9 : 0,
    alpha: flat ? 1 : fall(0.2, ease.out),
    p: {
      radius: flat ? ramp(0.84, 0.12, ease.in) : ramp(0.82, 0.9, ease.out),
      hole: flat ? ramp(0, 0.78, ease.out) : ramp(0, 0.78, ease.outCubic),
      bloom: soft ? 0.7 : 0,
    },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'flash', space: 'ground', pos: [0, -0.18], dur: calm ? 0.15 : 0.12,
      size: ramp(0.45 * R, 0.82 * R, ease.outCubic),
      color: 'primary', color2: 'core', glow: 1,
      alpha: calm ? keys([0, 0], [0.22, 0.48], [1, 0]) : ramp(0.68, 0, ease.out),
      p: { power: 1.85 },
    });
  }

  // ---- 2. Crisp compressed-air ring (`ring`): hollow scalloped ring puffing outward beneath the heels.
  const ringDur = Math.min(DURATION - 0.04, 0.08 + (calm ? 0.32 : 0.29) * fadeShare);
  const ringQuad = R * ROOM;
  const peakW = Math.min(0.25, pix ? 0.12 + 0.07 * widthScale : (0.148 * widthScale) / ROOM);
  const billowAmt = (calm ? 0.055 : 0.084) * (0.72 + 0.28 * widthScale);

  fx.shape(airPuffRing, {
    name: 'ring', space: 'ground', pos: [0, -0.2], at: 0.012, dur: ringDur, size: ringQuad,
    color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.82 : 0,
    alpha: flat ? 1 : keys([0, 0.95], [0.24, 1], [1, 0]),
    p: {
      radius: ramp(0.22 / ROOM, 0.88 / ROOM, calm ? ease.out : ease.outCubic),
      width: flat
        ? keys([0, peakW * 0.95], [0.24, peakW], [0.76, peakW * 0.68], [0.86, 0], [1, 0])
        : ramp(peakW, peakW * 0.24, ease.out),
      lobes,
      billow: ramp(billowAmt * 0.55, billowAmt, ease.out),
      haze: soft ? 0.24 + 0.28 * fadeShare : 0,
      bloom: soft ? 0.74 : 0,
    },
  });

  // Subtle compressed-air optical distortion on hosts that provide a scene image.
  if (!calm) {
    fx.post(ripple, {
      name: 'ring', anchored: true, at: 0.012, dur: Math.min(DURATION - 0.04, ringDur + 0.05),
      alpha: fall(0.25, ease.out), fallback: 'none',
      p: { radius: ramp(0.25 * R, 1.12 * R, ease.outCubic), width: ramp(0.22 * R, 0.4 * R), strength: 0.085 * R },
    });
  }

  // ---- 3. Widening vanishing haze (`haze`): softer trailing echo ring + dissipating outer mist.
  const hazeAt = 0.04;
  const hazeDur = Math.min(DURATION - hazeAt - 0.03, 0.14 + 0.22 * fadeShare);
  const hazeQuad = R * ROOM * 1.12;
  const hazePeakW = Math.min(0.22, pix ? 0.11 + 0.055 * widthScale : (0.118 * widthScale) / ROOM);

  fx.shape(airPuffRing, {
    name: 'haze', space: 'ground', pos: [0, -0.22], at: hazeAt, dur: hazeDur, size: hazeQuad,
    color: 'secondary', color2: 'primary', color3: 'accent', glow: soft ? 0.52 : 0,
    alpha: flat ? 1 : keys([0, 0], [0.18, 0.6 + 0.18 * fadeShare], [1, 0]),
    p: {
      radius: ramp(0.36 / ROOM, 0.92 / ROOM, ease.out),
      width: flat
        ? keys([0, 0], [0.16, hazePeakW], [0.72, hazePeakW * 0.68], [0.82, 0], [1, 0])
        : ramp(hazePeakW * 0.9, hazePeakW * 0.26, ease.out),
      lobes: Math.max(4, lobes - 1),
      billow: ramp(billowAmt * 0.7, billowAmt * 1.15, ease.out),
      haze: soft ? 0.36 + 0.32 * fadeShare : 0,
      bloom: soft ? 0.5 : 0,
    },
  });

  // Soft lingering haze motes drifting gently outward and upward as the compressed air dissolves.
  const hazeLifeMax = Math.min(DURATION - 0.08, 0.18 + 0.2 * fadeShare);
  const hazeLifeMin = Math.max(0.12, hazeLifeMax * 0.68);
  fx.sprites({
    name: 'haze', sprite: 'mote', at: 0.05, emit: 0.04,
    count: Math.max(5, Math.round(fx.p.puffCount * 0.55)) * n,
    life: [hazeLifeMin, hazeLifeMax],
    from: { shape: 'ring', r: R * 0.56, at: [0, -0.14] },
    speed: calm ? [0.5 * R, 1.0 * R] : [0.9 * R, 1.8 * R],
    drag: 4.0,
    gravity: -1.4 * lift,
    size: [0.08 * puffBase, 0.14 * puffBase],
    sizeOver: flat
      ? keys([0, 0.55], [0.2, 1], [0.66, 0.62], [0.68, 0])
      : keys([0, 0.4], [0.22, 1], [1, 0.18]),
    alpha: soft ? 0.76 : 1,
    alphaOver: flat ? fade(0, 0) : fade(0.12, 0.46),
    color: 'secondary', glow: soft ? 0.68 : 0,
  });

  // ---- 4. Billowing heel air puffs (`puffs`): bold outward cloud ring right under the heels.
  const puffLifeMax = Math.min(DURATION - 0.05, 0.2 + 0.2 * fadeShare);
  const puffLifeMin = Math.max(0.14, puffLifeMax * 0.66);
  fx.sprites({
    name: 'puffs', space: 'ground', sprite: 'puff', at: 0.008, emit: calm ? 0.05 : 0.028,
    count: fx.p.puffCount * n,
    life: [puffLifeMin, puffLifeMax],
    from: { shape: 'ring', r: R * 0.3, at: [0, -0.18] },
    spread: 0.24,
    speed: calm ? [1.35 * R, 2.35 * R] : [2.3 * R, 3.85 * R],
    drag: calm ? 3.8 : 5.2,
    size: [0.24 * puffBase, 0.38 * puffBase],
    sizeOver: flat
      ? keys([0, 0.52], [0.18, 1.08], [0.64, 0.64], [0.68, 0])
      : keys([0, 0.38], [0.22, 1.18], [1, 0.32]),
    rot: [0, 6.28],
    spin: calm ? [-0.8, 0.8] : [-2.2, 2.2],
    alpha: soft ? 0.88 : 1,
    alphaOver: flat ? fade(0, 0) : fade(0.08, 0.45),
    color: ['core', 'primary', 'secondary', 'secondary'],
    glow: soft ? 0.52 : 0,
  });

  // ---- 5. Upward boost sparks (`sparks`): buoyant streaks launching high above the heel ring.
  if (fx.p.boostSparks >= 1) {
    const sparkSize = pix ? [0.065, 0.09] as const : [0.065, 0.105] as const;
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: 0.01, emit: calm ? 0.065 : 0.045,
      count: fx.p.boostSparks * n,
      life: [0.2, 0.38],
      from: { shape: 'box', w: R * 1.05, h: 0.22, at: [0, -0.02] },
      dir: UP,
      spread: calm ? 0.3 : 0.56,
      speed: calm ? [2.1 * lift, 3.2 * lift] : [3.3 * lift, 5.4 * lift],
      drag: 2.8,
      gravity: -(calm ? 3.2 : 6.0) * lift,
      size: sparkSize,
      aspect: calm ? [2.0, 3.0] : [2.6, 4.4],
      sizeOver: flat
        ? keys([0, 0.55], [0.16, 1], [0.68, 0.6], [0.71, 0])
        : keys([0, 0.4], [0.15, 1], [1, 0.18]),
      alphaOver: flat ? fade(0, 0) : fade(0.05, 0.34),
      color: ['core', 'accent', 'accent', 'primary'],
      glow: 1,
    });
  }

  // ---- 6. Upward slipstream lift arcs (`gusts`): tall, luminous air-lift ribbons soaring above the heels.
  const gustDur = calm ? 0.3 : 0.25;
  const gustW = (0.115 + 0.045 * widthScale) * (flat ? Math.sqrt(fx.look.chunk) : 1);
  for (const side of [-1, 1] as const) {
    fx.ribbon({
      name: 'gusts', at: 0.015, dur: gustDur,
      path: (s, u) => {
        const climb = ease.outCubic(u);
        const baseX = side * R * (0.58 + 0.16 * climb);
        const x = baseX * (1 - 0.5 * s) + side * Math.sin(s * Math.PI) * 0.16 * R;
        const y = -0.14 + s * lift * (0.95 + 0.52 * climb);
        return [x, y];
      },
      head: ramp(0.22, 1, ease.outCubic),
      tail: ramp(0, 1, ease.inCubic),
      width: keys([0, gustW * 0.48], [0.22, gustW], [0.72, gustW * 0.38], [0.92, 0], [1, 0]),
      taper: (s) => Math.sin(s * Math.PI),
      color: ['secondary', 'accent', 'core'],
      alpha: flat ? 1 : fall(0.62, ease.out),
      glow: soft ? 0.92 : 0,
      segments: 14,
    });
  }

  // ---- 7. Light, feel and sound.
  fx.light({
    name: 'light', pos: [0, -0.05], dur: 0.22, color: 'primary',
    intensity: calm ? keys([0, 0], [0.25, 0.9], [1, 0]) : ramp(1.4, 0, ease.out),
    radius: R * 2.8,
  });
  fx.feel(calm ? { hitstop: 0 } : { shake: 0.08, zoom: 0.015 });
  fx.sound('whoosh', { volume: 0.72, pitch: 1.28 });
  fx.sound('pop', { at: 0.02, volume: 0.42, pitch: 1.35 });
  fx.sound('sparkle', { at: 0.05, volume: 0.28, pitch: 1.18 });
}

export default defineEffect({
  id: 'buff.double-jump-air-puff',
  title: 'Double Jump Air Puff',
  category: 'buff',
  source: 'double-jump-air-puff/heel-puff-ring-spreads',
  use: 'A character fires a mid-air second jump: play it beneath their heels to mark the air kick and upward boost.',
  find: {
    en: ['double jump', 'air puff', 'air jump', 'mid-air jump', 'jump ring', 'heel puff', 'air kick', 'platformer jump', 'boost puff'],
    zh: ['二段跳', '空中跳跃', '气环', '踏空气浪', '踩气', '滞空跳', '喷气圈'],
  },
  events: ['jump'],
  timing: 'once',
  duration: DURATION,
  extent: 2.3,
  center: [0, 0.45],
  // At max params (ringRadius 2.3, liftHeight 2.2, puffSize 1.65) the outer haze quad reaches ~3.56 units horizontally
  // and upward boost sparks climb to ~3.6 units above the origin (~3.15 above center).
  extentMax: 4.1,
  elemental: true,
  needs: ['scene-image'],
  params: {
    ringRadius: { default: 1.25, min: 0.65, max: 2.3, about: 'How wide the compressed air ring spreads beneath the heels, in units.' },
    puffCount: { default: 12, min: 4, max: 28, about: 'How many billowing air puff clouds burst outward around the heel ring.' },
    ringFade: { default: 0.7, min: 0.4, max: 1.0, about: 'How long the air ring and widening haze linger before vanishing: 0.4 snaps gone, 1 hangs soft.' },
    ringWidth: { default: 1.0, min: 0.5, max: 1.8, about: 'Thickness of the compressed air ring band: 0.5 is a crisp razor ring, 1.8 a thick cushion of air.' },
    lobes: { default: 8, min: 4, max: 12, about: 'Number of scalloped air-puff billows around the ring; rounded to a whole number.' },
    boostSparks: { default: 10, min: 0, max: 26, about: 'How many upward boost sparks streak up from the heels; 0 for none.' },
    liftHeight: { default: 1.3, min: 0.55, max: 2.2, about: 'How high the upward boost sparks and slipstream arcs climb above the heels, in units.' },
    puffSize: { default: 1.0, min: 0.55, max: 1.65, about: 'Size of the outward heel puff clouds, as a share of the usual cloud size.' },
  },
  variants: {
    feather: {
      about: 'A light, airy double jump: a fine pale-blue ring, small soft puffs and high floating sparks for nimble characters.',
      colors: ['#b8f0ff', '#5cb8ff', '#fff0a6', '#ffffff'],
      params: { ringRadius: 1.05, ringWidth: 0.65, puffCount: 8, puffSize: 0.7, boostSparks: 16, liftHeight: 1.85, ringFade: 0.9 },
      speed: 0.85,
    },
    rocket: {
      about: 'A fiery thruster boost: a wide, punchy amber-orange blast ring with chunky puffs and intense upward sparks.',
      colors: ['#ff6d2e', '#c72614', '#ffe047', '#fff8d6'],
      params: { ringRadius: 1.65, ringWidth: 1.5, puffCount: 22, puffSize: 1.35, boostSparks: 24, liftHeight: 1.9, lobes: 6 },
      shake: 2,
    },
    windStep: {
      about: 'A crisp martial-arts air step: razor-thin scalloped emerald wind rings and sharp slipstreams with no puff clouds.',
      colors: ['#5cffb8', '#1f9e7a', '#d2ff6b', '#f2fff8'],
      params: { ringRadius: 1.55, ringWidth: 0.6, lobes: 10, boostSparks: 14, liftHeight: 1.7, ringFade: 0.55 },
      parts: { puffs: { off: true } },
      speed: 1.25,
    },
    compact: {
      about: 'A tight, snappy mini air puff for rapid multi-jumps or small characters, with no upward slipstream arcs.',
      scale: 0.72,
      speed: 1.3,
      params: { ringRadius: 0.85, puffCount: 7, puffSize: 0.75, boostSparks: 5, liftHeight: 0.75, ringFade: 0.5 },
      parts: { gusts: { off: true } },
    },
    heavy: {
      about: 'A dramatic heavy air-kick shockwave: a wide, thick, slow-fading pressure cushion with dense billowing clouds.',
      colors: ['#b48cff', '#4f36b8', '#78f0ff', '#f7f2ff'],
      params: { ringRadius: 2.0, ringWidth: 1.65, puffCount: 24, puffSize: 1.45, lobes: 12, boostSparks: 12, liftHeight: 1.4, ringFade: 1.0 },
      speed: 0.8,
      shake: 1.8,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
