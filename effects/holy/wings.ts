import { bump, defineEffect, ease, fade, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { holyWings } from '../../shapes/wings.ts';

type Params = 'span' | 'beatRate' | 'beatDepth' | 'feathers' | 'arch' | 'shedRate' | 'motes' | 'rootGlow';

/** Two seconds per wingbeat cycle: 30 frames at 15 fps (toon) and 24 frames at 12 fps (pixel) for stutter-free loops. */
const PERIOD = 2;
/** Unfolding duration from shoulders to full wingspan. */
const OPEN = 0.5;
/** Closing window after stop(): wings fold inward and break into drifting feathers. */
const RELEASE = 0.85;

/** Shared builder for full and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const span = fx.p.span;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const coarse = fx.look.theme.pixel > 0;
  const darkBg = fx.look.backdrop === 'dark';

  const beats = calm ? 0 : Math.round(fx.p.beatRate);
  const beatAmp = calm ? 0 : 0.24 * fx.p.beatDepth;
  const feathers = Math.round(fx.p.feathers);
  const arch = fx.p.arch;
  const rootGlow = fx.p.rootGlow;

  // Quad framing: wide aspect matches soaring symmetrical wings with margin so halos never clip at the quad border.
  const quadW = span * 1.22;
  const quadH = span * 0.82;
  const wingPos: readonly [number, number] = [0, 0.22 * (span / 2.2)];

  const plumePaint: readonly Role[] = ['core', 'gold', 'secondary'];

  const wingCommon = { feathers, arch, bloom: soft ? 1 : 0 };
  // On stop: wings sweep inward to fold over the first half of the release, then shrink cleanly away as feathers break free.
  const foldClose = {
    size: keys([0, 1], [0.46, 0.65], [0.64, 0]),
    alpha: keys([0, 1], [0.54, 1], [0.66, 0]),
    p: { open: keys([0, 1], [0.54, 0.08]) },
  };
  const particleClose = soft
    ? { alpha: keys([0, 1], [0.75, 0.1], [0.9, 0]), size: keys([0, 1], [0.9, 0.45]) }
    : { size: keys([0, 1], [0.38, 0]), alpha: keys([0, 1], [0.42, 0]) };

  const breathe = pulse(Math.max(1, beats));

  // ---- 1. Radiance: soft light filling the space between the two wings and warming their roots.
  if (soft) {
    const glowW = 0.68 * span * (0.65 + 0.35 * rootGlow);
    const glowH = 0.68 * span * (0.65 + 0.35 * rootGlow);
    fx.shape(glow, {
      name: 'radiance',
      loop: false,
      dur: OPEN,
      pos: [0, wingPos[1] - 0.02],
      size: [ramp(0.25, glowW, ease.outCubic), ramp(0.25, glowH, ease.outCubic)],
      color: 'secondary',
      color2: 'gold',
      glow: 0.72,
      alpha: (u) => (darkBg ? 0.34 : 0.24) * Math.min(1.4, rootGlow) * ease.outCubic(u),
      p: { radius: 0.92, power: 1.75 },
    });
    fx.shape(glow, {
      name: 'radiance',
      at: OPEN,
      pos: [0, wingPos[1] - 0.02],
      size: [glowW, glowH],
      color: 'secondary',
      color2: 'gold',
      glow: 0.72,
      alpha: (u) => (darkBg ? 0.32 : 0.22) * Math.min(1.4, rootGlow) * (calm ? 1 : 0.86 + 0.14 * breathe(u)),
      p: { radius: 0.92, power: 1.75 },
      close: { size: keys([0, 1], [0.68, 0.22], [0.84, 0]), alpha: keys([0, 1], [0.78, 0]) },
    });
  }

  // ---- 2. Opening unfold (0 .. 0.5 s): wings sweep open and upward from the shoulders, handing off seamlessly to standing.
  // Flat themes open by growing solid from the roots (no low-alpha checkerboard in pixel art).
  const openCurve = ramp(0.08, 1, ease.outCubic);
  const introBeat = ramp(0, beatAmp, ease.inOut);
  const introW = soft ? quadW : ramp(quadW * 0.28, quadW, ease.outCubic);
  const introH = soft ? quadH : ramp(quadH * 0.28, quadH, ease.outCubic);

  fx.shape(holyWings, {
    name: 'wings',
    loop: false,
    dur: OPEN,
    pos: wingPos,
    size: [introW, introH],
    color: 'gold',
    color2: 'core',
    color3: 'secondary',
    glow: 0.52,
    alpha: soft ? fade(0.14, 0) : 1,
    p: { ...wingCommon, tier: 0, open: openCurve, beats: 0, beatAmp: introBeat },
  });
  fx.shape(holyWings, {
    name: 'plumes',
    loop: false,
    dur: OPEN,
    pos: wingPos,
    size: [introW, introH],
    color: 'gold',
    color2: 'core',
    color3: 'primary',
    glow: 0.62,
    alpha: soft ? (u) => 0.84 * fade(0.18, 0)(u) : 1,
    p: { ...wingCommon, tier: 1, open: openCurve, beats: 0, beatAmp: introBeat },
  });

  // ---- 3. Standing wings (0.5 s onward): layered primary feathers + brighter inner coverts beating slowly every 2 s.
  fx.shape(holyWings, {
    name: 'wings',
    at: OPEN,
    pos: wingPos,
    size: [quadW, quadH],
    color: 'gold',
    color2: 'core',
    color3: 'secondary',
    glow: 0.52,
    p: { ...wingCommon, tier: 0, open: 1, beats, beatAmp },
    close: foldClose,
  });
  fx.shape(holyWings, {
    name: 'plumes',
    at: OPEN,
    pos: wingPos,
    size: [quadW, quadH],
    color: 'gold',
    color2: 'core',
    color3: 'primary',
    glow: 0.62,
    alpha: soft ? 0.84 : 1,
    p: { ...wingCommon, tier: 1, open: 1, beats, beatAmp },
    close: foldClose,
  });

  // ---- 4. Shedding feathers of light: drift down under real gravity, sway lazily, spin and fade.
  // Longest life (2 s) equals PERIOD so the stream closes cleanly on loops.
  const shedRate = fx.p.shedRate * fx.intensity;
  const featherSize: readonly [number, number] = coarse ? [0.08, 0.115] : [0.08, 0.125];
  const shedBox = { shape: 'box' as const, w: span * 1.65, h: span * 0.6, at: [0, wingPos[1] + 0.12] as const };

  if (shedRate > 0) {
    fx.sprites({
      name: 'feathers',
      at: OPEN * 0.55,
      sprite: 'petal',
      rate: shedRate,
      life: [1.3, PERIOD],
      from: shedBox,
      dir: -Math.PI / 2,
      spread: 1.5,
      speed: [0.16, 0.58],
      gravity: 1.15,
      drag: 1.85,
      wobble: calm ? undefined : { amp: 0.26, freq: 1.25 },
      size: featherSize,
      sizeOver: keys([0, 0.35], [0.14, 1], [0.76, 0.9], [1, 0.15]),
      aspect: [2.0, 2.8],
      rot: [0, TAU],
      spin: calm ? 0 : [-2.6, 2.6],
      color: plumePaint,
      alphaOver: fade(0.12, 0.32),
      glow: 0.8,
      close: particleClose,
    });
  }

  // Opening fan burst of light feathers as the wings sweep open.
  fx.sprites({
    name: 'feathers',
    loop: false,
    at: 0.14,
    sprite: 'petal',
    count: Math.round((5 + fx.p.shedRate * 0.45) * k),
    emit: 0.28,
    life: [0.75, 1.2],
    from: { shape: 'box', w: span * 1.2, h: span * 0.5, at: [0, wingPos[1] + 0.1] },
    dir: Math.PI / 2,
    spread: 2.3,
    speed: [0.55, 1.4],
    gravity: 1.35,
    drag: 2.0,
    wobble: calm ? undefined : { amp: 0.2, freq: 1.3 },
    size: featherSize,
    sizeOver: bump(0.22),
    aspect: [2.0, 2.8],
    rot: [0, TAU],
    spin: calm ? 0 : [-2.8, 2.8],
    color: plumePaint,
    alphaOver: fade(0.1, 0.38),
    glow: 0.85,
    close: particleClose,
  });

  // ---- 5. Luminous motes rising gently from the bright shoulder roots and wing arches.
  const moteRate = fx.p.motes * fx.intensity;
  if (moteRate > 0) {
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: moteRate,
      life: [1.1, PERIOD],
      from: { shape: 'box', w: span * 1.25, h: span * 0.48, at: [0, wingPos[1] - 0.05] },
      dir: Math.PI / 2,
      spread: 0.9,
      speed: [0.25, 0.65],
      gravity: -0.65,
      drag: 0.85,
      wobble: calm ? undefined : { amp: 0.12, freq: 1.1 },
      size: [0.052, 0.09],
      sizeOver: keys([0, 0.3], [0.16, 1], [0.78, 0.85], [1, 0.15]),
      color: ['core', 'gold', 'gold'],
      alphaOver: fade(0.14, 0.3),
      glow: 0.9,
      close: particleClose,
    });
  }

  // ---- 6. Stop ending: wings fold in (foldClose above) and break into a graceful flurry of spinning feathers and motes.
  const stopShrink = keys([0, 0.45], [0.16, 1], [0.72, 0.85], [1, 0]);
  fx.sprites({
    name: 'feathers',
    when: 'stop',
    at: 0.02,
    sprite: 'petal',
    count: Math.round((16 + fx.p.shedRate * 0.85) * k),
    emit: 0.2,
    life: [0.32, 0.46],
    from: { shape: 'box', w: span * 1.45, h: span * 0.65, at: [0, wingPos[1] + 0.04] },
    dir: -Math.PI / 2,
    spread: 2.8,
    speed: [0.55, 1.55],
    gravity: 1.5,
    drag: 1.75,
    wobble: calm ? undefined : { amp: 0.18, freq: 1.8 },
    size: [featherSize[0] * 1.08, featherSize[1] * 1.12],
    sizeOver: stopShrink,
    aspect: [2.1, 2.9],
    rot: [0, TAU],
    spin: calm ? 0 : [-3.8, 3.8],
    color: plumePaint,
    alphaOver: soft ? fade(0.08, 0.4) : fade(0.06, 0),
    glow: 0.85,
  });
  fx.sprites({
    name: 'motes',
    when: 'stop',
    at: 0.04,
    sprite: 'mote',
    count: Math.round((12 + fx.p.motes * 0.4) * k),
    emit: 0.18,
    life: [0.28, 0.42],
    from: { shape: 'box', w: span * 1.15, h: span * 0.5, at: [0, wingPos[1]] },
    dir: Math.PI / 2,
    spread: 2.2,
    speed: [0.5, 1.4],
    gravity: -0.5,
    drag: 1.4,
    size: [0.052, 0.088],
    sizeOver: stopShrink,
    color: ['core', 'gold'],
    alphaOver: soft ? fade(0.08, 0.4) : fade(0.06, 0),
    glow: 0.95,
  });

  // ---- 7. Warm light between the wings for 3D / lit hosts.
  fx.light({
    name: 'light',
    pos: [0, wingPos[1]],
    color: 'gold',
    intensity: (u) => (0.65 + 0.25 * rootGlow) * (calm ? 1 : 0.85 + 0.15 * breathe(u)),
    radius: span * 1.8,
    close: { alpha: keys([0, 1], [0.8, 0]) },
  });

  // ---- 8. Sound: sweeping unfold + holy chord on start; sparkling dissolve + gentle fold whoosh on stop.
  fx.sound('whoosh', { volume: 0.55, pitch: 0.82 });
  fx.sound('heal', { at: 0.08, volume: 0.48, pitch: 1.12 });
  fx.sound('sparkle', { when: 'stop', volume: 0.5, pitch: 1.08 });
  fx.sound('whoosh', { when: 'stop', at: 0.05, volume: 0.35, pitch: 1.2 });
}

export default defineEffect({
  id: 'holy.wings',
  title: 'Wings of light',
  category: 'holy',
  kind: 'figure',
  objects: ['wings', 'plumes'],
  use: 'Two great wings of light unfold behind a character, beat slowly while shedding feathers, and fold into feathers when stopped: play it at the character\'s back.',
  find: {
    en: ['wings of light', 'angel wings', 'holy wings', 'seraph wings', 'light wings', 'divine wings', 'feathered wings', 'ascension wings'],
    zh: ['光之翼', '天使之翼', '圣翼', '光翼', '羽翼', '圣光翅膀', '翅膀'],
  },
  events: [],
  timing: 'sustained',
  duration: PERIOD,
  attack: 0.18,
  release: RELEASE,
  extent: 3.05,
  center: [0, 0.05],
  extentMax: 4.8,
  params: {
    span: { default: 2.2, min: 1.1, max: 3.6, about: 'Half-wingspan of one wing in units; 2.2 gives a grand 4.4-unit wingspan behind a character.' },
    beatRate: { default: 1, min: 0, max: 3, about: 'Wingbeats per 2 s cycle: 0 holds the wings poised and still, 1 beats slowly, 3 flutters briskly. Rounded to a whole number.' },
    beatDepth: { default: 1, min: 0.2, max: 2, about: 'How deeply the wings sweep up and down on each beat.' },
    feathers: { default: 7, min: 4, max: 8, about: 'Number of layered feather strokes per wing tier; rounded to a whole number.' },
    arch: { default: 1, min: 0.4, max: 1.6, about: 'How steeply the wing crests arch upward above the shoulders: 0.4 spreads wide, 1.6 soars skyward.' },
    shedRate: { default: 10, min: 0, max: 24, about: 'Feathers of light shed per second while the wings beat; 0 keeps the air clear.' },
    motes: { default: 14, min: 0, max: 36, about: 'Luminous motes rising gently from the wing roots per second.' },
    rootGlow: { default: 1, min: 0.2, max: 2, about: 'Strength and spread of the soft glow filling the space between the wings.' },
  },
  variants: {
    seraph: {
      about: 'Radiant golden seraphic wings: huge eight-feathered wings arched steeply skyward with lush shedding feathers and warm light.',
      colors: ['#ffd859', '#ff9824', '#fff7d1'],
      glow: 1.25,
      params: { span: 3.1, feathers: 8, arch: 1.45, shedRate: 16, rootGlow: 1.5 },
    },
    valkyrie: {
      about: 'Swift cyan-silver battle wings: sleek, fast-beating six-feathered wings with brisk motes and no central glow.',
      colors: ['#7ce8ff', '#2878c8', '#eefbff'],
      params: { span: 2.4, beatRate: 2, beatDepth: 1.35, arch: 1.2, feathers: 6, rootGlow: 0.4 },
      parts: { radiance: { off: true } },
    },
    fallen: {
      about: 'Dark violet-crimson fallen wings: wide, low-arched plumes beating heavily with bright rose inner coverts.',
      colors: ['#a83dff', '#420d5e', '#ff5ea8'],
      glow: 0.7,
      params: { span: 2.8, arch: 0.6, beatDepth: 1.4, feathers: 7, motes: 22 },
      parts: { plumes: { colors: '#ff427a' } },
    },
    cherub: {
      about: 'Compact golden-rose wings for a small fairy or companion: half the span, brisk flutter and five light feathers.',
      colors: ['#ffb8d2', '#e06496', '#fff2f7'],
      params: { span: 1.2, beatRate: 3, feathers: 5, shedRate: 4, motes: 8 },
    },
    tropicalMolt: {
      about: 'Bright teal and pink feathers sprout in two fans and drift loose as the wings beat.',
      colors: ['#ff3085', '#00c6ba', '#ffbf32', '#fff065'],
      glow: 0.72,
      speed: 0.8,
      params: { span: 1.85, arch: 1.3, feathers: 6, beatDepth: 0.65, shedRate: 16 },
      parts: {
        plumes: { colors: '#ff408a', size: 0.8 },
        feathers: { size: 2, colors: ['#ff86c6', '#50fff3', '#ffce38', '#fff6a0'] },
        motes: { off: true },
        radiance: { off: true },
      },
    },
    poised: {
      about: 'Solemn, still wings of light held wide without beating, shedding only a quiet trickle of feathers.',
      params: { beatRate: 0, arch: 1.15, shedRate: 5, motes: 6 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
