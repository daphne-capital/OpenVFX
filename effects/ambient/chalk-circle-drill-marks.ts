import { defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { chalkDrillMarks, chalkDrillRing } from '../../shapes/ambient-chalk-circle-drill-marks.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'dustCount'
  | 'fadeSpeed'
  | 'radius'
  | 'ringWidth'
  | 'drillMarks'
  | 'liftHeight'
  | 'strokeTime'
  | 'chalkGrain';

const DURATION = 1.8;
const UP = Math.PI / 2;
// Quad half-size multiplier so the ring, its tamped powder shoulder and its soft bloom never touch the quad edges.
const RING_ROOM = 1.44;

/**
 * Shared builder for normal and reduced-motion plays. In `calm` mode the chalk circle reveals smoothly in place
 * without a fast whipping sweep, airborne specks lift gently, and camera feel is omitted.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const k = Math.sqrt(fx.intensity);
  const fadeSpeed = fx.p.fadeSpeed;
  const ringWidth = fx.p.ringWidth;
  const marks = Math.round(fx.p.drillMarks);
  const lift = calm ? fx.p.liftHeight * 0.45 : fx.p.liftHeight;
  const strokeDur = calm ? Math.min(0.42, fx.p.strokeTime) : fx.p.strokeTime;
  const grain = fx.p.chalkGrain;
  const dustCount = fx.p.dustCount * fx.intensity;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Deterministic starting angle for the closing stroke, varied per seed.
  const startAngle = fx.rand.angle();

  // Total time the chalk circle remains before settling completely out. Even at fadeSpeed min (0.75) it ends
  // cleanly before DURATION so stepped themes (12/15 fps) finish on empty frames with zero ghosts.
  const ringDur = Math.min(1.68, Math.max(strokeDur + 0.36, 0.34 + 1.22 / fadeSpeed));
  const closeAt = Math.min(strokeDur * 0.9, ringDur * 0.58);
  const sweepFrac = Math.min(0.55, strokeDur / ringDur);

  // Width of the chalk band in quad uv units; pixel themes hold a minimum thickness so it never breaks into dots.
  const quad = R * RING_ROOM;
  const baseWidth = Math.max((0.088 * ringWidth * Math.sqrt(chunk)) / RING_ROOM, pix ? 0.21 / quad : 0);
  const baseShoulder = Math.max((0.064 * ringWidth * (0.55 + 0.65 * grain)) / RING_ROOM, pix ? 0.14 / quad : 0);

  // Fade envelope: crisp hold while dust settles, then thins briskly to 0 in flat themes (no stray pixel confetti
  // or dotted ink hairline) and fades smoothly in soft themes.
  const holdEnd = Math.min(0.76, sweepFrac + (1 - sweepFrac) * 0.52);
  const flatThin = keys([0, 1], [holdEnd, 1], [0.89, 0], [1, 0]);
  const softFade = keys([0, 0.85], [0.06, 1], [holdEnd, 1], [0.95, 0], [1, 0]);

  // 1. Main hand-drawn chalk circle and tamped outer powder shoulder on the ground.
  fx.shape(chalkDrillRing, {
    name: 'chalkRing',
    space: 'ground',
    dur: ringDur,
    size: quad,
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: 0.45,
    alpha: flat ? 1 : softFade,
    p: {
      radius: 1 / RING_ROOM,
      width: flat ? (u) => baseWidth * flatThin(u) : (u) => baseWidth * (0.92 + 0.08 * Math.min(1, u / Math.max(sweepFrac, 0.05))),
      shoulder: flat ? (u) => baseShoulder * flatThin(u) : baseShoulder,
      sweep: calm ? 1 : (u) => ease.outCubic(Math.min(1, u / Math.max(sweepFrac, 0.05))),
      start: startAngle,
      grain,
      bloom: soft ? 0.72 : 0,
    },
  });

  // 2. Interior drill footwork marks: alternating heel dots, radial stance bars, outer notches and centre pivot cross.
  const baseMark = Math.max((0.062 * (0.78 + 0.32 * ringWidth) * Math.sqrt(chunk)) / RING_ROOM, pix ? 0.14 / quad : 0);
  fx.shape(chalkDrillMarks, {
    name: 'drillMarks',
    space: 'ground',
    dur: ringDur,
    size: quad,
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: 0.5,
    alpha: flat ? 1 : softFade,
    p: {
      radius: 0.74 / RING_ROOM,
      outerTick: 1.15 / RING_ROOM,
      marks,
      markSize: flat ? (u) => baseMark * flatThin(u) : baseMark,
      sweep: calm ? 1 : (u) => ease.outCubic(Math.min(1, u / Math.max(sweepFrac, 0.05))),
      start: startAngle,
      grain,
    },
  });

  // 3. Closing chalk-tip sweep ribbon: traces the active hand stroke around the circle and closes cleanly to width 0.
  const ribbonDur = Math.min(strokeDur + 0.12, ringDur * 0.75);
  if (!calm) {
    fx.ribbon({
      name: 'chalkStroke',
      space: 'ground',
      dur: ribbonDur,
      segments: 36,
      path: (s) => {
        const a = startAngle + s * TAU;
        return [Math.cos(a) * R, Math.sin(a) * R];
      },
      head: (u) => ease.outCubic(Math.min(1, u / 0.82)),
      tail: (u) => ease.inOut(Math.max(0, (u - 0.16) / 0.84)),
      width: (u) => 0.15 * ringWidth * k * (1 - ease.in(Math.max(0, (u - 0.65) / 0.35))),
      taper: (s) => 0.25 + 0.75 * Math.sin(s * Math.PI),
      color: ['secondary', 'primary', 'core'],
      alpha: flat ? 1 : keys([0, 0.95], [0.75, 0.95], [1, 0]),
      glow: 0.8,
    });
  } else {
    // Calm reduced-motion version: a gentle stationary accent arc that thins softly away.
    fx.ribbon({
      name: 'chalkStroke',
      space: 'ground',
      dur: ribbonDur,
      segments: 24,
      path: (s) => {
        const a = startAngle + s * TAU * 0.45;
        return [Math.cos(a) * R, Math.sin(a) * R];
      },
      head: 1,
      tail: 0,
      width: (u) => 0.11 * ringWidth * k * (1 - ease.out(u)),
      taper: (s) => Math.sin(s * Math.PI),
      color: ['secondary', 'primary', 'core'],
      alpha: flat ? 1 : keys([0, 0.72], [0.5, 0.72], [1, 0]),
      glow: 0.6,
    });
  }

  // 4. Lifted powder hush wave: puffs outward just as the last stroke closes, then settles flat onto the clay.
  const waveDur = Math.min(0.78, Math.max(0.32, 0.62 / Math.sqrt(fadeSpeed)));
  const waveAt = Math.min(closeAt, DURATION - waveDur - 0.16);
  const waveQuad = R * 1.48;
  if (flat) {
    fx.shape(solidRing, {
      name: 'powderWave',
      space: 'ground',
      at: waveAt,
      dur: waveDur,
      size: waveQuad,
      color: 'secondary',
      color2: 'core',
      color3: 'accent',
      glow: 0,
      p: {
        radius: ramp(0.68, 0.86, ease.outCubic),
        width: keys([0, 0.088 * ringWidth * Math.sqrt(chunk)], [0.25, 0.098 * ringWidth * Math.sqrt(chunk)], [0.86, 0], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'powderWave',
      space: 'ground',
      at: waveAt,
      dur: waveDur,
      size: waveQuad,
      color: 'secondary',
      color2: 'core',
      color3: 'accent',
      glow: 0.72,
      alpha: keys([0, 0], [0.16, 0.78], [0.65, 0.36], [1, 0]),
      p: {
        radius: ramp(0.68, 0.86, ease.outCubic),
        width: ramp(0.1 * ringWidth, 0.03 * ringWidth, ease.out),
        bloom: 0.75,
      },
    });
  }

  // 5. Fine airborne chalk dust: lifts into the still dawn air around the ring and falls back under real gravity.
  const dustEmit = Math.min(0.28, waveDur * 0.42);
  const dustMaxLife = Math.min(0.92, Math.max(0.38, 0.82 / Math.sqrt(fadeSpeed)), DURATION - waveAt - dustEmit - 0.14);
  const dustMinLife = Math.max(0.26, dustMaxLife * 0.58);
  fx.sprites({
    name: 'chalkDust',
    sprite: 'mote',
    at: Math.max(0, waveAt - 0.04),
    emit: dustEmit,
    count: Math.max(4, Math.round(dustCount)),
    life: [dustMinLife, dustMaxLife],
    from: { shape: 'ring', r: R },
    dir: UP,
    spread: 1.25,
    speed: [1.2 * lift, 2.35 * lift],
    gravity: 2.8,
    drag: 1.85,
    size: [0.065, 0.115],
    sizeOver: pix ? keys([0, 0.45], [0.16, 1], [0.72, 0.85], [1, 0]) : keys([0, 0.32], [0.18, 1], [0.75, 0.78], [1, 0.15]),
    alphaOver: pix ? undefined : fade(0.12, 0.3),
    wobble: calm ? undefined : { amp: 0.09, freq: 1.5 },
    color: ['core', 'primary', 'secondary'],
    glow: 0.75,
  });

  // 6. Coarser chalk crumbs / clay specks flicked up as the stroke closes, arcing and settling onto the clay.
  const speckMaxLife = Math.min(0.72, Math.max(0.32, 0.62 / Math.sqrt(fadeSpeed)), DURATION - waveAt - 0.16);
  const speckMinLife = Math.max(0.22, speckMaxLife * 0.55);
  fx.sprites({
    name: 'claySpecks',
    sprite: 'shard',
    at: waveAt,
    emit: Math.min(0.18, dustEmit * 0.65),
    count: Math.max(4, Math.round(dustCount * 0.45)),
    life: [speckMinLife, speckMaxLife],
    from: { shape: 'ring', r: R * 0.96 },
    dir: UP,
    spread: 1.15,
    speed: [1.35 * lift, 2.4 * lift],
    gravity: 5.2,
    drag: 1.3,
    size: [0.06, 0.098],
    aspect: [1.15, 1.85],
    rot: 'velocity',
    spin: calm ? 0 : [-4, 4],
    sizeOver: pix ? keys([0, 0.6], [0.15, 1], [0.76, 0.82], [1, 0]) : keys([0, 0.5], [0.15, 1], [0.8, 0.72], [1, 0.15]),
    alphaOver: pix ? undefined : fade(0.08, 0.28),
    color: ['accent', 'accent', 'secondary'],
    glow: 0.42,
  });

  // Dawn ground light warming the freshly drawn circle as it closes.
  fx.light({
    name: 'dawnLight',
    dur: Math.min(ringDur, 1.62),
    color: 'primary',
    intensity: keys([0, 0.25], [sweepFrac, 1.05], [holdEnd, 0.55], [1, 0]),
    radius: R * 2.6,
  });

  if (!calm) {
    fx.feel({ at: waveAt, shake: 0.04, zoom: 0.015 });
  }
  fx.sound('sweep', { at: 0, volume: 0.45, pitch: 1.15 });
  fx.sound('whoosh', { at: waveAt, volume: 0.35, pitch: 1.35 });
}

export default defineEffect({
  id: 'ambient.chalk-circle-drill-marks',
  title: 'Chalk Circle Drill Marks',
  category: 'ambient',
  kind: 'trace',
  objects: [],
  use: 'A training-yard chalk circle is freshly drawn on packed clay at dawn, lifting a pale hush of dust before settling flat. Place it on the ground where a bout or footwork drill begins.',
  find: {
    en: ['chalk circle', 'drill marks', 'training ring', 'chalk dust', 'sparring boundary', 'footwork marks', 'packed clay ring'],
    zh: ['粉笔圆圈', '训练场标线', '粉尘落定', '步法圆环', '演武场圈线'],
  },
  events: ['level.start', 'checkpoint', 'ui.ready'],
  timing: 'once',
  duration: DURATION,
  extent: 2.25,
  // At radius 2.2, liftHeight 1.8 and ringWidth 2, the powder wave quad reaches 3.26 and airborne specks reach ~3.55.
  extentMax: 3.8,
  elemental: true,
  source: 'chalk-circle-drill-marks/tamped-ring-hush',
  params: {
    dustCount: {
      default: 28,
      min: 8,
      max: 64,
      about: 'How many fine chalk specks lift off the fresh circle into the still dawn air.',
    },
    fadeSpeed: {
      default: 1,
      min: 0.75,
      max: 2.4,
      about: 'How quickly the chalk marks and lifted powder settle and fade away: 0.75 lingers, 2.4 clears fast.',
    },
    radius: {
      default: 1.35,
      min: 0.7,
      max: 2.2,
      about: 'Radius of the drawn chalk drill circle on the floor, in units.',
    },
    ringWidth: {
      default: 1,
      min: 0.5,
      max: 2,
      about: 'Thickness of the chalk ring and tamped powder rim: 0.5 is a crisp fine line, 2 is a broad chalk band.',
    },
    drillMarks: {
      default: 8,
      min: 4,
      max: 16,
      about: 'Heel dots and stance ticks spaced around the inside of the circle; rounded to a whole number.',
    },
    liftHeight: {
      default: 1,
      min: 0.4,
      max: 1.8,
      about: 'How high the chalk dust and clay specks lift off the boundary before gravity pulls them back down.',
    },
    strokeTime: {
      default: 0.48,
      min: 0.2,
      max: 0.85,
      about: 'Seconds the final chalk stroke takes to sweep closed around the training circle.',
    },
    chalkGrain: {
      default: 0.55,
      min: 0.1,
      max: 1,
      about: 'Hand-drawn chalk roughness and tamped powder stipple along the edge: 0.1 is sleek, 1 is heavily dusty.',
    },
  },
  variants: {
    dawnClay: {
      about: 'Warm sunlit clay and pale dawn chalk: a wider, rough-grained ring with thick lingering dust.',
      colors: ['#f6e7c8', '#d97b43', '#ffcf6b'],
      params: { radius: 1.75, fadeSpeed: 0.8, chalkGrain: 0.9, dustCount: 44 },
    },
    slateChalk: {
      about: 'Crisp studio mat chalk in cool slate and ice blue: a thin smooth ring with sixteen stance ticks and no clay specks.',
      colors: ['#d8f0ff', '#5c94d8', '#7df2d6'],
      params: { ringWidth: 0.65, drillMarks: 16, chalkGrain: 0.15, fadeSpeed: 1.7, strokeTime: 0.3 },
      parts: { claySpecks: { off: true } },
    },
    sparringRing: {
      about: 'A bold crimson bout boundary: wide tamped band, brisk closing stroke and a tall puff of dust and crumbs.',
      colors: ['#ff5c4d', '#b83228', '#ffd166'],
      params: { radius: 1.9, ringWidth: 1.75, dustCount: 54, liftHeight: 1.5, strokeTime: 0.28 },
      shake: 1.8,
    },
    quietPractice: {
      about: 'A small, subdued solo footwork circle with four cardinal heel marks, light dust and no powder wave.',
      params: { radius: 0.8, drillMarks: 4, dustCount: 14, liftHeight: 0.55, ringWidth: 0.8 },
      parts: { powderWave: { off: true } },
    },
    bluePowderSpread: {
      about: 'A vivid blue chalk powder mark that snaps down and puffs outward in a dusty spreading haze.',
      colors: ['#2191ff', '#1266e6', '#7ad0ff'],
      glow: 0.65,
      params: {
        radius: 1.32,
        ringWidth: 1.95,
        chalkGrain: 1,
        dustCount: 62,
        liftHeight: 1.35,
        strokeTime: 0.24,
        fadeSpeed: 0.85,
      },
      parts: {
        drillMarks: { off: true },
        powderWave: { colors: ['#2998ff', '#7ad0ff', '#1266e6'], size: 1.05 },
        chalkDust: { size: 1.25 },
      },
    },
    sequentialGlowingMarks: {
      about: 'Luminous chalk footwork marks that appear one after another in a glowing sequence with faint drifting chalk dust.',
      colors: ['#a8f4ff', '#38b6ff', '#fff0a6'],
      glow: 1.8,
      params: {
        radius: 1.45,
        ringWidth: 1.7,
        drillMarks: 10,
        strokeTime: 0.85,
        chalkGrain: 0.65,
        dustCount: 22,
        liftHeight: 0.8,
        fadeSpeed: 0.85,
      },
      parts: {
        chalkRing: { off: true },
        chalkStroke: { off: true },
        powderWave: { off: true },
        claySpecks: { off: true },
        drillMarks: { size: 1.15 },
      },
    },
    glowingWhiteChalk: {
      about: 'Glowing white chalk strokes trace a circle and short ticks, leaving fine powder along the rim.',
      colors: ['#ffffff', '#e3e8ee', '#ffffff'],
      glow: 1.7,
      params: {
        radius: 1.55,
        ringWidth: 0.9,
        chalkGrain: 0.84,
        drillMarks: 6,
        strokeTime: 0.85,
        dustCount: 12,
        liftHeight: 0.45,
        fadeSpeed: 0.85,
      },
      parts: {
        powderWave: { off: true },
        claySpecks: { off: true },
      },
    },
    pastelChalkLine: {
      about: 'A dusty chalk line that sweeps in and shifts across soft pastel pink, mint, lavender, and buttercup hues.',
      colors: ['#ffadd2', '#a8f0d8', '#c8b6ff'],
      glow: 0.9,
      params: {
        radius: 1.4,
        ringWidth: 1.15,
        chalkGrain: 0.72,
        dustCount: 38,
        liftHeight: 1.05,
        strokeTime: 0.65,
        fadeSpeed: 0.9,
      },
      parts: {
        drillMarks: { off: true },
        claySpecks: { off: true },
        chalkRing: { colors: ['#ffadd2', '#c8b6ff', '#fff3b0'] },
        chalkStroke: { colors: ['#a8f0d8', '#a0dcff', '#ffadd2'] },
        powderWave: { colors: ['#c8b6ff', '#fff3b0', '#a8f0d8'] },
        chalkDust: { colors: ['#fff3b0', '#ffadd2', '#a8f0d8'] },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
