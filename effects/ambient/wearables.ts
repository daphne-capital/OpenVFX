import { defineEffect, ease, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { dialArc, dialBezel } from '../../shapes/ambient-wearables.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'radius' | 'sweep' | 'span' | 'arcWidth' | 'falloff' | 'tip' | 'ticks' | 'sparkle' | 'bezel';

/**
 * Seconds one loop takes. The arc makes a whole number of turns in it (1 to 3), so the loop joins up; 2 s, 1 s and 2/3 s
 * are each a whole number of drawings at both 12 and 15 a second, so the stepped styles join up too.
 */
const PERIOD = 2;
// Seconds the dial takes to draw itself open. The standing loop starts where the opening ends.
const GROW = 0.3;
// The arc rides at this share of the quad's half-size; the bezel and its ticks sit outside it.
const ARC = 0.8;
// The arc's quad is this much bigger than the bezel's, with its radius and width scaled down to match, so a broad arc's glow is
// never cut off by the quad's edge into flat sides.
const ROOM = 1.3;
// Where the arc's head is held in the reduced-motion version, in radians clockwise from 12 o'clock.
const HELD = 1.1;

/** Both versions share one builder; `calm` is the reduced-motion one: the arc holds still and nothing is thrown off. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const n = fx.intensity;
  const turns = Math.max(1, Math.min(3, Math.round(fx.p.sweep)));
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  // The quad is sized so the arc lands on `radius` units, with the bezel outside it and room left for its glow.
  const quad = R / ARC;
  // Hard-edged styles draw bolder marks; the arc and the bezel follow so they do not break into pixels.
  const thick = Math.sqrt(chunk);
  const width = 0.09 * (flat ? 0.9 * chunk : 1) * fx.p.arcWidth;
  // Soft styles fade the tail; flat ones have no see-through paint, so there it thins all the way to a point.
  const arc = {
    radius: ARC / ROOM, width: width / ROOM, span: fx.p.span, falloff: fx.p.falloff, fade: flat ? 0 : 1, taper: flat ? 1 : 0.55, bead: 1.25 + 0.2 * fx.p.tip,
    glow: 1,
  };
  const head = (u: number): number => (calm ? HELD : u * turns * TAU);
  const bezel = {
    rim: 0.93, width: (flat ? 0.04 : 0.03) * fx.p.bezel, ticks: fx.p.ticks, tickLen: 0.06 * (flat ? 1.2 : 1), tickWidth: (flat ? 0.045 : 0.02), span: fx.p.span,
    falloff: fx.p.falloff, dim: flat ? 1 : 0.5, major: 1.6,
  };
  // Over the release everything draws in to the middle of the dial, solid: a fade would be a full-size ghost in toon and
  // a checker in pixel.
  const shut = { size: keys([0, 1], [0.5, 0.9], [0.85, 0], [1, 0]) };
  const rimAlpha = flat ? 1 : 0.85;
  const tipSize = 0.3 * R * fx.p.tip;

  // ---- the dial draws itself open: its rim grows out, and the arc winds in to 12 o'clock, where the loop starts
  fx.shape(dialBezel, {
    name: 'bezel', loop: false, dur: GROW, size: (u) => quad * (0.3 + 0.7 * ease.outBack(u)), color: 'secondary', color2: 'primary',
    color3: 'accent', glow: 0, alpha: (u) => (u < 1 ? rimAlpha : 0), p: { ...bezel, head: calm ? HELD : ramp(-Math.PI, 0, ease.outCubic) },
  });
  fx.shape(dialArc, {
    name: 'arc', loop: false, dur: GROW, size: (u) => quad * ROOM * (0.3 + 0.7 * ease.outBack(u)), color: 'primary', color2: 'core', color3: 'accent',
    glow: 0.6, alpha: (u) => (u < 1 ? 1 : 0),
    p: { ...arc, span: ramp(0.04, fx.p.span, ease.outCubic), head: calm ? HELD : ramp(-Math.PI, 0, ease.outCubic) },
  });

  // ---- the standing dial: the bezel, a faint track under the arc, and the arc sweeping round with its tip glowing
  fx.shape(dialBezel, {
    name: 'bezel', at: GROW, size: quad, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0, alpha: rimAlpha, p: { ...bezel, head }, close: shut,
  });
  if (flat) {
    fx.shape(solidRing, {
      name: 'track', at: GROW, size: quad, color: 'secondary', color2: 'primary', glow: 0, p: { radius: ARC, width: Math.max(0.02 * thick, 0.012) },
      close: shut,
    });
  } else {
    fx.shape(ring, {
      name: 'track', at: GROW, size: quad, color: 'secondary', color2: 'primary', glow: 0.3, alpha: 0.4, p: { radius: ARC, width: 0.02, bloom: 0.5 },
      close: shut,
    });
  }
  fx.shape(dialArc, {
    name: 'arc', at: GROW, size: quad * ROOM, color: 'primary', color2: 'core', color3: 'accent', glow: 0.8, p: { ...arc, head },
    close: { size: shut.size, p: { span: keys([0, 1], [0.7, 0.5], [1, 0.1]) } },
  });
  // The tip's glow rides the head as a shape (never as particles, which a game's wind would blow off the arc). Soft styles
  // only: a flat style draws the head's bright bead in the arc itself.
  if (!flat) {
    fx.shape(glow, {
      name: 'tip', at: GROW, pos: (u) => [R * Math.sin(head(u)), R * Math.cos(head(u))], size: tipSize, color: 'primary', color2: 'core', glow: 1,
      alpha: 0.75, p: { power: 1.8 }, close: { size: keys([0, 1], [0.3, 0]), alpha: keys([0, 1], [0.3, 0]) },
    });
  }
  fx.light({ name: 'light', at: GROW, pos: [0, 0], color: 'primary', intensity: (u) => 0.4 + 0.12 * Math.sin(u * turns * TAU), radius: 2.2 * R + 0.5 });

  // ---- a chime of sparks each time the arc's head passes 12 o'clock, and a last burst as the dial shuts
  if (!calm) {
    fx.sprites({
      name: 'chime', at: GROW, dur: PERIOD / turns, sprite: 'spark', count: fx.p.sparkle * n, emit: 0.06, life: [0.25, 0.45],
      from: { shape: 'point', at: [0, R] }, dir: Math.PI / 2, spread: 1.6, speed: [1.2 * R + 0.8, 2.4 * R + 1.4], drag: 3, size: [0.05, 0.075],
      aspect: [2, 3], sizeOver: keys([0, 1], [0.6, 0.7], [1, 0]), color: ['core', 'primary', 'accent'], glow: 1,
    });
    fx.sprites({
      name: 'chime', when: 'stop', sprite: 'spark', count: fx.p.sparkle * 1.2 * n, emit: 0.1, life: [0.2, 0.3],
      from: { shape: 'ring', r: R }, speed: [1.5 * R + 0.5, 3 * R + 1], drag: 3, size: [0.05, 0.075], aspect: [2, 3], sizeOver: keys([0, 1], [0.5, 0.8], [1, 0]),
      color: ['core', 'primary', 'accent'], glow: 1,
    });
  }

  fx.sound('sweep', { volume: 0.5 });
  fx.sound('sparkle', { when: 'stop', volume: 0.35 });
}

export default defineEffect({
  id: 'ambient.wearables',
  title: 'Wearables and smart devices',
  category: 'ambient',
  use: 'A smartwatch or a round gadget dial is running: play it at the dial\'s centre while a timer, a cooldown or a seconds hand runs, and stop it when the time is up.',
  find: {
    en: ['watch', 'smartwatch', 'ring dial sweep', 'dial', 'seconds hand', 'sweep arc', 'timer ring', 'progress ring', 'wearable', 'clock face', 'countdown'],
    zh: ['手表', '智能手表', '表盘', '秒针', '环形进度', '倒计时', '计时环'],
  },
  events: ['ui.target', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: 0.5,
  attack: GROW,
  source: 'wearables/ring-dial-sweep',
  extent: 1.8,
  // At radius 2 the bezel's quad reaches 2 / ARC x 1, and the tip's glow and the chime's sparks go beyond the arc.
  extentMax: 3.4,
  params: {
    radius: { default: 1, min: 0.5, max: 2, about: 'Radius of the dial, in units; 1 suits a watch face about as wide as a character.' },
    sweep: { default: 1, min: 1, max: 3, about: 'Times the arc goes round the dial every 2 s: 1 a slow second hand, 3 a quick spin. Rounded to a whole number.' },
    span: { default: 0.35, min: 0.12, max: 0.7, about: 'How much of the circle the arc covers, from its bright head back to where the tail has faded: 0.12 a short comet, 0.7 most of the ring.' },
    arcWidth: { default: 1, min: 0.5, max: 2.2, about: 'Thickness of the arc, as a share of the usual: 0.5 a hairline, 2.2 a broad band.' },
    falloff: { default: 1.2, min: 0.5, max: 3, about: 'How fast the arc\'s glow dies away behind its head: 0.5 a long even tail, 3 a head with a short fade.' },
    tip: { default: 1, min: 0.4, max: 2, about: 'Size of the bright glow and bead on the arc\'s leading tip.' },
    ticks: { default: 12, min: 0, max: 60, about: 'Tick marks round the rim, which light as the arc passes; 0 for none. Rounded to a whole number.' },
    sparkle: { default: 8, min: 0, max: 24, about: 'Sparks thrown off at 12 o\'clock each time the arc passes it, and as the dial shuts; 0 for none.' },
    bezel: { default: 1, min: 0.5, max: 2.5, about: 'Thickness of the dial\'s rim, as a share of the usual: 0.5 a fine line, 2.5 a heavy bezel.' },
  },
  variants: {
    sport: {
      about: 'A quick fitness tracker: a short, bright arc spinning three times as fast round a heavy bezel with sixty ticks.',
      colors: ['#ff5a1f', '#ffb347', '#fff0c8'], params: { sweep: 3, span: 0.2, ticks: 60, bezel: 1.6, sparkle: 14 },
    },
    dress: {
      about: 'An elegant dress watch: a hairline arc in pale gold, twelve ticks and a slow sweep, with no sparks.',
      colors: ['#d9a53a', '#a8741c', '#fff0b8'], params: { arcWidth: 0.75, span: 0.5, falloff: 1, tip: 0.6, sparkle: 0 },
    },
    mini: {
      about: 'A tiny ring-sized dial with a thin arc, for a small gadget or an icon beside the player.',
      params: { radius: 0.6, ticks: 0, sparkle: 3, arcWidth: 1.8, bezel: 1.5, tip: 1.5 }, volume: 0.6,
    },
    glowing: {
      about: 'A night-mode dial in green: a long, fat comet with a huge glowing tip and no ticks.',
      colors: ['#42ff9c', '#b6ffe0', '#1fb870'], params: { span: 0.65, arcWidth: 1.8, tip: 1.8, falloff: 0.7, ticks: 0 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
