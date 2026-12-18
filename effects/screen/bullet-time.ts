import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  bulletTimeRipples,
  bulletTimeTrails,
  bulletTimeVignette,
  bulletTimeWarp,
} from '../../shapes/bullet-time.ts';

type Params =
  | 'vignette'
  | 'clearRadius'
  | 'ripples'
  | 'rippleWidth'
  | 'trails'
  | 'trailLength'
  | 'chromatic'
  | 'motes';

// Two seconds: exact whole number of frames at 15 fps (toon) and 12 fps (pixel) so the slow-mo loop never stutters.
const PERIOD = 2;
// Seconds after stop() for the tunnel vignette, pressure ripples, wakes and motes to snap cleanly back to normal time.
const RELEASE = 0.45;
const EXTENT = 4;

/**
 * Shared builder for full and reduced motion (`calm` stills the sweeping shockwaves and wakes into a
 * gentle steady slow-motion frame while preserving visibility and audio cues).
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.min(1.35, Math.sqrt(fx.intensity));
  const px = fx.look.theme.pixel;
  const solid = fx.look.solid > 0 ? 1 : 0;
  const flat = solid > 0;
  const clear = fx.p.clearRadius;
  const depth = Math.min(1, fx.p.vignette * (calm ? 0.68 : 1) * (0.85 + 0.15 * k));
  const chromatic = fx.p.chromatic;
  const rippleCount = Math.round(fx.p.ripples);
  const trailCount = Math.round(fx.p.trails);
  const weight = fx.p.rippleWidth * (flat ? Math.min(fx.look.chunk, 1.45) : 1);

  const openDur = 0.28;
  const closeDur = 0.34;

  // ---- 1. Tunnel-vision slow-motion vignette & chromatic inner lens rim framing the clear aiming centre.
  const vigColors = { color: 'secondary', color2: 'primary', color3: 'accent' } as const;
  const vigBase = { clear, depth, chromatic, px, solid };
  if (calm) {
    fx.post(bulletTimeVignette, {
      name: 'vignette', anchored: true, loop: false, dur: openDur, ...vigColors,
      alpha: (u) => (u >= 1 - 1e-8 ? 0 : ease.out(u)),
      p: { ...vigBase, squeeze: 1, breath: 0 },
    });
    fx.post(bulletTimeVignette, {
      name: 'vignette', anchored: true, at: openDur, ...vigColors,
      p: { ...vigBase, squeeze: 1, breath: 0 },
      close: { alpha: keys([0, 1], [0.78, 0]) },
    });
  } else {
    fx.post(bulletTimeVignette, {
      name: 'vignette', anchored: true, loop: false, dur: openDur, ...vigColors,
      alpha: (u) => (u >= 1 - 1e-8 ? 0 : 1),
      p: { ...vigBase, squeeze: ramp(0, 1, ease.outCubic), breath: 0 },
    });
    fx.post(bulletTimeVignette, {
      name: 'vignette', anchored: true, at: openDur, ...vigColors,
      p: { ...vigBase, squeeze: 1, breath: 1 },
      close: { alpha: 0 },
    });
    fx.post(bulletTimeVignette, {
      name: 'vignette', anchored: true, when: 'stop', dur: closeDur, ...vigColors,
      alpha: (u) => (u <= 0 || u >= 1 ? 0 : 1),
      p: { ...vigBase, squeeze: ramp(1, 0, ease.inCubic), breath: 0 },
    });
  }

  // ---- 2. Concentric slow-motion pressure-wave ripples + entry/exit shockwaves (+ optical scene refraction warp).
  const ripColors = { color: 'primary', color2: 'core', color3: 'accent' } as const;
  const baseRipW = 0.017 * weight * (0.85 + 0.15 * k);
  if (!calm) {
    fx.post(bulletTimeRipples, {
      name: 'ripples', anchored: true, loop: false, dur: openDur, flash: true, ...ripColors,
      alpha: keys([0, 0.72], [0.14, 1], [0.82, 0.88], [1, 0]),
      p: {
        mode: 0,
        radius: ramp(0.08, 1.38, ease.outCubic),
        count: 1,
        width: baseRipW * 1.15,
        clear,
        chromatic,
        cycles: 0,
        pinch: keys([0, 0.6], [0.16, 1], [0.84, 0.85], [1, 0]),
        px,
        solid,
      },
    });
    fx.post(bulletTimeRipples, {
      name: 'ripples', anchored: true, when: 'stop', dur: closeDur, flash: true, ...ripColors,
      alpha: keys([0, 0], [0.12, 0.95], [0.84, 1], [1, 0]),
      p: {
        mode: 0,
        radius: ramp(1.32, 0.08, ease.inCubic),
        count: 1,
        width: baseRipW * 1.1,
        clear,
        chromatic,
        cycles: 0,
        pinch: keys([0, 0.25], [0.16, 1], [0.82, 0.9], [1, 0]),
        px,
        solid,
      },
    });
    // Optical scene warp paired with the ripples (other layers carry the look when no scene image is present).
    const lensStr = 0.016 * fx.p.vignette * k;
    fx.post(bulletTimeWarp, {
      name: 'ripples', anchored: true, loop: false, dur: openDur, fallback: 'none',
      alpha: (u) => (u >= 1 - 1e-8 ? 0 : 1),
      p: {
        radius: ramp(0.08, 1.38, ease.outCubic),
        ringWidth: 0.16,
        ringStrength: 0.048 * k,
        lensStrength: ramp(0, lensStr, ease.out),
        clear,
      },
    });
    fx.post(bulletTimeWarp, {
      name: 'ripples', anchored: true, at: openDur, fallback: 'none',
      p: { radius: 0.5, ringWidth: 0.16, ringStrength: 0, lensStrength: lensStr, clear },
      close: { alpha: 0 },
    });
    fx.post(bulletTimeWarp, {
      name: 'ripples', anchored: true, when: 'stop', dur: closeDur, fallback: 'none',
      alpha: (u) => (u <= 0 || u >= 1 ? 0 : 1),
      p: {
        radius: ramp(1.32, 0.08, ease.inCubic),
        ringWidth: 0.16,
        ringStrength: 0.042 * k,
        lensStrength: ramp(lensStr, 0, ease.in),
        clear,
      },
    });
  }
  // Held slow-mo concentric pressure waves (intro grows smoothly behind shockwave, then loops seamlessly).
  const ripHoldAlpha = calm ? (flat ? 0.88 : 0.76) : (flat ? 0.94 : 0.84);
  const ripHoldBase = {
    mode: 1,
    radius: 0.5,
    count: rippleCount,
    width: baseRipW,
    clear,
    chromatic,
    cycles: calm ? 0 : 1,
    px,
    solid,
  };
  fx.post(bulletTimeRipples, {
    name: 'ripples', anchored: true, loop: false, dur: openDur, ...ripColors,
    alpha: (u) => (u >= 1 - 1e-8 ? 0 : ripHoldAlpha * ease.out(u)),
    p: { ...ripHoldBase, tOff: 0, pinch: ramp(0, 1, ease.out) },
  });
  fx.post(bulletTimeRipples, {
    name: 'ripples', anchored: true, at: openDur, ...ripColors,
    alpha: ripHoldAlpha,
    p: { ...ripHoldBase, tOff: openDur, pinch: 1 },
    close: { p: { pinch: keys([0, 1], [0.55, 0]) }, alpha: keys([0, 1], [0.55, 0]) },
  });

  // ---- 3. Suspended slow-motion ballistic vapour trails with cavitation rings around the clear centre.
  if (trailCount > 0) {
    const trailAlpha = calm ? (flat ? 0.9 : 0.8) : (flat ? 0.96 : 0.92);
    const trailBase = {
      count: trailCount,
      clear,
      length: fx.p.trailLength,
      width: 0.022 * (flat ? Math.min(fx.look.chunk, 1.38) : 1) * (0.85 + 0.15 * k),
      cycles: calm ? 0 : 1,
      px,
      solid,
    };
    fx.post(bulletTimeTrails, {
      name: 'trails', anchored: true, loop: false, dur: openDur,
      color: 'accent', color2: 'core', color3: 'primary',
      alpha: (u) => (u >= 1 - 1e-8 ? 0 : trailAlpha * ease.out(u)),
      p: { ...trailBase, tOff: 0, pinch: ramp(0, 1, ease.out) },
    });
    fx.post(bulletTimeTrails, {
      name: 'trails', anchored: true, at: openDur,
      color: 'accent', color2: 'core', color3: 'primary',
      alpha: trailAlpha,
      p: { ...trailBase, tOff: openDur, pinch: 1 },
      close: { p: { pinch: keys([0, 1], [0.5, 0]) }, alpha: keys([0, 1], [0.5, 0]) },
    });
  }

  // ---- 4. Suspended airborne dust & brass-glint motes drifting slowly under real gravity, snapping forward on stop.
  if (fx.p.motes > 0) {
    const moteRate = (fx.p.motes / PERIOD) * fx.intensity;
    const moteSizeOver = flat
      ? keys([0, 0.42], [0.16, 1], [0.82, 0.92], [1, 0])
      : keys([0, 0.22], [0.18, 1], [0.82, 0.88], [1, 0]);
    fx.sprites({
      name: 'motes', sprite: 'mote', rate: moteRate, life: [PERIOD * 0.5, PERIOD],
      from: { shape: 'box', w: 6.0, h: 6.0 },
      speed: calm ? [0.04, 0.1] : [0.12, 0.3],
      gravity: 0.65, drag: 2.0,
      size: [0.055, 0.098], sizeOver: moteSizeOver,
      alphaOver: flat ? undefined : fade(0.16, 0.24),
      color: ['core', 'primary', 'accent'], glow: 0.88,
      close: { size: keys([0, 1], [0.26, 0]) },
    });
    // Snap-back burst on stop: suspended air dust snaps outward under real gravity as normal time resumes.
    fx.sprites({
      name: 'motes', when: 'stop', sprite: 'spark',
      count: Math.max(4, fx.p.motes * 0.45) * k, emit: 0.05, life: [0.2, 0.3],
      from: { shape: 'ring', r: 2.35 },
      spread: 0.75,
      speed: calm ? [0.2, 0.45] : [1.0, 2.4],
      gravity: 2.6, drag: 1.4,
      size: [0.055, 0.092], aspect: [2.0, 3.4],
      sizeOver: keys([0, 1], [0.65, 0.8], [1, 0]),
      alphaOver: flat ? undefined : fall(0.42),
      color: ['core', 'accent', 'primary'], glow: 0.9,
    });
  }

  // ---- 5. Subtle ambient focus light pulsing slowly while bullet time is active.
  fx.light({
    name: 'light', color: 'primary',
    intensity: (u) => (calm ? 0.6 : 0.72 + 0.16 * Math.cos(u * Math.PI * 2)),
    radius: 4.5,
    close: { alpha: keys([0, 1], [0.65, 0]) },
  });

  // ---- 6. Slow-motion audio drop, muffled sub-hum loop, and crisp pitch-up snap-back.
  fx.sound('sweep', { pitch: 0.52, volume: 0.82 });
  fx.sound('charge', { loop: true, pitch: 0.45, volume: 0.28 });
  fx.sound('sweep', { when: 'stop', pitch: 1.48, volume: 0.75 });
  fx.sound('whoosh', { when: 'stop', at: 0.04, pitch: 1.25, volume: 0.48 });

  if (!calm) {
    fx.feel({ shake: 0.14, zoom: 0.06, hitstop: 40 });
    fx.feel({ when: 'stop', shake: 0.09, zoom: -0.04 });
  }
}

export default defineEffect({
  id: 'screen.bullet-time',
  title: 'Bullet time',
  category: 'screen',
  use: 'Play across the whole screen when slow motion or focus dodge starts, and call stop() when normal speed snaps back.',
  find: {
    en: [
      'bullet time', 'slow motion', 'slow mo', 'slomo', 'time dilation',
      'reflex mode', 'focus slowdown', 'action slowmo', 'bullet dodge', 'time slow',
    ],
    zh: ['子弹时间', '慢动作', '时间减速', '慢镜头', '专注模式', '时间膨胀', '子弹闪避'],
  },
  events: ['debuff.slow', 'graze'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.14,
  extent: EXTENT,
  needs: ['scene-image'],
  elemental: true,
  kind: 'wash',
  objects: [],
  params: {
    vignette: {
      default: 0.58, min: 0.18, max: 0.92,
      about: 'Depth of the tunnel-vision vignette and lens wash around the screen edges.',
    },
    clearRadius: {
      default: 0.54, min: 0.28, max: 0.82,
      about: 'Radius of the clear aiming zone in the centre of the screen, as a share of half the screen height.',
    },
    ripples: {
      default: 3, min: 1, max: 6,
      about: 'Number of concentric slow-motion pressure ripples pulsing outward while held.',
    },
    rippleWidth: {
      default: 1, min: 0.45, max: 2.1,
      about: 'Stroke weight of the pressure rings and entry/exit shockwaves.',
    },
    trails: {
      default: 5, min: 0, max: 8,
      about: 'Number of suspended slow-motion ballistic vapour trails drifting around the frame; 0 for none.',
    },
    trailLength: {
      default: 0.62, min: 0.28, max: 0.95,
      about: 'Length of each suspended ballistic vapour trail across the outer frame.',
    },
    chromatic: {
      default: 0.55, min: 0, max: 1,
      about: 'Chromatic split and accent fringe separating the lens rim and echo ripples; 0 for none.',
    },
    motes: {
      default: 24, min: 0, max: 48,
      about: 'Suspended airborne dust and glint motes drifting slowly in the air; 0 for none.',
    },
  },
  variants: {
    adrenaline: {
      about: 'High-stakes amber-gold gunplay focus: tight tunnel framing, bold shock ripples and dense bullet wakes.',
      colors: ['#ffbe3b', '#52200a', '#fff29c'],
      params: { vignette: 0.78, clearRadius: 0.42, ripples: 5, rippleWidth: 1.45, trails: 7, chromatic: 0.82 },
    },
    dodge: {
      about: 'Electric-cyan reflex evade: wide clear centre, crisp double sonic rings, long tracer wakes and brisk snap.',
      colors: ['#38f5ff', '#0b2f66', '#b8ffff'],
      params: { vignette: 0.44, clearRadius: 0.64, ripples: 2, rippleWidth: 1.5, trails: 3, trailLength: 0.88, chromatic: 0.75 },
      speed: 1.35,
    },
    heartbeat: {
      about: 'A crimson screen tint pulses outward with each slow heartbeat, leaving the centre clear.',
      colors: ['#e71c30', '#790317', '#f53a42'],
      params: { vignette: 0.86, clearRadius: 0.33, ripples: 1, rippleWidth: 1.55, trails: 0, chromatic: 0, motes: 0 },
      speed: 1.3,
      shake: 0,
    },
    noir: {
      about: 'Moody crimson-slate cinema slowdown: deep vignette framing and heavy drifting dust with no bullet trails.',
      colors: ['#e04f5f', '#1c2030', '#f0cfd3'],
      params: { vignette: 0.86, clearRadius: 0.48, ripples: 2, rippleWidth: 0.68, trails: 0, chromatic: 0.28, motes: 42 },
      parts: { trails: { off: true } },
      pitch: 0.74,
    },
    phantom: {
      about: 'Deep violet-magenta dimensional slip: wide chromatic split, dense long phantom wakes and floating sparks.',
      colors: ['#b54cff', '#280d54', '#ff54c8'],
      params: { vignette: 0.68, clearRadius: 0.5, ripples: 4, trails: 8, trailLength: 0.9, chromatic: 1, motes: 36 },
      pitch: 0.84,
    },
    subtle: {
      about: 'Light tactical aim slowdown: gentle outer framing, wide clear view, single thin ripple and quiet audio.',
      params: { vignette: 0.28, clearRadius: 0.76, ripples: 1, rippleWidth: 0.6, trails: 2, chromatic: 0.2, motes: 8 },
      volume: 0.5,
      shake: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
