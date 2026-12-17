import { bump, clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  stompDojoPlanks,
  stompImpactCore,
  stompShockRing,
} from '../../shapes/impact-heel-stomp-floor-tremor.ts';

type Params =
  | 'ringCount'
  | 'rippleSpeed'
  | 'plankGlow'
  | 'plateRadius'
  | 'grainBend'
  | 'plankCount'
  | 'dustCount'
  | 'sparkCount';

const DUR = 1.80;
const UP = Math.PI / 2;

/** Floor stance-plate envelope: pops open crisply on heel impact, settles flat, closes cleanly to 0 before the last frame. */
function plateEnvelope(u: number, flat: boolean): number {
  let s: number;
  if (u < 0.08) {
    s = 0.28 + 0.72 * ease.outExpo(u / 0.08);
  } else if (u < 0.70) {
    s = 1;
  } else if (u < 0.91) {
    s = 1 - ease.inCubic((u - 0.70) / 0.21);
  } else {
    s = 0;
  }
  const cut = flat ? 0.28 : 0.08;
  return s < cut ? 0 : s;
}

/** Shared builder for both normal and reduced-motion plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const rings = Math.round(fx.p.ringCount);
  const speed = fx.p.rippleSpeed;
  const seamGlow = fx.p.plankGlow;
  const plateR = fx.p.plateRadius;
  const bend = calm ? fx.p.grainBend * 0.35 : fx.p.grainBend;
  const planks = Math.round(fx.p.plankCount);
  const dustN = Math.round(fx.p.dustCount);
  const sparkN = Math.round(fx.p.sparkCount);
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // ---- 1. Pale hardwood dojo floorboards whose wood grain bows outward with the shockwave and settles with glowing seams.
  const waveTime = Math.min(0.88, Math.max(0.32, 0.58 / speed));
  fx.shape(stompDojoPlanks, {
    name: 'dojoPlanks',
    space: 'ground',
    dur: DUR,
    size: (u) => plateR * plateEnvelope(u, flat),
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    glow: soft ? 0.24 * Math.min(1.4, seamGlow) : 0,
    p: {
      waveR: (u) => ease.outCubic(clamp01(u / waveTime)) * 1.08,
      bend,
      seamGlow: (u) => seamGlow * (1 - 0.35 * ease.in(clamp01((u - 0.55) / 0.35))),
      planks,
    },
  });

  // ---- 2. Sharp heel-stomp contact flash right at impact touchdown (fast out, gone cleanly within 0.34 s).
  const flashR = plateR * 0.44;
  fx.shape(stompImpactCore, {
    name: 'stompFlash',
    space: 'ground',
    dur: 0.36,
    size: (u) => {
      const s = bump(0.20)(u) * (1 - ease.inCubic(clamp01((u - 0.55) / 0.42)));
      return s < (flat ? 0.26 : 0.06) ? 0 : flashR * (0.45 + 0.55 * s);
    },
    rot: (u) => (calm ? 0.2 : u * 0.35),
    color: 'core',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.88 : 0.14,
    p: { rays: 8 },
  });

  // ---- 3. Concentric shockwave light rings spreading outward from the impact point across the floor planks.
  const ringQuadR = plateR * 1.06;
  const ringDur = Math.min(1.25, Math.max(0.56, 0.92 / speed));
  const ringGap = Math.min(0.16, Math.max(0.08, 0.12 / speed));
  for (let i = 0; i < rings; i++) {
    const startAt = i * ringGap;
    const durI = Math.min(DUR - startAt - 0.16, ringDur * (1 - 0.08 * i));
    const peakW = (0.115 - 0.016 * i) * (0.80 + 0.20 * Math.min(1.4, seamGlow));
    fx.shape(stompShockRing, {
      name: 'rippleRings',
      space: 'ground',
      at: startAt,
      dur: Math.max(0.32, durI),
      size: (u) => (u < 0.90 ? ringQuadR : 0),
      color: 'primary',
      color2: 'core',
      color3: 'accent',
      glow: soft ? 0.68 : 0.10,
      p: {
        radius: (u) => 0.10 + 0.66 * ease.outCubic(clamp01(u / 0.84)),
        width: (u) => {
          const w = peakW * (1 - ease.in(clamp01((u - 0.16) / 0.64)));
          return w < (flat ? 0.022 : 0.006) ? 0 : w;
        },
        fade: (u) => {
          const up = ease.out(clamp01(u / 0.08));
          const dn = 1 - ease.in(clamp01((u - 0.26) / 0.52));
          return up * dn;
        },
        glow: seamGlow,
      },
    });
  }

  // ---- 4. Low dojo-floor dust puffs lifted in a radial ring off the boards (real downward gravity).
  if (dustN > 0) {
    const dustScale = (soft ? 0.22 : 0.135) / Math.sqrt(fx.look.chunk);
    const dustSizeOver = pix
      ? keys([0, 0.38], [0.22, 0.95], [0.74, 0.88], [1, 0])
      : keys([0, 0.38], [0.25, 1.05], [0.78, 1.28], [1, 0]);
    fx.sprites({
      name: 'floorDust',
      at: 0.02,
      sprite: 'puff',
      count: Math.max(3, Math.round(dustN * k)),
      emit: 0.12,
      life: [0.55, 0.96],
      from: { shape: 'ring', r: plateR * 0.24 },
      spread: 0.85,
      speed: [0.65 * (0.75 + 0.25 * speed), 1.35 * (0.75 + 0.25 * speed)],
      gravity: calm ? 0.55 : 1.25,
      drag: 1.65,
      size: [dustScale * 0.72, dustScale * 1.22],
      sizeOver: dustSizeOver,
      rot: [0, TAU],
      spin: calm ? 0 : [-1.1, 1.1],
      wobble: calm ? undefined : { amp: 0.09, freq: 1.4 },
      color: ['core', 'primary', 'accent'],
      alpha: flat ? 0.68 : 0.56,
      alphaOver: pix ? undefined : fade(0.10, 0.42),
      glow: soft ? 0.26 : 0.04,
    });
  }

  // ---- 5. Crisp bright seam sparks kicked upward off the boards and falling back under heavy gravity.
  if (sparkN > 0) {
    const sparkSize: readonly [number, number] = soft ? [0.064, 0.105] : [0.056, 0.088];
    const sparkSizeOver = pix
      ? keys([0, 0.45], [0.18, 1], [0.72, 0.75], [1, 0])
      : keys([0, 0.5], [0.18, 1], [0.74, 0.7], [1, 0]);
    fx.sprites({
      name: 'seamSparks',
      at: 0.01,
      sprite: 'spark',
      count: Math.max(2, Math.round(sparkN * k)),
      emit: 0.10,
      life: [0.42, 0.78],
      from: { shape: 'disc', r: plateR * 0.34 },
      dir: UP,
      spread: 1.45,
      speed: [0.85 * (0.75 + 0.25 * speed), 1.95 * (0.75 + 0.25 * speed)],
      gravity: calm ? 1.85 : 3.60,
      drag: 0.95,
      size: sparkSize,
      sizeOver: sparkSizeOver,
      aspect: [1.2, 2.0],
      rot: 'velocity',
      color: ['core', 'accent', 'primary'],
      alphaOver: pix ? undefined : fade(0.08, 0.34),
      glow: soft ? 0.82 : 0.14,
    });
  }

  // ---- 6. Grounded impact flash & lingering floor-seam light pool.
  fx.light({
    name: 'dojoPlanks',
    dur: DUR - 0.18,
    color: 'primary',
    intensity: (u) => (0.55 + 0.45 * Math.min(1.5, seamGlow)) * bump(0.14)(u),
    radius: plateR * 1.8 + 0.8,
  });

  // Punchy martial-arts floor stomp camera feel and resonant timber sounds.
  fx.feel({ at: 0.01, shake: 0.26, hitstop: 24, zoom: 0.032 });
  fx.sound('heavy', { at: 0.0, volume: 0.48, pitch: 0.86 });
  fx.sound('whoosh', { at: 0.05, volume: 0.30, pitch: 0.92 });
  fx.sound('sparkle', { at: 0.34, volume: 0.22, pitch: 1.08 });
}

export default defineEffect({
  id: 'impact.heel-stomp-floor-tremor',
  title: 'Heel Stomp Floor Tremor',
  category: 'impact',
  kind: 'rings',
  objects: ['dojoPlanks'],
  source: 'heel-stomp-floor-tremor/stance-plate-ring-ripple',
  use: 'A heavy stamp lands on pale hardwood floorboards, sending light rings outward that bend the wood grain and leave a faint lingering glow in every board seam.',
  find: {
    en: ['heel stomp', 'floor tremor', 'dojo floor', 'wood grain', 'stance plate', 'stomp shockwave', 'plank glow', 'ground slam', 'martial arts stomp'],
    zh: ['震脚', '地板震波', '道场木板', '木纹波纹', '跺脚冲击', '缝隙微光'],
  },
  events: ['land.heavy', 'hit.heavy'],
  timing: 'once',
  duration: DUR,
  attack: 0.14,
  extent: 2.35,
  // At plateRadius 2.55 (ringQuadR 2.70), rippleSpeed 1.75 and dust/sparks bursting outward, max reach stays under 3.45.
  extentMax: 3.55,
  elemental: true,
  params: {
    ringCount: { default: 3, min: 1, max: 4, about: 'Number of concentric light ripples spreading outward from the stamp; rounded to a whole number.' },
    rippleSpeed: { default: 1.0, min: 0.55, max: 1.75, about: 'How briskly the shockwave rings travel outward across the hardwood planks.' },
    plankGlow: { default: 1.0, min: 0.25, max: 1.80, about: 'Brightness of the lingering glow left inside each hardwood board seam after the ripple passes.' },
    plateRadius: { default: 1.85, min: 1.25, max: 2.55, about: 'Radius of the hardwood dojo stance-plate floor shaken by the stamp in units.' },
    grainBend: { default: 1.0, min: 0.25, max: 1.85, about: 'How strongly the expanding shockwave bows the wood grain lines as it travels.' },
    plankCount: { default: 7, min: 4, max: 10, about: 'Number of parallel hardwood floorboards visible across the stance plate.' },
    dustCount: { default: 18, min: 0, max: 36, about: 'Pale floor dust puffs lifted off the boards by the stamp; 0 for none.' },
    sparkCount: { default: 14, min: 0, max: 30, about: 'Bright seam sparks kicked upward from the impact point; 0 for none.' },
  },
  variants: {
    hinokiDojo: {
      about: 'Pale cypress dojo boards with warm golden shock rings and sunlit glowing seams.',
      colors: ['#ffcf66', '#b88958', '#fff0a6'],
      params: { plankGlow: 1.25, grainBend: 1.2 },
    },
    jadeStance: {
      about: 'Four swift celadon-jade shock rings rippling over dark teal timber with bright rising sparks.',
      colors: ['#45f0b6', '#2a5961', '#8cf7ff'],
      params: { ringCount: 4, rippleSpeed: 1.55, sparkCount: 24 },
    },
    crimsonThunder: {
      about: 'Wide heavy vermilion stomp bowing the grain deeply and kicking up a thick ring of dust.',
      colors: ['#ff4f42', '#703030', '#ffaa45'],
      params: { plateRadius: 2.35, grainBend: 1.75, dustCount: 32 },
    },
    quietCedar: {
      about: 'Single restrained indigo ripple settling slowly across cedar planks with zero dust or sparks.',
      colors: ['#7c9cff', '#664a38', '#c4d8ff'],
      params: { ringCount: 1, rippleSpeed: 0.72, dustCount: 0, sparkCount: 0 },
    },
    frostPlank: {
      about: 'Crisp glacial-blue tremor rings snapping across wide frost-lit floorboards.',
      colors: ['#63d4ff', '#3a5780', '#d4f5ff'],
      params: { plankCount: 5, plateRadius: 2.25, plankGlow: 1.65 },
    },
    shadowWoodWave: {
      about: 'Dark-violet shadow waves vibrating continuously across weathered wood boards with smoky shadow dust.',
      colors: ['#6328d4', '#573c2a', '#9163ff'],
      glow: 0.38,
      params: {
        ringCount: 4,
        rippleSpeed: 0.88,
        grainBend: 1.80,
        plankGlow: 0.72,
        plankCount: 8,
        plateRadius: 2.05,
        dustCount: 14,
        sparkCount: 0,
      },
      parts: {
        stompFlash: { off: true },
        rippleRings: { brightness: 0.82 },
        floorDust: { colors: ['#5220b5', '#2a1259', '#7f52e0'] },
      },
    },
    phosphorGrainWave: {
      about: 'Luminous phosphor-green glow waves wobbling slowly across wide glowing grain bands.',
      colors: ['#7dff38', '#255233', '#b8ff6b'],
      glow: 0.62,
      params: {
        ringCount: 3,
        rippleSpeed: 0.90,
        grainBend: 1.85,
        plankGlow: 1.15,
        plankCount: 4,
        plateRadius: 2.10,
        dustCount: 0,
        sparkCount: 0,
      },
      parts: {
        stompFlash: { off: true },
        rippleRings: { brightness: 0.70 },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
