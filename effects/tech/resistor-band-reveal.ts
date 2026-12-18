import { clamp01, defineEffect, ease, fade, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { resistorBandGlow, resistorBenchShadow, resistorCylinder } from '../../shapes/tech-resistor-band-reveal.ts';

type Params =
  | 'turnSpeed'
  | 'bandGlow'
  | 'shadowLength'
  | 'bandCount'
  | 'resistorSize'
  | 'leadGlints'
  | 'dustRate'
  | 'tilt';

/** One seamless rotation/reading period: 2 s is 30 frames at 15 fps (toon) and 24 frames at 12 fps (pixel). */
const PERIOD = 2;
/** Seconds the opening reveal takes before handing off seamlessly to the standing loop. */
const OPEN = 0.28;
/** Seconds the sustained reveal takes to draw shut after stop(). */
const RELEASE = 0.6;
/** Resistor scale fraction inside its quad so active band halos never clip the quad border. */
const RES_SCALE = 0.84;
/** Quad margin for soft-theme ground lamp pool ring so outer glow never clips the border. */
const RING_ROOM = 1.38;

/** Smoothly draws the standing layers shut over the release, reaching 0 well before the end. */
function closeShut(flat: boolean): (e: number) => number {
  return (e) => {
    const v = 1 - ease.in(clamp01(e / 0.76));
    return flat && v < 0.25 ? 0 : v;
  };
}

/**
 * Shared builder for normal and reduced-motion plays.
 * In `calm` (reduced motion) mode, the cylinder rotation wobble and particle flutter hold steady
 * while keeping the illuminated resistor body, sequential band glow, bench shadow, glints and sounds.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const { bandGlow, shadowLength, resistorSize, leadGlints, dustRate, tilt } = fx.p;
  const turns = calm ? 1 : Math.max(1, Math.round(fx.p.turnSpeed));
  const bandCount = Math.max(3, Math.min(5, Math.round(fx.p.bandCount)));
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const breathe = pulse(1);
  const shut = closeShut(flat);
  const softFade = keys([0, 1], [0.7, 0]);
  const shrinkOut = { size: keys([0, 1], [0.32, 0]) };
  const rimClose = keys([0, 1], [0.42, 0]);

  const resQuad = (resistorSize / RES_SCALE) * k;
  const resY = 0.18 * resistorSize;
  const bodyRot = tilt;
  const phaseCurve = calm ? ramp(0, 0.5) : ramp(0, 1);

  // ---- 1. Overhead desk-lamp light pool resting on the workbench mat beneath the resistor.
  const poolRx = resistorSize * (0.95 + 0.16 * shadowLength) * k;
  const poolRy = resistorSize * 0.44 * k;
  const poolY = -0.52 * resistorSize;
  const poolMain: Role = own('lampPool') ? 'primary' : 'secondary';
  const poolRim: Role = own('lampPool') ? 'secondary' : 'accent';

  if (flat) {
    fx.shape(solidRing, {
      name: 'lampPool',
      loop: false,
      dur: OPEN,
      space: 'ground',
      pos: [0, poolY],
      size: [(u) => poolRx * (0.28 + 0.72 * ease.outCubic(u)), (u) => poolRy * (0.28 + 0.72 * ease.outCubic(u))],
      color: poolMain,
      color2: poolRim,
      glow: 0,
      alpha: (u) => (u < 1 ? 1 : 0),
      p: { radius: 0.8, width: 0.11 * chunk },
    });
    fx.shape(solidRing, {
      name: 'lampPool',
      at: OPEN,
      space: 'ground',
      pos: [0, poolY],
      size: [poolRx, poolRy],
      color: poolMain,
      color2: poolRim,
      glow: 0,
      p: {
        radius: (u) => 0.8 + 0.025 * breathe(u),
        width: 0.11 * chunk,
      },
      close: { size: shut, p: { width: (e) => Math.max(0.25, shut(e)) } },
    });
  } else {
    fx.shape(ring, {
      name: 'lampPool',
      loop: false,
      dur: OPEN,
      space: 'ground',
      pos: [0, poolY],
      size: [
        (u) => poolRx * RING_ROOM * (0.28 + 0.72 * ease.outCubic(u)),
        (u) => poolRy * RING_ROOM * (0.28 + 0.72 * ease.outCubic(u)),
      ],
      color: poolMain,
      color2: poolRim,
      glow: 0.65,
      alpha: (u) => (u < 1 ? 0.66 * (0.25 + 0.75 * ease.out(u)) : 0),
      p: { radius: 0.76 / RING_ROOM, width: 0.16 / RING_ROOM, bloom: 0.85 },
    });
    fx.shape(ring, {
      name: 'lampPool',
      at: OPEN,
      space: 'ground',
      pos: [0, poolY],
      size: [poolRx * RING_ROOM, poolRy * RING_ROOM],
      color: poolMain,
      color2: poolRim,
      glow: 0.65,
      alpha: (u) => 0.66 + 0.14 * breathe(u),
      p: {
        radius: (u) => (0.76 + 0.025 * breathe(u)) / RING_ROOM,
        width: 0.16 / RING_ROOM,
        bloom: 0.85,
      },
      close: { size: shut, alpha: softFade },
    });
  }

  // ---- 2. Sliding banded workbench shadow beneath the turning resistor cylinder.
  const shadW = resistorSize * (0.85 + 0.36 * shadowLength) * k;
  const shadH = resistorSize * (0.36 + 0.08 * shadowLength) * k;
  const shadBase = {
    scale: 0.76,
    stretch: clamp01((shadowLength - 0.25) / 1.6) * 0.45 + 0.58,
    turns,
    bands: bandCount,
  };
  const shadMain: Role = own('benchShadow') ? 'primary' : 'secondary';
  const shadRim: Role = own('benchShadow') ? 'secondary' : 'accent';

  fx.shape(resistorBenchShadow, {
    name: 'benchShadow',
    loop: false,
    dur: OPEN,
    space: 'ground',
    pos: [0, poolY + 0.04 * resistorSize],
    size: [(u) => shadW * (0.35 + 0.65 * ease.outCubic(u)), (u) => shadH * (0.35 + 0.65 * ease.outCubic(u))],
    rot: bodyRot * 0.45,
    color: shadMain,
    color2: hot('benchShadow'),
    color3: shadRim,
    alpha: (u) => (u < 1 ? (flat ? 1 : 0.28 + 0.72 * ease.out(u)) : 0),
    glow: soft ? 0.38 : 0,
    p: { ...shadBase, phase: 0 },
  });
  fx.shape(resistorBenchShadow, {
    name: 'benchShadow',
    at: OPEN,
    space: 'ground',
    pos: [0, poolY + 0.04 * resistorSize],
    size: [shadW, shadH],
    rot: bodyRot * 0.45,
    color: shadMain,
    color2: hot('benchShadow'),
    color3: shadRim,
    alpha: flat ? 1 : 0.9,
    glow: soft ? 0.38 : 0,
    p: { ...shadBase, phase: phaseCurve },
    close: flat ? { size: shut } : { size: shut, alpha: softFade },
  });

  // ---- 3. Turning dog-bone ceramic axial resistor body & tinned wire leads.
  const cylBase = { scale: RES_SCALE, turns, glow: bandGlow };
  fx.shape(resistorCylinder, {
    name: 'resistor',
    loop: false,
    dur: OPEN,
    pos: [0, resY],
    size: (u) => resQuad * (0.35 + 0.65 * ease.outBack(u)),
    rot: bodyRot,
    color: 'primary',
    color2: hot('resistor'),
    color3: 'secondary',
    alpha: (u) => (u < 1 ? (flat ? 1 : 0.3 + 0.7 * ease.out(u)) : 0),
    glow: soft ? 0.42 : 0.06,
    p: { ...cylBase, phase: 0 },
  });
  fx.shape(resistorCylinder, {
    name: 'resistor',
    at: OPEN,
    pos: [0, resY],
    size: resQuad,
    rot: bodyRot,
    color: 'primary',
    color2: hot('resistor'),
    color3: 'secondary',
    alpha: 1,
    glow: soft ? 0.42 : 0.06,
    p: { ...cylBase, phase: phaseCurve },
    close: flat ? { size: shut } : { size: shut, alpha: softFade },
  });

  fx.light({
    name: 'resistor',
    at: OPEN,
    pos: [0, resY + 0.25 * resistorSize],
    color: 'primary',
    intensity: (u) => (0.95 + 0.35 * bandGlow) * (0.88 + 0.12 * breathe(u)),
    radius: resistorSize * 2.4 * k,
    close: { alpha: keys([0, 1], [0.78, 0]) },
  });

  // ---- 4. Sequential illuminated colour-code bands wrapped around the turning resistor waist.
  const bandBase = { scale: RES_SCALE, bands: bandCount, turns, glow: bandGlow };
  const bandMain: Role = own('bands') ? 'primary' : 'accent';
  const bandAlt: Role = 'secondary';
  fx.shape(resistorBandGlow, {
    name: 'bands',
    loop: false,
    dur: OPEN,
    pos: [0, resY],
    size: (u) => resQuad * (0.35 + 0.65 * ease.outBack(u)),
    rot: bodyRot,
    color: bandMain,
    color2: hot('bands'),
    color3: bandAlt,
    alpha: (u) => (u < 1 ? (flat ? 1 : 0.3 + 0.7 * ease.out(u)) : 0),
    glow: soft ? 0.92 : 0.2,
    p: { ...bandBase, phase: 0 },
  });
  fx.shape(resistorBandGlow, {
    name: 'bands',
    at: OPEN,
    pos: [0, resY],
    size: resQuad,
    rot: bodyRot,
    color: bandMain,
    color2: hot('bands'),
    color3: bandAlt,
    alpha: 1,
    glow: soft ? 0.92 : 0.2,
    p: { ...bandBase, phase: phaseCurve },
    close: flat ? { size: shut } : { size: shut, alpha: softFade },
  });

  // ---- 5. Curved desk-lamp reflection & reading scan arcs sliding seamlessly across the barrel.
  const arcW = (0.052 + 0.025 * bandGlow) * (flat ? Math.sqrt(chunk) : 1) * k;
  const cosT = Math.cos(bodyRot);
  const sinT = Math.sin(bodyRot);
  const toWorld = (lx: number, ly: number): readonly [number, number] => [
    lx * cosT - ly * sinT,
    resY + lx * sinT + ly * cosT,
  ];
  for (let i = 0; i < 2; i += 1) {
    const sign = i === 0 ? 1 : -1;
    const col: Role | readonly Role[] = own('scanArcs')
      ? ['primary', 'secondary']
      : soft
        ? ['accent', hot('scanArcs'), 'secondary']
        : i === 0
          ? 'accent'
          : 'secondary';
    fx.ribbon({
      name: 'scanArcs',
      at: OPEN,
      path: (s, u) => {
        const ang = u * turns * TAU;
        const slide = 0.14 * resistorSize * Math.sin(ang + i * Math.PI);
        const lx = (s - 0.5) * resistorSize * 1.15 + slide;
        const arch = sign * (0.36 + 0.05 * Math.cos(ang)) * resistorSize + sign * 0.08 * resistorSize * Math.sin(s * Math.PI);
        return toWorld(lx, arch);
      },
      head: 1,
      tail: 0,
      width: (u) => arcW * (0.78 + 0.22 * Math.cos(u * turns * TAU)),
      taper: (s) => Math.sin(s * Math.PI),
      color: col,
      alpha: flat ? 1 : 0.72,
      glow: soft ? 0.85 : 0.12,
      segments: 16,
      close: { size: rimClose, alpha: rimClose },
    });
  }

  // ---- 6. Bench-lamp dust motes & fine ceramic specks drifting in the lamp beam (buoyant + settling gravity).
  // Longest life 1.0 s divides PERIOD (2 s) cleanly for exact seamless loops.
  if (dustRate > 0.05) {
    const moteSizeOver = pix
      ? keys([0, 0.35], [0.16, 1], [0.76, 0.8], [1, 0])
      : keys([0, 0.22], [0.16, 1], [0.78, 0.72], [1, 0]);
    const moteAlpha = pix ? undefined : fade(0.14, 0.32);

    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: dustRate * 0.6 * n,
      life: [0.65, 1.0],
      from: { shape: 'box', w: resistorSize * 1.65, h: resistorSize * 0.9, at: [0, resY] },
      dir: Math.PI * 0.5,
      spread: 1.1,
      speed: [0.22, 0.62],
      gravity: -0.95,
      drag: 1.5,
      wobble: calm ? undefined : { amp: 0.12, freq: 1.8 },
      size: [0.054 * k, 0.105 * k],
      sizeOver: moteSizeOver,
      alphaOver: moteAlpha,
      color: own('motes') ? ['primary', 'secondary'] : ['secondary', 'accent', 'primary'],
      glow: soft ? 0.82 : 0.15,
      close: shrinkOut,
    });

    // Fine ceramic dust specks settling gently onto the workbench mat (positive gravity -> floor bounce).
    fx.sprites({
      name: 'motes',
      sprite: 'shard',
      rate: dustRate * 0.4 * n,
      life: [0.65, 1.0],
      from: { shape: 'box', w: resistorSize * 1.45, h: resistorSize * 0.55, at: [0, resY] },
      dir: -Math.PI * 0.5,
      spread: 0.9,
      speed: [0.2, 0.55],
      gravity: 1.55,
      drag: 1.6,
      size: [0.052 * k, 0.092 * k],
      aspect: [1.0, 1.45],
      sizeOver: moteSizeOver,
      alphaOver: moteAlpha,
      color: own('motes') ? ['secondary', 'primary'] : ['secondary', 'primary'],
      glow: soft ? 0.55 : 0.1,
      close: shrinkOut,
    });
  }

  // ---- 7. Specular glints twinkling along the tinned axial leads and illuminated tolerance band.
  if (leadGlints > 0.05) {
    const glintScale = (0.72 + 0.28 * bandGlow) * (soft ? 1.32 : 1) * k;
    const glintAlpha = pix ? undefined : fade(0.16, 0.34);
    fx.sprites({
      name: 'glints',
      sprite: 'flare',
      rate: leadGlints * n,
      life: [0.5, 1.0],
      from: { shape: 'box', w: resistorSize * 1.65, h: resistorSize * 0.48, at: [0, resY] },
      dir: Math.PI * 0.5,
      spread: 1.5,
      speed: [0.12, 0.4],
      gravity: -0.5,
      drag: 2.2,
      size: [0.072 * glintScale, 0.145 * glintScale],
      sizeOver: keys([0, 0.22], [0.28, 1], [0.7, 0.78], [1, 0]),
      alphaOver: glintAlpha,
      color: own('glints') ? ['primary', 'secondary'] : [hot('glints'), 'accent', 'accent'],
      glow: soft ? 0.95 : 0.25,
      close: { size: keys([0, 1], [0.3, 0]) },
    });

    // Brief parting glint sparkle on stop.
    fx.sprites({
      name: 'glints',
      when: 'stop',
      sprite: 'flare',
      count: Math.max(3, Math.round(leadGlints * 0.45)) * n,
      emit: 0.1,
      life: [0.16, 0.26],
      from: { shape: 'box', w: resistorSize * 1.4, h: resistorSize * 0.45, at: [0, resY] },
      dir: Math.PI * 0.5,
      spread: 1.8,
      speed: [0.35, 1.0],
      gravity: -0.6,
      drag: 2.4,
      size: [0.068 * glintScale, 0.13 * glintScale],
      sizeOver: keys([0, 1], [0.68, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.25),
      color: own('glints') ? ['primary', 'secondary'] : [hot('glints'), 'accent'],
      glow: soft ? 0.92 : 0.2,
    });
  }

  // ---- Workbench inspection audio.
  fx.sound('rise', { at: 0, pitch: 1.15, volume: 0.35 });
  fx.sound('sparkle', { at: OPEN, pitch: 1.25 + 0.1 * bandGlow, volume: 0.35 });
  fx.sound('sweep', { when: 'stop', pitch: 0.95, volume: 0.32 });
}

export default defineEffect({
  id: 'tech.resistor-band-reveal',
  title: 'Resistor Colour Band Reveal',
  category: 'tech',
  kind: 'shadow',
  objects: ['resistor', 'bands'],
  use: 'An axial ceramic resistor turns steadily under a workbench lamp as its painted colour bands light up in sequence and cast sliding banded shadows across the bench; stop when inspection finishes.',
  find: {
    en: [
      'resistor colour band reveal',
      'resistor bands',
      'colour code',
      'electronics workbench',
      'axial resistor',
      'component inspect',
      'band glow',
      'ohm readout',
      'circuit component',
      'bench lamp',
    ],
    zh: ['电阻色环揭示', '色环电阻', '电子工作台', '元件检测', '电阻灯下旋转', '色环发光'],
  },
  events: ['ui.target', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 1.98,
  center: [0, -0.05],
  extentMax: 3.7,
  elemental: true,
  source: 'resistor-band-reveal/resistor-band-lamp-turn',
  params: {
    turnSpeed: {
      default: 1,
      min: 1,
      max: 3,
      about: 'Whole cylinder rotations and colour-band sweeps per 2 s cycle; rounded to a whole number so the loop is seamless.',
    },
    bandGlow: {
      default: 1.1,
      min: 0.35,
      max: 2.0,
      about: 'Brightness, bloom and stripe fullness of each painted colour band as it lights up in turn.',
    },
    shadowLength: {
      default: 1.0,
      min: 0.45,
      max: 1.85,
      about: 'Length and reach of the sliding banded shadow cast across the workbench beneath the resistor.',
    },
    bandCount: {
      default: 4,
      min: 3,
      max: 5,
      about: 'Number of painted colour bands wrapped around the resistor waist (4 standard, 5 precision); rounded to a whole number.',
    },
    resistorSize: {
      default: 1.56,
      min: 0.9,
      max: 2.15,
      about: 'Half-length of the axial resistor body and wire leads in units.',
    },
    leadGlints: {
      default: 8,
      min: 0,
      max: 24,
      about: 'Specular glints twinkling along the tinned axial leads and lit tolerance ring per second; 0 for none.',
    },
    dustRate: {
      default: 12,
      min: 0,
      max: 32,
      about: 'Workbench lamp dust motes and fine ceramic flecks drifting through the light pool per second; 0 for none.',
    },
    tilt: {
      default: 0.14,
      min: -0.45,
      max: 0.45,
      about: 'Viewing tilt angle of the turning resistor cylinder on the workbench, in radians.',
    },
  },
  variants: {
    carbonClassic: {
      about: 'A classic tan carbon-film resistor under warm tungsten light: four bands, warm amber glow and long soft bench shadows.',
      colors: ['#e0b97a', '#8c5a32', '#ff6438', '#fff5dc'],
      params: { bandCount: 4, bandGlow: 1.25, shadowLength: 1.35, dustRate: 16 },
    },
    metalFilmPrecision: {
      about: 'A sleek blue five-band precision resistor: crisp cool bench light, fast double-turn scan and bright cyan lead glints.',
      colors: ['#4da6ff', '#1b478a', '#ffd84d', '#ffffff'],
      params: { bandCount: 5, turnSpeed: 2, bandGlow: 1.45, leadGlints: 18, tilt: -0.18 },
    },
    overloadHeat: {
      about: 'An overheated power resistor glowing cherry-amber: wide pulsing bands, rapid triple scan and dense rising heat motes.',
      colors: ['#ff5a2b', '#7a1c14', '#ffe14a', '#fff7d6'],
      params: { turnSpeed: 3, bandGlow: 1.9, resistorSize: 1.8, dustRate: 30, leadGlints: 16 },
    },
    cleanBench: {
      about: 'A quiet dust-free inspection under a tight desk lamp: steady single turn, short shadow and no floating dust or lamp pool.',
      speed: 0.8,
      params: { turnSpeed: 1, shadowLength: 0.6, dustRate: 0, leadGlints: 12 },
      parts: { lampPool: { off: true } },
    },
    gelBands: {
      about: 'Five fluorescent gel bands appear together and brighten in sequence from one end to the other.',
      colors: ['#198baf', '#18d2c8', '#2df594', '#bbffe2'],
      speed: 0.65,
      glow: 0.85,
      params: { bandCount: 5, bandGlow: 1.05, resistorSize: 2.1, tilt: 0, dustRate: 0, leadGlints: 0 },
      parts: {
        bands: { size: 1.22 },
        resistor: { off: true },
        benchShadow: { off: true },
        lampPool: { off: true },
        scanArcs: { off: true },
      },
    },
    neonSchematic: {
      about: 'A holographic synthwave component readout: vivid violet-cyan glowing bands with lively glints and tilted display.',
      colors: ['#a855ff', '#3c1e8c', '#3cf5ff', '#ffffff'],
      params: { bandCount: 5, turnSpeed: 2, bandGlow: 1.75, tilt: 0.32, leadGlints: 22 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
