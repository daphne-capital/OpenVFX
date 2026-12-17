import { bump, clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { hubcapWeldSeam, weldArcBloom } from '../../shapes/fire-scrap-armour-welding-sparks.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'tackCount'
  | 'bloomSize'
  | 'glowFade'
  | 'sparkCount'
  | 'sparkSpeed'
  | 'rimRadius'
  | 'smokeCount'
  | 'arcSpikes';

/** Total effect window in seconds; every layer finishes cleanly before this even at glowFade = 1. */
const DURATION = 0.72;
/** Arc radius fraction inside the hubcapWeldSeam quad so halos never touch the quad border. */
const SEAM_R = 0.56;
/** Half-angle span of the curved hubcap rim seam, in radians. */
const SEAM_SPAN = 1.08;
/** Quad margin multiplier for soft-theme ring shapes so outer bloom never clips the quad edge. */
const RING_ROOM = 1.42;

/**
 * Shared builder for normal and reduced-motion plays.
 * In `calm` (reduced motion) mode, rapid arc flicker, jagged arc jitter and camera shake are calmed
 * while preserving the molten hubcap rim seam, tack blooms, spark shower and welding sounds.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const { bloomSize, glowFade, sparkCount, sparkSpeed, rimRadius, smokeCount } = fx.p;
  const tackCount = Math.max(1, Math.round(fx.p.tackCount));
  const arcSpikes = Math.max(3, Math.round(fx.p.arcSpikes));
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // Compute exact world positions along the hubcap rim arc matching hubcapWeldSeam's geometry.
  const tackPoint = (idx: number): readonly [number, number] => {
    const a = tackCount === 1 ? 0 : lerp(-SEAM_SPAN * 0.82, SEAM_SPAN * 0.82, idx / (tackCount - 1));
    return [Math.sin(a) * rimRadius, -rimRadius * 0.72 + Math.cos(a) * rimRadius];
  };

  // Time spread across sequential tack strikes (0s for a single tack, up to 0.2s for 6 rapid tacks).
  const tackSpan = tackCount === 1 ? 0 : Math.min(0.2, 0.04 * (tackCount - 1));
  const seamDur = Math.max(0.32, Math.min(0.66, tackSpan + 0.48 * glowFade));
  const sparkSizeOver = pix
    ? keys([0, 0.5], [0.12, 1], [0.72, 0.8], [1, 0])
    : keys([0, 0.4], [0.12, 1], [0.76, 0.65], [1, 0]);
  const sparkAlpha = pix ? undefined : fade(0.05, 0.32);

  // ---- 1. Rising flux smoke puffs & buoyant cooling cinders curling UP behind and above the weld rim.
  const smokeTotal = Math.round(smokeCount);
  if (smokeTotal >= 1) {
    const puffN = Math.max(2, Math.round(smokeTotal * 0.55));
    const cinderN = Math.max(2, Math.round(smokeTotal * 0.45));
    const smokeAlpha = pix ? undefined : fade(0.1, 0.36);

    fx.sprites({
      name: 'slagSmoke',
      sprite: 'puff',
      at: 0.04,
      emit: Math.max(0.14, tackSpan + 0.08),
      count: puffN * fx.intensity,
      life: [0.24 * (0.55 + 0.45 * glowFade), 0.4 * (0.55 + 0.45 * glowFade)],
      from: { shape: 'box', w: rimRadius * 1.4, h: 0.24, at: [0, 0.26 * rimRadius] },
      dir: Math.PI / 2,
      spread: 0.85,
      speed: [1.1, 2.2],
      gravity: -3.2,
      drag: 2.4,
      wobble: calm ? undefined : { amp: 0.16, freq: 2.5 },
      size: flat ? [0.1 * k, 0.18 * k] : [0.14 * k, 0.25 * k],
      sizeOver: keys([0, 0.35], [0.22, 1], [0.72, 0.85], [1, 0]),
      alpha: soft ? 0.58 : 1,
      alphaOver: smokeAlpha,
      color: own('slagSmoke') ? ['primary', 'secondary'] : ['secondary', 'primary'],
      glow: soft ? 0.28 : 0,
    });

    fx.sprites({
      name: 'slagSmoke',
      sprite: 'mote',
      at: 0.03,
      emit: Math.max(0.15, tackSpan + 0.1),
      count: cinderN * fx.intensity,
      life: [0.26 * (0.55 + 0.45 * glowFade), 0.42 * (0.55 + 0.45 * glowFade)],
      from: { shape: 'box', w: rimRadius * 1.35, h: 0.26, at: [0, 0.22 * rimRadius] },
      dir: Math.PI / 2,
      spread: 1.05,
      speed: [1.2, 2.5],
      gravity: -3.5,
      drag: 2.0,
      wobble: calm ? undefined : { amp: 0.18, freq: 3.2 },
      size: [0.062 * k, 0.118 * k],
      sizeOver: sparkSizeOver,
      alphaOver: smokeAlpha,
      color: own('slagSmoke') ? ['secondary', 'primary'] : ['accent', 'secondary'],
      glow: soft ? 0.85 : 0.15,
    });
  }

  // ---- 2. Curved salvaged hubcap patch weld seam igniting along the rim and cooling down.
  const seamQuad = (rimRadius / SEAM_R) * k;
  const seamWidth = (0.06 + 0.022 * Math.min(bloomSize, 1.85)) * (flat ? Math.sqrt(chunk) : 1);
  fx.shape(hubcapWeldSeam, {
    name: 'weldSeam',
    at: 0,
    dur: seamDur,
    pos: [0, 0],
    size: [seamQuad, seamQuad],
    color: 'primary',
    color2: hot('weldSeam'),
    color3: own('weldSeam') ? 'secondary' : 'accent',
    alpha: flat ? 1 : keys([0, 0.45], [0.1, 0.96], [0.7, 0.85], [1, 0]),
    glow: soft ? 0.88 : 0.18,
    p: {
      radius: SEAM_R,
      span: SEAM_SPAN,
      width: keys([0, seamWidth * 0.72], [0.18, seamWidth], [0.76, seamWidth * 0.78], [0.96, 0]),
      progress: tackCount === 1 ? ramp(0.28, 1.0, ease.outCubic) : ramp(0.14, 1.0, ease.out),
      heat: keys([0, 0.75], [0.16, 1.0], [0.68, 0.65], [0.95, 0]),
      ripples: Math.max(6, tackCount * 3),
    },
  });

  // ---- 3. Snappy electric arc-pop pressure rings around the primary tack strikes.
  const ringStrikes = tackCount >= 4 ? 2 : 1;
  for (let i = 0; i < ringStrikes; i += 1) {
    const idx = ringStrikes === 1 ? Math.floor(tackCount / 2) : i === 0 ? 0 : tackCount - 1;
    const pt = tackPoint(idx);
    const startAt = tackCount === 1 ? 0 : (idx / (tackCount - 1)) * tackSpan;
    const ringR = (0.6 + 0.36 * bloomSize) * k;
    const ringDur = Math.max(0.15, 0.22 * (0.65 + 0.35 * glowFade));
    if (flat) {
      fx.shape(solidRing, {
        name: 'shockRing',
        at: startAt,
        dur: ringDur,
        pos: [pt[0], pt[1]],
        size: ringR,
        color: own('shockRing') ? 'primary' : 'accent',
        color2: hot('shockRing'),
        glow: 0,
        p: {
          radius: ramp(0.18, 0.88, ease.outCubic),
          width: keys([0, 0.15 * chunk], [0.45, 0.1 * chunk], [0.9, 0]),
        },
      });
    } else {
      fx.shape(ring, {
        name: 'shockRing',
        at: startAt,
        dur: ringDur,
        pos: [pt[0], pt[1]],
        size: ringR * RING_ROOM,
        color: own('shockRing') ? 'primary' : 'accent',
        color2: hot('shockRing'),
        alpha: keys([0, 0.3], [0.14, 0.85], [0.85, 0.18], [1, 0]),
        glow: 0.9,
        p: {
          radius: ramp(0.16 / RING_ROOM, 0.86 / RING_ROOM, ease.outCubic),
          width: ramp(0.14 / RING_ROOM, 0.025 / RING_ROOM, ease.out),
          bloom: 0.8,
        },
      });
    }
  }

  // ---- 4. Crackling electric arc tendrils jumping across the hubcap weld rim.
  const flashCount = calm ? 2 : Math.min(4, Math.max(2, Math.ceil(tackCount * 0.7)));
  for (let i = 0; i < flashCount; i += 1) {
    const idx = tackCount === 1 ? 0 : Math.min(tackCount - 1, Math.round((i / Math.max(1, flashCount - 1)) * (tackCount - 1)));
    const pt = tackPoint(idx);
    const startAt = tackCount === 1 ? 0.01 * i : (idx / (tackCount - 1)) * tackSpan;
    const ang = fx.rand.angle();
    const len = (0.52 + 0.34 * bloomSize) * k;
    const kink1 = fx.rand.range(-0.24, 0.24) * (calm ? 0.35 : 1);
    const kink2 = fx.rand.range(-0.24, 0.24) * (calm ? 0.35 : 1);
    const w = (0.048 + 0.022 * bloomSize) * (flat ? Math.sqrt(chunk) : 1) * k;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);

    fx.ribbon({
      name: 'arcFlashes',
      at: startAt,
      dur: 0.15 + 0.05 * glowFade,
      path: (s, u) => {
        const d = s * len;
        const jitter = Math.sin(s * Math.PI) * (s < 0.5 ? kink1 : kink2) * (1 + (calm ? 0 : 0.35 * Math.sin(u * 26)));
        return [pt[0] + cosA * d - sinA * jitter, pt[1] + sinA * d + cosA * jitter];
      },
      head: ramp(0, 1, ease.outExpo),
      tail: keys([0, 0], [0.22, 0], [0.92, 1]),
      width: keys([0, w], [0.45, w * 0.8], [0.9, 0]),
      taper: (s) => 0.35 + 0.65 * Math.sin(s * Math.PI),
      color: own('arcFlashes')
        ? ['primary', 'secondary']
        : soft
          ? ['accent', hot('arcFlashes'), 'primary']
          : i % 2 === 0
            ? 'accent'
            : 'primary',
      alpha: flat ? 1 : fall(0.55),
      glow: soft ? 0.95 : 0.2,
      segments: 10,
    });
  }

  // ---- 5. Blinding electric arc blooms at each weld tack point along the rim + dynamic lighting.
  const bloomQuad = (0.72 + 0.44 * bloomSize) * k;
  const tackDur = Math.max(0.26, Math.min(0.46, 0.44 * glowFade));
  for (let i = 0; i < tackCount; i += 1) {
    const frac = tackCount === 1 ? 0 : i / (tackCount - 1);
    const startAt = frac * tackSpan;
    const pt = tackPoint(i);
    const isHero = i === Math.floor(tackCount / 2);
    const sz = bloomQuad * (isHero ? 1.14 : 0.88);

    fx.shape(weldArcBloom, {
      name: 'arcBloom',
      at: startAt,
      dur: tackDur,
      pos: [pt[0], pt[1]],
      size: [sz, sz],
      rot: fx.rand.angle(),
      color: 'primary',
      color2: hot('arcBloom'),
      color3: 'secondary',
      alpha: flat ? 1 : keys([0, 0.85], [0.1, 1.0], [0.72, 0.78], [1, 0]),
      glow: soft ? 0.96 : 0.25,
      p: {
        scale: keys([0, 0.34], [0.1, 0.6], [0.5, 0.48], [0.95, 0]),
        spikes: arcSpikes,
        arc: keys([0, 0.9], [0.08, 1.0], [0.42, 0.28], [0.6, 0]),
        heat: keys([0, 0.65], [0.14, 1.0], [0.74, 0.55], [0.95, 0]),
        flicker: calm ? 0 : ramp(0, 2.5),
      },
    });
  }

  const midPt = tackPoint(Math.floor(tackCount / 2));
  fx.light({
    name: 'arcBloom',
    at: 0,
    dur: Math.min(0.68, tackSpan + tackDur),
    pos: [midPt[0], midPt[1]],
    color: 'primary',
    intensity: (u) => (1.35 + 0.65 * bloomSize) * bump(0.18)(u),
    radius: (2.3 + 1.2 * bloomSize) * k,
  });

  // ---- 6. Lively parabolic welding spark shower & molten slag spatter arcing across the bench.
  const sparkStretch = pix ? 1.5 : soft ? 5.2 : 2.3;
  for (let i = 0; i < tackCount; i += 1) {
    const pt = tackPoint(i);
    const frac = tackCount === 1 ? 0 : i / (tackCount - 1);
    const startAt = frac * tackSpan;
    const shareFast = Math.max(4, Math.round((sparkCount * 0.72) / tackCount));
    const shareSlag = Math.max(2, Math.round((sparkCount * 0.28) / tackCount));

    // White-hot needle welding sparks bursting radially & slightly upward in wide parabolic arcs across the bench.
    fx.sprites({
      name: 'sparks',
      sprite: 'spark',
      at: startAt,
      emit: 0.04,
      count: shareFast * fx.intensity,
      life: [0.22 + 0.09 * glowFade, 0.34 + 0.1 * glowFade],
      from: { shape: 'ring', r: 0.08 * bloomSize, at: [pt[0], pt[1]] },
      dir: Math.PI * 0.5,
      spread: 5.4,
      speed: [sparkSpeed * 0.45, sparkSpeed],
      gravity: 9.2,
      drag: 2.4,
      size: soft ? [0.044 * k, 0.072 * k] : [0.058 * k, 0.098 * k],
      aspect: [sparkStretch * 0.75, sparkStretch * 1.3],
      sizeOver: sparkSizeOver,
      alphaOver: sparkAlpha,
      color: own('sparks') ? ['primary', 'secondary'] : [hot('sparks'), 'primary', 'accent'],
      glow: soft ? 0.96 : 0.25,
    });

    // Heavier molten slag flecks tumbling outward with crisp accent/secondary contrast.
    fx.sprites({
      name: 'sparks',
      sprite: 'shard',
      at: startAt + 0.01,
      emit: 0.04,
      count: shareSlag * fx.intensity,
      life: [0.2 + 0.07 * glowFade, 0.32 + 0.08 * glowFade],
      from: { shape: 'disc', r: 0.09 * bloomSize, at: [pt[0], pt[1]] },
      dir: Math.PI * 0.5,
      spread: 5.0,
      speed: [sparkSpeed * 0.3, sparkSpeed * 0.72],
      gravity: 11.2,
      drag: 2.3,
      spin: calm ? 0 : [-9, 9],
      size: [0.056 * k, 0.098 * k],
      aspect: [1.15, 1.8],
      sizeOver: sparkSizeOver,
      alphaOver: sparkAlpha,
      color: own('sparks') ? ['secondary', 'primary'] : ['accent', 'secondary'],
      glow: soft ? 0.75 : 0.15,
    });
  }

  // ---- Audio & camera feel.
  if (!calm) {
    fx.feel({ at: 0, shake: clamp01(0.1 + 0.11 * bloomSize), hitstop: 28 });
  }
  fx.sound('zap', { at: 0, pitch: 1.15 + 0.15 * bloomSize, volume: clamp01(0.55 + 0.25 * bloomSize) });
  fx.sound('hit', { at: 0.01, pitch: 1.4, volume: clamp01(0.4 + 0.2 * bloomSize) });
  fx.sound('sparkle', { at: 0.05, pitch: 1.1, volume: clamp01(0.35 + 0.2 * (sparkCount / 40)) });
}

export default defineEffect({
  id: 'fire.scrap-armour-welding-sparks',
  title: 'Scrap Armour Welding Sparks',
  category: 'fire',
  kind: 'spray',
  objects: ['weldSeam'],
  use: 'A welder strikes arc tacks along a salvaged hubcap armour patch, blooming sharp arc light at the rim and showering molten sparks across the bench; place at the weld seam.',
  find: {
    en: [
      'scrap armour welding sparks',
      'welding sparks',
      'arc weld',
      'tack weld',
      'hubcap patch',
      'molten sparks',
      'metal repair',
      'arc bloom',
      'wasteland forge',
      'spark ring',
    ],
    zh: ['废土装甲焊接火花', '电焊火花', '点焊弧光', '轮毂补丁焊缝', '熔渣飞溅', '金属修补'],
  },
  events: ['hit.blocked', 'hit.heavy', 'bullet.impact'],
  timing: 'once',
  duration: DURATION,
  extent: 2.2,
  center: [0, -0.05],
  extentMax: 3.9,
  elemental: true,
  source: 'scrap-armour-welding-sparks/hubcap-patch-tack-bloom',
  params: {
    tackCount: {
      default: 3,
      min: 1,
      max: 6,
      about: 'Number of electric arc tacks struck in rapid succession along the hubcap rim; rounded to a whole number.',
    },
    bloomSize: {
      default: 1.12,
      min: 0.5,
      max: 1.85,
      about: 'Size of the blinding arc bloom, diffraction spikes and molten tack puddle at each strike.',
    },
    glowFade: {
      default: 0.78,
      min: 0.35,
      max: 1.0,
      about: 'How long the heated weld seam and molten tack beads glow before cooling away, as a share of the window.',
    },
    sparkCount: {
      default: 40,
      min: 8,
      max: 72,
      about: 'Total count of arcing welding sparks and molten slag flecks thrown across the bench.',
    },
    sparkSpeed: {
      default: 5.8,
      min: 2.8,
      max: 8.8,
      about: 'Launch speed of the welding spark shower in units per second; faster sparks arc further outward.',
    },
    rimRadius: {
      default: 1.05,
      min: 0.55,
      max: 1.55,
      about: 'Curved radius of the clamped hubcap patch rim seam in units.',
    },
    smokeCount: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Buoyant flux smoke puffs and rising hot cinders curling upward from the fresh weld; 0 for none.',
    },
    arcSpikes: {
      default: 6,
      min: 3,
      max: 10,
      about: 'Number of sharp electric arc diffraction spikes radiating from each weld tack; rounded to a whole number.',
    },
  },
  variants: {
    singleTack: {
      about: 'One sharp pinpoint tack weld: a single intense arc flash throwing a tight ring of crisp sparks.',
      speed: 1.2,
      params: { tackCount: 1, bloomSize: 0.95, glowFade: 0.55, sparkCount: 24, sparkSpeed: 4.8, smokeCount: 5 },
    },
    arcOverload: {
      about: 'A blinding blue-white high-voltage arc: six rapid tacks with huge spiky blooms, crackling light and fierce spatter.',
      colors: ['#5ce1ff', '#255cff', '#ffae38', '#ffffff'],
      jitter: 0.5,
      params: { tackCount: 6, bloomSize: 1.7, sparkCount: 68, sparkSpeed: 8.4, arcSpikes: 10 },
      shake: 1.9,
    },
    rustGrind: {
      about: 'A gritty rust-orange scrapyard repair: warm amber sparks and heavy curling flux smoke with no shock ring.',
      colors: ['#ff8a24', '#a83610', '#ffd44d', '#fff4cc'],
      params: { tackCount: 4, bloomSize: 0.72, glowFade: 0.92, sparkCount: 56, smokeCount: 22 },
      parts: { shockRing: { off: true } },
    },
    shinyScraps: {
      about: 'Bright silver-steel flecks tumbling out in a wide shower of shiny metal scraps with little smoke.',
      colors: ['#dfe8f0', '#7f93a6', '#ffffff', '#fff2c2'],
      params: { tackCount: 2, bloomSize: 0.7, glowFade: 0.75, sparkCount: 72, sparkSpeed: 3.6, smokeCount: 2 },
    },
    coldSolder: {
      about: 'A quiet, smokeless precision spot-weld: compact teal-violet arc pop with minimal sparks, no arc tendrils and fast cooling.',
      colors: ['#3ef0c8', '#5b42e8', '#e6ff6b', '#ffffff'],
      params: { tackCount: 2, bloomSize: 0.75, glowFade: 0.45, sparkCount: 14, sparkSpeed: 3.6, smokeCount: 0 },
      parts: { arcFlashes: { off: true } },
    },
    greenBranchSeam: {
      about: 'A green flash runs along a curved branch seam and sends short forks of light out from the join.',
      colors: ['#34ed54', '#07883b', '#97ff48', '#caffaa'],
      speed: 1.5,
      params: { tackCount: 4, bloomSize: 0.95, glowFade: 0.54, rimRadius: 1.3, smokeCount: 0, arcSpikes: 3 },
      parts: {
        shockRing: { off: true },
        sparks: { off: true },
        arcBloom: { size: 0.5, delay: 0.08 },
        arcFlashes: { size: 1.4, delay: 0.08 },
      },
    },
    plasmaCut: {
      about: 'A scorching magenta-gold plasma tack: wide curved seam glow, heavy falling slag and loud electric pop.',
      colors: ['#ff3b9a', '#8c1458', '#ffe04a', '#ffffff'],
      params: { tackCount: 5, bloomSize: 1.45, rimRadius: 1.4, sparkCount: 60, sparkSpeed: 8.0, arcSpikes: 8 },
      sounds: { hit: 'explosion' },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
