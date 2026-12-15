import { bump, clamp01, defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  caneFootRipples,
  caneStem,
  caneStrideDots,
  caneTapRing,
  caneTripodBase,
} from '../../shapes/trail-walking-aid-stride-trail.ts';

type Params =
  | 'pulseInterval'
  | 'pulseWidth'
  | 'tapBrightness'
  | 'ringRadius'
  | 'tripodSpread'
  | 'ringHold'
  | 'trailDots'
  | 'dustMotes';

// Two-second period: a whole number of drawings in every stepped theme (30 at 15 fps, 24 at 12 fps).
const PERIOD = 2;
const RELEASE = 0.45;
const RING_UV = 0.78;
const FOOT_UV = 0.78;

function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.ringRadius;
  const spread = fx.p.tripodSpread;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Snap pulseInterval (0.5..2 s) to an exact whole number of evenly spaced metronome taps per 2 s period (1, 2, 3 or 4),
  // so every beat lands cleanly on a seamless loop boundary with zero seam jump.
  const beats = Math.max(1, Math.min(4, Math.round(PERIOD / fx.p.pulseInterval)));
  const beatDur = PERIOD / beats;

  // Active bloom window per beat (~0.26 s default, around a fifth to a quarter of a second), then waits quietly for the next tap.
  const holdFrac = Math.min(0.8, fx.p.ringHold / beatDur);

  // Normalised time 0..1 within the active bloom window; returns -1 while waiting calmly for the next tap.
  const tapPhase = (u: number): number => {
    if (u >= holdFrac) return -1;
    return u / Math.max(0.05, holdFrac);
  };

  // Smooth rise as the rubber tips meet the floor, clean fade over the bloom window, then 0 while waiting.
  const tapPulse = (u: number): number => {
    const t = tapPhase(u);
    if (t < 0) return 0;
    const rise = t < 0.14 ? ease.out(t / 0.14) : 1;
    const decay = t > 0.18 ? 1 - ease.out((t - 0.18) / 0.82) : 1;
    return clamp01(rise * decay);
  };

  // Tap contact curve for the tripod base and upright cane stem (0 at u=0 and u=1 so the loop closes seamlessly).
  const baseContact = (u: number): number => {
    const t = tapPhase(u);
    if (t < 0) return 0;
    return Math.sin(clamp01(t) * Math.PI);
  };

  // Gentle vertical lift of the cane stem between taps: plants firmly at tap, lifts gently during wait, returns before u=1.
  const stemLift = (u: number): number => {
    if (calm) return 0;
    if (u < holdFrac) return 0.02 * (1 - Math.sin(clamp01(u / holdFrac) * Math.PI));
    const w = clamp01((u - holdFrac) / Math.max(0.05, 1 - holdFrac));
    return 0.02 + 0.14 * Math.sin(w * Math.PI);
  };

  // Clean close over the release so flat themes shrink to 0 quickly without blooming a fresh tap past stop().
  const closeRing = {
    size: keys([0, 1], [0.35, 0]),
    ...(flat ? {} : { alpha: keys([0, 1], [0.35, 0]) }),
  };
  const closeBase = {
    size: keys([0, 1], [0.55, 0]),
    ...(flat ? {} : { alpha: keys([0, 1], [0.6, 0]) }),
  };

  const baseAngle = 0.28 + (fx.rand.next() - 0.5) * 0.25;

  // ---- 1. Trailing dotted cadence marks behind the cane along -x (shown when trailDots >= 1).
  if (fx.p.trailDots >= 1) {
    const trailQuad = (1.45 + 0.28 * R) * k;
    fx.shape(caneStrideDots, {
      name: 'strideEcho',
      space: 'ground',
      dur: beatDur,
      size: trailQuad,
      color: 'secondary',
      color2: 'accent',
      color3: 'core',
      glow: 0.45,
      close: closeBase,
      p: {
        count: Math.round(fx.p.trailDots),
        pulse: (u) => {
          const t = tapPhase(u);
          return t < 0 ? 0.2 : 0.2 + 0.8 * Math.sin(t * Math.PI);
        },
        dotScale: (0.8 + 0.25 * fx.p.tapBrightness) * Math.sqrt(chunk),
        solid: flat ? 1 : 0,
      },
    });
  }

  // ---- 2. Soft blooming metronome ring around the rubber cane tip on each floor contact.
  const ringQuad = (R * k) / RING_UV;
  const ringStartUv = Math.min(0.42, (spread * 0.85) / Math.max(0.4, R)) * RING_UV;
  const ringEndUv = RING_UV * (0.86 + 0.12 * Math.min(1.4, fx.p.tapBrightness));
  const ringW = 0.05 * chunk * fx.p.pulseWidth * (0.82 + 0.2 * fx.p.tapBrightness);
  fx.shape(caneTapRing, {
    name: 'tapRing',
    space: 'ground',
    dur: beatDur,
    size: ringQuad,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: 0.95,
    close: closeRing,
    p: {
      radius: (u) => {
        const t = tapPhase(u);
        if (t < 0) return ringStartUv;
        const grow = calm ? ease.out(t) * 0.65 + 0.35 : ease.outCubic(t);
        return ringStartUv + (ringEndUv - ringStartUv) * grow;
      },
      width: (u) => {
        const t = tapPhase(u);
        if (t < 0) return 0;
        const env = flat ? 1 - ease.in(t) : 0.35 + 0.65 * (1 - t);
        return ringW * env;
      },
      pulse: tapPulse,
      bright: fx.p.tapBrightness,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 3. Three synchronized contact ripples directly beneath the three rubber feet + linking triad arc.
  const footQuad = (Math.max(spread * 2.25, R * 0.82) * k) / FOOT_UV;
  const spreadUv = (spread * k) / Math.max(0.2, footQuad);
  const footRingW = 0.032 * chunk * fx.p.pulseWidth;
  fx.shape(caneFootRipples, {
    name: 'footRipples',
    space: 'ground',
    dur: beatDur,
    size: footQuad,
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: 0.75,
    close: closeRing,
    p: {
      spread: spreadUv,
      radius: (u) => {
        const t = tapPhase(u);
        if (t < 0) return spreadUv * 0.22;
        return spreadUv * (0.28 + (calm ? 0.42 : 0.68) * ease.outCubic(t));
      },
      width: (u) => {
        const t = tapPhase(u);
        if (t < 0) return 0;
        const env = flat ? 1 - ease.in(t) : 0.4 + 0.6 * (1 - t);
        return footRingW * env;
      },
      pulse: tapPulse,
      angle: baseAngle,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 4. Three-footed tripod cane ferrule on the ground + lower upright cane shaft tapping down on each beat.
  const baseQuad = spread * 1.9 * k;
  fx.shape(caneTripodBase, {
    name: 'tripodBase',
    space: 'ground',
    dur: beatDur,
    size: (u) => baseQuad * (calm ? 1 : 1 - 0.06 * baseContact(u)),
    color: 'secondary',
    color2: 'core',
    color3: 'accent',
    glow: 0.35,
    close: closeBase,
    p: {
      spread: 0.5,
      tap: baseContact,
      bright: fx.p.tapBrightness,
      angle: baseAngle,
      solid: flat ? 1 : 0,
    },
  });
  fx.shape(caneStem, {
    name: 'tripodBase',
    space: 'view',
    dur: beatDur,
    size: Math.max(0.72, spread * 2.15) * k,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.3,
    close: closeBase,
    p: {
      lift: stemLift,
      tap: baseContact,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 5. Soft floor dust motes lifted around the rubber tips on each tap and settling back under real gravity.
  if (fx.p.dustMotes >= 1) {
    const dustLifeMax = Math.min(0.34, Math.max(0.18, beatDur * 0.6));
    const dustLifeMin = Math.max(0.12, dustLifeMax * 0.55);
    fx.sprites({
      name: 'floorDust',
      at: 0,
      dur: beatDur,
      sprite: 'mote',
      count: Math.round(fx.p.dustMotes * fx.intensity),
      life: [dustLifeMin, dustLifeMax],
      from: { shape: 'ring', r: spread * 1.15 },
      dir: Math.PI * 0.5,
      spread: 2.4,
      speed: [0.68, 1.75],
      drag: 2.6,
      gravity: 6.2,
      size: [0.065 * (pixel ? 0.85 : 1), 0.115 * (pixel ? 0.9 : 1)],
      sizeOver: bump(0.28),
      ...(flat ? {} : { alphaOver: fall(0.35) }),
      color: ['core', 'accent', 'primary'],
      glow: 0.85,
      close: { size: keys([0, 1], [0.3, 0]) },
    });
  }

  // ---- 6. Grounded rhythmic floor light synced to each tap.
  fx.light({
    name: 'tapRing',
    dur: beatDur,
    color: 'primary',
    intensity: (u) => 1.15 * fx.p.tapBrightness * tapPulse(u),
    radius: R * 2.2,
    close: { alpha: keys([0, 1], [0.45, 0]) },
  });

  // ---- 7. Gentle rhythmic cane-tap audio cues across the 2 s period + soft settle on stop.
  for (let b = 0; b < beats; b += 1) {
    fx.sound('pop', {
      at: b * beatDur,
      pitch: 1.25 + (b % 2) * 0.08,
      volume: Math.min(0.75, 0.35 * fx.p.tapBrightness),
    });
  }
  fx.sound('whoosh', { when: 'stop', pitch: 0.9, volume: 0.35 });
  if (!calm) {
    fx.feel({ at: 0, shake: 0.015 });
  }
}

export default defineEffect({
  id: 'trail.walking-aid-stride-trail',
  title: 'Walking Aid Stride Trail',
  category: 'trail',
  use: 'A three-footed cane touches the floor in step with the walker: a soft ring of light blooms around the rubber tips, fades in about a fifth of a second, and waits calmly for the next tap.',
  find: {
    en: [
      'walking cane',
      'tripod cane',
      'stride trail',
      'footstep ring',
      'metronome pulse',
      'walking aid',
      'cadence ripple',
      'step glow',
    ],
    zh: ['手杖步伐', '三脚手杖', '步频光环', '节拍涟漪', '步行轨迹', '脚步光圈'],
  },
  events: ['buff.speed', 'ambient.dust', 'objective'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.03,
  extent: 1.9,
  extentMax: 2.75,
  elemental: true,
  params: {
    pulseInterval: {
      default: 0.67,
      min: 0.5,
      max: 2,
      about: 'Seconds between cane taps in the 2 s loop (snapped to 1, 2, 3 or 4 even taps per loop): 0.5 is a brisk cadence, 2 an unhurried step.',
    },
    pulseWidth: {
      default: 1,
      min: 0.45,
      max: 1.9,
      about: 'Thickness of the blooming tap ring and the three rubber-foot contact ripples.',
    },
    tapBrightness: {
      default: 1,
      min: 0.45,
      max: 1.65,
      about: 'Brightness and glow reach of the floor bloom each time the rubber tip touches down.',
    },
    ringRadius: {
      default: 1.25,
      min: 0.7,
      max: 1.85,
      about: 'How far outward the tap ring spreads across the floor in units.',
    },
    tripodSpread: {
      default: 0.42,
      min: 0.26,
      max: 0.65,
      about: 'Distance from the cane centre to each of its three rubber feet in units.',
    },
    ringHold: {
      default: 0.25,
      min: 0.14,
      max: 0.42,
      about: 'Seconds each tap ring takes to bloom and fade before waiting quietly for the next tap.',
    },
    trailDots: {
      default: 3,
      min: 0,
      max: 4,
      about: 'Receding stride-trail cadence dots left behind the cane along its path; 0 for none.',
    },
    dustMotes: {
      default: 10,
      min: 0,
      max: 22,
      about: 'Soft floor dust motes lifted around the rubber tips on each tap; 0 for none.',
    },
  },
  variants: {
    briskPace: {
      about: 'An energetic four-beat walking cadence in bright cyan-mint with crisp narrow rings and lively floor motes.',
      colors: ['#3be8ff', '#1b64c8', '#a8ff60', '#ffffff'],
      params: { pulseInterval: 0.5, pulseWidth: 0.72, ringHold: 0.18, dustMotes: 18 },
    },
    unhurried: {
      about: 'A slow evening stroll: one wide warm amber bloom per loop that lingers gently across the flagstones.',
      colors: ['#ffc44d', '#8c4e18', '#ff8547', '#fff6dc'],
      params: { pulseInterval: 2, ringRadius: 1.65, pulseWidth: 1.5, ringHold: 0.4, tapBrightness: 1.4 },
    },
    softMat: {
      about: 'A quiet cushioned landing on a hallway mat: muted sage-green ripples, broader ring and no floor dust.',
      colors: ['#8edbc0', '#2b6a5e', '#d6f5a3', '#f4fff9'],
      params: { tapBrightness: 0.65, pulseWidth: 1.35, dustMotes: 0, trailDots: 2 },
      parts: { floorDust: { off: true } },
      volume: 0.45,
    },
    compact: {
      about: 'A tidy indoor stride with a smaller ring radius, tighter tripod footprint and steady two-beat pace.',
      scale: 0.78,
      params: { ringRadius: 0.88, tripodSpread: 0.3, pulseInterval: 1, trailDots: 2 },
    },
  },
  source: 'walking-aid-stride-trail/tripod-cane-metronome-pulse',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
