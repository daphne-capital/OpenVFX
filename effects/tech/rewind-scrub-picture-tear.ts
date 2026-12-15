import { bump, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  pictureTearSmear,
  scrubFrameMonitor,
  transportChevrons,
} from '../../shapes/tech-rewind-scrub-picture-tear.ts';

type Params =
  | 'scrubSpeed'
  | 'smearLength'
  | 'snapBackTime'
  | 'frameSize'
  | 'bandCount'
  | 'glyphScale'
  | 'tearStreaks'
  | 'headNoise';

/** One-shot duration: brisk fast-forward scrub, crisp snap-back into a sharp frame, clean exit. */
const DURATION = 1.4;
/** Classic 4:3 cassette picture aspect ratio. */
const ASPECT_43 = 0.75;

/** Shared builder for full motion and reduced motion (`calm`). */
function make(fx: Fx<Params>, calm: boolean): void {
  const speed = fx.p.scrubSpeed;
  const smearMax = calm ? fx.p.smearLength * 0.35 : fx.p.smearLength;
  const snapDur = fx.p.snapBackTime;
  const frameW = fx.p.frameSize;
  const bands = Math.round(fx.p.bandCount);
  const glyphMul = fx.p.glyphScale;
  const streakMul = fx.p.tearStreaks;
  const noiseCount = fx.p.headNoise;

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);
  const phase = fx.rand.next();

  // Transport stops scrubbing at stopAt (0.64 s), then snaps back over snapBackTime into a sharp locked frame.
  const stopAt = 0.64;
  const stopU = stopAt / DURATION;
  const snapEndU = Math.min(0.80, (stopAt + snapDur) / DURATION);

  // Clean shrink/collapse exit before 0.85 (1.19 s) so toon 15 fps & pixel 12 fps are 100% spotless at 1.27 s and 1.39 s.
  const exitCurve = (u: number, startU = 0.72, endU = 0.84): number => {
    if (u <= startU) return 1;
    if (u >= endU) return 0;
    const v = 1 - ease.in((u - startU) / (endU - startU));
    return flat && v < 0.28 ? 0 : v;
  };

  // Sideways smear envelope: ramps up rapidly as fast-forward engages, holds while climbing counter,
  // then snaps cleanly back to 0 over snapBackTime.
  const smearAt = (u: number): number => {
    if (u < 0.08) return smearMax * ease.outCubic(u / 0.08);
    if (u <= stopU) return smearMax * (0.85 + 0.15 * ease.out((u - 0.08) / (stopU - 0.08)));
    if (u < snapEndU) return smearMax * (1 - ease.outCubic((u - stopU) / Math.max(0.02, snapEndU - stopU)));
    return 0;
  };

  // Brief sync-lock flash right as the stretched bands snap back into a sharp frame.
  const snapFlashAt = (u: number): number => {
    if (u < snapEndU - 0.02 || u > snapEndU + 0.14) return 0;
    const p = (u - (snapEndU - 0.02)) / 0.16;
    return (calm ? 0.35 : 1) * bump(0.25)(p);
  };

  // Climbing tape counter (0 -> 1 across the scrub phase, holding steady after transport stops).
  const counterAt = (u: number): number => {
    const raw = Math.min(1, (u / stopU) * (0.65 + 0.35 * speed));
    return Math.min(1, raw);
  };

  // Generous square quad around the 4:3 picture so smeared horizontal bands never clip quad borders.
  const smearQuad = frameW / 0.52;
  const bezelQuad = frameW / 0.62;
  const frameH = frameW * ASPECT_43;

  // ---- 1. Torn sideways picture smear bands snapping back into a sharp frame (part: 'smearStrip')
  fx.shape(pictureTearSmear, {
    name: 'smearStrip',
    dur: DURATION,
    size: [smearQuad, smearQuad],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: flat ? 0 : 0.45,
    alpha: (u) => (u >= 0.86 ? 0 : 1),
    p: {
      halfW: 0.52,
      halfH: 0.52 * ASPECT_43,
      bands,
      smear: smearAt,
      scroll: (u) => (calm ? u * 0.6 : Math.min(u, snapEndU) * 4.5 * speed),
      snapFlash: snapFlashAt,
      phase,
      open: (u) => (u < 0.05 ? ease.out(u / 0.05) : 1) * exitCurve(u, 0.73, 0.84),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Retro 4:3 cassette playback bezel & climbing tape-counter track (part: 'cassetteFrame')
  fx.shape(scrubFrameMonitor, {
    name: 'cassetteFrame',
    dur: DURATION,
    size: [bezelQuad, bezelQuad],
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    glow: flat ? 0 : 0.42,
    alpha: (u) => (u >= 0.86 ? 0 : 1),
    p: {
      halfW: 0.62,
      halfH: 0.62 * ASPECT_43,
      counter: counterAt,
      snapFlash: snapFlashAt,
      open: (u) => (u < 0.06 ? ease.out(u / 0.06) : 1) * exitCurve(u, 0.74, 0.85),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 3. Bold >> fast-forward chevrons & climbing counter pips (part: 'ffChevrons')
  // Positioned prominently in the upper HUD bar so accent reads boldly in every theme on dark and light.
  const glyphQuad = frameW * 0.84;
  fx.shape(transportChevrons, {
    name: 'ffChevrons',
    at: 0.03,
    dur: DURATION - 0.03,
    pos: [-frameW * 0.16, frameH * 0.62],
    size: [glyphQuad, glyphQuad],
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: flat ? 0 : 0.82,
    alpha: (u) => (u >= 0.85 ? 0 : 1),
    p: {
      scale: (u) => {
        const pop = u < 0.10 ? 0.4 + 0.6 * ease.outBack(u / 0.10) : 1;
        return glyphMul * pop * exitCurve(u, 0.72, 0.83);
      },
      locked: (u) => (u < stopU ? 0 : Math.min(1, ease.outCubic((u - stopU) / Math.max(0.04, snapEndU - stopU)))),
      stepPhase: counterAt,
      solid: flat ? 1 : 0,
    },
  });
  fx.light({
    name: 'ffChevrons',
    at: stopAt,
    dur: Math.min(0.45, snapDur + 0.2),
    color: 'accent',
    intensity: (u) => (calm ? 0.35 : 0.9) * bump(0.25)(u),
    radius: frameW * 2.1 + 1,
  });

  // ---- 4. High-speed horizontal sync-tear streaks whipping across the frame (part: 'tearRibbons')
  if (streakMul > 0) {
    const ribW = (0.042 + 0.028 * streakMul) * (pix ? 1.3 : 1);
    const ribDur = stopAt + snapDur * 0.85;
    for (const lane of [-0.42, 0.34] as const) {
      fx.ribbon({
        name: 'tearRibbons',
        at: 0.04,
        dur: ribDur,
        segments: 16,
        path: (s, u) => {
          const span = frameW * (0.95 + 0.45 * smearAt((u * ribDur) / DURATION));
          const x = (s - 0.5) * 2 * span + 0.18 * smearAt((u * ribDur) / DURATION);
          const jitterY = calm ? 0 : Math.sin(s * 9.0 + u * 18.0 * speed + lane * 7.0) * 0.045;
          return [x, lane * frameH + jitterY];
        },
        width: (u) => ribW * (u < 0.12 ? ease.out(u / 0.12) : u > 0.72 ? 1 - ease.in((u - 0.72) / 0.28) : 1),
        taper: (s) => 0.15 + 0.85 * Math.sin(s * Math.PI),
        color: ['accent', 'core', 'primary'],
        alpha: keys([0, 0.95], [0.76, 0.95], [0.96, 0]),
        glow: flat ? 0 : 0.85,
      });
    }
  }

  // ---- 5. Tape-head dropout sparks & static flecks kicked sideways during scrub (part: 'staticFlecks')
  if (noiseCount > 0) {
    // Crisp dropout sparks kicking rapidly rightward along the fast-forward scrub direction with real positive gravity.
    fx.sprites({
      name: 'staticFlecks',
      at: 0.06,
      sprite: 'spark',
      count: Math.max(2, Math.round(noiseCount * 0.6 * k)),
      emit: stopAt * 0.85,
      life: [0.22, 0.38],
      from: { shape: 'box', w: frameW * 1.3, h: frameH * 1.4, at: [0, 0] },
      dir: 0,
      spread: 0.45,
      speed: [1.4 * speed, 2.8 * speed],
      drag: 2.6,
      gravity: 3.6,
      size: [0.055, 0.088],
      aspect: pix ? [1, 1.5] : [2.4, 4.2],
      sizeOver: keys([0, 0.75], [0.2, 1], [0.75, 0.6], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0.35),
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0 : 0.88,
    });

    // Buoyant retro CRT static motes lifting gently off the frame as transport snaps back (negative gravity).
    fx.sprites({
      name: 'staticFlecks',
      at: stopAt * 0.75,
      sprite: 'mote',
      count: Math.max(2, Math.round(noiseCount * 0.45 * k)),
      emit: 0.18,
      life: [0.24, 0.42],
      from: { shape: 'box', w: frameW * 1.5, h: frameH * 1.3, at: [0, 0] },
      dir: Math.PI / 2,
      spread: 0.8,
      speed: [0.25, 0.65],
      drag: 1.5,
      gravity: -1.1,
      size: [0.052, 0.085],
      sizeOver: pix ? keys([0, 0.4], [0.25, 1], [0.75, 0.65], [1, 0]) : bump(0.3),
      alphaOver: pix ? undefined : fade(0.1, 0.45),
      color: ['core', 'secondary'],
      glow: flat ? 0 : 0.75,
    });
  }

  // ---- Audio, signal & crisp transport feel
  fx.signal('snapped', stopAt + snapDur);
  fx.sound('whoosh', { volume: 0.48, pitch: 0.85 + 0.35 * speed });
  fx.sound('pop', { at: stopAt + snapDur * 0.7, volume: 0.58, pitch: 1.2 });
  if (!calm) {
    fx.feel({ at: stopAt + snapDur * 0.7, shake: 0.055, zoom: 0.015 });
  }
}

export default defineEffect({
  id: 'tech.rewind-scrub-picture-tear',
  title: 'Rewind Scrub Picture Tear',
  category: 'tech',
  source: 'rewind-scrub-picture-tear/counter-reel-smear-strip',
  use: 'A cassette fast-forward or rewind scrub drags the picture sideways into horizontal smear bands while the tape counter climbs, then snaps cleanly back into a sharp frame.',
  find: {
    en: [
      'rewind',
      'fast forward',
      'scrub',
      'picture tear',
      'vhs',
      'cassette',
      'tape smear',
      'tracking glitch',
      'tape counter',
      'video scrub',
    ],
    zh: ['快进', '倒带', '磁带撕裂', '画面拖影', '录像带', '磁带计数器', '回放故障'],
  },
  events: ['ui.confirm', 'ui.select'],
  timing: 'once',
  duration: DURATION,
  extent: 2.75,
  extentMax: 4.3,
  params: {
    scrubSpeed: {
      default: 1,
      min: 0.45,
      max: 2.2,
      about: 'How quickly the worn cassette scrubs sideways and climbs the tape counter ticks.',
    },
    smearLength: {
      default: 1,
      min: 0.35,
      max: 1.85,
      about: 'How far the torn horizontal picture bands stretch sideways during fast-forward scrub.',
    },
    snapBackTime: {
      default: 0.22,
      min: 0.08,
      max: 0.42,
      about: 'Seconds the stretched picture bands take to snap back into a sharp frame after transport stops.',
    },
    frameSize: {
      default: 1.45,
      min: 0.9,
      max: 2.05,
      about: 'Half-width of the 4:3 cassette playback frame, in units.',
    },
    bandCount: {
      default: 6,
      min: 4,
      max: 8,
      about: 'Number of horizontal picture-tear bands shearing across the screen; rounded to a whole number.',
    },
    glyphScale: {
      default: 1,
      min: 0.55,
      max: 1.7,
      about: 'Size of the >> fast-forward chevron icon and climbing tape-counter pips.',
    },
    tearStreaks: {
      default: 1,
      min: 0,
      max: 2,
      about: 'Width of the high-speed horizontal sync-tear ribbons whipping across the picture; 0 for none.',
    },
    headNoise: {
      default: 12,
      min: 0,
      max: 24,
      about: 'Tape-head dropout sparks and static flecks kicked sideways during scrub; 0 for none.',
    },
  },
  variants: {
    vhsFastForward: {
      about: 'Classic rented-tape fast-forward in electric cyan and magenta with long sideways streaks and crisp snap-back.',
      colors: ['#38d8ff', '#5e2ca8', '#ff3ea5', '#ffffff'],
      params: { scrubSpeed: 1.35, smearLength: 1.4, snapBackTime: 0.16, tearStreaks: 1.3 },
    },
    wornCassette: {
      about: 'Aged amber-sepia home cassette with eight heavy tearing bands, dense head noise and slower recovery.',
      colors: ['#e09840', '#70421c', '#ffd670', '#fff4d4'],
      params: { bandCount: 8, smearLength: 1.6, snapBackTime: 0.36, headNoise: 22 },
    },
    betamaxSnap: {
      about: 'Crisp studio blue shuttle snapping back into a razor-sharp frame in under a tenth of a second with oversized glyphs.',
      colors: ['#4a9eff', '#1d3c78', '#52ffd8', '#ffffff'],
      params: { scrubSpeed: 1.85, snapBackTime: 0.09, glyphScale: 1.45, bandCount: 5 },
      pitch: 1.2,
    },
    trackingGlitch: {
      about: 'Electric phosphor-green and violet tracking slip dragging wide luminous sync ribbons across a broad frame.',
      colors: ['#5cff68', '#6824c8', '#ffe44a', '#f0fff2'],
      params: { frameSize: 1.85, smearLength: 1.75, tearStreaks: 1.85, headNoise: 18 },
    },
    cleanShuttle: {
      about: 'Compact, tidy fast-forward scrub without sync ribbons or static flecks, for subtle UI navigation.',
      colors: ['#94a3b8', '#475569', '#38bdf8', '#ffffff'],
      params: { frameSize: 1.1, smearLength: 0.65, tearStreaks: 0, headNoise: 0 },
      parts: { tearRibbons: { off: true }, staticFlecks: { off: true } },
      shake: 0,
      volume: 0.5,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
