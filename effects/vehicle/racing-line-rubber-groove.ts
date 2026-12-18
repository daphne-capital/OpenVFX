import { clamp01, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { rubberGroove, trackTarmac } from '../../shapes/vehicle-racing-line-rubber-groove.ts';

type Params =
  | 'grooveGloss'
  | 'sunAngle'
  | 'rubberDepth'
  | 'trackScale'
  | 'curveBend'
  | 'kerbWidth'
  | 'marbles'
  | 'glints';

// Two seconds: exact whole frames in both toon (30 at 15 fps) and pixel (24 at 12 fps), so loops close cleanly.
const PERIOD = 2;
const OPEN = 0.35;
const RELEASE = 0.65;

/** Evaluates the world-space racing-line curve matching rubberGroove's GLSL path. */
function racingLinePoint(xNorm: number, bend: number, quadW: number, quadH: number, yOffset = 0): Vec2 {
  const trackY = bend * (0.38 - 0.72 * xNorm * xNorm);
  const apexSign = bend >= 0 ? -1 : 1;
  const apexBias = apexSign * (0.12 - 0.22 * xNorm * xNorm) * (0.35 + 0.65 * Math.min(Math.abs(bend) * 1.5, 1));
  return [xNorm * quadW, (trackY + apexBias + yOffset) * quadH];
}

/** Clean closing shrink curve reaching 0 before RELEASE ends, avoiding flat-theme ghosts. */
function closeTrack(flat: boolean): (e: number) => number {
  return (e) => {
    if (e < 0.12) return 1 + 0.03 * ease.out(e / 0.12);
    const t = clamp01((e - 0.12) / 0.68);
    const v = 1.03 * (1 - ease.in(t));
    return flat && v < 0.18 ? 0 : v;
  };
}

/** Shared builder for both normal and reduced-motion (`calm = true`) versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const gloss = fx.p.grooveGloss;
  const sunAngle = fx.p.sunAngle;
  const depth = fx.p.rubberDepth;
  const S = fx.p.trackScale;
  const bend = fx.p.curveBend;
  const kerb = fx.p.kerbWidth;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const lightBg = fx.look.backdrop === 'light' ? 1 : 0;

  const quadW = 1.95 * S;
  const quadH = 1.38 * S;
  const cycles = calm ? 0 : 1;
  const introPhase = (u: number): number => (u - 1) * cycles * (OPEN / PERIOD);
  const introAlpha = flat ? 1 : fade(0.18, 0);

  const trackClose = closeTrack(flat);
  const softCloseAlpha = keys([0, 1], [0.55, 1], [0.80, 0]);
  const trackCloseSpec = flat ? { size: trackClose } : { size: trackClose, alpha: softCloseAlpha };

  const ribbonCloseSize = (e: number): number => {
    const t = clamp01(e / 0.42);
    const v = 1 - ease.in(t);
    return flat && v < 0.2 ? 0 : v;
  };
  // Drop ribbon alpha to 0 once size hits 0 so ribbonLayer emits zero vertices cleanly on release.
  const ribbonCloseAlpha = (e: number): number => (e < 0.42 ? (flat ? 1 : 1 - e / 0.42) : 0);
  const shrinkSprites = { size: keys([0, 1], [0.35, 0]) };
  const partSizeOver = pix
    ? keys([0, 0.45], [0.2, 1], [0.74, 0.75], [1, 0])
    : flat
      ? keys([0, 0.35], [0.2, 1], [0.74, 0.55], [0.75, 0])
      : keys([0, 0.25], [0.18, 1], [1, 0.2]);
  const partAlphaOver = flat ? undefined : fade(0.08, 0.32);

  // =========================================================================
  // 1. OPENING (loop: false, 0..OPEN): tarmac patch & rubber groove settle in
  // =========================================================================

  fx.shape(trackTarmac, {
    name: 'tarmac', loop: false, dur: OPEN,
    size: [(u) => quadW * (0.25 + 0.75 * ease.outCubic(u)), (u) => quadH * (0.25 + 0.75 * ease.outCubic(u))],
    color: 'secondary', color2: 'accent', color3: 'core', glow: 0, alpha: introAlpha,
    p: { bend, kerb, roadHalf: 0.38, lightBg },
  });

  fx.shape(rubberGroove, {
    name: 'groove', loop: false, dur: OPEN,
    size: [(u) => quadW * (0.25 + 0.75 * ease.outCubic(u)), (u) => quadH * (0.25 + 0.75 * ease.outCubic(u))],
    color: 'primary', color2: 'core', color3: 'accent', glow: soft ? 0.32 : 0, alpha: introAlpha,
    p: { bend, depth, gloss, sunAngle, phase: introPhase, cycles: 0, lightBg },
  });

  if (fx.p.marbles > 0) {
    fx.sprites({
      name: 'marbles', loop: false, sprite: 'shard', count: (fx.p.marbles / 14) * 8 * k, emit: 0.14, life: [0.26, 0.44],
      from: { shape: 'line', from: racingLinePoint(-0.55, bend, quadW, quadH), to: racingLinePoint(0.55, bend, quadW, quadH) },
      dir: Math.PI / 2, spread: 1.5, speed: [0.8 * S, 1.8 * S], gravity: 4.0, drag: 1.2,
      size: [0.052 * S, 0.085 * S], sizeOver: partSizeOver, alphaOver: partAlphaOver,
      color: ['primary', 'secondary', 'accent'], glow: 0.2,
    });
  }

  fx.light({
    name: 'light', loop: false, dur: OPEN, color: 'accent',
    intensity: ramp(0.15, 0.65 * Math.min(gloss, 1.5), ease.out), radius: quadW * 1.4,
  });

  // =========================================================================
  // 2. HELD STATE (at: OPEN, seamless 2 s loop)
  // =========================================================================

  fx.shape(trackTarmac, {
    name: 'tarmac', at: OPEN, size: [quadW, quadH],
    color: 'secondary', color2: 'accent', color3: 'core', glow: 0,
    p: { bend, kerb, roadHalf: 0.38, lightBg },
    close: trackCloseSpec,
  });

  fx.shape(rubberGroove, {
    name: 'groove', at: OPEN, size: [quadW, quadH],
    color: 'primary', color2: 'core', color3: 'accent', glow: soft ? 0.36 : 0,
    p: { bend, depth, gloss, sunAngle, phase: 0, cycles, lightBg },
    close: trackCloseSpec,
  });

  // Gliding grazing-sunlight sheen ribbons riding right along the twin polished tyre tracks!
  const trackOffset = (0.056 + 0.028 * depth);
  const sheenWidthBase = (0.036 + 0.044 * (1 - sunAngle)) * Math.min(gloss, 1.6) * S;
  const makeSheenPath = (laneSign: -1 | 1) => (s: number, u: number): Vec2 => {
    const sweep = calm ? (sunAngle - 0.5) * 0.42 : Math.sin(u * TAU) * 0.46;
    const span = 0.24 + 0.24 * (1 - sunAngle);
    const xNorm = Math.max(-0.74, Math.min(0.74, sweep + (s - 0.5) * span * 2));
    return racingLinePoint(xNorm, bend, quadW, quadH, laneSign * trackOffset);
  };
  const sheenAlpha = flat ? 1 : (u: number): number => (0.48 + 0.28 * Math.min(gloss, 1.5)) * (0.75 + 0.25 * Math.cos(u * TAU));

  fx.ribbon({
    name: 'sheen', at: OPEN, dur: PERIOD, path: makeSheenPath(1),
    width: sheenWidthBase, taper: (s) => Math.sin(s * Math.PI) ** 0.85,
    color: ['accent', 'accent', 'core'], alpha: sheenAlpha, glow: soft ? 0.85 : 0, segments: 20,
    close: { size: ribbonCloseSize, alpha: ribbonCloseAlpha },
  });
  fx.ribbon({
    name: 'sheen', at: OPEN, dur: PERIOD, path: makeSheenPath(-1),
    width: sheenWidthBase * 0.78, taper: (s) => Math.sin(s * Math.PI) ** 0.85,
    color: ['accent', 'core', 'accent'], alpha: sheenAlpha, glow: soft ? 0.75 : 0, segments: 20,
    close: { size: ribbonCloseSize, alpha: ribbonCloseAlpha },
  });

  // Loose rubber marbles kicking off the groove edges under real gravity + warm rubber heat motes rising.
  if (fx.p.marbles > 0) {
    const rate = fx.p.marbles * fx.intensity;
    fx.sprites({
      name: 'marbles', at: OPEN, sprite: 'shard', rate: rate * 0.6, life: [0.34, 0.5],
      from: { shape: 'line', from: racingLinePoint(-0.62, bend, quadW, quadH), to: racingLinePoint(0.62, bend, quadW, quadH) },
      dir: Math.PI / 2, spread: calm ? 0.5 : 1.5, speed: [0.75 * S, 1.65 * S], gravity: 4.2, drag: 1.1,
      size: [0.052 * S, 0.088 * S], aspect: [1.1, 1.6], sizeOver: partSizeOver, alphaOver: partAlphaOver,
      color: ['primary', 'secondary', 'accent'], glow: 0.2, close: shrinkSprites,
    });
    fx.sprites({
      name: 'marbles', at: OPEN, sprite: 'mote', rate: rate * 0.4, life: [0.65, 1.0],
      from: { shape: 'line', from: racingLinePoint(-0.55, bend, quadW, quadH), to: racingLinePoint(0.55, bend, quadW, quadH) },
      dir: Math.PI / 2, spread: calm ? 0.2 : 0.65, speed: [0.22 * S, 0.52 * S], gravity: -0.95, drag: 0.5,
      wobble: calm ? undefined : { amp: 0.1, freq: 1.2 },
      size: [0.048 * S, 0.082 * S], sizeOver: partSizeOver, alphaOver: partAlphaOver,
      color: ['accent', 'core', 'primary'], glow: 0.75, close: shrinkSprites,
    });
  }

  // Crisp sunlight glints twinkling along the glossy rubber skin as sunlight slides over it.
  if (fx.p.glints > 0) {
    const glintRate = fx.p.glints * fx.intensity;
    fx.sprites({
      name: 'glints', at: OPEN, sprite: 'flare', rate: glintRate, life: [0.28, 0.5],
      from: { shape: 'line', from: racingLinePoint(-0.58, bend, quadW, quadH), to: racingLinePoint(0.58, bend, quadW, quadH) },
      dir: Math.PI / 2, spread: 0.8, speed: [0.15 * S, 0.4 * S], gravity: -0.45, drag: 1.4,
      size: [0.065 * S * Math.sqrt(gloss), 0.12 * S * Math.sqrt(gloss)],
      rot: pix ? 0 : [0, 1.5], spin: pix || calm ? 0 : [-1.8, 1.8],
      sizeOver: partSizeOver, alphaOver: partAlphaOver,
      color: ['core', 'accent'], glow: 0.95, close: shrinkSprites,
    });
  }

  fx.light({
    name: 'light', at: OPEN, color: 'accent',
    intensity: (u) => (0.55 + (calm ? 0 : 0.25 * Math.sin(u * TAU))) * Math.min(gloss, 1.5),
    radius: quadW * 1.45, close: { alpha: keys([0, 1], [0.76, 0]) },
  });

  // =========================================================================
  // 3. ENDING (when: 'stop', 0..RELEASE): brief dust puff & clean settle
  // =========================================================================

  if (fx.p.marbles > 0) {
    fx.sprites({
      name: 'marbles', when: 'stop', sprite: 'shard', count: (fx.p.marbles / 14) * 6 * k, emit: 0.08, life: [0.2, 0.32],
      from: { shape: 'line', from: racingLinePoint(-0.45, bend, quadW, quadH), to: racingLinePoint(0.45, bend, quadW, quadH) },
      dir: Math.PI / 2, spread: 1.4, speed: [0.8 * S, 1.6 * S], gravity: 4.2, drag: 1.1,
      size: [0.05 * S, 0.082 * S], sizeOver: keys([0, 1], [0.68, 0.85], [1, 0]), alphaOver: flat ? undefined : fade(0.05, 0),
      color: ['primary', 'accent'], glow: 0.2,
    });
  }

  fx.feel({ at: 0, shake: 0.04, zoom: 0.01 });
  fx.sound('whoosh', { at: 0, volume: 0.38, pitch: 0.85 });
  fx.sound('sweep', { loop: true, volume: 0.36, pitch: 0.78 });
  fx.sound('whoosh', { when: 'stop', volume: 0.35, pitch: 0.72 });
}

export default defineEffect({
  id: 'vehicle.racing-line-rubber-groove',
  title: 'Racing Line Rubber Groove',
  category: 'vehicle',
  kind: 'sweep',
  objects: ['tarmac'],
  source: 'racing-line-rubber-groove/racing-line-groove-sun-sheen',
  use: 'A dark glossy rubber racing-line groove curves across matte pale tarmac while low sunlight slides over its polished skin; place on a corner apex or straight and stop when the camera leaves.',
  find: {
    en: ['racing line', 'rubber groove', 'track apex', 'tarmac sheen', 'tyre rubber', 'motorsport track', 'asphalt groove', 'sun sheen'],
    zh: ['赛车走线', '橡胶赛道线', '弯心路肩', '沥青光泽', '轮胎橡胶痕', '赛道阳光反光'],
  },
  events: ['slide', 'objective', 'buff.speed'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.15,
  extentMax: 3.6,
  elemental: true,
  params: {
    grooveGloss: {
      default: 1.0, min: 0.25, max: 2.0,
      about: 'Intensity and mirror polish of the sunlight sheen sliding over the rubber groove.',
    },
    sunAngle: {
      default: 0.5, min: 0.1, max: 1.0,
      about: 'Elevation of the sun over the track: 0.1 is low broad grazing sheen, 1.0 is high sharp specular highlight.',
    },
    rubberDepth: {
      default: 1.0, min: 0.3, max: 2.0,
      about: 'Width, darkness and built-up density of the laid-down rubber racing line.',
    },
    trackScale: {
      default: 1.0, min: 0.6, max: 1.5,
      about: 'Overall size of the tarmac corner patch and curving rubber groove.',
    },
    curveBend: {
      default: 0.52, min: -0.7, max: 0.7,
      about: 'Curvature of the corner and racing line: 0 is straight, positive bends left, negative bends right.',
    },
    kerbWidth: {
      default: 1.0, min: 0.35, max: 1.8,
      about: 'Prominence of the alternating apex rumble kerbs along the inner shoulder.',
    },
    marbles: {
      default: 14, min: 0, max: 34,
      about: 'Rubber marbles kicked off the groove edges and warm rubber heat motes per second; 0 for none.',
    },
    glints: {
      default: 10, min: 0, max: 26,
      about: 'Sharp sunlight glints twinkling along the polished rubber skin per second; 0 for none.',
    },
  },
  variants: {
    goldenHour: {
      about: 'Low amber evening sun washing broad warm sheen across deep rubber and red-kerbed asphalt.',
      colors: ['#2b313d', '#8e96a3', '#ff9d2e'],
      speed: 0.75,
      params: { sunAngle: 0.18, grooveGloss: 1.75, rubberDepth: 1.5, marbles: 10, glints: 16 },
    },
    middayApex: {
      about: 'High noon sun sharpening a crisp bright streak down a heavily rubbered left-hand apex with bold kerbs.',
      colors: ['#1e2633', '#9aa3b0', '#ff3b3b'],
      params: { sunAngle: 0.92, grooveGloss: 1.85, rubberDepth: 1.8, curveBend: 0.62, kerbWidth: 1.6, glints: 22 },
    },
    nightCircuit: {
      about: 'Floodlit cyan-and-magenta street-circuit apex with vivid specular reflection and brisk racing sheen.',
      colors: ['#1b4d89', '#4a5568', '#ff2d95'],
      speed: 1.25,
      params: { grooveGloss: 1.9, sunAngle: 0.7, curveBend: -0.52, glints: 24, marbles: 22 },
    },
    freshTarmac: {
      about: 'Early practice session on clean straight pale asphalt with a thin subtle rubber band and no marbles.',
      colors: ['#4b5563', '#a0aab5', '#38bdf8'],
      params: { rubberDepth: 0.4, grooveGloss: 0.65, curveBend: 0.05, marbles: 0, glints: 6 },
    },
    sunlitGlints: {
      about: 'A narrow band of golden sunlight sweeps back and forth through a line of white glints on water.',
      colors: ['#258597', '#54c7c7', '#ffbf4d'],
      speed: 0.8,
      density: 1.65,
      params: { trackScale: 1.22, curveBend: 0.13, rubberDepth: 0.45, grooveGloss: 1.6, sunAngle: 0.62, marbles: 0, glints: 26 },
      parts: { tarmac: { off: true }, sheen: { size: 0.85 }, glints: { size: 1.65, colors: ['#fff6d6', '#ffe1a1', '#ffbf4d'] } },
    },
    curveGuides: {
      about: 'Two bright guide strokes tilt together as they sweep along a tight bend.',
      colors: ['#143d56', '#102139', '#35ffca'],
      speed: 0.82,
      params: { curveBend: 0.7, trackScale: 1.18, sunAngle: 1, grooveGloss: 1.6, rubberDepth: 1.15, marbles: 0, glints: 0 },
      parts: { tarmac: { off: true }, groove: { colors: ['#163953', '#28546b', '#317088'] }, sheen: { size: 2.5 }, light: { off: true } },
    },
    chicaneSwoop: {
      about: 'Tight heavily rubbered right-hand chicane kicking loose rubber marbles off the shoulder with no glints.',
      colors: ['#2d3748', '#8b95a5', '#f59e0b'],
      params: { curveBend: -0.65, rubberDepth: 1.75, kerbWidth: 1.5, marbles: 32, glints: 0 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
