import { defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Closing, Fx, Role } from '../../core/index.ts';
import {
  harmonicChoirColumn,
  overtoneApexCrest,
  overtoneCrownBase,
  overtoneHaloTiers,
} from '../../shapes/holy-overtone-halo-stack.ts';

type Param =
  | 'ringCount'
  | 'ringSpacing'
  | 'haloTint'
  | 'crownRadius'
  | 'ringWeight'
  | 'breathRate'
  | 'moteRate'
  | 'crestSize';

/** Exact 2.0 s loop period: whole frames at 12 fps (pixel), 15 fps (toon), 30 fps and 60 fps. */
const PERIOD = 2.0;
const ATTACK = 0.26;
const RELEASE = 0.48;
const UP = Math.PI / 2;

function closeIn(e: number): number {
  if (e < 0.16) return 1 + 0.06 * ease.out(e / 0.16);
  return 1.06 * (1 - ease.in(Math.min(1, (e - 0.16) / 0.60)));
}

function buildHaloStack(fx: Fx<Param>, calm: boolean): void {
  const { ringSpacing, haloTint, crownRadius, ringWeight, moteRate, crestSize } = fx.p;
  const ringCount = Math.round(fx.p.ringCount);
  const breaths = calm ? 1 : Math.max(1, Math.round(fx.p.breathRate));
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const px = fx.look.theme.pixel;

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hiRole = (part: string): Role => (own(part) ? 'primary' : 'accent');

  // Vertical layout: fundamental brow crown at baseY = -0.56, stacked overtone rings climb to topY.
  const baseY = -0.56;
  const stackH = 0.82 + 0.56 * ringSpacing;
  const midY = baseY + stackH * 0.56;
  const topY = baseY + stackH * 1.08;

  const solidClose: Closing = flat
    ? { size: (e) => (closeIn(e) < 0.34 ? 0 : closeIn(e)) }
    : { size: (e) => (closeIn(e) < 0.05 ? 0 : closeIn(e)), alpha: (e) => Math.max(0, 1 - ease.in(Math.min(1, e / 0.76))) };
  const shrinkSprites: Closing = { size: keys([0, 1], [0.34, 0]) };

  // Seamless harmonic loop phase (completes exact integer `breaths` cycles per PERIOD = 2.0 s).
  const phase = (u: number): number => (u * breaths) % 1;
  const orbitAngle = (u: number): number => (calm ? 0 : u * TAU);

  // ---- 1) Vertical harmonic standing-wave vocal resonance column connecting the stacked halo rings
  fx.shape(harmonicChoirColumn, {
    name: 'resonanceColumn',
    loop: false,
    dur: ATTACK,
    pos: [0, midY],
    size: [crownRadius * 0.56, stackH * 0.74],
    color: 'secondary',
    color2: 'primary',
    color3: hiRole('resonanceColumn'),
    glow: 0.65,
    alpha: (u) => (u < 1 ? (flat ? 1 : ease.out(Math.min(1, u * 1.4))) : 0),
    p: {
      scale: (u) => 0.26 + 0.74 * ease.outBack(u),
      phase: 0,
      count: ringCount,
      tint: haloTint,
      px,
    },
  });
  fx.shape(harmonicChoirColumn, {
    name: 'resonanceColumn',
    at: ATTACK,
    pos: [0, midY],
    size: [crownRadius * 0.56, stackH * 0.74],
    color: 'secondary',
    color2: 'primary',
    color3: hiRole('resonanceColumn'),
    glow: 0.65,
    alpha: 1,
    p: {
      scale: 1,
      phase,
      count: ringCount,
      tint: haloTint,
      px,
    },
    close: solidClose,
  });

  // ---- 2) Fundamental golden brow crown hovering at the base with orbiting harmonic facets
  fx.shape(overtoneCrownBase, {
    name: 'browCrown',
    loop: false,
    dur: ATTACK,
    pos: [0, baseY],
    size: [crownRadius * 1.14, crownRadius * 0.40],
    color: 'primary',
    color2: hiRole('browCrown'),
    color3: 'secondary',
    glow: 0.72,
    alpha: (u) => (u < 1 ? (flat ? 1 : ease.out(Math.min(1, u * 1.4))) : 0),
    p: {
      scale: (u) => 0.26 + 0.74 * ease.outBack(u),
      weight: ringWeight,
      angle: 0,
      tint: haloTint,
      px,
    },
  });
  fx.shape(overtoneCrownBase, {
    name: 'browCrown',
    at: ATTACK,
    pos: [0, baseY],
    size: [crownRadius * 1.14, crownRadius * 0.40],
    color: 'primary',
    color2: hiRole('browCrown'),
    color3: 'secondary',
    glow: 0.72,
    alpha: 1,
    p: {
      scale: 1,
      weight: ringWeight,
      angle: orbitAngle,
      tint: haloTint,
      px,
    },
    close: solidClose,
  });

  // ---- 3) Rising vertical stack of concentric higher-overtone halo rings shrinking outward and pulsing in turn
  fx.shape(overtoneHaloTiers, {
    name: 'haloStack',
    loop: false,
    dur: ATTACK,
    pos: [0, midY],
    size: [crownRadius * 1.16, stackH * 0.80],
    color: 'primary',
    color2: hiRole('haloStack'),
    color3: 'secondary',
    glow: 0.86,
    alpha: (u) => (u < 1 ? (flat ? 1 : ease.out(Math.min(1, u * 1.4))) : 0),
    p: {
      scale: (u) => 0.26 + 0.74 * ease.outBack(u),
      count: ringCount,
      phase: 0,
      weight: ringWeight,
      tint: haloTint,
      px,
    },
  });
  fx.shape(overtoneHaloTiers, {
    name: 'haloStack',
    at: ATTACK,
    pos: [0, midY],
    size: [crownRadius * 1.16, stackH * 0.80],
    color: 'primary',
    color2: hiRole('haloStack'),
    color3: 'secondary',
    glow: 0.86,
    alpha: 1,
    p: {
      scale: 1,
      count: ringCount,
      phase,
      weight: ringWeight,
      tint: haloTint,
      px,
    },
    close: solidClose,
  });

  // ---- 4) Ascending helical chord ribbon spiraling smoothly up around the stacked overtone rings
  const ribW = (0.048 + 0.028 * ringWeight) * (flat ? 1.2 : 1);
  const ribColor: Role | readonly Role[] = own('chordRibbon')
    ? (soft ? ['secondary', 'primary'] : 'primary')
    : soft
      ? ['secondary', 'primary', 'accent']
      : 'accent';
  fx.ribbon({
    name: 'chordRibbon',
    at: ATTACK,
    path: (s, u) => {
      const a = (calm ? 0 : u * TAU * breaths) + s * TAU * 1.5;
      const r = crownRadius * (0.84 - 0.44 * s);
      const y = baseY + stackH * 1.02 * s;
      return [Math.cos(a) * r, y + Math.sin(a) * r * 0.22];
    },
    width: ribW,
    taper: (s) => 0.22 + 0.78 * Math.sin(s * Math.PI),
    color: ribColor,
    alpha: flat ? 1 : 0.78,
    glow: 0.88,
    segments: 24,
    close: flat
      ? { size: keys([0, 1], [0.22, 0.5], [0.24, 0]), alpha: keys([0, 1], [0.22, 1], [0.24, 0]) }
      : { size: keys([0, 1], [0.30, 0]), alpha: keys([0, 1], [0.30, 0]) },
  });

  // ---- 5) Radiant zenith tuning star poised atop the overtone stack + final chime flare on stop()
  if (crestSize > 0) {
    const crestQ = (0.24 + 0.20 * crestSize) * Math.sqrt(crownRadius);
    fx.shape(overtoneApexCrest, {
      name: 'apexStar',
      loop: false,
      dur: ATTACK,
      pos: [0, topY],
      size: crestQ,
      color: hiRole('apexStar'),
      color2: 'primary',
      color3: 'secondary',
      glow: 0.92,
      alpha: (u) => (u < 1 ? (flat ? 1 : ease.out(Math.min(1, u * 1.4))) : 0),
      p: {
        scale: (u) => 0.25 + 0.75 * ease.outBack(u),
        pulse: 0.9,
        angle: 0,
        px,
      },
    });
    fx.shape(overtoneApexCrest, {
      name: 'apexStar',
      at: ATTACK,
      pos: [0, topY],
      size: crestQ,
      color: hiRole('apexStar'),
      color2: 'primary',
      color3: 'secondary',
      glow: 0.92,
      alpha: 1,
      p: {
        scale: 1,
        pulse: (u) => 0.72 + 0.36 * Math.sin(u * TAU * breaths),
        angle: (u) => (calm ? 0 : u * TAU * 0.5),
        px,
      },
      close: solidClose,
    });
    // Closing chime pulse right as the singer releases the note.
    fx.shape(overtoneApexCrest, {
      name: 'apexStar',
      when: 'stop',
      dur: 0.22,
      pos: [0, topY],
      size: crestQ * 1.25,
      color: hiRole('apexStar'),
      color2: 'primary',
      color3: 'secondary',
      glow: 0.95,
      alpha: flat ? 1 : ramp(1, 0, ease.out),
      p: {
        scale: ramp(1, 0, ease.outCubic),
        pulse: 1.1,
        angle: 0.4,
        px,
      },
    });
  }

  // ---- 6) Buoyant harmonic motes rising through the stacked halo rings under negative gravity
  const rate = moteRate > 0 ? Math.max(2, moteRate * fx.intensity) : 0;
  const moteColor: Role | readonly Role[] = own('overtoneMotes')
    ? ['primary', 'secondary']
    : [hiRole('overtoneMotes'), 'primary', 'secondary'];
  const moteSizeOver = flat ? keys([0, 0.4], [0.15, 1], [0.76, 0.8], [1, 0]) : keys([0, 0.35], [0.15, 1], [0.78, 0.75], [1, 0.2]);
  const moteAlphaOver = flat ? undefined : fade(0.1, 0.32);

  if (rate > 0) {
    // Opening chord lift-off puff from the fundamental brow ring.
    fx.sprites({
      name: 'overtoneMotes',
      loop: false,
      at: 0.05,
      emit: 0.14,
      sprite: 'mote',
      count: Math.max(4, Math.round(rate * 0.4)),
      life: [0.45, 0.85],
      from: { shape: 'ring', r: crownRadius * 0.72, at: [0, baseY] },
      dir: UP,
      spread: 0.55,
      speed: [0.45, 0.95],
      gravity: -2.5,
      drag: 0.65,
      size: px > 0 ? [0.055, 0.085] : [0.05, 0.09],
      sizeOver: moteSizeOver,
      alphaOver: moteAlphaOver,
      color: moteColor,
      glow: 0.9,
    });
    // Sustained stream: max life (1.0 s) divides PERIOD (2.0 s) cleanly for exact seamless loop.
    fx.sprites({
      name: 'overtoneMotes',
      at: ATTACK,
      sprite: 'mote',
      rate,
      life: [0.45, 1.0],
      from: { shape: 'box', w: crownRadius * 1.4, h: 0.25, at: [0, baseY] },
      dir: UP,
      spread: 0.45,
      speed: [0.35, 0.85],
      gravity: -2.6,
      drag: 0.6,
      size: px > 0 ? [0.055, 0.088] : [0.05, 0.095],
      sizeOver: moteSizeOver,
      alphaOver: moteAlphaOver,
      wobble: calm ? undefined : { amp: 0.1, freq: 1.5 },
      color: moteColor,
      glow: 0.9,
      close: shrinkSprites,
    });
    // Final release scatter lifting cleanly off the crown and clearing well before release ends.
    fx.sprites({
      name: 'overtoneMotes',
      when: 'stop',
      emit: 0.06,
      sprite: 'mote',
      count: Math.max(4, Math.round(rate * 0.4)),
      life: [0.16, 0.24],
      from: { shape: 'box', w: crownRadius * 1.1, h: 0.4, at: [0, midY] },
      dir: UP,
      spread: 0.6,
      speed: [1.2, 2.2],
      gravity: -2.4,
      drag: 0.8,
      size: px > 0 ? [0.055, 0.085] : [0.05, 0.09],
      sizeOver: keys([0, 1], [0.72, 0.85], [1, 0]),
      alphaOver: flat ? undefined : fade(0.06, 0.25),
      color: moteColor,
      glow: 0.9,
    });
  }

  // ---- 7) Warm vocal-halo light breathing softly across the stacked crown
  fx.light({
    name: 'light',
    at: ATTACK,
    pos: [0, midY],
    color: 'primary',
    radius: Math.max(crownRadius, stackH) * 1.9,
    intensity: (u) => 0.65 + 0.35 * Math.sin(u * TAU * breaths),
    close: { alpha: (e) => Math.max(0, 1 - ease.in(Math.min(1, e / 0.8))) },
  });

  if (!calm) {
    fx.feel({ at: 0.04, shake: 0.03, zoom: 0.012 });
  }
  fx.sound('heal', { at: 0.02, pitch: 1.1, volume: 0.55 });
  fx.sound('sparkle', { when: 'stop', pitch: 1.35, volume: 0.5 });
}

export default defineEffect({
  id: 'holy.overtone-halo-stack',
  title: 'Overtone Halo Stack',
  category: 'holy',
  kind: 'rings',
  objects: [],
  use: 'Play above a singer, bard, cleric or resonant shrine while a note is held: concentric overtone halo rings rise in a glowing crown above the brow and pulse outward until the song ends.',
  find: {
    en: ['overtone halo', 'halo stack', 'celestial crown', 'harmonic rings', 'bard song', 'holy aura', 'choir halo', 'angelic rings'],
    zh: ['泛音光环', '圣洁光冠', '叠层光圈', '和声光环', '咏唱光环', '神圣祝福'],
  },
  events: ['buff.luck', 'charge.gather'],
  timing: 'sustained',
  duration: PERIOD,
  attack: ATTACK,
  release: RELEASE,
  extent: 2.15,
  center: [0, 0.28],
  // At crownRadius 1.65, ringSpacing 1.65, crestSize 1.8: top crest reaches y ≈ 2.02 and buoyant motes reach y ≈ 2.65 (2.37 above center).
  extentMax: 3.15,
  elemental: true,
  params: {
    ringCount: {
      default: 4, min: 2, max: 6,
      about: 'Number of concentric overtone halo rings stacked above the brow; rounded to a whole number.',
    },
    ringSpacing: {
      default: 1, min: 0.45, max: 1.65,
      about: 'Vertical gap and climb height separating each higher overtone ring in the stack.',
    },
    haloTint: {
      default: 0.5, min: 0, max: 1,
      about: 'Harmonic colour balance climbing up the halo stack: 0 leans to the main tone, 1 lifts into secondary and accent overtones.',
    },
    crownRadius: {
      default: 1.26, min: 0.65, max: 1.65,
      about: 'Width of the fundamental lower halo ring hovering above the brow, in units.',
    },
    ringWeight: {
      default: 1, min: 0.5, max: 1.85,
      about: 'Thickness of the glowing overtone halo bands: 0.5 is whisper-thin wire, 1.85 bold celestial bands.',
    },
    breathRate: {
      default: 1, min: 1, max: 3,
      about: 'Harmonic pulse waves climbing the stack every two seconds; rounded to a whole number so the loop joins cleanly.',
    },
    moteRate: {
      default: 20, min: 0, max: 44,
      about: 'Luminous harmonic motes rising buoyantly through the stacked rings per second: 0 for none.',
    },
    crestSize: {
      default: 1, min: 0, max: 1.8,
      about: 'Size of the resonant zenith tuning star poised atop the overtone stack: 0 for none.',
    },
  },
  variants: {
    goldenChoir: {
      about: 'Warm cathedral-gold five-ring overtone crown with generous spacing, rich harmonic bands and rising gilded motes.',
      colors: ['#ffd24c', '#c96818', '#fff6c7'],
      params: { ringCount: 5, ringSpacing: 1.25, ringWeight: 1.35, moteRate: 30 },
    },
    violetVespers: {
      about: 'Twilight amethyst six-ring ladder narrowing tall into the rafters with high secondary overtone tint and fine bands.',
      colors: ['#b56bff', '#3b248a', '#f2d9ff'],
      speed: 0.85,
      params: { ringCount: 6, ringSpacing: 1.5, haloTint: 0.9, ringWeight: 0.7 },
    },
    dawnSoprano: {
      about: 'Brisk crystalline rose-and-sky treble crown pulsing rapidly with bright zenith crest and shimmering spiral ribbon.',
      colors: ['#ff7eb6', '#5698ff', '#fff2fa'],
      speed: 1.35,
      params: { breathRate: 3, crestSize: 1.65, crownRadius: 1.35, moteRate: 34 },
    },
    quietDrone: {
      about: 'Intimate mint-silver two-ring low hum hovering softly with tight spacing, zero rising motes and no zenith star.',
      colors: ['#6cf0c8', '#1d6963', '#e0fff6'],
      params: { ringCount: 2, ringSpacing: 0.55, moteRate: 0, crestSize: 0 },
      parts: { chordRibbon: { off: true } },
      volume: 0.5,
    },
    celestialArch: {
      about: 'Grand wide-spanning sapphire-and-gold choir crown with bold thick halo rings and buoyant upward star shower.',
      colors: ['#42b8ff', '#1e429c', '#ffe994'],
      params: { crownRadius: 1.6, ringCount: 5, ringWeight: 1.7, moteRate: 40, crestSize: 1.5 },
    },
    risingTierStripes: {
      about: 'Six bright glowing yellow-gold horizontal tiers stacked cleanly with no crown or star, pulsing rapidly upward.',
      colors: ['#fff65c', '#ffbc26', '#ffffff'],
      speed: 1.2,
      intensity: 1.15,
      glow: 1.35,
      brightness: 1.15,
      params: { ringCount: 6, ringSpacing: 1.65, haloTint: 0.25, crownRadius: 1.48, ringWeight: 1.85, breathRate: 3, moteRate: 0, crestSize: 0 },
      parts: {
        browCrown: { off: true },
        resonanceColumn: { off: true },
        chordRibbon: { off: true },
        haloStack: { stretch: [1.26, 0.72] },
      },
    },
  },
  source: 'overtone-halo-stack/quelmar-overtone-crown',
  build(fx) {
    buildHaloStack(fx, false);
  },
  reduced(fx) {
    buildHaloStack(fx, true);
  },
});
