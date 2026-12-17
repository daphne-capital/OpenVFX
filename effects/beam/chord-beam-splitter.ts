import { defineEffect, ease, fade, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { thrumstonePrism } from '../../shapes/beam-chord-beam-splitter.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param =
  | 'polishDepth'
  | 'facetCount'
  | 'glintSpeed'
  | 'beamLength'
  | 'fanSpread'
  | 'prismSize'
  | 'dustRate';

/** Two seconds: a whole number of frames at 15 fps (toon) and 12 fps (pixel), so stepped loops never stutter. */
const PERIOD = 2;
const OPEN = 0.25;
const RELEASE = 0.6;
const PRISM_ROOM = 1.32;
const RING_ROOM = 1.24;

/** Closing size curve for the prism: flares briefly on stop(), then closes cleanly shut well before release ends. */
function closePrism(e: number): number {
  if (e < 0.16) return 1 + 0.1 * ease.out(e / 0.16);
  if (e < 0.46) return 1.1 - 0.15 * ((e - 0.16) / 0.3);
  const x = Math.min(1, (e - 0.46) / 0.34);
  return 0.95 * (1 - ease.in(x));
}

/** Shared builder for normal and reduced-motion versions. */
function make(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const polish = fx.p.polishDepth;
  const facets = Math.max(3, Math.min(8, Math.round(fx.p.facetCount)));
  // Whole cycles per 2 s period so prism spin and harmonic shimmer loop seamlessly with zero jump.
  const cycles = calm ? 0 : Math.max(1, Math.round(fx.p.glintSpeed));
  const beamLen = fx.p.beamLength;
  const spread = fx.p.fanSpread;
  const prismR = fx.p.prismSize;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) || fx.look.backdrop === 'light' ? 'primary' : 'core');

  const phase0 = fx.rand.angle();
  const breathe = pulse(Math.max(1, cycles));
  const closeRibbon = flat
    ? { size: keys([0, 1], [0.1, 1.15], [0.22, 0.48], [0.26, 0]), alpha: keys([0, 1], [0.26, 1], [0.28, 0]) }
    : { size: keys([0, 1], [0.16, 1.18], [0.46, 0]), alpha: keys([0, 1], [0.46, 1], [0.48, 0]) };

  // Polished beams focus tighter and brighter as polishDepth rises, while staying readable at low polish.
  const focusW = (0.27 - 0.065 * Math.min(1.6, polish)) * (flat ? 1.15 : 1);
  const inLen = Math.max(0.95, beamLen * 0.58);
  const inW = Math.max(focusW * 1.16, pix ? 0.125 : 0);
  const outW = Math.max(focusW * 1.04, pix ? 0.115 : 0);

  // ---- 1. Incoming beam entering from -x into the spinning faceted prism (opening + standing)
  fx.ribbon({
    name: 'incident',
    loop: false,
    dur: OPEN,
    path: (s): Vec2 => [-inLen * (1 - s), 0],
    head: ramp(0, 1, ease.outCubic),
    tail: 0,
    width: inW,
    taper: (s) => 0.45 + 0.55 * Math.sin(s * Math.PI * 0.85),
    color: own('incident')
      ? ['secondary', 'primary', 'primary']
      : soft
        ? ['primary', hot('incident'), hot('incident')]
        : 'primary',
    alpha: flat ? 1 : 0.95,
    glow: 0.95,
    segments: 16,
  });
  fx.ribbon({
    name: 'incident',
    at: OPEN,
    path: (s, u): Vec2 => {
      const hum = calm ? 0 : Math.sin(s * 2.0 * TAU - u * cycles * TAU) * 0.012 * Math.sin(s * Math.PI);
      return [-inLen * (1 - s), hum];
    },
    head: 1,
    tail: 0,
    width: (u) => inW * (0.9 + 0.16 * breathe(u)),
    taper: (s) => 0.5 + 0.5 * Math.sin(s * Math.PI * 0.88),
    color: own('incident')
      ? ['secondary', 'primary', 'primary']
      : soft
        ? ['primary', hot('incident'), hot('incident')]
        : 'primary',
    alpha: flat ? 1 : 0.95,
    glow: 0.95,
    segments: 18,
    close: closeRibbon,
  });

  // ---- 2. Split harmonic triad chord beams fanning out along +x (3 distinct tone roles: primary, accent, secondary)
  const tones: readonly { angle: number; role: Role; waveSign: number; lenMul: number }[] = [
    { angle: spread * 0.5, role: 'primary', waveSign: 1, lenMul: 0.96 },
    { angle: 0, role: 'accent', waveSign: -1, lenMul: 1.04 },
    { angle: -spread * 0.5, role: 'secondary', waveSign: 1, lenMul: 0.96 },
  ];

  for (const tone of tones) {
    const ca = Math.cos(tone.angle);
    const sa = Math.sin(tone.angle);
    const len = beamLen * tone.lenMul;
    const beamCol: Role | readonly Role[] = own('chordFan')
      ? ['secondary', 'primary', 'primary']
      : soft
        ? [hot('chordFan'), tone.role, tone.role]
        : tone.role;

    const beamPath = (s: number, u: number): Vec2 => {
      const dist = prismR * 0.35 + s * len;
      const harmonic = calm
        ? 0
        : tone.waveSign * Math.sin(s * 2.0 * TAU - u * cycles * TAU) * (0.018 / Math.max(0.6, polish)) * s;
      return [dist * ca - harmonic * sa, dist * sa + harmonic * ca];
    };

    fx.ribbon({
      name: 'chordFan',
      loop: false,
      dur: OPEN,
      path: (s) => beamPath(s, 0),
      head: ramp(0, 1, ease.outCubic),
      tail: 0,
      width: outW,
      taper: (s) => (0.55 + 0.45 * Math.sin(s * Math.PI * 0.72)) * (1 - 0.35 * s * s),
      color: beamCol,
      alpha: flat ? 1 : 0.92,
      glow: 0.92,
      segments: 20,
    });
    fx.ribbon({
      name: 'chordFan',
      at: OPEN,
      path: beamPath,
      head: 1,
      tail: 0,
      width: (u) => outW * (0.86 + 0.2 * breathe(u)),
      taper: (s) => (0.55 + 0.45 * Math.sin(s * Math.PI * 0.72)) * (1 - 0.35 * s * s),
      color: beamCol,
      alpha: flat ? 1 : 0.92,
      glow: 0.92,
      segments: 22,
      close: closeRibbon,
    });
  }

  // ---- 3. Refractive prism resonance halo (standing + crisp stop release ring)
  const ringQuad = prismR * (1.75 + 0.25 * Math.min(1.6, polish)) * RING_ROOM * k;
  const ringW = Math.max((0.12 * (flat ? chunk * 0.92 : 1)) / RING_ROOM, pix ? 0.13 / Math.max(0.45, ringQuad) : 0);
  if (soft) {
    fx.shape(glow, {
      name: 'refractRing',
      at: OPEN,
      size: prismR * (1.45 + 0.35 * polish) * k,
      color: own('refractRing') ? 'primary' : 'accent',
      color2: hot('refractRing'),
      alpha: (u) => Math.min(0.42, (0.16 + 0.12 * breathe(u)) * polish),
      glow: 1,
      p: { power: 1.9 },
      close: { alpha: keys([0, 1], [0.2, 1.4], [0.8, 0]) },
    });
  } else {
    fx.shape(solidRing, {
      name: 'refractRing',
      at: OPEN,
      size: ringQuad,
      color: own('refractRing') ? 'primary' : 'accent',
      color2: 'primary',
      glow: 0,
      p: {
        radius: (u) => (0.35 + 0.55 * ease.out(u)) / RING_ROOM,
        width: keys([0, 0], [0.08, ringW], [0.36, ringW * 0.85], [0.48, 0]),
      },
      close: { size: keys([0, 1], [0.28, 0]) },
    });
  }
  if (flat) {
    fx.shape(solidRing, {
      name: 'refractRing',
      when: 'stop',
      dur: RELEASE * 0.65,
      size: ringQuad * 1.1,
      color: own('refractRing') ? 'primary' : 'accent',
      color2: 'primary',
      glow: 0,
      p: {
        radius: ramp(0.24 / RING_ROOM, 0.92 / RING_ROOM, ease.outCubic),
        width: keys([0, ringW * 1.15], [0.38, ringW * 0.85], [0.58, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'refractRing',
      when: 'stop',
      dur: RELEASE * 0.72,
      size: ringQuad * 1.1,
      color: own('refractRing') ? 'primary' : 'accent',
      color2: hot('refractRing'),
      alpha: keys([0, 0.9], [0.35, 0.7], [1, 0]),
      glow: 0.95,
      p: {
        radius: ramp(0.24 / RING_ROOM, 0.92 / RING_ROOM, ease.outCubic),
        width: ramp(ringW * 1.15, ringW * 0.2, ease.out),
        bloom: 0.9,
      },
    });
  }

  // ---- 4. Spinning faceted thrumstone crystal prism at the origin (opening + standing + closing)
  // Rotate by 1/facets turn * cycles? Even simpler: rotate 1 whole turn per 2 s period (or 0 in calm) so u=0 == u=1 exactly!
  const prismQuad = prismR * PRISM_ROOM * k;
  const introSpin = (u: number): number => phase0 + (calm ? 0 : TAU * (OPEN / PERIOD) * (u - 1));
  const loopSpin = (u: number): number => phase0 + (calm ? 0 : TAU * u);
  fx.shape(thrumstonePrism, {
    name: 'prism',
    loop: false,
    dur: OPEN,
    size: (u) => prismQuad * (0.25 + 0.75 * ease.outBack(u)),
    color: 'primary',
    color2: 'secondary',
    color3: own('prism') ? 'primary' : 'accent',
    alpha: flat ? 1 : fade(0.16, 0),
    glow: 0.7,
    p: { radius: 0.58, facets, spin: introSpin, polish, bloom: 0.9 },
  });
  fx.shape(thrumstonePrism, {
    name: 'prism',
    at: OPEN,
    size: prismQuad,
    color: 'primary',
    color2: 'secondary',
    color3: own('prism') ? 'primary' : 'accent',
    glow: 0.75,
    p: {
      radius: 0.58,
      facets,
      spin: loopSpin,
      polish: (u) => polish * (0.88 + 0.24 * breathe(u)),
      bloom: 0.9,
    },
    close: {
      size: flat ? (e) => (closePrism(e) < 0.26 ? 0 : closePrism(e)) : closePrism,
      p: { polish: ramp(1, 1.45) },
    },
  });

  // ---- 5. Travelling optical facet glints streaming out along the split chord fan (max life 1 s divides PERIOD = 2 s)
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };
  const glintSize: [number, number] = soft ? [0.095, 0.165] : [0.075, 0.12];
  const glintSizeOver = pix
    ? keys([0, 0.45], [0.22, 1], [0.7, 0.8], [1, 0])
    : keys([0, 0.28], [0.22, 1], [0.75, 0.82], [1, 0.15]);
  const glintAlpha = pix ? undefined : fade(0.1, 0.35);

  fx.sprites({
    name: 'glints',
    sprite: 'flare',
    rate: (10 + 5 * Math.min(1.6, polish)) * n,
    life: [0.5, 1],
    from: { shape: 'ring', r: prismR * 0.7, at: [prismR * 0.2, 0] },
    dir: 0,
    spread: spread * 1.12,
    speed: [1.4 * (beamLen / 2.1), 2.9 * (beamLen / 2.1)],
    drag: 1.4,
    gravity: -0.9,
    wobble: calm ? undefined : { amp: 0.08, freq: 2.2 },
    size: glintSize,
    sizeOver: glintSizeOver,
    alphaOver: glintAlpha,
    color: own('glints')
      ? ['primary', 'secondary']
      : soft
        ? [hot('glints'), 'accent', 'primary']
        : ['accent', 'primary'],
    glow: 0.95,
    close: shrinkOut,
  });

  // ---- 6. Fine quartz grinding dust motes falling under gravity around the turning thrumstone (0 for none)
  if (fx.p.dustRate >= 1) {
    const dustSize: [number, number] = soft ? [0.055, 0.095] : [0.055, 0.085];
    fx.sprites({
      name: 'grindingDust',
      sprite: 'mote',
      rate: fx.p.dustRate * n,
      life: [0.5, 1],
      from: { shape: 'disc', r: prismR * 1.15 },
      dir: -0.4,
      spread: 2.8,
      speed: [0.35, 1.1],
      drag: 1.9,
      gravity: 2.8,
      wobble: calm ? undefined : { amp: 0.1, freq: 1.6 },
      size: dustSize,
      sizeOver: pix
        ? keys([0, 0.45], [0.2, 1], [0.7, 0.78], [1, 0])
        : keys([0, 0.3], [0.2, 1], [0.75, 0.8], [1, 0.15]),
      alphaOver: glintAlpha,
      color: own('grindingDust') ? ['primary', 'secondary'] : ['secondary', 'primary'],
      glow: 0.75,
      close: shrinkOut,
    });
  }

  // ---- Refractive prism light & harmonic chord sounds
  fx.light({
    name: 'light',
    at: OPEN,
    color: 'primary',
    intensity: (u) => (0.9 + 0.35 * breathe(u)) * Math.min(1.5, polish),
    radius: (2.4 + beamLen * 0.7) * k,
    close: { alpha: keys([0, 1], [0.2, 1.35], [0.85, 0]) },
  });
  fx.sound('portal', { loop: true, volume: 0.32, pitch: 1.42 });
  fx.sound('sparkle', { when: 'stop', volume: 0.56, pitch: 1.32 });
}

export default defineEffect({
  id: 'beam.chord-beam-splitter',
  title: 'Chord Beam Splitter',
  category: 'beam',
  kind: 'lightcast',
  objects: ['prism'],
  use: 'A bright incident beam strikes a spinning faceted thrumstone prism and splits into a resonant triad fan of coloured chord beams while quartz grinding dust catches the light. Place it at the crystal prism, facing along +x.',
  find: {
    en: [
      'beam splitter',
      'chord beam',
      'crystal prism',
      'triad beam',
      'refraction',
      'quartz prism',
      'light split',
      'prism beam',
    ],
    zh: ['棱镜分光', '和弦光束', '晶石折射', '三色光扇', '光束分裂', '研磨晶棱'],
  },
  events: ['charge.gather', 'buff.attack', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.35,
  center: [0.55, 0],
  extentMax: 4.1,
  elemental: true,
  source: 'chord-beam-splitter/thrumstone-blank-polish',
  params: {
    polishDepth: {
      default: 1,
      min: 0.3,
      max: 1.8,
      about: 'How finely the thrumstone facets are polished: 0.3 a soft rough glow, 1.8 razor-sharp facet glare and bright split beams.',
    },
    facetCount: {
      default: 5,
      min: 3,
      max: 8,
      about: 'Number of crystal facets cut around the thrumstone prism; rounded to a whole number.',
    },
    glintSpeed: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Glint sweeps and harmonic pulses per 2 s loop; rounded to a whole number so the loop closes seamlessly.',
    },
    beamLength: {
      default: 2.1,
      min: 1.1,
      max: 3,
      about: 'Forward reach of the three split chord beams leaving the prism, in units.',
    },
    fanSpread: {
      default: 1.15,
      min: 0.45,
      max: 2.1,
      about: 'Angular spread of the split triad beam fan in radians.',
    },
    prismSize: {
      default: 0.62,
      min: 0.35,
      max: 1,
      about: 'Radius of the faceted spinning thrumstone crystal prism, in units.',
    },
    dustRate: {
      default: 14,
      min: 0,
      max: 36,
      about: 'Fine quartz grinding dust motes catching the beam light per second; 0 for none.',
    },
  },
  variants: {
    majorTriad: {
      about: 'A bright warm major chord split: golden-amber, rose-coral and sky-cyan rays streaming from a crisp five-facet crystal.',
      colors: ['#ffd43b', '#ff5978', '#38d9ff'],
      params: { polishDepth: 1.45, fanSpread: 1.35, beamLength: 2.5, facetCount: 5 },
    },
    minorPrism: {
      about: 'A cool nocturnal minor chord split: narrow indigo, violet and ice-mint beams turning slowly through a six-facet quartz.',
      colors: ['#748ffc', '#5f3dc4', '#63e6be'],
      speed: 0.78,
      params: { facetCount: 6, glintSpeed: 1, fanSpread: 0.65, polishDepth: 1.15, dustRate: 24 },
    },
    rawQuartz: {
      about: 'An unpolished rough thrumstone blank on the lathe: wide diffuse beams, heavy falling quartz dust and an eight-facet cut.',
      colors: ['#e2e8f0', '#64748b', '#fde68a'],
      params: { facetCount: 8, polishDepth: 0.4, prismSize: 0.88, dustRate: 34, fanSpread: 1.7 },
    },
    crystalSnowfall: {
      about: 'Ice-white flecks drift over a six-sided crystal as it fans out rose, gold and blue rays.',
      colors: ['#ff3765', '#357dff', '#ffdc42'],
      speed: 0.62,
      density: 1.65,
      params: { facetCount: 6, glintSpeed: 1, polishDepth: 1.4, prismSize: 1, dustRate: 36, fanSpread: 1.6, beamLength: 1.95 },
      parts: {
        incident: { off: true },
        refractRing: { off: true },
        prism: { colors: ['#c7f8ff', '#658bfa'], size: 0.66 },
        chordFan: { size: 1.6 },
        grindingDust: { colors: ['#effaff', '#88dcff'], size: 0.86, offset: [0.35, 0.28], stretch: [1.5, 1.45] },
        glints: { colors: ['#f8ffff', '#97ebff'], size: 1.4 },
      },
    },
    laserTriad: {
      about: 'Razor-focused optical splitter: fast four-cycle glare through a triangular prism with wide-angled laser beams and no dust.',
      colors: ['#ff2d95', '#00f5d4', '#fee440'],
      speed: 1.25,
      params: { facetCount: 3, glintSpeed: 4, polishDepth: 1.75, beamLength: 2.8, fanSpread: 1.85, dustRate: 0 },
      parts: { refractRing: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
