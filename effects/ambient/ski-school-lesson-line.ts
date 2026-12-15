import { clamp01, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { lessonFlag } from '../../shapes/ambient-ski-school-lesson-line.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'flagFlutter'
  | 'waveSpeed'
  | 'flagSize'
  | 'poleSway'
  | 'ribbonWidth'
  | 'powderRate'
  | 'snowRate'
  | 'stripeBold';

const UP = Math.PI / 2;
const DOWN = -Math.PI / 2;
// Two seconds: exact whole frames in stepped themes (30 at 15 fps toon, 24 at 12 fps pixel) for a seamless loop.
const PERIOD = 2;
// Opening duration as the instructor lifts the lesson flag into the breeze.
const OPEN = 0.35;
// Release duration after stop() as the instructor slows to a stop and lowers the settling flag.
const RELEASE = 0.7;
// Extra quad margin for soft ground rings so bloom never clips.
const RING_ROOM = 1.25;

/** Clean scale-down curve over the release (0 at stop, 1 at end), reaching 0 before 0.78 of release. */
function closeFlag(e: number): number {
  if (e < 0.12) return 1 + 0.04 * ease.out(e / 0.12);
  const t = clamp01((e - 0.12) / 0.64);
  return 1.04 * (1 - ease.inCubic(t));
}

/** Shared builder for full and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const flutter = calm ? fx.p.flagFlutter * 0.45 : fx.p.flagFlutter;
  const waveInt = Math.max(1, Math.round(fx.p.waveSpeed));
  const fSize = fx.p.flagSize;
  const sway = calm ? fx.p.poleSway * 0.3 : fx.p.poleSway;
  const stripe = fx.p.stripeBold;
  const k = fx.intensity;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const onLight = fx.look.backdrop === 'light';
  const chunk = fx.look.chunk;

  const hot: Role = onLight ? 'accent' : 'core';
  const powderPaint: readonly Role[] = onLight ? ['accent', 'primary'] : ['core', 'accent', 'primary'];
  const snowPaint: readonly Role[] = ['accent', 'secondary', 'primary'];
  const ribbonPaint: readonly Role[] = onLight ? ['secondary', 'accent', 'primary'] : ['secondary', 'accent', 'core'];

  const baseY = -0.62 * fSize;
  const poleX = -0.52 * fSize;
  const tipX = 0.7 * fSize;
  const flagMidY = 0.26 * fSize;
  const phase = fx.rand.next() * TAU;

  // Flat themes shrink cleanly to zero before the end of release (no semi-transparent ghosts or pixel checkers).
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };
  const closeFlat = (e: number): number => {
    const s = closeFlag(e);
    return s < 0.26 ? 0 : s;
  };
  const flagClose = {
    size: flat ? closeFlat : closeFlag,
    p: { flutter: ramp(1, 0.2, ease.out) },
  };

  // ---- 1. Soft sunlit alpine glow behind the waving flag (soft themes only) ----
  if (soft) {
    fx.shape(glow, {
      name: 'breezeGlow', at: OPEN, pos: [0.1 * fSize, flagMidY],
      size: [1.35 * fSize, 1.05 * fSize],
      color: 'accent', color2: hot, glow: 0.82,
      alpha: (u) => 0.16 + 0.06 * Math.sin(u * TAU),
      p: { power: 1.9 },
      close: { alpha: keys([0, 1], [0.68, 0]) },
    });
  }

  // ---- 2. Ground-plane snow-carve turn ring beneath the ski pole basket ----
  const arcSize = 0.74 * fSize;
  const arcFlatW = Math.max(0.065 * chunk, pix ? 0.1 / Math.max(arcSize, 0.4) : 0);
  if (flat) {
    fx.shape(solidRing, {
      name: 'slopeArc', at: OPEN, dur: 1, space: 'ground', pos: [poleX + 0.2 * fSize, baseY],
      size: arcSize, color: 'accent', color2: 'primary', glow: 0,
      p: {
        radius: (u) => 0.24 + 0.68 * ease.outCubic(clamp01(u / 0.84)),
        width: keys([0, 0], [0.1, arcFlatW], [0.82, 0], [1, 0]),
      },
      close: { size: closeFlat },
    });
  } else {
    fx.shape(ring, {
      name: 'slopeArc', at: OPEN, dur: 1, space: 'ground', pos: [poleX + 0.2 * fSize, baseY],
      size: arcSize * RING_ROOM, color: 'accent', color2: hot, glow: 1,
      alpha: keys([0, 0], [0.14, 0.82], [0.72, 0], [1, 0]),
      p: {
        radius: (u) => (0.24 + 0.68 * ease.outCubic(clamp01(u / 0.84))) / RING_ROOM,
        width: ramp(0.11 / RING_ROOM, 0.03 / RING_ROOM, ease.out),
        bloom: 0.76,
      },
      close: { size: closeFlag },
    });
  }

  // ---- 3. Mountain-breeze slipstream ribbons streaming smoothly off the swaying swallowtail tips ----
  const ribW = fx.p.ribbonWidth;
  if (ribW > 0) {
    for (const side of [-1, 1] as const) {
      fx.ribbon({
        name: 'windTail', at: OPEN, dur: PERIOD,
        path: (s, u) => {
          const ang = sway * Math.sin(u * TAU + phase);
          const ca = Math.cos(ang);
          const sa = Math.sin(ang);
          const localX = tipX - 0.08 * fSize;
          const localY = flagMidY + side * 0.2 * fSize;
          const startX = localX * ca - localY * sa;
          const startY = localX * sa + localY * ca;
          const x = startX + s * 0.72 * fSize;
          const wave = Math.sin(s * 5.0 - u * TAU * waveInt + side * 1.4 + phase) * 0.11 * flutter * fSize * (0.25 + 0.75 * s);
          return [x, startY + wave];
        },
        head: 1,
        tail: 0,
        width: () => 0.085 * ribW * fSize,
        taper: (s) => Math.sin(s * Math.PI),
        color: ribbonPaint,
        alpha: 0.88,
        glow: soft ? 0.88 : 0,
        segments: 16,
        close: { size: keys([0, 1], [0.38, 0]), alpha: keys([0, 1], [0.36, 1], [0.4, 0]) },
      });
    }
  }

  // ---- 4. The fluttering ski-school instructor flag on its short pole ----
  const flagParams = { flutter, wave: waveInt, stripe, bloom: soft ? 0.85 : 0 };
  // Opening lift into the breeze; steps aside at u === 1 where the standing loop begins seamlessly.
  fx.shape(lessonFlag, {
    name: 'flag', loop: false, dur: OPEN,
    size: (u) => fSize * (0.28 + 0.72 * ease.outBack(u)),
    rot: (u) => sway * Math.sin(phase) * ease.outCubic(u),
    color: 'primary', color2: 'secondary', color3: 'accent',
    glow: soft ? 0.5 : 0,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: flagParams,
  });
  fx.shape(lessonFlag, {
    name: 'flag', at: OPEN, size: fSize,
    rot: (u) => sway * Math.sin(u * TAU + phase),
    color: 'primary', color2: 'secondary', color3: 'accent',
    glow: soft ? 0.5 : 0,
    p: flagParams,
    close: flagClose,
  });

  // ---- 5. Carved snow-spray powder kicking up around the ski pole snow basket ----
  // Uses real downward gravity so a game's gravity/wind/floor options steer the snow spray naturally.
  const powderRate = fx.p.powderRate * k;
  if (powderRate > 0) {
    fx.sprites({
      name: 'powder', sprite: 'puff', rate: powderRate, life: [0.35, 0.5],
      from: { shape: 'box', w: 0.75 * fSize, h: 0.2, at: [poleX + 0.18 * fSize, baseY + 0.05] },
      dir: UP - 0.55, spread: 0.95, speed: [1.1 * fSize, 2.2 * fSize],
      gravity: 6.2, drag: 1.6,
      size: [0.075 * fSize, 0.135 * fSize],
      sizeOver: pix ? keys([0, 0.45], [0.22, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.35], [0.22, 1], [0.8, 1.15], [1, 0]),
      alpha: pix ? 1 : 0.86, alphaOver: pix ? undefined : fade(0.08, 0.4),
      color: powderPaint, glow: soft ? 0.65 : 0, close: shrinkOut,
    });
    // Final braking snowplough spray when the instructor slows to a stop.
    fx.sprites({
      name: 'powder', when: 'stop', sprite: 'puff',
      count: Math.max(5, Math.round(0.45 * powderRate)), emit: 0.1, life: [0.22, 0.34],
      from: { shape: 'box', w: 0.75 * fSize, h: 0.2, at: [poleX + 0.22 * fSize, baseY + 0.08] },
      dir: UP - 0.35, spread: 1.1, speed: [1.4 * fSize, 2.5 * fSize],
      gravity: 6.5, drag: 1.8,
      size: [0.08 * fSize, 0.14 * fSize],
      sizeOver: keys([0, 0.8], [0.55, 1], [1, 0]),
      alpha: pix ? 1 : 0.85, alphaOver: pix ? undefined : fade(0.05, 0.35),
      color: powderPaint, glow: soft ? 0.65 : 0,
    });
  }

  // ---- 6. Gentle alpine snowflakes drifting diagonally across the bunny slope ----
  const snowRate = fx.p.snowRate * k;
  if (snowRate > 0) {
    fx.sprites({
      name: 'snowflakes', sprite: 'mote', rate: snowRate, life: [0.7, 1],
      from: { shape: 'box', w: 2.1 * fSize, h: 0.35, at: [-0.25 * fSize, 1.05 * fSize] },
      dir: DOWN + 0.38, spread: 0.45, speed: [0.65, 1.35],
      gravity: 2.6, drag: 1.15,
      wobble: calm ? undefined : { amp: 0.16, freq: 1.6 },
      size: [0.05, 0.09],
      sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.35], [0.2, 1], [0.8, 0.7], [1, 0]),
      alpha: pix ? 1 : 0.9, alphaOver: pix ? undefined : fade(0.1, 0.4),
      color: snowPaint, glow: soft ? 0.72 : 0, close: shrinkOut,
    });
  }

  // ---- 7. Alpine sunlight, subtle breeze feel and snow-glide audio ----
  fx.light({
    name: 'light', at: OPEN, pos: [0.1 * fSize, flagMidY], color: 'primary',
    intensity: (u) => 0.6 + 0.18 * Math.sin(u * TAU),
    radius: 2.6 * fSize + 0.8,
    close: { alpha: keys([0, 1], [0.72, 0]) },
  });
  fx.feel({ shake: 0.05, zoom: 0.012 });
  fx.sound('whoosh', { loop: true, volume: Math.min(0.85, 0.3 + 0.2 * flutter) });
  fx.sound('sparkle', { at: 0.05, volume: 0.35 });
  fx.sound('whoosh', { when: 'stop', volume: 0.5 });
}

export default defineEffect({
  id: 'ambient.ski-school-lesson-line',
  title: 'Ski School Lesson Line',
  category: 'ambient',
  source: 'ski-school-lesson-line/lesson-flag-wave-ahead',
  use: 'A bright two-tone ski-school pennant snaps in the alpine breeze on a short pole with snow spray and falling flakes, settling cleanly when stopped. Place above a guide, waypoint or slope marker.',
  find: {
    en: [
      'ski school', 'lesson flag', 'pennant wave', 'ski pole', 'snow slope', 'banner flutter',
      'alpine flag', 'guide flag', 'snow spray', 'bunny slope', 'waypoint flag',
    ],
    zh: ['滑雪学校', '旗帜', '迎风飘扬', '滑雪杖', '雪坡', '雪花', '路标旗'],
  },
  events: ['weather.snow', 'slide', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.4,
  center: [0.1, 0.05],
  extentMax: 3.7,
  elemental: true,
  params: {
    flagFlutter: { default: 1, min: 0.25, max: 2, about: 'Amplitude of the cloth snapping and rippling in the mountain breeze.' },
    waveSpeed: { default: 2, min: 1, max: 4, about: 'Cloth wave cycles per 2 s period; rounded to a whole number for a seamless loop.' },
    flagSize: { default: 1.35, min: 0.75, max: 1.9, about: 'Overall size of the ski-school flag, pole and snow-carve arc.' },
    poleSway: { default: 0.16, min: 0, max: 0.38, about: 'Rhythmic side-to-side tilt of the instructor pole in radians; 0 holds the pole upright.' },
    ribbonWidth: { default: 1, min: 0, max: 2, about: 'Width of the breeze slipstream ribbons trailing off the flag tip; 0 for none.' },
    powderRate: { default: 20, min: 0, max: 48, about: 'Carved snow powder puffs kicking up around the pole base per second; 0 for none.' },
    snowRate: { default: 18, min: 0, max: 44, about: 'Gentle alpine snowflakes drifting across the slope per second; 0 for none.' },
    stripeBold: { default: 1, min: 0.4, max: 1.8, about: 'Width and crispness of the diagonal ski-school chevron stripe across the flag.' },
  },
  variants: {
    bunnySlope: {
      about: 'A cheerful red-and-yellow beginner ski-school flag snapping brightly over fresh slope spray.',
      colors: ['#ff3b30', '#9e1c24', '#ffd633'],
      params: { flagFlutter: 1.25, waveSpeed: 2, powderRate: 28, stripeBold: 1.3 },
    },
    blizzardLead: {
      about: 'A high-visibility cyan storm-guide pennant snapping fast in dense blowing alpine snow.',
      colors: ['#38e0ff', '#1c4678', '#ffffff'],
      params: { flagFlutter: 1.85, waveSpeed: 4, snowRate: 42, ribbonWidth: 1.7 },
    },
    slalomRace: {
      about: 'A neon-lime and cobalt race pennant leaning hard into carving turns with heavy snow spray.',
      colors: ['#a6ff2e', '#1e429e', '#fff570'],
      speed: 1.25,
      params: { poleSway: 0.34, powderRate: 44, flagSize: 1.55 },
    },
    calmRest: {
      about: 'A gentle upright stop-signal flag fluttering softly with no slipstream ribbons or snow spray.',
      colors: ['#ff9c38', '#783a14', '#ffe999'],
      speed: 0.75,
      params: { flagFlutter: 0.4, waveSpeed: 1, poleSway: 0, ribbonWidth: 0, powderRate: 0 },
    },
    miniGuide: {
      about: 'A compact beginner-class pennant snapping briskly on a short pole.',
      params: { flagSize: 0.82, waveSpeed: 3, snowRate: 12 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
