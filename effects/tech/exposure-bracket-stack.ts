import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { apertureIris, exposureWedge, shutterRing } from '../../shapes/tech-exposure-bracket-stack.ts';

type Params =
  | 'shutterGap'
  | 'clickGlow'
  | 'wedgeStops'
  | 'lensRadius'
  | 'blades'
  | 'frameSpread'
  | 'wedgeScale'
  | 'glints';

const DURATION = 1.6;

/** Smooth pulse 0 -> 1 -> 0 over window [t0, t0 + dur]. */
function windowPulse(t: number, t0: number, dur: number): number {
  if (t < t0 || t > t0 + dur || dur <= 0) return 0;
  const u = (t - t0) / dur;
  const rise = clamp01(u / 0.18);
  const fall = clamp01((1 - u) / 0.38);
  return Math.min(ease.out(rise), ease.smooth(fall));
}

/** Shared builder for full motion and reduced motion (`calm`). */
function make(fx: Fx<Params>, calm: boolean): void {
  const gap = fx.p.shutterGap;
  const clickGlow = fx.p.clickGlow;
  const stops = Math.round(fx.p.wedgeStops);
  const R = fx.p.lensRadius;
  const blades = Math.round(fx.p.blades);
  const spread = fx.p.frameSpread;
  const wedgeScale = fx.p.wedgeScale;
  const glintCount = fx.p.glints;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Three successive exposures, each twice as long as the one before (1x, 2x, 4x), fitted cleanly inside DURATION
  // with a calm still beat and a clean close runway so even 12 fps pixel ends spotless with zero pop.
  const usable = DURATION - 0.44 - 2 * gap;
  const e1 = Math.max(0.08, usable / 7);
  const e2 = e1 * 2;
  const e3 = e1 * 4;
  const t1 = 0.04;
  const t2 = t1 + e1 + gap;
  const t3 = t2 + e2 + gap;
  const stillEnd = Math.min(DURATION - 0.28, t3 + e3 + 0.08);
  const vanishAt = DURATION - 0.12;

  // Overall lens & wedge emergence/retraction envelope: pops crisply open, holds steady through the 3 clicks and
  // brief still beat, then shrinks cleanly to 0 before the last stepped frame.
  const bodyScale = (u: number): number => {
    const t = u * DURATION;
    if (t < 0.09) return ease.outCubic(t / 0.09);
    if (t <= stillEnd) return 1;
    if (t >= vanishAt) return 0;
    return 1 - ease.in((t - stillEnd) / Math.max(0.06, vanishAt - stillEnd));
  };

  // Exposure intensity curve across the three clicks (in calm reduced-motion mode, one smooth progressive rise).
  const clickLevel = (u: number): number => {
    const t = u * DURATION;
    if (calm) {
      if (t >= stillEnd) return 0;
      const p = clamp01((t - t1) / Math.max(0.1, stillEnd - t1));
      return ease.smooth(p) * 0.95;
    }
    const p1 = windowPulse(t, t1, e1) * 0.55;
    const p2 = windowPulse(t, t2, e2) * 0.85;
    const p3 = windowPulse(t, t3, e3) * 1.15;
    return Math.max(p1, p2, p3);
  };

  // Aperture opening steps wider with each doubling exposure (0.24 -> 0.44 -> 0.66), snapping shut between clicks.
  const apertureOpening = (u: number): number => {
    const t = u * DURATION;
    if (calm) {
      const p = clamp01((t - t1) / Math.max(0.1, stillEnd - t1));
      return 0.24 + 0.4 * ease.smooth(p);
    }
    const o1 = windowPulse(t, t1, e1) * 0.22;
    const o2 = windowPulse(t, t2, e2) * 0.4;
    const o3 = windowPulse(t, t3, e3) * 0.54;
    return 0.16 + Math.max(o1, o2, o3);
  };

  // Progressive step-wedge fill: 1/3 at click 1, 2/3 at click 2, full 1.0 at click 3.
  const wedgeProgress = (u: number): number => {
    const t = u * DURATION;
    if (calm) return clamp01((t - t1) / Math.max(0.1, stillEnd - t1));
    if (t < t1) return 0;
    if (t < t2) return 0.34 * ease.out(clamp01((t - t1) / Math.max(0.04, e1 * 0.7)));
    if (t < t3) return 0.34 + 0.34 * ease.out(clamp01((t - t2) / Math.max(0.05, e2 * 0.55)));
    return 0.68 + 0.36 * ease.out(clamp01((t - t3) / Math.max(0.06, e3 * 0.45)));
  };

  // ---- 1. Mechanical camera aperture iris (`lensAperture`): 5..9 overlapping blades snapping open on each click.
  const lensQuad = R / 0.64;
  fx.shape(apertureIris, {
    name: 'lensAperture',
    dur: DURATION,
    size: (u) => (bodyScale(u) <= 0.01 ? 0 : lensQuad),
    color: 'secondary',
    color2: 'primary',
    color3: 'core',
    glow: soft ? 0.32 : 0.1,
    p: {
      radius: 0.64,
      opening: apertureOpening,
      blades,
      exposure: (u) => clickLevel(u) * (0.7 + 0.3 * clickGlow),
      scale: bodyScale,
    },
  });

  // ---- 2. Thin flickering exposure ring (`clickRing`): flickers around the lens on each click, then goes still.
  // Painted primarily in `accent` flaring to `core` (with `primary` f-stop ticks) so all three main roles share the frame.
  const ringQuad = (R * 1.18) / 0.62;
  fx.shape(shutterRing, {
    name: 'clickRing',
    dur: DURATION,
    size: (u) => (bodyScale(u) <= 0.01 ? 0 : ringQuad),
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: soft ? 0.85 : 0.25,
    p: {
      radius: 0.62,
      width: 0.028 + 0.022 * clickGlow,
      pulse: (u) => {
        const sc = bodyScale(u);
        if (sc <= 0.02) return 0;
        return (0.18 + 0.95 * clickLevel(u)) * (0.55 + 0.45 * clickGlow) * sc;
      },
      rot: calm ? 0 : (u) => u * 0.45,
      scale: bodyScale,
    },
  });

  // ---- 3. Stepped exposure-bracket tone wedge (`wedgeMeter`): sits cleanly beneath the 3:2 viewfinder brackets.
  const vfAspectY = 0.82;
  if (wedgeScale > 0.01) {
    const wedgeW = R * 1.12 * wedgeScale;
    const wedgeH = R * 0.21 * wedgeScale;
    const bracketBottom = Math.max(R * 1.24, R * spread * 1.08 * vfAspectY);
    const wedgeY = -(bracketBottom + wedgeH * 0.9 + 0.12);
    fx.shape(exposureWedge, {
      name: 'wedgeMeter',
      dur: DURATION,
      pos: [0, wedgeY],
      size: [
        (u) => (bodyScale(u) <= 0.01 ? 0 : wedgeW),
        (u) => (bodyScale(u) <= 0.01 ? 0 : wedgeH),
      ],
      color: 'secondary',
      color2: 'primary',
      color3: 'accent',
      glow: soft ? 0.48 : 0.14,
      p: {
        stops,
        progress: wedgeProgress,
        scale: bodyScale,
      },
    });
  }

  // ---- 4. Three stacked 3:2 viewfinder corner brackets (`bracketFrames`): snap into register on clicks 1, 2 and 3.
  const frameClicks = [
    { at: t1, mult: 1.08, color: ['secondary', 'primary'] as const },
    { at: t2, mult: 1.0, color: ['primary', 'accent'] as const },
    { at: t3, mult: 0.92, color: ['accent', 'core'] as const },
  ];
  const cornerW = (flat ? 0.068 : 0.056) * Math.min(1.25, 0.72 + 0.28 * R);
  const corners: readonly (readonly [number, number])[] = [
    [-1, 1],
    [1, 1],
    [1, -1],
    [-1, -1],
  ];

  for (let f = 0; f < frameClicks.length; f += 1) {
    const fc = frameClicks[f];
    if (fc) {
      const halfX = R * spread * fc.mult;
      const halfY = halfX * vfAspectY;
      const armX = halfX * 0.34;
      const armY = halfY * 0.34;
      const startAt = calm ? t1 + f * 0.06 : fc.at;
      const dur = Math.max(0.24, vanishAt - startAt);

      for (const [sx, sy] of corners) {
        fx.ribbon({
          name: 'bracketFrames',
          at: startAt,
          dur,
          path: (s, u) => {
            const pullIn = calm ? 1 : 1 + 0.14 * (1 - ease.outCubic(clamp01(u / 0.22)));
            const cx = sx * halfX * pullIn;
            const cy = sy * halfY * pullIn;
            if (s <= 0.5) {
              const p = s * 2;
              return [cx - sx * armX * (1 - p), cy];
            }
            const p = (s - 0.5) * 2;
            return [cx, cy - sy * armY * p];
          },
          head: (u) => ease.outCubic(clamp01(u / 0.16)),
          tail: 0,
          width: keys([0, 0], [0.1, cornerW], [0.76, cornerW], [0.9, 0], [1, 0]),
          taper: () => 1,
          color: fc.color,
          alpha: keys([0, 1], [0.8, 1], [0.93, 0], [1, 0]),
          glow: soft ? 0.65 : 0.16,
          segments: 4,
        });
      }
    }
  }

  // ---- 5. Optical light-scatter glints (`glints`): crisp sparks snapping off the lens rim on each shutter click.
  // Driven by real light gravity so the game's `gravity`, `wind` and `floor` options reach them naturally.
  if (glintCount > 0) {
    const clickBursts = [
      { at: t1, count: Math.max(2, Math.round(glintCount * 0.25 * k)), life: [0.18, 0.28] as const, speed: [0.9, 1.8] as const },
      { at: t2, count: Math.max(3, Math.round(glintCount * 0.35 * k)), life: [0.22, 0.34] as const, speed: [1.1, 2.2] as const },
      { at: t3, count: Math.max(4, Math.round(glintCount * 0.45 * k)), life: [0.22, 0.38] as const, speed: [1.3, 2.6] as const },
    ];
    const sparkSizeOver = pix
      ? keys([0, 0.4], [0.15, 1], [0.7, 0.75], [1, 0])
      : keys([0, 0.3], [0.15, 1], [0.78, 0.6], [1, 0]);
    const sparkAlphaOver = pix ? undefined : fade(0.06, 0.35);

    for (const burst of clickBursts) {
      const safeMaxLife = Math.max(0.14, Math.min(burst.life[1], vanishAt - burst.at - 0.04));
      const safeMinLife = Math.max(0.1, Math.min(burst.life[0], safeMaxLife));
      fx.sprites({
        name: 'glints',
        at: calm ? t1 + 0.05 : burst.at,
        sprite: 'spark',
        count: calm ? Math.max(2, Math.round(burst.count * 0.5)) : burst.count,
        emit: 0.03,
        life: [safeMinLife, safeMaxLife],
        from: { shape: 'ring', r: R * 1.05 },
        speed: calm ? [0.4, 0.9] : burst.speed,
        gravity: 1.5,
        drag: 3.2,
        rot: 'velocity',
        aspect: [1.8, 3.2],
        size: [0.045, 0.075],
        sizeOver: sparkSizeOver,
        alphaOver: sparkAlphaOver,
        color: ['core', 'accent', 'primary'],
        glow: soft ? 0.9 : 0.3,
      });
    }
  }

  // ---- 6. Synchronized exposure lights (`light`): three progressively longer, brighter pulses on clicks 1, 2 and 3.
  fx.light({
    name: 'light',
    dur: DURATION,
    color: 'primary',
    intensity: (u) => clickLevel(u) * (0.7 + 0.5 * clickGlow),
    radius: R * 3.2 + 1,
  });

  // ---- Audio & camera feel: three crisp mechanical shutter clicks (1x, 2x, 4x cadence)
  fx.sound('pop', { at: t1, volume: 0.4, pitch: 1.25 });
  fx.sound('pop', { at: t2, volume: 0.5, pitch: 1.02 });
  fx.sound('pop', { at: t3, volume: 0.62, pitch: 0.86 });
  fx.sound('sparkle', { at: t3 + 0.03, volume: 0.36, pitch: 1.32 });

  fx.feel({ at: t1, shake: 0.04, zoom: 0.015 });
  fx.feel({ at: t2, shake: 0.06, zoom: 0.022 });
  fx.feel({ at: t3, shake: 0.09, zoom: 0.035 });
}

export default defineEffect({
  id: 'tech.exposure-bracket-stack',
  title: 'Exposure Bracket Stack',
  category: 'tech',
  source: 'exposure-bracket-stack/tripod-three-click-wedge',
  use: 'A tripod camera fires three exposure-bracket clicks (each twice as long as the last) with a flickering lens ring, stacked viewfinder brackets and a stepped tone wedge; play at a captured target or camera focus point.',
  find: {
    en: [
      'exposure bracket',
      'camera shutter',
      'three click',
      'photo capture',
      'aperture iris',
      'lens flash',
      'hdr stack',
      'tone wedge',
      'viewfinder lock',
    ],
    zh: ['曝光包围', '相机快门', '三连拍', '光圈叶片', '镜头闪光', '测光阶梯', '取景框锁定'],
  },
  events: ['ui.confirm'],
  timing: 'once',
  duration: DURATION,
  extent: 1.95,
  // At max lensRadius 1.55, frameSpread 1.95 and wedgeScale 1.5, the outer brackets reach +/-3.26 horizontally and the wedge reaches -3.4 vertically.
  extentMax: 3.6,
  elemental: true,
  params: {
    shutterGap: {
      default: 0.1,
      min: 0.04,
      max: 0.2,
      about: 'Pause in seconds between the three successive shutter clicks: 0.04 fires a tight burst, 0.2 spaces out the bracket.',
    },
    clickGlow: {
      default: 1,
      min: 0.35,
      max: 1.8,
      about: 'Brightness, ring thickness and bloom reach of the light ring flickering around the lens on every click.',
    },
    wedgeStops: {
      default: 5,
      min: 3,
      max: 7,
      about: 'Number of discrete exposure-stop patches along the tone wedge beneath the lens; rounded to a whole number.',
    },
    lensRadius: {
      default: 0.95,
      min: 0.55,
      max: 1.55,
      about: 'Radius of the camera lens aperture and flickering shutter ring in units.',
    },
    blades: {
      default: 6,
      min: 5,
      max: 9,
      about: 'Number of mechanical iris shutter blades snapping open and closed inside the lens; rounded to a whole number.',
    },
    frameSpread: {
      default: 1.35,
      min: 0.85,
      max: 1.95,
      about: 'Half-size of the three stacked viewfinder corner brackets around the lens, as a multiple of lensRadius.',
    },
    wedgeScale: {
      default: 1,
      min: 0,
      max: 1.5,
      about: 'Size of the stepped exposure-wedge meter beneath the lens; 0 for none.',
    },
    glints: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Optical light-scatter sparks snapping off the lens rim across the three shutter clicks; 0 for none.',
    },
  },
  variants: {
    hdrCapture: {
      about: 'A studio HDR three-shot bracket: crisp cyan-and-gold optics with a wide seven-stop tone wedge and intense lens glow.',
      colors: ['#1ec8ff', '#243a63', '#ffda47'],
      params: { wedgeStops: 7, clickGlow: 1.55, glints: 16, wedgeScale: 1.25 },
    },
    nightLongExpose: {
      about: 'A deliberate twilight long exposure: slow warm amber-and-indigo cadence with wide shutter gaps and an eight-blade iris.',
      colors: ['#ff9c2a', '#262f73', '#fff0a6'],
      speed: 0.72,
      params: { shutterGap: 0.18, lensRadius: 1.2, clickGlow: 1.45, blades: 8 },
    },
    rapidBurst: {
      about: 'A brisk high-speed burst: tight crimson-and-rose viewfinder brackets firing three quick clicks over a compact three-stop wedge.',
      colors: ['#ff365e', '#401a30', '#ffe6ec'],
      speed: 1.35,
      params: { shutterGap: 0.04, frameSpread: 1.05, wedgeStops: 3, glints: 18 },
    },
    rangefinder: {
      about: 'A clean mechanical rangefinder: nine-blade emerald-and-slate aperture and pure flickering lens ring with no wedge or sparks.',
      colors: ['#26c998', '#1f423b', '#d9fff3'],
      params: { blades: 9, wedgeScale: 0, lensRadius: 1.15 },
      parts: { glints: { off: true } },
    },
    scannerLock: {
      about: 'A wide tactical optical lock: oversized lime-and-forest viewfinder corners framing a bright six-stop exposure capture.',
      colors: ['#4ce02b', '#1b4728', '#e2ff80'],
      params: { lensRadius: 1.25, frameSpread: 1.65, wedgeStops: 6, clickGlow: 1.3 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
