import { defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import {
  beaconBaseRing,
  beaconColumn,
  beaconCrownStar,
  beaconHarmonicRing,
} from '../../shapes/beam-respawn-beacon-rematerialise.ts';

type Param =
  | 'ringSpread'
  | 'glowHeight'
  | 'columnWidth'
  | 'forkSpread'
  | 'ringCount'
  | 'forkVibration'
  | 'motes'
  | 'crownSize';

const DURATION = 1.35;
const UP = Math.PI / 2;

function buildBeacon(fx: Fx<Param>, calm: boolean): void {
  const { ringSpread, glowHeight, columnWidth, forkSpread, forkVibration, crownSize } = fx.p;
  const ringCount = Math.round(fx.p.ringCount);
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const px = fx.look.theme.pixel;
  const seedPhase = fx.rand.angle();

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hiRole = (part: string): Role => (own(part) ? 'primary' : 'accent');

  // ---- Ground respawn pad ring and expanding harmonic ripple
  fx.shape(beaconBaseRing, {
    name: 'basePad',
    space: 'ground',
    at: 0,
    dur: 1.2,
    size: ringSpread * 1.18,
    color: 'primary',
    color2: 'secondary',
    color3: hiRole('basePad'),
    glow: 0.85,
    alpha: flat ? 1 : fade(0.05, 0.18),
    p: {
      padR: 0.42,
      padW: keys([0, 0.04], [0.1, 0.11], [0.7, 0.09], [0.88, 0], [1, 0]),
      waveR: ramp(0.24, 0.86, ease.outCubic),
      waveW: keys([0, 0.09], [0.18, 0.08], [0.65, 0], [1, 0]),
      pulse: keys([0, 0.2], [0.14, 1], [0.7, 0.85], [0.88, 0], [1, 0]),
      px,
    },
  });

  // ---- Vertical respawn beacon column lighting from base upward
  fx.shape(beaconColumn, {
    name: 'column',
    at: 0.04,
    dur: 1.2,
    pos: [0, glowHeight * 0.5],
    size: [columnWidth * 1.78, glowHeight * 0.58],
    color: 'primary',
    color2: 'secondary',
    color3: hiRole('column'),
    glow: 0.85,
    alpha: flat ? 1 : keys([0, 0.35], [0.1, 1], [0.74, 1], [0.95, 0], [1, 0]),
    p: {
      rise: (u) => (u < 0.34 ? 0.06 + 0.94 * ease.outCubic(u / 0.34) : 1),
      thin: keys([0, 0.55], [0.16, 1], [0.70, 0.94], [0.94, 0], [1, 0]),
      shimmer: (u) => (calm ? 0 : u * 2.4),
      vibe: calm ? 0 : forkVibration,
      px,
    },
  });

  // ---- Twin climbing tuning-fork ribbons bending gracefully outward at the crown
  const ribW = (0.10 + 0.06 * columnWidth) * (flat ? 1.18 : 1);
  const ribHead = (u: number): number => (u < 0.40 ? ease.outCubic(u / 0.40) : 1);
  const ribTail = keys([0, 0], [0.66, 0], [1, 1]);
  const ribWidth = keys([0, ribW * 0.45], [0.18, ribW], [0.74, ribW * 0.85], [0.95, 0], [1, 0]);
  const ribAlpha = flat ? 1 : fade(0.06, 0.18);
  const ribColor: Role | readonly Role[] = own('forkRibbons')
    ? (soft ? ['secondary', 'primary'] : 'primary')
    : soft
      ? ['secondary', 'primary', 'accent']
      : 'accent';

  for (const sign of [-1, 1] as const) {
    fx.ribbon({
      name: 'forkRibbons',
      at: 0.06,
      dur: 1.04,
      path: (s, u) => {
        // Climb steadily up the post, then arch cleanly outward at the top like a struck tuning fork.
        const bendT = Math.max(0, (s - 0.50) / 0.50);
        const y = glowHeight * (0.03 + 0.93 * s - 0.05 * bendT ** 2.6);
        const postX = columnWidth * 0.48 + 0.07 * Math.sin(s * Math.PI);
        const flareX = postX + Math.max(0.18, forkSpread - postX) * (0.35 * bendT + 0.65 * bendT ** 1.75);
        const vib = calm
          ? 0
          : forkVibration * 0.06 * Math.sin(s * 14 - u * 18 + seedPhase) * Math.max(0, 1 - u * 0.72) * Math.sin(s * Math.PI);
        return [sign * (flareX + vib), y];
      },
      head: ribHead,
      tail: ribTail,
      width: ribWidth,
      taper: (s) => 0.46 + 0.54 * Math.sin(s * Math.PI * 0.9 + 0.14),
      color: ribColor,
      alpha: ribAlpha,
      glow: 0.92,
      segments: 26,
    });
  }

  // ---- Climbing harmonic standing-wave halo rings wrapping horizontally around the vertical column
  const ringMaxR = Math.max(columnWidth * 1.7, forkSpread * 0.95);
  for (let i = 0; i < ringCount; i += 1) {
    const startAt = 0.1 + (i * 0.40) / Math.max(ringCount, 1);
    const dur = Math.min(0.60, DURATION - startAt - 0.14);
    fx.shape(beaconHarmonicRing, {
      name: 'crownRings',
      at: startAt,
      dur,
      pos: (u) => [0, glowHeight * (0.08 + 0.78 * ease.outCubic(u))],
      size: [
        (u) => (columnWidth * 1.45 + (ringMaxR - columnWidth * 1.45) * ease.in(u)) * 1.18,
        (u) => (columnWidth * 1.45 + (ringMaxR - columnWidth * 1.45) * ease.in(u)) * 0.46,
      ],
      color: hiRole('crownRings'),
      color2: 'primary',
      color3: 'secondary',
      glow: 0.9,
      alpha: flat ? 1 : fade(0.08, 0.25),
      p: {
        radius: ramp(0.56, 0.78, ease.outCubic),
        width: keys([0, 0.16], [0.22, 0.14], [0.85, 0], [1, 0]),
        px,
      },
    });
  }

  // ---- Radiant diamond crown star blooming between the twin tuning-fork prongs
  fx.shape(beaconCrownStar, {
    name: 'crownFlare',
    at: 0.36,
    dur: 0.72,
    pos: [0, glowHeight * 0.86],
    size: crownSize * (0.86 + 0.14 * k),
    color: hiRole('crownFlare'),
    color2: 'primary',
    color3: 'secondary',
    glow: 0.95,
    alpha: flat ? 1 : fade(0.12, 0.25),
    p: {
      size: keys([0, 0.1], [0.18, 0.88], [0.7, 0.78], [0.94, 0], [1, 0]),
      pulse: (u) => (calm ? 0.5 : 0.5 + 0.5 * Math.sin(u * TAU * 3)),
      px,
    },
  });

  // ---- Buoyant rematerialisation motes lifting upward through the beacon column
  const moteCount = fx.p.motes > 0 ? Math.max(2, Math.round(fx.p.motes * fx.intensity)) : 0;
  if (moteCount > 0) {
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      at: 0.04,
      emit: 0.44,
      count: moteCount,
      life: [0.36, 0.58],
      from: { shape: 'box', w: Math.min(ringSpread * 1.4, columnWidth * 2.6 + 0.5), h: 0.45, at: [0, 0.25] },
      dir: UP,
      spread: 0.32,
      speed: [glowHeight * 0.38, glowHeight * 0.65],
      gravity: -2.4,
      drag: 0.45,
      wobble: calm ? undefined : { amp: 0.12, freq: 1.6 },
      size: px > 0 ? [0.055, 0.085] : [0.055, 0.1],
      sizeOver: keys([0, 0.22], [0.18, 1], [0.74, 0.72], [1, 0]),
      alphaOver: flat ? undefined : fade(0.12, 0.3),
      color: own('motes') ? ['primary', 'secondary'] : [hiRole('motes'), 'primary', 'secondary'],
      glow: 0.95,
    });
  }

  fx.light({
    name: 'light',
    color: 'primary',
    pos: [0, glowHeight * 0.45],
    radius: Math.max(ringSpread * 2.2, glowHeight * 1.15),
    intensity: keys([0, 0.2], [0.3, 1.65], [0.72, 1.35], [1, 0]),
  });

  if (!calm) {
    fx.feel({ at: 0.04, shake: 0.1, zoom: 0.02 });
  }
  fx.sound('rise', { at: 0.02, pitch: 1.05, volume: 0.75 });
  fx.sound('sparkle', { at: 0.38, pitch: 1.18, volume: 0.7 });
  fx.sound('heal', { at: 0.44, pitch: 1.24, volume: 0.55 });
}

export default defineEffect({
  id: 'beam.respawn-beacon-rematerialise',
  title: 'Respawn Beacon Rematerialise',
  category: 'beam',
  objects: ['basePad'],
  use: 'Play at the base of a respawn beacon or checkpoint pad: twin ribbons of light climb the post and flare outward like a struck tuning fork as a tall steady column rematerialises the player.',
  find: {
    en: ['respawn beacon', 'rematerialise', 'revive beam', 'tuning fork beacon', 'checkpoint pillar', 'spawn column', 'waystation beacon', 'light pillar'],
    zh: ['重生信标', '重塑光柱', '复活光束', '音叉信标', '传送光柱', '重生点'],
  },
  events: ['respawn', 'checkpoint', 'spawn'],
  timing: 'once',
  duration: DURATION,
  extent: 2.95,
  center: [0, 1.35],
  // At glowHeight 5.2 + crownSize 1.25, top reaches y ≈ 5.72 (dist 4.37 from center 1.35); ringSpread 2.2 reaches y = -2.60 (dist 3.95).
  extentMax: 4.9,
  elemental: true,
  params: {
    ringSpread: {
      default: 1.3, min: 0.65, max: 2.2,
      about: 'Outer radius of the harmonic ground rings rippling across the respawn pad, in units.',
    },
    glowHeight: {
      default: 3.7, min: 2.0, max: 5.2,
      about: 'Height of the glowing beacon column and climbing tuning-fork ribbons, in units.',
    },
    columnWidth: {
      default: 0.48, min: 0.22, max: 0.85,
      about: 'Half-width of the central respawn light column, in units.',
    },
    forkSpread: {
      default: 1.35, min: 0.55, max: 2.1,
      about: 'How wide the twin climbing ribbons bend outward at the top of the beacon like a tuning fork, in units.',
    },
    ringCount: {
      default: 3, min: 1, max: 5,
      about: 'Number of harmonic standing-wave rings climbing the beacon column; rounded to a whole number.',
    },
    forkVibration: {
      default: 1, min: 0, max: 2.2,
      about: 'Amplitude of the struck tuning-fork shimmer along the climbing ribbons: 0 holds them perfectly smooth.',
    },
    motes: {
      default: 24, min: 0, max: 56,
      about: 'Buoyant rematerialisation motes rising through the beacon column: 0 for none.',
    },
    crownSize: {
      default: 0.72, min: 0.3, max: 1.25,
      about: 'Size of the radiant diamond crown flare blooming between the twin prongs at the top of the beacon.',
    },
  },
  variants: {
    waystationGold: {
      about: 'A warm golden-amber waystation beacon with broad harmonic rings, tall radiant column and rich rising motes.',
      colors: ['#ffbe3b', '#c95e0c', '#fff0a8'],
      params: { glowHeight: 4.5, ringSpread: 1.8, motes: 42, crownSize: 1.0 },
    },
    quickRespawn: {
      about: 'A snappy rapid-respawn pulse at nearly twice the speed: compact column, tight fork bend and two brisk rings.',
      speed: 1.75,
      params: { glowHeight: 2.5, ringSpread: 0.9, forkSpread: 0.65, ringCount: 2, motes: 14 },
    },
    astralSpire: {
      about: 'A soaring indigo-and-cyan spire that climbs high with five shimmering rings, wide prongs and strong tuning-fork resonance.',
      colors: ['#48d9ff', '#3a22c9', '#d4faff'],
      speed: 0.82,
      params: { glowHeight: 5.0, forkSpread: 1.6, ringCount: 5, forkVibration: 2.0 },
    },
    shrineEmerald: {
      about: 'A serene jade revival pillar with smooth unvibrating ribbons, broad base pad and no crown star flare.',
      colors: ['#3ef0a5', '#0c785c', '#c8ffea'],
      params: { forkVibration: 0, ringSpread: 1.9, columnWidth: 0.62 },
      parts: { crownFlare: { off: true } },
    },
    flexingGasBase: {
      about: 'A short yellow-green gas beam flexes above a glowing vent as flecks drift upward.',
      colors: ['#91d942', '#237458', '#daff72'],
      speed: 0.8,
      opacity: 0.8,
      params: { glowHeight: 2.25, columnWidth: 0.72, ringSpread: 1.12, forkSpread: 0.65, forkVibration: 2.2, motes: 38 },
      parts: {
        crownFlare: { off: true }, crownRings: { off: true },
        forkRibbons: { colors: ['#56b840', '#298669'] },
        motes: { size: 4.5, colors: ['#498726', '#186447'] },
      },
    },
    ghostSignal: {
      about: 'A thin, eerie violet waystation ping with a narrow column, tall prongs and no rising motes.',
      colors: ['#a866ff', '#4b1c8c', '#ecd9ff'],
      opacity: 0.88,
      params: { columnWidth: 0.25, motes: 0, forkSpread: 1.4, ringCount: 2 },
    },
  },
  source: 'respawn-beacon-rematerialise/tuning-fork-respawn-beacon',
  build(fx) {
    buildBeacon(fx, false);
  },
  reduced(fx) {
    buildBeacon(fx, true);
  },
});
