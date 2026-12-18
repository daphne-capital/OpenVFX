import { bump, defineEffect, ease, fade, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { cameraLucidaFringe, cameraLucidaPool, cameraLucidaWedge } from '../../shapes/light-camera-lucida-prism.ts';

type Params = 'wedgeTilt' | 'rimWidth' | 'wedgeSize' | 'beamWidth' | 'beamReach' | 'sweepSpeed' | 'dustRate' | 'glintRate';

// 2 s is a whole number of frames at both 12 fps (pixel) and 15 fps (toon), so stepped loops close cleanly.
const PERIOD = 2;
const OPEN = 0.24;
const RELEASE = 0.5;

/** Shared builder for full and reduced-motion versions (`calm` holds the wedge steady and omits camera feel). */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.wedgeSize;
  const L = fx.p.beamReach;
  const tiltParam = fx.p.wedgeTilt;
  const rimParam = fx.p.rimWidth;
  const bw = fx.p.beamWidth;
  const sweep = calm ? 0 : Math.round(fx.p.sweepSpeed);
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const phase = fx.rand.next();

  // Base tilt angle in radians: higher wedgeTilt tips the glass wedge further nose-down toward the board.
  const baseTilt = -(0.04 + 0.36 * tiltParam);
  // Subtle optical breathing rock during the sustained hold (0 in reduced motion).
  const rockAmp = calm ? 0 : 0.04;
  const tiltAt = (u: number): number => baseTilt - rockAmp * Math.sin(u * TAU);

  // Wedge anchor sits slightly above centre so the lower rim fringe and projected paper pool connect below.
  const wedgePos: Vec2 = [-0.10 * S, 0.26 * S];
  const wedgeHalf = 0.90 * S;

  // Sloped upper-left entrance point and right exit point on the glass wedge (moving smoothly with tilt).
  const entryAt = (u: number): Vec2 => {
    const a = tiltAt(u);
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const lx = -0.38 * wedgeHalf;
    const ly = 0.16 * wedgeHalf;
    return [wedgePos[0] + lx * ca - ly * sa, wedgePos[1] + lx * sa + ly * ca];
  };
  const exitAt = (u: number): Vec2 => {
    const a = tiltAt(u);
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const lx = 0.58 * wedgeHalf;
    const ly = 0.01 * wedgeHalf;
    return [wedgePos[0] + lx * ca - ly * sa, wedgePos[1] + lx * sa + ly * ca];
  };

  // Incoming window beam origin (upper-left) and sideways bent exit destination (right, deflected down by tilt).
  const winStart: Vec2 = [-1.42 * S * L, 1.32 * S * L];
  const bendEndAt = (u: number): Vec2 => {
    const t = tiltParam + (calm ? 0 : 0.06 * Math.sin(u * TAU));
    return [1.46 * S * L, (-0.12 - 0.62 * t) * S * L];
  };

  // Chromatic lower rim split fringe: exact same width as wedgeHalf (`0.90 * S`) and same `rot: tiltAt`,
  // anchored so its top band (`yTop = 0.72` in quad uv) locks flush along the wedge's lower rim (`y = -0.26`).
  const fringeHalfY = (0.34 + 0.22 * rimParam * (0.62 + 0.58 * tiltParam)) * S;
  const fringeSize: readonly [number, number] = [wedgeHalf, fringeHalfY];
  const fringePosAt = (u: number): Vec2 => {
    const a = tiltAt(u);
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const localRimY = -0.26 * wedgeHalf - 0.72 * fringeHalfY;
    return [wedgePos[0] - localRimY * sa, wedgePos[1] + localRimY * ca];
  };
  // Total 3-band dispersion spread in fringe quad uv units (widens clearly with rimWidth & wedgeTilt, never clips quad).
  const fringeSpread = Math.min(0.92, (0.34 + 0.30 * rimParam) * (0.64 + 0.58 * tiltParam));

  // Projected light pool on the paper sheet below-right, directly catching the bent beam and rim dispersion.
  const poolPos: Vec2 = [
    (0.32 + 0.34 * tiltParam) * S * (0.72 + 0.28 * L),
    (-0.78 - 0.14 * tiltParam) * S,
  ];
  const poolSize: readonly [number, number] = [
    (0.84 + 0.22 * tiltParam) * S * (0.75 + 0.25 * L),
    (0.38 + 0.07 * rimParam) * S,
  ];

  // Clean shrink/thin close curves so flat and pixel themes leave zero grey ghosts or checkerboards on stop().
  // Once `open` / width reaches 0, size and alpha also drop to 0 so no empty quads or zero-width ribbons linger.
  const closeOpen = keys([0, 1], [0.15, 1.04], [0.58, 0]);
  const closeShape = {
    size: keys([0, 1], [0.58, 1], [0.68, 0]),
    alpha: keys([0, 1], [0.58, 1], [0.68, 0]),
    p: { open: closeOpen },
  };
  const closeRibbon = {
    size: keys([0, 1], [0.48, 0]),
    alpha: keys([0, 1], [0.46, 1], [0.56, 0]),
  };
  const closeMotes = { size: keys([0, 1], [0.35, 0]) };
  const breathe = pulse(1);

  // ---- 1. Projected light pool on the drawing paper below (`paperPool`)
  const poolParams = {
    width: 0.72,
    height: 0.50,
    skew: 0.14 + 0.26 * tiltParam,
    sweep,
    phase,
    solid: flat ? 1 : 0,
  };
  fx.shape(cameraLucidaPool, {
    name: 'paperPool',
    loop: false,
    at: 0.06,
    dur: OPEN - 0.06,
    space: 'ground',
    pos: poolPos,
    size: poolSize,
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    glow: flat ? 0.15 : 0.72,
    p: { ...poolParams, open: ramp(0.08, 1, ease.outCubic) },
    close: closeShape,
  });
  fx.shape(cameraLucidaPool, {
    name: 'paperPool',
    at: OPEN,
    space: 'ground',
    pos: poolPos,
    size: poolSize,
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    glow: flat ? 0.15 : 0.72,
    p: { ...poolParams, open: 1 },
    close: closeShape,
  });
  fx.light({
    name: 'paperPool',
    at: OPEN,
    pos: poolPos,
    color: 'secondary',
    intensity: (u) => (0.45 + 0.2 * breathe(u)) * fx.intensity,
    radius: 2.2 * S,
    close: { alpha: keys([0, 1], [0.6, 0]) },
  });

  // ---- 2. Incoming window light beam (`windowBeam`)
  const winWidth = (flat ? 0.20 : 0.27) * bw * Math.sqrt(S);
  const winPath = (s: number, u: number): Vec2 => {
    const hit = entryAt(u);
    return [winStart[0] + (hit[0] - winStart[0]) * s, winStart[1] + (hit[1] - winStart[1]) * s];
  };
  fx.ribbon({
    name: 'windowBeam',
    loop: false,
    dur: OPEN,
    path: winPath,
    head: ramp(0, 1, ease.outCubic),
    tail: 0,
    width: winWidth,
    taper: (s) => 0.52 + 0.48 * s,
    color: ['primary', 'core'],
    alpha: flat ? 1 : 0.75,
    glow: flat ? 0.15 : 0.9,
    segments: 14,
    close: closeRibbon,
  });
  fx.ribbon({
    name: 'windowBeam',
    at: OPEN,
    path: winPath,
    head: 1,
    tail: 0,
    width: (u) => winWidth * (0.92 + 0.14 * breathe(u)),
    taper: (s) => 0.52 + 0.48 * s,
    color: ['primary', 'core'],
    alpha: flat ? 1 : 0.75,
    glow: flat ? 0.15 : 0.9,
    segments: 14,
    close: closeRibbon,
  });
  // Crisp hot inner window ray core
  fx.ribbon({
    name: 'windowBeam',
    at: OPEN,
    path: winPath,
    head: 1,
    tail: 0,
    width: winWidth * 0.36,
    taper: (s) => 0.35 + 0.65 * s,
    color: ['core', 'primary'],
    alpha: flat ? 1 : 0.92,
    glow: flat ? 0.15 : 1,
    segments: 12,
    close: closeRibbon,
  });

  // ---- 3. Sideways bent refracted exit beam (`bentBeam`)
  const bentWidth = (flat ? 0.22 : 0.30) * bw * (0.85 + 0.28 * tiltParam) * Math.sqrt(S);
  const bentPath = (s: number, u: number): Vec2 => {
    const start = exitAt(u);
    const end = bendEndAt(u);
    // Gentle optical bend arc from the prism exit face down onto the drawing board.
    const mx = (start[0] + end[0]) * 0.5;
    const my = (start[1] + end[1]) * 0.5 + 0.10 * S * (1 - tiltParam * 0.35);
    const inv = 1 - s;
    return [
      inv * inv * start[0] + 2 * inv * s * mx + s * s * end[0],
      inv * inv * start[1] + 2 * inv * s * my + s * s * end[1],
    ];
  };
  fx.ribbon({
    name: 'bentBeam',
    loop: false,
    at: 0.05,
    dur: OPEN - 0.05,
    path: bentPath,
    head: ramp(0, 1, ease.outCubic),
    tail: 0,
    width: bentWidth,
    taper: (s) => 0.68 + 0.52 * s * (1 - 0.35 * s),
    color: ['secondary', 'accent'],
    alpha: flat ? 1 : 0.78,
    glow: flat ? 0.15 : 0.9,
    segments: 16,
    close: closeRibbon,
  });
  fx.ribbon({
    name: 'bentBeam',
    at: OPEN,
    path: bentPath,
    head: 1,
    tail: 0,
    width: (u) => bentWidth * (0.9 + 0.16 * breathe(u)),
    taper: (s) => 0.68 + 0.52 * s * (1 - 0.35 * s),
    color: ['secondary', 'accent'],
    alpha: flat ? 1 : 0.78,
    glow: flat ? 0.15 : 0.9,
    segments: 16,
    close: closeRibbon,
  });
  // Bright refracted inner strand along the sideways beam
  fx.ribbon({
    name: 'bentBeam',
    at: OPEN,
    path: bentPath,
    head: 1,
    tail: 0,
    width: bentWidth * 0.36,
    taper: (s) => 0.85 * (1 - 0.55 * s) + 0.15,
    color: ['core', 'secondary'],
    alpha: flat ? 1 : 0.92,
    glow: flat ? 0.15 : 1,
    segments: 14,
    close: closeRibbon,
  });

  // ---- 4. The sloped clear glass wedge prism (`glassWedge`)
  const wedgeBase = {
    sweep,
    phase,
    edge: chunk,
    solid: flat ? 1 : 0,
  };
  fx.shape(cameraLucidaWedge, {
    name: 'glassWedge',
    loop: false,
    dur: OPEN,
    pos: wedgePos,
    size: wedgeHalf,
    rot: baseTilt,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: flat ? 0.15 : 0.8,
    p: { ...wedgeBase, open: ramp(0.15, 1, ease.outBack) },
    close: closeShape,
  });
  fx.shape(cameraLucidaWedge, {
    name: 'glassWedge',
    at: OPEN,
    pos: wedgePos,
    size: wedgeHalf,
    rot: tiltAt,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: flat ? 0.15 : 0.8,
    p: { ...wedgeBase, open: 1 },
    close: closeShape,
  });
  fx.light({
    name: 'glassWedge',
    at: OPEN,
    pos: wedgePos,
    color: 'primary',
    intensity: (u) => (0.65 + 0.25 * breathe(u)) * fx.intensity,
    radius: 2.6 * S,
    close: { alpha: keys([0, 1], [0.55, 0]) },
  });

  // ---- 5. Chromatic lower rim split fringe (`rimFringe`) drawn rigidly locked along the wedge's lower rim
  const fringeBase = {
    spread: fringeSpread,
    span: 0.68,
    sweep,
    phase,
    solid: flat ? 1 : 0,
  };
  fx.shape(cameraLucidaFringe, {
    name: 'rimFringe',
    loop: false,
    at: 0.06,
    dur: OPEN - 0.06,
    pos: fringePosAt(0),
    size: fringeSize,
    rot: baseTilt,
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    glow: flat ? 0.15 : 0.88,
    p: { ...fringeBase, open: ramp(0.05, 1, ease.outCubic) },
    close: closeShape,
  });
  fx.shape(cameraLucidaFringe, {
    name: 'rimFringe',
    at: OPEN,
    pos: fringePosAt,
    size: fringeSize,
    rot: tiltAt,
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    glow: flat ? 0.15 : 0.88,
    p: { ...fringeBase, open: 1 },
    close: closeShape,
  });

  // ---- 6. Sunlit studio dust motes settling gently through the optical beams (`dustMotes`)
  if (fx.p.dustRate > 0) {
    const dustSizeOver = pix
      ? keys([0, 0.3], [0.18, 1], [0.78, 0.85], [1, 0])
      : keys([0, 0.3], [0.2, 1], [0.75, 0.85], [1, 0.15]);
    const dustAlphaOver = pix ? undefined : fade(0.15, 0.35);

    // Motes drifting through the incoming window beam (real downward gravity so gravity: 0 visibly changes them).
    fx.sprites({
      name: 'dustMotes',
      sprite: 'mote',
      rate: fx.p.dustRate * 0.55 * fx.intensity,
      life: [0.65, 1.0],
      from: { shape: 'line', from: [winStart[0] * 0.72, winStart[1] * 0.72], to: entryAt(0) },
      dir: -0.75,
      spread: 0.9,
      speed: [0.12 * S, 0.36 * S],
      gravity: 1.15 * S,
      drag: 1.4,
      wobble: calm ? undefined : { amp: 0.06, freq: 1.4 },
      size: [0.05 * S, 0.095 * S],
      sizeOver: dustSizeOver,
      alphaOver: dustAlphaOver,
      color: ['core', 'primary'],
      glow: flat ? 0.2 : 0.95,
      close: closeMotes,
    });

    // Motes drifting through the sideways bent beam and rim fringe.
    fx.sprites({
      name: 'dustMotes',
      sprite: 'mote',
      rate: fx.p.dustRate * 0.45 * fx.intensity,
      life: [0.65, 1.0],
      from: { shape: 'line', from: exitAt(0), to: bendEndAt(0) },
      dir: -0.35,
      spread: 0.9,
      speed: [0.14 * S, 0.4 * S],
      gravity: 1.15 * S,
      drag: 1.4,
      wobble: calm ? undefined : { amp: 0.05, freq: 1.2 },
      size: [0.05 * S, 0.095 * S],
      sizeOver: dustSizeOver,
      alphaOver: dustAlphaOver,
      color: ['core', 'accent'],
      glow: flat ? 0.2 : 0.95,
      close: closeMotes,
    });
  }

  // ---- 7. Specular rim glints along the lower glass edge + settle & lift sparks (`rimGlints`)
  if (fx.p.glintRate > 0) {
    const ca = Math.cos(baseTilt);
    const sa = Math.sin(baseTilt);
    const rimLeft: Vec2 = [
      wedgePos[0] + (-0.62 * wedgeHalf) * ca - (-0.26 * wedgeHalf) * sa,
      wedgePos[1] + (-0.62 * wedgeHalf) * sa + (-0.26 * wedgeHalf) * ca,
    ];
    const rimRight: Vec2 = [
      wedgePos[0] + (0.62 * wedgeHalf) * ca - (-0.26 * wedgeHalf) * sa,
      wedgePos[1] + (0.62 * wedgeHalf) * sa + (-0.26 * wedgeHalf) * ca,
    ];

    // Opening catchlight burst as the glass wedge locks into the window beam.
    fx.sprites({
      name: 'rimGlints',
      loop: false,
      at: 0.07,
      sprite: 'spark',
      count: Math.max(2, Math.round(fx.p.glintRate * 0.9 * k)),
      life: [0.18, 0.34],
      from: { shape: 'line', from: rimLeft, to: rimRight },
      dir: -0.35,
      spread: 1.4,
      speed: [0.65 * S, 1.65 * S],
      gravity: 1.8 * S,
      drag: 3.4,
      size: [0.048 * S, 0.078 * S],
      aspect: [2.0, 3.4],
      sizeOver: keys([0, 1], [0.65, 0.7], [1, 0]),
      color: ['core', 'accent'],
      glow: flat ? 0.2 : 1,
    });

    // Sustained specular flares winking along the sharp glass rim (longest life 1 s divides PERIOD = 2 s).
    fx.sprites({
      name: 'rimGlints',
      sprite: 'flare',
      rate: fx.p.glintRate * fx.intensity,
      life: [0.45, 1.0],
      from: { shape: 'line', from: rimLeft, to: rimRight },
      speed: [0.05 * S, 0.16 * S],
      gravity: 0.45 * S,
      drag: 2.2,
      size: [0.095 * S, 0.17 * S],
      sizeOver: bump(0.35),
      alphaOver: pix ? undefined : bump(0.35),
      spin: calm ? 0 : [-1.8, 1.8],
      color: ['core', 'accent'],
      glow: flat ? 0.2 : 1,
      close: closeMotes,
    });

    // Closing prism scatter when the wedge is lifted out of the beam (`when: 'stop'`).
    // Ends cleanly while the wedge finishes closing so no lone sparks linger in pixel/toon frames.
    const stopLeft: Vec2 = [
      wedgePos[0] + (-0.62 * wedgeHalf) * ca - (-0.34 * wedgeHalf) * sa,
      wedgePos[1] + (-0.62 * wedgeHalf) * sa + (-0.34 * wedgeHalf) * ca,
    ];
    const stopRight: Vec2 = [
      wedgePos[0] + (0.62 * wedgeHalf) * ca - (-0.34 * wedgeHalf) * sa,
      wedgePos[1] + (0.62 * wedgeHalf) * sa + (-0.34 * wedgeHalf) * ca,
    ];
    fx.sprites({
      name: 'rimGlints',
      when: 'stop',
      at: 0.02,
      sprite: 'spark',
      count: Math.max(3, Math.round(fx.p.glintRate * 0.9 * k)),
      life: [0.16, 0.26],
      from: { shape: 'line', from: stopLeft, to: stopRight },
      dir: -0.45,
      spread: 1.5,
      speed: [1.0 * S, 2.2 * S],
      gravity: 2.2 * S,
      drag: 3.0,
      size: [0.04 * S, 0.068 * S],
      aspect: pix ? [1.0, 1.4] : [1.8, 3.0],
      sizeOver: keys([0, 1], [0.65, 0.85], [1, 0]),
      color: ['core', 'primary'],
      glow: flat ? 0.2 : 1,
    });
  }

  // ---- Audio & subtle tactile camera feel
  fx.sound('sparkle', { at: 0, pitch: 1.3, volume: 0.55 });
  fx.sound('sweep', { at: 0.06, pitch: 1.4, volume: 0.35 });
  fx.sound('whoosh', { when: 'stop', pitch: 1.45, volume: 0.45 });
  if (!calm) {
    fx.feel({ at: 0.05, shake: 0.03, zoom: 0.012 });
    fx.feel({ when: 'stop', shake: 0.025 });
  }
}

export default defineEffect({
  id: 'light.camera-lucida-prism',
  title: 'Camera Lucida Prism',
  category: 'light',
  kind: 'lightcast',
  objects: ['glassWedge'],
  source: 'camera-lucida-prism/lucida-wedge-rim-split',
  use: 'An optical prism or guiding beam bends light sideways onto a surface while splitting a chromatic fringe along its lower rim; play while aiming, inspecting, or projecting an overlay and stop when lifted.',
  find: {
    en: [
      'camera lucida',
      'prism',
      'glass wedge',
      'refraction',
      'chromatic fringe',
      'light bend',
      'optical beam',
      'spectrum rim',
      'studio light',
    ],
    zh: ['明箱棱镜', '玻璃楔', '折射光束', '色散边缘', '棱镜分光', '光学投影'],
  },
  events: ['ui.target', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  attack: OPEN,
  release: RELEASE,
  extent: 1.85,
  extentMax: 3.45,
  elemental: true,
  params: {
    wedgeTilt: {
      default: 0.45,
      min: 0.05,
      max: 1.0,
      about: 'How steeply the glass wedge is tipped toward the board; higher tilt deflects the bent beam lower and widens the chromatic rim fringe.',
    },
    rimWidth: {
      default: 1.0,
      min: 0.35,
      max: 2.0,
      about: 'Width of the three-band chromatic fringe running along the lower rim of the glass wedge.',
    },
    wedgeSize: {
      default: 1.0,
      min: 0.65,
      max: 1.4,
      about: 'Overall size of the glass wedge and its optical assembly in units.',
    },
    beamWidth: {
      default: 1.0,
      min: 0.45,
      max: 1.8,
      about: 'Thickness of the incoming window ray and the sideways refracted exit beam.',
    },
    beamReach: {
      default: 1.0,
      min: 0.6,
      max: 1.35,
      about: 'How far the incoming window ray and bent exit beam reach from the wedge.',
    },
    sweepSpeed: {
      default: 1,
      min: 0,
      max: 3,
      about: 'Passes of the daylight sheen across the sloped glass face and caustics each 2 s cycle; 0 holds the sheen still. Rounded to a whole number.',
    },
    dustRate: {
      default: 10,
      min: 0,
      max: 28,
      about: 'Sunlit studio dust motes drifting downward through the light beams each second; 0 for none.',
    },
    glintRate: {
      default: 6,
      min: 0,
      max: 16,
      about: 'Specular star glints catching along the glass rim each second; 0 for none.',
    },
  },
  variants: {
    morningWindow: {
      about: 'Warm golden-hour window light with a gentle tilt, delicate rim fringe and plentiful sunlit studio dust.',
      colors: ['#ffe8a3', '#ffb35c', '#8ce6ff'],
      params: { wedgeTilt: 0.25, rimWidth: 0.75, beamWidth: 1.2, dustRate: 20, sweepSpeed: 1 },
      glow: 1.2,
    },
    steepSplit: {
      about: 'A steeply tipped glass wedge throwing a wide, vivid three-band chromatic split sharply toward the board.',
      colors: ['#5cf0ff', '#a855ff', '#ff52a8'],
      params: { wedgeTilt: 0.95, rimWidth: 1.85, beamWidth: 1.25, sweepSpeed: 2, glintRate: 12 },
      pitch: 1.2,
    },
    studioDraft: {
      about: 'A quiet, narrow drafting-board optical guide in cool silver-blue with no floating dust.',
      colors: ['#d8ecff', '#6ca8ff', '#8ef2d6'],
      params: { wedgeTilt: 0.35, rimWidth: 0.55, beamWidth: 0.65, dustRate: 0, glintRate: 3 },
      parts: { dustMotes: { off: true } },
      volume: 0.55,
      shake: 0,
    },
    wideAtelier: {
      about: 'A large, broad prism casting a wide sweeping beam and heavy caustic shimmer across the whole table.',
      colors: ['#78ffe0', '#38a1ff', '#ffe066'],
      params: { wedgeSize: 1.3, wedgeTilt: 0.65, beamWidth: 1.55, beamReach: 1.25, rimWidth: 1.4, sweepSpeed: 3, dustRate: 22 },
      volume: 1.15,
      pitch: 0.85,
    },
    faintGlassRim: {
      about: 'A faint blue pulse catches the lower edge of a clear glass wedge.',
      colors: ['#aac5d2', '#8196aa', '#d2e8f0'],
      intensity: 0.4,
      glow: 0.4,
      params: { wedgeTilt: 0.08, wedgeSize: 1.2, rimWidth: 0.35, dustRate: 0, glintRate: 0 },
      parts: {
        windowBeam: { off: true },
        bentBeam: { off: true },
        paperPool: { off: true },
        glassWedge: { brightness: 0.25 },
        rimFringe: { brightness: 0.38 },
      },
    },
    moonlight: {
      about: 'Slow, cool silver-indigo moonlight sliding through a compact wedge with an extra-bright paper pool.',
      colors: ['#b8d8ff', '#5c7cff', '#c48bff'],
      speed: 0.65,
      params: { wedgeTilt: 0.2, rimWidth: 1.35, wedgeSize: 0.85, beamWidth: 0.8, dustRate: 14, sweepSpeed: 1 },
      parts: { paperPool: { brightness: 1.25 } },
      pitch: 0.8,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
