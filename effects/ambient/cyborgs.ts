import { clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { handPoints, limbCircuit, limbHand } from '../../shapes/ambient-cyborg.ts';

type Param = 'rate' | 'fingers' | 'gap' | 'arm' | 'fingerLen' | 'spread' | 'line' | 'rungs' | 'sparks' | 'palm';

/** Seconds the whole wake-up lasts. */
const D = 2.2;
/** The elbow stirs for this long before the current starts to run. */
const PRE = 0.1;
/** Seconds one finger takes to light from the wrist to its tip. */
const FINGER = 0.2;
/** Seconds the hand takes to snap into its outline. */
const CLICK = 0.12;
/** The last seconds, over which everything shrinks away. */
const FADE = 0.35;

/**
 * A dead forearm waking. The elbow stirs, one line of current races to the wrist, each finger lights in turn and the
 * hand clicks into its outline, holds, and shrinks away. `calm` is the reduced-motion version: the same circuit and
 * the same hand, with no sparks, no rings and no flash.
 */
function wake(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const arm = fx.p.arm;
  const palm = fx.p.palm;
  const flen = fx.p.fingerLen;
  const spread = fx.p.spread;
  const rate = fx.p.rate;
  const gap = fx.p.gap;
  const rungs = Math.round(fx.p.rungs);
  const hand = handPoints(fx.p.fingers, palm, flen, spread);
  const nf = hand.length;

  // The timeline, in seconds: the current runs, then each finger lights in turn, then the hand clicks.
  const tCharge = 0.5 / rate;
  const tFingers = PRE + tCharge;
  const tClick = tFingers + (nf - 1) * gap + FINGER + 0.02;
  const fadeAt = D - FADE;
  const holdLen = D - tClick;

  // The quad that holds the arm and the hand, centred part-way along them.
  const nr = 0.05 * fx.p.line * k;
  const right = palm + flen + 0.3 + nr * 10;
  const left = arm + 0.3 + nr * 10;
  const cx = (right - left) / 2;
  const hw = (right + left) / 2;
  let reachY = palm * 0.8;
  for (const f of hand) reachY = Math.max(reachY, Math.abs(f.tip[1]));
  const hh = reachY + 0.3 + nr * 10;
  const width = 0.05 * fx.p.line * fx.look.chunk * k;

  const fade = (t: number): number => 1 - ease.smooth(clamp01((t - fadeAt) / FADE));
  const flash = (t: number): number => (calm || t < tClick ? 0 : (1 - clamp01((t - tClick) / 0.28)) ** 2);

  // Gone for good once the fade has shrunk it to nothing, so the last frames hold no shape at all.
  const live = (t: number): number => (fade(t) < 0.04 ? 0 : 1);
  const shared = {
    cx, arm, palm, flen, spread, nf, width, rungs, nr,
    pre: (u: number) => clamp01((u * D) / PRE),
    reach: (u: number) => ease.inOut(clamp01((u * D - PRE) / tCharge)),
    fing: (u: number) => Math.max(0, (u * D - tFingers) / gap),
    span: FINGER / gap,
    flash: (u: number) => flash(u * D),
    fade: (u: number) => fade(u * D),
  };
  // The forearm: the conductor, its rails and rungs, and the sockets at each end.
  fx.shape(limbCircuit, {
    name: 'circuit', dur: D, pos: [cx, 0], size: [hw, hh], color: 'core', color2: 'primary', color3: 'secondary', glow: 0.9,
    alpha: (u) => live(u * D), p: { ...shared, part: 0 },
  });
  // The palm channels and fingers, lit one after another.
  fx.shape(limbCircuit, {
    name: 'fingers', dur: D, pos: [cx, 0], size: [hw, hh], color: 'core', color2: 'accent', color3: 'primary', glow: 0.9,
    alpha: (u) => live(u * D), p: { ...shared, part: 1 },
  });

  fx.shape(limbHand, {
    name: 'hand', at: tClick, dur: holdLen, pos: [cx, 0], size: [hw, hh], color: 'accent', color2: 'core', color3: 'secondary', glow: 0.9,
    alpha: (u) => live(tClick + u * holdLen),
    p: {
      cx, palm, flen, spread, nf, fw: 0.04 * k, cw: width * 0.75, nr,
      click: (u) => (calm ? 1 : ease.outBack(clamp01((u * holdLen) / CLICK))),
      flash: (u) => flash(tClick + u * holdLen),
      fade: (u) => fade(tClick + u * holdLen),
    },
  });

  if (!calm) {
    // The single breath at the elbow as the current wakes, and the click in the palm as the hand snaps shut.
    fx.shape(ring, {
      name: 'pulse', dur: 0.4, pos: [-arm, 0], size: 0.55 * k, color: 'primary', color2: 'core', alpha: fall(0.2, ease.out), glow: 0.8,
      p: { radius: ramp(0.2, 0.92, ease.outCubic), width: ramp(0.16, 0.02, ease.out) },
    });
    fx.shape(ring, {
      name: 'click', at: tClick, dur: 0.3, pos: [palm * 0.55, 0], size: (0.5 + 0.6 * flen) * k, color: 'accent', color2: 'core',
      alpha: fall(0.2, ease.out), glow: 0.8, p: { radius: ramp(0.15, 0.95, ease.outCubic), width: ramp(0.18, 0.02, ease.out) },
    });
    // A few sparks at each fingertip as it lights, and a spray from the palm as it clicks.
    hand.forEach((f, i) => {
      fx.sprites({
        name: 'sparks', sprite: 'spark', at: tFingers + i * gap + FINGER, count: fx.p.sparks * n, emit: 0.03, life: [0.15, 0.35],
        from: { shape: 'point', at: [f.tip[0], f.tip[1]] }, dir: f.angle, spread: 1.1, speed: [1.5, 3.5], drag: 4, gravity: 4,
        size: [0.05, 0.08], aspect: [2.5, 4.5], sizeOver: fall(0.3), color: ['core', 'primary', 'accent'], glow: 1,
      });
    });
    fx.sprites({
      name: 'sparks', sprite: 'mote', at: tClick, count: fx.p.sparks * 1.5 * n, emit: 0.04, life: [0.25, 0.5],
      from: { shape: 'disc', r: 0.25, at: [palm * 0.55, 0] }, speed: [0.6, 2], drag: 2.5, gravity: -1,
      size: [0.07, 0.12], sizeOver: keys([0, 0.4], [0.2, 1], [1, 0]), color: ['core', 'accent', 'primary'], glow: 1,
    });
  }

  fx.light({
    name: 'light', dur: D, color: 'primary', radius: 4,
    intensity: keys(
      [0, 0], [tFingers / D, 0.5], [tClick / D, 1.2], [(tClick + CLICK) / D, calm ? 1.2 : 2], [fadeAt / D, 1.2], [1, 0],
    ),
  });
  fx.sound('charge', { volume: 0.6 });
  fx.sound('zap', { at: tFingers, volume: 0.35 });
  if (!calm) fx.feel({ at: tClick, shake: 0.06 });
  fx.sound('pop', { at: tClick, pitch: 1.4 });
}

export default defineEffect({
  id: 'ambient.cyborgs',
  title: 'Cyborg limb wakes',
  category: 'ambient',
  use: 'A dead prosthetic arm powers up: current races from the elbow to the wrist, each finger lights in turn and the hand clicks into shape. Play it on the arm, with the wrist at the effect origin and the arm running left.',
  find: {
    en: ['cyborg arm', 'prosthetic arm', 'robot arm', 'bionic hand', 'power up arm', 'arm boot', 'augmentation', 'circuit', 'cybernetic limb'],
    zh: ['义肢', '机械臂', '电子义肢', '赛博格', '仿生手', '手臂启动'],
  },
  events: ['pickup.powerup', 'ui.ready'],
  timing: 'once',
  duration: D,
  extent: 2.1,
  extentMax: 2.7,
  center: [-0.25, 0],
  params: {
    rate: { default: 1.2, min: 0.7, max: 2.5, about: 'How fast the current races from the elbow to the wrist: 0.7 a slow crawl, 2.5 nearly at once.' },
    fingers: { default: 5, min: 1, max: 5, about: 'How many fingers (channels) light. Rounded to a whole number.' },
    gap: { default: 0.08, min: 0.02, max: 0.16, about: 'Seconds between one finger lighting and the next: a small gap ripples, a large one counts them off.' },
    arm: { default: 1.8, min: 1.2, max: 2.2, about: 'Length of the forearm the current runs along, in units.' },
    fingerLen: { default: 0.75, min: 0.45, max: 1, about: 'Length of the fingers, in units.' },
    spread: { default: 1, min: 0.3, max: 1.5, about: 'How far the fingers fan apart, in radians: 0.3 nearly parallel, 1.5 a splayed claw.' },
    line: { default: 1, min: 0.6, max: 1.8, about: 'Thickness of the lit lines, as a share of the usual width.' },
    rungs: { default: 4, min: 0, max: 6, about: 'Cross links between the rails along the forearm; 0 for none. Rounded to a whole number.' },
    sparks: { default: 4, min: 0, max: 10, about: 'Sparks thrown from each fingertip as it lights, and a spray from the palm; 0 for none.' },
    palm: { default: 0.6, min: 0.35, max: 0.75, about: 'Length of the palm from the wrist to the knuckles, in units.' },
  },
  variants: {
    diagnostic: {
      about: 'A fast green boot-up check: current snaps along a dense ladder and the fingers flicker on almost together.',
      colors: ['#3dff9e', '#0a7a4c', '#d2ffe9'], params: { rate: 2.2, gap: 0.03, rungs: 6, line: 0.8, sparks: 1 },
    },
    overload: {
      about: 'A red-hot surge: thick, splayed fingers and a heavy shower of sparks.',
      colors: ['#ff4a2a', '#a8101c', '#ffc08a'], params: { rate: 1.6, spread: 1.4, line: 1.6, sparks: 9 }, shake: 2,
    },
    heavy: {
      about: 'A slow industrial arm: three thick channels counted off one by one, with no cross links.',
      colors: ['#ffb12e', '#8a4a00', '#fff0b8'],
      params: { rate: 0.8, fingers: 3, gap: 0.15, line: 1.4, arm: 2.1, fingerLen: 0.9, rungs: 0 },
    },
    mini: {
      about: 'A small, quiet limb: a short arm and short fingers, with no sparks.',
      scale: 0.65, params: { arm: 1.3, fingerLen: 0.5, palm: 0.35, rungs: 2, sparks: 0 },
      parts: { click: { off: true } },
    },
  },
  build(fx) {
    wake(fx, false);
  },
  reduced(fx) {
    wake(fx, true);
  },
});
