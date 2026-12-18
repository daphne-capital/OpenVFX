import { clamp01, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  projectorBeamCorona,
  projectorFresnelDome,
  projectorHousing,
  projectorVentSpill,
} from '../../shapes/light-overhead-projector-transparency.ts';

type Params =
  | 'warmUpTime'
  | 'lampGlow'
  | 'flickerRate'
  | 'stageSize'
  | 'domeRadius'
  | 'ventCount'
  | 'fresnelRings'
  | 'dustMotes';

const DURATION = 2.1;
const UP = Math.PI / 2;

/** Both standard and reduced-motion versions share one builder so timing and parts never drift apart. */
function make(fx: Fx<Params>, calm: boolean): void {
  const warmUp = fx.p.warmUpTime;
  const lampGlow = fx.p.lampGlow;
  const flicker = calm ? 0 : fx.p.flickerRate;
  const stageSize = fx.p.stageSize;
  const domeR = fx.p.domeRadius;
  const vents = Math.round(fx.p.ventCount);
  const rings = Math.round(fx.p.fresnelRings);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  const bodyAt = 0.05;
  const bodyDur = 1.9;
  const switchU = 0.08;
  const warmEndU = 0.16 + 0.56 * warmUp;

  const shrinkCurve = flat
    ? calm
      ? keys([0, 0.52], [0.09, 1], [0.84, 1], [0.93, 0])
      : keys([0, 0.44], [0.09, 1.04], [0.16, 1], [0.84, 1], [0.93, 0])
    : calm
      ? keys([0, 0.9], [0.1, 1], [0.85, 1], [0.97, 0.8])
      : keys([0, 0.72], [0.1, 1.04], [0.16, 1], [0.85, 1], [0.97, 0.76]);

  const bodyAlpha = flat ? 1 : keys([0, 0], [0.07, 1], [0.84, 0.96], [0.96, 0]);

  // Cold-start filament warm-up with authentic quivering flicker that steadies once warm
  const heatCurve = (u: number): number => {
    if (u < switchU) return 0;
    const progress = clamp01((u - switchU) / Math.max(0.08, warmEndU - switchU));
    const base = ease.outCubic(progress);
    const quiverEnv = Math.sin(progress * Math.PI) * (1 - progress * 0.45);
    const quiver = flicker > 0 ? 0.24 * quiverEnv * Math.sin(u * bodyDur * flicker * TAU) : 0;
    const down = u > 0.84 ? 1 - ease.in(clamp01((u - 0.84) / 0.12)) : 1;
    return clamp01((base + quiver) * down);
  };

  // Smooth transition to steady bright white disc once the filament finishes warming
  const steadyCurve = (u: number): number => {
    const start = switchU + (warmEndU - switchU) * 0.55;
    const rise = ease.smooth(clamp01((u - start) / Math.max(0.1, warmEndU + 0.1 - start)));
    const down = u > 0.84 ? 1 - ease.in(clamp01((u - 0.84) / 0.12)) : 1;
    return clamp01(rise * down);
  };

  const switchOn = (u: number): number => (u >= switchU && u <= 0.92 ? 1 : 0);

  // ---- Slatted warm filament rays spilling out through the side cooling louvers (retract cleanly before shrink)
  const ventHeat = (u: number): number => {
    const h = heatCurve(u);
    const retract = u > 0.76 ? clamp01((0.83 - u) / 0.07) : 1;
    return h * retract;
  };
  fx.shape(projectorVentSpill, {
    name: 'ventSpill',
    space: 'ground',
    at: bodyAt,
    dur: bodyDur,
    size: [stageSize * (1.06 + 0.14 * Math.min(1.5, lampGlow)), stageSize * 0.96],
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: 0.9,
    alpha: flat ? 1 : keys([0, 0], [0.1, 0.95], [0.76, 0.9], [0.85, 0]),
    p: {
      vents,
      heat: ventHeat,
      reach: (u) => 0.68 + 0.26 * clamp01(ventHeat(u) * (0.72 + 0.28 * lampGlow)),
      width: (u) => (flat ? 0.13 : 0.11) * (ventHeat(u) <= 0.02 ? 0 : 0.65 + 0.35 * ventHeat(u)),
    },
  });

  // ---- Dark metal lamp housing deck with side vents and lighted power switch
  fx.shape(projectorHousing, {
    name: 'lampHousing',
    space: 'ground',
    at: bodyAt,
    dur: bodyDur,
    size: [stageSize, stageSize],
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    glow: 0.38,
    alpha: bodyAlpha,
    p: {
      domeR,
      vents,
      heat: heatCurve,
      sw: switchOn,
      shrink: shrinkCurve,
    },
  });

  // ---- Circular Fresnel glass dome with coiled filament warming into a bright steady disc
  fx.shape(projectorFresnelDome, {
    name: 'fresnelDome',
    space: 'ground',
    at: bodyAt,
    dur: bodyDur,
    size: [stageSize, stageSize],
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: 0.88,
    alpha: bodyAlpha,
    p: {
      domeR,
      rings,
      heat: heatCurve,
      steady: steadyCurve,
      glow: lampGlow,
      shrink: shrinkCurve,
    },
  });

  // ---- Luminous circular lens corona expanding smoothly around the dome as the lamp steadies
  const coronaAt = Math.min(1.0, bodyAt + (switchU + (warmEndU - switchU) * 0.45) * bodyDur);
  const coronaDur = Math.max(0.42, 1.66 - coronaAt);
  const coronaSize = stageSize * (0.82 + 0.26 * lampGlow);
  fx.shape(projectorBeamCorona, {
    name: 'beamCorona',
    space: 'ground',
    at: coronaAt,
    dur: coronaDur,
    size: coronaSize,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: 0.9,
    alpha: flat ? 1 : keys([0, 0], [0.18, 0.92], [0.72, 0.8], [0.95, 0]),
    p: {
      radius: calm ? ramp(0.58, 0.72, ease.outCubic) : ramp(0.46, 0.78, ease.outCubic),
      width: flat
        ? keys([0, 0.14], [0.24, 0.11], [0.76, 0.065], [0.93, 0])
        : ramp(0.12 * Math.min(1.3, lampGlow), 0.04, ease.out),
      bloom: Math.min(1.4, lampGlow),
    },
  });

  // ---- Classroom chalk dust motes lifted by the cooling fan draft and settling under real gravity
  if (fx.p.dustMotes > 0) {
    const moteCount = Math.max(4, Math.round(fx.p.dustMotes * fx.intensity * (calm ? 0.45 : 1)));
    const moteSize = pix ? keys([0, 0.4], [0.16, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.3], [0.16, 1], [0.78, 0.72], [1, 0]);
    const moteAlpha = pix ? undefined : fade(0.1, 0.34);

    fx.sprites({
      name: 'chalkDust',
      sprite: calm ? 'mote' : 'spark',
      at: 0.22,
      count: moteCount,
      emit: 0.95,
      life: [0.42, 0.68],
      from: { shape: 'disc', r: stageSize * domeR * 0.75 },
      dir: UP,
      spread: calm ? 0.4 : 1.05,
      speed: calm ? [0.45, 0.8] : [0.85, 1.55],
      gravity: calm ? 1.1 : 2.9,
      drag: 0.72,
      size: [0.06, 0.1],
      aspect: calm ? 1 : [1.1, 1.7],
      sizeOver: moteSize,
      alphaOver: moteAlpha,
      color: ['core', 'accent', 'primary'],
      glow: 0.92,
    });
  }

  // ---- Real host stage light warming from filament flicker to steady illumination
  fx.light({
    name: 'stageLight',
    at: bodyAt,
    dur: bodyDur - 0.04,
    color: 'primary',
    intensity: (u) => heatCurve(u) * (0.7 + 0.55 * lampGlow),
    radius: stageSize * (1.8 + 0.6 * lampGlow),
  });

  // ---- Power switch click, warming hum, and steady chime
  fx.sound('pop', { at: bodyAt + switchU * bodyDur, pitch: 1.25, volume: 0.42 });
  fx.sound('charge', { at: bodyAt + (switchU + 0.03) * bodyDur, pitch: 0.85, volume: 0.32 });
  fx.sound('sparkle', { at: Math.min(1.55, bodyAt + warmEndU * bodyDur), pitch: 1.08, volume: 0.34 });

  if (!calm) {
    fx.feel({ at: bodyAt + switchU * bodyDur, shake: 0.05 });
  }
}

export default defineEffect({
  id: 'light.overhead-projector-transparency',
  title: 'Overhead Projector Transparency',
  category: 'light',
  kind: 'glow',
  objects: ['lampHousing', 'fresnelDome'],
  source: 'overhead-projector-transparency/projector-lamp-cold-start',
  use: 'An overhead projector lamp housing clicks on, warming a filament glow through its side cooling vents until its Fresnel glass dome steadies into a bright luminous disc.',
  find: {
    en: ['overhead projector', 'projector lamp', 'cold start', 'filament glow', 'fresnel dome', 'classroom projector', 'lamp warm up', 'transparency stage'],
    zh: ['投影仪灯泡', '胶片投影仪', '灯丝预热', '菲涅尔透镜', '散热孔微光', '冷启动灯光'],
  },
  events: ['ui.ready', 'checkpoint'],
  timing: 'once',
  duration: DURATION,
  extent: 1.95,
  extentMax: 3.1,
  elemental: true,
  params: {
    warmUpTime: { default: 0.48, min: 0.18, max: 0.78, about: 'Share of the play the filament takes to warm up into a steady bright disc.' },
    lampGlow: { default: 1.0, min: 0.5, max: 1.65, about: 'Radius and radiance of the bright steady disc and outer lens corona.' },
    flickerRate: { default: 8, min: 0, max: 20, about: 'Cold-start filament flicker rate during warm-up, in pulses per second; 0 for a smooth rise.' },
    stageSize: { default: 1.5, min: 1.0, max: 2.2, about: 'Half-size of the projector lamp housing and stage deck, in units.' },
    domeRadius: { default: 0.72, min: 0.48, max: 0.9, about: 'Size of the circular Fresnel glass dome relative to the housing.' },
    ventCount: { default: 5, min: 3, max: 8, about: 'Number of side cooling louver vents glowing along each flank; rounded to a whole number.' },
    fresnelRings: { default: 6, min: 3, max: 10, about: 'Number of concentric Fresnel lens grooves etched across the glass dome.' },
    dustMotes: { default: 18, min: 0, max: 40, about: 'Classroom chalk dust specks lifted in the warm lamp beam; 0 for none.' },
  },
  variants: {
    tungstenWarm: {
      about: 'A classic warm classroom halogen bulb glowing amber through slate housing vents into a golden-white disc.',
      colors: ['#ffae2b', '#4b5563', '#f97316'],
      params: { warmUpTime: 0.62, flickerRate: 12, lampGlow: 1.25 },
    },
    coolXenon: {
      about: 'A brisk lecture-hall cyan xenon lamp snapping quickly to full glow with fine Fresnel rings and extra dust.',
      colors: ['#22d3ee', '#334155', '#6366f1'],
      speed: 1.25,
      params: { warmUpTime: 0.24, fresnelRings: 9, dustMotes: 32, lampGlow: 1.4 },
    },
    retroAmber: {
      about: 'An aged schoolroom projector with a slow sputtering warm-up, wide cooling vents and no outer beam corona.',
      colors: ['#f59e0b', '#78350f', '#dc2626'],
      speed: 0.82,
      params: { warmUpTime: 0.74, flickerRate: 18, ventCount: 7 },
      parts: { beamCorona: { off: true } },
    },
    compactStage: {
      about: 'A small tabletop transparency unit with a snug glass dome, coarse Fresnel grooves and no chalk dust.',
      colors: ['#10b981', '#1e3a5f', '#eab308'],
      params: { stageSize: 1.15, domeRadius: 0.6, fresnelRings: 4, dustMotes: 0 },
    },
    warmBoxLeak: {
      about: 'Warm amber light leaks through the side slits of a dark metal box.',
      colors: ['#ffb433', '#352829', '#ff8d19'],
      speed: 0.8,
      params: { warmUpTime: 0.56, flickerRate: 0, lampGlow: 1.5, stageSize: 1.4, domeRadius: 0.48, ventCount: 3, dustMotes: 0 },
      parts: { fresnelDome: { off: true }, beamCorona: { off: true }, ventSpill: { size: 1.08 } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
