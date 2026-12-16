import { clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { parryCross, parryGlint } from '../../shapes/parry.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'glintSize' | 'sparks' | 'crossSize' | 'crossAngle' | 'ringSize' | 'pause' | 'spread' | 'sparkLength';

const BACK = Math.PI;
const DURATION = 0.4;

/** Shared builder for normal and reduced-motion versions. `calm` keeps the crossed clash, glint and beat without harsh flash. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const pause = fx.p.pause;
  const crossR = fx.p.crossSize * k;
  const glintR = fx.p.glintSize * k;
  const ringR = fx.p.ringSize * k;
  const sparkLen = fx.p.sparkLength;

  // ---- 1. Tight hot contact flash right at the X intersection (0..0.09 s) ----
  if (!calm) {
    if (soft) {
      fx.shape(glow, {
        name: 'flash', dur: 0.11, size: ramp(0.32 * glintR, 0.72 * glintR, ease.outExpo),
        color: 'primary', color2: 'core', glow: 1, alpha: keys([0, 0.92], [0.3, 0.7], [1, 0]), p: { power: 2.1 },
      });
    }
    fx.shape(disc, {
      name: 'flash', dur: 0.08, size: Math.max(0.16, 0.17 * glintR), color: 'primary', color2: 'core',
      glow: soft ? 1 : 0, alpha: flat ? 1 : fall(0.35, ease.out),
      p: {
        radius: flat ? keys([0, 0.45], [0.3, 0.85], [0.7, 0.65], [1, 0]) : ramp(0.45, 0.85, ease.outExpo),
        hole: -1,
        bloom: soft ? 0.8 : 0,
      },
    });
  } else {
    fx.shape(disc, {
      name: 'flash', dur: 0.11, size: Math.max(0.14, 0.15 * glintR), color: 'primary', color2: 'core',
      glow: soft ? 0.7 : 0, alpha: flat ? 1 : keys([0, 0], [0.3, 0.75], [1, 0]),
      p: { radius: flat ? keys([0, 0.15], [0.35, 0.65], [1, 0]) : ramp(0.25, 0.65, ease.out), hole: -1, bloom: soft ? 0.5 : 0 },
    });
  }

  // ---- 2. Two thin bright lines crossing in an X at the contact point (0..0.19 s) ----
  // Snaps open razor-thin, holds crisp through the frozen beat, then slices thin to zero.
  const crossDur = Math.min(0.28, 0.14 + pause);
  const crossHold = clamp01((0.02 + pause * 0.85) / crossDur);
  const crossBaseW = pixel ? 0.068 : flat ? 0.074 : 0.036;
  fx.shape(parryCross, {
    name: 'cross', dur: crossDur, size: crossR, rot: (fx.rand.next() - 0.5) * 0.16,
    color: 'primary', color2: 'core', glow: soft ? 0.88 : 0,
    alpha: flat ? 1 : keys([0, 1], [crossHold, 1], [0.85, 0.55], [1, 0]),
    p: {
      length: keys([0, 0.42], [0.14, 0.94], [crossHold, 0.94], [1, 0.98]),
      width: keys([0, crossBaseW * 0.7], [0.14, crossBaseW * 1.15], [crossHold, crossBaseW], [1, 0]),
      angle: fx.p.crossAngle,
      bloom: soft ? 1 : 0,
    },
  });

  // ---- 3. Crisp four-point star glint opening in the hot core (0.025..0.20 s) ----
  const glintAt = calm ? 0.02 : 0.025;
  const glintDur = Math.min(DURATION - glintAt - 0.12, 0.145 + pause * 0.85);
  const glintPeak = clamp01((pause * 0.65 + 0.03) / glintDur);
  const glintW = pixel ? 0.092 : flat ? 0.095 : 0.05;
  fx.shape(parryGlint, {
    name: 'glint', at: glintAt, dur: glintDur, size: glintR,
    rot: calm ? 0 : ramp(-0.06, 0.06, ease.out),
    color: 'accent', color2: 'core', glow: soft ? 0.88 : 0,
    alpha: flat ? 1 : keys([0, 0.3], [0.2, 1], [0.82, 0.88], [1, 0]),
    p: {
      radius: keys([0, 0.18], [0.22, 0.94], [glintPeak, 0.94], [1, 0]),
      width: keys([0, glintW * 0.45], [0.22, glintW], [glintPeak, glintW * 0.9], [1, 0]),
      core: keys([0, 0.1], [0.22, 0.2], [glintPeak, 0.18], [1, 0]),
      vert: 0.84,
      minor: 0.28,
      bloom: soft ? 1 : 0,
    },
  });

  // ---- 4. The frozen-beat ring: holds still for `pause` (~4 frames) before racing outward ----
  const ringAt = 0.01;
  const ringDur = Math.min(DURATION - ringAt - 0.1, 0.21 + pause);
  const releaseU = clamp01(pause / ringDur);
  const ringRadius = (u: number): number => {
    if (u <= releaseU) return 0.25;
    const t = (u - releaseU) / Math.max(1e-4, 1 - releaseU);
    return 0.25 + 0.68 * ease.outCubic(t);
  };
  if (flat) {
    const baseW = 0.105 * Math.sqrt(chunk);
    fx.shape(solidRing, {
      name: 'ring', at: ringAt, dur: ringDur, size: ringR, color: 'accent', color2: 'primary', glow: 0,
      p: {
        radius: ringRadius,
        width: (u) => {
          if (u <= releaseU) return baseW * 0.88;
          const t = (u - releaseU) / Math.max(1e-4, 1 - releaseU);
          return baseW * (1.2 - 1.2 * ease.out(t));
        },
      },
    });
  } else {
    fx.shape(ring, {
      name: 'ring', at: ringAt, dur: ringDur, size: ringR, color: 'core', color2: 'accent', glow: 0.85,
      alpha: (u) => {
        if (u <= releaseU) return 0.62;
        const t = (u - releaseU) / Math.max(1e-4, 1 - releaseU);
        return (calm ? 0.84 : 1) * (1 - t) ** 1.65;
      },
      p: {
        radius: ringRadius,
        width: (u) => {
          if (u <= releaseU) return 0.052;
          const t = (u - releaseU) / Math.max(1e-4, 1 - releaseU);
          return 0.115 - 0.098 * ease.out(t);
        },
        bloom: 0.95,
      },
    });
  }

  // ---- 5. Long, straight sparks shooting back toward the attacker (-x) in a tight fan ----
  // Launch as the frozen beat breaks and finish strictly before 0.30 s so the final stepped frame is completely empty.
  if (fx.p.sparks >= 1) {
    const sparkAt = Math.min(0.11, 0.02 + pause * 0.55);
    const emit = 0.02;
    const maxLife = Math.max(0.13, DURATION - sparkAt - emit - 0.1);
    const minLife = maxLife * 0.72;
    const speedTop = (calm ? 14 : 21) * (0.72 + 0.28 * sparkLen);
    const speedLo = speedTop * 0.58;
    const aspectScale = (pixel ? 3.8 : flat ? 5.6 : 10.2) * sparkLen;
    fx.sprites({
      name: 'sparks', at: sparkAt, sprite: 'spark', count: fx.p.sparks * fx.intensity, emit,
      life: [minLife, maxLife], from: { shape: 'disc', r: 0.05 },
      dir: BACK, spread: fx.p.spread, speed: [speedLo, speedTop],
      drag: 3.3, gravity: 5.0,
      size: flat ? [0.044, 0.066] : [0.036, 0.056], aspect: [aspectScale * 0.78, aspectScale * 1.25],
      sizeOver: flat ? keys([0, 0.8], [0.15, 1], [0.76, 0.85], [0.95, 0]) : keys([0, 0.75], [0.12, 1], [0.7, 0.85], [1, 0]),
      alphaOver: fade(0.04, 0.32),
      color: ['core', 'accent', 'primary'], glow: 1,
    });
  }

  // ---- 6. Light, iconic 120 ms hit-stop feel and high ringing parry hit sound ----
  fx.light({
    name: 'light', dur: 0.22, color: 'primary', radius: 3.5 * k,
    intensity: keys([0, calm ? 1.0 : 2.1], [0.35, calm ? 0.8 : 1.5], [1, 0]),
  });
  fx.feel(calm ? { hitstop: 60 } : { hitstop: 120, shake: 0.14, zoom: 0.045 });
  fx.sound('hit', { at: 0, pitch: 1.85, volume: calm ? 0.7 : 0.92 });
  fx.sound('sparkle', { at: 0.02, pitch: 1.55, volume: calm ? 0.5 : 0.68 });
}

export default defineEffect({
  id: 'impact.parry',
  title: 'Parry',
  category: 'impact',
  kind: 'glints',
  objects: [],
  use: 'A perfectly timed deflection: crossed bright lines, a crisp star glint, a frozen beat before the ring snaps out, and straight sparks deflected back toward the attacker (-x). Play it at the contact point pointing along the incoming blow.',
  find: {
    en: ['parry', 'deflect', 'perfect block', 'just guard', 'counter', 'riposte', 'clash', 'blade parry', 'glint'],
    zh: ['格挡', '弹反', '完美格挡', '招架', '闪光', '反击'],
  },
  events: ['hit.blocked'],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  // Sparks shoot back along -x toward the attacker, so shift the square slightly left of the contact point.
  center: [-0.55, 0],
  // At combined extremes (glintSize 2, crossSize 2.3, ringSize 2.2, sparkLength 2, spread 1.5).
  extentMax: 4.5,
  elemental: true,
  params: {
    glintSize: { default: 1.25, min: 0.45, max: 2, about: 'Half-size of the crisp four-point star glint at the hot core, in units.' },
    sparks: { default: 9, min: 0, max: 24, about: 'How many long, straight sparks shoot back toward the attacker (-x); 0 for none.' },
    crossSize: { default: 1.5, min: 0.55, max: 2.3, about: 'Half-length of the two bright lines crossing in an X at the contact point, in units.' },
    crossAngle: { default: 0.72, min: 0.25, max: 1.3, about: 'Half-angle between the two crossed clash lines in radians; 0.72 is a balanced X.' },
    ringSize: { default: 1.45, min: 0.6, max: 2.2, about: 'Radius the shock ring races out to after the frozen beat, in units.' },
    pause: { default: 0.07, min: 0.01, max: 0.14, about: 'Seconds the ring and glint hold still in the frozen beat before snapping outward; 0.07 is about four frames.' },
    spread: { default: 0.52, min: 0.15, max: 1.5, about: 'Width of the fan of deflected sparks shooting back toward -x, in radians.' },
    sparkLength: { default: 1, min: 0.5, max: 2, about: 'Length and reach of the straight deflected sparks: 0.5 short needles, 2 long streaks.' },
  },
  variants: {
    perfect: {
      about: 'A master-timed parry: a dazzling cyan-white glint, longer frozen beat, wide ring and a fierce burst of long sparks.',
      colors: ['#6bf0ff', '#2878ff', '#ffffff'],
      params: { glintSize: 1.8, crossSize: 1.9, ringSize: 1.9, pause: 0.11, sparks: 18, sparkLength: 1.6 },
      zoom: 1.5, volume: 1.2,
    },
    steel: {
      about: 'A cold metallic sword clash: silver-blue crossed lines in a tight scissor X with narrow sparks and a higher ring.',
      colors: ['#c8dcff', '#5b7699', '#ffffff'],
      params: { glintSize: 0.78, crossSize: 1.65, crossAngle: 0.45, spread: 0.3, sparks: 12 },
      pitch: 1.25,
    },
    counter: {
      about: 'An aggressive riposte parry: crimson-gold crossed slash and a wide volley of long deflected sparks.',
      colors: ['#ff5a36', '#a81224', '#ffd859'],
      params: { crossSize: 1.95, sparks: 22, spread: 1.15, sparkLength: 1.5, pause: 0.04 },
      shake: 1.6,
    },
    quick: {
      about: 'A fast, light deflection for rapid multi-hit parries: emerald-teal flash, short pause, compact X and a handful of brisk sparks.',
      colors: ['#10b981', '#0e7490', '#fef08a'],
      speed: 1.4,
      params: { glintSize: 1.0, crossSize: 1.2, ringSize: 1.25, pause: 0.04, sparks: 8, sparkLength: 0.9 },
      hitstop: 0.5, volume: 0.75,
    },
    clean: {
      about: 'Minimal crossed X flash and crisp star glint with no shock ring or sparks, for sleek combat UI.',
      params: { glintSize: 1.6, crossSize: 1.8, pause: 0.09 },
      parts: { ring: { off: true }, sparks: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
