import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { beamColumn, beamFlare, beamRing } from '../../shapes/beam-column.ts';

type Param = 'width' | 'height' | 'rings' | 'motes' | 'streaks' | 'lift' | 'floorRing' | 'flutes';

const UP = Math.PI / 2;
const DURATION = 1.2;
const COL_DUR = 1.08;
const cs = (sec: number): number => sec / COL_DUR;
// Room around rings and flares so soft outer glow never clips at the quad edge.
const ROOM = 1.25;
const RING_ROOM = 1.65;
const FLARE_ROOM = 1.65;

/**
 * Shared builder for both normal and reduced-motion versions.
 * `calm` slows the internal scroll, removes the fast drop-slam and high-speed streaks, and keeps gentle motion.
 */
function buildBeamOut(fx: Fx<Param>, calm: boolean): void {
  const W = fx.p.width;
  const H = fx.p.height;
  const lift = fx.p.lift;
  const ringCount = Math.round(fx.p.rings);
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;

  // ---- 1. The column of light: falls onto the character in 0.15 s, holds while the body breaks up,
  //         narrows to a bright thread from 0.70 s, and vanishes cleanly at the top by 1.08 s.
  //         Keeps full alpha until vanishing by width and lift so pixel themes never dither into dashed lines.
  const colHalfW = W * 0.5 * 1.95;
  const colBottom = -(0.30 / 1.70) * H;
  const colHalfH = (H - colBottom) * 0.5;
  const colCenterY = colBottom + colHalfH;
  const fullUvW = 0.5 / 0.975;

  const colWidth = calm
    ? keys(
      [0, 0.12 * fullUvW],
      [cs(0.18), fullUvW],
      [cs(0.70), fullUvW],
      [cs(0.92), 0.14 * fullUvW],
      [cs(1.03), 0.05 * fullUvW],
      [1, 0],
    )
    : keys(
      [0, 0.36 * fullUvW],
      [cs(0.14), 0.52 * fullUvW],
      [cs(0.18), 1.06 * fullUvW],
      [cs(0.28), fullUvW],
      [cs(0.38), 1.08 * fullUvW],
      [cs(0.68), 0.94 * fullUvW],
      [cs(0.88), 0.14 * fullUvW],
      [cs(1.01), 0.06 * fullUvW],
      [1, 0],
    );

  const colDrop = calm
    ? 1
    : (u: number): number => (u >= cs(0.15) ? 1 : ease.outCubic(u / cs(0.15)));

  const colLift = calm
    ? (u: number): number => (u <= cs(0.82) ? 0 : ease.in((u - cs(0.82)) / (1 - cs(0.82))))
    : (u: number): number => (u <= cs(0.84) ? 0 : ease.inCubic((u - cs(0.84)) / (1 - cs(0.84))));

  const colFlare = keys(
    [0, 0],
    [cs(0.15), 0.35],
    [cs(0.35), 1],
    [cs(0.60), 0.25],
    [cs(0.80), 0],
  );

  // Soft themes fade smoothly at the very end; flat themes stay solid until physical width/lift hit 0.
  const colAlpha = calm
    ? (soft ? keys([0, 0], [cs(0.14), 0.9], [cs(0.84), 0.9], [1, 0]) : keys([0, 0.95], [0.97, 0.95], [1, 0]))
    : (soft ? keys([0, 0.95], [cs(0.90), 0.95], [1, 0]) : keys([0, 0.96], [0.97, 0.96], [1, 0]));

  fx.shape(beamColumn, {
    name: 'column',
    at: 0,
    dur: COL_DUR,
    pos: [0, colCenterY],
    size: [colHalfW, colHalfH],
    color: 'core',
    color2: 'primary',
    color3: 'secondary',
    alpha: colAlpha,
    glow: 0.85,
    p: {
      halfW: colWidth,
      drop: colDrop,
      lift: colLift,
      flutes: fx.p.flutes,
      flow: calm ? 0.35 : 3.2 * lift,
      flare: colFlare,
      bloom: 1,
    },
  });

  // ---- 2. Floor ring: snaps open when the column lands at 0.14 s, anchors the base, then contracts inward.
  const floorBaseR = W * 0.68 * fx.p.floorRing;
  // Expanding impact shockwave ring on touchdown.
  fx.shape(ring, {
    name: 'floorRing',
    space: 'ground',
    at: 0.13,
    dur: 0.34,
    size: floorBaseR * 1.32 * ROOM * k,
    color: 'accent',
    color2: 'core',
    alpha: fall(0.22, ease.out),
    glow: 0.85,
    p: {
      radius: ramp(0.28 / ROOM, 0.96 / ROOM, ease.outCubic),
      width: ramp((0.14 * chunk) / ROOM, 0.015 / ROOM, ease.out),
      bloom: 0.9,
    },
  });
  // Standing base ring that shrinks cleanly to zero radius as the beam narrows (no flat-theme ghost).
  fx.shape(ring, {
    name: 'floorRing',
    space: 'ground',
    at: 0.12,
    dur: 0.82,
    size: floorBaseR * ROOM * k,
    color: 'accent',
    color2: 'core',
    alpha: keys([0, 0], [0.08, 0.95], [0.85, 0.92], [0.97, 0.85], [1, 0]),
    glow: 0.75,
    p: {
      radius: keys(
        [0, 0.32 / ROOM],
        [0.12, 0.84 / ROOM],
        [0.68, 0.84 / ROOM],
        [0.92, 0.16 / ROOM],
        [1, 0.01 / ROOM],
      ),
      width: keys(
        [0, (0.12 * chunk) / ROOM],
        [0.14, (0.095 * chunk) / ROOM],
        [0.72, (0.085 * chunk) / ROOM],
        [0.96, (0.03 * chunk) / ROOM],
        [1, 0],
      ),
      bloom: 0.8,
    },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'floorRing',
      space: 'ground',
      at: 0.13,
      dur: 0.80,
      size: floorBaseR * 1.25 * k,
      color: 'secondary',
      color2: 'primary',
      alpha: keys([0, 0], [0.1, 0.58], [0.65, 0.42], [1, 0]),
      glow: 1,
      p: { power: 1.7 },
    });
  }

  // ---- 3. Rising thin rings: orbit clearly outside the column width and sweep all the way up before it narrows.
  //         Quad is sized by RING_ROOM so the soft outer glow stays well inside the quad border.
  const ringSpan = 0.30;
  const ringDur = calm ? 0.44 : 0.42;
  const ringHalfW = W * 0.96 * RING_ROOM * k;
  const ringHalfH = ringHalfW * 0.34;
  for (let i = 0; i < ringCount; i += 1) {
    const frac = ringCount === 1 ? 0.4 : i / (ringCount - 1);
    const startAt = 0.16 + frac * ringSpan;
    const travelTop = H * (0.88 + 0.04 * (i % 2));
    fx.shape(beamRing, {
      name: 'rings',
      at: startAt,
      dur: ringDur,
      pos: (u) => {
        const travel = calm ? ease.smooth(u) * 0.78 + 0.06 : ease.inOut(u);
        return [0, 0.08 + travel * travelTop];
      },
      size: [ringHalfW, ringHalfH],
      color: 'core',
      color2: 'accent',
      color3: 'accent',
      alpha: keys([0, 0], [0.1, 0.98], [0.84, 0.94], [1, 0]),
      glow: 0.9,
      p: {
        radius: keys([0, 0.54 / RING_ROOM], [0.14, 0.84 / RING_ROOM], [0.78, 0.82 / RING_ROOM], [1, 0.22 / RING_ROOM]),
        width: keys([0, 0.012], [0.14, (0.135 * Math.sqrt(chunk)) / RING_ROOM], [0.80, (0.105 * Math.sqrt(chunk)) / RING_ROOM], [1, 0]),
        front: 0.42,
        bloom: 1,
      },
    });
  }

  // ---- 4. Body light-up: character silhouette flares as a bright vertical star around t = 0.35 s,
  //         then stretches upward into the rising motes.
  fx.shape(beamFlare, {
    name: 'bodyGlow',
    at: 0.16,
    dur: 0.42,
    pos: (u) => [0, 0.82 + 0.55 * ease.in(u)],
    size: [W * 0.68 * FLARE_ROOM * k, 1.15 * FLARE_ROOM * k],
    color: 'core',
    color2: 'accent',
    color3: 'primary',
    alpha: keys([0, 0], [0.22, 0.94], [0.46, 1], [0.82, 0.72], [1, 0]),
    glow: 0.95,
    p: {
      rx: keys([0, 0.12 / FLARE_ROOM], [0.42, 0.72 / FLARE_ROOM], [0.74, 0.38 / FLARE_ROOM], [1, 0]),
      ry: keys([0, 0.22 / FLARE_ROOM], [0.42, 0.88 / FLARE_ROOM], [0.82, 0.92 / FLARE_ROOM], [1, 0]),
      cross: keys([0, 0.35], [0.46, 0.78], [1, 0.95]),
      bloom: 1,
    },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'bodyGlow',
      at: 0.16,
      dur: 0.44,
      pos: (u) => [0, 0.88 + 0.45 * ease.out(u)],
      size: [W * 0.92 * k, 1.35 * k],
      color: 'primary',
      color2: 'core',
      alpha: keys([0, 0], [0.36, 0.68], [0.6, 0.45], [1, 0]),
      glow: 1,
      p: { power: 1.9 },
    });
  }

  // Signal to the game that the character has dissolved into light and should now be hidden.
  fx.signal('gone', 0.35);

  // ---- 5. Rising body motes: the body breaks into motes streaming all the way up inside the column over ~0.6 s.
  //         Driven primarily by negative (buoyant) gravity so the game's `gravity` and `wind` options control it.
  const moteAccel = (calm ? 1.5 : 3.2) * H * lift;
  const moteLaunch = (calm ? 0.2 : 0.44) * H * lift;
  fx.sprites({
    name: 'motes',
    sprite: 'mote',
    at: 0.18,
    emit: 0.34,
    count: fx.p.motes * n,
    life: [0.34, 0.50],
    from: { shape: 'box', w: W * 0.72, h: 1.35, at: [0, 0.78] },
    dir: UP,
    spread: 0.12,
    speed: [moteLaunch * 0.65, moteLaunch * 1.35],
    gravity: -moteAccel,
    drag: 0.35,
    wobble: calm ? undefined : { amp: W * 0.07, freq: 2.3 },
    size: [0.085, 0.15],
    sizeOver: keys([0, 0.28], [0.14, 1], [0.76, 0.84], [1, 0.06]),
    alphaOver: fade(0.08, 0.22),
    color: ['core', 'primary', 'secondary'],
    glow: 1,
  });

  // ---- 6. Upward energy streaks: crisp vertical needles rocketing up inside and around the column.
  if (!calm && fx.p.streaks >= 1) {
    const streakAccel = 3.8 * H * lift;
    const streakLaunch = 0.42 * H * lift;
    fx.sprites({
      name: 'streaks',
      sprite: 'spark',
      at: 0.16,
      emit: 0.48,
      count: fx.p.streaks * n,
      life: [0.22, 0.36],
      from: { shape: 'box', w: W * 0.92, h: Math.min(1.5, H * 0.35), at: [0, 0.72] },
      dir: UP,
      spread: 0.06,
      speed: [streakLaunch * 0.7, streakLaunch * 1.3],
      gravity: -streakAccel,
      drag: 0.6,
      rot: 'velocity',
      size: [0.055, 0.085],
      aspect: [3.2, 5.4],
      sizeOver: keys([0, 0.32], [0.18, 1], [0.76, 0.78], [1, 0]),
      alphaOver: fade(0.08, 0.22),
      color: ['core', 'accent'],
      glow: 1,
    });
  }

  // ---- 7. Dynamic light, camera feel, and timed sounds.
  fx.light({
    name: 'light',
    at: 0.04,
    dur: 1.04,
    pos: [0, 1.1],
    color: 'primary',
    intensity: keys([0, 0.3], [0.12, 1.4], [0.32, 2.2], [0.68, 1.1], [1, 0]),
    radius: W * 2.4 + 2.2,
  });

  fx.feel({ at: 0.14, shake: 0.14, zoom: -0.015 });
  fx.feel({ at: 0.35, shake: 0.09, zoom: 0.02 });

  fx.sound('zap', { at: 0.0, pitch: 1.2, volume: 0.55 });
  fx.sound('rise', { at: 0.14, pitch: 1.05, volume: 0.85 });
  fx.sound('sparkle', { at: 0.35, pitch: 1.15, volume: 0.55 });
  fx.sound('whoosh', { at: 0.88, pitch: 1.35, volume: 0.5 });
}

export default defineEffect({
  id: 'teleport.beam-out',
  title: 'Beam out',
  category: 'teleport',
  use: 'A character is teleported away up a column of light. Place it at their feet and hide the character on the "gone" signal.',
  find: {
    en: ['beam out', 'teleport out', 'transporter', 'warp out', 'recall', 'ascend', 'beam up', 'vanish beam'],
    zh: ['光柱传送', '传送离开', '回城光柱', '升天传送', '光束消失', '传走'],
  },
  events: ['teleport.out'],
  timing: 'once',
  duration: DURATION,
  extent: 2.9,
  center: [0, 1.8],
  // At height 6, width 2, lift 1.35 and floorRing 1.45, the rising motes reach ~6.5 above feet (4.7 above center)
  // and the widest floor shock ring reaches ~3.25 below feet (5.05 below center).
  extentMax: 5.2,
  elemental: true,
  params: {
    width: { default: 1.1, min: 0.55, max: 2.0, about: 'Width of the light column in units; 1.1 wraps a character one unit wide.' },
    height: { default: 4.2, min: 2.5, max: 6.0, about: 'Height of the light column above the character\'s feet, in units.' },
    rings: { default: 3, min: 1, max: 6, about: 'Number of thin rings that travel up the column; rounded to a whole number.' },
    motes: { default: 26, min: 6, max: 60, about: 'Number of light motes the character\'s body breaks into as they rise.' },
    streaks: { default: 14, min: 0, max: 36, about: 'Fast vertical energy streaks shooting up inside the column; 0 for none.' },
    lift: { default: 1, min: 0.5, max: 1.35, about: 'How strongly the motes and streaks accelerate upward inside the column.' },
    floorRing: { default: 1, min: 0.4, max: 1.45, about: 'Size of the landing ring on the floor, as a share of the column width.' },
    flutes: { default: 4, min: 0, max: 8, about: 'Number of bright vertical energy ribs flowing up inside the column; 0 gives a smooth beam.' },
  },
  variants: {
    sciFi: {
      about: 'A crisp cyan transporter beam with five tight rings, strong vertical ribs and rapid streaks.',
      colors: ['#38e8ff', '#1668d8', '#d6fbff'],
      params: { width: 1.0, rings: 5, flutes: 7, streaks: 24, lift: 1.25 },
    },
    holy: {
      about: 'A golden ascension column: wide, tall and serene, with abundant glowing motes and a broad floor halo.',
      colors: ['#ffd447', '#d47c12', '#fff7d1'],
      speed: 0.85,
      params: { width: 1.55, height: 5.2, motes: 44, floorRing: 1.35, flutes: 2 },
    },
    arcane: {
      about: 'A violet spell recall: a wide mystic ring on the ground, diamond motes and no electric streaks.',
      colors: ['#b85cff', '#4f189c', '#f0d4ff'],
      shapes: { mote: 'diamond' },
      params: { floorRing: 1.4, rings: 2, motes: 36, streaks: 0, flutes: 3 },
    },
    abduction: {
      about: 'An eerie emerald tractor beam: wide and slow, lifting the target up through heavy rings.',
      colors: ['#52ff7a', '#0c7a3e', '#d9ffe0'],
      speed: 0.72,
      params: { width: 1.75, rings: 4, lift: 0.65, flutes: 5 },
    },
    quick: {
      about: 'A rapid emergency recall: narrow, fast and stripped down to a tight beam with a single rising ring.',
      speed: 1.5,
      params: { width: 0.7, rings: 1, motes: 16, streaks: 18, floorRing: 0.75 },
      parts: { bodyGlow: { size: 0.75 } },
    },
  },
  build(fx) {
    buildBeamOut(fx, false);
  },
  reduced(fx) {
    buildBeamOut(fx, true);
  },
});
