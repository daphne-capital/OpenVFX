import { defineEffect, ease, fade, fall, keys, pulse, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { staticArcs, staticBolt, staticRim } from '../../shapes/crackle.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'arcRate' | 'reach' | 'arcs' | 'rim' | 'jag' | 'grounding' | 'motes' | 'height';

const UP = Math.PI / 2;
/** Two seconds: a whole number of drawings at 15 fps (toon) and 12 fps (pixel), so stepped loops never stutter. */
const PERIOD = 2;
/** Seconds the opening solid rim takes in flat themes before handing off cleanly to the standing rim. */
const OPEN = 0.16;
/** Seconds the release takes after stop(): enough room for the final upward arc to leap and thin away cleanly. */
const RELEASE = 0.5;
/** Margin multiplier for ground contact rings so soft glow never touches the quad border. */
const RING_ROOM = 1.28;

/**
 * Shared builder for normal and reduced-motion playback. `calm` slows the arc flicking well below the flash
 * limit, removes rapid wobble and camera shake, and keeps the silhouette rim and steady arcs legible.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.reach;
  const H = fx.p.height;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const jitterBoost = 1 + 0.35 * fx.look.jitter;
  // Flat themes have no glow halo to widen a thin line, so line weight scales directly with chunk there.
  const lineWeight = flat ? chunk * 1.25 : 1;

  // Character body silhouette anchored at the feet (0, 0), centred vertically at bodyMidY.
  const bodyRx = 0.5 * R;
  const bodyRy = 0.48 * H;
  const bodyMidY = 0.52 * H;

  // Thin bright electric rim hugging the body silhouette, with tight halo so individual arcs stay sharp over it.
  const rimWidth = 0.036 * fx.p.rim * lineWeight;
  const rimHalo = 0.13 * R + rimWidth * 1.6;
  const rimHw = bodyRx * 1.24 + rimHalo + 0.22;
  const rimHh = bodyRy * 1.12 + rimHalo + 0.22;
  const rimSpec = {
    hw: rimHw, hh: rimHh, rx: bodyRx, ry: bodyRy, width: rimWidth,
    shimmer: (calm ? 0.008 : 0.024 * jitterBoost) * R,
    halo: rimHalo, glow: 0.78,
  };

  // Close curves for standing layers: shrink width to zero first, then collapse quad size unseen so nothing lingers.
  const closeRimSize = keys([0, 1], [0.12, 1.04], [0.4, 0.72], [0.48, 0]);
  const closeRimWidth = keys([0, 1], [0.08, 1.15], [0.36, 0]);
  const closeArc = { size: keys([0, 1], [0.28, 1], [0.34, 0]), p: { width: keys([0, 1], [0.26, 0]) } };
  const closeGround = { size: keys([0, 1], [0.24, 1], [0.3, 0]), p: { width: keys([0, 1], [0.22, 0]) } };
  const closeParticles = { size: keys([0, 1], [0.32, 0]) };

  // ---- 1. Opening ground snap ring + solid rim intro (on flat themes)
  if (flat) {
    const grow = (u: number): number => 0.55 + 0.45 * ease.outBack(u);
    fx.shape(staticRim, {
      name: 'rim', loop: false, dur: OPEN, pos: [0, bodyMidY],
      size: [(u) => rimHw * grow(u), (u) => rimHh * grow(u)],
      color: 'core', color2: 'primary', color3: 'secondary', glow: 0.6,
      p: { ...rimSpec, width: ramp(rimWidth * 1.35, rimWidth) },
      close: { size: closeRimSize, p: { width: closeRimWidth } },
    });
    fx.shape(solidRing, {
      name: 'groundArc', loop: false, space: 'ground', dur: 0.26, size: 1.05 * R * RING_ROOM,
      color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp(0.28 / RING_ROOM, 0.88 / RING_ROOM, ease.outCubic), width: ramp(0.14 / RING_ROOM, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'groundArc', loop: false, space: 'ground', dur: 0.3, size: 1.05 * R * RING_ROOM,
      color: 'primary', color2: 'core', glow: 0.85, alpha: fall(0.22, ease.out),
      p: { radius: ramp(0.28 / RING_ROOM, 0.88 / RING_ROOM, ease.outCubic), width: ramp(0.14 / RING_ROOM, 0.03 / RING_ROOM, ease.out) },
    });
  }

  // ---- 2. Standing thin bright rim glowing around the body
  fx.shape(staticRim, {
    name: 'rim', at: flat ? OPEN : 0, pos: [0, bodyMidY], size: [rimHw, rimHh],
    color: 'core', color2: 'primary', color3: 'secondary', glow: 0.8,
    p: rimSpec,
    close: { size: closeRimSize, p: { width: closeRimWidth } },
  });

  // ---- 3. Short jagged arcs flicking across the body's outline and above the shoulders and head (3 to 6 at a time)
  const jag = 0.16 * fx.p.jag * Math.sqrt(R) * jitterBoost;
  const arcWidth = 0.03 * lineWeight * (0.78 + 0.22 * Math.sqrt(R));
  const arcHalo = 0.12 * R + 0.05;
  const arcHw = bodyRx * 1.48 + 0.56 * R + jag + arcHalo;
  const arcHh = bodyRy * 1.28 + 0.54 * R + jag + arcHalo;
  const arcCount = calm ? Math.min(3, Math.round(fx.p.arcs)) : Math.round(fx.p.arcs);
  const arcSlots = calm ? 2 : Math.round(fx.p.arcRate);
  fx.shape(staticArcs, {
    name: 'arcs', at: flat ? OPEN : 0, pos: [0, bodyMidY], size: [arcHw, arcHh],
    color: 'core', color2: 'primary', color3: 'accent', glow: 0.95,
    p: {
      hw: arcHw, hh: arcHh, rx: bodyRx, ry: bodyRy, reach: R,
      count: arcCount, slots: arcSlots, width: arcWidth, jag, halo: arcHalo, glow: 0.9,
    },
    close: closeArc,
  });

  // ---- 4. Occasional grounding arcs snapping down to the floor + gravity-driven floor sparks
  const groundScale = fx.p.grounding;
  const gxL = -R * fx.rand.range(0.76, 1.08);
  const gxR = R * fx.rand.range(0.76, 1.08);
  if (groundScale > 0.01) {
    const startY = 0.48 * H;
    const gMidY = startY * 0.5 + 0.08;
    const gJag = 0.15 * fx.p.jag * Math.sqrt(R);
    const gHw = Math.max(Math.abs(gxL), Math.abs(gxR)) + gJag * 1.8 + 0.36;
    const gHh = startY * 0.65 + gJag + 0.36;
    const gWBase = 0.034 * lineWeight * (0.65 + 0.45 * groundScale);

    // Two distinct strikes per 2 s period: left at u = 0.16..0.34 (0.32..0.68 s), right at u = 0.66..0.84 (1.32..1.68 s).
    const strikeEnv = (u: number): number => {
      const local = u < 0.5 ? (u - 0.16) / 0.18 : (u - 0.66) / 0.18;
      if (local <= 0 || local >= 1) return 0;
      if (local < 0.14) return ease.out(local / 0.14);
      if (local < 0.62) return 1;
      return 1 - ease.in((local - 0.62) / 0.38);
    };
    const strikeReach = (u: number): number => {
      const local = u < 0.5 ? (u - 0.16) / 0.18 : (u - 0.66) / 0.18;
      if (local <= 0 || local >= 1) return 0;
      return calm ? 1 : Math.min(1, local / 0.16);
    };

    fx.shape(staticBolt, {
      name: 'groundArc', pos: [0, gMidY], size: [gHw, gHh],
      color: 'core', color2: 'primary', color3: 'accent', glow: 0.95,
      p: {
        hw: gHw, hh: gHh,
        ax: (u) => (u < 0.5 ? -bodyRx * 0.8 : bodyRx * 0.8),
        ay: startY - gMidY,
        bx: (u) => (u < 0.5 ? gxL : gxR),
        by: 0.02 - gMidY,
        width: (u) => gWBase * strikeEnv(u),
        jag: gJag,
        reach: strikeReach,
        fork: 0.85,
        seed: (u) => (u < 0.5 ? 1.5 : 4.5),
        halo: 0.14 * R + 0.05,
        glow: 0.9,
      },
      close: closeGround,
    });

    // Opening sparks around feet + floor sparks at each grounding touchdown, all falling under real gravity.
    const burstCount = Math.round(8 * groundScale * k);
    fx.sprites({
      name: 'floorSparks', loop: false, at: 0.01, sprite: 'spark', count: burstCount, emit: 0.05,
      life: [0.16, 0.34], from: { shape: 'ring', r: 0.56 * R, at: [0, 0.04] },
      dir: UP, spread: 2.3, speed: [2.2 * Math.sqrt(R), 4.2 * Math.sqrt(R)], drag: 3.6, gravity: 11,
      size: [0.055, 0.085], aspect: [2.4, 4.2], sizeOver: fall(0.3), alphaOver: fade(0.05, 0.3),
      color: ['core', 'primary', 'accent'], glow: 1, close: closeParticles,
    });
    for (const [atSec, gx] of [[0.36, gxL], [1.36, gxR]] as const) {
      fx.sprites({
        name: 'floorSparks', at: atSec, dur: PERIOD, sprite: 'spark', count: burstCount, emit: 0.04,
        life: [0.18, 0.36], from: { shape: 'point', at: [gx, 0.04] },
        dir: UP, spread: 2.1, speed: [2.2 * Math.sqrt(R), 4.6 * Math.sqrt(R)], drag: 3.6, gravity: 11,
        size: [0.055, 0.085], aspect: [2.4, 4.2], sizeOver: fall(0.3), alphaOver: fade(0.05, 0.3),
        color: ['core', 'primary', 'accent'], glow: 1, close: closeParticles,
      });
    }
  }

  // ---- 5. Small bright motes rising around the charged body (buoyant negative gravity, max life 1 s divides PERIOD)
  fx.sprites({
    name: 'motes', sprite: 'mote', rate: fx.p.motes * n, life: [0.55, 1],
    from: { shape: 'box', w: 1.48 * R, h: 0.82 * H, at: [0, bodyMidY] },
    dir: UP, spread: 0.42, speed: [0.45, 0.95], gravity: -1.4, drag: 0.45,
    size: [0.062, 0.105], sizeOver: keys([0, 0.22], [0.16, 1], [0.76, 0.85], [1, 0]),
    alphaOver: fade(0.1, 0.26), wobble: calm ? undefined : { amp: 0.07, freq: 3.2 },
    color: ['core', 'primary', 'accent'], glow: 1, close: closeParticles,
  });

  // ---- 6. Dynamic light pulsing gently with the static charge
  const breathe = pulse(2);
  fx.light({
    name: 'light', pos: [0, bodyMidY], color: 'primary',
    intensity: (u) => 0.75 + (calm ? 0.08 : 0.22) * breathe(u), radius: 2.8 * R + 1,
    close: { alpha: keys([0, 1], [0.32, 0]) },
  });

  // ---- 7. On stop: one last bright forked arc jumps dramatically upward from the shoulders/head
  const stopDur = RELEASE * 0.84;
  const stopStartY = 0.76 * H;
  const stopTopY = H + 0.82 * R;
  const stopMidY = (stopStartY + stopTopY) * 0.5;
  const stopLean = fx.rand.range(-0.34, 0.34) * R;
  const stopStartX = fx.rand.range(-0.18, 0.18) * R;
  const stopJag = 0.19 * fx.p.jag * Math.sqrt(R);
  const stopHw = Math.abs(stopLean) + 0.62 * R + stopJag * 2 + 0.36;
  const stopHh = (stopTopY - stopStartY) * 0.5 + stopJag + 0.36;
  const stopW = 0.046 * lineWeight * (0.82 + 0.22 * Math.sqrt(R));

  fx.shape(staticBolt, {
    name: 'stopArc', when: 'stop', dur: stopDur, pos: [0, stopMidY], size: [stopHw, stopHh],
    color: 'core', color2: 'primary', color3: 'accent', alpha: keys([0, 1], [0.86, 1], [0.96, 0]), glow: 1,
    p: {
      hw: stopHw, hh: stopHh,
      ax: stopStartX, ay: stopStartY - stopMidY,
      bx: stopLean, by: stopTopY - stopMidY,
      width: keys([0, stopW * 0.78], [0.14, stopW * 1.4], [0.68, stopW * 0.92], [0.86, 0]),
      jag: stopJag,
      reach: calm ? 1 : ramp(0.08, 1, ease.outExpo),
      fork: 1,
      seed: 9.2,
      halo: 0.18 * R + 0.06,
      glow: 1,
    },
  });
  fx.sprites({
    name: 'stopArc', when: 'stop', at: 0.01, sprite: 'spark', count: Math.round(10 * k), emit: 0.02,
    life: [0.15, 0.26], from: { shape: 'line', from: [-0.36 * R, 0.84 * H], to: [0.36 * R, 0.84 * H] },
    dir: UP, spread: 0.95, speed: [2.4 * Math.sqrt(R), 4.8 * Math.sqrt(R)], drag: 3.8, gravity: 7,
    size: [0.055, 0.088], aspect: [2.5, 4.3], sizeOver: keys([0, 1], [0.68, 0.85], [1, 0]),
    alphaOver: fade(0.05, 0), color: ['core', 'primary', 'accent'], glow: 1,
  });
  fx.light({
    name: 'light', when: 'stop', dur: RELEASE * 0.72, pos: [0, H], color: 'primary',
    intensity: keys([0, 1.8], [0.22, 1.2], [1, 0]), radius: 3.4 * R + 1,
  });

  // ---- Sound & camera feel
  fx.sound('charge', { loop: true, volume: 0.75 });
  fx.sound('zap', { at: 0.02, volume: 0.65 });
  fx.sound('zap', { when: 'stop', volume: 0.85, pitch: 1.25 });
  if (!calm) {
    fx.feel({ shake: 0.06, zoom: 0.015 });
    fx.feel({ when: 'stop', shake: 0.12 });
  }
}

export default defineEffect({
  id: 'aura.crackle',
  title: 'Static aura',
  category: 'aura',
  use: 'Electricity dances around a charged-up character for a buff or power-up. Place it at their feet and stop it when the charge ends.',
  find: {
    en: ['static aura', 'electric aura', 'lightning aura', 'crackle', 'charged', 'supercharged', 'static electricity', 'volt aura', 'spark aura'],
    zh: ['静电光环', '雷电光环', '电弧光环', '蓄电', '充能', '电流环绕'],
  },
  events: ['charge.gather'],
  timing: 'sustained',
  duration: PERIOD,
  attack: 0.14,
  release: RELEASE,
  extent: 2,
  center: [0, 1.1],
  extentMax: 4.3,
  elemental: true,
  params: {
    arcRate: {
      default: 8, min: 3, max: 16,
      about: 'How quickly the short arcs flick and replace one another across the body, in hops per 2 s cycle; rounded to a whole number.',
    },
    reach: {
      default: 1, min: 0.6, max: 1.8,
      about: 'How far the aura, shoulder arcs and floor strikes reach outward from the character, in units.',
    },
    arcs: {
      default: 5, min: 2, max: 6,
      about: 'How many short jagged arcs dance around the body and shoulders at once; rounded to a whole number.',
    },
    rim: {
      default: 1, min: 0.3, max: 2.2,
      about: 'Thickness of the glowing electric rim around the body; 0.3 is a hairline, 2.2 a bold aura.',
    },
    jag: {
      default: 1, min: 0.3, max: 2,
      about: 'How sharply the electric arcs kink and zig-zag.',
    },
    grounding: {
      default: 1, min: 0, max: 2,
      about: 'Strength of the occasional arcs snapping down to the floor and their spark bursts; 0 turns floor grounding off.',
    },
    motes: {
      default: 12, min: 0, max: 32,
      about: 'Small bright static motes rising around the body per second.',
    },
    height: {
      default: 1.8, min: 1.1, max: 2.6,
      about: 'Height of the charged body silhouette in units; 1.8 suits a standing character.',
    },
  },
  variants: {
    overcharge: {
      about: 'A wild high-voltage surge: fast-flicking gold-white arcs, a bold rim and heavy floor sparks.',
      colors: ['#ffe85a', '#ff9e1b', '#ffffff'],
      params: { arcRate: 14, arcs: 6, reach: 1.35, rim: 1.6, jag: 1.6, grounding: 1.8, motes: 24 },
      shake: 1.8, pitch: 1.2,
    },
    plasma: {
      about: 'A violet-magenta plasma field: wide jagged arcs with a thick rim and no floor grounding.',
      colors: ['#ff4fd8', '#7a2cff', '#ffd6ff'],
      params: { reach: 1.25, rim: 1.7, jag: 1.5, grounding: 0, motes: 18 },
      parts: { groundArc: { off: true }, floorSparks: { off: true } },
    },
    subtle: {
      about: 'A quiet static hum: a thin rim with only two slow arcs and sparse motes, for a passive buff.',
      params: { arcRate: 4, arcs: 2, reach: 0.75, rim: 0.45, grounding: 0, motes: 5 },
      parts: { groundArc: { off: true }, floorSparks: { off: true } },
      volume: 0.5, shake: 0,
    },
    bio: {
      about: 'Toxic green bio-electricity: compact, rapid crackle with thick rising ring motes.',
      colors: ['#6bff4d', '#1c8c2e', '#d8ff9e'],
      shapes: { mote: 'ring' }, particleSize: 1.6,
      params: { arcRate: 12, reach: 0.85, jag: 0.7, motes: 28, grounding: 0.6 },
    },
    titan: {
      about: 'A towering boss-sized charge: tall silhouette, wide reach, six bold arcs and heavy floor strikes.',
      params: { height: 2.5, reach: 1.65, arcs: 6, rim: 1.5, grounding: 2, motes: 26 },
      pitch: 0.75, shake: 1.6,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
