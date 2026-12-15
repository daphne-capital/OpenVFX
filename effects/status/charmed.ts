import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { charmHeart, charmPulse } from '../../shapes/charm-heart.ts';

type Params = 'heartRate' | 'rise' | 'heartSize' | 'sway' | 'heartbeat' | 'twinkles' | 'popSize' | 'popMotes';

const UP = Math.PI / 2;
// Two seconds: a whole number of drawings in every stepped theme (30 at 15 fps, 24 at 12 fps), and an exact
// multiple of the 0.5 s heart cadence and 2 Hz heartbeat.
const PERIOD = 2;
// Opening grow-in for the standing heartbeat halo so flat themes grow solidly instead of fading in.
const OPEN = 0.22;
// Ending duration after stop(): one larger heart swells, bursts into a heart outline, and scatters motes.
const RELEASE = 0.65;

/** Heart size over one 2 s ascent: pops open, floats steadily, gives a cute pulse throb, then shrinks cleanly to zero. */
function heartScale(u: number): number {
  if (u < 0.14) return ease.outBack(u / 0.14);
  if (u < 0.56) return 1 - 0.06 * ((u - 0.14) / 0.42);
  if (u < 0.70) return 0.94 + 0.34 * ease.out((u - 0.56) / 0.14);
  if (u < 0.94) return 1.28 * (1 - ease.in((u - 0.70) / 0.24));
  return 0;
}

/** Inner highlight throb intensity matching the pre-fade pulse of each rising heart. */
function heartThrob(u: number): number {
  if (u < 0.54 || u > 0.80) return 0;
  if (u < 0.70) return ease.out((u - 0.54) / 0.16);
  return 1 - (u - 0.70) / 0.10;
}

/** Shrink-shut curve for looping layers when stop() is called, finishing well before the release ends. */
function closeShrink(e: number): number {
  return Math.max(0, 1 - ease.in(Math.min(1, e / 0.38)));
}

/** Shared builder for normal and reduced-motion (`calm`) versions so both stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const rise = fx.p.rise;
  const heartSize = fx.p.heartSize;
  const sway = calm ? fx.p.sway * 0.25 : fx.p.sway;
  const hb = fx.p.heartbeat;
  const count = Math.max(1, Math.round(fx.p.heartRate * PERIOD));

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const introAlpha = flat ? 1 : fade(0.25, 0);
  const shrinkOut = { size: keys([0, 1], [0.32, 0]) };

  // ---- Heartbeat aura pulsing twice a second (4 beats per 2 s period) around the character's head.
  if (hb > 0.02) {
    const auraQuad = 0.95 * (0.55 + 0.45 * hb);
    const beats = calm ? 0 : 4;
    const amp = calm ? 0 : Math.min(1.2, 0.72 + 0.28 * hb);

    fx.shape(charmPulse, {
      name: 'heartbeat', loop: false, dur: OPEN, pos: [0, 0.08],
      size: (u) => auraQuad * (0.35 + 0.65 * ease.outCubic(u)),
      color: 'primary', color2: 'secondary', color3: 'accent',
      glow: flat ? 0 : 0.85, alpha: introAlpha,
      p: { radius: 0.62, beats: 0, amp: 0 },
    });
    fx.shape(charmPulse, {
      name: 'heartbeat', at: OPEN, pos: [0, 0.08], size: auraQuad,
      color: 'primary', color2: 'secondary', color3: 'accent',
      glow: flat ? 0 : 0.85,
      p: { radius: 0.62, beats, amp },
      close: { size: closeShrink },
    });
  }

  // ---- Small heart shapes rising one at a time every 0.5 s (at default rate 2/s), swaying like leaves in reverse,
  // rocking gently into each curve and giving a little pulse before shrinking cleanly away.
  const swayWaves = calm ? 0.5 : 1.5;
  const swayNorm = Math.min(1, sway / 0.5);
  for (let i = 0; i < count; i += 1) {
    const startAt = (i / count) * PERIOD;
    const startX = fx.rand.range(-0.22, 0.22);
    const baseY = 0.14 + fx.rand.range(-0.08, 0.10);
    const dirSign = i % 2 === 0 ? 1 : -1;
    const phaseI = fx.rand.range(-0.35, 0.35);
    const ampI = sway * fx.rand.range(0.84, 1.14) * dirSign;
    const riseI = rise * fx.rand.range(0.90, 1.10);
    const szI = heartSize * fx.rand.range(0.88, 1.12);
    // Alternate accent and primary across rising hearts so multi-colour lists shine vividly on the main subject.
    const bodyRole = i % 2 === 0 ? 'accent' : 'primary';

    fx.shape(charmHeart, {
      name: 'hearts', at: startAt, dur: PERIOD, loop: true,
      pos: (u) => [
        startX + ampI * Math.sin(u * TAU * swayWaves + phaseI) * Math.sin(Math.min(1, u / 0.94) * Math.PI * 0.88),
        baseY + riseI * ease.out(u),
      ],
      size: (u) => szI * heartScale(u),
      rot: (u) => -0.34 * swayNorm * dirSign * Math.cos(u * TAU * swayWaves + phaseI),
      color: bodyRole, color2: 'core', color3: 'secondary',
      glow: flat ? 0 : 0.72,
      p: { scale: 1.16, pop: 0, throb: heartThrob },
      close: { size: closeShrink },
    });
  }

  // ---- Floating charm twinkles and dreamy upward motes (1 s max life divides the 2 s loop exactly).
  const sparkRate = fx.p.twinkles * fx.intensity;
  const riseScale = rise / 1.5;
  if (sparkRate > 0) {
    fx.sprites({
      name: 'twinkles', sprite: 'flare', rate: sparkRate * 0.55, life: [0.55, 1],
      from: { shape: 'box', w: 0.95 + sway * 0.85, h: 0.45, at: [0, 0.25] },
      dir: UP, spread: 0.45, speed: [0.45 * riseScale, 0.95 * riseScale],
      gravity: -(calm ? 0.45 : 1.1) * riseScale, drag: 1.2,
      wobble: calm ? undefined : { amp: 0.12 + 0.1 * sway, freq: 2.0 },
      size: [0.068, 0.125],
      sizeOver: pix ? keys([0, 0.45], [0.18, 1], [0.75, 0.85], [1, 0]) : keys([0, 0.2], [0.2, 1], [0.75, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.12, 0.25),
      color: ['core', 'accent', 'primary'], glow: flat ? 0 : 0.9,
      close: shrinkOut,
    });

    fx.sprites({
      name: 'drifters', sprite: 'mote', rate: sparkRate * 0.45, life: [0.6, 1],
      from: { shape: 'ring', r: 0.46 + 0.16 * hb, at: [0, 0.12] },
      dir: UP, spread: 0.55, speed: [0.35 * riseScale, 0.75 * riseScale],
      gravity: -(calm ? 0.4 : 0.95) * riseScale, drag: 1.15,
      wobble: calm ? undefined : { amp: 0.14, freq: 1.6 },
      size: [0.055, 0.098],
      sizeOver: pix ? keys([0, 0.45], [0.15, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.25], [0.18, 1], [0.78, 0.75], [1, 0]),
      alphaOver: pix ? undefined : fade(0.12, 0.25),
      color: ['core', 'secondary', 'primary'], glow: flat ? 0 : 0.85,
      close: shrinkOut,
    });
  }

  // ---- Dynamic heartbeat light pulsing softly around the head.
  fx.light({
    name: 'light', color: 'accent', pos: [0, 0.2],
    intensity: (u) => {
      const beat = calm ? 0.5 : Math.pow(Math.sin((u * 4 % 1) * Math.PI), 1.5);
      return (0.45 + 0.45 * beat) * Math.max(0.35, hb);
    },
    radius: 2.3 + 0.6 * hb,
    close: { alpha: keys([0, 1], [0.55, 0]) },
  });

  // ---- On stop: one larger heart swells right above the head and pops into a burst of sparkling motes.
  const popY = 0.34 + 0.24 * rise;
  const popQuad = fx.p.popSize;
  const popDur = 0.40;
  const popAt = 0.20;

  fx.shape(charmHeart, {
    name: 'popHeart', when: 'stop', dur: popDur, pos: [0, popY],
    size: (u) => {
      if (u < 0.5) return popQuad * (0.25 + 0.90 * ease.outBack(u / 0.5));
      return popQuad * (1.15 + 0.30 * ease.out((u - 0.5) / 0.5));
    },
    color: 'primary', color2: 'core', color3: 'secondary',
    glow: flat ? 0 : 0.82,
    p: {
      scale: 1.16,
      pop: (u) => (u < 0.5 ? 0 : ease.out((u - 0.5) / 0.5)),
      throb: (u) => (u < 0.5 ? ease.in(u / 0.5) : 1 - (u - 0.5) / 0.5),
    },
  });

  const popCount = fx.p.popMotes * k;
  if (popCount > 0) {
    fx.sprites({
      name: 'popMotes', when: 'stop', at: popAt, sprite: 'mote',
      count: Math.round(popCount * 0.65), emit: 0.025, life: [0.18, 0.30],
      from: { shape: 'ring', r: popQuad * 0.42, at: [0, popY] },
      speed: [1.6 + popQuad * 1.3, 2.8 + popQuad * 1.8],
      gravity: 3.4, drag: 2.8,
      size: [0.07, 0.12],
      sizeOver: pix ? keys([0, 0.55], [0.18, 1], [0.75, 0.78], [1, 0]) : keys([0, 0.4], [0.15, 1], [0.72, 0.72], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.25),
      color: ['core', 'accent', 'primary'], glow: flat ? 0 : 0.9,
    });
    fx.sprites({
      name: 'popMotes', when: 'stop', at: popAt, sprite: 'flare',
      count: Math.max(1, Math.round(popCount * 0.35)), emit: 0.025, life: [0.16, 0.28],
      from: { shape: 'disc', r: popQuad * 0.36, at: [0, popY] },
      speed: [1.3 + popQuad * 1.1, 2.4 + popQuad * 1.6],
      gravity: 2.2, drag: 2.9,
      size: [0.075, 0.13],
      sizeOver: pix ? keys([0, 0.5], [0.18, 1], [0.72, 0.78], [1, 0]) : keys([0, 0.35], [0.18, 1], [0.72, 0.72], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.25),
      color: ['core', 'secondary', 'accent'], glow: flat ? 0 : 0.92,
    });
  }

  fx.light({
    name: 'light', when: 'stop', at: popAt - 0.02, dur: 0.24, pos: [0, popY],
    color: 'primary', intensity: keys([0, 0], [0.2, 1.25], [1, 0]), radius: 2.4 + popQuad,
  });

  if (!calm) {
    fx.feel({ when: 'stop', at: popAt, shake: 0.06, zoom: 0.015 });
  }

  // ---- Audio: soft dreamy charm hum while active, crisp bubble pop + sparkle burst when the charm breaks.
  fx.sound('heal', { loop: true, pitch: 1.28, volume: 0.32 });
  fx.sound('sparkle', { at: 0.08, pitch: 1.18, volume: 0.4 });
  fx.sound('pop', { when: 'stop', at: popAt, pitch: 1.16, volume: 0.65 });
  fx.sound('sparkle', { when: 'stop', at: popAt + 0.02, pitch: 1.38, volume: 0.45 });
}

export default defineEffect({
  id: 'status.charmed',
  title: 'Charmed',
  category: 'status',
  use: 'A character is charmed and fights for the other side: rising swaying hearts over a pulsing heartbeat glow around the head, ending with one larger heart popping into motes.',
  find: {
    en: ['charmed', 'charm', 'love', 'hearts', 'infatuated', 'mind control', 'seduce', 'bewitched', 'charm debuff', 'heartbeat'],
    zh: ['魅惑', '迷恋', '爱心', '心动', '魅惑状态', '控制', '心形'],
  },
  events: ['debuff.charm'],
  timing: 'loop',
  duration: PERIOD,
  attack: 0.2,
  release: RELEASE,
  extent: 1.9,
  center: [0, 0.72],
  extentMax: 3.6,
  params: {
    heartRate: { default: 2, min: 1, max: 4, about: 'Hearts rising per second: 2 sends one every 0.5 s, 4 doubles the stream. Rounded to whole hearts per 2 s loop.' },
    rise: { default: 1.5, min: 0.8, max: 2.8, about: 'How high the hearts float above the head in units.' },
    heartSize: { default: 0.38, min: 0.2, max: 0.58, about: 'Radius of each rising heart in units.' },
    sway: { default: 0.52, min: 0, max: 0.95, about: 'Side-to-side leaf-like sway width as hearts rise, in units; 0 rises straight up.' },
    heartbeat: { default: 1, min: 0, max: 1.8, about: 'Size and strength of the heartbeat glow pulsing around the head; 0 for none.' },
    twinkles: { default: 10, min: 0, max: 26, about: 'Sparkling stars and motes drifting upward around the hearts per second; 0 for none.' },
    popSize: { default: 0.78, min: 0.38, max: 1.15, about: 'Size of the larger heart that swells and pops when the charm ends, in units.' },
    popMotes: { default: 18, min: 0, max: 40, about: 'Motes scattered when the final heart pops on stop; 0 for none.' },
  },
  variants: {
    cupid: {
      about: 'Classic rosy love charm: bright pink and crimson hearts floating steadily over a warm pulsing halo.',
      colors: ['#ff4f9a', '#b81d66', '#ffd1e8'],
      params: { heartRate: 2.5, heartSize: 0.42, heartbeat: 1.2 },
    },
    hypnotic: {
      about: 'A dreamy violet trance: slow-rising magenta hearts with wide hypnotic sway and dense glittering stars.',
      colors: ['#c04dff', '#5a189a', '#ff66d9'],
      speed: 0.72,
      params: { sway: 0.88, rise: 2.2, twinkles: 24, heartbeat: 1.4 },
    },
    infatuated: {
      about: 'Overwhelming devotion: a rapid flurry of big golden-coral hearts popping into a lavish shower of motes.',
      colors: ['#ff5e6c', '#c9184a', '#ffd166'],
      params: { heartRate: 4, heartSize: 0.48, popSize: 1.05, popMotes: 36 },
    },
    subtle: {
      about: 'A light enchantment: small, sparse hearts rising softly with no head halo and few twinkles.',
      params: { heartRate: 1, heartSize: 0.24, rise: 1.1, heartbeat: 0, twinkles: 4 },
      parts: { heartbeat: { off: true } },
    },
    siren: {
      about: 'A sea-siren bewitchment: luminous aqua and pearl hearts drifting high with delicate shimmer.',
      colors: ['#38e8ff', '#1a6bb8', '#ff7ee6'],
      params: { rise: 2.4, sway: 0.72, heartSize: 0.34, twinkles: 20 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
