import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { checkpointFlag } from '../../shapes/flag.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'poleHeight' | 'ringSize' | 'flagSize' | 'swallowtail' | 'wave' | 'motes' | 'sparkles' | 'riseTime';

const DURATION = 1.5;
const UP = Math.PI / 2;
const ROOM = 1.22;
const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Both normal and reduced-motion builds share one function; `calm` softens the flag wave and removes zoom punch. */
function make(fx: Fx<Params>, calm: boolean): void {
  const H = fx.p.poleHeight;
  const ringR = fx.p.ringSize;
  const fScale = fx.p.flagSize;
  const cut = fx.p.swallowtail;
  const waveAmt = (calm ? 0.25 : 1) * fx.p.wave;
  const rise = fx.p.riseTime;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Guard against themes (neon on light) where `core` turns dark blue over pale backgrounds.
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.good) ? 'core' : 'good';
  const goodToGold: readonly Role[] = [hot, 'good', 'gold'];

  // ---- 1. Floor ring in the good role spreading outward when the checkpoint is touched, plus a gentle snap echo.
  if (flat) {
    fx.shape(solidRing, {
      name: 'ring', space: 'ground', dur: 0.62, size: ringR * ROOM,
      color: 'good', color2: hot, glow: 0,
      p: { radius: ramp(0.12 / ROOM, 0.96 / ROOM, ease.outCubic), width: ramp(0.14 / ROOM, 0) },
    });
    fx.shape(solidRing, {
      name: 'ring', space: 'ground', at: rise, dur: 0.44, size: ringR * 0.76 * ROOM,
      color: 'gold', color2: hot, glow: 0,
      p: { radius: ramp(0.18 / ROOM, 0.92 / ROOM, ease.outCubic), width: ramp(0.1 / ROOM, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'ring', space: 'ground', dur: 0.66, size: ringR * ROOM,
      color: 'good', color2: hot, glow: 0.85, alpha: fall(0.25, ease.out),
      p: { radius: ramp(0.1 / ROOM, 0.96 / ROOM, ease.outCubic), width: ramp(0.13 / ROOM, 0.025 / ROOM, ease.out), bloom: 0.7 },
    });
    fx.shape(ring, {
      name: 'ring', space: 'ground', at: rise, dur: 0.5, size: ringR * 0.78 * ROOM,
      color: 'gold', color2: hot, glow: 0.75, alpha: keys([0, 0], [0.15, 0.65], [1, 0]),
      p: { radius: ramp(0.16 / ROOM, 0.94 / ROOM, ease.outCubic), width: ramp(0.09 / ROOM, 0.02 / ROOM, ease.out), bloom: 0.6 },
    });
  }

  // ---- 2. Vertical light pole rising from the origin to `poleHeight` in `riseTime` s, holding, then thinning cleanly.
  const poleDur = 1.24;
  const uPoleTop = Math.min(0.48, rise / poleDur);
  const poleW = (soft ? 0.068 : 0.08 * Math.sqrt(chunk)) * Math.sqrt(fScale);
  fx.ribbon({
    name: 'pole', dur: poleDur, segments: 12,
    path: (s) => [0, s * H],
    head: (u) => ease.outCubic(Math.min(1, u / Math.max(uPoleTop, 0.05))),
    tail: 0,
    width: keys([0, poleW * 0.9], [uPoleTop, poleW], [0.76, poleW * 0.85], [0.96, 0]),
    taper: (s) => 0.72 + 0.28 * Math.sin(s * Math.PI),
    color: ['good', 'good', hot],
    alpha: flat ? 1 : keys([0, 0.9], [0.72, 0.85], [1, 0]),
    glow: soft ? 0.88 : 0.15,
  });

  // ---- 3. The flag: runs up the pole furled as a slim ribbon of light, snaps open at the top rippling pole-to-tip,
  // settles into a gentle breeze wave, and fades cleanly before 1.3 s so the top finial dot glows on alone.
  const flagDur = 1.28;
  const uTop = Math.min(0.48, rise / flagDur);
  const uSnapEnd = Math.min(0.7, uTop + 0.14);
  const uFadeStart = 0.76;
  const flagQuad = 0.68 * fScale;
  const flagAnchorX = 0.78 * flagQuad;
  const flagTopY = H - 0.3 * flagQuad;
  const flagStartY = Math.min(flagTopY * 0.2, 0.2 * flagQuad);

  fx.shape(checkpointFlag, {
    name: 'flag', dur: flagDur,
    pos: (u) => {
      const climb = ease.outCubic(Math.min(1, u / Math.max(uTop, 0.05)));
      return [flagAnchorX, flagStartY + (flagTopY - flagStartY) * climb];
    },
    size: (u) => (flat && u > 0.91 ? 0 : flagQuad),
    color: 'good', color2: hot, color3: 'gold',
    glow: soft ? 0.78 : 0.12,
    alpha: flat ? 1 : keys([0, 0.65], [0.08, 0.95], [uFadeStart, 0.92], [1, 0]),
    p: {
      unfurl: (u) => {
        if (u < uTop) return 0.16 + 0.12 * ease.out(u / Math.max(uTop, 0.05));
        if (u < uSnapEnd) return 0.28 + 0.72 * ease.outBack((u - uTop) / Math.max(uSnapEnd - uTop, 0.05));
        // On flat themes furl briskly back toward the pole instead of shrinking into a tiny floating flag.
        if (flat && u > uFadeStart) return Math.max(0, 1 - ease.in((u - uFadeStart) / (0.91 - uFadeStart)));
        return 1;
      },
      height: (u) => {
        const base = 0.44;
        if (u < uTop) return base * (0.62 + 0.38 * ease.out(u / Math.max(uTop, 0.05)));
        if (flat && u > 0.85) return base * Math.max(0, 1 - (u - 0.85) / 0.06);
        return base;
      },
      cut,
      wave: (u) => {
        if (u < uTop) return 0.03 * waveAmt;
        const sinceSnap = (u - uTop) / Math.max(1 - uTop, 0.1);
        // Strong whip right on snap, settling into a calm gentle wave.
        const whip = 0.12 * Math.exp(-sinceSnap * 4.5);
        return Math.min(0.24, (0.085 + whip) * waveAmt);
      },
      phase: (u) => (calm ? u * 3.5 : u * 11.5),
      freq: 5.2,
      ripple: (u) => (u < uTop ? 0 : Math.min(1.4, ((u - uTop) / 0.24) * 1.15)),
      flash: (u) => (u < uTop ? 0.35 : Math.max(0, 1 - (u - uTop) / 0.28)),
    },
  });

  // ---- 4. Top finial dot: pops bright when the flag reaches the top, then lingers as a faint glowing dot after the flag fades.
  const finialAt = Math.max(0, rise - 0.02);
  const finialDur = DURATION - finialAt - 0.02;
  if (soft) {
    fx.shape(glow, {
      name: 'finial', at: finialAt, dur: finialDur, pos: [0, H],
      size: keys([0, 0.1 * fScale], [0.08, 0.44 * fScale], [0.28, 0.26 * fScale], [0.88, 0.2 * fScale], [1, 0.04 * fScale]),
      color: 'good', color2: hot, glow: 1,
      alpha: keys([0, 0], [0.06, 0.95], [0.3, 0.68], [0.86, 0.48], [1, 0]),
      p: { power: 1.85 },
    });
  }
  fx.shape(disc, {
    name: 'finial', at: finialAt, dur: finialDur, pos: [0, H],
    size: keys([0, 0.04 * fScale], [0.08, 0.15 * fScale], [0.25, 0.098 * fScale], [0.88, 0.085 * fScale], [0.98, 0]),
    color: 'gold', color2: hot, glow: soft ? 0.92 : 0.15,
    alpha: flat ? 1 : keys([0, 0.6], [0.08, 1], [0.3, 0.85], [0.88, 0.68], [1, 0]),
    p: { radius: 0.72, bloom: soft ? 0.65 : 0 },
  });

  // ---- 5. Motes rising gently around the vertical pole with real buoyant gravity.
  const moteCount = Math.round(fx.p.motes * fx.intensity);
  if (moteCount > 0) {
    fx.sprites({
      name: 'motes', at: 0.04, sprite: 'mote', count: moteCount, emit: 0.65,
      life: [0.4, 0.62],
      from: { shape: 'box', w: 0.4 * fScale, h: H * 0.85, at: [0, H * 0.46] },
      dir: UP, spread: 0.48, speed: [0.35, 0.9], drag: 1.4, gravity: -2.0,
      wobble: { amp: calm ? 0.03 : 0.12, freq: 2.0 },
      size: [0.045, 0.075],
      sizeOver: keys([0, 0.25], [0.18, 1], [0.72, 0.78], [0.95, 0]),
      alphaOver: flat ? 1 : fade(0.12, 0.38),
      color: goodToGold, glow: soft ? 0.95 : 0.2,
    });
  }

  // ---- 6. Cheerful sparkles popping cleanly around the top of the pole the instant the flag snaps open.
  const sparkCount = Math.round(fx.p.sparkles * fx.intensity);
  if (sparkCount > 0) {
    fx.sprites({
      name: 'sparkles', at: Math.max(0, rise - 0.01), sprite: 'flare', count: sparkCount, emit: 0.04,
      life: [0.28, 0.5],
      from: { shape: 'ring', r: 0.18 * fScale, at: [0, H] },
      speed: calm ? [0.8, 1.6] : [1.8, 3.6], drag: 4.0, gravity: -1.4,
      size: pixel ? [0.08 * fScale, 0.13 * fScale] : [0.1 * fScale, 0.18 * fScale],
      sizeOver: keys([0, 0.25], [0.18, 1], [0.7, 0.72], [0.95, 0]),
      rot: [0, 1.5], spin: calm ? 0 : [-3.5, 3.5],
      alphaOver: flat ? 1 : fade(0.06, 0.35),
      color: [hot, 'gold', 'good'], glow: soft ? 0.95 : 0.2,
    });
  }

  // ---- 7. Warm checkpoint light, bright two-note chime, and gentle snap zoom.
  fx.light({
    name: 'light', pos: [0, H * 0.72], dur: 1.38, color: 'good',
    intensity: keys([0, 0.85 * k], [uTop, 1.45 * k], [0.45, 0.7 * k], [1, 0]),
    radius: Math.max(2.5, ringR * 2.4),
  });

  // Two-note bright chime: first note on touch, bright fourth higher as the flag snaps open.
  fx.sound('coin', { volume: 0.7, pitch: 1.0 });
  fx.sound('rise', { volume: 0.32, pitch: 1.25 });
  fx.sound('sparkle', { at: rise, volume: 0.85, pitch: 1.335 });
  if (!calm) fx.feel({ at: rise, zoom: 0.018 });
}

export default defineEffect({
  id: 'reward.checkpoint',
  title: 'Checkpoint reached',
  category: 'reward',
  use: 'The player reaches a checkpoint or save post: place it at the base of the post on the ground so the flag runs up and snaps open overhead.',
  find: {
    en: ['checkpoint', 'save point', 'flag', 'flagpole', 'progress saved', 'checkpoint flag', 'banner', 'respawn point'],
    zh: ['存档点', '检查点', '旗帜', '进度保存', '复活点', '升旗'],
  },
  events: ['checkpoint', 'respawn'],
  timing: 'once',
  duration: DURATION,
  extent: 1.9,
  center: [0, 0.75],
  // At poleHeight 2.5, ringSize 1.9, flagSize 1.6, the rising sparkles/motes and wide floor ring reach ~3.4 units from center.
  extentMax: 3.6,
  source: 'platformers/flag-unfurls-on-touch',
  params: {
    poleHeight: { default: 1.5, min: 0.8, max: 2.5, about: 'Height the flag runs up the vertical pole in units; 1.5 stands just above a character.' },
    ringSize: { default: 1.05, min: 0.45, max: 1.9, about: 'Radius of the checkpoint ring spreading on the floor, in units.' },
    flagSize: { default: 1, min: 0.5, max: 1.6, about: 'Overall size of the snapping pennant flag: 0.5 a tiny marker, 1.6 a grand banner.' },
    swallowtail: { default: 0.35, min: 0, max: 1, about: 'Shape of the flag fly end: 0 is a pointed triangular pennant, 1 is a notched swallowtail banner.' },
    wave: { default: 1, min: 0.15, max: 2.2, about: 'Strength of the cloth ripple and breeze wave across the flag.' },
    motes: { default: 14, min: 0, max: 32, about: 'How many bright motes drift up along the pole.' },
    sparkles: { default: 7, min: 0, max: 18, about: 'Sparkles that burst around the top of the pole when the flag snaps open.' },
    riseTime: { default: 0.3, min: 0.14, max: 0.52, about: 'Seconds the flag takes to run up the pole before snapping open at the top.' },
  },
  variants: {
    golden: {
      about: 'A royal victory banner: a tall golden swallowtail flag with a wide floor ring and lavish top sparkles.',
      colors: ['#ffd23f', '#ff8c1a', '#fff7cc'],
      params: { poleHeight: 2.1, flagSize: 1.35, swallowtail: 0.9, ringSize: 1.5, sparkles: 15, motes: 22 },
      pitch: 1.1,
    },
    cyber: {
      about: 'A fast cyan holographic save point: a snappy pointed pennant racing up quickly with diamond motes.',
      colors: ['#3cf0ff', '#1b5cff', '#e6ffff'],
      shapes: { mote: 'diamond' },
      params: { riseTime: 0.16, swallowtail: 0, wave: 1.6, motes: 24, sparkles: 10 },
      pitch: 1.25,
    },
    mini: {
      about: 'A compact micro checkpoint for tight levels: a short pole, small pennant, tight ring and quiet chime.',
      params: { poleHeight: 0.95, flagSize: 0.62, ringSize: 0.6, motes: 6, sparkles: 4 },
      volume: 0.7, pitch: 1.3,
    },
    campfire: {
      about: 'A warm amber sanctuary marker: a slow, deeply rippling banner rising gently with no floor ring or sparkles.',
      colors: ['#ff9436', '#c93b14', '#fff0c8'],
      speed: 0.8,
      params: { riseTime: 0.46, wave: 1.8, swallowtail: 0.65, motes: 26, sparkles: 0 },
      parts: { ring: { off: true }, sparkles: { off: true } },
      pitch: 0.85,
    },
    windy: {
      about: 'A brisk mountain summit flag: a large banner snapping hard in a strong breeze with lively drifting motes.',
      wind: 3.5,
      params: { poleHeight: 2.0, flagSize: 1.3, wave: 2.1, swallowtail: 0.75, motes: 20, sparkles: 12 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
