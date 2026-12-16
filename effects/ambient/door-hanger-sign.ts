import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  brassDoorKnob,
  doorHangerCard,
  hangerShadow,
} from '../../shapes/ambient-door-hanger-sign.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'swayAmplitude'
  | 'settleSpeed'
  | 'cardScale'
  | 'knobSize'
  | 'shadowDepth'
  | 'tapPulse'
  | 'dust'
  | 'glints';

// Two seconds: exact whole number of frames in both toon (30 at 15 fps) and pixel (24 at 12 fps), so loops never stutter.
const PERIOD = 2;
const RELEASE = 0.55;
const ROOM = 1.28;

/** Closing size curve over the release (0 at stop, 1 at end): shrinks shut cleanly well before release ends. */
function closeOut(flat: boolean): (e: number) => number {
  return (e) => {
    const s = 1 - ease.inCubic(Math.min(1, e / 0.82));
    return flat && s < 0.22 ? 0 : s;
  };
}

/** Shared builder for full and reduced-motion versions (`calm` softens sway to a gentle breathing rock and drops feel). */
function make(fx: Fx<Params>, calm: boolean): void {
  const cardScale = fx.p.cardScale;
  const knobScale = fx.p.knobSize;
  const shadowDepth = fx.p.shadowDepth;
  const tapPulse = fx.p.tapPulse;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const solidFlag = flat ? 1 : 0;

  const quad = 1.48 * cardScale;
  const knobY = 0.44 * quad;
  const shut = closeOut(flat);
  const shrinkParticles = { size: keys([0, 1], [0.35, 0]) };

  // Reactive damped pendulum sway: reads live `sway` and `settle` inputs if the game drives them via handle.set().
  // Two full oscillations per 2 s period starting and ending at angle 0 so every loop joins cleanly with zero jump.
  const swayAngle = (u: number): number => {
    const amp = Math.max(0, Math.min(1.3, fx.input('sway', fx.p.swayAmplitude))) * (calm ? 0.28 : 1);
    const damp = Math.max(0.1, Math.min(5, fx.input('settle', fx.p.settleSpeed)));
    const decay = Math.exp(-damp * u);
    // Taper the last 10% gently to 0 so u = 1 matches u = 0 even at very low settleSpeed.
    const seam = u > 0.9 ? 1 - ease.inOut((u - 0.9) / 0.1) : 1;
    return amp * decay * seam * Math.sin(u * TAU * 2);
  };

  // ---- 1. Cast door shadow swaying behind the card against the wood
  if (shadowDepth > 0) {
    fx.shape(hangerShadow, {
      name: 'shadow',
      size: quad,
      color: 'secondary',
      color2: 'primary',
      glow: 0,
      alpha: flat ? 1 : 0.9,
      p: {
        angle: swayAngle,
        depth: shadowDepth,
        solid: solidFlag,
      },
      close: { size: shut },
    });
  }

  // ---- 2. Classic die-cut "Do Not Disturb" door hanger card swinging from its hook
  fx.shape(doorHangerCard, {
    name: 'hangerCard',
    size: quad,
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    glow: soft ? 0.35 : 0,
    alpha: 1,
    p: {
      angle: swayAngle,
      solid: solidFlag,
    },
    close: { size: shut },
  });

  // ---- 3. Polished brass doorknob & escutcheon plate at the hanger pivot
  fx.shape(brassDoorKnob, {
    name: 'brassKnob',
    size: quad,
    color: 'secondary',
    color2: 'primary',
    color3: 'core',
    glow: soft ? 0.45 : 0,
    alpha: 1,
    p: {
      knobScale,
      gleam: (u) => 0.5 + 0.5 * Math.cos(u * TAU * 2),
      solid: solidFlag,
    },
    close: { size: shut },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'brassKnob',
      pos: [0, knobY],
      size: 0.72 * cardScale * knobScale,
      color: 'primary',
      color2: 'core',
      glow: 0.85,
      alpha: (u) => 0.24 + 0.14 * (0.5 + 0.5 * Math.cos(u * TAU * 2)),
      p: { power: 1.8 },
      close: { size: shut, alpha: keys([0, 1], [0.7, 0]) },
    });
  }

  // ---- 4. Acoustic door-shut & knob-tap ripple ring radiating from the brass knob
  if (tapPulse > 0) {
    const ringQuad = (0.78 + 0.42 * tapPulse) * cardScale;
    const tapDur = 0.46;
    const fastShut = keys([0, 1], [0.22, 0]);
    // Opening door-shut impulse ring.
    if (flat) {
      fx.shape(solidRing, {
        name: 'tapRing',
        loop: false,
        at: 0.04,
        dur: tapDur,
        pos: [0, knobY],
        size: ringQuad,
        color: 'accent',
        color2: 'core',
        color3: 'secondary',
        glow: 0,
        p: {
          radius: ramp(0.24, 0.92, ease.outCubic),
          width: ramp(0.11 * Math.min(1.5, 0.65 + 0.35 * tapPulse) * Math.min(1.35, chunk * 0.8), 0),
        },
        close: { size: fastShut },
      });
    } else {
      fx.shape(ring, {
        name: 'tapRing',
        loop: false,
        at: 0.04,
        dur: tapDur,
        pos: [0, knobY],
        size: ringQuad * ROOM,
        color: 'accent',
        color2: 'core',
        color3: 'secondary',
        glow: 0.85,
        alpha: fall(0.18, ease.out),
        p: {
          radius: ramp(0.24 / ROOM, 0.92 / ROOM, ease.outCubic),
          width: ramp((0.1 * Math.min(1.5, 0.65 + 0.35 * tapPulse)) / ROOM, 0.02 / ROOM, ease.out),
          bloom: 0.8,
        },
        close: { size: fastShut, alpha: fastShut },
      });
    }
    // Gentle periodic knob-tap echo early in each sway cycle (shuts off cleanly at stop).
    if (flat) {
      fx.shape(solidRing, {
        name: 'tapRing',
        at: 0,
        dur: PERIOD,
        pos: [0, knobY],
        size: ringQuad * 0.85,
        color: 'accent',
        color2: 'core',
        color3: 'secondary',
        glow: 0,
        p: {
          radius: (u) => 0.24 + 0.68 * ease.outCubic(Math.min(1, Math.max(0, (u - 0.14) / 0.24))),
          width: keys([0, 0], [0.14, 0], [0.16, 0.125 * Math.min(1.4, chunk * 0.8)], [0.36, 0], [1, 0]),
        },
        close: { size: fastShut },
      });
    } else {
      fx.shape(ring, {
        name: 'tapRing',
        at: 0,
        dur: PERIOD,
        pos: [0, knobY],
        size: ringQuad * 0.85 * ROOM,
        color: 'accent',
        color2: 'core',
        color3: 'secondary',
        glow: 0.78,
        alpha: keys([0, 0], [0.14, 0], [0.2, 0.72], [0.42, 0], [1, 0]),
        p: {
          radius: (u) => (0.24 + 0.68 * ease.outCubic(Math.min(1, Math.max(0, (u - 0.14) / 0.28)))) / ROOM,
          width: (u) => (0.09 * (1 - 0.72 * Math.min(1, Math.max(0, (u - 0.14) / 0.28)))) / ROOM,
          bloom: 0.75,
        },
        close: { size: fastShut, alpha: fastShut },
      });
    }
  }

  // ---- 5. Hallway dust motes drifting downward in the corridor light
  // Longest life (1.0 s) divides PERIOD (2.0 s) evenly so loops close seamlessly. Positive gravity for forces-kept.
  if (fx.p.dust > 0) {
    const dustRate = fx.p.dust * fx.intensity;
    const dustSizeOver = pix
      ? keys([0, 0.35], [0.18, 1], [0.74, 0.7], [1, 0])
      : keys([0, 0.3], [0.18, 1], [0.8, 0.72], [1, 0.15]);
    fx.sprites({
      name: 'dust',
      sprite: 'mote',
      rate: dustRate,
      life: [0.5, 1],
      from: { shape: 'box', w: 1.45 * cardScale, h: 1.2 * cardScale, at: [0, -0.15 * cardScale] },
      speed: [0.18, 0.55],
      drag: 1.4,
      gravity: 1.85,
      wobble: calm ? undefined : { amp: 0.08, freq: 1.4 },
      size: [0.055, 0.1],
      sizeOver: dustSizeOver,
      alphaOver: pix ? undefined : fade(0.14, 0.38),
      color: ['core', 'primary', 'secondary'],
      glow: 0.9,
      close: shrinkParticles,
    });
    // Opening dust shake-off when the door shuts.
    fx.sprites({
      name: 'dust',
      loop: false,
      sprite: 'mote',
      count: Math.max(2, Math.round(fx.p.dust * 0.55 * fx.intensity)),
      emit: 0.14,
      life: [0.45, 0.85],
      from: { shape: 'box', w: 1.1 * cardScale, h: 0.7 * cardScale, at: [0, -0.1 * cardScale] },
      speed: [0.35, 0.95],
      drag: 2,
      gravity: 2.1,
      size: [0.055, 0.095],
      sizeOver: dustSizeOver,
      alphaOver: pix ? undefined : fade(0.1, 0.4),
      color: ['core', 'primary', 'secondary'],
      glow: 0.9,
      close: shrinkParticles,
    });
  }

  // ---- 6. Crisp brass-stem clink glints lifting off the knob
  // Longest life (0.5 s) divides PERIOD (2.0 s) evenly. Buoyant negative gravity for forces-kept.
  if (fx.p.glints > 0) {
    const glintRate = fx.p.glints * fx.intensity;
    const glintSizeOver = pix
      ? keys([0, 0.45], [0.18, 1], [0.74, 0.65], [1, 0])
      : keys([0, 0.4], [0.18, 1], [0.78, 0.65], [1, 0.15]);
    fx.sprites({
      name: 'glints',
      sprite: 'spark',
      rate: glintRate,
      life: [0.3, 0.5],
      from: { shape: 'ring', r: 0.24 * cardScale * knobScale, at: [0, knobY] },
      speed: [0.65, 1.5],
      drag: 2.8,
      gravity: -2.1,
      size: [0.045, 0.08],
      aspect: [2, 3.6],
      sizeOver: glintSizeOver,
      alphaOver: pix ? undefined : fade(0.1, 0.36),
      color: ['core', 'accent', 'primary'],
      glow: 1,
      close: shrinkParticles,
    });
  }

  // ---- 7. Warm corridor lamp light, door-shut feel and sounds
  fx.light({
    name: 'light',
    pos: [0, knobY],
    color: 'primary',
    intensity: (u) => (0.65 + 0.2 * Math.cos(u * TAU)) * k,
    radius: 2.6 * cardScale + 0.5,
    close: { alpha: keys([0, 1], [0.72, 0]) },
  });

  if (!calm) {
    fx.feel({ at: 0, shake: 0.04, zoom: 0.01 });
  }

  fx.sound('hit', { at: 0, volume: 0.4, pitch: 0.85 });
  fx.sound('whoosh', { at: 0.06, volume: 0.32, pitch: 1.32 });
  fx.sound('coin', { when: 'stop', volume: 0.28, pitch: 1.48 });
}

export default defineEffect({
  id: 'ambient.door-hanger-sign',
  title: 'Do Not Disturb Door Hanger',
  category: 'ambient',
  kind: 'jolt',
  objects: ['hangerCard', 'brassKnob'],
  source: 'door-hanger-sign/do-not-disturb-hanger-knob-sway',
  use: 'A hotel door hanger hooked over a brass knob swings when the door shuts and settles in shrinking arcs against the wood. Drive sway and settle live with handle.set() and stop it when removed.',
  find: {
    en: [
      'door hanger',
      'do not disturb',
      'knob sway',
      'hanging sign',
      'hotel door',
      'brass knob',
      'pendulum card',
      'corridor sign',
    ],
    zh: ['门挂牌', '请勿打扰', '门把手摇晃', '走廊挂牌', '门牌摆动', '酒店门牌'],
  },
  events: ['ambient.dust', 'ui.target'],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  center: [0, -0.15],
  extent: 1.9,
  // At cardScale 1.45, swayAmplitude 1.05, knobSize 1.55 and tapPulse 1.8, everything stays within 3.2 units.
  extentMax: 3.2,
  elemental: true,
  params: {
    swayAmplitude: {
      default: 0.55,
      min: 0.15,
      max: 1.05,
      about: 'Peak swing angle of the door hanger in radians; the game can also drive this live with handle.set("sway", n).',
    },
    settleSpeed: {
      default: 1.5,
      min: 0.35,
      max: 3.4,
      about: 'How quickly the swinging arcs damp toward stillness: 0.35 swings freely, 3.4 settles quickly; also live via handle.set("settle", n).',
    },
    cardScale: {
      default: 1,
      min: 0.65,
      max: 1.45,
      about: 'Overall scale of the hanging sign card and brass doorknob.',
    },
    knobSize: {
      default: 1,
      min: 0.6,
      max: 1.55,
      about: 'Diameter of the brass doorknob and escutcheon plate relative to the hanger hook.',
    },
    shadowDepth: {
      default: 1,
      min: 0,
      max: 1.8,
      about: 'Strength and offset of the swaying shadow cast onto the door behind the card; 0 for none.',
    },
    tapPulse: {
      default: 1,
      min: 0,
      max: 1.8,
      about: 'Size and strength of the warm tap ring radiating from the brass knob when the door shuts; 0 for none.',
    },
    dust: {
      default: 10,
      min: 0,
      max: 28,
      about: 'Hallway dust motes drifting downward in the corridor light per second; 0 for none.',
    },
    glints: {
      default: 8,
      min: 0,
      max: 24,
      about: 'Tiny brass-rim clink glints lifting off the doorknob stem per second; 0 for none.',
    },
  },
  variants: {
    velvetSuite: {
      about: 'A grand hotel crimson hanger: deep burgundy-and-gold card on a bold brass knob with dramatic slam sway and rich dust motes.',
      colors: ['#d9384a', '#591826', '#ffd25a', '#fff6dc'],
      params: { swayAmplitude: 0.92, cardScale: 1.25, knobSize: 1.35, dust: 22, tapPulse: 1.5 },
    },
    quietBreeze: {
      about: 'A subtle hallway draft: pale sage-and-silver card trembling gently with fast settling, no tap ring and sparse glints.',
      colors: ['#8ae0c8', '#2c5c54', '#d4ffef', '#ffffff'],
      speed: 0.8,
      params: { swayAmplitude: 0.25, settleSpeed: 2.8, tapPulse: 0, glints: 4, dust: 6 },
    },
    midnightHall: {
      about: 'A dim nocturnal corridor: deep sapphire-violet hanger swinging slowly with a strong offset shadow and luminous cyan glints.',
      colors: ['#5c7dff', '#1e245c', '#54f0ff', '#eef4ff'],
      speed: 0.75,
      params: { swayAmplitude: 0.72, settleSpeed: 0.55, shadowDepth: 1.7, glints: 20, dust: 16 },
    },
    compactTag: {
      about: 'A crisp small key-tag hanger: compact size, no wall shadow or dust motes, snapping quickly to rest.',
      speed: 1.25,
      params: { cardScale: 0.72, settleSpeed: 3, shadowDepth: 0, dust: 0, glints: 6 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
