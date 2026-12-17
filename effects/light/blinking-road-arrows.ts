import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { cornerBeacons, roadArrowBoard, roadArrowMatrix } from '../../shapes/light-blinking-road-arrows.ts';

type Params =
  | 'arrowCount'
  | 'blinkRate'
  | 'chase'
  | 'dutyCycle'
  | 'boardWidth'
  | 'boardHeight'
  | 'glints'
  | 'dust';

/** Two seconds: exact whole frames in 15 fps (toon: 30) and 12 fps (pixel: 24) so loops never stutter. */
const PERIOD = 2;
/** Brief power-on rise before the looping blink cycle takes over cleanly. */
const OPEN = 0.2;
/** Clean power-off release time after stop(). */
const RELEASE = 0.5;

/** Clean shrink-to-zero curve over release (0 at stop, 1 at end). */
function closeShut(e: number): number {
  if (e < 0.14) return 1 + 0.04 * ease.out(e / 0.14);
  return 1.04 * (1 - ease.in(Math.min(1, (e - 0.14) / 0.68)));
}

/**
 * Shared builder for full motion and reduced motion (`calm`).
 * In `calm` mode, the arrows hold a steady warm glow with a gentle slow breath and no sharp on/off flashing,
 * keeping road direction clearly readable and retaining sound.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const count = Math.round(fx.p.arrowCount);
  const rate = calm ? 1 : Math.round(fx.p.blinkRate);
  const chase = calm ? 0.25 : fx.p.chase;
  const duty = calm ? 0.82 : fx.p.dutyCycle;
  const W = fx.p.boardWidth;
  const H = fx.p.boardHeight;
  const halfW = W * 0.5;
  const halfH = H * 0.5;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const lightBg = fx.look.backdrop === 'light';
  const chunk = fx.look.chunk;
  const bulbMix = lightBg ? 0.34 : 0.78;

  // Main arrow role is `gold` (amber in every theme by default, and overridden cleanly by any game recolour).
  const main: Role = 'gold';
  const hot: Role = 'core';

  const closeFlat = (e: number): number => {
    const s = closeShut(e);
    return s < 0.24 ? 0 : s;
  };
  const closeRail = (e: number): number => {
    const s = closeShut(Math.min(1, e * 1.45));
    return flat && s < 0.28 ? 0 : s;
  };
  const closeSize = flat ? closeFlat : closeShut;
  const shrinkOut = { size: keys([0, 1], [0.34, 0]) };

  // Seamless periodic blink phase in [0, 1), wrapping `rate` exact times per PERIOD.
  const blinkPhase = (u: number): number => (u * rate) % 1;
  // Smooth pulse helper synced with the blink for subtle board rim glow and rail breathing.
  const blinkPulse = (u: number): number => {
    const ph = blinkPhase(u);
    if (calm) return 0.65 + 0.2 * (0.5 - 0.5 * Math.cos(ph * TAU));
    return ph < duty ? 1 : 0.18;
  };

  const quadW = halfW * 1.18;
  const quadH = halfH * 1.28;

  // ---- 1. Roadwork Sign Board Housing (`signBoard`, listed in `objects` so games can switch it off over their own sign)
  // Kept non-additive (`glow: 0`) so the dark metal housing frames the blazing amber arrows with rich contrast.
  fx.shape(roadArrowBoard, {
    name: 'signBoard',
    loop: false,
    dur: OPEN,
    size: [quadW, quadH],
    color: 'secondary',
    color2: 'accent',
    color3: main,
    glow: 0,
    alpha: flat ? (u) => (u < 1 ? 1 : 0) : (u) => (u < 1 ? 0.38 + 0.58 * ease.outCubic(u) : 0),
    p: {
      scale: (u) => 0.45 + 0.55 * ease.outBack(u),
      pulse: 0.5,
    },
  });

  fx.shape(roadArrowBoard, {
    name: 'signBoard',
    at: OPEN,
    size: [quadW, quadH],
    color: 'secondary',
    color2: 'accent',
    color3: main,
    glow: 0,
    alpha: flat ? 1 : 0.96,
    p: {
      scale: 1,
      pulse: blinkPulse,
    },
    close: { size: closeSize },
  });

  // ---- 2. Warm Amber Spill & Guide Rails (`laneRails`): top/bottom reflective guide bars + soft amber glare & light
  const railW = 0.078 * (flat ? Math.sqrt(chunk) : 1);
  for (let side = -1; side <= 1; side += 2) {
    const railY = side * halfH * 0.67;
    fx.ribbon({
      name: 'laneRails',
      at: OPEN,
      segments: 14,
      path: (s) => [(-0.82 + 1.64 * s) * halfW, railY],
      head: 1,
      tail: 0,
      width: (u) => railW * (0.72 + 0.42 * blinkPulse(u)),
      taper: (s) => 0.6 + 0.4 * Math.sin(Math.min(1, Math.max(0, s)) * Math.PI),
      color: side < 0 ? ['accent', 'accent', main] : ['accent', main, 'accent'],
      alpha: flat ? 1 : (u) => 0.64 + 0.32 * blinkPulse(u),
      glow: soft ? 0.85 : 0,
      close: { size: closeRail, alpha: flat ? keys([0, 1], [0.46, 1], [0.58, 0]) : closeRail },
    });
  }

  if (soft) {
    fx.shape(glow, {
      name: 'laneRails',
      at: OPEN,
      size: [halfW * 1.4, halfH * 1.38],
      color: main,
      color2: main,
      glow: 0.85,
      alpha: (u) => (calm ? 0.28 : 0.1 + 0.28 * blinkPulse(u)),
      p: { power: 1.85 },
      close: { alpha: closeShut },
    });
  }

  fx.light({
    name: 'laneRails',
    at: OPEN,
    pos: [0, 0],
    color: main,
    intensity: (u) => (calm ? 0.85 : 0.25 + 0.95 * blinkPulse(u)),
    radius: W * 1.25 + 1,
    close: { alpha: closeShut },
  });

  // ---- 3. Blinking Amber Road Arrows (`arrows`): hero row of bold LED arrows pointing along +x
  fx.shape(roadArrowMatrix, {
    name: 'arrows',
    loop: false,
    dur: OPEN,
    size: [quadW, quadH],
    color: main,
    color2: hot,
    color3: 'accent',
    glow: soft ? 0.68 : 0,
    alpha: flat ? (u) => (u < 1 ? 1 : 0) : (u) => (u < 1 ? 0.42 + 0.56 * ease.outCubic(u) : 0),
    p: {
      count,
      phase: 0.12,
      chase,
      duty,
      minLit: calm ? 0.68 : 0.14,
      bulbMix,
      scale: (u) => 0.45 + 0.55 * ease.outBack(u),
    },
  });

  fx.shape(roadArrowMatrix, {
    name: 'arrows',
    at: OPEN,
    size: [quadW, quadH],
    color: main,
    color2: hot,
    color3: 'accent',
    glow: soft ? 0.72 : 0,
    alpha: flat ? 1 : 0.98,
    p: {
      count,
      phase: blinkPhase,
      chase,
      duty,
      minLit: calm ? 0.68 : 0.14,
      bulbMix,
      scale: 1,
    },
    close: { size: closeSize },
  });

  // ---- 4. Dual Corner Warning Strobe Beacons (`beacons`): alternating amber/accent lamps crowning the sign corners
  fx.shape(cornerBeacons, {
    name: 'beacons',
    loop: false,
    dur: OPEN,
    size: [quadW, quadH],
    color: 'accent',
    color2: main,
    color3: hot,
    glow: soft ? 0.78 : 0,
    alpha: flat ? (u) => (u < 1 ? 1 : 0) : (u) => (u < 1 ? 0.4 + 0.56 * ease.outCubic(u) : 0),
    p: {
      phase: 0.1,
      alt: calm ? 0 : 0.45 * chase + 0.05,
      minLit: calm ? 0.65 : 0.2,
      scale: (u) => 0.45 + 0.55 * ease.outBack(u),
    },
  });

  fx.shape(cornerBeacons, {
    name: 'beacons',
    at: OPEN,
    size: [quadW, quadH],
    color: 'accent',
    color2: main,
    color3: hot,
    glow: soft ? 0.8 : 0,
    alpha: flat ? 1 : 0.96,
    p: {
      phase: blinkPhase,
      alt: calm ? 0 : 0.45 * chase + 0.05,
      minLit: calm ? 0.65 : 0.2,
      scale: 1,
    },
    close: { size: closeSize },
  });

  // ---- 5. Specular LED Bulb Glints (`glints`): crisp sparkles lifting gently off the illuminated arrow lenses
  const glintRate = fx.p.glints * fx.intensity;
  if (glintRate > 0) {
    fx.sprites({
      name: 'glints',
      sprite: 'flare',
      rate: glintRate,
      // Max life 0.5 divides PERIOD = 2.0 exactly for seamless looping.
      life: [0.32, 0.5],
      from: { shape: 'box', w: W * 0.72, h: H * 0.48, at: [0, 0] },
      dir: Math.PI / 2,
      spread: 0.9,
      speed: [0.22, 0.55],
      // Real buoyant upward lift so gravity: 0 visibly changes trajectory.
      gravity: -1.15,
      drag: 1.4,
      size: pix ? [0.042, 0.068] : [0.06, 0.105],
      sizeOver: pix ? keys([0, 0.45], [0.25, 1], [0.76, 0.85], [1, 0]) : keys([0, 0.25], [0.25, 1], [0.76, 0.8], [1, 0.12]),
      alphaOver: pix ? undefined : fade(0.1, 0.3),
      spin: calm ? 0 : [-2.4, 2.4],
      color: [hot, main, 'accent'],
      glow: 0.98,
      close: shrinkOut,
    });
  }

  // ---- 6. Night-Road Air Dust (`dust`): fine dust motes drifting downward under gravity through the amber spill
  const dustRate = fx.p.dust * fx.intensity;
  if (dustRate > 0) {
    fx.sprites({
      name: 'dust',
      sprite: 'mote',
      rate: dustRate,
      // Max life 1.0 divides PERIOD = 2.0 exactly for seamless looping.
      life: [0.55, 1.0],
      from: { shape: 'box', w: W * 0.88, h: H * 0.65, at: [0, 0.08 * H] },
      dir: -Math.PI / 2,
      spread: 1.05,
      speed: [0.16, 0.45],
      gravity: 1.55,
      drag: 1.1,
      wobble: calm ? undefined : { amp: 0.08, freq: 1.3 },
      size: pix ? [0.038, 0.06] : [0.052, 0.09],
      sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.75, 0.82], [1, 0]) : keys([0, 0.3], [0.2, 1], [0.75, 0.8], [1, 0.15]),
      alphaOver: pix ? undefined : fade(0.12, 0.32),
      color: ['secondary', main, 'accent'],
      glow: 0.78,
      close: shrinkOut,
    });
  }

  // ---- Audio: relay click on power-up, quiet electrical hum while blinking, click off on stop()
  fx.sound('pop', { volume: 0.48, pitch: 1.3 });
  fx.sound('charge', { loop: true, volume: 0.18, pitch: 0.72 });
  fx.sound('pop', { when: 'stop', volume: 0.42, pitch: 0.88 });
}

export default defineEffect({
  id: 'light.blinking-road-arrows',
  title: 'Blinking road arrows',
  category: 'light',
  use: 'A row of blinking amber roadwork arrows flashes along +x to guide traffic around a hazard or lane closure; stop when clear.',
  find: {
    en: [
      'blinking amber road arrows',
      'blinking road arrows',
      'amber arrow board',
      'roadwork arrows',
      'highway detour arrows',
      'flashing traffic arrows',
      'construction arrow sign',
      'lane merge arrows',
      'hazard arrows',
      'led road arrows',
    ],
    zh: ['闪烁琥珀路标箭头', '施工箭头灯', '公路闪烁箭头', '道路导向箭头', '警示箭头牌', '改道指示箭头'],
  },
  events: ['objective', 'ui.target', 'debuff.slow'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.25,
  center: [0, 0],
  extentMax: 3.5,
  kind: 'lamprow',
  objects: ['signBoard', 'laneRails'],
  params: {
    arrowCount: {
      default: 3,
      min: 2,
      max: 5,
      about: 'Number of directional blinking road arrows in the row; rounded to a whole number.',
    },
    blinkRate: {
      default: 2,
      min: 1,
      max: 3,
      about: 'Full blink cycles per 2 s loop; rounded to a whole number so the loop never jumps.',
    },
    chase: {
      default: 0.55,
      min: 0,
      max: 1,
      about: 'Sequential wave stagger across the row: 0 blinks all arrows together, 1 cascades them along +x.',
    },
    dutyCycle: {
      default: 0.58,
      min: 0.3,
      max: 0.82,
      about: 'Share of each blink cycle the arrows stay brightly illuminated before dimming.',
    },
    boardWidth: {
      default: 3.1,
      min: 1.9,
      max: 3.9,
      about: 'Horizontal span of the road arrow array and sign board along +x, in units.',
    },
    boardHeight: {
      default: 1.5,
      min: 0.95,
      max: 2.0,
      about: 'Vertical height of the road arrows and sign board housing, in units.',
    },
    glints: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Specular LED bulb glints sparkling off the lit arrows per second; 0 for none.',
    },
    dust: {
      default: 10,
      min: 0,
      max: 26,
      about: 'Night-road dust motes drifting through the amber lamp spill per second; 0 for none.',
    },
  },
  variants: {
    highwayDetour: {
      about: 'A wide three-arrow highway detour board blinking all arrows in crisp unison in deep construction amber.',
      colors: ['#ff9c1a', '#4a2608', '#ffe066'],
      params: { arrowCount: 3, blinkRate: 2, chase: 0, dutyCycle: 0.5, boardWidth: 3.45, glints: 14 },
    },
    workZoneRed: {
      about: 'An urgent crimson-red lane-closure warning sign cascading rapidly across five tight arrows with heavy glints.',
      colors: ['#ff3326', '#4d1016', '#ffcc33'],
      speed: 1.15,
      params: { arrowCount: 5, blinkRate: 3, chase: 0.9, dutyCycle: 0.45, glints: 20, dust: 14 },
    },
    expressGreen: {
      about: 'A steady emerald-green open-lane highway gantry signal with long dwell time, slow wave and no road dust.',
      colors: ['#2be876', '#114732', '#c8ff6b'],
      params: { arrowCount: 4, blinkRate: 1, chase: 0.4, dutyCycle: 0.78, dust: 0, glints: 8 },
      parts: { dust: { off: true } },
    },
    lobbyChase: {
      about: 'Five green LED arrows light up in sequence to guide visitors across a lobby.',
      colors: ['#00c558', '#003d2a', '#0b9245'],
      glow: 0.72,
      params: { arrowCount: 5, blinkRate: 2, chase: 1, dutyCycle: 0.31, boardWidth: 3.8, boardHeight: 1.4, glints: 0, dust: 0 },
      parts: { signBoard: { off: true }, laneRails: { off: true }, beacons: { off: true } },
    },
    compactBarricade: {
      about: 'A compact two-arrow roadside barricade sign with taller proportions, slow blinking and hazy dusk dust.',
      scale: 0.88,
      params: { arrowCount: 2, blinkRate: 1, chase: 0.3, boardWidth: 2.1, boardHeight: 1.55, glints: 4, dust: 16 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
