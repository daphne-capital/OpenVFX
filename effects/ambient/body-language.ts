import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { handSide } from '../../shapes/ambient-body-language.ts';

type Params =
  | 'gripWidth' | 'shakeSpeed' | 'shakeHeight' | 'trailLength' | 'trailWidth' | 'overlap' | 'spread' | 'thumb' | 'pulse' | 'sparks';

/** How long the standing layers last: the hands meet in the first half second, then pump until the stop. */
const LIFE = 900;
const TAU = Math.PI * 2;

/** Both versions share one builder; `calm` is the reduced-motion one: the hands rest clasped, with no pumping. */
function make(fx: Fx<Params>, calm: boolean): void {
  const Q = fx.p.gripWidth;
  const k = Math.sqrt(fx.intensity);
  const freq = fx.p.shakeSpeed;
  const flat = fx.look.solid > 0;
  const amp = calm ? 0 : fx.p.shakeHeight;
  // Seconds into the play at layer time u, how far the hands have come together (0 apart, 1 clasped) and how far the
  // pumping has built up.
  const age = (u: number): number => u * LIFE;
  const meet = (u: number): number => ease.out(Math.min(1, age(u) / 0.5));
  const swing = (a: number): number => amp * Math.min(1, Math.max(0, (a - 0.35) / 0.4)) * Math.sin(TAU * freq * a);
  // The hands: higher overlap brings the two palms deeper into the clasp, lower keeps fingertips just touching.
  const rest = (0.58 - 0.28 * fx.p.overlap) * Q;
  const handClose = flat
    ? { size: keys([0, 1], [0.15, 1.05], [0.72, 0], [1, 0]) }
    : { size: keys([0, 1], [0.15, 1.05], [0.78, 0], [1, 0]), alpha: keys([0, 1], [0.5, 1], [0.78, 0], [1, 0]) };
  const hand = (name: string, side: -1 | 1, color: 'primary' | 'accent'): void => {
    fx.shape(handSide, {
      name, loop: false, dur: LIFE, size: Q,
      pos: (u) => [side * (rest + 0.32 * Q * (1 - meet(u))), swing(age(u))],
      rot: (u) => -side * 0.055 * (amp > 0 ? Math.sin(TAU * freq * age(u) + 0.6) : 0),
      color, color2: 'core', color3: 'secondary', glow: 0,
      p: { flip: side > 0 ? 1 : 0, spread: fx.p.spread, thumb: fx.p.thumb, grip: (u: number) => 0.6 - 0.4 * meet(u), sleeve: 1 },
      close: handClose,
    });
  };

  // ---- Crisp motion trails curl away from each wrist along the sleeve, following where the wrist has just been.
  const T = fx.p.trailLength;
  const trailClose = flat
    ? { size: keys([0, 1], [0.48, 0], [1, 0]), alpha: keys([0, 1], [0.48, 1], [0.54, 0], [1, 0]) }
    : { size: keys([0, 1], [0.52, 0], [1, 0]), alpha: keys([0, 1], [0.48, 0], [1, 0]) };
  const trail = (side: -1 | 1, color: 'primary' | 'accent'): void => {
    fx.ribbon({
      name: 'trails', loop: false, dur: LIFE, segments: 40,
      path: (s, u) => {
        const a = age(u);
        const m = meet(u);
        const lag = (1 - s) * T;
        const wrist = rest + 0.3 * Q + 0.32 * Q * (1 - m);
        const x = side * (wrist + (1 - s) * T * 1.15 * Q * (0.25 + 0.75 * m));
        // The trail flanks the sleeve (above it for the left hand, below for the right), follows the wrist's earlier
        // pumps, and curls smoothly away from the arm toward its far end.
        const y = -side * 0.28 * Q + 1.15 * swing(a - lag) - side * (1 - s) * (1 - s) * 0.22 * Q;
        return [x, y];
      },
      head: 1, tail: 0, width: (flat ? 0.15 : 0.13) * fx.p.trailWidth,
      taper: (s) => Math.pow(s, 0.75) * Math.sin(Math.min(1, s * 1.4) * Math.PI * 0.5),
      color: [color, 'core'], alpha: flat ? 1 : 0.78, glow: flat ? 0 : 0.75,
      close: trailClose,
    });
  };
  trail(-1, 'primary');
  trail(1, 'accent');
  hand('leftHand', -1, 'primary');
  hand('rightHand', 1, 'accent');

  // ---- At the clasp: a ripple leaves the grip once for every pump, and sparks fly off the hands.
  const sawtooth = (u: number): number => (age(u) * freq) % 1;
  const pulseClose = flat
    ? { size: keys([0, 1], [0.55, 0], [1, 0]) }
    : { size: keys([0, 1], [0.65, 0], [1, 0]), alpha: keys([0, 1], [0.6, 0], [1, 0]) };
  fx.shape(ring, {
    name: 'pulse', loop: false, dur: LIFE, size: Q * 0.95 * fx.p.pulse,
    color: fx.recoloured('pulse', true) ? 'primary' : 'core', color2: 'primary', glow: flat ? 0 : 0.8,
    alpha: () => (flat ? 1 : (calm ? 0.65 : 0.85)),
    p: {
      radius: (u) => (calm ? 0.48 : 0.26 + 0.56 * sawtooth(u)),
      width: (u) => {
        if (calm) return flat ? 0.11 : 0.065;
        const s = sawtooth(u);
        const env = Math.min(1, s * 10) * Math.max(0, 1 - s);
        return flat ? 0.15 * Math.sqrt(env) : 0.1 * env;
      },
    },
    close: pulseClose,
  });
  fx.sprites({
    name: 'sparks', sprite: 'spark', rate: calm ? 0 : fx.p.sparks * freq * 0.9 * fx.intensity, life: [0.24, 0.46],
    from: { shape: 'disc', r: 0.16 * Q }, speed: [1.3, 3.2 * Math.sqrt(Q)], drag: 3.6, gravity: 3.5,
    size: [0.06 * k, 0.105 * k], aspect: [1.8, 3.0],
    sizeOver: fade(0.1, 0.55), color: ['core', 'accent', 'primary'], glow: flat ? 0 : 0.95,
    close: { size: keys([0, 1], [0.35, 0], [1, 0]) },
  });

  fx.sound('sweep', { volume: 0.3 });
  fx.sound('sparkle', { when: 'stop', volume: 0.35 });
}

export default defineEffect({
  id: 'ambient.body-language',
  title: 'Handshake grip',
  category: 'ambient',
  kind: 'figure',
  objects: ['leftHand', 'rightHand'],
  use: 'Two hands meet at the middle and close into a shared grip, pumping up and down with faint trails curling from each wrist; place it between two characters while a deal, truce or greeting stands, and stop it when they let go.',
  find: {
    en: ['handshake', 'deal', 'greeting', 'agreement', 'two hands', 'alliance', 'truce', 'friendship', 'partnership'],
    zh: ['握手', '合作', '协议', '友谊', '结盟'],
  },
  events: ['buff.luck', 'objective'],
  timing: 'sustained',
  duration: 3,
  release: 1,
  attack: 0.3,
  extent: 2.0,
  extentMax: 3.8,
  source: 'body-language/handshake-grip',
  params: {
    gripWidth: { default: 1.2, min: 0.6, max: 2, about: 'Half the width of one hand and sleeve in units; the whole clasp grows with it.' },
    shakeSpeed: { default: 2, min: 0.7, max: 4, about: 'Pumps per second as the hands shake.' },
    shakeHeight: { default: 0.18, min: 0.04, max: 0.45, about: 'How far the clasp moves up and down on each pump, in units.' },
    trailLength: { default: 0.5, min: 0.2, max: 0.9, about: 'Seconds of the wrist\'s motion the trails keep; longer trails reach further along the arm.' },
    trailWidth: { default: 1, min: 0.5, max: 2, about: 'Thickness of the trails curling from the wrists.' },
    overlap: { default: 1, min: 0.6, max: 1.3, about: 'How far the hands reach into each other; low keeps them just touching, high lays them deep in the clasp.' },
    spread: { default: 1, min: 0.7, max: 1.3, about: 'How far the fingers fan apart.' },
    thumb: { default: 1, min: 0.2, max: 1.4, about: 'How high the thumbs are raised over the grip.' },
    pulse: { default: 1, min: 0.4, max: 1.4, about: 'Size of the ripple that leaves the grip on every pump.' },
    sparks: { default: 6, min: 0, max: 16, about: 'Sparks thrown off the grip for every two pumps; 0 for none.' },
  },
  variants: {
    firm: {
      about: 'A quick, hard business shake with deep overlap, big pumps and a bright ripple, for sealing a deal.',
      params: { shakeSpeed: 3.4, shakeHeight: 0.3, overlap: 1.25, pulse: 1.3, sparks: 12 },
    },
    warm: {
      about: 'A slow friendly clasp in warm colours, with long soft trails and a tiny ripple, for old friends meeting.',
      colors: ['#ffb36b', '#ff7a5c', '#fff0c8'], params: { shakeSpeed: 1, shakeHeight: 0.1, trailLength: 0.85, pulse: 0.5, sparks: 2 },
    },
    truce: {
      about: 'Two cold, still hands in cool grey-blue gripping lightly, with no trails or sparks, for a wary ceasefire.',
      colors: ['#8fb6d9', '#47617e', '#e8f1fa'], params: { shakeSpeed: 0.8, shakeHeight: 0.06, overlap: 0.7, thumb: 0.3 },
      parts: { trails: { off: true }, sparks: { off: true } },
    },
    mini: {
      about: 'A small, fast pair of hands with thin trails, for a handshake icon or a distant pair.',
      params: { gripWidth: 0.7, shakeSpeed: 3, trailWidth: 0.6, sparks: 3 },
    },
    pact: {
      about: 'Huge hands with fingers spread wide and a big thumb, sealing a magical pact in gold and violet.',
      colors: ['#ffd23f', '#7a2cff', '#fff6c8'], params: { gripWidth: 1.9, spread: 1.3, thumb: 1.4, pulse: 1.4, sparks: 16, shakeSpeed: 1.2 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
