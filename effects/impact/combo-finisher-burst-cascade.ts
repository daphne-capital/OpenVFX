import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { chimeStar, tallyBellRim } from '../../shapes/impact-combo-finisher-burst-cascade.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'sparkCount'
  | 'tapSize'
  | 'cascadeReach'
  | 'cascadeWaves'
  | 'sparkReach'
  | 'glintRays'
  | 'rimHarmonics'
  | 'riseMotes';

const DURATION = 0.58;
const UP = Math.PI / 2;

/** Shared builder for normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const tap = fx.p.tapSize;
  const reach = fx.p.cascadeReach;
  const waves = Math.max(1, Math.round(fx.p.cascadeWaves));
  const sparkVel = fx.p.sparkReach;
  const rays = Math.max(3, Math.round(fx.p.glintRays));
  const harmonics = Math.max(3, Math.round(fx.p.rimHarmonics));
  const motes = fx.p.riseMotes;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Strike angle along the upper/side rim of the bell so rim sparks leap upward/outward and arc back under gravity.
  const strikeAngle = UP + (fx.rand.next() - 0.5) * 2.2;
  const starRot = fx.rand.angle();

  // ---- 1. bellRim: vibrating brass bell mouth with standing-wave harmonic nodes and hot rim tap point.
  // Appears immediately on strike, resonates briefly, and thins cleanly away without ghosts.
  const rimQuad = 0.96 * tap * k;
  const rimWidth = Math.min(0.135, 0.085 * Math.sqrt(chunk));
  const rimNode = Math.min(0.125, 0.082 * Math.sqrt(chunk));
  fx.shape(tallyBellRim, {
    name: 'bellRim',
    dur: calm ? 0.4 : 0.34,
    size: rimQuad,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 0.9 : 0.18,
    alpha: flat ? 1 : keys([0, 0.78], [0.14, 1], [0.6, 0.75], [1, 0]),
    p: {
      radius: keys([0, 0.48], [0.16, 0.65], [0.75, 0.71], [1, 0.74]),
      width: flat
        ? keys([0, rimWidth * 0.85], [0.16, rimWidth * 1.18], [0.55, rimWidth * 0.85], [0.85, 0], [1, 0])
        : keys([0, rimWidth * 0.78], [0.18, rimWidth * 1.05], [0.72, rimWidth * 0.58], [1, 0.015]),
      harmonics,
      wobble: calm ? 0.012 : 0.052,
      nodeR: flat
        ? keys([0, rimNode * 0.65], [0.18, rimNode * 1.12], [0.56, rimNode * 0.88], [0.84, 0], [1, 0])
        : keys([0, rimNode * 0.75], [0.2, rimNode * 1.05], [0.74, rimNode * 0.62], [1, 0.01]),
      strike: strikeAngle,
      bloom: soft ? 0.95 : 0,
    },
  });

  // ---- 2. strikeGlint: razor-sharp multi-ray impact star popping on the bell rim strike point + focal light.
  const glintOffset: [number, number] = [
    Math.cos(strikeAngle) * 0.3 * tap * k,
    Math.sin(strikeAngle) * 0.3 * tap * k,
  ];
  const glintSize = (calm ? 0.88 : 1.15) * tap * k;
  const glintDur = calm ? 0.28 : 0.24;
  fx.shape(chimeStar, {
    name: 'strikeGlint',
    pos: glintOffset,
    dur: glintDur,
    size: glintSize,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 1 : 0.28,
    alpha: flat ? 1 : keys([0, 0.9], [0.18, 1], [0.58, 0.7], [1, 0]),
    p: {
      radius: flat
        ? keys([0, 0.42], [0.18, 0.92], [0.55, 0.72], [0.86, 0], [1, 0])
        : keys([0, 0.45], [0.18, 0.94], [0.74, 0.68], [1, 0.1]),
      width: flat
        ? keys([0, 0.14], [0.2, 0.165 * Math.sqrt(chunk)], [0.58, 0.11], [0.86, 0], [1, 0])
        : keys([0, 0.14], [0.2, 0.155], [1, 0.025]),
      core: flat
        ? keys([0, 0.11], [0.18, 0.185], [0.58, 0.12], [0.85, 0], [1, 0])
        : keys([0, 0.12], [0.2, 0.175], [1, 0.03]),
      rays,
      spin: calm ? starRot : ramp(starRot, starRot + 0.42, ease.outCubic),
      bloom: soft ? 1 : 0,
    },
  });
  fx.light({
    name: 'strikeGlint',
    pos: glintOffset,
    dur: 0.28,
    color: 'accent',
    intensity: (u) => 1.5 * tap * fall(0.08, ease.out)(u),
    radius: 3.0 * tap,
  });

  // ---- 3. cascadeRings: staggered escalating combo shockwave rings radiating outward in sequence.
  // Alternates secondary / primary / accent so every wave of the cascade reads distinctly and all game colours shine.
  const waveColors: readonly (readonly [Role, Role])[] = [
    ['secondary', 'core'],
    ['accent', 'core'],
    ['primary', 'secondary'],
    ['secondary', 'accent'],
  ];
  for (let i = 0; i < waves; i++) {
    const frac = waves === 1 ? 1 : 0.56 + (0.44 * i) / (waves - 1);
    const delay = i * (calm ? 0.065 : 0.055);
    const dur = Math.min(0.32, 0.23 + 0.028 * i);
    const waveSize = reach * frac * (calm ? 0.86 : 1) * k;
    const [c0, c1] = waveColors[i % waveColors.length] ?? ['secondary', 'core'];
    const wPeak = Math.min(0.135, (0.085 + 0.014 * i) * Math.sqrt(chunk));

    if (flat) {
      fx.shape(solidRing, {
        name: 'cascadeRings',
        at: 0.02 + delay,
        dur,
        size: waveSize,
        color: c0,
        color2: c1,
        glow: 0,
        p: {
          radius: ramp(0.24, 0.92, ease.outCubic),
          width: keys([0, wPeak * 0.78], [0.2, wPeak * 1.15], [0.64, wPeak * 0.72], [0.76, 0], [1, 0]),
        },
      });
    } else {
      fx.shape(ring, {
        name: 'cascadeRings',
        at: 0.02 + delay,
        dur,
        size: waveSize * 1.12,
        color: c0,
        color2: c1,
        glow: 0.88,
        alpha: keys([0, 0], [0.14, 0.92 - 0.07 * i], [0.7, 0.38], [1, 0]),
        p: {
          radius: ramp(0.22, 0.82, ease.outCubic),
          width: ramp(0.115 + 0.012 * i, 0.022, ease.out),
          bloom: 0.8,
        },
      });
    }
  }

  // ---- 4. rimSparks: pale sparks jumping off the struck bell rim + radial finisher shards dropping under real gravity.
  const totalSparks = Math.max(2, Math.round(fx.p.sparkCount * fx.intensity));
  const rimCount = Math.max(1, Math.round(totalSparks * 0.55));
  const shardCount = Math.max(1, totalSparks - rimCount);

  const vScale = (calm ? 0.58 : 1) * sparkVel;
  const gDown = calm ? 8.0 : 14.0;
  const sparkAlpha = pix ? undefined : keys([0, 0.85], [0.2, 1], [0.76, 0.82], [1, 0]);
  const sparkSizeOver = pix
    ? keys([0, 0.52], [0.18, 1.2], [0.64, 0.78], [0.92, 0], [1, 0])
    : keys([0, 0.58], [0.18, 1.2], [0.76, 0.48], [1, 0]);

  // First-tap pale sparks jumping sharply off the bell rim around the strike point.
  fx.sprites({
    name: 'rimSparks',
    at: 0.015,
    emit: 0.04,
    sprite: 'spark',
    count: rimCount,
    life: [0.24, 0.38],
    from: { shape: 'arc', r: 0.54 * tap, a0: strikeAngle - 0.85, a1: strikeAngle + 0.85 },
    dir: strikeAngle,
    spread: calm ? 0.95 : 1.55,
    speed: [4.6 * vScale, 7.0 * vScale],
    gravity: gDown,
    drag: 2.3,
    rot: 'velocity',
    size: [0.064, 0.105],
    aspect: [2.6, 4.4],
    sizeOver: sparkSizeOver,
    alphaOver: sparkAlpha,
    color: ['core', 'primary', 'accent'],
    glow: 1,
  });

  // Escalating combo finisher shards scattering radially on the second beat and falling cleanly under gravity.
  fx.sprites({
    name: 'rimSparks',
    at: 0.065,
    emit: 0.05,
    sprite: 'shard',
    count: shardCount,
    life: [0.26, 0.42],
    from: { shape: 'ring', r: 0.46 * tap },
    dir: UP,
    spread: calm ? 2.4 : 3.8,
    speed: [3.2 * vScale, 5.4 * vScale],
    gravity: gDown * 0.9,
    drag: 2.2,
    rot: [0, TAU],
    spin: calm ? [-1.2, 1.2] : [-10, 10],
    size: [0.072, 0.122],
    aspect: [1.15, 1.75],
    sizeOver: sparkSizeOver,
    alphaOver: sparkAlpha,
    color: ['accent', 'secondary', 'core'],
    glow: 0.94,
  });

  // ---- 5. risingMotes: warm buoyant chime motes lifting upward from the finisher impact.
  // Negative gravity lets a game's gravity/wind options steer them naturally; 0 turns them off cleanly ("0 for none").
  if (motes > 0) {
    fx.sprites({
      name: 'risingMotes',
      at: 0.05,
      emit: 0.07,
      sprite: 'mote',
      count: Math.max(1, Math.round(motes * fx.intensity)),
      life: [0.28, 0.42],
      from: { shape: 'disc', r: 0.56 * tap },
      dir: UP,
      spread: calm ? 0.55 : 1.05,
      speed: [1.3 * Math.sqrt(sparkVel), 2.3 * Math.sqrt(sparkVel)],
      gravity: calm ? -2.4 : -3.8,
      drag: 1.8,
      wobble: { amp: calm ? 0.025 : 0.07, freq: 2.2 },
      size: [0.066, 0.112],
      sizeOver: pix
        ? keys([0, 0.42], [0.22, 1], [0.68, 0.8], [0.92, 0], [1, 0])
        : keys([0, 0.38], [0.22, 1], [0.76, 0.72], [1, 0.1]),
      alphaOver: pix ? undefined : fade(0.1, 0.4),
      color: ['secondary', 'accent', 'core'],
      glow: 0.95,
    });
  }

  // ---- Feel and timed sounds: bright brass chime + crisp tap at 0, escalating finisher punch on the cascade beat.
  fx.feel({ shake: 0.18, hitstop: 36, zoom: 0.04 });
  fx.sound('sparkle', { at: 0, volume: 0.72, pitch: 1.35 });
  fx.sound('hit', { at: 0, volume: 0.62, pitch: 1.18 });
  fx.sound('heavy', { at: 0.09, volume: 0.54, pitch: 1.08 });
}

export default defineEffect({
  id: 'impact.combo-finisher-burst-cascade',
  title: 'Combo Finisher Burst Cascade',
  category: 'impact',
  kind: 'rings',
  objects: ['bellRim'],
  source: 'combo-finisher-burst-cascade/tallybell-first-tap',
  use: 'A resonant tallybell tap triggers a crisp combo finisher cascade of vibrating harmonic rims, escalating impact rings, jumping rim sparks and rising glow motes.',
  find: {
    en: [
      'combo finisher',
      'burst cascade',
      'tallybell',
      'brass bell tap',
      'hit spark cascade',
      'escalating impact rings',
      'fighting game finisher',
      'chime impact',
      'radial burst',
    ],
    zh: ['连击终结', '连段爆发', '冲击环层叠', '铜铃轻击', '格斗终结技', '共鸣火花'],
  },
  events: ['hit.crit', 'hit.heavy', 'hit.light', 'charge.release'],
  timing: 'once',
  duration: DURATION,
  attack: 0.04,
  extent: 2.2,
  center: [0, 0.15],
  // At cascadeReach 2.5, tapSize 1.7, sparkReach 1.6 and riseMotes 20 together,
  // the outer rings, rim sparks and rising motes stay within ~4.1 units of center.
  extentMax: 4.3,
  elemental: true,
  params: {
    sparkCount: {
      default: 14,
      min: 4,
      max: 32,
      about: 'How many pale rim sparks and combo finisher shards jump off the strike point.',
    },
    tapSize: {
      default: 1,
      min: 0.55,
      max: 1.7,
      about: 'Scale of the vibrating brass bell rim and resonant strike star at the contact point.',
    },
    cascadeReach: {
      default: 1.75,
      min: 0.9,
      max: 2.5,
      about: 'Outer radius in units reached by the escalating combo impact rings.',
    },
    cascadeWaves: {
      default: 3,
      min: 1,
      max: 4,
      about: 'How many staggered escalating rings ripple outward from the strike; rounded to a whole number.',
    },
    sparkReach: {
      default: 1,
      min: 0.55,
      max: 1.6,
      about: 'How fast and far the jumping rim sparks and finisher shards travel.',
    },
    glintRays: {
      default: 4,
      min: 3,
      max: 8,
      about: 'Number of razor-tapered star rays in the impact strike glint; rounded to a whole number.',
    },
    rimHarmonics: {
      default: 6,
      min: 3,
      max: 12,
      about: 'Number of vibrating harmonic nodes spaced around the struck bell rim; rounded to a whole number.',
    },
    riseMotes: {
      default: 8,
      min: 0,
      max: 20,
      about: 'Warm buoyant chime motes lifting upward after the burst; 0 for none.',
    },
  },
  variants: {
    brassChime: {
      about: 'Warm temple brass: a wide golden-amber bell rim, bright ivory sparks and a gentle lift of buoyant motes.',
      colors: ['#ffc845', '#b86814', '#ffe999', '#fffdf0'],
      params: { tapSize: 1.35, rimHarmonics: 8, cascadeWaves: 3, sparkCount: 16, riseMotes: 14 },
    },
    brassPulse: {
      about: 'A bright glint on a brass chime sends two slow pulses of golden light outward.',
      colors: ['#e5a034', '#ffb52d', '#ffbd32', '#ffdf83'],
      speed: 0.46,
      glow: 1.2,
      params: { tapSize: 1.05, rimHarmonics: 8, cascadeWaves: 2, cascadeReach: 2.25, riseMotes: 0 },
      parts: {
        rimSparks: { off: true },
        strikeGlint: { size: 0.52 },
        cascadeRings: { delay: 0.1, speed: 0.85 },
      },
    },
    rimLightNodes: {
      about: 'Eight points of light tremble along a blue bell rim as the chime fades.',
      colors: ['#467fe0', '#173673', '#64faff', '#fffce7'],
      params: { tapSize: 1.7, rimHarmonics: 8, riseMotes: 0 },
      parts: {
        bellRim: { speed: 0.62, size: 1.32 },
        strikeGlint: { off: true },
        cascadeRings: { off: true },
        rimSparks: { off: true },
      },
    },
    grandFinisher: {
      about: 'Full combo climax: four wide crimson-gold impact rings, an eight-ray star flash and a dense cascade of sparks.',
      colors: ['#ff3b5c', '#9e1142', '#ffd23f', '#ffffff'],
      params: { cascadeWaves: 4, cascadeReach: 2.2, sparkCount: 30, sparkReach: 1.45, glintRays: 8, tapSize: 1.4, riseMotes: 16 },
      shake: 2.0,
      speed: 0.85,
    },
    firstTap: {
      about: 'Crisp opening jab: a tight silver-cyan rim tap with one clean ring, a few fast sparks and no rising motes.',
      colors: ['#6beeff', '#1c63d6', '#e0fbff'],
      params: { tapSize: 0.72, cascadeWaves: 1, cascadeReach: 1.05, sparkCount: 6, glintRays: 4, riseMotes: 0 },
      scale: 0.85,
      speed: 1.2,
    },
    arcaneBell: {
      about: 'Mystic resonant chime: slow violet-emerald harmonic rings with twelve rim nodes and abundant rising motes.',
      colors: ['#9b5cff', '#2d1c8c', '#45ffba', '#f0e8ff'],
      params: { rimHarmonics: 12, cascadeWaves: 4, tapSize: 1.3, glintRays: 6, riseMotes: 20, sparkCount: 12 },
      speed: 0.78,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
