import { defineEffect, ease, fade, fall, keys, pulse, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { heartbeatPulse, spikeCrown, spikeRing, upChevron } from '../../shapes/attack-up.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'radius' | 'pulse' | 'spikes' | 'spikeHeight' | 'beats' | 'sparks' | 'chevrons' | 'rise';

const UP = Math.PI / 2;
// Two seconds: 30 frames at 15 fps (toon) and 24 frames at 12 fps (pixel). With 3 beats per period each heartbeat
// lands every 2/3 s (0.667 s): 10 frames in toon, 8 in pixel, so stepped themes loop cleanly without stutter.
const PERIOD = 2;
const OPEN = 0.25;
const RELEASE = 0.45;
const ROOM = 1.2;

/**
 * Standing spiky ring close: flares outward once when stopped, then shrinks shut before the release ends so flat
 * themes leave no faint ghost.
 */
const ringCloseSize = keys([0, 1], [0.22, 1.12], [0.50, 0.72], [0.72, 0]);
const ringCloseFlare = keys([0, 1], [0.22, 1.5], [0.56, 0.9], [0.72, 0]);
const crownCloseFlare = keys([0, 1], [0.22, 1.55], [0.48, 0.85], [0.70, 0]);
const crownCloseHeight = keys([0, 1], [0.22, 1.15], [0.52, 0.52], [0.72, 0]);
const shrinkFast = { size: keys([0, 1], [0.28, 0]) };

/** Smoothly maps a sub-window [a, b] of the 2 s period to 0..1; outside returns -1. */
function windowU(u: number, a: number, b: number): number {
  return u >= a && u <= b ? (u - a) / (b - a) : -1;
}

/** Both normal and reduced-motion versions share one builder. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const k = Math.sqrt(fx.intensity);
  const rise = fx.p.rise;
  const pulseStr = calm ? fx.p.pulse * 0.55 : fx.p.pulse;
  const beats = calm ? 1 : Math.max(1, Math.round(fx.p.beats));
  const beatDur = PERIOD / beats;
  const spikes = Math.round(fx.p.spikes);
  const spikeH = fx.p.spikeHeight;
  const chunk = fx.look.chunk;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const phase = fx.rand.next();
  const sideSign = fx.rand.sign();

  const ringQuad = 1.35 * R;
  const ringSpec = {
    radius: 0.62,
    width: 0.078 * Math.sqrt(chunk),
    spikes,
    spikeLen: 0.2 * Math.min(1.45, 0.62 + 0.38 * spikeH),
    beats,
    pulse: pulseStr,
    flicker: calm ? 0.2 : 1,
    flare: 1,
    phase,
    solid: flat ? 1 : 0,
  };

  const crownH = 0.56 * spikeH + 0.18;
  const crownSpec = {
    spikes: Math.max(4, Math.round(spikes * 0.6)),
    height: Math.min(1.3, 0.72 + 0.28 * spikeH),
    thick: flat ? 1.15 : 1,
    beats,
    pulse: pulseStr,
    flicker: calm ? 0.15 : 1,
    flare: 1,
    phase,
    solid: flat ? 1 : 0,
  };

  const pulseSpec = {
    beats,
    strength: pulseStr,
    echo: calm ? 0 : 1,
    solid: flat ? 1 : 0,
  };

  // ---- Opening: the spiky floor ring snaps open, spikes shoot up, and a crisp burst of sparks lifts off the feet.
  const introGrow = (u: number): number => 0.25 + 0.75 * ease.outBack(u);
  fx.shape(spikeRing, {
    name: 'ring', loop: false, space: 'ground', dur: OPEN, size: (u) => ringQuad * introGrow(u),
    color: 'primary', color2: 'core', color3: 'secondary', glow: 0.75,
    p: { ...ringSpec, flicker: 0, spikeLen: ramp(0.05, ringSpec.spikeLen, ease.outBack) },
    close: { size: ringCloseSize, p: { flare: ringCloseFlare } },
  });
  fx.shape(spikeCrown, {
    name: 'spikes', loop: false, dur: OPEN, pos: [0, crownH * 0.52], size: [(u) => R * 1.05 * introGrow(u), crownH],
    color: 'primary', color2: 'core', color3: 'secondary', glow: 0.8,
    p: { ...crownSpec, flicker: 0, height: ramp(0.05, crownSpec.height, ease.outBack) },
    close: { p: { flare: crownCloseFlare, height: crownCloseHeight } },
  });
  if (flat) {
    fx.shape(solidRing, {
      name: 'ring', loop: false, space: 'ground', dur: 0.28, size: ringQuad * ROOM,
      color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp(0.28 / ROOM, 0.88 / ROOM, ease.outCubic), width: ramp(0.13 / ROOM, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'ring', loop: false, space: 'ground', dur: 0.3, size: ringQuad * ROOM,
      color: 'primary', color2: 'core', glow: 0.9, alpha: fall(0.2, ease.out),
      p: { radius: ramp(0.24 / ROOM, 0.9 / ROOM, ease.outCubic), width: ramp(0.14 / ROOM, 0.03 / ROOM, ease.out) },
    });
  }
  fx.sprites({
    name: 'sparks', loop: false, sprite: 'spark', count: (fx.p.sparks + 3) * k, emit: 0.08, life: [0.22, 0.4],
    from: { shape: 'ring', r: R * 0.88 }, dir: UP, spread: 0.5, speed: [1.4 * rise, 2.5 * rise],
    gravity: -3.2 * rise, drag: 1.5, size: [0.055, 0.085], aspect: [2.4, 4], rot: 'velocity',
    sizeOver: keys([0, 0.3], [0.15, 1], [0.75, 0.7], [1, 0]), alphaOver: fade(0.08, 0.25),
    color: ['core', 'primary', 'secondary'], glow: 1, close: shrinkFast,
  });

  // ---- Standing: the toothed floor ring, upward-flickering spikes, rhythmic heartbeat pulse, shoulder chevrons, sparks.
  fx.shape(spikeRing, {
    name: 'ring', at: OPEN, space: 'ground', size: ringQuad,
    color: 'primary', color2: 'core', color3: 'secondary', glow: 0.75,
    p: ringSpec,
    close: { size: ringCloseSize, p: { flare: ringCloseFlare } },
  });
  fx.shape(spikeCrown, {
    name: 'spikes', at: OPEN, pos: [0, crownH * 0.52], size: [R * 1.05, crownH],
    color: 'primary', color2: 'core', color3: 'secondary', glow: 0.8,
    p: crownSpec,
    close: { p: { flare: crownCloseFlare, height: crownCloseHeight } },
  });

  // Soft-theme ambient energy lift behind the heartbeat pulse.
  if (soft) {
    const beatBreath = pulse(beats);
    fx.shape(glow, {
      name: 'pulse', at: OPEN, pos: [0, 0.82 * rise], size: [0.85 * R, 1.05 * rise],
      color: 'primary', color2: 'core', glow: 0.9,
      alpha: (u) => (0.1 + 0.14 * Math.min(1.5, pulseStr) * beatBreath(u)),
      p: { power: 2.2 },
      close: { alpha: fall(0, ease.out), size: keys([0, 1], [0.35, 0.6]) },
    });
  }

  // Rhythmic heartbeat pulse sweeping upward from feet to shoulders every 2 / beats seconds (0.667 s at 3 beats).
  fx.shape(heartbeatPulse, {
    name: 'pulse', at: OPEN, pos: [0, 0.92 * rise], size: [R * 0.98, 1.05 * rise],
    color: 'primary', color2: 'core', color3: 'secondary', glow: 0.95,
    p: pulseSpec,
    close: { size: keys([0, 1], [0.28, 0]), p: { strength: keys([0, 1], [0.25, 0]) } },
  });

  // Sharp sparks shed upward on each heartbeat pulse. Real negative gravity drives their rise so Styling.gravity & wind work.
  fx.sprites({
    name: 'sparks', at: OPEN + 0.04, dur: beatDur, sprite: 'spark', count: fx.p.sparks * k, emit: 0.14,
    life: [0.24, Math.min(0.42, beatDur * 0.82)],
    from: { shape: 'box', w: 1.2 * R, h: 0.42 * rise, at: [0, 0.45 * rise] },
    dir: UP, spread: 0.42, speed: [0.9 * rise, 1.7 * rise], gravity: -4.2 * rise, drag: 0.6,
    size: [0.055, 0.085], aspect: [2.5, 4.2], rot: 'velocity',
    sizeOver: keys([0, 0.25], [0.15, 1], [0.75, 0.72], [1, 0]), alphaOver: fade(0.08, 0.25),
    color: ['core', 'primary', 'secondary'], glow: 1, close: shrinkFast,
  });

  // Small upward chevrons rising past the shoulders now and then (4 staggered slots across the 2 s period).
  const chevSize = 0.36 * fx.p.chevrons * (1 + 0.14 * (chunk - 1));
  const chevSlots: readonly { x: number; y0: number; y1: number; a: number; b: number }[] = [
    { x: -0.78 * R * sideSign, y0: 0.68 * rise, y1: 1.62 * rise, a: 0.0, b: 0.36 },
    { x: 0.80 * R * sideSign, y0: 0.74 * rise, y1: 1.68 * rise, a: 0.25, b: 0.61 },
    { x: -0.66 * R * sideSign, y0: 0.78 * rise, y1: 1.72 * rise, a: 0.50, b: 0.86 },
    { x: 0.68 * R * sideSign, y0: 0.70 * rise, y1: 1.64 * rise, a: 0.72, b: 1.0 },
  ];
  const chevScale = keys([0, 0], [0.16, 1.12], [0.28, 1], [0.76, 0.92], [1, 0]);
  for (const slot of chevSlots) {
    fx.shape(upChevron, {
      name: 'chevrons', at: OPEN,
      pos: (u) => {
        const w = windowU(u, slot.a, slot.b);
        return [slot.x, slot.y0 + (slot.y1 - slot.y0) * ease.out(w < 0 ? 0 : w)];
      },
      size: (u) => {
        const w = windowU(u, slot.a, slot.b);
        return w < 0 ? 0 : chevSize * chevScale(w);
      },
      color: 'primary', color2: 'core', color3: 'secondary', glow: 0.85,
      p: { thick: flat ? 0.40 : 0.36, width: 0.54, solid: flat ? 1 : 0 },
      close: shrinkFast,
    });
  }

  // Pulsing point light synced to the heartbeat.
  const lightBeat = pulse(beats);
  fx.light({
    name: 'light', pos: [0, 0.7 * rise], color: 'primary',
    intensity: (u) => 0.6 + 0.55 * Math.min(1.6, pulseStr) * lightBeat(u),
    radius: 2.6 * R + 1,
    close: { alpha: keys([0, 1], [0.22, 1.5], [0.72, 0]) },
  });

  // ---- Ending (when: 'stop'): spikes flare once and sink (via close above), shedding one crisp flare ring & spark pop.
  if (flat) {
    fx.shape(solidRing, {
      name: 'ring', when: 'stop', space: 'ground', dur: 0.24, size: ringQuad * ROOM,
      color: 'core', color2: 'primary', glow: 0,
      p: { radius: ramp(0.62 / ROOM, 0.96 / ROOM, ease.outCubic), width: ramp(0.14 / ROOM, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'ring', when: 'stop', space: 'ground', dur: 0.24, size: ringQuad * ROOM,
      color: 'core', color2: 'primary', glow: 1, alpha: keys([0, 0.85], [0.25, 0.9], [1, 0]),
      p: { radius: ramp(0.62 / ROOM, 0.96 / ROOM, ease.outCubic), width: ramp(0.12 / ROOM, 0.02 / ROOM, ease.out) },
    });
  }
  fx.sprites({
    name: 'sparks', when: 'stop', at: 0.02, sprite: 'spark', count: (fx.p.sparks + 2) * k, emit: 0.08,
    life: [0.18, 0.28], from: { shape: 'ring', r: R * 0.92 },
    dir: UP, spread: 0.45, speed: [1.6 * rise, 2.8 * rise], gravity: -3.2 * rise, drag: 1.2,
    size: [0.055, 0.085], aspect: [2.4, 4], rot: 'velocity',
    sizeOver: keys([0, 1], [0.65, 0.8], [1, 0]), alphaOver: fade(0.05, 0),
    color: ['core', 'primary', 'secondary'], glow: 1,
  });

  // ---- Sound & camera feel
  fx.sound('charge', { volume: 0.75, pitch: 1.1 });
  fx.sound('rise', { at: 0.08, volume: 0.5, pitch: 1.15 });
  fx.sound('whoosh', { when: 'stop', volume: 0.55, pitch: 0.85 });
  if (!calm) {
    fx.feel({ shake: 0.06, zoom: 0.02 });
    fx.feel({ when: 'stop', shake: 0.05 });
  }
}

export default defineEffect({
  id: 'buff.attack-up',
  title: 'Attack up',
  category: 'buff',
  use: 'A character has raised attack power while a buff lasts. Play it at their feet and stop it when the buff expires.',
  find: {
    en: ['attack up', 'attack buff', 'damage up', 'power buff', 'strength buff', 'offense up', 'might', 'berserk', 'atk up'],
    zh: ['攻击提升', '攻击增益', '加攻', '伤害提升', '力量强化', '狂暴增益'],
  },
  events: ['buff.attack'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.0,
  center: [0, 0.5],
  extentMax: 3.7,
  elemental: true,
  params: {
    radius: { default: 1.0, min: 0.55, max: 1.9, about: 'Radius of the spiky ring at the feet, in units; 1 suits a character one unit wide.' },
    pulse: { default: 1.0, min: 0.3, max: 2.0, about: 'Strength and thickness of the heartbeat pulse running up through the body.' },
    spikes: { default: 10, min: 5, max: 16, about: 'Number of sharp spikes around the floor ring; rounded to a whole number.' },
    spikeHeight: { default: 1.0, min: 0.4, max: 2.0, about: 'Height of the flickering floor spikes, as a share of the usual height.' },
    beats: {
      default: 3, min: 1, max: 4,
      about: 'Heartbeat pulses per 2 s cycle; 3 pulses every 0.67 s. Rounded to a whole number so loops stay seamless.',
    },
    sparks: { default: 7, min: 2, max: 18, about: 'Sharp sparks shed upward on each heartbeat pulse.' },
    chevrons: { default: 1.0, min: 0.4, max: 1.8, about: 'Size of the small upward chevrons rising past the shoulders.' },
    rise: { default: 1.0, min: 0.6, max: 1.5, about: 'How high the heartbeat pulse, sparks and chevrons climb through the body.' },
  },
  variants: {
    berserk: {
      about: 'A fierce crimson rage: tall dense spikes, rapid heavy heartbeats and a shower of upward sparks.',
      colors: ['#ff3b30', '#a80018', '#ffcf5c'],
      params: { pulse: 1.7, beats: 4, spikeHeight: 1.6, spikes: 14, sparks: 15 },
      shake: 1.5, pitch: 0.9,
    },
    focus: {
      about: 'A sharp golden precision buff: slower steady pulses, bold chevrons and no flickering floor spikes.',
      colors: ['#ffd23f', '#e07a00', '#fff7cc'],
      params: { beats: 2, pulse: 0.85, chevrons: 1.55, sparks: 5 },
      parts: { spikes: { off: true } },
      speed: 0.85,
    },
    mini: {
      about: 'A compact attack boost for small units or summons: tighter ring, shorter climb and lighter sparks.',
      params: { radius: 0.6, rise: 0.65, spikeHeight: 0.65, chevrons: 0.7, sparks: 3 },
      volume: 0.7, shake: 0.5,
    },
    overcharge: {
      about: 'A high-voltage violet surge: wide spiked ring, towering pulse climb and oversized shoulder chevrons.',
      colors: ['#b54dff', '#5814b8', '#7ef2ff'],
      params: { radius: 1.55, pulse: 1.8, rise: 1.4, spikeHeight: 1.5, chevrons: 1.4, sparks: 14 },
      pitch: 1.15,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
