import { bump, clamp01, defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { pitchLapDisc, thermalSheenWave, warmLampBeam } from '../../shapes/tech-lens-grinding-pitch-laps.ts';

type Params =
  | 'warmGlow'
  | 'softenRate'
  | 'sheenGain'
  | 'lapRadius'
  | 'spinSpeed'
  | 'grooveDensity'
  | 'wispCount'
  | 'rimGlints';

const DISC_R = 0.78;

function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.lapRadius;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const warmGlow = fx.p.warmGlow;
  const softenRate = fx.p.softenRate;
  const sheenGain = fx.p.sheenGain;
  const spin = calm ? 0.08 * fx.p.spinSpeed : fx.p.spinSpeed;
  const grooves = Math.round(fx.p.grooveDensity);

  // Subtle per-play angle of the warm overhead workshop lamp (upper-right quadrant) and starting spindle angle.
  const lampAngle = 0.92 + (fx.rand.next() - 0.5) * 0.28;
  const startAngle = fx.rand.angle();
  const phase = fx.rand.next();

  // Heat progression across the pitch lap: faster softenRate reaches full glossy sheen earlier.
  const heatAt = (u: number): number => {
    const t = clamp01((u - 0.05) / (0.74 / softenRate));
    return ease.inOut(t);
  };

  // Glossy sheen rises slightly behind the travelling heat front, peaking once the pitch softens.
  const sheenAt = (u: number): number => {
    const h = heatAt(u);
    const settle = smoothRange(0.14, 0.72, h);
    return settle * sheenGain;
  };

  const quad = (R / DISC_R) * k;
  const big = R / 1.22;

  // 1. The turning pitch lap disc on its iron spindle hub: starts dull matte, warms to a glossy sheen.
  fx.shape(pitchLapDisc, {
    name: 'pitchLap',
    dur: 1.66,
    size: flat
      ? (u) => quad * keys([0, 0.14], [0.1, 1], [0.8, 1], [0.92, 0])(u)
      : (u) => quad * (0.86 + 0.14 * ease.outCubic(clamp01(u / 0.16)) - 0.06 * ease.in(clamp01((u - 0.8) / 0.2))),
    color: 'secondary',
    color2: 'primary',
    color3: 'core',
    alpha: flat
      ? keys([0, 1], [0.91, 1], [0.93, 0])
      : keys([0, 0], [0.09, 1], [0.76, 1], [0.93, 0]),
    glow: flat ? 0.12 : 0.42,
    p: {
      radius: DISC_R,
      angle: (u) => startAngle + u * TAU * 0.95 * spin,
      warmth: heatAt,
      sheen: sheenAt,
      grooves,
      glowAmt: warmGlow,
      solid: flat ? 1 : 0,
      chunk,
      lampAngle,
      phase,
    },
  });

  // 2. Overhead warm workshop lamp beam and thermal light pool illuminating the lap from upper-right.
  const lampScale = 1 + 0.2 * (warmGlow - 1);
  const lampQuad = R * 1.28 * lampScale * k;
  const lampOffX = Math.cos(lampAngle) * R * 0.34 * k;
  const lampOffY = Math.sin(lampAngle) * R * 0.34 * k;
  fx.shape(warmLampBeam, {
    name: 'lampBeam',
    at: 0.03,
    dur: 1.56,
    pos: [lampOffX, lampOffY],
    size: flat
      ? (u) => lampQuad * keys([0, 0], [0.12, 1], [0.76, 1], [0.89, 0])(u)
      : (u) => lampQuad * (0.88 + 0.12 * ease.out(clamp01(u / 0.24))),
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    alpha: flat
      ? keys([0, 1], [0.88, 1], [0.9, 0])
      : keys([0, 0], [0.14, 0.72], [0.68, 0.8], [0.92, 0]),
    glow: flat ? 0.2 : 0.75,
    p: {
      angle: lampAngle,
      spread: 0.46 + 0.16 * clamp01((warmGlow - 0.25) / 1.75),
      warmth: (u) => warmGlow * (0.5 + 0.5 * ease.out(clamp01(u / 0.32))),
      pool: 0.56 + 0.12 * clamp01((warmGlow - 0.25) / 1.75),
      solid: flat ? 1 : 0,
      shimmer: calm ? 0 : (u) => u * TAU * 0.8,
    },
  });
  fx.light({
    name: 'lampBeam',
    at: 0.03,
    dur: 1.56,
    pos: [lampOffX, lampOffY],
    color: 'primary',
    intensity: (u) => (0.5 + 0.95 * warmGlow) * keys([0, 0], [0.18, 1], [0.72, 1], [0.94, 0])(u),
    radius: R * 2.2 * lampScale,
  });

  // 3. Expanding thermal softening waves & glossy specular sheen sweep travelling across the pitch face.
  const waveDur1 = clamp01(1 / softenRate) * 0.42 + 0.68;
  const waveQuad = (R / DISC_R) * k;
  fx.shape(thermalSheenWave, {
    name: 'sheenSweep',
    at: 0.12,
    dur: Math.min(1.36, waveDur1),
    size: waveQuad,
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    alpha: flat
      ? keys([0, 1], [0.9, 1], [0.94, 0])
      : keys([0, 0], [0.14, 0.95], [0.68, 0.85], [0.93, 0]),
    glow: flat ? 0.2 : 0.85,
    p: {
      radius: ramp(0.18, DISC_R * 0.96, ease.outCubic),
      width: (u) => ((flat ? 0.092 : 0.062) + 0.048 * sheenGain) * keys([0, 0.25], [0.22, 1], [0.74, 0.6], [0.92, 0])(u),
      sheen: sheenGain,
      lampAngle,
      solid: flat ? 1 : 0,
      ripple: calm ? 0 : 0.02,
    },
  });
  // Second lustrous sheen crest following once the heat penetrates deeper into the pitch.
  fx.shape(thermalSheenWave, {
    name: 'sheenSweep',
    at: 0.42,
    dur: Math.min(1.12, waveDur1 * 0.82),
    size: waveQuad,
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    alpha: flat
      ? keys([0, 1], [0.88, 1], [0.92, 0])
      : keys([0, 0], [0.18, 0.88], [0.64, 0.75], [0.92, 0]),
    glow: flat ? 0.2 : 0.9,
    p: {
      radius: ramp(0.24, DISC_R * 0.92, ease.out),
      width: (u) => ((flat ? 0.072 : 0.048) + 0.042 * sheenGain) * keys([0, 0.2], [0.28, 1], [0.7, 0.48], [0.9, 0])(u),
      sheen: sheenGain * 1.15,
      lampAngle: lampAngle + 0.22,
      solid: flat ? 1 : 0,
      ripple: calm ? 0 : 0.015,
    },
  });

  // 4. Turning iron spindle motion arcs riding along the outer lap bevel.
  const arcSpan = calm ? 0.55 : 0.85 + 0.35 * clamp01((fx.p.spinSpeed - 0.25) / 2.25);
  const arcBaseW = (flat ? 0.115 : 0.075) * Math.sqrt(big) * (0.75 + 0.25 * sheenGain);
  for (let i = 0; i < 2; i += 1) {
    const baseOff = startAngle + i * Math.PI;
    const arcR = R * (i === 0 ? 1.05 : 0.98);
    fx.ribbon({
      name: 'spindleArcs',
      at: 0.08 + i * 0.07,
      dur: 1.42,
      segments: 20,
      path: (s, u) => {
        const a = baseOff + u * TAU * 0.92 * spin + (s - 0.5) * arcSpan * Math.PI;
        return [Math.cos(a) * arcR * k, Math.sin(a) * arcR * k];
      },
      head: keys([0, 0.15], [0.22, 1], [0.82, 1], [0.94, 1]),
      tail: keys([0, 0], [0.22, 0], [0.72, 0.2], [0.94, 1]),
      width: (u) => arcBaseW * k * keys([0, 0], [0.16, 1], [0.74, 0.85], [0.92, 0])(u),
      taper: (s) => Math.sin(s * Math.PI) ** 0.7,
      color: i === 0 ? ['accent', 'accent', 'core'] : ['secondary', 'primary', 'core'],
      alpha: flat ? 1 : keys([0, 0], [0.15, 0.92], [0.76, 0.82], [0.92, 0]),
      glow: flat ? 0.25 : 0.88,
    });
  }

  // 5. Buoyant thermal wisps rising gently off the warmed pitch face (real negative gravity).
  if (fx.p.wispCount >= 1) {
    fx.sprites({
      name: 'heatWisp',
      at: 0.18,
      emit: 0.82,
      sprite: 'mote',
      count: fx.p.wispCount * fx.intensity,
      life: [0.34, 0.62],
      from: { shape: 'disc', r: R * 0.72 * k },
      dir: Math.PI * 0.5,
      spread: 0.65,
      speed: [0.24 * big, 0.62 * big],
      gravity: -2.2 * (0.75 + 0.25 * warmGlow),
      drag: 1.5,
      wobble: calm ? undefined : { amp: 0.1 * big, freq: 4.5 },
      size: [0.072 * big * (0.8 + 0.2 * warmGlow), 0.13 * big * (0.8 + 0.2 * warmGlow)],
      sizeOver: bump(0.32),
      alphaOver: flat ? undefined : bump(0.35),
      color: ['accent', 'primary', 'secondary'],
      glow: flat ? 0.3 : 0.92,
    });
  }

  // 6. Glossy specular glints & warm beads flung gently off the turning iron rim (real downward gravity).
  if (fx.p.rimGlints >= 1) {
    const glintCount = fx.p.rimGlints * fx.intensity;
    fx.sprites({
      name: 'rimGlints',
      at: 0.16,
      emit: 0.9,
      sprite: 'spark',
      count: glintCount * 0.65,
      life: [0.26, 0.54],
      from: { shape: 'ring', r: R * 0.98 * k },
      speed: [0.45 * big * (calm ? 0.45 : 1), 1.35 * big * (calm ? 0.45 : 1)],
      gravity: 4.5,
      drag: 3.2,
      size: [0.055 * big, 0.092 * big],
      aspect: pixel ? [1.2, 1.8] : [1.8, 3.2],
      sizeOver: fall(0.28),
      alphaOver: flat ? undefined : fall(0.42),
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0.35 : 0.95,
    });
    fx.sprites({
      name: 'rimGlints',
      at: 0.24,
      emit: 0.8,
      sprite: 'flare',
      count: glintCount * 0.35,
      life: [0.28, 0.52],
      from: { shape: 'ring', r: R * 0.86 * k },
      speed: [0.15 * big, 0.5 * big],
      gravity: 3.2,
      drag: 2.8,
      orbit: calm ? 0 : [0.4 * spin, 0.9 * spin],
      size: [0.08 * big * (0.75 + 0.25 * sheenGain), 0.145 * big * (0.75 + 0.25 * sheenGain)],
      spin: calm || pixel ? 0 : [-4, 4],
      sizeOver: bump(0.35),
      alphaOver: flat ? undefined : bump(0.35),
      color: ['core', 'primary', 'accent'],
      glow: flat ? 0.35 : 1,
    });
  }

  // Workshop audio & subtle mechanical feel.
  fx.sound('charge', { at: 0.04, pitch: 0.72 + 0.14 * clamp01((fx.p.spinSpeed - 0.25) / 2.25), volume: 0.48 });
  fx.sound('sweep', { at: 0.42, pitch: 0.92 + 0.12 * clamp01((softenRate - 0.4) / 1.6), volume: 0.42 });
  fx.sound('sparkle', { at: 0.92, pitch: 1.12, volume: 0.38 });
  if (!calm) {
    fx.feel({ at: 0.05, shake: 0.04, zoom: 0.01 });
    fx.feel({ at: 0.65, shake: 0.03, zoom: 0.015 });
  }
}

function smoothRange(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(1e-5, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'tech.lens-grinding-pitch-laps',
  title: 'Lens Grinding Pitch Laps',
  category: 'tech',
  kind: 'creep',
  objects: ['pitchLap'],
  use: 'A turning grooved pitch lap on an iron spindle slowly softens under a warm workshop lamp from dull matte to a glossy sheen.',
  find: {
    en: [
      'lens grinding pitch laps',
      'pitch lap',
      'lens polishing',
      'iron spindle',
      'warming pitch',
      'glossy sheen',
      'optics workshop',
      'thermal softening',
    ],
    zh: ['磨镜沥青盘', '沥青抛光盘', '镜头研磨', '预热抛光', '光泽渐变', '光学工坊'],
  },
  events: ['ui.ready'],
  timing: 'once',
  duration: 1.8,
  extent: 2.25,
  // At max lapRadius (1.75), warmGlow (2), sheenGain (2), lamp cone, wisps & rim glints stay inside 3.65 units.
  extentMax: 3.65,
  elemental: true,
  source: 'lens-grinding-pitch-laps/pitch-lap-first-warming',
  params: {
    warmGlow: {
      default: 1,
      min: 0.25,
      max: 2,
      about: 'Strength and spread of the warm overhead lamp lighting the pitch lap.',
    },
    softenRate: {
      default: 1,
      min: 0.4,
      max: 2,
      about: 'How quickly heat travels across the pitch face to soften it from dull to glossy.',
    },
    sheenGain: {
      default: 1,
      min: 0.3,
      max: 2,
      about: 'Brightness and breadth of the glossy specular sheen across the softened pitch.',
    },
    lapRadius: {
      default: 1.22,
      min: 0.65,
      max: 1.75,
      about: 'Radius of the turning pitch lap disc in units.',
    },
    spinSpeed: {
      default: 1,
      min: 0.25,
      max: 2.5,
      about: 'Turning speed of the iron spindle and grooved pitch face.',
    },
    grooveDensity: {
      default: 5,
      min: 3,
      max: 9,
      about: 'Number of pitch-lap channels cut across the face of the disc.',
    },
    wispCount: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Warm thermal wisps rising from the heated pitch surface; 0 for none.',
    },
    rimGlints: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Glossy glints and warm beads shed from the turning spindle rim; 0 for none.',
    },
  },
  variants: {
    amberLamp: {
      about: 'Classic workshop amber lamp warming dark pitch into a rich golden-copper gloss.',
      colors: ['#ffb347', '#73311a', '#ff6e2b', '#fff5cc'],
      params: { warmGlow: 1.45, sheenGain: 1.5, softenRate: 1.15, wispCount: 20 },
    },
    coldStart: {
      about: 'A stiff, cool-lit lap warming slowly under a faint bluish lamp with minimal vapor.',
      colors: ['#6ec8ff', '#27426b', '#b8f0ff', '#eefaff'],
      params: { warmGlow: 0.55, softenRate: 0.45, sheenGain: 0.6, spinSpeed: 0.5, wispCount: 4, rimGlints: 4 },
      speed: 0.8,
    },
    hotPolish: {
      about: 'Fast-spinning lap flooded with intense heat, bold sheen bands and dense rising wisps.',
      colors: ['#ff5a36', '#9e1c20', '#ffd24c', '#ffffff'],
      params: {
        warmGlow: 1.85,
        softenRate: 1.9,
        sheenGain: 1.9,
        spinSpeed: 2.2,
        grooveDensity: 8,
        wispCount: 28,
        rimGlints: 24,
      },
      scale: 1.08,
    },
    fineOptical: {
      about: 'Compact precision lap with finely grooved facets, bright sheen sweep and no loose rim spray.',
      colors: ['#c68cff', '#482878', '#78f0d8', '#f5ecff'],
      params: { lapRadius: 0.85, grooveDensity: 9, sheenGain: 1.4, wispCount: 8 },
      parts: { rimGlints: { off: true } },
    },
    rainbowStone: {
      about: 'A dark stone disc turns as polishing brings out a rainbow sheen across its face.',
      colors: ['#4342e9', '#1c1129', '#ff3480', '#44ffba'],
      params: {
        warmGlow: 0.3,
        softenRate: 1.18,
        sheenGain: 1.8,
        lapRadius: 1.45,
        spinSpeed: 0.72,
        grooveDensity: 3,
        wispCount: 0,
        rimGlints: 6,
      },
      parts: {
        lampBeam: { off: true },
        sheenSweep: { colors: ['#ff248c', '#ffb526', '#38ff9e', '#ffca32'] },
      },
      speed: 0.8,
    },
    ironFlywheel: {
      about: 'A heavy iron flywheel spins rapidly on its hub with silver streaks along the rim.',
      colors: ['#69727b', '#686f75', '#aeb9bf', '#f1f3f4'],
      params: {
        lapRadius: 1.65,
        spinSpeed: 2.5,
        grooveDensity: 3,
        warmGlow: 0.25,
        softenRate: 1.4,
        sheenGain: 0.6,
        wispCount: 0,
        rimGlints: 0,
      },
      parts: { lampBeam: { off: true }, sheenSweep: { off: true } },
      speed: 1.8,
      glow: 0.15,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
