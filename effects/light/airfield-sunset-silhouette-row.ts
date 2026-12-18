import { bump, clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { airfieldGrassStrip, airfieldSunsetSky, propellerPlane } from '../../shapes/light-airfield-sunset-silhouette-row.ts';

type Params =
  | 'rowSpacing'
  | 'rimLightStrength'
  | 'sunAngle'
  | 'planeCount'
  | 'planeScale'
  | 'sunHeight'
  | 'glintRate'
  | 'moteRate';

/** 3 s is a whole number of drawings at both 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 3;
const RELEASE = 0.55;
const ATTACK = 0.24;
/** Flat themes: solid opening duration so standing loops never draw half faded in. */
const OPEN = 0.25;

/** Seamless periodic pulse on u in [0, 1]: cyclicPulse(0) === cyclicPulse(1) identically. */
function cyclicPulse(u: number, center: number, halfWidth: number): number {
  let d = Math.abs(u - center);
  d = Math.min(d, 1 - d);
  if (d >= halfWidth) return 0;
  const t = 1 - d / halfWidth;
  return t * t * (3 - 2 * t);
}

function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;

  const spacing = fx.p.rowSpacing;
  const rimStr = fx.p.rimLightStrength;
  const sunAng = fx.p.sunAngle;
  const count = Math.max(2, Math.min(4, Math.round(fx.p.planeCount)));
  const pScale = fx.p.planeScale;
  const sunH = fx.p.sunHeight;

  // Per-play subtle sunset timing phase & breeze drift so seeds vary organically.
  const phaseShift = fx.rand.next();
  const sunSide = sunAng >= 0 ? 1 : -1;

  // Spatial layout: grass strip at bottom, clearly separated propeller planes resting on the turf, sky dome behind.
  const rowSpan = (count - 1) * spacing;
  const planeHalfW = 0.62 * pScale;
  const planeHalfH = 0.56 * pScale;
  const planeY = -0.16 + (pScale - 1) * 0.15;
  const stripY = planeY - planeHalfH * 0.64;
  const skyW = Math.max(1.85, rowSpan * 0.56 + planeHalfW * 1.45);
  const skyH = 1.12 + sunH * 0.26;
  const skyY = stripY + skyH * 0.56;

  const growOpen = (u: number): number => 0.25 + 0.75 * ease.outBack(u);

  // Clean close envelopes: rays & sky dim first, then planes and strip shrink away cleanly.
  // Flat ribbons cut alpha to 0 right after width hits 0 so zero empty vertices remain at end of release.
  const skyClose = flat
    ? { size: keys([0, 1], [0.44, 0]) }
    : { size: keys([0, 1], [0.56, 0.96]), alpha: keys([0, 1], [0.54, 0]) };
  const stripClose = flat
    ? { size: keys([0, 1], [0.24, 1.02], [0.60, 0]) }
    : { size: keys([0, 1], [0.64, 0.96]), alpha: keys([0, 1], [0.64, 0]) };
  const planeClose = flat
    ? { size: keys([0, 1], [0.22, 1.03], [0.58, 0]) }
    : { size: keys([0, 1], [0.62, 0.94]), alpha: keys([0, 1], [0.62, 0]) };
  const rayClose = flat
    ? { size: keys([0, 1], [0.32, 0]), alpha: keys([0, 1], [0.32, 1], [0.33, 0]) }
    : { size: keys([0, 1], [0.48, 0]), alpha: keys([0, 1], [0.48, 0]) };

  const sunXNorm = Math.max(-0.56, Math.min(0.56, sunAng * 0.68));
  const sunYAt = (u: number): number => {
    const sink = calm ? 0 : Math.sin((u + phaseShift) * TAU) * 0.08;
    return -0.22 + sunH * 0.52 + sink;
  };

  // ---- 1. sunsetSky: low sunset horizon glow and sinking sun disc behind the parked row.
  const skyP = {
    sunX: sunXNorm,
    sunY: sunYAt,
    strength: (u: number): number => rimStr * (0.82 + 0.18 * Math.cos((u + phaseShift) * TAU)),
    bloom: soft ? 0.88 : 0,
  };
  if (flat) {
    fx.shape(airfieldSunsetSky, {
      name: 'sunsetSky',
      loop: false,
      dur: OPEN,
      pos: [0, skyY],
      size: [(u) => skyW * growOpen(u), (u) => skyH * growOpen(u)],
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: 0,
      p: { ...skyP, sunY: sunYAt(0), strength: rimStr * 0.85 },
      close: skyClose,
    });
  }
  fx.shape(airfieldSunsetSky, {
    name: 'sunsetSky',
    at: flat ? OPEN : 0,
    pos: [0, skyY],
    size: [skyW, skyH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: flat ? 1 : 0.88,
    glow: soft ? 0.72 : 0,
    p: skyP,
    close: skyClose,
  });

  fx.light({
    name: 'sunsetSky',
    pos: [sunXNorm * skyW, skyY + 0.15],
    color: 'primary',
    radius: Math.max(2.6, skyW * 1.6),
    intensity: (u) => (0.65 + 0.25 * Math.cos((u + phaseShift) * TAU)) * Math.min(1.4, 0.7 + 0.3 * rimStr),
    close: { alpha: keys([0, 1], [0.54, 0]) },
  });

  // ---- 2. airfieldStrip: grass airfield strip silhouette with low sunset ground sheen.
  const stripW = skyW * 1.02;
  const stripH = 0.28;
  const stripP = {
    sunX: sunXNorm,
    strength: (u: number): number => rimStr * (0.78 + 0.22 * Math.cos((u + phaseShift) * TAU)),
    bloom: soft ? 0.45 : 0,
  };
  if (flat) {
    fx.shape(airfieldGrassStrip, {
      name: 'airfieldStrip',
      loop: false,
      dur: OPEN,
      pos: [0, stripY],
      size: [(u) => stripW * growOpen(u), (u) => stripH * growOpen(u)],
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: 0,
      p: { ...stripP, strength: rimStr * 0.8 },
      close: stripClose,
    });
  }
  fx.shape(airfieldGrassStrip, {
    name: 'airfieldStrip',
    at: flat ? OPEN : 0,
    pos: [0, stripY],
    size: [stripW, stripH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: 1,
    glow: soft ? 0.25 : 0,
    p: stripP,
    close: stripClose,
  });

  // ---- 3. planes: tied-down row of small propeller planes; rim light creeps along each cowling and lingers on the last plane!
  // Order along the wave goes from the far side toward the sunward last plane, so the last plane catches the lingering sunset glow.
  for (let i = 0; i < count; i += 1) {
    const frac = count > 1 ? i / (count - 1) : 0.5;
    // Place from far-from-sun to sunward-last so the last plane (i = count - 1) is nearest the sinking sun.
    const xPos = sunSide * (frac - 0.5) * rowSpan;
    const isLast = i === count - 1;
    // Slight perspective stagger in height so the parked row feels grounded on a real airfield strip.
    const yPos = planeY + (0.5 - frac) * 0.04;

    const rimAt = (u: number): number => {
      const uc = (u + phaseShift) % 1;
      if (calm) {
        // Calm reduced motion: earlier planes sit dark while the last plane holds its warm lingering rim glow.
        return rimStr * (isLast ? 1.35 : 0.12 + 0.18 * frac);
      }
      if (isLast) {
        // The last plane lingers blazingly bright long after the earlier planes have dropped into dark silhouette!
        const linger = Math.max(cyclicPulse(uc, 0.56, 0.44), cyclicPulse(uc, 0.78, 0.34));
        return rimStr * (0.42 + 1.18 * linger);
      }
      // Earlier planes catch a creeping rim wave in sequence and then drop sharply into dark silhouette.
      const peakAt = 0.16 + frac * 0.28;
      const wave = cyclicPulse(uc, peakAt, 0.24);
      return rimStr * (0.04 + 1.05 * wave);
    };

    const creepAt = (u: number): number => {
      const uc = (u + phaseShift) % 1;
      if (calm) return isLast ? 0.65 : 0.35;
      const offset = frac * 0.26;
      return 0.5 + 0.48 * Math.sin(((uc - offset + 1) % 1) * TAU);
    };

    if (flat) {
      fx.shape(propellerPlane, {
        name: 'planes',
        loop: false,
        dur: OPEN,
        pos: (u) => [xPos, stripY + (yPos - stripY) * growOpen(u)],
        size: [(u) => planeHalfW * growOpen(u), (u) => planeHalfH * growOpen(u)],
        color: 'primary',
        color2: 'secondary',
        color3: 'core',
        glow: 0,
        p: { rim: rimAt(0), creep: creepAt(0), side: sunSide, bloom: 0 },
        close: planeClose,
      });
    }
    fx.shape(propellerPlane, {
      name: 'planes',
      at: flat ? OPEN : 0,
      pos: [xPos, yPos],
      size: [planeHalfW, planeHalfH],
      color: 'primary',
      color2: 'secondary',
      color3: 'core',
      alpha: 1,
      glow: soft ? 0.38 : 0,
      p: {
        rim: rimAt,
        creep: creepAt,
        side: sunSide,
        bloom: soft ? 0.75 : 0,
      },
      close: planeClose,
    });
  }

  // ---- 4. rimRays: low-angle sunset skimming ribbons slanting from the sinking sun onto the cowlings (never cutting flat across the wings).
  const sunWorldX = sunXNorm * skyW;
  const sunWorldY = skyY + (-0.22 + sunH * 0.52) * skyH;
  const lastPlaneX = sunSide * 0.5 * rowSpan;
  const rayBaseW = (pixel ? 0.075 : flat ? 0.068 : 0.064) * Math.min(1.45, 0.72 + 0.28 * rimStr);
  for (let r = 0; r < 2; r += 1) {
    const targetX = r === 0 ? lastPlaneX : lastPlaneX - sunSide * spacing * 0.85;
    const targetY = planeY + (r === 0 ? -0.02 : 0.14);
    fx.ribbon({
      name: 'rimRays',
      at: flat ? OPEN : 0,
      segments: 18,
      path: (s, u) => {
        const uc = (u + phaseShift) % 1;
        const reach = calm ? 0.78 : 0.52 + 0.44 * cyclicPulse(uc, r === 0 ? 0.64 : 0.34, 0.42);
        const t = s * reach;
        const x = sunWorldX + (targetX - sunWorldX) * t;
        const y = sunWorldY + (targetY - sunWorldY) * t;
        return [x, y];
      },
      width: (u) => {
        const uc = (u + phaseShift) % 1;
        const pulse = calm ? 0.75 : 0.48 + 0.52 * cyclicPulse(uc, r === 0 ? 0.64 : 0.34, 0.42);
        return rayBaseW * (r === 0 ? 1.0 : 0.70) * pulse;
      },
      taper: (s) => Math.sin(s * Math.PI) ** 0.85 * (1 - 0.2 * s),
      color: r === 0 ? ['core', 'accent', 'primary'] : ['accent', 'primary', 'secondary'],
      alpha: flat ? 1 : 0.72,
      glow: soft ? 0.86 : 0,
      close: rayClose,
    });
  }

  // ---- 5. cowlingGlints: crisp sunset glints sparking off the parked propeller hubs and cowlings.
  // Max life 0.75 s divides PERIOD 3 s evenly (4x).
  if (fx.p.glintRate >= 1) {
    const gRate = fx.p.glintRate * fx.intensity * (calm ? 0.5 : 1);
    const gScale = (0.72 + 0.28 * rimStr) * (pixel ? 0.72 : 1);
    fx.sprites({
      name: 'cowlingGlints',
      sprite: 'flare',
      rate: gRate,
      life: [0.32, 0.75],
      from: { shape: 'line', from: [-rowSpan * 0.52, planeY - 0.04], to: [rowSpan * 0.52, planeY - 0.04] },
      dir: Math.PI / 2,
      spread: 1.5,
      speed: [0.12, 0.44],
      drag: 2.0,
      gravity: -0.65,
      size: [0.09 * gScale, 0.155 * gScale],
      sizeOver: flat ? keys([0, 0.28], [0.28, 1], [0.70, 0.5], [0.71, 0]) : bump(0.32),
      rot: pixel ? 0 : [0, 1.5],
      spin: calm || pixel ? 0 : [-2.2, 2.2],
      color: ['core', 'accent', 'primary'],
      alphaOver: flat ? fade(0, 0) : fade(0.1, 0.35),
      glow: soft ? 0.94 : 0,
      close: { size: keys([0, 1], [0.36, 0]) },
    });
  }

  // ---- 6. airfieldMotes: warm backlit evening dust and grass motes drifting downward over the strip.
  // Max life 1.0 s divides PERIOD 3 s evenly (3x).
  if (fx.p.moteRate >= 1) {
    const mRate = fx.p.moteRate * fx.intensity * (calm ? 0.5 : 1);
    fx.sprites({
      name: 'airfieldMotes',
      sprite: 'mote',
      rate: mRate,
      life: [0.5, 1.0],
      from: { shape: 'box', w: Math.max(1.8, rowSpan + 1.2), h: 0.95, at: [0, planeY + 0.38] },
      dir: -Math.PI / 2 - sunSide * 0.35,
      spread: 1.4,
      speed: [0.12, 0.46],
      drag: 1.5,
      gravity: 1.25,
      wobble: calm ? undefined : { amp: 0.14, freq: 2.4 },
      size: [0.055, 0.088],
      sizeOver: flat ? keys([0, 0.3], [0.22, 1], [0.70, 0.5], [0.71, 0]) : keys([0, 0.3], [0.22, 1], [0.68, 0.85], [1, 0]),
      color: ['accent', 'secondary'],
      alphaOver: flat ? fade(0, 0) : fade(0.12, 0.36),
      glow: soft ? 0.78 : 0,
      close: { size: keys([0, 1], [0.36, 0]) },
    });
  }

  // ---- Sound & gentle feel.
  fx.sound('whoosh', { at: 0, pitch: 0.78, volume: 0.24 });
  fx.sound('heal', { loop: true, pitch: 0.86, volume: 0.20 });
  fx.sound('sparkle', { when: 'stop', pitch: 0.98, volume: 0.32 });

  if (!calm) {
    fx.feel({ at: 0, zoom: 0.012 });
  }
}

export default defineEffect({
  id: 'light.airfield-sunset-silhouette-row',
  title: 'Airfield Sunset Silhouette Row',
  category: 'light',
  kind: 'rim',
  objects: ['sunsetSky', 'airfieldStrip', 'planes'],
  use: 'A row of parked small propeller planes tied down on a grass strip at sunset: a thin rim light creeps along each cowling and lingers on the last plane as the others go dark.',
  find: {
    en: ['airfield', 'sunset', 'propeller planes', 'silhouette', 'rim light', 'cowling', 'dusk', 'grass strip', 'hangar', 'aviation'],
    zh: ['机场日落', '螺旋桨飞机', '剪影', '轮廓光', '黄昏', '草地跑道', '晚霞', '逆光'],
  },
  events: ['ambient.dust', 'ambient.fireflies', 'weather.fog'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  extent: 2.35,
  center: [0, 0.05],
  // At max planeCount 4, rowSpacing 1.48, planeScale 1.32, sunHeight 0.85.
  extentMax: 3.55,
  elemental: true,
  source: 'airfield-sunset-silhouette-row/tie-down-propeller-row-glow',
  params: {
    rowSpacing: { default: 1.12, min: 0.78, max: 1.48, about: 'Horizontal spacing between parked propeller planes along the grass strip, in units.' },
    rimLightStrength: { default: 1, min: 0.35, max: 1.9, about: 'Brightness and thickness of the creeping sunset rim light along each cowling and wing.' },
    sunAngle: { default: 0.55, min: -0.85, max: 0.85, about: 'Horizontal position of the sinking sun along the airfield horizon; negative sets left, positive sets right.' },
    planeCount: { default: 3, min: 2, max: 4, about: 'Number of tied-down propeller planes standing in the row; rounded to a whole number.' },
    planeScale: { default: 1, min: 0.72, max: 1.32, about: 'Overall scale of each parked propeller plane silhouette.' },
    sunHeight: { default: 0.45, min: 0.15, max: 0.85, about: 'Elevation of the low sinking sun above the grass airfield horizon.' },
    glintRate: { default: 6, min: 0, max: 18, about: 'Metallic glints sparkling off propeller hubs and cowlings per second; 0 for none.' },
    moteRate: { default: 8, min: 0, max: 20, about: 'Backlit evening dust and grass motes drifting downward over the strip per second; 0 for none.' },
  },
  variants: {
    goldenHour: {
      about: 'Deep amber and burnt-orange dusk with a low sinking sun, rich cowling rim glow and warm drifting motes.',
      colors: ['#ff8c2e', '#382538', '#ffd466', '#fff6d6'],
      params: { rimLightStrength: 1.55, sunHeight: 0.25, sunAngle: 0.72, moteRate: 14, glintRate: 10 },
    },
    crimsonLastLight: {
      about: 'Four tightly parked trainers catching a fiery crimson horizon where the final cowling blazes against dark silhouettes.',
      colors: ['#ff4733', '#2b1929', '#ffad42', '#fff0c2'],
      params: { planeCount: 4, rowSpacing: 0.78, rimLightStrength: 1.75, sunHeight: 0.18, glintRate: 14 },
    },
    dawnMist: {
      about: 'Cool pale-rose and lavender first light from the opposite horizon across two widely spaced planes with soft motes.',
      colors: ['#ffa6c9', '#3a4266', '#8ce0ff', '#ffffff'],
      params: { planeCount: 2, rowSpacing: 1.2, sunAngle: -0.68, sunHeight: 0.65, planeScale: 1.22, moteRate: 16 },
    },
    meadowSunset: {
      about: 'A low amber sun casts a warm band of light across open grass as pollen drifts past.',
      colors: ['#ff933d', '#833d4b', '#ffdf83', '#fff6d1'],
      params: { sunHeight: 0.18, sunAngle: -0.48, rimLightStrength: 1.45, glintRate: 0, moteRate: 7 },
      parts: {
        planes: { off: true },
        rimRays: { off: true },
        airfieldStrip: { colors: ['#e6ae45', '#455827', '#ffe786'], stretch: [1, 4.5], offset: [0, 1.85] },
      },
      speed: 0.68,
    },
    hangarQuiet: {
      about: 'A restrained twilight silhouette row with faint rim glow and no sunset sky glow or sparkling glints.',
      params: { rimLightStrength: 0.55, glintRate: 0, moteRate: 4, sunHeight: 0.22 },
      parts: { sunsetSky: { off: true } },
      speed: 0.75,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
