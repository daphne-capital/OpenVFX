import { defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  dojoFloorSheen,
  dojoGlassHaze,
  dojoMirrorPanels,
  dojoPaperLamps,
  dojoReflectedLamps,
} from '../../shapes/light-dojo-mirror-wall-reflections.ts';

type Params =
  | 'panelTilt'
  | 'lampSpacing'
  | 'glassHaze'
  | 'wallWidth'
  | 'lampCount'
  | 'lampScale'
  | 'reflectionDepth'
  | 'dustRate';

// Two seconds: a whole number of frames at 15 fps (toon) and 12 fps (pixel), so the loop never stutters.
const PERIOD = 2;
// Seconds the mirror wall and lamps take to unfold and illuminate before the steady evening loop begins.
const OPEN = 0.28;
// Seconds the dimming close takes after stop().
const RELEASE = 0.6;

/** Both normal and reduced-motion versions share one builder so they stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.wallWidth;
  const H = W * 0.58;
  const k = Math.sqrt(fx.intensity);
  const count = Math.round(fx.p.lampCount);
  const panels = Math.max(3, Math.min(6, count));
  const spacing = fx.p.lampSpacing;
  const lampScale = fx.p.lampScale;
  const tilt = fx.p.panelTilt;
  const depth = fx.p.reflectionDepth;
  const haze = fx.p.glassHaze;
  const phase = fx.rand.next();

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const flatFlag = flat ? 1 : 0;
  const breathe = calm ? 0 : 1;
  const sweep = calm ? 0 : 1;

  // Wall quad sits slightly above the origin so the polished floor reflection lies directly beneath its baseboard.
  const wallPos: readonly [number, number] = [0, H * 0.24];
  const wallSize: readonly [number, number] = [W * 1.04, H * 1.04];
  const floorPos: readonly [number, number] = [0, -H * 1.04];
  const floorSize: readonly [number, number] = [W * 1.02, H * 0.32];

  // Opening and closing shutter curves: solid geometry closing to zero well before the release ends,
  // leaving no half-transparent grey ghost in toon or dither checkerboard in pixel.
  const openCurve = ramp(0.08, 1, ease.outCubic);
  const closeOpen = (e: number): number => {
    const v = e < 0.1 ? 1 : 1 - ease.inCubic(Math.min(1, (e - 0.1) / 0.68));
    return flat && v < 0.16 ? 0 : v;
  };
  const closeQuad = keys([0, 1], [0.8, 1], [0.86, 0]);
  const closeWall = { size: closeQuad, p: { open: closeOpen } };

  const panelBase = { panels, tilt, haze, phase, flat: flatFlag };
  const reflectBase = { count, panels, spacing, lampScale, tilt, depth, haze, breathe, phase, flat: flatFlag };
  const hazeBase = { haze, tilt, breathe, phase, flat: flatFlag };
  const lampBase = { count, spacing, lampScale, breathe, phase, flat: flatFlag };
  const floorBase = { count, spacing, lampScale, tilt, haze, phase, flat: flatFlag };

  // ---- Opening (0..OPEN): the mirror wall, doubled reflections, haze and paper lamps illuminate smoothly.
  fx.shape(dojoFloorSheen, {
    name: 'floorSheen', loop: false, dur: OPEN, space: 'ground', pos: floorPos, size: floorSize,
    color: 'primary', color2: 'secondary', color3: 'accent', glow: flat ? 0 : 0.45,
    p: { ...floorBase, open: openCurve }, close: closeWall,
  });
  fx.shape(dojoMirrorPanels, {
    name: 'mirrorPanels', loop: false, dur: OPEN, pos: wallPos, size: wallSize,
    color: 'secondary', color2: 'accent', color3: 'primary', glow: flat ? 0 : 0.18,
    p: { ...panelBase, sweep: 0, open: openCurve }, close: closeWall,
  });
  if (haze > 0 && flat) {
    fx.shape(dojoGlassHaze, {
      name: 'glassHaze', loop: false, dur: OPEN, pos: wallPos, size: wallSize,
      color: 'accent', color2: 'primary', color3: 'secondary', glow: 0,
      p: { ...hazeBase, breathe: 0, open: openCurve }, close: closeWall,
    });
  }
  fx.shape(dojoReflectedLamps, {
    name: 'reflectedLamps', loop: false, dur: OPEN, pos: wallPos, size: wallSize,
    color: 'accent', color2: 'primary', color3: 'secondary', glow: flat ? 0 : 0.58,
    p: { ...reflectBase, breathe: 0, open: openCurve }, close: closeWall,
  });
  if (haze > 0 && !flat) {
    fx.shape(dojoGlassHaze, {
      name: 'glassHaze', loop: false, dur: OPEN, pos: wallPos, size: wallSize,
      color: 'accent', color2: 'primary', color3: 'secondary', glow: 0.52,
      p: { ...hazeBase, breathe: 0, open: openCurve }, close: closeWall,
    });
  }
  fx.shape(dojoPaperLamps, {
    name: 'paperLamps', loop: false, dur: OPEN, pos: wallPos, size: wallSize,
    color: 'primary', color2: 'core', color3: 'accent', glow: flat ? 0 : 0.48,
    p: { ...lampBase, breathe: 0, open: openCurve }, close: closeWall,
  });

  // ---- Standing evening loop (from OPEN onward, repeating seamlessly every PERIOD seconds).
  fx.shape(dojoFloorSheen, {
    name: 'floorSheen', at: OPEN, space: 'ground', pos: floorPos, size: floorSize,
    color: 'primary', color2: 'secondary', color3: 'accent', glow: flat ? 0 : 0.45,
    p: { ...floorBase, open: 1 }, close: closeWall,
  });
  fx.shape(dojoMirrorPanels, {
    name: 'mirrorPanels', at: OPEN, pos: wallPos, size: wallSize,
    color: 'secondary', color2: 'accent', color3: 'primary', glow: flat ? 0 : 0.18,
    p: { ...panelBase, sweep, open: 1 }, close: closeWall,
  });
  if (haze > 0 && flat) {
    fx.shape(dojoGlassHaze, {
      name: 'glassHaze', at: OPEN, pos: wallPos, size: wallSize,
      color: 'accent', color2: 'primary', color3: 'secondary', glow: 0,
      p: { ...hazeBase, open: 1 }, close: closeWall,
    });
  }
  fx.shape(dojoReflectedLamps, {
    name: 'reflectedLamps', at: OPEN, pos: wallPos, size: wallSize,
    color: 'accent', color2: 'primary', color3: 'secondary', glow: flat ? 0 : 0.58,
    p: { ...reflectBase, open: 1 }, close: closeWall,
  });
  if (haze > 0 && !flat) {
    fx.shape(dojoGlassHaze, {
      name: 'glassHaze', at: OPEN, pos: wallPos, size: wallSize,
      color: 'accent', color2: 'primary', color3: 'secondary', glow: 0.52,
      p: { ...hazeBase, open: 1 }, close: closeWall,
    });
  }
  fx.shape(dojoPaperLamps, {
    name: 'paperLamps', at: OPEN, pos: wallPos, size: wallSize,
    color: 'primary', color2: 'core', color3: 'accent', glow: flat ? 0 : 0.48,
    p: { ...lampBase, open: 1 }, close: closeWall,
  });

  // ---- Floating dust motes catching the warm lamplight and slowly sinking in the cooling evening air.
  // Longest life (1.0 s) divides PERIOD (2 s) cleanly for seamless loops; real positive gravity responds
  // to the game's gravity, wind and floor options.
  const moteSize = pix ? keys([0, 0.4], [0.15, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.25], [0.16, 1], [0.8, 0.85], [1, 0.2]);
  const moteAlpha = pix ? undefined : fade(0.14, 0.3);
  const moteShrink = { size: keys([0, 1], [0.35, 0]) };
  fx.sprites({
    name: 'dustMotes', sprite: 'mote', rate: fx.p.dustRate * fx.intensity, life: [0.55, 1],
    from: { shape: 'box', w: W * 1.55, h: H * 0.9, at: [0, H * 0.35] },
    dir: -Math.PI / 2, spread: 0.7, speed: calm ? [0.04, 0.1] : [0.1, 0.24],
    gravity: 1.15, drag: 0.35,
    size: [0.055, 0.095], sizeOver: moteSize, alphaOver: moteAlpha,
    wobble: calm ? undefined : { amp: 0.07, freq: 1.1 },
    color: ['core', 'primary', 'accent'], glow: 0.9, close: moteShrink,
  });

  // Gentle final drift of motes when stopped, gone well before the release ends.
  if (fx.p.dustRate > 0) {
    fx.sprites({
      name: 'dustMotes', when: 'stop', sprite: 'mote', count: fx.p.dustRate * 0.65 * k, emit: 0.08,
      life: [0.18, 0.28], from: { shape: 'box', w: W * 1.4, h: H * 0.7, at: [0, H * 0.2] },
      dir: -Math.PI / 2, spread: 0.8, speed: [0.15, 0.35], gravity: 1.2, drag: 0.5,
      size: [0.055, 0.09], sizeOver: keys([0, 1], [0.65, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.3), color: ['core', 'accent'], glow: 0.9,
    });
  }

  // ---- Warm ambient dojo wall light breathing gently with the lamps.
  fx.light({
    name: 'wallLight', loop: false, dur: OPEN, pos: wallPos, color: 'primary',
    intensity: ramp(0.15, 0.85, ease.out), radius: W * 2.4,
  });
  fx.light({
    name: 'wallLight', at: OPEN, pos: wallPos, color: 'primary',
    intensity: (u) => (0.85 + (calm ? 0 : 0.12 * Math.sin(u * TAU + phase * TAU))) * (0.85 + 0.15 * lampScale),
    radius: W * 2.4,
    close: { alpha: keys([0, 1], [0.8, 0]) },
  });

  // ---- Timed sound and subtle camera feel.
  fx.sound('rise', { volume: 0.35, pitch: 1.05 });
  fx.sound('sparkle', { loop: true, volume: 0.2, pitch: 0.82 });
  fx.sound('sweep', { when: 'stop', volume: 0.35, pitch: 0.88 });
  if (!calm) {
    fx.feel({ zoom: 0.015 });
  }
}

export default defineEffect({
  id: 'light.dojo-mirror-wall-reflections',
  title: 'Dojo Mirror Wall Reflections',
  category: 'light',
  kind: 'reflect',
  objects: ['mirrorPanels', 'paperLamps'],
  source: 'dojo-mirror-wall-reflections/mirror-wall-lamp-stack',
  use: 'A row of paper lamps doubled in a long dojo mirror wall and softened by cool evening haze; place along a training hall wall and stop when the lamps dim.',
  find: {
    en: ['dojo mirror wall', 'mirror reflections', 'paper lamps', 'lantern reflections', 'dojo lights', 'evening haze', 'mirror hall'],
    zh: ['道场镜墙', '镜面反射', '纸灯笼', '灯火倒影', '道馆灯光'],
  },
  events: ['ambient.fireflies', 'ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.24,
  extent: 2.45,
  // At wallWidth 3.1, the wall quad half-width reaches 3.1 * 1.04 = 3.224 units.
  extentMax: 3.35,
  elemental: true,
  params: {
    panelTilt: {
      default: 0.35, min: -1, max: 1,
      about: 'Tilt of the mirror panels, shifting the doubled lamp reflections and glass sheen diagonally; negative tilts the other way.',
    },
    lampSpacing: {
      default: 1, min: 0.55, max: 1.35,
      about: 'Horizontal spacing between paper lamps along the mirror wall, as a share of the usual spread.',
    },
    glassHaze: {
      default: 0.55, min: 0, max: 1,
      about: 'Evening haze gathering on the mirror panels and softening the doubled lamps into a warmer horizontal band; 0 for none.',
    },
    wallWidth: {
      default: 2.2, min: 1.4, max: 3.1,
      about: 'Half-width of the mirror wall in units; 2.2 frames a quiet section of a training hall.',
    },
    lampCount: {
      default: 4, min: 2, max: 6,
      about: 'Number of foreground paper lamps hanging along the mirror wall (doubled in the glass); rounded to a whole number.',
    },
    lampScale: {
      default: 1, min: 0.65, max: 1.45,
      about: 'Size of the paper lamps, their reflected twins and the floor reflection columns.',
    },
    reflectionDepth: {
      default: 0.5, min: 0.15, max: 0.95,
      about: 'Apparent depth of the mirrored room behind the glass, shifting and stacking the deeper lamp echo.',
    },
    dustRate: {
      default: 12, min: 0, max: 30,
      about: 'Dust motes slowly sinking through the warm lamplight per second; 0 for none.',
    },
  },
  variants: {
    amberDusk: {
      about: 'Deep evening lanterns wrapped in a thick warm amber haze across strongly tilted mirror panels.',
      colors: ['#ffb347', '#6a2e16', '#ffe49e'],
      params: { glassHaze: 0.95, panelTilt: 0.75, reflectionDepth: 0.78, dustRate: 18 },
    },
    moonlitShrine: {
      about: 'Crisp silver-blue moonlight reflecting six narrow paper lanterns in clear, unmisted glass.',
      colors: ['#7ccbff', '#1c3b73', '#d6efff'],
      params: { glassHaze: 0, lampCount: 6, lampScale: 0.8, panelTilt: -0.55, dustRate: 6 },
      parts: { floorSheen: { brightness: 1.25 } },
    },
    crimsonDojo: {
      about: 'Bold vermilion festival lanterns widely spaced across a broad mirror hall with dense drifting dust.',
      colors: ['#ff3b30', '#4f1020', '#ffd066'],
      params: { wallWidth: 2.9, lampCount: 3, lampScale: 1.35, lampSpacing: 1.25, dustRate: 26 },
    },
    stillMeditation: {
      about: 'A quiet, compact two-lamp study with light haze, no floor sheen and calm slow-drifting air.',
      speed: 0.55,
      params: { wallWidth: 1.6, lampCount: 2, glassHaze: 0.25, reflectionDepth: 0.3, dustRate: 4 },
      parts: { floorSheen: { off: true } },
      volume: 0.5,
    },
    frostedGlass: {
      about: 'Cold winter mist blurring the doubled lamps into an icy teal-and-violet glowing band.',
      colors: ['#63f5e0', '#2b245c', '#c8a6ff'],
      params: { glassHaze: 1, panelTilt: -0.85, reflectionDepth: 0.9, lampSpacing: 0.72 },
      parts: { paperLamps: { size: 0.85 }, glassHaze: { brightness: 1.2 } },
    },
    rainyLampGlow: {
      about: 'Cool falling raindrops blurring warm amber paper-lamp glow across dark wet glass.',
      colors: ['#ffbe5c', '#1a2b40', '#ffb347'],
      density: 2.2,
      glow: 1.1,
      params: { wallWidth: 2, lampCount: 4, lampScale: 0.95, glassHaze: 1, panelTilt: 0.15, reflectionDepth: 0.85, dustRate: 30 },
      parts: {
        floorSheen: { off: true },
        glassHaze: { brightness: 0.95, colors: ['#ff9d3b', '#ffbe55', '#1b2c42'] },
        paperLamps: { size: 0.92, colors: ['#ffc466', '#fff0c7', '#ff9b30'] },
        reflectedLamps: { brightness: 0.95, colors: ['#ffad42', '#ffcf75', '#22364f'] },
        dustMotes: { speed: 2.1, stretch: [0.68, 1.55], size: 0.68, offset: [0, -0.18], rotation: 0.08, brightness: 1.3, colors: ['#a8d5ff', '#dff0ff', '#6ea8e0'] },
      },
    },
    dimGlassReflection: {
      about: 'A dim, muted reflection slowly drifting behind hazy dark glass with no foreground lamps.',
      colors: ['#7a96ab', '#182430', '#a9c0d1'],
      speed: 0.5,
      intensity: 0.65,
      glow: 0.45,
      volume: 0.35,
      params: { wallWidth: 1.8, lampCount: 3, lampScale: 0.9, lampSpacing: 1.1, glassHaze: 0.65, panelTilt: 0.6, reflectionDepth: 0.85, dustRate: 0 },
      parts: {
        paperLamps: { off: true },
        floorSheen: { off: true },
        dustMotes: { off: true },
        mirrorPanels: { brightness: 0.8 },
        reflectedLamps: { brightness: 0.6, saturation: 0.5 },
        glassHaze: { brightness: 0.65, saturation: 0.5 },
      },
    },
    driftingWallLight: {
      about: 'A diagonal band of cyan light drifts across a violet panelled wall.',
      colors: ['#ab47ff', '#351667', '#00ffec'],
      speed: 0.48,
      glow: 1.3,
      params: { lampCount: 3, panelTilt: -0.6, glassHaze: 0, dustRate: 0 },
      parts: {
        paperLamps: { off: true },
        reflectedLamps: { off: true },
        floorSheen: { off: true },
        mirrorPanels: { brightness: 1.65, saturation: 1.5 },
      },
    },
    eveningWallTint: {
      about: 'Soft peach and amber evening light spreads across a panelled wall.',
      colors: ['#ff832f', '#cf4920', '#ffb658'],
      speed: 0.42,
      glow: 0.65,
      params: { wallWidth: 2.6, lampCount: 3, panelTilt: 0.18, glassHaze: 0.35, dustRate: 0 },
      parts: {
        paperLamps: { off: true },
        reflectedLamps: { off: true },
        floorSheen: { off: true },
        mirrorPanels: { brightness: 1.15 },
      },
    },
    crystalFlash: {
      about: 'A diagonal flash sweeps across violet crystal panels dotted with icy glints.',
      colors: ['#9745ff', '#341094', '#16faff'],
      speed: 2.5,
      glow: 1.35,
      params: { lampCount: 6, glassHaze: 0, panelTilt: 1, dustRate: 26 },
      parts: {
        paperLamps: { off: true },
        reflectedLamps: { off: true },
        floorSheen: { off: true },
        mirrorPanels: { brightness: 1.8, saturation: 1.8 },
        dustMotes: { stretch: [0.85, 1.2], size: 1.3, offset: [0, -0.08], brightness: 1.25, colors: ['#e0ffff', '#13faff', '#dd63ff'] },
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
