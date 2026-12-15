import { bump, clamp01, defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  harpsichordApexShimmer,
  harpsichordHopper,
  harpsichordJackBody,
  harpsichordString,
  harpsichordTipOutline,
} from '../../shapes/ambient-harpsichord-jack-plucks.ts';

type Params =
  | 'liftHeight'
  | 'riseSpeed'
  | 'jackWidth'
  | 'hopperWidth'
  | 'shimmerSize'
  | 'outlineGlow'
  | 'fibreCount'
  | 'glintCount';

/**
 * Shared builder for normal and reduced-motion (`calm`) plays.
 * A thin wooden harpsichord jack rises straight up through its hopper slot with a pale luminous tip outline,
 * pauses at the top of its travel with a soft shimmer against the string, then falls back as the outline fades.
 */
function buildJack(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Spatial layout: hopper rail at the bottom, jack rising straight up through its slot to the string line.
  const hopperY = -0.62 * k;
  const hopperHalfW = fx.p.hopperWidth * 0.5 * k;
  const hopperQuad = hopperHalfW / 0.82;
  const railHalfH = Math.min(0.42, (0.20 * k) / hopperQuad);
  const mouthY = hopperY + railHalfH * hopperQuad;

  const jackHalfW = fx.p.jackWidth * 0.5 * k;
  const travel = fx.p.liftHeight * k;
  const restTipY = mouthY + 0.08 * k;
  const apexTipY = mouthY + travel;
  const wireY = apexTipY - 0.11 * k;

  // Shared square quad for the rising jack body and its pale tip outline so both align sub-pixel to the hopper slot.
  const jackMidY = (mouthY + apexTipY) * 0.5 + 0.08 * k;
  const jackQuad = Math.max(0.85 * k, (apexTipY - mouthY) * 0.5 + 0.36 * k);
  const clipUvY = (mouthY - jackMidY) / jackQuad;
  const jackHalfWUv = jackHalfW / jackQuad;
  const jackLenUv = (travel + 0.34 * k) / jackQuad;

  // Choreography inside duration (1.35 s), driven by riseSpeed so faster speeds reach apex sooner and drop crisper.
  const totalDur = fx.duration;
  const riseStart = 0.05;
  const riseDur = Math.max(0.24, Math.min(0.64, 0.46 / fx.p.riseSpeed));
  const pauseDur = calm ? 0.32 : 0.28;
  const tApex = riseStart + riseDur;
  const tFall = tApex + pauseDur;
  const tLand = Math.min(1.26, tFall + 0.34);

  // World Y of the jack's top tip at effect time t (seconds).
  const tipAt = (t: number): number => {
    if (t <= riseStart) return restTipY;
    if (t < tApex) {
      const f = (t - riseStart) / riseDur;
      return restTipY + (apexTipY - restTipY) * ease.outCubic(f);
    }
    if (t <= tFall) {
      // Subtle micro-settle breath during the apex pause (still in reduced motion).
      const p = (t - tApex) / pauseDur;
      const micro = calm ? 0 : Math.sin(p * Math.PI) * 0.018 * k;
      return apexTipY + micro;
    }
    if (t < tLand) {
      const f = (t - tFall) / Math.max(0.05, tLand - tFall);
      return apexTipY - (apexTipY - restTipY) * ease.inOut(f);
    }
    return restTipY;
  };

  // Clean opening and closing envelope for the static keyboard action frame (hopper + string wire).
  const frameDur = 1.32;
  const frameReveal = (u: number): number => {
    if (u < 0.09) return ease.outCubic(u / 0.09);
    if (u > 0.86) return 1 - ease.in((u - 0.86) / 0.14);
    return 1;
  };

  // ---- 1. Taut horizontal bronze string wire stretched across the upper pluck line.
  const wireQuad = hopperQuad * 1.14;
  const wirePeakW = (flat ? 0.068 : 0.046) * Math.sqrt(chunk);
  fx.shape(harpsichordString, {
    name: 'stringLine',
    at: 0,
    dur: frameDur,
    pos: [0, wireY],
    size: wireQuad,
    color: 'accent',
    color2: fx.recoloured('stringLine', true) ? 'accent' : 'core',
    color3: 'primary',
    alpha: flat ? 1 : keys([0, 0], [0.08, 0.92], [0.86, 0.88], [1, 0]),
    glow: 0.55,
    p: {
      span: 0.88,
      width: (u) => {
        const t = u * frameDur;
        const rev = frameReveal(u);
        const pluck = t >= tApex - 0.05 && t <= tFall + 0.25 ? 1 + 0.28 * bump(0.35)(clamp01((t - (tApex - 0.05)) / (pauseDur + 0.30))) : 1;
        return wirePeakW * rev * pluck;
      },
      vib: (u) => {
        if (calm) return 0;
        const t = u * frameDur;
        if (t < tApex - 0.04) return 0;
        const dt = t - (tApex - 0.04);
        return 0.048 * Math.exp(-dt * 4.5);
      },
      phase: (u) => (u * frameDur - tApex) * 44.0,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Soft pause shimmer blooming around the jack tip at the top of its travel.
  const shimmerAt = Math.max(0.12, tApex - 0.07);
  const shimmerDur = Math.min(totalDur - shimmerAt - 0.03, pauseDur + 0.34);
  const shimmerQuad = (0.58 * fx.p.shimmerSize * k) / 0.82;
  const shimmerPeakW = (flat ? 0.125 : 0.115) * Math.sqrt(chunk);
  fx.shape(harpsichordApexShimmer, {
    name: 'topShimmer',
    at: shimmerAt,
    dur: shimmerDur,
    pos: [0, apexTipY - 0.04 * k],
    size: (u) => shimmerQuad * (0.72 + 0.28 * ease.outCubic(clamp01(u / 0.32))),
    color: 'accent',
    color2: fx.recoloured('topShimmer', true) ? 'primary' : 'core',
    color3: 'primary',
    alpha: flat ? 1 : keys([0, 0], [0.22, 0.92], [0.58, 0.86], [1, 0]),
    glow: 0.72,
    p: {
      radius: 0.84,
      width: (u) => {
        if (u < 0.24) return shimmerPeakW * ease.outCubic(u / 0.24);
        if (u < 0.56) return shimmerPeakW;
        const tail = (u - 0.56) / 0.44;
        return shimmerPeakW * (1 - ease.inOut(clamp01(flat ? tail / 0.92 : tail)));
      },
      breath: (u) => (calm ? 0.75 : 0.65 + 0.35 * Math.sin(u * Math.PI * 2.5)),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 3. Thin wooden jack rising straight up through its hopper slot and falling back.
  const jackDur = Math.min(1.30, tLand + 0.04);
  fx.shape(harpsichordJackBody, {
    name: 'woodenJack',
    at: 0.02,
    dur: jackDur - 0.02,
    pos: [0, jackMidY],
    size: jackQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0], [0.06, 1], [0.92, 1], [1, 0]),
    glow: 0.22,
    p: {
      halfW: jackHalfWUv,
      tipY: (u) => {
        const t = 0.02 + u * (jackDur - 0.02);
        return (tipAt(t) - jackMidY) / jackQuad;
      },
      length: jackLenUv,
      clipY: clipUvY,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 4. Pale glowing outline tracing the jack's tip as it rises, shimmering at apex, fading as it falls back.
  const outlineEnd = Math.min(jackDur, tFall + 0.24);
  const outlineDur = Math.max(0.28, outlineEnd - 0.04);
  const outlinePeakW = (flat ? 0.054 : 0.042) * Math.sqrt(chunk) * fx.p.outlineGlow;
  fx.shape(harpsichordTipOutline, {
    name: 'tipOutline',
    at: 0.04,
    dur: outlineDur,
    pos: [0, jackMidY],
    size: jackQuad,
    color: fx.recoloured('tipOutline', true) ? 'primary' : 'core',
    color2: 'primary',
    color3: 'accent',
    alpha: flat
      ? 1
      : (u) => {
          const t = 0.04 + u * outlineDur;
          if (u < 0.14) return ease.outCubic(u / 0.14);
          if (t <= tFall) return 0.96;
          // Outline fades smoothly away as the jack starts to fall back.
          return 0.96 * (1 - ease.inOut(clamp01((t - tFall) / Math.max(0.06, outlineEnd - tFall))));
        },
    glow: 0.78,
    p: {
      halfW: jackHalfWUv,
      tipY: (u) => {
        const t = 0.04 + u * outlineDur;
        return (tipAt(t) - jackMidY) / jackQuad;
      },
      width: (u) => {
        const t = 0.04 + u * outlineDur;
        if (u < 0.14) return outlinePeakW * ease.outCubic(u / 0.14);
        if (t <= tFall) return outlinePeakW;
        const dropF = clamp01((t - tFall) / Math.max(0.06, outlineEnd - tFall));
        return outlinePeakW * (1 - ease.inOut(flat ? clamp01(dropF / 0.92) : dropF));
      },
      clipY: clipUvY,
      pulse: (u) => {
        const t = 0.04 + u * outlineDur;
        if (t < tApex - 0.06 || t > tFall + 0.08) return 0;
        return bump(0.5)(clamp01((t - (tApex - 0.06)) / (pauseDur + 0.14)));
      },
      solid: flat ? 1 : 0,
    },
  });

  // ---- 5. Carved wooden hopper register rail & felt guide bushings at the bottom of the keyboard action.
  // Drawn after the jack body so the hopper lip cleanly frames the slot where the jack emerges.
  fx.shape(harpsichordHopper, {
    name: 'hopperRail',
    at: 0,
    dur: frameDur,
    pos: [0, hopperY],
    size: hopperQuad,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0], [0.08, 1], [0.90, 1], [1, 0]),
    glow: 0.16,
    p: {
      halfW: 0.82,
      halfH: railHalfH,
      slotW: Math.min(0.24, (jackHalfW * 1.16) / hopperQuad),
      reveal: frameReveal,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 6. Fine guide-cloth fibres and case dust brushed off the hopper slot, settling back down under real gravity.
  if (fx.p.fibreCount >= 1) {
    const fibreEmit = Math.min(0.45, riseDur * 0.85);
    fx.sprites({
      name: 'clothFibres',
      at: riseStart + 0.03,
      emit: fibreEmit,
      sprite: 'mote',
      count: fx.p.fibreCount * fx.intensity,
      life: [0.36, 0.56],
      from: {
        shape: 'line',
        from: [-jackHalfW * 1.8, mouthY + 0.05 * k],
        to: [jackHalfW * 1.8, mouthY + 0.09 * k],
      },
      dir: Math.PI * 0.5,
      spread: 2.2,
      speed: calm ? [0.22, 0.45] : [0.42, 0.92],
      gravity: 1.9,
      drag: 1.7,
      wobble: calm ? undefined : { amp: 0.12, freq: 2.6 },
      size: flat ? (pixel ? [0.052, 0.072] : [0.044, 0.066]) : [0.05, 0.088],
      sizeOver: bump(0.32),
      ...(flat ? {} : { alphaOver: bump(0.32) }),
      color: fx.recoloured('clothFibres', true) ? ['primary', 'secondary'] : ['secondary', 'accent', 'primary'],
      glow: 0.45,
    });
  }

  // ---- 7. Delicate harmonic glints blooming around the jack tip during the apex pause shimmer.
  if (fx.p.glintCount >= 1) {
    fx.sprites({
      name: 'pluckGlints',
      at: Math.max(0.14, tApex - 0.03),
      emit: Math.min(0.28, pauseDur),
      sprite: 'flare',
      count: fx.p.glintCount * fx.intensity,
      life: [0.22, 0.38],
      from: { shape: 'disc', r: 0.26 * k, at: [0, apexTipY - 0.05 * k] },
      speed: calm ? [0.06, 0.18] : [0.18, 0.55],
      drag: 3.0,
      gravity: 0.8,
      size: flat ? [0.065, 0.105] : [0.075, 0.135],
      sizeOver: bump(0.3),
      ...(flat ? {} : { alphaOver: bump(0.3) }),
      rot: [0, TAU],
      spin: calm ? 0 : [-2.6, 2.6],
      color: fx.recoloured('pluckGlints', true) ? ['primary', 'accent'] : ['core', 'primary', 'accent'],
      glow: 0.95,
    });
  }

  // ---- 8. Warm harmonic light at apex pause, subtle feel, and harpsichord mechanism sounds.
  fx.light({
    name: 'topShimmer',
    at: shimmerAt,
    dur: shimmerDur,
    pos: [0, apexTipY],
    color: 'accent',
    radius: (1.5 + 0.9 * fx.p.shimmerSize) * k,
    intensity: (u) => (0.9 + 0.65 * fx.p.shimmerSize) * fx.intensity * bump(0.38)(u),
  });

  if (!calm) {
    fx.feel({ at: tApex, zoom: 0.018 });
  }
  fx.sound('whoosh', { at: riseStart, pitch: 1.55, volume: 0.28 });
  fx.sound('sparkle', { at: tApex, pitch: 1.4, volume: 0.55 });
  fx.sound('pop', { at: Math.min(1.28, tLand), pitch: 0.85, volume: 0.3 });
}

export default defineEffect({
  id: 'ambient.harpsichord-jack-plucks',
  title: 'Harpsichord Jack Plucks',
  category: 'ambient',
  use: 'Play for an antique keyboard note, clockwork musical trigger or harpsichord action: a wooden jack rises through its hopper with a pale outline, shimmers at apex and drops back.',
  find: {
    en: ['harpsichord', 'wooden jack', 'hopper', 'plectrum', 'keyboard action', 'pluck', 'pale outline', 'shimmer'],
    zh: ['羽管键琴', '拨弦木杆', '琴键机关', '微光轮廓', '拨弦'],
  },
  events: ['ui.select'],
  timing: 'once',
  duration: 1.35,
  center: [0, 0.20],
  extent: 1.35,
  // At max liftHeight (1.85), shimmerSize (1.8) and hopperWidth (2.2), topShimmer reaches y ~2.68 (2.48 from center).
  extentMax: 2.65,
  source: 'harpsichord-jack-plucks/hopper-jack-rising-lift',
  params: {
    liftHeight: {
      default: 1.2,
      min: 0.6,
      max: 1.85,
      about: 'How high in units the thin wooden jack rises straight up out of its hopper slot.',
    },
    riseSpeed: {
      default: 1.0,
      min: 0.55,
      max: 1.75,
      about: 'How briskly the wooden jack climbs to its top shimmer pause before falling back.',
    },
    jackWidth: {
      default: 0.27,
      min: 0.14,
      max: 0.38,
      about: 'Width in units of the rising wooden jack shaft and its pale tip outline.',
    },
    hopperWidth: {
      default: 1.45,
      min: 0.9,
      max: 2.2,
      about: 'Horizontal span in units of the wooden hopper register rail and overhead string wire.',
    },
    shimmerSize: {
      default: 1.0,
      min: 0.45,
      max: 1.8,
      about: 'Size and reach of the soft harmonic shimmer blooming at the top of the jack travel.',
    },
    outlineGlow: {
      default: 1.0,
      min: 0.45,
      max: 1.85,
      about: 'Stroke weight and luminous glow of the pale outline crowning the rising jack tip.',
    },
    fibreCount: {
      default: 12,
      min: 0,
      max: 28,
      about: 'How many fine cloth fibres and dust motes brush off the hopper slot during the lift; 0 for none.',
    },
    glintCount: {
      default: 10,
      min: 0,
      max: 24,
      about: 'How many delicate sparkle flares bloom around the jack tip during its top pause; 0 for none.',
    },
  },
  variants: {
    candlelightSalon: {
      about: 'A warm candlelit walnut action with a tall, unhurried rise and a broad golden apex shimmer.',
      colors: ['#f5d293', '#8c4e24', '#ffb84d', '#fff9e6'],
      params: { liftHeight: 1.55, riseSpeed: 0.72, shimmerSize: 1.55, fibreCount: 20, glintCount: 14 },
      speed: 0.85,
    },
    quillStaccato: {
      about: 'A brisk silver-blue treble pluck with a rapid snap rise, vivid tip outline and crisp glints.',
      colors: ['#c7ecff', '#2c5ba8', '#ff8f59', '#ffffff'],
      params: { liftHeight: 0.95, riseSpeed: 1.65, outlineGlow: 1.65, fibreCount: 0, glintCount: 20 },
      speed: 1.22,
      parts: { clothFibres: { off: true } },
    },
    velvetLute: {
      about: 'A muted rose-and-plum lute stop with a broad wooden jack, gentle low lift and soft drifting felt fibres.',
      colors: ['#e8a6c4', '#6d305c', '#ffd180', '#fff0f7'],
      params: { liftHeight: 0.85, jackWidth: 0.34, hopperWidth: 1.9, shimmerSize: 0.75, fibreCount: 24, glintCount: 6 },
      volume: 0.7,
      pitch: 0.82,
    },
    trebleMini: {
      about: 'A compact, delicate treble jack for fine upper-register notes with slim profile and light particles.',
      scale: 0.74,
      params: { liftHeight: 0.8, jackWidth: 0.18, hopperWidth: 1.05, shimmerSize: 0.7, fibreCount: 6, glintCount: 6 },
      pitch: 1.35,
      volume: 0.65,
    },
  },
  build(fx) {
    buildJack(fx, false);
  },
  reduced(fx) {
    buildJack(fx, true);
  },
});
