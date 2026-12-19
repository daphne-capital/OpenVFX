import { bump, clamp01, defineEffect, ease, fade, keys, lerp, pulse, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { bargeWakeReflection, gunwaleHornLantern } from '../../shapes/light-barge-lantern-wake.ts';

type Param =
  | 'hornGlow'
  | 'swayRate'
  | 'swayArc'
  | 'lanternScale'
  | 'wakeSpread'
  | 'paneSlide'
  | 'haloReach'
  | 'emberRate';

// 5/3 s is a whole number of frames at both 12 fps (20 frames, pixel) and 15 fps (25 frames, toon),
// so the rocking barge lantern and wake ripples loop seamlessly with zero jump.
const PERIOD = 5 / 3;
const GROW = 0.26;
const RELEASE = 0.52;
const ROOM = 1.22;

function closeIn(e: number): number {
  if (e < 0.14) return 1 + 0.05 * ease.out(e / 0.14);
  const v = 1.05 * (1 - ease.in(Math.min(1, (e - 0.14) / 0.62)));
  return v < 0.05 ? 0 : v;
}

function buildLantern(fx: Fx<Param>, calm: boolean): void {
  const { hornGlow, swayRate, swayArc, lanternScale, wakeSpread, paneSlide, haloReach, emberRate } = fx.p;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const lightBg = fx.look.backdrop === 'light';
  const chunk = fx.look.chunk;
  const own = (part: string): boolean => fx.recoloured(part, true);

  // Integer cycle count per period ensures exact seamless loop continuity at u = 0 and u = 1.
  const cycles = calm ? 0 : Math.max(0, Math.round(swayRate));
  const arc = calm ? swayArc * 0.2 : swayArc;
  const breathe = pulse(1);

  // Rocking deck angle & lateral horn-pane light slide over one seamless period (0 at u=0 and u=1).
  const swayAngle = (u: number): number => {
    if (cycles === 0) return Math.sin(u * TAU) * arc * 0.15;
    return Math.sin(u * TAU * cycles) * arc;
  };
  const slideShift = (u: number): number => {
    if (cycles === 0) return Math.sin(u * TAU) * 0.2 * paneSlide;
    return Math.sin(u * TAU * cycles) * clamp01(0.58 + 0.34 * paneSlide);
  };
  const bobY = (u: number): number => {
    if (cycles === 0) return Math.sin(u * TAU) * 0.03 * lanternScale;
    return -Math.abs(Math.sin(u * TAU * cycles)) * 0.08 * lanternScale;
  };

  const lanternQuad = 1.48 * lanternScale;
  const lanternBaseY = 0.36 * lanternScale;
  const wakeY = -0.88 * lanternScale;
  const wakeW = 1.65 * lanternScale * wakeSpread;
  const wakeH = 0.74 * lanternScale * (0.7 + 0.3 * wakeSpread);

  const lanternPos = (u: number): [number, number] => [
    Math.sin(swayAngle(u)) * 0.44 * lanternScale,
    lanternBaseY + bobY(u),
  ];

  // Clean geometric close on stop() so flat/pixel themes never leave 1-pixel dots or grey ghosts.
  const lanternClose = flat
    ? { size: (e: number): number => (closeIn(e) < 0.24 ? 0 : closeIn(e)), p: { open: keys([0, 1], [0.6, 0.2], [0.85, 0]) } }
    : { size: closeIn, alpha: keys([0, 1], [0.7, 0.4], [1, 0]), p: { open: keys([0, 1], [0.6, 0.25], [0.9, 0]) } };

  const wakeClose = flat
    ? { size: (e: number): number => (closeIn(e) < 0.24 ? 0 : closeIn(e)) }
    : { size: closeIn, alpha: keys([0, 1], [0.75, 0.35], [1, 0]) };

  const shrinkOut = { size: keys([0, 1], [0.38, 0]) };

  // ---- 1. Wake reflection pool beneath the gunwale (opening -> looping -> close)
  fx.shape(bargeWakeReflection, {
    name: 'wakeGlow',
    loop: false,
    dur: GROW,
    pos: [0, wakeY],
    size: [
      (u) => wakeW * (0.25 + 0.75 * ease.out(u)),
      (u) => wakeH * (0.25 + 0.75 * ease.out(u)),
    ],
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    alpha: (u) => (u < 1 ? ease.out(u) : 0),
    glow: soft && !lightBg ? clamp01(0.18 + 0.16 * hornGlow) : 0,
    p: { scale: 1, shift: 0, glow: hornGlow, wave: Math.max(1, cycles) },
  });

  fx.shape(bargeWakeReflection, {
    name: 'wakeGlow',
    at: GROW,
    pos: (u) => [Math.sin(swayAngle(u)) * 0.32 * lanternScale, wakeY],
    size: [wakeW, wakeH],
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    alpha: (u) => 0.88 + 0.12 * breathe(u),
    glow: soft && !lightBg ? clamp01(0.2 + 0.16 * hornGlow) : 0,
    p: {
      scale: 1,
      shift: slideShift,
      glow: (u) => hornGlow * (0.9 + 0.15 * breathe(u)),
      wave: Math.max(1, cycles),
    },
    close: wakeClose,
  });

  // ---- 2. Gentle V-wake water ripple ribbons spreading behind the flat barge hull (both sides)
  const ribW = (0.075 + 0.028 * wakeSpread) * lanternScale * (soft ? 1.0 : 1.18);
  for (const side of [-1, 1] as const) {
    fx.ribbon({
      name: 'wakeRipples',
      at: GROW,
      path: (s, u) => {
        const rock = Math.sin(swayAngle(u)) * 0.25 * lanternScale;
        const reach = lerp(0.26, 1.16, s) * lanternScale * wakeSpread;
        const rippleWave = Math.sin(s * 8.0 - u * TAU * Math.max(1, cycles)) * 0.05 * lanternScale;
        return [
          rock * (1 - s * 0.45) + side * reach,
          wakeY - s * 0.28 * lanternScale + rippleWave,
        ];
      },
      width: (u) => ribW * (0.85 + 0.22 * breathe(u)),
      taper: (s) => Math.sin(s * Math.PI),
      color: ['accent', 'primary', 'secondary'],
      alpha: soft ? (u) => 0.62 + 0.24 * breathe(u) : 0.9,
      glow: soft && !lightBg ? 0.5 : 0,
      segments: 16,
      close: { size: keys([0, 1], [0.6, 0.18], [0.8, 0]), alpha: keys([0, 1], [0.75, 0]) },
    });
  }

  // ---- 3. Breathing lantern halo & scene light spilling off the gunwale
  const haloSize = (1.55 + 0.45 * haloReach) * lanternScale;
  if (soft) {
    fx.shape(glow, {
      name: 'lanternAura',
      at: GROW,
      pos: (u) => {
        const [lx, ly] = lanternPos(u);
        return [lx + slideShift(u) * 0.16 * lanternScale, ly - 0.04 * lanternScale];
      },
      size: [haloSize * 1.12, haloSize],
      color: 'primary',
      color2: 'accent',
      alpha: (u) => clamp01((0.18 + 0.14 * hornGlow) * (0.82 + 0.24 * breathe(u))) * (lightBg ? 0.5 : 1),
      glow: lightBg ? 0 : 0.72,
      p: { power: 1.7 },
      close: { size: closeIn, alpha: keys([0, 1], [0.75, 0]) },
    });
  }

  if (flat) {
    fx.shape(solidRing, {
      name: 'lanternAura',
      at: GROW,
      pos: lanternPos,
      size: haloSize * 0.72,
      color: 'accent',
      color2: 'primary',
      color3: 'secondary',
      glow: 0,
      p: {
        radius: (u) => 0.36 + 0.48 * ease.out(u),
        width: keys([0, 0], [0.16, 0.055 * chunk], [0.85, 0]),
      },
      close: { size: closeIn },
    });
  } else {
    fx.shape(ring, {
      name: 'lanternAura',
      at: GROW,
      pos: lanternPos,
      size: haloSize * 0.78 * ROOM,
      color: 'accent',
      color2: 'primary',
      color3: 'secondary',
      alpha: keys([0, 0], [0.22, clamp01(0.28 + 0.14 * hornGlow)], [0.92, 0]),
      glow: lightBg ? 0 : 0.65,
      p: {
        radius: (u) => (0.34 + 0.48 * ease.out(u)) / ROOM,
        width: (u) => lerp(0.08, 0.02, ease.out(u)) / ROOM,
        bloom: 0.55,
      },
      close: { size: closeIn },
    });
  }

  fx.light({
    name: 'lanternAura',
    at: GROW,
    pos: [0, lanternBaseY],
    color: 'primary',
    radius: (2.4 + 1.1 * haloReach) * lanternScale,
    intensity: (u) => (0.55 + 0.4 * hornGlow + 0.18 * breathe(u)) * fx.intensity,
  });

  // ---- 4. Gunwale horn lantern itself (opening smoothly -> swinging/seeping loop -> clean douse)
  fx.shape(gunwaleHornLantern, {
    name: 'lantern',
    loop: false,
    dur: GROW,
    pos: [0, lanternBaseY],
    size: (u) => lanternQuad * (0.28 + 0.72 * ease.outBack(u)),
    rot: 0,
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    alpha: (u) => (u < 1 ? 1 : 0),
    glow: soft && !lightBg ? clamp01(0.22 + 0.18 * hornGlow) : 0,
    p: {
      scale: 1,
      glow: (u) => hornGlow * ease.out(u),
      shift: 0,
      open: (u) => ease.out(u),
    },
  });

  fx.shape(gunwaleHornLantern, {
    name: 'lantern',
    at: GROW,
    pos: lanternPos,
    size: lanternQuad,
    rot: swayAngle,
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    alpha: 1,
    glow: soft && !lightBg ? clamp01(0.24 + 0.18 * hornGlow) : 0,
    p: {
      scale: 1,
      glow: (u) => hornGlow * (0.92 + 0.16 * breathe(u)),
      shift: slideShift,
      open: 1,
    },
    close: lanternClose,
  });

  // ---- 5. Warm rising oil-wick embers & night-mist motes above the lantern vent (buoyant negative gravity)
  if (emberRate >= 0.5) {
    const rate = Math.max(2, emberRate * (calm ? 0.45 : 1) * fx.intensity);
    const sz = (0.072 + 0.03 * lanternScale) * (soft ? 1.25 : 1.05);
    const riseSize = pix ? keys([0, 0.3], [0.2, 1], [0.76, 0.78], [1, 0]) : keys([0, 0.3], [0.2, 1], [0.78, 0.75], [1, 0.15]);

    fx.sprites({
      name: 'embers',
      sprite: 'mote',
      rate: rate * 0.65,
      life: [0.65, PERIOD * 0.85],
      from: { shape: 'box', w: 0.44 * lanternScale, h: 0.2 * lanternScale, at: [0, lanternBaseY + 0.48 * lanternScale] },
      dir: Math.PI / 2,
      spread: 0.7,
      speed: calm ? [0.25, 0.55] : [0.42, 0.95],
      gravity: calm ? -0.6 : -1.55,
      drag: 0.65,
      wobble: { amp: 0.09, freq: 1.5 },
      size: [sz * 0.75, sz * 1.35],
      sizeOver: riseSize,
      alphaOver: pix ? undefined : fade(0.14, 0.36),
      color: own('embers') ? ['primary', 'accent'] : ['accent', 'primary', 'secondary'],
      glow: soft && !lightBg ? 0.78 : 0,
      close: shrinkOut,
    });

    fx.sprites({
      name: 'embers',
      sprite: 'flare',
      rate: rate * 0.35,
      life: [0.45, PERIOD * 0.55],
      from: { shape: 'ring', r: 0.52 * lanternScale, at: [0, lanternBaseY] },
      dir: Math.PI / 2,
      spread: 1.4,
      speed: calm ? [0.18, 0.45] : [0.35, 0.8],
      gravity: calm ? -0.45 : -1.25,
      drag: 0.9,
      size: [sz * 0.85, sz * 1.45],
      sizeOver: bump(0.35),
      alphaOver: pix ? undefined : fade(0.12, 0.35),
      spin: calm ? 0 : [-2.5, 2.5],
      color: own('embers') ? ['accent', 'secondary'] : ['primary', 'accent'],
      glow: soft && !lightBg ? 0.72 : 0,
      close: shrinkOut,
    });

    // Soft dousing wisp burst on stop() (finishes cleanly inside RELEASE with zero tail speck).
    fx.sprites({
      name: 'embers',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(4, Math.round(emberRate * 0.45 * fx.intensity)),
      emit: 0.06,
      life: [0.14, 0.24],
      from: { shape: 'box', w: 0.4 * lanternScale, h: 0.25 * lanternScale, at: [0, lanternBaseY + 0.3 * lanternScale] },
      dir: Math.PI / 2,
      spread: 0.9,
      speed: [0.9, 1.8],
      gravity: -1.6,
      drag: 1.2,
      size: [sz * 0.8, sz * 1.3],
      sizeOver: keys([0, 1], [0.7, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.25),
      color: ['accent', 'primary'],
      glow: soft && !lightBg ? 0.65 : 0,
    });
  }

  // Opening ignition/creak sound + quiet dousing chime on stop().
  fx.sound('whoosh', { volume: 0.26, pitch: 0.85 });
  fx.sound('sparkle', { when: 'stop', volume: 0.34, pitch: 0.92 });
}

export default defineEffect({
  id: 'light.barge-lantern-wake',
  title: 'Barge lantern wake',
  category: 'light',
  kind: 'glow',
  objects: ['lantern'],
  use: 'A wrought-iron horn lantern hangs from the gunwale of a flat night barge, its amber glow seeping across the pale panes and rocking over the dark wake below.',
  find: {
    en: ['barge lantern', 'horn lantern', 'gunwale lamp', 'night barge', 'lantern wake', 'swaying lamp', 'water reflection'],
    zh: ['驳船提灯', '角片风灯', '舷边灯笼', '夜航水波反光'],
  },
  events: ['ambient.fireflies', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  attack: GROW,
  release: RELEASE,
  extent: 2.3,
  center: [0, -0.05],
  extentMax: 4.5,
  elemental: false,
  params: {
    hornGlow: {
      default: 1.0,
      min: 0.35,
      max: 1.85,
      about: 'Warmth and brilliance of the amber light seeping through the thin pale horn panes.',
    },
    swayRate: {
      default: 1,
      min: 0,
      max: 3,
      about: 'Full rocking cycles of the gunwale lantern per loop period; 0 holds the moored lantern nearly still. Rounded to a whole number.',
    },
    swayArc: {
      default: 0.24,
      min: 0.04,
      max: 0.52,
      about: 'How wide the hanging lantern swings from side to side as the barge deck rocks, in radians.',
    },
    lanternScale: {
      default: 1.0,
      min: 0.65,
      max: 1.45,
      about: 'Overall size of the hanging horn lantern and its rocking wake reflection.',
    },
    wakeSpread: {
      default: 1.0,
      min: 0.5,
      max: 1.65,
      about: 'Horizontal width of the barge wake ripples and reflected lantern streaks on the water.',
    },
    paneSlide: {
      default: 1.0,
      min: 0.2,
      max: 1.7,
      about: 'How far the seeping inner glow slides from one side of the horn panes to the other as the deck tilts.',
    },
    haloReach: {
      default: 1.0,
      min: 0.45,
      max: 1.6,
      about: 'Reach of the breathing halo ring and warm lamplight cast around the gunwale.',
    },
    emberRate: {
      default: 10,
      min: 0,
      max: 26,
      about: 'Rising vent sparks and night-mist motes drifting above the lantern hood per second; 0 for none.',
    },
  },
  variants: {
    amberCanal: {
      about: 'A warm honey-amber horn lantern glowing richly over deep indigo canal water.',
      colors: ['#ffb84d', '#2b4c7e', '#fff0a6'],
      params: { hornGlow: 1.55, swayArc: 0.28, emberRate: 14 },
    },
    stormSwell: {
      about: 'A brisk harbour swell rocking the lantern hard across choppy cyan-lit wakes with lively embers.',
      colors: ['#ff9642', '#1d5b6e', '#7cf0ff'],
      params: { swayRate: 2, swayArc: 0.46, wakeSpread: 1.5, emberRate: 22 },
    },
    mooredCalm: {
      about: 'A quiet oil-lamp lantern hanging still at anchor in night mist with no trailing wake ripples.',
      colors: ['#ffd27d', '#5c4b3c', '#ffefc2'],
      params: { swayRate: 0, hornGlow: 0.75, swayArc: 0.08 },
      parts: { wakeRipples: { off: true } },
    },
    jadeRiver: {
      about: 'An oversized pale emerald river lantern with a broad halo and no rising vent embers.',
      colors: ['#6cf0b6', '#1c4d4a', '#d8ff96'],
      params: { haloReach: 1.45, lanternScale: 1.25, paneSlide: 1.45 },
      parts: { embers: { off: true } },
    },
    bargeReflection: {
      about: 'Rocking lanternlight reflection and trailing wake ripples gliding across dark water with the barge lamp itself hidden.',
      colors: ['#f0be59', '#1b4f78', '#a8e6ff'],
      params: { hornGlow: 1.55, swayRate: 1, swayArc: 0.44, lanternScale: 1.14, wakeSpread: 1.34, paneSlide: 1.55, haloReach: 0.65 },
      parts: {
        lantern: { off: true },
        embers: { off: true },
        lanternAura: { offset: [0, -0.63], stretch: [1.25, 0.38] },
        wakeGlow: { offset: [0, 0.78] },
        wakeRipples: { offset: [0, 0.78] },
      },
    },
    bendingReflection: {
      about: 'A swaying lantern casts a broken golden reflection that bends across blue water ripples.',
      colors: ['#ffac43', '#503029', '#fff3ae'],
      speed: 0.78,
      params: { hornGlow: 1.35, swayArc: 0.4, paneSlide: 1.45, wakeSpread: 1.12, emberRate: 0 },
      parts: {
        lanternAura: { off: true },
        lantern: { offset: [0, 0.4], size: 0.78 },
        wakeGlow: { stretch: [1.14, 2.05], offset: [0, 1.1], colors: ['#ffb536', '#154966', '#fff4af'] },
        wakeRipples: { stretch: [1.5, 1], offset: [0, 0.12], colors: ['#3aa3bc', '#225582', '#98dded'] },
      },
    },
    underwaterPearl: {
      about: 'A luminous mother-of-pearl lantern swaying gently underwater with an opalescent halo and rising bubble motes, with surface wakes switched off.',
      colors: ['#d8f6ff', '#1e7694', '#ffccf5'],
      speed: 0.75,
      params: { hornGlow: 1.6, swayRate: 1, swayArc: 0.36, lanternScale: 1.05, haloReach: 1.45, emberRate: 18 },
      parts: {
        wakeGlow: { off: true },
        wakeRipples: { off: true },
        lantern: { offset: [0, -0.3] },
        lanternAura: { offset: [0, -0.3] },
        embers: { offset: [0, -0.3], colors: ['#f2fcff', '#7ce8ff', '#ffd9f6'] },
      },
    },
    glowingInkRipples: {
      about: 'Luminous dark-indigo ink wake ripples trailing behind a boat with bright glowing edges and no lantern above.',
      colors: ['#24345c', '#0b0e1c', '#74f7e8'],
      glow: 1.25,
      params: { hornGlow: 1.5, swayRate: 1, swayArc: 0.22, lanternScale: 1.16, wakeSpread: 1.52, paneSlide: 1.35, haloReach: 0.55, emberRate: 0 },
      parts: {
        lantern: { off: true },
        embers: { off: true },
        lanternAura: { offset: [0, -0.63], stretch: [1.3, 0.34] },
        wakeGlow: { offset: [0, 0.78] },
        wakeRipples: { offset: [0, 0.78] },
      },
    },
    swingTrails: {
      about: 'A swinging amber lantern trails two curved ribbons of gold light from its glowing panes.',
      colors: ['#ffb446', '#643225', '#fff6bd'],
      speed: 0.85,
      glow: 1.2,
      params: { hornGlow: 1.35, swayRate: 1, swayArc: 0.52, wakeSpread: 1.58, haloReach: 0.55, emberRate: 0 },
      parts: {
        wakeGlow: { off: true },
        lantern: { offset: [0, -0.28] },
        lanternAura: { offset: [0, -0.1], stretch: [1.8, 0.46], colors: ['#ffb339', '#ff7844', '#ffe8a3'] },
        wakeRipples: { offset: [0, 1.62], stretch: [1.1, 1.68], colors: ['#ffc450', '#ff712e', '#fff8c4'] },
      },
    },
    snowSwing: {
      about: 'A warm lantern swings through two curling trails of icy white snow and sparkling flakes.',
      colors: ['#ffb649', '#482942', '#fff2b6'],
      speed: 0.8,
      density: 1.5,
      glow: 0.48,
      params: { hornGlow: 1.3, swayRate: 1, swayArc: 0.52, wakeSpread: 0.83, haloReach: 0.55, emberRate: 25 },
      parts: {
        wakeGlow: { off: true },
        lanternAura: { off: true },
        lantern: { offset: [0, -0.28], stretch: [1.5, 1.2], size: 0.64 },
        wakeRipples: { offset: [0, 0.79], stretch: [1.18, 1.02], size: 1.45, colors: ['#edfcff', '#88cfff', '#ffffff'] },
        embers: { offset: [0, -0.94], stretch: [1.48, 0.55], size: 1.15, colors: ['#dbf7ff', '#71b5f2', '#f1fcff'] },
      },
    },
    whiteWake: {
      about: 'Two white crests spread into a V behind a boat as ripples roll across the water.',
      colors: ['#f2fcff', '#6ba6bf', '#ffffff'],
      glow: 0.12,
      params: { hornGlow: 0.85, swayRate: 2, swayArc: 0.08, wakeSpread: 1.22, paneSlide: 0.38, emberRate: 0 },
      parts: {
        lantern: { off: true },
        lanternAura: { offset: [0, -0.15], stretch: [1.32, 0.35], colors: ['#4d9cb8', '#196383', '#bbecfa'] },
        embers: { off: true },
        wakeGlow: { offset: [0, 0.99], stretch: [0.68, 0.64], colors: ['#82b5ca', '#245a75', '#f2fcff'] },
        wakeRipples: { offset: [0, 3.15], stretch: [1.05, 3], size: 2.2, colors: ['#ffffff', '#b9e4f3', '#edfaff'] },
      },
    },
    hangingLamp: {
      about: 'A standalone warm wrought-iron hanging lamp gently swinging and settling in place with no barge wake below.',
      colors: ['#ffcf75', '#5e3d24', '#fff2c4'],
      speed: 0.7,
      params: { hornGlow: 1.2, swayRate: 1, swayArc: 0.34, lanternScale: 1.15, paneSlide: 1.1, haloReach: 1.15, emberRate: 0 },
      parts: {
        wakeGlow: { off: true },
        wakeRipples: { off: true },
        embers: { off: true },
        lantern: { offset: [0, -0.3] },
        lanternAura: { offset: [0, -0.3] },
      },
    },
  },
  source: 'barge-lantern-wake/gunwale-horn-lantern-glow',
  build(fx) {
    buildLantern(fx, false);
  },
  reduced(fx) {
    buildLantern(fx, true);
  },
});
