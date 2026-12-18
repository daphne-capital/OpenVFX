import { defineEffect, ease, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { drainFront, drainMist, drainVignette, drainWash } from '../../shapes/colour-drain.ts';

type Param = 'strength' | 'hold' | 'speed' | 'vignette' | 'feather' | 'tint' | 'mist';

// 1.2 s drain-in + 1.5 s default hold + 0.8 s return = 3.5 s, plus 0.1 s clean tail for stepped themes.
const CLIP = 3.6;

/**
 * Shared builder for normal and reduced-motion (`calm`) plays.
 * Normal: a desaturating sombre wash creeps inward from the screen edges, holds under a soft dark vignette
 * while keeping the scene visible, then clears back outward from the centre.
 * Reduced motion: a gentle, still dissolve with the same sombre timing and sounds, keeping dark scenes flash-free.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const k = Math.min(1.25, Math.sqrt(fx.intensity));
  const strength = Math.min(1, fx.p.strength * k);
  const sat = fx.p.tint;
  const recol = fx.look.recoloured ? 1 : 0;

  // Phase timings: 1.2 s drain-in, `hold` s pause, 0.8 s return, scaled cleanly inside the clip if needed.
  const rawIn = 1.2 / fx.p.speed;
  const rawHold = fx.p.hold;
  const rawOut = 0.8 / fx.p.speed;
  const maxSpan = fx.duration - 0.12;
  const rawTotal = rawIn + rawHold + rawOut;
  const fit = rawTotal > maxSpan ? maxSpan / rawTotal : 1;
  const inDur = rawIn * fit;
  const holdDur = rawHold * fit;
  const outDur = rawOut * fit;
  const span = inDur + holdDur + outDur;

  const u1 = inDur / span;
  const u2 = (inDur + holdDur) / span;

  // Inward sweep (1 -> 0 over drain-in) and outward return (0 -> 1 over colour return).
  const openCurve = (u: number): number => (u >= u1 ? 0 : 1 - ease.inOut(u / Math.max(1e-4, u1)));
  const clearCurve = (u: number): number => (u <= u2 ? 0 : ease.outCubic((u - u2) / Math.max(1e-4, 1 - u2)));

  // Smooth fade envelope over the active span, strictly 0 at both ends so nothing pops.
  const env = (u: number): number => {
    const rise = Math.min(0.18, u1 * 0.55);
    const fallStart = Math.max(u2, 1 - (1 - u2) * 0.72);
    if (u <= 0 || u >= 1) return 0;
    if (u < rise) return ease.smooth(u / rise);
    if (u > fallStart) return ease.smooth((1 - u) / Math.max(1e-4, 1 - fallStart));
    return 1;
  };
  const calmEnv = (u: number): number => {
    if (u <= 0 || u >= 1) return 0;
    if (u < u1) return ease.inOut(u / Math.max(1e-4, u1));
    if (u > u2) return 1 - ease.inOut((u - u2) / Math.max(1e-4, 1 - u2));
    return 1;
  };

  // ---- 1. Spreading desaturating wash: keeps the scene visible underneath (never opaque like a fade).
  fx.post(drainWash, {
    name: 'wash', anchored: true, at: 0, dur: span,
    color: 'primary', color2: 'secondary', color3: 'accent',
    alpha: (u) => (calm ? calmEnv(u) : env(u)) * strength * (calm ? 0.46 : 0.58),
    p: {
      open: calm ? 0 : openCurve,
      clear: calm ? 0 : clearCurve,
      feather: fx.p.feather,
      sat,
      recol,
      mist: calm ? 0 : Math.min(1, fx.p.mist),
      dim: calm ? 0.34 : 0.50,
      drift: calm ? 0 : ramp(0, 1.4),
    },
  });

  // ---- 2. Soft dark perimeter vignette framing the drained view.
  if (fx.p.vignette > 0.01) {
    const vigStr = Math.min(1, fx.p.vignette * 0.88 * strength);
    const innerR = Math.max(0.14, 0.54 - 0.24 * fx.p.vignette);
    fx.post(drainVignette, {
      name: 'vignette', anchored: true, at: 0, dur: span,
      color: 'secondary', color2: 'primary', color3: 'accent',
      alpha: (u) => {
        // Vignette closes smoothly with the drain and lifts cleanly as colour returns.
        const aIn = u < u1 ? ease.out(u / Math.max(1e-4, u1)) : 1;
        const aOut = u > u2 ? 1 - ease.inOut((u - u2) / Math.max(1e-4, 1 - u2)) : 1;
        return aIn * aOut * vigStr;
      },
      p: {
        inner: innerR,
        outer: 1.02,
        sat,
        recol,
        mist: calm ? 0 : Math.min(1, fx.p.mist),
        drift: calm ? 0 : ramp(0, 1.1),
      },
    });
  }

  // ---- 3. Creeping misty boundary front: traces the inward drain and outward colour return cleanly,
  // softening into a subtle outer corner edge during the hold so no target ring sits inside the frame.
  const frontPos = (u: number): number => {
    if (calm) return 0.92;
    if (u < u1) return 1.12 * (1 - ease.inOut(u / Math.max(1e-4, u1)));
    if (u <= u2) return 0.94;
    return 1.14 * ease.outCubic((u - u2) / Math.max(1e-4, 1 - u2));
  };
  const frontBand = (u: number): number => {
    const base = 0.16 + 0.20 * fx.p.feather;
    return !calm && u >= u1 && u <= u2 ? base + 0.22 : base;
  };
  const frontAlpha = (u: number): number => {
    if (calm) return calmEnv(u) * strength * 0.24;
    if (u <= 0 || u >= 1) return 0;
    if (u < u1) {
      const t = u / Math.max(1e-4, u1);
      return ease.smooth(Math.min(1, t * 4)) * (1 - 0.72 * ease.in(t)) * strength * 0.48;
    }
    if (u <= u2) {
      const t = (u - u1) / Math.max(1e-4, u2 - u1);
      const easeHold = Math.sin(t * Math.PI);
      return (0.14 + 0.10 * easeHold) * strength;
    }
    const t = (u - u2) / Math.max(1e-4, 1 - u2);
    return ease.smooth(Math.min(1, t * 4)) * (1 - ease.in(t)) * strength * 0.50;
  };
  fx.post(drainFront, {
    name: 'front', anchored: true, at: 0, dur: span,
    color: 'accent', color2: 'primary', color3: 'secondary',
    alpha: frontAlpha,
    p: {
      pos: frontPos,
      band: frontBand,
      sat: Math.min(1, sat + 0.12),
      recol,
      mist: calm ? 0.15 : Math.min(1, fx.p.mist),
      drift: calm ? 0 : ramp(0, 2.2),
    },
  });

  // ---- 4. Slow drifting atmospheric mist across the drained view during the hold.
  if (fx.p.mist > 0.01) {
    fx.post(drainMist, {
      name: 'mist', anchored: true, at: 0, dur: span,
      color: 'accent', color2: 'core', color3: 'secondary',
      alpha: (u) => (calm ? calmEnv(u) : env(u)) * strength * Math.min(1, fx.p.mist) * (calm ? 0.22 : 0.34),
      p: {
        open: calm ? 0 : openCurve,
        clear: calm ? 0 : clearCurve,
        feather: fx.p.feather,
        sat,
        recol,
        drift: calm ? 0 : ramp(0, 1.8),
      },
    });
  }

  // ---- 5. Sombre audio and gentle fall feel.
  fx.feel(calm ? { hitstop: 40 } : { shake: 0.12, hitstop: 50 });
  fx.sound('sweep', { at: 0, pitch: 0.55, volume: 0.72 });
  fx.sound('whoosh', { at: inDur + holdDur, pitch: 0.9, volume: 0.42 });
}

export default defineEffect({
  id: 'screen.colour-drain',
  title: 'Colour drain',
  category: 'screen',
  kind: 'wash',
  objects: [],
  use: 'The world loses its colour when the player falls: a sombre desaturating wash creeps in from the edges under a dark vignette, holds while keeping the scene visible, then clears from the centre.',
  find: {
    en: ['colour drain', 'color drain', 'desaturate', 'greyscale', 'death screen', 'game over', 'sombre wash', 'vignette', 'fade colour'],
    zh: ['褪色', '去色', '灰白画面', '死亡画面', '暗角', '游戏结束', '失色'],
  },
  events: ['player.death', 'game.over'],
  timing: 'once',
  duration: CLIP,
  extent: 4,
  elemental: true,
  params: {
    strength: { default: 0.72, min: 0.25, max: 1, about: 'How strongly the sombre wash and vignette drain the view; keeps the scene visible even at 1.' },
    hold: { default: 1.5, min: 0.3, max: 2.2, about: 'Seconds the drained state holds before colour flows back in from the centre.' },
    speed: { default: 1, min: 0.55, max: 2, about: 'How fast the tint spreads in from the edges and flows back from the centre.' },
    vignette: { default: 0.85, min: 0, max: 1.4, about: 'Depth and reach of the soft dark vignette framing the view; 0 for none.' },
    feather: { default: 0.38, min: 0.1, max: 0.85, about: 'Softness of the creeping drain edge as it spreads inward and clears outward.' },
    tint: { default: 0.35, min: 0, max: 1, about: 'How much colour remains in the drain wash on the plain theme: 0 is stark monochrome, 1 keeps rich colour.' },
    mist: { default: 0.55, min: 0, max: 1.2, about: 'Strength of the drifting sombre haze and wispy edge texture; 0 for none.' },
  },
  variants: {
    sepia: {
      about: 'A faded sepia memory: warm parchment-brown drain with a wide gentle feather and no drifting mist.',
      colors: ['#c49a6c', '#3d2614', '#e8d2a6'],
      params: { tint: 0.78, feather: 0.65, mist: 0, strength: 0.8 },
    },
    bloodLoss: {
      about: 'A heavy crimson defeat: deep burgundy vignette closing swiftly around a dimmed scarlet wash.',
      colors: ['#9e2434', '#2e050b', '#e05868'],
      params: { strength: 0.9, vignette: 1.25, speed: 1.4, hold: 1.2, tint: 0.8 },
      shake: 1.3,
    },
    frostbite: {
      about: 'A creeping icy chill: pale glacial-blue veil freezing slowly inward from the edges with thick drifting mist.',
      colors: ['#7fd4ff', '#16385e', '#d9f4ff'],
      params: { speed: 0.75, mist: 1.1, feather: 0.55, tint: 0.85 },
    },
    stark: {
      about: 'A stark, swift monochrome hush: sharp high-contrast grey drain with a brief hold and clean edges.',
      params: { tint: 0, hold: 0.7, speed: 1.5, feather: 0.16, vignette: 1.15, mist: 0 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
