import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import {
  chassisUnderglowTube,
  kartChassisSilhouette,
  tarmacPuddleRipple,
  wetTarmacPool,
} from '../../shapes/light-underglow-kart-neon.ts';

type Param =
  | 'flickerRate'
  | 'glowWidth'
  | 'poolDepth'
  | 'tubeThickness'
  | 'kartScale'
  | 'wetRipple'
  | 'sprayCount'
  | 'underglowHold';

const DURATION = 1.45;
const UP = Math.PI / 2;

function buildUnderglow(fx: Fx<Param>, calm: boolean): void {
  const { flickerRate, glowWidth, poolDepth, tubeThickness, kartScale, wetRipple, sprayCount, underglowHold } = fx.p;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const px = fx.look.theme.pixel;

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hiRole = (part: string): Role => (own(part) ? 'primary' : 'accent');

  // Starter double-stutter timing: flickerRate (0.45..1.8) controls how briskly the tube stutters twice and locks steady.
  // Clear visual progression: stutter 1 -> dip -> stutter 2 -> dip -> full steady band + wide blooming wet tarmac pool!
  const catchEnd = Math.min(0.78, Math.max(0.36, 0.26 + 0.30 / flickerRate));
  const s1Peak = catchEnd * 0.24;
  const s1Dip = catchEnd * 0.44;
  const s2Peak = catchEnd * 0.66;
  const s2Dip = catchEnd * 0.82;
  const tubeLit = (t: number): number => {
    if (calm) return Math.min(1, t / Math.max(0.25, catchEnd)) * (0.72 + 0.28 * underglowHold);
    const steady = 0.72 + 0.28 * underglowHold;
    if (t < s1Peak) return 0.24 + 0.56 * ease.out(t / s1Peak);
    if (t < s1Dip) return 0.80 - 0.44 * ease.inOut((t - s1Peak) / (s1Dip - s1Peak));
    if (t < s2Peak) return 0.36 + 0.58 * ease.out((t - s1Dip) / (s2Peak - s1Dip));
    if (t < s2Dip) return 0.94 - 0.38 * ease.inOut((t - s2Peak) / (s2Dip - s2Peak));
    if (t < catchEnd) return 0.56 + (steady - 0.56) * ease.out((t - s2Dip) / (catchEnd - s2Dip));
    return steady;
  };
  const poolLit = (t: number): number => {
    const steady = 0.72 + 0.28 * underglowHold;
    if (calm) return (0.28 + (steady - 0.28) * ease.out(Math.min(1, t / Math.max(0.28, catchEnd))));
    // Wet tarmac pool starts narrow & dim during the two stutters, then swells wide and bright once the tube catches!
    const base = Math.min(1, t / catchEnd);
    const stutter = t < catchEnd ? 0.14 * Math.sin((t / catchEnd) * Math.PI * 4) : 0;
    return Math.max(0.22, 0.24 + (steady - 0.24) * ease.inOut(base) + stutter);
  };

  const exitStart = 0.78;
  const exitEnd = 0.90;
  const mainDur = 1.38;
  const cleanScale = keys([0, 0.3], [0.07, 1], [exitStart, 1], [exitEnd, 0], [1, 0]);
  const cleanAlpha = flat ? 1 : keys([0, 0], [0.07, 1], [exitStart, 1], [exitEnd, 0], [1, 0]);

  // Clear vertical separation: sleek flat perspective tarmac puddle sits below the tyres, kart rides cleanly above!
  const kartHalfW = 1.24 * kartScale;
  const kartHalfH = 0.72 * kartScale;
  const kartY = 0.24 * kartScale;
  const poolY = -0.34 * kartScale;
  const tubeY = -0.10 * kartScale;

  // ---- 1) Wide sleek flat perspective pool of neon light spilled onto wet rain-slicked tarmac below
  fx.shape(wetTarmacPool, {
    name: 'tarmacPool',
    at: 0,
    dur: mainDur,
    pos: (u) => [0, tubeY + (poolY - tubeY) * cleanScale(u)],
    size: [glowWidth * 1.18, (0.24 + 0.13 * poolDepth) * 1.1],
    color: 'primary',
    color2: 'secondary',
    color3: hiRole('tarmacPool'),
    glow: 0.72,
    alpha: cleanAlpha,
    p: {
      scale: cleanScale,
      lit: (u) => poolLit(u * mainDur),
      wet: poolDepth,
      px,
    },
  });

  // ---- 2) Wet-tarmac raindrop ripples shimmering across the glowing puddle as the motor wakes
  if (wetRipple > 0) {
    const ripAt = catchEnd * 0.55;
    const ripDur = 0.74;
    fx.shape(tarmacPuddleRipple, {
      name: 'rainRipples',
      at: ripAt,
      dur: ripDur,
      pos: [0, poolY],
      size: [glowWidth * (0.82 + 0.18 * wetRipple), (0.22 + 0.10 * poolDepth) * (0.85 + 0.18 * wetRipple)],
      color: hiRole('rainRipples'),
      color2: 'primary',
      color3: 'secondary',
      glow: 0.85,
      alpha: flat ? 1 : fade(0.08, 0.28),
      p: {
        radius: ramp(0.18, 0.84, ease.outCubic),
        width: keys([0, 0.08 * (0.65 + 0.35 * wetRipple)], [0.22, 0.11 * (0.65 + 0.35 * wetRipple)], [0.84, 0], [1, 0]),
        px,
      },
    });
  }

  // ---- 3) Sleek low-slung side-profile racing kart chassis catching neon bounce on its lower skirts
  fx.shape(kartChassisSilhouette, {
    name: 'kartBody',
    at: 0,
    dur: mainDur,
    pos: (u) => {
      const t = u * mainDur;
      // Faint engine-wake vibration right as the starter catches steady; stays anchored to tubeY during scale-in/out.
      const rumble = !calm && t > catchEnd * 0.5 && t < catchEnd + 0.28 ? Math.sin(t * 58) * 0.018 * kartScale : 0;
      return [0, tubeY + (kartY - tubeY) * cleanScale(u) + rumble];
    },
    size: [kartHalfW, kartHalfH],
    color: 'secondary',
    color2: 'primary',
    color3: hiRole('kartBody'),
    glow: 0.42,
    alpha: cleanAlpha,
    p: {
      scale: cleanScale,
      bounce: (u) => tubeLit(u * mainDur),
      px,
    },
  });

  // ---- 4) Thin fluorescent neon strip tucked cleanly between the wheels under the chassis rail
  const tubeHalfW = 0.52 * kartScale;
  const tubeHalfH = (0.11 + 0.055 * tubeThickness) * Math.sqrt(kartScale);
  fx.shape(chassisUnderglowTube, {
    name: 'neonTube',
    at: 0,
    dur: mainDur,
    pos: [0.02 * kartScale, tubeY],
    size: [tubeHalfW, tubeHalfH],
    color: hiRole('neonTube'),
    color2: 'primary',
    color3: 'secondary',
    glow: 0.96,
    alpha: cleanAlpha,
    p: {
      scale: cleanScale,
      lit: (u) => tubeLit(u * mainDur),
      thick: tubeThickness,
      catchWave: (u) => {
        const t = u * mainDur;
        if (calm) return Math.min(1, t / Math.max(0.22, catchEnd));
        if (t < s1Dip) return 0.35 * Math.min(1, t / s1Peak);
        if (t < s2Dip) return 0.65 * Math.min(1, (t - s1Dip) / (s2Peak - s1Dip));
        return Math.min(1, 0.65 + 0.35 * ((t - s2Dip) / Math.max(0.05, catchEnd - s2Dip)));
      },
      px,
    },
  });

  // ---- 5) Starter plasma arc zipping across the neon strip between its ballast caps during catch
  const arcDur = Math.min(1.05, catchEnd + 0.46);
  const arcW = (0.045 + 0.025 * tubeThickness) * (flat ? 1.2 : 1);
  const arcColor: Role | readonly Role[] = own('ignitionArc')
    ? (soft ? ['secondary', 'primary'] : 'primary')
    : soft
      ? ['secondary', 'primary', 'accent']
      : 'accent';
  fx.ribbon({
    name: 'ignitionArc',
    at: 0.04,
    dur: arcDur,
    path: (s, u) => {
      const span = 0.56 * kartScale;
      const x = -span + 2 * span * s;
      const jitter = calm ? 0 : Math.sin(s * Math.PI * 3 + u * 18) * 0.03 * (1 - u);
      return [0.02 * kartScale + x, tubeY + jitter];
    },
    head: ramp(0.12, 1, ease.outCubic),
    tail: keys([0, 0], [0.58, 0], [1, 1]),
    width: keys([0, 0.01], [0.22, arcW], [0.76, arcW * 0.8], [0.94, 0], [1, 0]),
    taper: (s) => 0.25 + 0.75 * Math.sin(s * Math.PI),
    color: arcColor,
    alpha: flat ? keys([0, 1], [0.92, 1], [0.94, 0], [1, 0]) : fade(0.08, 0.26),
    glow: 0.92,
    segments: 16,
  });

  // ---- 6) Neon-lit rain beads and starter sparks jumping off the wet tarmac and falling under gravity
  const count = sprayCount > 0 ? Math.max(2, Math.round(sprayCount * fx.intensity)) : 0;
  if (count > 0) {
    fx.sprites({
      name: 'rainSpray',
      sprite: 'mote',
      at: s1Peak,
      emit: Math.max(0.16, catchEnd * 0.75),
      count,
      life: [0.22, 0.42],
      from: { shape: 'box', w: 1.2 * kartScale, h: 0.14, at: [0, poolY + 0.06] },
      dir: UP,
      spread: 2.1,
      speed: [0.95, 2.05],
      gravity: 4.6,
      drag: 1.35,
      size: px > 0 ? [0.05, 0.08] : [0.045, 0.085],
      sizeOver: keys([0, 0.35], [0.18, 1], [0.78, 0.75], [1, 0]),
      alphaOver: flat ? undefined : fade(0.08, 0.32),
      color: own('rainSpray') ? ['primary', 'secondary'] : [hiRole('rainSpray'), 'primary', 'secondary'],
      glow: 0.88,
    });
  }

  // ---- 7) Soft pool light spilling onto the rain-slicked tarmac in sync with the starter catch
  fx.light({
    name: 'light',
    color: 'primary',
    pos: [0, poolY],
    radius: Math.max(glowWidth, kartScale) * 2.1,
    intensity: (u) => {
      const t = u * DURATION;
      const tail = t > mainDur * exitStart ? Math.max(0, 1 - (t - mainDur * exitStart) / (mainDur * (exitEnd - exitStart))) : 1;
      return 1.15 * poolLit(t) * tail;
    },
  });

  if (!calm) {
    fx.feel({ at: catchEnd * 0.92, shake: 0.05, zoom: 0.012 });
  }
  fx.sound('sparkle', { at: s1Peak, pitch: 1.25, volume: 0.48 });
  fx.sound('sparkle', { at: s2Peak, pitch: 1.4, volume: 0.55 });
  fx.sound('whoosh', { at: catchEnd * 0.9, pitch: 0.95, volume: 0.62 });
}

export default defineEffect({
  id: 'light.underglow-kart-neon',
  title: 'Underglow Kart Neon',
  category: 'light',
  use: 'Play beneath a kart or street racer as its motor wakes: the thin neon strip under its chassis stutters twice like a catching tube, then locks into a steady band over wet tarmac.',
  find: {
    en: ['underglow', 'kart neon', 'neon strip', 'starter flicker', 'wet tarmac', 'racing kart', 'chassis glow', 'night circuit'],
    zh: ['卡丁车底盘灯', '霓虹灯带', '启动闪烁', '湿滑路面反光', '赛车底灯', '夜赛'],
  },
  events: ['spawn', 'ui.ready'],
  timing: 'once',
  duration: DURATION,
  extent: 2.1,
  center: [0, -0.05],
  // At glowWidth 2.0, poolDepth 1.75, kartScale 1.55, wetRipple 1.8: tarmacPool x reaches 2.30 and rainRipples x reaches 2.25.
  extentMax: 2.95,
  elemental: true,
  params: {
    flickerRate: {
      default: 1, min: 0.45, max: 1.8,
      about: 'Pace of the starter tube double-stutter before locking steady: 0.45 is a slow cold catch, 1.8 a snappy ignition.',
    },
    glowWidth: {
      default: 1.35, min: 0.75, max: 2.0,
      about: 'Horizontal width of the soft neon pool cast onto the wet tarmac beneath the kart, in units.',
    },
    poolDepth: {
      default: 1, min: 0.5, max: 1.75,
      about: 'Front-to-back depth and reflection streak richness of the glowing puddle on wet asphalt.',
    },
    tubeThickness: {
      default: 1, min: 0.5, max: 1.8,
      about: 'Thickness and brightness of the glowing neon strip tucked beneath the kart chassis.',
    },
    kartScale: {
      default: 1.2, min: 0.75, max: 1.55,
      about: 'Scale of the low-slung racing kart chassis, tyres and underglow rail, in units.',
    },
    wetRipple: {
      default: 1, min: 0, max: 1.8,
      about: 'Strength and spread of raindrop ripples shimmering across the lit tarmac puddle: 0 for none.',
    },
    sprayCount: {
      default: 18, min: 0, max: 40,
      about: 'Neon-lit rain beads and starter sparks kicked off the wet tarmac when the motor wakes: 0 for none.',
    },
    underglowHold: {
      default: 1, min: 0.55, max: 1.5,
      about: 'Steady-state brightness of the caught neon band and its underside bounce on the kart.',
    },
  },
  variants: {
    midnightBlue: {
      about: 'Electric midnight-cobalt kart underglow catching crisply over rain-drenched asphalt with wide wet reflection streaks.',
      colors: ['#29a3ff', '#162866', '#d6f4ff'],
      params: { glowWidth: 1.75, poolDepth: 1.45, wetRipple: 1.4 },
    },
    arcadePink: {
      about: 'Hot magenta-and-cyan night-circuit neon kit with a thick bright underglow tube and lively rain spray beads.',
      colors: ['#ff36a8', '#3c1566', '#7af7ff'],
      params: { tubeThickness: 1.65, sprayCount: 34, flickerRate: 1.45 },
    },
    coldBallast: {
      about: 'Sluggish emerald neon tube working through a slow cold-start double stutter before locking bright and steady.',
      colors: ['#39ff88', '#144d38', '#e3ff99'],
      speed: 0.85,
      params: { flickerRate: 0.48, underglowHold: 1.35, tubeThickness: 1.3 },
    },
    dryGarage: {
      about: 'Warm amber-gold kart underglow waking on dry pit concrete with a tight pool glow and no rain ripples or spray.',
      colors: ['#ffaa2b', '#4d2814', '#fff0b3'],
      params: { glowWidth: 1.0, wetRipple: 0, sprayCount: 0 },
      parts: { ignitionArc: { off: true } },
    },
    turboWide: {
      about: 'Oversized low-slung superkart casting an ultra-wide violet-blue neon puddle with bold ripples and brisk ignition.',
      colors: ['#7d5cff', '#211c5e', '#c7f5ff'],
      speed: 1.25,
      params: { kartScale: 1.48, glowWidth: 1.95, poolDepth: 1.6, wetRipple: 1.6 },
    },
  },
  source: 'underglow-kart-neon/underglow-kart-starter-flicker',
  build(fx) {
    buildUnderglow(fx, false);
  },
  reduced(fx) {
    buildUnderglow(fx, true);
  },
});
