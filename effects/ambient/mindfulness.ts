import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { knotRow } from '../../shapes/ambient-mindfulness.ts';
import { glow, ring } from '../../shapes/basic.ts';

type Params = 'gap' | 'pace' | 'knotSize' | 'reach' | 'sag' | 'warmth' | 'twist' | 'cordWidth' | 'motes';

/** One loop. 3 s is a whole number of drawings at 12 and 15 frames a second, so stepped themes loop exactly. */
const PERIOD = 3;
/** Seconds the ending takes after stop(). */
const RELEASE = 0.5;
/** Where in a step the cord rests, and where it starts to slide: the first half a step is the knot sitting in the light. */
const SLIDE_FROM = 0.5;
/** The loop starts three quarters of the way through a step, so it opens with a knot half way in and nothing lit yet. */
const START = 0.75;
/** Knots lit at once are those within this share of a gap of the thumb: the next knot stays dark until it is close. */
const REACH = 0.42;

/** How far the cord has slid, in gaps, at loop time u: it rests, then slides one gap, `n` times a loop. */
function slid(u: number, n: number): number {
  const t = u * n + START;
  const j = Math.floor(t);
  return j + ease.smooth(clamp01((t - j - SLIDE_FROM) / (1 - SLIDE_FROM)));
}

/** How lit the knot at the thumb is: 1 at rest on it, falling off as it slides away or the next one comes in. */
function lit(u: number, n: number): number {
  const f = slid(u, n);
  const d = Math.abs(f - Math.round(f));
  return Math.exp(-((d / REACH) ** 2));
}

/** Time through the current step, 0 when a knot has just reached the thumb, 1 just before the next one does. */
function sinceArrive(u: number, n: number): number {
  const t = u * n + START;
  const f = t - Math.floor(t);
  return f >= 1 ? 0 : f;
}

const build = (fx: Fx<Params>, calm: boolean): void => {
  const n = calm ? 1 : Math.max(1, Math.round(fx.p.pace));
  const gap = fx.p.gap;
  const span = fx.p.reach;
  const bow = fx.p.sag;
  const ks = fx.p.knotSize;
  const warm = fx.p.warmth;
  const rk = 0.21 * ks;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const sway = fx.rand.next();
  const shut = keys([0, 1], [0.7, 0], [1, 0]);
  const shutAlpha = keys([0, 1], [0.66, 1], [0.72, 0], [1, 0]);
  const shutFast = keys([0, 1], [0.42, 0], [1, 0]);
  // The cord's curve and the knots' share one formula: a hanging curve with the thumb at its lowest point.
  const curve = (x: number): number => bow * (x / span) ** 2;
  const phase = (u: number): number => (calm ? 0 : slid(u, n));
  const cordW = 0.11 * fx.p.cordWidth;
  const rows = Math.min(240, Math.max(60, Math.round((span * 2 / gap) * 12)));
  const taper = (s: number): number => Math.min(1, 7 * s, 7 * (1 - s));

  // The cord: a plain band, and over it two thin strands that twist round each other and slide with the knots.
  const along = (s: number): number => (2 * s - 1) * span;
  fx.ribbon({
    name: 'cord',
    path: (s, u): Vec2 => [along(s), curve(along(s)) + 0.22 * cordW * Math.sin(6.2831853 * (u + s + sway))],
    width: cordW * 2.1, taper,
    color: 'secondary', alpha: flat ? 1 : 0.95, glow: 0.4, segments: 48,
    close: { alpha: flat ? shutAlpha : shut, size: shut },
  });
  const amp = cordW * 0.95 * fx.p.twist;
  if (amp > 0) {
    for (const sign of [1, -1]) {
      fx.ribbon({
        name: 'strands',
        path: (s, u): Vec2 => {
          const x = along(s);
          return [x, curve(x) + sign * amp * Math.sin(6.2831853 * (x / gap - phase(u)))];
        },
        width: cordW * 0.85, taper, color: sign > 0 ? 'accent' : 'primary', alpha: flat ? 1 : 0.9, glow: 0.5, segments: rows,
        close: { alpha: flat ? shutAlpha : shut, size: shut },
      });
    }
  }

  // The knots: one shape draws the whole row.
  const halfH = bow + rk * 4 + 0.15;
  fx.shape(knotRow, {
    name: 'knots', pos: [0, 0], size: [span, halfH],
    color: 'primary', color2: 'core', color3: 'accent', glow: 0.8,
    alpha: 1,
    p: { gap, phase, r: rk, bow, span, cy: 0, warm, reach: REACH },
    close: { alpha: flat ? shutAlpha : shut, p: { r: shut } },
  });

  // Where the thumb holds the cord: a ring that opens each time a knot arrives, and in soft themes a pool of light
  // that follows how lit the knot is.
  const breath = (u: number): number => 0.5 - 0.5 * Math.cos(6.2831853 * u);
  const ringP = (u: number): number => clamp01(sinceArrive(u, n) / 0.55);
  const arrival = (u: number): number => {
    const f = sinceArrive(u, n);
    return clamp01(f / 0.05) * clamp01(1 - f / 0.55);
  };
  const warmScale = 0.65 + 0.35 * Math.min(2, warm);
  fx.shape(ring, {
    name: 'thumb', pos: [0, 0], size: (1.05 * warmScale) * ks + 0.3,
    color: 'primary', color2: 'core', glow: 0.8,
    alpha: (u) => {
      if (flat) {
        if (calm) return 0.92;
        return sinceArrive(u, n) < 0.54 ? 0.95 : 0;
      }
      return (calm ? 0.35 + 0.45 * breath(u) : arrival(u)) * Math.min(1, 0.45 + 0.55 * warm);
    },
    p: {
      radius: (u) => (calm ? 0.34 + 0.18 * breath(u) : 0.22 + 0.68 * ease.out(ringP(u))),
      width: (u) => {
        if (calm) return (flat ? 0.11 : 0.09) + 0.05 * breath(u);
        const f = sinceArrive(u, n);
        const p = ringP(u);
        const rise = clamp01(f / 0.05);
        return (flat ? 0.18 * (1 - ease.in(p)) : 0.13 * (1 - 0.8 * ease.out(p))) * rise * warmScale;
      },
    },
    close: { alpha: flat ? shutAlpha : shut, size: shut },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'thumb', pos: [0, 0], size: 0.8 * ks + 0.3, color: 'accent', color2: 'core', glow: 1,
      alpha: (u) => (calm ? 0.25 + 0.2 * breath(u) : 0.35 * lit(u, n)) * Math.min(1.1, warm),
      p: { power: 1.8 },
      close: { alpha: shut },
    });
  }

  // Warm motes lifted off the lit knot.
  if (fx.p.motes > 0) {
    fx.sprites({
      name: 'motes', sprite: 'mote', rate: fx.p.motes * fx.intensity * (flat ? 0.7 : 1), life: [0.9, 1.5],
      from: { shape: 'disc', r: 0.22 * ks, at: [0, 0.08] }, dir: Math.PI / 2, spread: 0.9, speed: [0.22, 0.55],
      gravity: -0.9, drag: 0.5, wobble: { amp: 0.3, freq: 2.4 },
      size: [0.06, 0.115], sizeOver: keys([0, 0.3], [0.2, 1], [1, 0]), alphaOver: flat ? undefined : fade(0.15, 0.45),
      color: ['core', 'accent', 'primary'], glow: 1,
      close: { size: shutFast },
    });
  }

  fx.sound('sparkle', { loop: true, volume: 0.18 });
};

export default defineEffect({
  id: 'ambient.mindfulness',
  title: 'Knotted cord tally',
  category: 'ambient',
  kind: 'cord',
  objects: [],
  use: 'A calm counting scene: a knotted cord slides through the fingers one knot at a time. Play it at the thumb, over a meditation, prayer or breathing-count screen, and stop it when the practice ends.',
  find: {
    en: ['knotted cord', 'prayer beads', 'rosary', 'meditation', 'mindfulness', 'tally', 'counting', 'mala', 'calm', 'breathing'],
    zh: ['结绳', '念珠', '冥想', '正念', '计数', '平静'],
  },
  events: ['ambient.fireflies'],
  source: 'mindfulness/knotted-cord-tally',
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 3.4,
  center: [0, 0.6],
  extentMax: 5.2,
  params: {
    gap: { default: 0.7, min: 0.45, max: 1.2, about: 'Distance between knots, in units.' },
    pace: { default: 3, min: 1, max: 5, about: 'Knots counted through the thumb in each 3 second loop. Rounded to a whole number so the loop has no jump.' },
    knotSize: { default: 1, min: 0.6, max: 1.8, about: 'Size of each knot, and of the light round the lit one.' },
    reach: { default: 3, min: 1.5, max: 4.5, about: 'Half the length of the cord, in units.' },
    sag: { default: 0.5, min: 0, max: 1, about: 'How far the ends of the cord hang above the thumb: 0 holds it straight.' },
    warmth: { default: 1, min: 0.3, max: 2, about: 'How strongly the knot at the thumb lights: its swell, its glow and the ring that opens as it arrives.' },
    twist: { default: 1, min: 0, max: 1.6, about: 'How far the two strands of the cord wind round each other; 0 for a plain cord.' },
    cordWidth: { default: 1, min: 0.6, max: 2, about: 'Thickness of the cord.' },
    motes: { default: 6, min: 0, max: 20, about: 'Warm motes lifted off the lit knot each second; 0 for none.' },
  },
  variants: {
    mala: {
      about: 'Wooden prayer beads: fat, widely spaced knots on a plain amber cord, counted slowly.',
      colors: ['#c98a4b', '#8a5a2b', '#ffd9a0'], params: { knotSize: 1.5, gap: 1, pace: 2, twist: 0, cordWidth: 1.4 },
    },
    moonlit: {
      about: 'A silver cord by moonlight: pale knots with many drifting motes, counted slowly.',
      colors: ['#bcd8ff', '#5b7bb8', '#ffffff'], params: { pace: 2, motes: 16, sag: 0.8 }, glow: 1.4,
    },
    quick: {
      about: 'A fast count: small, close knots flicking through the thumb.',
      params: { pace: 5, gap: 0.5, knotSize: 0.75, motes: 2, warmth: 0.7 },
    },
    jade: {
      about: 'A taut green cord with large glowing knots and no motes.',
      colors: ['#3ddc97', '#17805a', '#d6ffe9'], params: { sag: 0, reach: 4, warmth: 1.8, knotSize: 1.3 },
      parts: { motes: { off: true } },
    },
    hangingNet: {
      about: 'A hanging woven hemp and sea-twine net whose knots light with a warm tally ring as each one is counted.',
      colors: ['#c9ad7c', '#5a6e63', '#7c9a8b'], glow: 0.6,
      params: { sag: 1, twist: 1.6, cordWidth: 1.6, gap: 0.9, reach: 3.8, knotSize: 1.25, pace: 3, warmth: 1.25, motes: 0 },
      parts: { cord: { off: true }, strands: { glow: 0.3 }, thumb: { colors: '#e3a844' } },
    },
    slidingBeads: {
      about: 'Large luminous beads sliding along a thin straight string, each bead lighting up brightly as it passes the centre.',
      colors: ['#f59e3d', '#5c3c24', '#fff6d6'], glow: 1.4,
      params: { knotSize: 1.7, gap: 0.85, pace: 4, sag: 0.1, reach: 3.6, warmth: 2, twist: 0, cordWidth: 0.65, motes: 4 },
    },
  },
  build(fx) {
    build(fx, false);
  },
  // Reduced motion: the cord holds still with one knot lit, and only the ring and the light breathe.
  reduced(fx) {
    build(fx, true);
  },
});
