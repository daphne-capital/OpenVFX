import { clamp01, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import {
  tapeMeasureBlade,
  tapeMeasureCase,
  tapeMeasureSpool,
  tapeRimGlint,
} from '../../shapes/tech-tape-measure-snap-back.ts';

type Params = 'reelRadius' | 'spinSpeed' | 'dragAmount' | 'bladeLength' | 'tickDensity' | 'lampGlow' | 'sparks' | 'dust';

const UP = Math.PI / 2;
// Two seconds: exact whole drawings in both stepped themes (30 at 15 fps toon, 24 at 12 fps pixel).
const PERIOD = 2;
const OPEN = 0.25;
const RELEASE = 0.6;
// Snap-back retraction finishes at SNAP share of release, then the case closes cleanly by GONE (before release ends).
const SNAP = 0.40;
const GONE = 0.84;

/** Case & spool close scale over release: brief click recoil when the hook hits home, then clean shrink to zero. */
function caseClose(flat: boolean): (e: number) => number {
  return (e) => {
    if (e < SNAP) return 1 + 0.04 * Math.sin((e / SNAP) * Math.PI);
    if (e < SNAP + 0.10) return 1 + 0.07 * ease.out((e - SNAP) / 0.10);
    const x = clamp01((e - SNAP - 0.10) / (GONE - SNAP - 0.10));
    const s = 1.07 * (1 - ease.in(x));
    return flat && s < 0.24 ? 0 : s;
  };
}

/** Shared builder for standard and reduced-motion plays so parts, timings and sounds stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.reelRadius;
  const turns = calm ? 0 : Math.round(fx.p.spinSpeed);
  const drag = fx.p.dragAmount;
  const bladeLen = fx.p.bladeLength;
  const ticks = fx.p.tickDensity;
  const lamp = fx.p.lampGlow;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Place the tape case slightly left of origin so the case + extended blade balance cleanly around center.
  const caseX = -0.35 * R;
  const casePos: readonly [number, number] = [caseX, 0];
  const caseQuad = R / 0.78;
  // Mouth of the tape case sits at the lower-right collar of the case.
  const mouthX = caseX + R * 0.88;
  const mouthY = -R * 0.52;
  // Blade quad spans from mouthX rightward by bladeLen (with slight left overlap inside the mouth).
  const bladeHalfW = bladeLen * 0.56;
  const bladeHalfH = R * 0.58;
  const bladeCenterX = mouthX + bladeHalfW * 0.82;
  const bladePos: readonly [number, number] = [bladeCenterX, mouthY];
  const bladeH = clamp01(0.32 + 0.08 * (R / 1.5));
  const closeCurve = caseClose(flat);

  const phase = fx.rand.next();
  const grip = 0.09 + 0.09 * drag;
  const wellR = 0.48;
  const spoolQuad = caseQuad * (wellR / 0.78) * 1.02;

  // Periodic ticking click pulse synced to whole spool revolutions (1+ gentle bench-lamp pulse even if spinSpeed is 0).
  const tickCount = Math.max(1, Math.abs(turns));
  const tickPulse = (u: number): number => {
    const ph = (u * tickCount) % 1;
    // Sharp metallic glint click rising fast at each turn boundary and decaying softly.
    const click = ph < 0.14 ? ease.out(ph / 0.14) : Math.pow(1 - (ph - 0.14) / 0.86, 2.2);
    return (0.28 + 0.72 * click) * (0.65 + 0.55 * drag) * Math.min(1.35, lamp);
  };

  // Seamless hand-off from opening intro (dur: OPEN) into the standing loop (at: OPEN).
  const introTurn = (u: number): number => turns * (u - 1) * (OPEN / PERIOD) - (calm ? 0 : 0.18 * (1 - u) ** 2);
  const introScale = (u: number): number => 0.25 + 0.75 * ease.outBack(u);
  const introAlpha = flat ? 1 : fade(0.15, 0);

  // Standing spool spin-up as the blade whips home on stop().
  const snapSpin = (e: number): number =>
    1 + (turns === 0 ? 1.6 : turns * 1.25) * (RELEASE / PERIOD) * ease.in(clamp01(e / SNAP));

  // Blade scroll cycles per period (whole multiple so tick marks wrap seamlessly at U = 0 and U = 1).
  const scrollCycles = turns === 0 ? 0 : turns * 2;
  const bladeCloseLen = (e: number): number => 1 - ease.inCubic(clamp01(e / SNAP));
  const bladeCloseRetract = (e: number): number => 1 + 4.5 * ease.in(clamp01(e / SNAP));

  // ---- OPENING (loop: false, dur: OPEN): blade extends smoothly straight out of the growing case mouth (no gap).
  fx.shape(tapeMeasureBlade, {
    name: 'blade',
    loop: false,
    dur: OPEN,
    pos: (u) => {
      const s = introScale(u);
      return [caseX + (R * 0.88 + bladeHalfW * 0.82) * s, mouthY * s];
    },
    size: [(u) => bladeHalfW * introScale(u), (u) => bladeHalfH * introScale(u)],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: soft ? 0.14 : 0,
    alpha: introAlpha,
    p: {
      length: (u) => 0.15 + 0.85 * ease.outCubic(u),
      height: bladeH,
      scroll: 0,
      ticks,
      flutter: calm ? 0.08 : drag * 0.8,
      retract: 0,
    },
  });
  fx.shape(tapeMeasureCase, {
    name: 'case',
    loop: false,
    dur: OPEN,
    pos: casePos,
    size: (u) => caseQuad * introScale(u),
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.10 : 0,
    alpha: introAlpha,
    p: { size: 0.78, grip, well: wellR, lamp },
  });
  fx.shape(tapeMeasureSpool, {
    name: 'spool',
    loop: false,
    dur: OPEN,
    pos: casePos,
    size: (u) => spoolQuad * introScale(u),
    color: 'accent',
    color2: 'secondary',
    color3: 'core',
    glow: soft ? 0.25 : 0,
    alpha: introAlpha,
    p: { radius: 0.78, spin: 0, turn: introTurn, phase, drag: calm ? 0 : drag, spokes: 5 },
  });

  // ---- STANDING LOOP (at: OPEN, period: 2 s): case rests on plank, spool turns slowly with ticking drag,
  // marked steel blade drifts back into the mouth, and bench-lamp light catches the metal rim on every turn.
  fx.shape(tapeMeasureBlade, {
    name: 'blade',
    at: OPEN,
    pos: bladePos,
    size: [bladeHalfW, bladeHalfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: soft ? 0.14 : 0,
    p: {
      length: 1,
      height: bladeH,
      scroll: scrollCycles,
      ticks,
      flutter: calm ? 0.05 : drag,
      retract: 1,
    },
    close: {
      p: { length: bladeCloseLen, retract: bladeCloseRetract },
      size: (e) => (e > SNAP + 0.04 ? 0 : 1),
    },
  });

  fx.shape(tapeMeasureCase, {
    name: 'case',
    at: OPEN,
    pos: casePos,
    size: caseQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.10 : 0,
    p: { size: 0.78, grip, well: wellR, lamp },
    close: { size: closeCurve },
  });

  fx.shape(tapeMeasureSpool, {
    name: 'spool',
    at: OPEN,
    pos: casePos,
    size: spoolQuad,
    color: 'accent',
    color2: 'secondary',
    color3: 'core',
    glow: soft ? 0.28 : 0,
    p: { radius: 0.78, spin: turns, turn: 1, phase, drag: calm ? 0 : drag, spokes: 5 },
    close: { size: closeCurve, p: { turn: snapSpin } },
  });

  // Warm overhead bench-lamp gleam catching the metal rim bezel on each ticking click.
  // Sized with extra quad room (1.36x) so the rim halo and star sparkle never clip the quad edge.
  const rimRoom = 1.36;
  const rimBaseW = ((0.040 + 0.036 * lamp) * (flat ? Math.sqrt(chunk) * 0.68 : 0.96)) / rimRoom;
  fx.shape(tapeRimGlint, {
    name: 'rimGlint',
    at: OPEN,
    pos: casePos,
    size: caseQuad * rimRoom,
    color: 'core',
    color2: 'accent',
    color3: 'primary',
    glow: soft ? 0.94 : 0.15,
    alpha: flat ? 1 : (u) => Math.min(1, 0.48 + 0.52 * tickPulse(u)),
    p: {
      radius: (wellR + 0.02) / rimRoom,
      width: (u) => rimBaseW * (0.74 + 0.36 * clamp01(tickPulse(u))),
      span: 0.90 + 0.45 * lamp,
      angle: (u) => 0.88 + (calm ? 0 : 0.14 * Math.sin(u * TAU * tickCount)),
      flare: tickPulse,
    },
    close: {
      size: closeCurve,
      p: { width: keys([0, 1], [SNAP, 1.25], [GONE - 0.08, 0]) },
    },
  });

  // Bench lamp light pool synced to the rim glint pulses.
  fx.light({
    name: 'rimGlint',
    at: OPEN,
    pos: [caseX + 0.25 * R, 0.35 * R],
    color: 'accent',
    intensity: (u) => (0.55 + 0.55 * lamp) * (0.7 + 0.3 * clamp01(tickPulse(u))),
    radius: R * 3.2,
    close: { alpha: keys([0, 1], [SNAP, 1.3], [GONE, 0]) },
  });

  // ---- STANDING PARTICLES: max life 1 s divides PERIOD = 2 s so the loop closes seamlessly.
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };

  // Metallic tick glints flicking off the case mouth as the steel blade reels in (real positive gravity).
  const sparkRate = fx.p.sparks * k;
  fx.sprites({
    name: 'sparks',
    sprite: 'spark',
    at: OPEN,
    rate: sparkRate,
    life: [0.28, 0.5],
    from: { shape: 'ring', r: R * 0.18, at: [mouthX, mouthY] },
    dir: calm ? 0.55 : 0.45,
    spread: calm ? 0.6 : 1.35,
    speed: calm ? [0.6, 1.1] : [1.1 + 0.7 * drag, 2.2 + 1.0 * drag],
    gravity: 3.4,
    drag: 2.2,
    rot: 'velocity',
    size: [0.055, 0.088],
    aspect: [1.8, 3.0],
    sizeOver: pix ? keys([0, 0.5], [0.16, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.4], [0.15, 1], [1, 0.15]),
    alphaOver: pix ? undefined : fade(0.06, 0.3),
    color: ['core', 'accent', 'primary'],
    glow: soft ? 0.95 : 0.1,
    close: shrinkOut,
  });

  // Fine workshop sawdust motes drifting up from the sliding blade through the bench lamp beam (buoyant gravity).
  const dustRate = fx.p.dust * k;
  fx.sprites({
    name: 'dust',
    sprite: 'mote',
    at: OPEN,
    rate: dustRate,
    life: [0.65, 1.0],
    from: { shape: 'box', w: bladeLen * 0.85, h: R * 0.32, at: [mouthX + bladeLen * 0.44, mouthY + R * 0.32] },
    dir: UP,
    spread: calm ? 0.4 : 0.85,
    speed: calm ? [0.22, 0.42] : [0.34, 0.70],
    gravity: -0.62,
    drag: 0.7,
    wobble: calm ? { amp: 0.03, freq: 0.6 } : { amp: 0.08, freq: 1.2 },
    size: [0.044, 0.072],
    sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.76, 0.85], [1, 0]) : keys([0, 0.25], [0.2, 1], [0.78, 0.8], [1, 0.15]),
    alphaOver: pix ? undefined : fade(0.14, 0.32),
    color: ['core', 'primary', 'accent'],
    glow: soft ? 0.8 : 0.1,
    close: shrinkOut,
  });

  // ---- STOP ENDING (when: 'stop'): the blade snaps home and the steel hook catches the mouth with a crisp flash & burst!
  const snapAt = RELEASE * (SNAP - 0.05);
  const snapDur = RELEASE * 0.38;
  if (flat) {
    fx.shape(solidRing, {
      name: 'rimGlint',
      when: 'stop',
      at: snapAt,
      dur: snapDur,
      pos: [mouthX, mouthY],
      size: R * 0.72,
      color: 'core',
      color2: 'accent',
      color3: 'primary',
      glow: 0,
      p: { radius: ramp(0.12, 0.88, ease.outCubic), width: ramp(0.15 * Math.sqrt(chunk), 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'rimGlint',
      when: 'stop',
      at: snapAt,
      dur: snapDur,
      pos: [mouthX, mouthY],
      size: R * 0.85,
      color: 'core',
      color2: 'accent',
      color3: 'primary',
      glow: 0.95,
      alpha: keys([0, 0], [0.16, 0.9], [1, 0]),
      p: { radius: ramp(0.12, 0.85, ease.outCubic), width: ramp(0.14, 0.03, ease.out), bloom: 0.8 },
    });
    fx.shape(glow, {
      name: 'rimGlint',
      when: 'stop',
      at: snapAt,
      dur: RELEASE * 0.26,
      pos: [mouthX, mouthY],
      size: R * 0.55,
      color: 'accent',
      color2: 'core',
      glow: 1,
      alpha: keys([0, 0], [0.25, 0.95], [1, 0]),
    });
  }

  // Hook-catch snap sparks popping at the case mouth (scaled by fx.p.sparks so 0 turns sparks cleanly off).
  if (fx.p.sparks > 0) {
    fx.sprites({
      name: 'sparks',
      when: 'stop',
      at: snapAt,
      sprite: 'spark',
      count: Math.max(4, Math.round(fx.p.sparks * 0.7 * k)),
      emit: 0.04,
      life: [0.14, 0.22],
      from: { shape: 'point', at: [mouthX, mouthY] },
      dir: 0.35,
      spread: 2.2,
      speed: [1.8, 3.6],
      gravity: 3.6,
      drag: 3.2,
      rot: 'velocity',
      size: [0.06, 0.095],
      aspect: [2.0, 3.4],
      sizeOver: keys([0, 1], [0.7, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.3),
      color: ['core', 'accent', 'primary'],
      glow: soft ? 1 : 0.1,
    });
  }

  // Final sawdust puff kicked off the plank when the hook slams home.
  if (fx.p.dust > 0) {
    fx.sprites({
      name: 'dust',
      when: 'stop',
      at: snapAt,
      sprite: 'puff',
      count: Math.max(3, Math.round(fx.p.dust * 0.35 * k)),
      emit: 0.05,
      life: [0.14, 0.24],
      from: { shape: 'disc', r: R * 0.22, at: [mouthX, mouthY] },
      dir: UP,
      spread: 1.8,
      speed: [0.8, 1.8],
      gravity: 2.0,
      drag: 2.6,
      size: [0.065, 0.11],
      sizeOver: keys([0, 0.5], [0.22, 1], [0.78, 0.7], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0.35),
      color: ['primary', 'secondary'],
      glow: soft ? 0.2 : 0,
    });
  }

  // ---- Tactile feel & timed mechanical sounds.
  fx.feel({ at: 0.02, shake: 0.06 + 0.08 * drag });
  fx.feel({ when: 'stop', at: snapAt, shake: 0.22 + 0.12 * drag, zoom: 0.025 });
  fx.sound('whoosh', { at: 0.02, pitch: 1.25, volume: 0.36 });
  fx.sound('sweep', { loop: true, pitch: 0.85 + 0.12 * Math.abs(turns), volume: 0.28 * (0.7 + 0.3 * drag) });
  // Faint metallic ticking click on each turn of the spool.
  for (let i = 0; i < tickCount; i += 1) {
    fx.sound('pop', {
      at: OPEN + (i / tickCount) * PERIOD,
      pitch: 1.65 + 0.2 * drag,
      volume: 0.24 * (0.6 + 0.4 * drag),
    });
  }
  fx.sound('hit', { when: 'stop', at: snapAt, pitch: 1.45, volume: 0.55 });
  fx.sound('sparkle', { when: 'stop', at: snapAt + 0.03, pitch: 1.25, volume: 0.30 * Math.min(1.2, lamp) });
}

export default defineEffect({
  id: 'tech.tape-measure-snap-back',
  title: 'Tape Measure Snap Back',
  category: 'tech',
  kind: 'jolt',
  objects: ['blade', 'case', 'spool'],
  source: 'tape-measure-snap-back/tape-measure-case-spin-reel',
  use: 'A yellow steel tape measure case sits on a workbench as its spool ticks slowly while the marked blade reels back in under a bench lamp, snapping home on stop.',
  find: {
    en: ['tape measure', 'snap back', 'steel reel', 'workbench', 'spool spin', 'measuring tape', 'carpenter tool'],
    zh: ['卷尺', '卷尺回弹', '钢卷尺', '工作台', '卷轴旋转'],
  },
  events: ['charge.gather', 'absorb'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  center: [0.35, 0.05],
  extent: 2.25,
  // At reelRadius 1.55, bladeLength 2.65: case left reaches -2.09 (2.44 from center.x=0.35),
  // blade tip reaches +3.90 (3.55 from center.x=0.35), buoyant dust & mouth sparks stay within 3.7.
  extentMax: 3.75,
  elemental: false,
  params: {
    reelRadius: { default: 0.95, min: 0.55, max: 1.55, about: 'Radius of the tape measure case and spool housing in units.' },
    spinSpeed: {
      default: 2,
      min: -4,
      max: 4,
      about: 'Turns the spool makes per 2 s cycle; negative reverses direction, 0 holds still. Rounded to a whole number for a seamless loop.',
    },
    dragAmount: {
      default: 0.45,
      min: 0,
      max: 1,
      about: 'Friction drag on the retracting blade: 0 glides smoothly, 1 adds strong ratchet tick hesitation, bumper thickness and flutter.',
    },
    bladeLength: {
      default: 1.65,
      min: 0.85,
      max: 2.65,
      about: 'Length of the extended steel tape blade feeding into the case mouth, in units.',
    },
    tickDensity: {
      default: 1,
      min: 0.5,
      max: 2,
      about: 'Density of the printed inch and fraction graduation marks along the steel blade.',
    },
    lampGlow: {
      default: 0.9,
      min: 0.25,
      max: 1.6,
      about: 'Brightness and arc width of the overhead bench-lamp gleam catching the metal rim.',
    },
    sparks: { default: 10, min: 0, max: 28, about: 'Metallic tick glints flicking off the case mouth per second; 0 for none.' },
    dust: { default: 12, min: 0, max: 30, about: 'Workshop sawdust motes drifting upward through the bench lamp beam per second; 0 for none.' },
  },
  variants: {
    yellowSteel: {
      about: 'Classic yellow carpenter tape measure with crisp black graduations, brisk reel spin and warm bench lamp rim glint.',
      colors: ['#f5c518', '#2a241d', '#fff0a6'],
      params: { spinSpeed: 3, tickDensity: 1.4, lampGlow: 1.25 },
    },
    chromePocket: {
      about: 'Compact brushed-chrome pocket tape gliding smoothly with bright silver rim shimmer and zero sawdust.',
      colors: ['#cad6e2', '#394858', '#ffffff'],
      params: { reelRadius: 0.68, bladeLength: 1.15, dragAmount: 0.1, lampGlow: 1.5, dust: 0 },
    },
    heavySite: {
      about: 'Oversized orange jobsite tape under heavy ratchet drag with a long vibrating blade, thick sawdust and sparks.',
      colors: ['#f06218', '#33221a', '#ffd166'],
      params: { reelRadius: 1.4, bladeLength: 2.35, dragAmount: 0.95, dust: 26, sparks: 22 },
      speed: 0.8,
    },
    blueprintLaser: {
      about: 'Drafting-table cyan blueprint reel gliding cleanly in reverse with dense metric ticks and no sparks or dust.',
      colors: ['#26b5ff', '#0d2b4e', '#b8f2ff'],
      params: { tickDensity: 1.9, dragAmount: 0.05, sparks: 0, dust: 0, spinSpeed: -2 },
    },
    glowingUnspool: {
      about: 'A glowing lime tape measure unspools a long blade with dark graduations as its mint-lit reel turns.',
      colors: ['#bbff36', '#234461', '#48ffcd'],
      speed: 0.35,
      glow: 2.4,
      params: { spinSpeed: -3, dragAmount: 0.12, bladeLength: 2.1, tickDensity: 1.1, lampGlow: 1.5, sparks: 4, dust: 7 },
    },
    brassTailor: {
      about: 'Antique brass workshop reel turning slowly in reverse under a warm golden bench lamp with subtle drag.',
      colors: ['#d4a238', '#4d3210', '#fff0b3'],
      params: { spinSpeed: -1, dragAmount: 0.75, lampGlow: 1.35, bladeLength: 1.3 },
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
