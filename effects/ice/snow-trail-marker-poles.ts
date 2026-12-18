import { bump, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { markerPole, snowTrailBank } from '../../shapes/ice-snow-trail-marker-poles.ts';

type Params =
  | 'capBrightness'
  | 'glintRate'
  | 'poleCount'
  | 'poleSpacing'
  | 'poleHeight'
  | 'bankSlope'
  | 'snowDrift'
  | 'frostGlitter';

/** Two seconds: exact whole frames at 12 fps (pixel), 15 fps (toon), and 60 fps (neon), and divisible by 1.0 s particle life. */
const PERIOD = 2;
const RELEASE = 0.55;
const PHASE_OFFSET = 0.125;

/** Sequential cap glint pulse for pole `idx` out of `count`: rises cleanly and dims back to 0 before the next pole lights. */
function poleGlint(u: number, idx: number, count: number, passes: number): number {
  const phase = (u * passes + PHASE_OFFSET) % 1;
  const local = phase * count - idx;
  if (local <= 0.06 || local >= 0.94) return 0;
  const s = (local - 0.06) / 0.88;
  return Math.pow(Math.sin(s * Math.PI), 1.35);
}

/** Shared builder for both normal and reduced-motion (`calm`) plays so the two stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const solidFlag = flat ? 1 : 0;
  const lightBg = fx.look.backdrop === 'light';

  const count = Math.round(fx.p.poleCount);
  const spacing = fx.p.poleSpacing;
  const poleH = fx.p.poleHeight;
  const slopePerPole = fx.p.bankSlope;
  const capBright = calm ? fx.p.capBrightness * 0.72 : fx.p.capBrightness;
  // Whole passes per loop cycle so u = 0 and u = 1 match identically on every theme; calm mode stays slow (1 pass).
  const passes = calm ? 1 : Math.max(1, Math.round(fx.p.glintRate));

  const rowSpan = (count - 1) * spacing;
  const halfSpan = rowSpan * 0.5;
  const bankCenterY = -poleH * 0.44;

  // Pole quad sizing: shaft + cap live inside y in [-0.56, +0.58] -> 1.14 span out of 2.0 quad height (>= 0.42 margin).
  const poleQuadH = poleH / 1.14;
  const poleQuadW = Math.min(0.46, Math.max(0.32, poleH * 0.3));
  const bankQuadW = halfSpan + 0.72;
  const bankQuadH = Math.max(0.68, Math.abs(slopePerPole) * (count - 1) * 0.75 + 0.56);

  // Exact slope in quad-UV Y per quad-UV X so every pole foot sits flush on the snowbank ridge across all params.
  const totalRise = (count - 1) * slopePerPole;
  const bankShaderSlope = ((bankQuadW / spacing) * slopePerPole) / bankQuadH;

  // Clean release curves: flat themes collapse briskly to 0 at full alpha (zero ghosting); soft themes shrink + fade cleanly.
  const closeFlatScale = (e: number): number => {
    const s = 1 - ease.in(Math.min(1, e / 0.74));
    return s < 0.32 ? 0 : s;
  };
  const closeSoftScale = (e: number): number => 1 - 0.35 * ease.in(Math.min(1, e / 0.85));
  const shapeClose = flat
    ? { size: closeFlatScale, alpha: (e: number) => (closeFlatScale(e) > 0 ? 1 : 0) }
    : { size: closeSoftScale, alpha: keys([0, 1], [0.76, 0]) };
  const particleClose = {
    size: keys([0, 1], [0.42, 0]),
    alpha: flat ? (e: number) => (e < 0.42 ? 1 : 0) : keys([0, 1], [0.42, 0]),
  };

  // Active glinting pole query (seamless: returns identical state at both u = 0 and u = 1).
  const activeState = (u: number): { idx: number; bankUvX: number; worldX: number; capY: number; glint: number } => {
    const phase = (u * passes + PHASE_OFFSET) % 1;
    const idx = Math.min(count - 1, Math.floor(phase * count));
    const g = poleGlint(u, idx, count, passes);
    const worldX = -halfSpan + idx * spacing;
    const bankUvX = worldX / bankQuadW;
    const baseY = bankCenterY + (idx - (count - 1) * 0.5) * slopePerPole;
    const capY = baseY + poleH * 0.86;
    return { idx, bankUvX, worldX, capY, glint: g };
  };

  // ---- 1. Groomed alpine snowbank ridge supporting the row of trail markers
  fx.shape(snowTrailBank, {
    name: 'snowBank',
    pos: [0, bankCenterY],
    size: [bankQuadW, bankQuadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.62 : 0,
    p: {
      slope: bankShaderSlope,
      waveX: (u) => activeState(u).bankUvX,
      glint: (u) => activeState(u).glint * Math.min(1.4, capBright),
      solid: solidFlag,
    },
    close: shapeClose,
  });

  // ---- 2. Delicate sunlit air-shimmer ribbon drifting from cap to cap in sync with the glint pass
  const arcWidth = (u: number): number => {
    const phase = (u * passes + PHASE_OFFSET) % 1;
    const env = Math.sin(phase * Math.PI);
    const base = pix ? 0.09 : 0.068;
    const w = base * Math.min(1.35, 0.72 + 0.32 * capBright) * env;
    return flat && w < 0.02 ? 0 : w;
  };
  fx.ribbon({
    name: 'trailArc',
    segments: 18,
    path: (s, u) => {
      const phase = (u * passes + PHASE_OFFSET) % 1;
      const head = phase;
      const tail = Math.max(0, phase - 0.34);
      const frac = tail + (head - tail) * s;
      const x = -halfSpan + rowSpan * frac;
      const slopeY = bankCenterY + (frac - 0.5) * totalRise;
      const lift = 0.07 * Math.sin(s * Math.PI);
      return [x, slopeY + poleH * 0.88 + lift];
    },
    width: arcWidth,
    taper: (s) => Math.sin(s * Math.PI),
    color: lightBg ? ['accent', 'primary', 'accent'] : ['accent', 'core', 'primary'],
    alpha: flat ? (u) => (arcWidth(u) > 0 ? 1 : 0) : (u) => Math.sin(((u * passes + PHASE_OFFSET) % 1) * Math.PI) * 0.85,
    glow: soft ? 0.85 : 0,
    close: shapeClose,
  });

  // ---- 3. Row of upright orange-capped (theme-accent) trail marker poles
  for (let i = 0; i < count; i += 1) {
    const px = -halfSpan + i * spacing;
    const baseY = bankCenterY + (i - (count - 1) * 0.5) * slopePerPole;
    // Plant foot (y = -0.56 in quad) right into the snowbank crest at baseY.
    const poleCenterY = baseY + 0.56 * poleQuadH;
    const capWorldY = poleCenterY + 0.4 * poleQuadH;

    fx.shape(markerPole, {
      name: 'poles',
      pos: [px, poleCenterY],
      size: [poleQuadW, poleQuadH],
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: soft ? 0.32 : 0,
      p: {
        glint: (u) => poleGlint(u, i, count, passes),
        bright: capBright,
        solid: solidFlag,
        stripe: i % 2 === 0 ? 0 : 1,
      },
      close: shapeClose,
    });

    // ---- 4. Cap sun-catch halo / glint ring pulsing tightly around each cap during its active glint window
    if (flat) {
      fx.shape(solidRing, {
        name: 'capHalos',
        pos: [px, capWorldY],
        size: Math.max(0.28, poleQuadW * (0.88 + 0.16 * Math.min(1.6, capBright))),
        color: 'accent',
        color2: 'core',
        color3: 'primary',
        glow: 0,
        p: {
          radius: (u) => 0.18 + 0.52 * poleGlint(u, i, count, passes),
          width: (u) => {
            const g = poleGlint(u, i, count, passes);
            return g < 0.16 ? 0 : (0.11 + 0.08 * Math.min(1.6, capBright)) * g;
          },
        },
        close: shapeClose,
      });
    } else {
      fx.shape(glow, {
        name: 'capHalos',
        pos: [px, capWorldY],
        size: (u) => (0.28 + 0.38 * Math.min(1.8, capBright) * poleGlint(u, i, count, passes)),
        color: 'accent',
        color2: 'core',
        color3: 'primary',
        glow: 0.95,
        alpha: (u) => poleGlint(u, i, count, passes) * Math.min(0.88, 0.42 + 0.25 * capBright),
        p: { power: 1.7 },
        close: shapeClose,
      });
    }
  }

  // ---- 5. Fine windblown alpine snow crystals drifting downward under real gravity (max life 1.0 divides PERIOD = 2)
  const driftRate = fx.p.snowDrift * k * (calm ? 0.45 : 1) * (pix ? 0.72 : 1);
  const driftSizeOver = flat
    ? keys([0, 0.35], [0.18, 1], [0.74, 0.8], [0.88, 0.4], [0.881, 0])
    : keys([0, 0.25], [0.2, 1], [0.75, 0.82], [1, 0.15]);
  fx.sprites({
    name: 'snowDrift',
    sprite: 'mote',
    rate: driftRate,
    life: [0.5, 1.0],
    from: {
      shape: 'box',
      w: Math.max(1.4, rowSpan + 0.9),
      h: poleH * 0.75,
      at: [0, bankCenterY + poleH * 0.78],
    },
    dir: -Math.PI * 0.34,
    spread: calm ? 0.45 : 0.75,
    speed: calm ? [0.22, 0.48] : [0.38, 0.82],
    drag: 0.45,
    gravity: calm ? 0.55 : 1.15,
    size: pix ? [0.05, 0.08] : flat ? [0.036, 0.06] : [0.052, 0.092],
    sizeOver: driftSizeOver,
    wobble: { amp: calm ? 0.04 : 0.09, freq: 1.5 },
    color: lightBg ? ['secondary', 'primary'] : ['secondary', 'primary', 'core'],
    alphaOver: flat ? undefined : fade(0.15, 0.35),
    glow: soft ? 0.72 : 0,
    close: particleClose,
  });

  // ---- 6. Sunlit diamond-dust frost sparkles twinkling around the marker caps (max life 1.0 divides PERIOD = 2)
  const sparkRate = fx.p.frostGlitter * k * (calm ? 0.45 : 1) * (pix ? 0.72 : 1);
  const sparkSizeOver = flat
    ? keys([0, 0.25], [0.28, 1], [0.7, 0.55], [0.701, 0])
    : bump(0.32);
  fx.sprites({
    name: 'glintSparks',
    sprite: 'flare',
    rate: sparkRate,
    life: [0.5, 1.0],
    from: {
      shape: 'line',
      from: [-halfSpan, bankCenterY - totalRise * 0.5 + poleH * 0.86],
      to: [halfSpan, bankCenterY + totalRise * 0.5 + poleH * 0.86],
    },
    dir: Math.PI * 0.5,
    spread: 1.8,
    speed: calm ? [0.12, 0.28] : [0.22, 0.52],
    drag: 1.8,
    gravity: -0.35,
    size: pix ? [0.07, 0.11] : [0.09, 0.165],
    sizeOver: sparkSizeOver,
    rot: pix ? 0 : [0, 1.5],
    spin: pix ? 0 : [-2.2, 2.2],
    color: lightBg ? ['accent', 'primary', 'secondary'] : ['core', 'accent', 'primary'],
    alphaOver: flat ? undefined : fade(0.12, 0.36),
    glow: soft ? 0.92 : 0,
    close: particleClose,
  });

  // ---- 7. Travelling afternoon light hopping from cap to cap in time with the sequential glint
  for (let i = 0; i < count; i += 1) {
    const px = -halfSpan + i * spacing;
    const baseY = bankCenterY + (i - (count - 1) * 0.5) * slopePerPole;
    const capWorldY = baseY + 0.96 * poleQuadH;
    fx.light({
      name: 'light',
      pos: [px, capWorldY],
      color: 'accent',
      intensity: (u) => (0.18 / count) + 1.05 * poleGlint(u, i, count, passes) * Math.min(1.5, capBright),
      radius: Math.max(1.8, spacing * 2.2),
    });
  }

  // Gentle alpine snow-wind ambience while looping, and a crisp closing frost chime on stop.
  fx.sound('rain', { loop: true, volume: 0.28, pitch: 1.15 });
  fx.sound('sparkle', { when: 'stop', volume: 0.42, pitch: 1.24 });
}

export default defineEffect({
  id: 'ice.snow-trail-marker-poles',
  title: 'Snow Trail Marker Poles',
  category: 'ice',
  kind: 'lamprow',
  objects: ['poles', 'snowBank'],
  use: 'A row of brightly capped marker poles lining a groomed snow trail catches the afternoon light, passing a sequential glint from cap to cap in a seamless loop.',
  find: {
    en: [
      'snow trail',
      'marker poles',
      'ski trail markers',
      'alpine trail',
      'orange cap poles',
      'snowbank glint',
      'winter path',
      'piste markers',
    ],
    zh: ['雪道标志杆', '滑雪道标杆', '雪地路标', '雪坡指示杆', '雪道反光', '冬日雪径'],
  },
  events: ['weather.snow', 'objective', 'ambient.fireflies'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 2.35,
  // Largest reach at max params is ~2.52..3.35 -> extentMax 3.6 keeps param-reach safe and extent-max-used >= 70%.
  extentMax: 3.6,
  source: 'snow-trail-marker-poles/orange-cap-marker-pole-glint',
  params: {
    capBrightness: {
      default: 1.1,
      min: 0.35,
      max: 2.0,
      about: 'Brightness and star-flare strength of each marker cap as the travelling glint catches it.',
    },
    glintRate: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Number of sequential glint passes down the pole row per loop cycle; rounded to a whole number so the loop stays seamless.',
    },
    poleCount: {
      default: 4,
      min: 3,
      max: 6,
      about: 'Number of trail marker poles standing along the snowbank; rounded to a whole number.',
    },
    poleSpacing: {
      default: 0.72,
      min: 0.45,
      max: 1.05,
      about: 'Horizontal spacing between neighbouring marker poles along the trail edge, in units.',
    },
    poleHeight: {
      default: 1.25,
      min: 0.85,
      max: 1.75,
      about: 'Height of the upright trail marker poles standing above the snowbank, in units.',
    },
    bankSlope: {
      default: 0.14,
      min: -0.28,
      max: 0.28,
      about: 'Slope tilt of the groomed snow trail from left to right, stepping the poles uphill or downhill in units per pole.',
    },
    snowDrift: {
      default: 14,
      min: 0,
      max: 34,
      about: 'Fine windblown snow crystals drifting downward across the marker poles per second; 0 for none.',
    },
    frostGlitter: {
      default: 10,
      min: 0,
      max: 26,
      about: 'Sunlit diamond-dust glints sparkling around the marker caps per second; 0 for none.',
    },
  },
  variants: {
    alpineDusk: {
      about: 'Late-afternoon safety-orange marker caps over deep dusk-blue snow with a single unhurried glint pass.',
      colors: ['#dceaff', '#2a4b7c', '#ff6e1a', '#fff4cc'],
      params: { glintRate: 1, capBrightness: 1.55, bankSlope: 0.2, snowDrift: 20 },
    },
    slalomGate: {
      about: 'Fast downhill ski-race course: six tall crimson-capped poles stepping steeply downhill with rapid glint sweeps.',
      colors: ['#f0f8ff', '#1c3b66', '#ff2e55', '#ffe866'],
      speed: 1.15,
      params: { poleCount: 6, poleSpacing: 0.56, poleHeight: 1.55, bankSlope: -0.22, glintRate: 4, capBrightness: 1.65 },
    },
    nightGroomer: {
      about: 'Midnight backcountry beacon line: three tall mint-and-gold poles on a flat ridge with intense halos and frost glitter.',
      colors: ['#45f2c2', '#173240', '#ffd23f', '#f5fff8'],
      params: { poleCount: 3, poleSpacing: 0.92, poleHeight: 1.6, bankSlope: 0, capBrightness: 1.9, frostGlitter: 24, snowDrift: 8 },
    },
    quietRidge: {
      about: 'Calm cleared-weather markers with no air ribbon, snow drift, or glitter, leaving three low poles glinting gently.',
      params: { poleCount: 3, poleHeight: 0.95, glintRate: 1, snowDrift: 0, frostGlitter: 0 },
      parts: { trailArc: { off: true } },
      volume: 0.6,
    },
    bridgePostGlints: {
      about: 'Amber glints pulse from cap to cap along a level row of steel bridge posts.',
      colors: ['#c3d6e3', '#59758c', '#ffac22', '#fff6d6'],
      params: {
        poleCount: 5, poleSpacing: 0.82, poleHeight: 0.9, bankSlope: 0,
        glintRate: 1, capBrightness: 1.55, snowDrift: 0, frostGlitter: 0,
      },
      parts: { snowBank: { off: true }, trailArc: { off: true }, capHalos: { size: 0.86 } },
      volume: 0,
    },
    floatingStakes: {
      about: 'Minimal HUD trail beacons with the snowbank switched off: five cyan-and-magenta poles stepping uphill in open air.',
      colors: ['#6beeff', '#26345c', '#ff4fa3', '#ffffff'],
      params: { poleCount: 5, poleSpacing: 0.66, bankSlope: 0.16, capBrightness: 1.45 },
      parts: { snowBank: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
