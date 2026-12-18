import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { etchTray } from '../../shapes/tech-circuit-board-etch-bath.ts';

type Param =
  | 'trayWidth'
  | 'tiltAngle'
  | 'sloshHeight'
  | 'amberDepth'
  | 'traceDensity'
  | 'rockCycles'
  | 'bubbles'
  | 'flecks';

// Two seconds: exact whole number of frames at 15 fps (toon: 30) and 12 fps (pixel: 24), so stepped themes never stutter.
const PERIOD = 2;
const OPEN = 0.24;
const RELEASE = 0.5;
const ASPECT = 1.62;
const UP = Math.PI / 2;

/** Rotate a point `(x, y)` in local tray space by angle `a` radians. */
function rotPt(x: number, y: number, a: number): Vec2 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [x * c - y * s, x * s + y * c];
}

/** Smooth close curve over release (0..1): shrinks cleanly to 0 before release ends. */
function closeScale(e: number): number {
  if (e < 0.12) return 1 + 0.04 * ease.out(e / 0.12);
  return 1.04 * (1 - ease.in(Math.min(1, (e - 0.12) / 0.52)));
}

/**
 * Shared builder for normal and reduced-motion plays.
 * In calm (reduced motion), the tray rocks gently at a quarter of its tilt angle with calm fizzing bubbles,
 * keeping the submerged copper circuit board, sheen sweep and all sounds clear.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const W = fx.p.trayWidth * k;
  const H = W / ASPECT;
  const quadW = W * 1.18;
  const quadH = H * 1.28;
  const tiltMax = calm ? fx.p.tiltAngle * 0.25 : fx.p.tiltAngle;
  const sloshH = fx.p.sloshHeight;
  const depth = fx.p.amberDepth;
  const traces = Math.round(fx.p.traceDensity);
  // Whole cycles per 2 s period so the rocking angle and fluid slosh join seamlessly at u = 0 and u = 1.
  const cycles = Math.round(fx.p.rockCycles);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Rock angle: sin(TAU * cycles * u) -> 0 at both u = 0 and u = 1!
  // Fluid slosh lags 90 degrees behind tilt: sin(TAU * cycles * u - PI/4) or sin(TAU * cycles * u) so u=0 === u=1!
  const rockAngle = (u: number): number => Math.sin(u * TAU * cycles) * tiltMax;
  const sloshPhase = (u: number): number => Math.sin(u * TAU * cycles - 0.65);

  const trayParams = {
    sloshH,
    depth,
    traces,
    aspect: ASPECT,
    bloom: soft ? 1.0 : 0,
  };

  // ---- 1. Opening settle-in copy of the rocking etch tray, handing off seamlessly to the loop at OPEN.
  fx.shape(etchTray, {
    name: 'etchTray',
    loop: false,
    dur: OPEN,
    size: [quadW, quadH],
    rot: 0,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.45 : 0.05,
    alpha: flat ? 1 : keys([0, 0.55], [0.5, 1], [1, 1]),
    p: {
      ...trayParams,
      slosh: sloshPhase(0),
      open: (u) => (flat ? 0.32 + 0.68 * ease.outBack(u) : 0.55 + 0.45 * ease.outCubic(u)),
    },
  });

  // Standing looping rocking etch tray, repeating seamlessly every 2 s and closing cleanly over release.
  fx.shape(etchTray, {
    name: 'etchTray',
    at: OPEN,
    size: [quadW, quadH],
    rot: rockAngle,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.48 : 0.05,
    p: {
      ...trayParams,
      slosh: sloshPhase,
      open: 1,
    },
    close: flat
      ? {
        size: (e) => (closeScale(e) < 0.25 ? 0 : closeScale(e)),
        p: { open: (e) => Math.max(0, 1 - ease.in(Math.min(1, e / 0.56))) },
      }
      : {
        size: closeScale,
        alpha: keys([0, 1], [0.64, 0]),
      },
  });

  // ---- 2. Slosh sheen: sleek curved sheen ribbon gliding back and forth over the exposed copper traces
  // right along the moving liquid meniscus wave crest. Alpha 1 until width thins to 0 on release for 0% flat-fades.
  const ribbonW = (0.14 + 0.06 * sloshH) * (flat ? Math.sqrt(chunk) : 1) * k;
  const innerW = quadW * 0.78;
  const innerH = quadH * 0.56;
  fx.ribbon({
    name: 'sloshSheen',
    at: OPEN,
    segments: 16,
    path: (s, u) => {
      const sl = sloshPhase(u);
      const ang = rockAngle(u);
      const ny = s * 2 - 1;
      const waveOff = 0.045 * sloshH * Math.sin(ny * 2.4 + sl * 2.2);
      const lx = (sl * 0.48 * Math.min(1.4, Math.max(0.35, sloshH)) + waveOff) * innerW;
      const ly = ny * innerH;
      return rotPt(lx, ly, ang);
    },
    width: (u) => {
      // Brightest sheen as the wave surges swiftly across the centre of the board.
      const surge = 0.55 + 0.45 * Math.abs(Math.cos(u * TAU * cycles - 0.65));
      return ribbonW * surge;
    },
    taper: (s) => 0.14 + 0.86 * Math.sin(s * Math.PI),
    color: ['accent', 'core', 'accent'],
    alpha: 1,
    glow: soft ? 0.9 : 0.2,
    close: { size: keys([0, 1], [0.24, 0]), alpha: keys([0, 1], [0.24, 1], [0.27, 0]) },
  });

  // ---- 3. Copper glint ripple + bench lamp light: crisp glinting ring pulsing on the liquid crest.
  const glintSize = H * 0.46;
  const glintPos = (u: number): Vec2 => {
    const sl = sloshPhase(u);
    return rotPt(sl * 0.46 * innerW, 0, rockAngle(u));
  };
  if (flat) {
    fx.shape(solidRing, {
      name: 'copperGlint',
      at: OPEN,
      pos: glintPos,
      size: glintSize,
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: {
        radius: (u) => {
          const cyc = (u * cycles * 2) % 1;
          return 0.2 + 0.72 * ease.outCubic(Math.min(1, cyc / 0.65));
        },
        width: (u) => {
          const cyc = (u * cycles * 2) % 1;
          if (cyc < 0.05 || cyc > 0.62) return 0;
          return 0.14 * chunk * (1 - (cyc - 0.05) / 0.57);
        },
      },
      close: { size: keys([0, 1], [0.35, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'copperGlint',
      at: OPEN,
      pos: glintPos,
      size: glintSize * 1.18,
      color: 'accent',
      color2: 'core',
      glow: 0.85,
      alpha: (u) => {
        const cyc = (u * cycles * 2) % 1;
        if (cyc > 0.7) return 0;
        return (calm ? 0.45 : 0.75) * Math.sin((cyc / 0.7) * Math.PI);
      },
      p: {
        radius: (u) => {
          const cyc = (u * cycles * 2) % 1;
          return (0.2 + 0.72 * ease.outCubic(Math.min(1, cyc / 0.7))) / 1.18;
        },
        width: (u) => {
          const cyc = (u * cycles * 2) % 1;
          return (0.14 - 0.11 * Math.min(1, cyc / 0.7)) / 1.18;
        },
        bloom: 0.9,
      },
      close: { size: keys([0, 1], [0.35, 0]) },
    });
  }

  fx.light({
    name: 'copperGlint',
    at: OPEN,
    color: 'accent',
    radius: W * 2.2,
    intensity: (u) => 0.65 + 0.45 * Math.abs(Math.sin(u * TAU * cycles)),
    close: { alpha: keys([0, 1], [0.6, 0]) },
  });

  // ---- 4. Etch bubbles: fine fizzing bubbles rising off the exposed copper under real upward buoyancy.
  // Max life 1.0 s divides PERIOD (2 s) cleanly so the stream repeats seamlessly.
  const shrinkOut = { size: keys([0, 1], [0.32, 0]) };
  if (fx.p.bubbles >= 1) {
    fx.sprites({
      name: 'etchBubbles',
      sprite: 'mote',
      rate: fx.p.bubbles * n,
      life: [0.5, 1.0],
      from: { shape: 'box', w: innerW * 1.65, h: innerH * 1.2 },
      dir: UP,
      spread: 0.65,
      speed: calm ? [0.18, 0.45] : [0.3, 0.82],
      drag: 1.4,
      gravity: -1.35,
      wobble: { amp: calm ? 0.02 : 0.09, freq: 1.8 },
      size: [0.055, 0.098],
      sizeOver: pix
        ? keys([0, 0.45], [0.16, 1], [0.7, 0.85], [1, 0])
        : keys([0, 0.35], [0.16, 1], [0.75, 0.78], [1, 0]),
      alphaOver: pix ? undefined : fade(0.1, 0.34),
      color: ['core', 'accent', 'primary'],
      glow: soft ? 0.82 : 0.15,
      close: shrinkOut,
    });
  }

  // ---- 5. Copper flecks: tiny dissolved copper filings & slosh droplets flicked up and falling under gravity.
  // Max life 1.0 s divides PERIOD (2 s) cleanly.
  if (fx.p.flecks >= 1) {
    fx.sprites({
      name: 'copperFlecks',
      sprite: 'spark',
      rate: fx.p.flecks * n,
      life: [0.45, 1.0],
      from: { shape: 'box', w: innerW * 1.75, h: innerH * 0.9 },
      dir: UP,
      spread: 1.5,
      speed: calm ? [0.3, 0.75] : [0.75 * sloshH, 1.65 * sloshH],
      drag: 1.9,
      gravity: 3.1,
      size: [0.05, 0.088],
      aspect: calm ? [1.6, 2.4] : [2.1, 3.4],
      sizeOver: pix
        ? keys([0, 0.45], [0.15, 1], [0.72, 0.85], [1, 0])
        : keys([0, 0.35], [0.15, 1], [0.76, 0.76], [1, 0]),
      alphaOver: pix ? undefined : fade(0.08, 0.35),
      color: ['accent', 'secondary', 'core'],
      glow: soft ? 0.85 : 0.2,
      close: shrinkOut,
    });
  }

  // ---- 6. Bath fumes: gentle warm etchant vapor puffs lifting from the rocking tray under buoyancy.
  // Max life 1.0 s divides PERIOD (2 s) cleanly.
  const fumeScale = (0.72 + 0.28 * fx.p.trayWidth / 1.85) * (flat ? 0.45 / Math.sqrt(chunk) : 0.92);
  fx.sprites({
    name: 'bathFumes',
    sprite: 'puff',
    rate: (calm ? 5 : 9) * n,
    life: [0.6, 1.0],
    from: { shape: 'box', w: innerW * 1.55, h: innerH * 0.7, at: [0, innerH * 0.35] },
    dir: UP,
    spread: 0.75,
    speed: [0.25, 0.65],
    drag: 1.5,
    gravity: -1.45,
    wobble: { amp: calm ? 0.03 : 0.09, freq: 1.1 },
    size: [0.22 * fumeScale, 0.38 * fumeScale],
    sizeOver: pix
      ? keys([0, 0.35], [0.2, 1], [0.68, 0.88], [1, 0])
      : flat
        ? keys([0, 0.38], [0.22, 1.02], [0.7, 0.85], [1, 0])
        : keys([0, 0.45], [0.3, 1], [1, 1.35]),
    rot: [0, 6.28],
    spin: [-0.45, 0.45],
    color: ['secondary', 'secondary', 'primary'],
    alpha: flat ? 1 : 0.65,
    alphaOver: pix
      ? undefined
      : flat
        ? keys([0, 1], [0.78, 1], [1, 0])
        : keys([0, 0], [0.2, 0.82], [0.6, 0.62], [1, 0]),
    glow: soft ? 0.25 : 0,
    close: shrinkOut,
  });

  // ---- Ending when stopped: brief settling bubble pop as the tray comes to rest on its rails.
  fx.sprites({
    name: 'etchBubbles',
    when: 'stop',
    sprite: 'mote',
    count: (calm ? 5 : 10) * n,
    emit: 0.05,
    life: [0.12, 0.2],
    from: { shape: 'box', w: innerW * 1.2, h: innerH * 0.5 },
    dir: UP,
    spread: 1.0,
    speed: [0.6, 1.5],
    drag: 2.4,
    gravity: -1.2,
    size: [0.05, 0.085],
    sizeOver: keys([0, 1], [0.7, 0.9], [1, 0]),
    alphaOver: pix ? undefined : fade(0.05, 0),
    color: ['core', 'accent', 'secondary'],
    glow: soft ? 0.8 : 0.15,
  });

  // ---- Sound and feel: quiet looping lab bath slosh and clean settle click on stop.
  fx.sound('rain', { loop: true, volume: 0.35, pitch: 0.85 });
  fx.sound('pop', { when: 'stop', volume: 0.46, pitch: 0.94 });
}

export default defineEffect({
  id: 'tech.circuit-board-etch-bath',
  title: 'Circuit Board Etch Bath',
  category: 'tech',
  kind: 'liquid',
  objects: ['etchTray'],
  use: 'A shallow lab tray rocks on its rails, sloshing liquid etchant across a circuit board while a bright sheen sweeps over the copper traces. Play it on a workbench or fabrication station.',
  find: {
    en: ['circuit board etch', 'etch bath', 'pcb tray', 'copper traces', 'rocking tray', 'ferric chloride', 'acid bath', 'electronics lab'],
    zh: ['电路板蚀刻槽', '蚀刻液摇槽', '覆铜板', '化学蚀刻', '实验台液体', '电路走线'],
  },
  events: ['charge.gather', 'debuff.poison', 'objective'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.5,
  center: [0, 0.12],
  // At trayWidth 2.6, tiltAngle 0.3, sloshHeight 1.75 and rising fumes/bubbles, reach stays within ~3.8 units.
  extentMax: 4.0,
  elemental: true,
  source: 'circuit-board-etch-bath/rocking-tray-copper-slosh',
  params: {
    trayWidth: {
      default: 1.85,
      min: 1.05,
      max: 2.6,
      about: 'Half-width of the rocking circuit-board etch tray in units; 1.85 frames a workbench bath.',
    },
    tiltAngle: {
      default: 0.14,
      min: 0.04,
      max: 0.3,
      about: 'Maximum rocking angle of the tray on its rails, in radians.',
    },
    sloshHeight: {
      default: 1.0,
      min: 0.35,
      max: 1.75,
      about: 'Amplitude of the sloshing liquid wave crest sweeping back and forth across the board.',
    },
    amberDepth: {
      default: 0.62,
      min: 0.22,
      max: 0.95,
      about: 'Depth and richness of the liquid etchant pool covering the circuit board traces.',
    },
    traceDensity: {
      default: 6,
      min: 3,
      max: 11,
      about: 'Density of the copper circuit traces and solder via pads etched across the board; rounded to a whole number.',
    },
    rockCycles: {
      default: 1,
      min: 1,
      max: 3,
      about: 'Full back-and-forth tray rocking swings per 2 s loop; rounded to a whole number so the loop never jumps.',
    },
    bubbles: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Fizzing etch bubbles rising off the copper traces per second; 0 for none.',
    },
    flecks: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Dissolved copper flecks and sloshing droplets flicked near the tray walls per second; 0 for none.',
    },
  },
  variants: {
    ferricAmber: {
      about: 'A classic ferric-chloride lab bath: emerald circuit board, deep amber sloshing pool and dense gleaming copper traces.',
      colors: ['#2ebd59', '#c96f16', '#ffd25a', '#fff6d6'],
      params: { amberDepth: 0.78, traceDensity: 8, sloshHeight: 1.25 },
    },
    acidBlue: {
      about: 'A brisk cupric-chloride cobalt tank: rapid double rocking swings, heavy fizzing bubbles and bright silver-cyan pads.',
      colors: ['#1da8c4', '#1d4ea6', '#9cf2ff', '#ffffff'],
      params: { rockCycles: 2, bubbles: 28, flecks: 18, amberDepth: 0.7 },
    },
    goldPlating: {
      about: 'A slow precision violet-gold electroplating bath: fine dense micro-traces, gentle tilt and no splashing flecks.',
      colors: ['#6947c7', '#2b1b59', '#ffcf40', '#fff7d6'],
      speed: 0.75,
      params: { tiltAngle: 0.07, traceDensity: 10, flecks: 0, bubbles: 10 },
      parts: { copperFlecks: { off: true } },
    },
    benchMini: {
      about: 'A compact crimson-mask prototype tray: vigorous wide rocking slosh over a small board with no rising fumes.',
      colors: ['#d93848', '#75202e', '#ffb84d', '#fff0d1'],
      scale: 0.78,
      params: { trayWidth: 1.35, tiltAngle: 0.24, sloshHeight: 1.55 },
      parts: { bathFumes: { off: true } },
    },
    silverSparkles: {
      about: 'White sparks shimmer across the silver traces and solder pads of a gently tilting circuit board.',
      colors: ['#8793a4', '#485365', '#bfcddd', '#ffffff'],
      params: { trayWidth: 2.15, tiltAngle: 0.04, sloshHeight: 0.35, amberDepth: 0.22, traceDensity: 6, bubbles: 22, flecks: 18 },
      parts: {
        bathFumes: { off: true },
        sloshSheen: { off: true },
        copperGlint: { off: true },
        etchBubbles: { size: 1.35, colors: ['#b9cbde', '#dbeaff', '#f1f8ff', '#ffffff'] },
        copperFlecks: { size: 1.12, colors: ['#ffffff', '#e3efff', '#ffffff', '#ffffff'] },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
