import { defineEffect, ease, fade, fall } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { octopusFan, octopusMantle, splayCurrent, suckerDots } from '../../shapes/ambient-octopus-arm-splay.ts';

type Params =
  | 'armCount'
  | 'splaySpeed'
  | 'coilTightness'
  | 'fanRadius'
  | 'armWidth'
  | 'suckerGlow'
  | 'tipCurl'
  | 'droplets';

// Total duration in seconds. All layers curl and shrink cleanly to 0 by CLOSE_END (leaving clean frames even at 12fps).
const DURATION = 1.65;
const CLOSE_START = 1.16;
const CLOSE_END = 1.38;

/** Clamped 0..1 linear progress between `a` and `b`. */
function span01(t: number, a: number, b: number): number {
  if (b <= a) return t >= b ? 1 : 0;
  return Math.max(0, Math.min(1, (t - a) / (b - a)));
}

/** Smooth closing multiplier (1 until CLOSE_START, eased down to 0 by CLOSE_END). */
function closeFactor(t: number): number {
  if (t <= CLOSE_START) return 1;
  return 1 - ease.inCubic(span01(t, CLOSE_START, CLOSE_END));
}

function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const arms = Math.max(4, Math.min(8, Math.round(fx.p.armCount)));
  const speed = fx.p.splaySpeed;
  const coilT = fx.p.coilTightness;
  const fanR = fx.p.fanRadius;
  const armW = fx.p.armWidth;
  const sGlow = fx.p.suckerGlow;
  const curl = fx.p.tipCurl;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Release ripple sweeps from the coiled tips inward toward the mantle, unfurling the spiral into a wide fan.
  const unfurlStart = 0.1;
  const unfurlDur = Math.min(0.98, 0.7 / Math.pow(speed, 0.65));
  const unfurlEnd = unfurlStart + unfurlDur;

  const splayAt = (t: number): number => ease.inOut(span01(t, unfurlStart, unfurlEnd));
  const openAt = (t: number): number => (0.28 + 0.72 * ease.outBack(span01(t, 0, 0.12))) * closeFactor(t);

  // Shared arm spine curves so `octopusFan` and `suckerDots` remain locked pixel-for-pixel across every frame.
  const coilAt = (t: number): number => {
    const sp = splayAt(t);
    const startCoil = 0.7 + coilT * 2.1;
    const endCoil = 0.14 + 0.22 * curl;
    const closeWind = (1 - closeFactor(t)) * 1.4;
    return startCoil + (endCoil - startCoil) * sp + closeWind;
  };
  const reachAt = (t: number): number => {
    const sp = splayAt(t);
    return (0.48 + 0.39 * sp) * closeFactor(t);
  };
  const rippleAt = (t: number): number => {
    const p = span01(t, unfurlStart, unfurlEnd);
    return 1.05 - 0.92 * ease.inOut(p);
  };
  const phaseAt = (t: number): number => (calm ? 0.4 : t * 4.4);
  const fanQuad = fanR * 1.12;

  // 1. Expanding water-current ripple ring beneath the uncoiling octopus arms.
  const ringQuad = fanR * 1.18;
  fx.shape(splayCurrent, {
    name: 'waterRing',
    at: 0,
    dur: CLOSE_END,
    size: (u) => ringQuad * openAt(u * CLOSE_END),
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    alpha: flat
      ? 1
      : (u) => {
          const t = u * CLOSE_END;
          return ease.out(span01(t, 0, 0.1)) * closeFactor(t);
        },
    glow: soft ? 0.6 : 0.15,
    p: {
      expand: (u) => {
        const t = u * CLOSE_END;
        return (0.18 + 0.82 * splayAt(t)) * closeFactor(t);
      },
      arms,
      twist: (u) => (calm ? 0.4 : u * 2.4),
    },
  });

  // 2. N polar-folded octopus arms unfurling from a tight spiral into a wide flat star fan.
  fx.shape(octopusFan, {
    name: 'arms',
    at: 0,
    dur: CLOSE_END,
    size: (u) => fanQuad * openAt(u * CLOSE_END),
    rot: (u) => (calm ? 0 : -0.35 * (1 - splayAt(u * CLOSE_END))),
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    alpha: flat
      ? 1
      : (u) => {
          const t = u * CLOSE_END;
          return ease.out(span01(t, 0, 0.08)) * closeFactor(t);
        },
    glow: soft ? 0.68 : 0.14,
    p: {
      arms,
      coil: (u) => coilAt(u * CLOSE_END),
      reach: (u) => reachAt(u * CLOSE_END),
      width: armW,
      curl: calm ? curl * 0.35 : curl,
      ripple: (u) => rippleAt(u * CLOSE_END),
      phase: (u) => phaseAt(u * CLOSE_END),
    },
  });

  // 3. Twin rows of luminous glowing sucker dots marching along every arm, brightening as the ripple passes.
  fx.shape(suckerDots, {
    name: 'suckers',
    at: 0,
    dur: CLOSE_END,
    size: (u) => fanQuad * openAt(u * CLOSE_END),
    rot: (u) => (calm ? 0 : -0.35 * (1 - splayAt(u * CLOSE_END))),
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    alpha: flat
      ? 1
      : (u) => {
          const t = u * CLOSE_END;
          return ease.out(span01(t, 0, 0.1)) * closeFactor(t);
        },
    glow: soft ? 0.95 : 0.25,
    p: {
      arms,
      coil: (u) => coilAt(u * CLOSE_END),
      reach: (u) => reachAt(u * CLOSE_END),
      width: armW,
      curl: calm ? curl * 0.35 : curl,
      ripple: (u) => rippleAt(u * CLOSE_END),
      phase: (u) => phaseAt(u * CLOSE_END),
      glowAmt: sGlow,
    },
  });

  // 4. Playful central octopus mantle dome pulsing warmly as the tip-to-mantle ripple arrives home.
  const mantleSize = 0.34 + 0.12 * fanR;
  fx.shape(octopusMantle, {
    name: 'mantle',
    at: 0,
    dur: CLOSE_END,
    size: (u) => mantleSize * openAt(u * CLOSE_END),
    color: 'secondary',
    color2: 'primary',
    color3: 'core',
    alpha: flat
      ? 1
      : (u) => {
          const t = u * CLOSE_END;
          return ease.out(span01(t, 0, 0.08)) * closeFactor(t);
        },
    glow: soft ? 0.6 : 0.14,
    p: {
      pulse: (u) => {
        const t = u * CLOSE_END;
        const arrive = Math.sin(span01(t, unfurlEnd - 0.18, unfurlEnd + 0.26) * Math.PI);
        return Math.max(0.25, arrive) * closeFactor(t);
      },
    },
  });

  // 5. Glowing current wake streaks flung off the unfurling arm tips as the fan spreads outward.
  const wakeCount = Math.max(8, Math.round((arms * 2 + 4) * fx.intensity));
  fx.sprites({
    name: 'wake',
    at: unfurlStart + unfurlDur * 0.25,
    dur: Math.max(0.22, Math.min(unfurlDur * 0.75, CLOSE_START - unfurlStart - 0.38)),
    sprite: 'spark',
    count: wakeCount,
    from: { shape: 'ring', r: fanR * 0.72 },
    speed: calm ? [0.18, 0.4] : [0.55, 1.35],
    drag: 3.2,
    gravity: -0.4,
    life: [0.18, 0.32],
    size: [0.055, 0.095],
    aspect: [2.0, 3.6],
    sizeOver: fall(0.28),
    alphaOver: pix ? 1 : fade(0.12, 0.35),
    color: ['accent', 'core', 'primary'],
    glow: soft ? 1 : 0.3,
  });

  // 6. Sunlit rock sand flecks and water droplets stirred off the reef bed, settling under real gravity.
  if (fx.p.droplets > 0) {
    const dropCount = Math.max(4, Math.round(fx.p.droplets * fx.intensity));
    fx.sprites({
      name: 'droplets',
      at: unfurlStart,
      dur: Math.max(0.24, Math.min(unfurlDur, CLOSE_START - unfurlStart - 0.36)),
      sprite: 'mote',
      count: dropCount,
      from: { shape: 'ring', r: fanR * 0.64 },
      speed: calm ? [0.14, 0.35] : [0.42, 1.05],
      drag: 1.5,
      gravity: 1.9,
      life: [0.22, 0.34],
      size: [0.05, 0.095],
      sizeOver: fall(0.26),
      alphaOver: pix ? 1 : fade(0.12, 0.32),
      color: ['accent', 'secondary', 'primary'],
      glow: soft ? 0.75 : 0.18,
    });
  }

  // 7. Ambient underwater bioglow light expanding as the arms fan wide and sucker rows brighten.
  fx.light({
    name: 'light',
    at: 0,
    dur: CLOSE_END,
    color: 'primary',
    radius: fanR * 2.1,
    intensity: (u) => {
      const t = u * CLOSE_END;
      return (0.4 + splayAt(t) * (0.9 + 0.5 * sGlow)) * k * closeFactor(t);
    },
  });

  // 8. Timed underwater current whoosh, sucker bioglow sparkle, and gentle pop when the ripple hits the mantle.
  fx.sound('whoosh', { at: unfurlStart, pitch: 0.84 + speed * 0.1, volume: 0.55 });
  fx.sound('sparkle', { at: unfurlStart + unfurlDur * 0.5, pitch: 1.05, volume: 0.52 });
  fx.sound('pop', { at: Math.min(CLOSE_START - 0.08, unfurlEnd), pitch: 1.15, volume: 0.48 });
  if (!calm) {
    fx.feel({ at: Math.min(CLOSE_START - 0.08, unfurlEnd), shake: 0.06 * k, zoom: 0.02 });
  }
}

export default defineEffect({
  id: 'ambient.octopus-arm-splay',
  title: 'Octopus Arm Splay',
  category: 'ambient',
  source: 'octopus-arm-splay/octopus-arm-splay-coil-release',
  use: 'Play on a reef rock, tidepool or shapeshifting creature when a tight coil of octopus arms catches a tip-to-mantle ripple and unfurls into a glowing fan.',
  find: {
    en: [
      'octopus arms',
      'tentacle fan',
      'coil release',
      'sucker glow',
      'sea creature',
      'shapeshift',
      'underwater fan',
      'tidepool ripple',
      'arm splay',
    ],
    zh: ['章鱼触手', '腕足展开', '吸盘发光', '海洋生物', '变身展开', '水流波纹'],
  },
  events: ['spawn'],
  timing: 'once',
  duration: DURATION,
  elemental: true,
  extent: 2.05,
  center: [0, 0],
  extentMax: 3.1,
  params: {
    armCount: {
      default: 8,
      min: 4,
      max: 8,
      about: 'Number of octopus arms fanning out from the mantle; rounded to a whole number.',
    },
    splaySpeed: {
      default: 1.0,
      min: 0.45,
      max: 1.9,
      about: 'How quickly the ripple releases the spiral coil into a flat fan: 0.45 languid unfurl, 1.9 snappy burst.',
    },
    coilTightness: {
      default: 1.0,
      min: 0.3,
      max: 1.9,
      about: 'How tightly the arms wind into a spiral before the release ripple unwinds them.',
    },
    fanRadius: {
      default: 1.55,
      min: 0.95,
      max: 2.35,
      about: 'Full outward reach of the splayed octopus arms, in units.',
    },
    armWidth: {
      default: 1.0,
      min: 0.6,
      max: 1.55,
      about: 'Thickness of the tapered octopus arms.',
    },
    suckerGlow: {
      default: 1.0,
      min: 0.3,
      max: 2.0,
      about: 'Size and brightness of the glowing rows of sucker dots along each arm.',
    },
    tipCurl: {
      default: 1.0,
      min: 0.2,
      max: 1.9,
      about: 'Playful curl and wave sway along the unfurled arm tips.',
    },
    droplets: {
      default: 24,
      min: 0,
      max: 48,
      about: 'Sand flecks and sunlit current droplets stirred off the rock as the arms splay; 0 for none.',
    },
  },
  variants: {
    reefTeal: {
      about: 'Playful reef octopus in luminous teal: eight nimble arms with glowing gold-aqua sucker rows and swirling droplets.',
      colors: ['#20c997', '#0b7285', '#ffe066'],
      params: { armCount: 8, coilTightness: 1.35, suckerGlow: 1.4, droplets: 30 },
    },
    abyssalBioglow: {
      about: 'Deep-sea bioluminescence: six wide coiled arms unfurling slowly with blazing magenta-violet sucker lanterns.',
      colors: ['#7950f2', '#364fc7', '#ff6b9d'],
      params: { armCount: 6, splaySpeed: 0.55, coilTightness: 1.75, armWidth: 1.35, suckerGlow: 1.85 },
    },
    sunburstSnap: {
      about: 'Startled reef dart: eight long coral-orange arms snapping open fast with bright gold tip wakes and heavy spray.',
      colors: ['#ff922b', '#d9480f', '#ffd43b'],
      params: { armCount: 8, splaySpeed: 1.8, fanRadius: 2.15, tipCurl: 1.65, droplets: 44 },
    },
    kelpStar: {
      about: 'Compact five-arm tidepool starfish: broad emerald limbs unrolling gently with soft current rings and no spray.',
      colors: ['#51cf66', '#2b8a3e', '#99e9f2'],
      params: { armCount: 5, fanRadius: 1.15, armWidth: 1.45, droplets: 0 },
      parts: { wake: { off: true } },
    },
    inkMimic: {
      about: 'Sleek nocturnal mimic: four crisp high-contrast arms stretching wide with sharp lilac sucker rings and tight current.',
      colors: ['#4dabf7', '#1c7ed6', '#e599f7'],
      params: { armCount: 4, fanRadius: 1.9, armWidth: 0.72, coilTightness: 0.5 },
      parts: { waterRing: { size: 0.78 } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
