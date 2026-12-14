import { clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { timerArc, timerDot, timerTrack } from '../../shapes/timer-ring.ts';

type Params = 'radius' | 'warning' | 'thickness' | 'ticks' | 'headSize' | 'pulse' | 'sparks' | 'burst';

// Two seconds: a whole number of frames in every stepped theme (30 at 15 fps toon, 24 at 12 fps pixel) AND
// four exact whole cycles of the 2 Hz warning pulse, so the loop has zero stutter and zero boundary seam.
const PERIOD = 2;
// Radius of the ring inside its shape quad: leaves ample room for outer clock ticks and soft glow without clipping.
const RING = 0.72;
// Opening snap duration: the standing layers take over cleanly right as the grow-in settles.
const OPEN = 0.2;
// Expiration release duration after stop().
const RELEASE = 0.45;
// Rings that expand past R during the opening or expiration flash get a larger quad so soft glow never clips.
const ROOM = 1.3;

/** Shared builder for full and reduced-motion versions; `calm` keeps the drain and warning colour without rapid pulsing or shake. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const k = Math.sqrt(fx.intensity);
  const quad = R / RING;
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const solid = flat ? 1 : 0;

  const warnShare = fx.p.warning;
  const ticks = Math.round(fx.p.ticks);
  // Active arc is noticeably bolder than the slim background dial rail so the remaining share reads at a glance
  // in every theme (including flat toon and pixel) and at small icon sizes.
  const arcWidth = 0.108 * fx.p.thickness * (0.78 + 0.22 * chunk);
  const trackWidth = 0.056 * fx.p.thickness * (0.78 + 0.22 * chunk);
  const tickLen = 0.14 * (0.85 + 0.15 * chunk);
  const tickW = 0.052 * (0.85 + 0.15 * chunk);
  // Larger quad for timerDot (its radius inside the quad is 0.32) so warning pulses and glow never clip the quad edge.
  const dotQuad = R * (0.34 + 0.05 * chunk) * fx.p.headSize;
  const pulseStrength = calm ? 0 : fx.p.pulse;

  // Live remaining share from input('left', -1): 1 down to 0. When a game has not fed 'left' yet (such as in a
  // preview or contact sheet), smoothly drains clockwise from 1 to 0 over each 2 s period so the full countdown
  // and final warning pulse are immediately readable.
  const leftAt = (u: number): number => {
    const live = fx.input('left', -1);
    if (live >= 0) return clamp01(live);
    return clamp01(1 - u);
  };
  // Smooth shift into the warning state once remaining share drops into the warning threshold.
  const warnAt = (u: number): number => {
    const left = leftAt(u);
    if (left <= 0.001) return 0;
    const edge = Math.min(0.035, warnShare * 0.35);
    return clamp01((warnShare + edge - left) / Math.max(edge, 1e-4));
  };
  // Twice-a-second urgency pulse (2 Hz = 4 whole cycles across the 2 s period, 0 at both loop ends).
  const pulseAt = (u: number): number => {
    const w = warnAt(u);
    if (w <= 0 || pulseStrength <= 0) return 0;
    const wave = 0.5 - 0.5 * Math.cos(u * 4 * TAU);
    return w * wave * pulseStrength * 0.65;
  };
  // Clockwise position of the moving draining tip starting from 12 o'clock (0, R).
  const headPos = (u: number): readonly [number, number] => {
    const theta = (1 - leftAt(u)) * TAU;
    return [R * Math.sin(theta), R * Math.cos(theta)];
  };
  const headVis = (u: number): number => {
    const left = leftAt(u);
    return left <= 0.002 ? 0 : Math.min(1, left / 0.02);
  };

  // Close curves for standing parts on stop(): hold the ring on its true radius R (expanding slightly with the flash)
  // while thinning width and ticks cleanly to zero in the first quarter of the release, then drop quad size unseen.
  const closeTrack = {
    size: keys([0, 1], [0.24, 1.05], [0.34, 0]),
    p: { width: keys([0, 1], [0.22, 0]), tickLen: keys([0, 1], [0.2, 0]), tickW: keys([0, 1], [0.2, 0]) },
  };
  const closeArc = {
    size: keys([0, 1], [0.24, 1.06], [0.34, 0]),
    p: { width: keys([0, 1], [0.2, 0]) },
  };
  const closeHead = {
    size: keys([0, 1], [0.08, 1.2], [0.22, 0]),
  };
  const closeParticles = { size: keys([0, 1], [0.25, 0]) };
  const particleSize = flat ? keys([0, 0.5], [0.16, 1], [0.7, 0.8], [1, 0]) : keys([0, 0.3], [0.18, 1], [0.75, 0.7], [1, 0.2]);
  const particleAlpha = flat ? undefined : fade(0.12, 0.35);

  // ---- Opening (0..OPEN): the dial snaps cleanly around the icon/character at full share (or live input),
  // handing off seamlessly to the standing layers at OPEN where u = 0 (left = 1).
  const grow = (u: number): number => 0.45 + 0.55 * ease.outBack(u);
  const openLeft = (): number => {
    const live = fx.input('left', -1);
    return live >= 0 ? clamp01(live) : 1;
  };
  const openHeadPos = (u: number): readonly [number, number] => {
    const theta = (1 - openLeft()) * TAU;
    const rad = R * grow(u);
    return [rad * Math.sin(theta), rad * Math.cos(theta)];
  };

  fx.shape(timerTrack, {
    name: 'track', loop: false, dur: OPEN, size: (u) => quad * grow(u), color: 'secondary', color2: 'accent', color3: 'primary',
    glow: flat ? 0 : 0.34,
    p: { radius: RING, width: trackWidth, ticks, tickLen, tickW, fill: 0.64, solid },
    close: closeTrack,
  });
  fx.shape(timerArc, {
    name: 'arc', loop: false, dur: OPEN, size: (u) => quad * grow(u), color: 'primary', color2: 'bad', color3: 'core',
    glow: flat ? 0.15 : 0.85,
    p: { radius: RING, width: arcWidth, left: openLeft, warn: 0, pulse: 0, bloom: 1, solid },
    close: closeArc,
  });
  fx.shape(timerDot, {
    name: 'head', loop: false, dur: OPEN, pos: openHeadPos, size: (u) => dotQuad * ease.outCubic(u),
    color: 'accent', color2: 'core', color3: 'bad', glow: flat ? 0.2 : 1,
    p: { radius: 0.32, warn: 0, pulse: 0, solid },
    close: closeHead,
  });
  if (flat) {
    fx.shape(solidRing, {
      name: 'flash', loop: false, dur: 0.2, size: quad * ROOM, color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp((RING * 0.55) / ROOM, (RING * 1.1) / ROOM, ease.outCubic), width: ramp(0.09, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'flash', loop: false, dur: 0.2, size: quad * ROOM, color: 'primary', color2: 'core', glow: 0.9,
      alpha: fall(0.2, ease.out),
      p: { radius: ramp((RING * 0.55) / ROOM, (RING * 1.1) / ROOM, ease.outCubic), width: ramp(0.1, 0.02, ease.outCubic) },
    });
  }

  // ---- Standing (at: OPEN): the dial track, live clockwise-draining arc, bright moving head dot, and delicate sparks.
  fx.shape(timerTrack, {
    name: 'track', at: OPEN, size: quad, color: 'secondary', color2: 'accent', color3: 'primary',
    glow: flat ? 0 : 0.34,
    p: { radius: RING, width: trackWidth, ticks, tickLen, tickW, fill: 0.64, solid },
    close: closeTrack,
  });
  fx.shape(timerArc, {
    name: 'arc', at: OPEN, size: quad, color: 'primary', color2: 'bad', color3: 'core',
    glow: flat ? 0.15 : 0.85,
    p: { radius: RING, width: arcWidth, left: leftAt, warn: warnAt, pulse: pulseAt, bloom: 1, solid },
    close: closeArc,
  });
  fx.shape(timerDot, {
    name: 'head', at: OPEN, pos: headPos, size: (u) => dotQuad * headVis(u),
    color: 'accent', color2: 'core', color3: 'bad', glow: flat ? 0.2 : 1,
    p: { radius: 0.32, warn: warnAt, pulse: pulseAt, solid },
    close: closeHead,
  });

  // Delicate sparks shedding off the timer ring with real upward buoyancy (negative gravity so gravity: 0 and wind work).
  // Longest life 0.5 s divides PERIOD (2 s) cleanly so the stream repeats with zero seam.
  fx.sprites({
    name: 'sparks', sprite: 'spark', rate: fx.p.sparks * fx.intensity, life: [0.3, 0.5],
    from: { shape: 'ring', r: R }, speed: calm ? [0.15, 0.38] : [0.3, 0.8], gravity: -0.85, drag: 2.5,
    size: [0.05, 0.08], aspect: [1.4, 2.2], sizeOver: particleSize, alphaOver: particleAlpha,
    color: 'accent', glow: 0.9, close: closeParticles,
  });

  fx.light({
    name: 'light', color: 'primary', radius: R * 3.2,
    intensity: (u) => 0.65 + 0.5 * pulseAt(u),
    close: { alpha: keys([0, 1], [0.4, 0]) },
  });

  // ---- Ending (when: 'stop'): at zero the timer flashes once cleanly ON the ring (leaving the centre icon clear)
  // and breaks into a crisp scatter of glowing motes.
  if (flat) {
    fx.shape(solidRing, {
      name: 'flash', when: 'stop', dur: 0.17, size: quad * ROOM, color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp((RING * 0.98) / ROOM, (RING * 1.18) / ROOM, ease.outCubic), width: ramp(0.11, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'flash', when: 'stop', dur: 0.17, size: quad * ROOM, color: 'primary', color2: 'core', glow: 1,
      alpha: keys([0, 0.95], [0.25, 1], [1, 0]),
      p: { radius: ramp((RING * 0.96) / ROOM, (RING * 1.2) / ROOM, ease.outCubic), width: ramp(0.11, 0.02, ease.outCubic) },
    });
  }

  // The expiration break: motes scattering outward off the ring and gently falling with real gravity.
  // Keep sizes scaled gently on flat themes (where chunk enlarges small marks) so toon/pixel match neon's crisp beads.
  const moteScale = flat ? 0.72 : 1;
  fx.sprites({
    name: 'motes', when: 'stop', at: 0.02, sprite: 'mote', count: fx.p.burst * k, emit: 0.04, life: [0.16, 0.26],
    from: { shape: 'ring', r: R }, speed: calm ? [0.7, 1.4] : [1.3, 2.6], drag: 3.8, gravity: 1.6,
    size: [0.075 * moteScale, 0.115 * moteScale], sizeOver: keys([0, 0.9], [0.2, 1], [0.72, 0.8], [1, 0]),
    alphaOver: particleAlpha, color: ['core', 'secondary', 'primary'], glow: 0.95,
  });
  fx.light({
    name: 'light', when: 'stop', dur: 0.22, color: 'core',
    intensity: keys([0, 1.4], [0.25, 1.1], [1, 0]), radius: R * 3.5,
  });

  fx.sound('sparkle', { volume: 0.55, pitch: 1.1 });
  fx.sound('pop', { when: 'stop', volume: 0.72, pitch: 0.95 });
  if (!calm) {
    fx.feel({ zoom: 0.01 });
    fx.feel({ when: 'stop', shake: 0.06 });
  }
}

export default defineEffect({
  id: 'buff.timer-ring',
  title: 'Buff timer',
  category: 'buff',
  use: 'Shows how long a buff has left around an icon or character: empties clockwise with input left (1 to 0), turns red and pulses twice a second in the warning share, then flashes and breaks into motes on stop.',
  find: {
    en: ['buff timer', 'timer ring', 'countdown ring', 'duration ring', 'radial timer', 'buff clock', 'drain ring', 'expiring buff'],
    zh: ['增益计时', '倒计时环', '增益光环', '持续时间', '环形计时器', '状态倒计时'],
  },
  events: ['buff.attack', 'buff.speed', 'buff.luck'],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  extent: 1.7,
  extentMax: 3.4,
  elemental: true,
  params: {
    radius: { default: 1, min: 0.5, max: 2.2, about: 'Radius of the timer ring in units; 1 fits neatly round a buff icon or character.' },
    warning: { default: 0.2, min: 0.05, max: 0.5, about: 'Remaining share at which the ring shifts to the warning colour and pulses twice a second.' },
    thickness: { default: 1, min: 0.5, max: 2, about: 'Thickness of the draining arc and its dial track, as a share of the usual width.' },
    ticks: { default: 4, min: 0, max: 12, about: 'Radial clock tick marks around the dial; 0 leaves a plain ring. Rounded to a whole number.' },
    headSize: { default: 1, min: 0.5, max: 2, about: 'Size of the bright dot riding the draining tip of the arc.' },
    pulse: { default: 1, min: 0, max: 2, about: 'Strength of the twice-a-second warning pulse in the final share; 0 holds the warning ring steady.' },
    sparks: { default: 8, min: 0, max: 24, about: 'Delicate sparks drifting off the ring per second while active; 0 for none.' },
    burst: { default: 14, min: 0, max: 32, about: 'Motes the ring breaks into when the timer hits zero and stops; 0 for none.' },
  },
  variants: {
    urgent: {
      about: 'A high-alert crimson countdown with an early half-ring warning, bold band and strong pulse.',
      colors: ['#ff5a36', '#7a1c2e', '#ffd447'],
      params: { warning: 0.45, thickness: 1.5, pulse: 1.8, headSize: 1.5 },
    },
    minimal: {
      about: 'A clean HUD icon ring with a fine band, no clock ticks and no drifting sparks.',
      params: { thickness: 0.6, ticks: 0, sparks: 0, burst: 8 },
      parts: { sparks: { off: true } },
      volume: 0.5,
    },
    arcane: {
      about: 'A mystical violet-and-gold twelve-tick dial with lively star sparks and a bold glowing bead.',
      colors: ['#b86bff', '#3b2478', '#ffe169'],
      shapes: { spark: 'star', mote: 'diamond' },
      params: { ticks: 12, headSize: 1.6, sparks: 20, burst: 24 },
    },
    compact: {
      about: 'A tight, crisp ring sized for small status badges and overhead buff markers.',
      params: { radius: 0.6, thickness: 1.2, headSize: 1.2, ticks: 4 },
      volume: 0.6,
    },
    boss: {
      about: 'A wide, heavy ground timer with twelve dial marks and a rich shatter when the buff expires.',
      colors: ['#38e8ff', '#1c4f9c', '#ff9f1c'],
      params: { radius: 2, thickness: 1.7, ticks: 12, burst: 30, sparks: 18 },
      shake: 1.5,
      pitch: 0.85,
    },
  },
  source: 'buffs/drain-ring-clock',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
