import { bump, clamp01, defineEffect, ease, fade, keys, lerp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { aircraftReticle, flightStripDashes, surveyMapSheet } from '../../shapes/ambient-aerial-survey-grid-lines.ts';

type Params =
  | 'dashLength'
  | 'stripSpeed'
  | 'lineWidth'
  | 'mapScale'
  | 'courseAngle'
  | 'gridDensity'
  | 'moteCount';

function buildAerialSurvey(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);
  const sc = fx.p.mapScale * k;
  const dashLen = fx.p.dashLength;
  const speed = fx.p.stripSpeed;
  const lineW = fx.p.lineWidth;
  const angle = fx.p.courseAngle;
  const grid = fx.p.gridDensity;

  // Timing across duration (1.40 s): sweeps cleanly from entry margin to far margin, holds lit, clears before 1.40 s.
  const sweepStart = 0.06;
  const sweepDur = Math.min(0.76, 0.62 / Math.pow(speed, 0.62));
  const holdAfter = calm ? 0.40 : Math.min(0.48, 0.46 / Math.pow(speed, 0.35));
  const totalEnd = Math.min(1.30, sweepStart + sweepDur + holdAfter);

  // Isotropic square quad so angles, dashes, grid squares and world-space reticle coordinates match 1:1!
  const sheetQuad = 1.50 * sc;

  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const halfSpan = Math.min(0.74, Math.min(0.74 / Math.max(Math.abs(cosA), 0.5), 0.46 / Math.max(Math.abs(sinA), 0.01)));

  const progressAt = (t: number): number => {
    const p = clamp01((t - sweepStart) / Math.max(0.18, sweepDur));
    return calm ? ease.linear(p) : ease.inOut(p);
  };
  const coursePoint = (prog: number): readonly [number, number] => {
    const qx = lerp(-halfSpan, halfSpan, prog);
    return [qx * cosA * sheetQuad, qx * sinA * sheetQuad];
  };

  const sheetScale = flat
    ? keys([0, 0.36], [0.08, 1], [0.84, 1], [0.94, 0.48], [0.945, 0])
    : keys([0, 0.55], [0.10, 1], [0.84, 1], [1, 0.78]);

  // 1) Flat paper-coloured cartographic survey map sheet with grid, contours & neatline margins.
  fx.shape(surveyMapSheet, {
    name: 'mapSheet',
    at: 0,
    dur: totalEnd,
    size: (u) => sheetQuad * sheetScale(u),
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? fade(0, 0) : fade(0.08, 0.20),
    glow: flat ? 0 : 0.14,
    p: {
      grid,
      angle,
      progress: (u) => progressAt(u * totalEnd),
      solid: flat ? 1 : 0,
    },
  });

  // Soft map-table illumination for lit 3D hosts, sharing the mapSheet part name.
  fx.light({
    name: 'mapSheet',
    at: 0.04,
    dur: Math.max(0.5, totalEnd - 0.08),
    color: 'accent',
    intensity: keys([0, 0], [0.2, 0.75], [0.78, 0.65], [1, 0]),
    radius: 2.8 * sc,
  });

  // 2) Straight planned dashed flight strip lighting one dash at a time from edge to far margin.
  fx.shape(flightStripDashes, {
    name: 'flightStrip',
    at: 0.04,
    dur: Math.max(0.45, totalEnd - 0.04),
    size: (u) => sheetQuad * sheetScale(u),
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    alpha: flat ? fade(0, 0) : fade(0.06, 0.22),
    glow: flat ? 0 : 0.85,
    p: {
      progress: (u) => progressAt(0.04 + u * Math.max(0.45, totalEnd - 0.04)),
      dashLen,
      width: lineW,
      angle,
      solid: flat ? 1 : 0,
    },
  });

  // 3) Imagined survey aircraft camera-shutter reticle gliding straight along the planned course.
  const retDur = Math.max(0.26, sweepDur + 0.12);
  const retBase = 0.26 * sc * (0.72 + 0.28 * lineW);
  const retScale = flat
    ? keys([0, 0.35], [0.10, 1], [0.82, 1], [0.95, 0.45], [0.96, 0])
    : keys([0, 0.35], [0.10, 1], [0.85, 1], [1, 0.4]);
  const dashCycles = Math.max(3, Math.round((2 * halfSpan) / (dashLen * 0.16)));
  fx.shape(aircraftReticle, {
    name: 'surveyReticle',
    at: sweepStart,
    dur: retDur,
    pos: (u) => coursePoint(progressAt(sweepStart + u * retDur)),
    size: (u) => retBase * retScale(u),
    rot: angle,
    color: 'core',
    color2: 'accent',
    color3: 'primary',
    alpha: flat ? fade(0, 0) : fade(0.08, 0.24),
    glow: flat ? 0 : 0.9,
    p: {
      width: lineW,
      pulse: (u) => (calm ? 0.35 : 0.5 + 0.5 * Math.cos(u * dashCycles * Math.PI * 2)),
      solid: flat ? 1 : 0,
    },
  });

  // 4) Fine luminous course-trace thread sweeping along the flight strip behind the aircraft reticle.
  const traceW = (flat ? 0.055 : 0.048) * sc * (0.6 + 0.4 * lineW);
  fx.ribbon({
    name: 'courseTrace',
    at: sweepStart,
    dur: Math.max(0.26, sweepDur + 0.06),
    path: (s) => coursePoint(s),
    head: (u) => (calm ? ease.linear(clamp01(u * 1.08)) : ease.inOut(clamp01(u * 1.08))),
    tail: (u) => clamp01((u - 0.22) / 0.78),
    width: (u) => traceW * bump(0.42)(u) * (1 - u * 0.85),
    taper: (s) => Math.sin(s * Math.PI),
    color: ['core', 'accent', 'primary'],
    alpha: flat ? 1 : fade(0.10, 0.32),
    glow: flat ? 0 : 0.78,
    segments: 16,
  });

  // 5 & 6) Stagger camera-shutter glints & drafting motes in 3 sequential strip thirds so every spark
  // pops right as the passing aircraft lights each dash (never ahead of the aircraft reticle!).
  const glintTotal = Math.max(6, Math.round((8 + dashCycles * 0.65) * fx.intensity * (calm ? 0.5 : 1) * (pixel ? 0.7 : 1)));
  const glintColors: readonly Role[] = ['core', 'accent', 'primary'];
  const segCount = 3;
  const segDur = Math.max(0.08, (sweepDur * 0.90) / segCount);
  const moteTotal = fx.p.moteCount * fx.intensity * (calm ? 0.55 : 1) * (pixel ? 0.72 : 1);
  for (let seg = 0; seg < segCount; seg += 1) {
    const f0 = 0.05 + (seg / segCount) * 0.90;
    const f1 = 0.05 + ((seg + 1) / segCount) * 0.90;
    const t0 = sweepStart + 0.04 + seg * segDur;
    const maxLife = Math.max(0.20, Math.min(0.34, totalEnd - t0 - segDur - 0.06));
    fx.sprites({
      name: 'shutterGlints',
      sprite: 'flare',
      at: t0,
      count: Math.max(1, Math.round(glintTotal / segCount)),
      emit: segDur,
      life: [Math.min(0.18, maxLife * 0.7), maxLife],
      from: { shape: 'line', from: coursePoint(f0), to: coursePoint(f1) },
      dir: Math.PI / 2,
      spread: 1.6,
      speed: calm ? [0.18, 0.45] : [0.35, 0.90],
      drag: 2.0,
      gravity: -1.4,
      size: pixel ? [0.075 * sc, 0.13 * sc] : [0.085 * sc, 0.155 * sc],
      sizeOver: flat ? keys([0, 0.25], [0.3, 1], [0.68, 0.5], [0.69, 0]) : bump(0.26),
      rot: pixel ? 0 : [0, 1.57],
      spin: pixel ? 0 : [-2.2, 2.2],
      color: glintColors,
      glow: flat ? 0 : 0.9,
      alphaOver: flat ? fade(0, 0) : fade(0.10, 0.36),
    });

    if (fx.p.moteCount >= 1) {
      fx.sprites({
        name: 'draftingMotes',
        sprite: 'mote',
        at: t0,
        count: Math.max(1, moteTotal / segCount),
        emit: segDur,
        life: [Math.min(0.20, maxLife * 0.72), Math.min(0.36, maxLife + 0.02)],
        from: { shape: 'line', from: coursePoint(f0), to: coursePoint(f1) },
        dir: Math.PI / 2,
        spread: 2.2,
        speed: calm ? [0.45, 0.9] : [0.85, 1.7],
        drag: 1.4,
        gravity: 2.4,
        size: [0.05 * sc, 0.095 * sc],
        sizeOver: flat
          ? keys([0, 0.4], [0.22, 1], [0.70, 0.55], [0.71, 0])
          : keys([0, 0.35], [0.22, 1], [0.78, 0.72], [1, 0]),
        alphaOver: flat ? fade(0, 0) : fade(0.12, 0.34),
        color: ['accent', 'primary', 'secondary'],
        glow: flat ? 0 : 0.75,
        wobble: calm ? undefined : { amp: 0.08, freq: 3.8 },
      });
    }
  }

  // Crisp cartographic audio & subtle focus breath.
  fx.sound('sweep', { at: 0.05, pitch: 1.35, volume: 0.36 });
  fx.sound('pop', { at: Math.min(0.9, sweepStart + sweepDur * 0.48), pitch: 1.65, volume: 0.28 });
  fx.sound('sparkle', { at: Math.min(1.15, sweepStart + sweepDur), pitch: 1.24, volume: 0.36 });
  fx.feel({ at: 0.06, zoom: 0.015 });
}

export default defineEffect({
  id: 'ambient.aerial-survey-grid-lines',
  title: 'Aerial Survey Grid Lines',
  category: 'ambient',
  kind: 'lamprow',
  objects: ['mapSheet'],
  use: 'A dashed line of short luminous strokes runs straight across a flat paper-coloured survey map from margin to margin, each dash lighting in turn as the survey aircraft passes over it.',
  find: {
    en: [
      'aerial survey grid lines',
      'dashed flight strip',
      'cartographic map',
      'flight course',
      'survey aircraft',
      'map grid',
      'planned route',
      'camera shutter',
    ],
    zh: ['航测网格线', '航线虚线', '测绘地图', '航摄轨迹', '规划航线', '地图网格'],
  },
  events: ['checkpoint', 'ui.confirm', 'ui.select'],
  timing: 'once',
  duration: 1.40,
  extent: 1.65,
  extentMax: 2.38,
  elemental: true,
  source: 'aerial-survey-grid-lines/dashed-flight-strip-draw-in',
  params: {
    dashLength: {
      default: 1.0,
      min: 0.45,
      max: 1.85,
      about: 'Length and spacing scale of each bright flight-strip dash along the planned course.',
    },
    stripSpeed: {
      default: 1.0,
      min: 0.55,
      max: 1.8,
      about: 'How rapidly the survey aircraft sweeps across the map from entry margin to far margin.',
    },
    lineWidth: {
      default: 1.0,
      min: 0.5,
      max: 1.9,
      about: 'Stroke thickness of the dashed flight line, course trace and reticle brackets.',
    },
    mapScale: {
      default: 1.0,
      min: 0.68,
      max: 1.38,
      about: 'Overall size of the cartographic survey map sheet, coordinate grid and flight strip.',
    },
    courseAngle: {
      default: 0.14,
      min: -0.45,
      max: 0.45,
      about: 'Heading tilt of the planned straight flight strip across the map sheet, in radians.',
    },
    gridDensity: {
      default: 1.0,
      min: 0.5,
      max: 1.8,
      about: 'Density of the latitude and longitude survey grid lines across the map sheet.',
    },
    moteCount: {
      default: 12,
      min: 0,
      max: 28,
      about: 'How many fine drafting-table motes scatter along the freshly lit dashes and settle under gravity; 0 for none.',
    },
  },
  variants: {
    blueprintChart: {
      about: 'Classic cyan-on-navy blueprint survey chart with dense grid lines, crisp white dashes and a brisk pass.',
      colors: ['#56d4ff', '#162d52', '#a8f2ff'],
      params: { gridDensity: 1.6, dashLength: 0.85, stripSpeed: 1.35, lineWidth: 1.15 },
    },
    parchmentRecon: {
      about: 'Warm parchment-and-sepia field map with elongated ivory dashes crossing on a gentle diagonal heading.',
      colors: ['#f5e4b8', '#6b4f34', '#ffcf6e'],
      params: { dashLength: 1.55, courseAngle: -0.28, stripSpeed: 0.78, moteCount: 22 },
    },
    radarSweep: {
      about: 'High-contrast emerald tactical grid with bold thick strokes, rapid survey pass and glowing reticle.',
      colors: ['#4dff9e', '#0c2b20', '#b8ffda'],
      params: { lineWidth: 1.75, stripSpeed: 1.7, mapScale: 1.2, dashLength: 0.6, moteCount: 20 },
      speed: 1.2,
    },
    cleanPlot: {
      about: 'A bare dashed flight strip with no drafting motes or trailing trace ribbon, for minimalist map overlays.',
      params: { mapScale: 0.82, lineWidth: 0.85, moteCount: 0, courseAngle: 0 },
      parts: { courseTrace: { off: true } },
      volume: 0.7,
    },
    softRadarTrack: {
      about: 'Softly glowing seafoam-phosphor radar grid with a slow, fine dashed track and gentle monitor bloom.',
      colors: ['#6ae6c8', '#0c2226', '#8ef7e0'],
      params: {
        gridDensity: 1.45,
        lineWidth: 0.72,
        dashLength: 0.95,
        stripSpeed: 0.72,
        courseAngle: -0.18,
        mapScale: 1.08,
        moteCount: 0,
      },
      parts: { shutterGlints: { off: true } },
      glow: 1.35,
      intensity: 0.85,
      speed: 0.85,
      volume: 0.65,
    },
    glowingPathOverlay: {
      about: 'Luminous amber-gold dashed path lines and glowing trace sweeping across a transparent overlay with no map card.',
      colors: ['#f28500', '#c43a00', '#ffc226'],
      params: {
        dashLength: 1.45,
        lineWidth: 1.25,
        stripSpeed: 0.85,
        mapScale: 1.38,
        courseAngle: 0.14,
        moteCount: 12,
      },
      parts: {
        mapSheet: { off: true },
        surveyReticle: { off: true },
      },
      glow: 1.35,
      intensity: 1.2,
      volume: 0.55,
    },
    twinklingDescentLine: {
      about: 'Twinkling cyan and gold dashed descent line sloping downward with crisp starlight glints and no map sheet.',
      colors: ['#36c2ff', '#1658b5', '#ffdf66'],
      params: {
        dashLength: 0.85,
        lineWidth: 0.62,
        stripSpeed: 0.68,
        mapScale: 1.28,
        courseAngle: -0.45,
        moteCount: 24,
      },
      parts: {
        mapSheet: { off: true },
        surveyReticle: { off: true },
        courseTrace: { off: true },
        shutterGlints: { size: 1.45 },
      },
      glow: 1.15,
      intensity: 1.25,
      volume: 0.6,
    },
  },
  build(fx) {
    buildAerialSurvey(fx, false);
  },
  reduced(fx) {
    buildAerialSurvey(fx, true);
  },
});
