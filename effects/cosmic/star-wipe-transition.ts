import { clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { starSeed, starWipeAperture } from '../../shapes/cosmic-star-wipe-transition.ts';

type Params =
  | 'pointCount'
  | 'revealSpeed'
  | 'wipeRadius'
  | 'bandWidth'
  | 'sharpness'
  | 'spinTurns'
  | 'sparkCount'
  | 'dustCount';

const DURATION = 0.92;

/** Shared builder for full and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const points = Math.round(fx.p.pointCount);
  const speed = fx.p.revealSpeed;
  const R = fx.p.wipeRadius;
  const band = fx.p.bandWidth;
  const sharp = fx.p.sharpness;
  const spinRad = (calm ? 0 : fx.p.spinTurns) * TAU;
  const k = fx.intensity;

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const onDark = fx.look.backdrop !== 'light';

  const hot: Role = onDark ? 'core' : 'accent';

  // Reveal timing scaled cleanly inside DURATION so faster revealSpeed opens snappier while slower glides full length.
  const wipeDur = Math.min(0.84, Math.max(0.46, 0.78 / Math.sqrt(speed)));
  const seedDur = Math.min(0.25, wipeDur * 0.3);
  const echoAt = Math.min(0.13, wipeDur * 0.16);
  const echoDur = Math.min(DURATION - echoAt - 0.06, wipeDur * 0.92);

  // 1. First bright centre point stretching rapidly into a thin star seed + opening light pulse.
  fx.shape(starSeed, {
    name: 'firstPoint',
    dur: seedDur,
    size: R * 0.66,
    color: 'primary',
    color2: 'secondary',
    color3: hot,
    glow: 0.95,
    alpha: flat ? 1 : keys([0, 0.9], [0.55, 1], [1, 0]),
    p: {
      points,
      radius: (u) => {
        if (u < 0.72) return 0.15 + 0.7 * ease.outCubic(u / 0.72);
        return 0.85 * (1 - ease.in((u - 0.72) / 0.28));
      },
      sharp: (u) => 0.16 + 0.22 * u,
      spin: (u) => spinRad * 0.16 * u,
      bloom: 0.9,
    },
  });

  fx.light({
    name: 'firstPoint',
    dur: seedDur * 1.4,
    color: 'primary',
    intensity: keys([0, 1.5], [0.35, 1.2], [1, 0]),
    radius: R * 2.6,
  });

  // 2. Main N-pointed star wipe aperture: grows outward steadily from the centre and hollows open cleanly.
  const wipeAt = 0.04;
  fx.shape(starWipeAperture, {
    name: 'starWipe',
    at: wipeAt,
    dur: wipeDur,
    size: R * 1.3,
    color: 'primary',
    color2: 'secondary',
    color3: hot,
    glow: 0.65,
    p: {
      points,
      outer: (u) => 0.09 + 0.83 * ease.outCubic(Math.min(1, u / 0.86)),
      inner: (u) => {
        const openU = clamp01((u - 0.16) / 0.78);
        const outerNow = 0.09 + 0.83 * ease.outCubic(Math.min(1, u / 0.86));
        const target = outerNow - band * (1 - ease.in(openU)) * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, u)));
        return Math.max(0, Math.min(outerNow, u < 0.16 ? 0 : Math.max(outerNow * ease.inOut(openU), target)));
      },
      sharp,
      spin: (u) => spinRad * ease.outCubic(u),
      bloom: 0.75,
    },
  });

  // 3. Secondary counter-coloured echo star wipe trailing cleanly behind the leading blade.
  fx.shape(starWipeAperture, {
    name: 'echoStar',
    at: echoAt,
    dur: echoDur,
    size: R * 1.16,
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    glow: 0.55,
    p: {
      points,
      outer: (u) => 0.1 + 0.78 * ease.outCubic(Math.min(1, u / 0.84)),
      inner: (u) => {
        const openU = clamp01((u - 0.12) / 0.8);
        const outerNow = 0.1 + 0.78 * ease.outCubic(Math.min(1, u / 0.84));
        return Math.max(0, outerNow * ease.inOut(openU) - band * 0.55 * (1 - openU));
      },
      sharp: Math.min(0.7, sharp + 0.05),
      spin: (u) => spinRad * (0.85 * ease.outCubic(u) - 0.08),
      bloom: 0.6,
    },
  });

  // 4. Sweeping luminous light-trail ribbons curving outward along the star tips outside the opening seed.
  const arcDur = Math.min(0.76, wipeDur * 0.88);
  const arcCount = Math.min(points, 6);
  const arcWidth = (0.095 + 0.12 * band) * (0.72 + 0.28 * R);
  for (let i = 0; i < arcCount; i++) {
    const baseAngle = Math.PI / 2 - (TAU * i) / points;
    fx.ribbon({
      name: 'tipArcs',
      at: 0.08,
      dur: arcDur,
      head: (u) => ease.outCubic(Math.min(1, u / 0.7)),
      tail: (u) => ease.in(clamp01((u - 0.2) / 0.72)),
      width: (u) => arcWidth * keys([0, 0.2], [0.22, 1], [0.78, 0.55], [0.92, 0], [1, 0])(u),
      taper: (s) => Math.sin(Math.PI * Math.min(1, s)),
      color: i % 2 === 0
        ? (onDark ? ['core', 'accent', 'primary'] : ['accent', 'primary', 'secondary'])
        : ['secondary', 'primary', 'accent'],
      alpha: flat ? keys([0, 1], [0.9, 1], [0.94, 0]) : keys([0, 0.85], [0.72, 0.78], [0.94, 0]),
      glow: 0.75,
      segments: 16,
      path: (s, u) => {
        const rad = R * (0.28 + 0.84 * s);
        const turn = spinRad * (0.75 * ease.outCubic(u) + 0.25 * s);
        const a = baseAngle + turn;
        return [Math.cos(a) * rad, Math.sin(a) * rad];
      },
    });
  }

  // 5. Radial star-tip sparks flung outward with real gravity as the star tips slice toward the frame edges.
  const sparks = Math.round(fx.p.sparkCount * k);
  if (sparks > 0) {
    fx.sprites({
      name: 'starSparks',
      at: 0.07,
      sprite: 'spark',
      count: sparks,
      emit: Math.min(0.2, wipeDur * 0.26),
      life: [0.24, 0.42],
      from: { shape: 'ring', r: R * 0.44 },
      speed: [1.65 * speed * (0.65 + 0.2 * R), 3.1 * speed * (0.65 + 0.2 * R)],
      gravity: 2.3,
      drag: 2.2,
      size: [0.075, 0.12],
      aspect: [2.2, 3.6],
      sizeOver: pix ? keys([0, 0.55], [0.2, 1], [0.72, 0.85], [0.95, 0], [1, 0]) : keys([0, 0.5], [0.2, 1], [0.95, 0], [1, 0]),
      rot: 'velocity',
      alphaOver: pix ? undefined : fade(0.06, 0.35),
      color: onDark ? ['core', 'accent', 'primary'] : ['accent', 'primary', 'secondary'],
      glow: 0.95,
    });
  }

  // 6. Twinkling cosmic star motes left shimmering in the opened star window, vanishing cleanly before duration ends.
  const dust = Math.round(fx.p.dustCount * k);
  if (dust > 0) {
    fx.sprites({
      name: 'starDust',
      at: 0.12,
      sprite: 'star',
      count: dust,
      emit: Math.min(0.24, wipeDur * 0.3),
      life: [0.26, 0.42],
      from: { shape: 'disc', r: R * 0.78 },
      speed: [0.35, 1.15],
      gravity: -1.15,
      drag: 1.8,
      size: [0.078, 0.135],
      sizeOver: pix ? keys([0, 0.5], [0.22, 1], [0.72, 0.85], [0.94, 0], [1, 0]) : keys([0, 0.35], [0.24, 1], [0.74, 0.85], [0.96, 0], [1, 0]),
      rot: [-3.14, 3.14],
      spin: calm ? [-0.6, 0.6] : [-2.8, 2.8],
      alphaOver: pix ? undefined : fade(0.1, 0.34),
      color: ['accent', 'secondary', 'primary'],
      glow: 0.85,
    });
  }

  // ---- Audio and subtle camera punch on the opening point.
  fx.sound('sparkle', { at: 0.02, volume: 0.55, pitch: 0.9 + 0.12 * speed });
  fx.sound('sweep', { at: 0.08, volume: 0.5, pitch: 0.82 + 0.16 * speed });
  fx.feel({ at: 0.04, zoom: 0.03 });
}

export default defineEffect({
  id: 'cosmic.star-wipe-transition',
  title: 'Star Wipe Transition',
  category: 'cosmic',
  kind: 'transition',
  objects: [],
  source: 'star-wipe-transition/star-wipe-first-point',
  use: 'A single bright centre point stretches outward into an expanding N-pointed star wipe that hollows open to reveal a scene, spawn or stage; play at the focal point.',
  find: {
    en: ['star wipe', 'star transition', 'five point star', 'reveal', 'cosmic star', 'stage open', 'iris star', 'broadcast wipe', 'starburst reveal'],
    zh: ['星形擦除', '星形转场', '五角星展开', '星光揭示', '星芒转场'],
  },
  events: ['level.start', 'level.complete', 'spawn'],
  timing: 'once',
  duration: DURATION,
  extent: 2.6,
  // At wipeRadius 2.8, revealSpeed 1.75, bandWidth 0.58, sparkCount 48.
  extentMax: 4.2,
  elemental: true,
  params: {
    pointCount: {
      default: 5, min: 4, max: 8,
      about: 'Number of points on the expanding star wipe; rounded to a whole number.',
    },
    revealSpeed: {
      default: 1, min: 0.55, max: 1.75,
      about: 'How briskly the star stretches outward and hollows open to reveal the scene.',
    },
    wipeRadius: {
      default: 1.9, min: 1.1, max: 2.8,
      about: 'Outer radius the star tips reach as the wipe opens, in units.',
    },
    bandWidth: {
      default: 0.34, min: 0.16, max: 0.58,
      about: 'Thickness of the glowing star wipe border as the open centre expands through it.',
    },
    sharpness: {
      default: 0.48, min: 0.28, max: 0.68,
      about: 'Inner valley ratio of the star: 0.28 makes sharp narrow spikes, 0.68 makes a broad badge star.',
    },
    spinTurns: {
      default: 0.25, min: -0.6, max: 0.6,
      about: 'How far the star turns as it opens, in fractions of a full turn; negative spins the other way.',
    },
    sparkCount: {
      default: 22, min: 0, max: 48,
      about: 'Radial sparks flung off the expanding star tips; 0 for none.',
    },
    dustCount: {
      default: 18, min: 0, max: 40,
      about: 'Twinkling cosmic star motes left behind in the opened star window; 0 for none.',
    },
  },
  variants: {
    goldenBroadcast: {
      about: 'Classic warm gold-and-amber broadcast star wipe with bold five-point bands and bright spark shower.',
      colors: ['#ffc233', '#d95b16', '#fff29e'],
      params: { pointCount: 5, bandWidth: 0.44, sparkCount: 36, spinTurns: 0.35 },
    },
    prismOctagram: {
      about: 'An eight-pointed magenta-cyan cosmic star burst spinning briskly with razor-sharp spikes.',
      colors: ['#ff3b9a', '#6b2cff', '#42f2ff'],
      glow: 1.3,
      params: { pointCount: 8, sharpness: 0.32, spinTurns: -0.5, revealSpeed: 1.4, dustCount: 34 },
    },
    cleanFourPoint: {
      about: 'Minimal four-point diamond cross wipe with crisp thin edges, no echo star and no sparks.',
      colors: ['#3b82f6', '#1e3a8a', '#93c5fd'],
      params: { pointCount: 4, sharpness: 0.36, sparkCount: 0, spinTurns: 0, bandWidth: 0.24 },
      parts: { echoStar: { off: true } },
    },
    retroRibbon: {
      about: 'A broad, unhurried six-point emerald badge star wipe opening slowly for cheerful stage reveals.',
      colors: ['#22c55e', '#14532d', '#d9f99d'],
      speed: 0.75,
      params: { pointCount: 6, sharpness: 0.62, bandWidth: 0.52, revealSpeed: 0.65, spinTurns: 0.15 },
    },
    darkInnerRim: {
      about: 'A gold five-point star opens with a dark navy border around the reveal.',
      colors: ['#ffc545', '#e77c18', '#fff4bf'],
      glow: 0,
      speed: 0.8,
      params: { spinTurns: 0, bandWidth: 0.26, sharpness: 0.52, sparkCount: 5, dustCount: 0 },
      parts: {
        echoStar: { colors: ['#262443', '#36365c', '#191937'], size: 1.04 },
        tipArcs: { off: true },
        firstPoint: { off: true },
      },
    },
    novaExpand: {
      about: 'A huge wide-reaching star reveal with intense burst sparks and thick trailing cosmic star dust.',
      params: { wipeRadius: 2.6, bandWidth: 0.46, sparkCount: 44, dustCount: 36, revealSpeed: 1.35 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
