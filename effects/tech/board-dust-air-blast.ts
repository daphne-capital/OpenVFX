import { bump, clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { burst, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { airBlastCone, boardTraceGlint } from '../../shapes/tech-board-dust-air-blast.ts';

type Params =
  | 'coneWidth'
  | 'hissStrength'
  | 'puffLength'
  | 'reach'
  | 'dustCount'
  | 'swirl'
  | 'glintStrength'
  | 'rings';

/** Total effect window in seconds; every layer finishes cleanly before this even at puffLength = 1. */
const DURATION = 0.85;
/** Quad margin for soft-theme ring shapes so their outer halo never clips against the quad border. */
const RING_ROOM = 1.35;

/**
 * Shared builder for normal and reduced-motion plays.
 * In `calm` (reduced motion) mode, turbulent wobble, swirl jitter and shake are calmed while keeping
 * the directional air cone, lifted dust drift, cleared copper trace glint and sound intact.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const { coneWidth, hissStrength, puffLength, reach, dustCount, swirl, glintStrength } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Per-part own-recolour helpers so single-part recolours (which paint `core` near-white) stay vivid.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // Force scale derived gently from hissStrength so extreme values stay fast and crisp without outrunning extentMax.
  const force = 0.58 + 0.42 * hissStrength;
  const halfAngle = Math.atan2(coneWidth * 0.88, Math.max(reach, 0.9));
  const puffDur = 0.48 * puffLength;
  const activeSwirl = calm ? 0.1 : swirl;

  // ---- 1. Nozzle pop & sharp pressurised intake burst at the straw tip (0, 0).
  const nozDur = Math.max(0.12, 0.2 * puffLength);
  const nozSize = (0.3 + 0.16 * hissStrength) * k;
  fx.shape(burst, {
    name: 'nozzle',
    at: 0,
    dur: nozDur,
    pos: [0.06, 0],
    size: [ramp(nozSize * 0.35, nozSize * 1.15, ease.outExpo), ramp(nozSize * 0.28, nozSize * 0.85, ease.outExpo)],
    rot: fx.rand.range(-0.25, 0.25),
    color: 'primary',
    color2: hot('nozzle'),
    alpha: flat ? 1 : fall(0.35, ease.out),
    glow: 0.9,
    p: {
      spikes: 6,
      sharp: 2.3,
      inner: ramp(0.32, 0.1),
      jitter: calm ? 0.15 : 0.45,
      radius: flat ? keys([0, 0.85], [0.55, 0.92], [1, 0]) : 0.9,
    },
  });
  if (flat) {
    fx.shape(solidRing, {
      name: 'nozzle',
      at: 0,
      dur: nozDur * 1.05,
      pos: [0.08, 0],
      size: [nozSize * 0.5, nozSize * 1.05],
      color: 'primary',
      color2: hot('nozzle'),
      glow: 0,
      p: { radius: ramp(0.18, 0.88, ease.outCubic), width: ramp(0.18 * chunk, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'nozzle',
      at: 0,
      dur: nozDur * 1.05,
      pos: [0.08, 0],
      size: [nozSize * 0.58 * RING_ROOM, nozSize * 1.15 * RING_ROOM],
      color: 'primary',
      color2: hot('nozzle'),
      alpha: fall(0.2, ease.out),
      glow: 0.85,
      p: { radius: ramp(0.18 / RING_ROOM, 0.88 / RING_ROOM, ease.outCubic), width: ramp(0.16 / RING_ROOM, 0.03 / RING_ROOM, ease.out) },
    });
  }

  // ---- 2. Pressurised expanding air cone leaving the straw nozzle along +x.
  // The custom shader stratifies primary (mid jet), core (laminar spine & pressure chevrons), and secondary (outer apron).
  const coneHalfH = coneWidth * (0.94 + 0.14 * hissStrength) * k;
  const coneHalfW = reach * 0.5;
  fx.shape(airBlastCone, {
    name: 'cone',
    at: 0.01,
    dur: puffDur,
    pos: [coneHalfW, 0],
    size: [coneHalfW, coneHalfH],
    color: 'primary',
    color2: hot('cone'),
    color3: 'secondary',
    alpha: flat ? 1 : keys([0, 0.78], [0.14, 0.94], [0.72, 0.82], [1, 0]),
    glow: soft ? 0.78 : 0.1,
    p: {
      head: ramp(0.1, 1.0, ease.outCubic),
      tail: keys([0, 0], [0.26, 0], [0.94, 1.0], [1, 1.0]),
      throat: clamp01(0.065 + 0.035 * hissStrength),
      width: keys([0, 0.75], [0.16, 1.0], [0.72, 0.95], [0.96, 0]),
      flow: calm ? ramp(0, 0.45) : ramp(0, 1.55 * force),
      swirl: activeSwirl,
      core: clamp01(0.55 + 0.35 * hissStrength),
      strength: hissStrength,
    },
  });

  // ---- 3. Whipping air-current ribbons along the shear edges and curling out into eddies at the far tip.
  const streamDur = 0.54 * puffLength;
  const ribbonW = (0.095 + 0.048 * hissStrength) * Math.min(1.4, Math.sqrt(coneWidth)) * k;
  const ribbonHead = ramp(0, 1, ease.outCubic);
  const ribbonTail = keys([0, 0], [0.2, 0], [0.94, 1]);
  const ribbonSpecs: readonly { sign: number; spread: number; phase: number; role: Role | readonly Role[] }[] = [
    { sign: 1, spread: 0.88, phase: 0.4, role: soft ? ['secondary', 'primary', hot('streams')] : 'primary' },
    { sign: -1, spread: 0.88, phase: 2.3, role: soft ? ['secondary', 'primary', hot('streams')] : 'secondary' },
    { sign: 1, spread: 0.4, phase: 4.1, role: soft ? ['primary', hot('streams'), 'secondary'] : 'secondary' },
    { sign: -1, spread: 0.4, phase: 5.2, role: soft ? ['primary', hot('streams'), 'secondary'] : 'primary' },
  ];
  const streamCount = calm ? 2 : 4;
  for (let i = 0; i < streamCount; i += 1) {
    const spec = ribbonSpecs[i];
    if (spec) {
      const isOuter = i < 2;
      const w = isOuter ? ribbonW : ribbonW * 0.68;
      const curlAmp = (isOuter ? 0.25 : 0.15) * activeSwirl * Math.min(1.3, coneWidth);
      const seedOff = fx.rand.next() * 6.2831853;
      fx.ribbon({
        name: 'streams',
        at: 0.02 + (isOuter ? 0 : 0.025 * puffLength),
        dur: streamDur * (isOuter ? 1 : 0.86),
        path: (s, u) => {
          const x = s * reach * (isOuter ? 1.02 : 0.94);
          const flare = (0.05 + coneWidth * spec.spread * s ** 0.82) * spec.sign;
          const ripple = curlAmp * s * s * Math.sin(s * 7.5 - u * 7.2 + spec.phase + seedOff);
          const hook = curlAmp * 0.5 * Math.max(0, s - 0.6) * Math.cos(s * 10.0 - u * 5.2 + spec.phase) * spec.sign;
          return [x, flare + ripple + hook];
        },
        head: ribbonHead,
        tail: ribbonTail,
        width: keys([0, w * 0.45], [0.16, w], [0.64, w * 0.78], [0.92, 0]),
        taper: (s) => 0.3 + 0.7 * Math.sin(s * Math.PI),
        color: spec.role,
        alpha: flat ? 1 : fall(0.68),
        glow: soft ? 0.82 : 0.1,
        segments: 24,
      });
    }
  }

  // ---- 4. Travelling compressed-air wavefront rings riding inside the advancing jet.
  const ringCount = Math.round(fx.p.rings);
  if (ringCount >= 1) {
    const ringSpan = 0.24 * puffLength;
    const ringDur = Math.max(0.15, 0.23 * puffLength);
    for (let i = 0; i < ringCount; i += 1) {
      const frac = ringCount === 1 ? 0 : i / (ringCount - 1);
      const startAt = 0.02 + frac * ringSpan;
      const ringW = (0.14 + 0.06 * hissStrength) * k;
      const ringPos = (u: number): readonly [number, number] => [
        lerp(0.16, reach * (0.68 + 0.16 * frac), ease.outCubic(u)),
        0,
      ];
      const rx = ramp(0.07 * coneWidth, 0.24 * coneWidth * (0.85 + 0.22 * hissStrength), ease.outCubic);
      const ry = ramp(0.15 * coneWidth, 0.74 * coneWidth, ease.outCubic);
      if (flat) {
        fx.shape(solidRing, {
          name: 'shock',
          at: startAt,
          dur: ringDur,
          pos: ringPos,
          size: [rx, ry],
          color: i % 2 === 0 ? 'secondary' : 'primary',
          color2: hot('shock'),
          glow: 0,
          p: {
            radius: 0.82,
            width: keys([0, ringW * chunk], [0.5, ringW * 0.7 * chunk], [0.9, 0]),
          },
        });
      } else {
        const rxSoft = ramp(
          0.07 * coneWidth * RING_ROOM,
          0.24 * coneWidth * (0.85 + 0.22 * hissStrength) * RING_ROOM,
          ease.outCubic,
        );
        const rySoft = ramp(0.15 * coneWidth * RING_ROOM, 0.74 * coneWidth * RING_ROOM, ease.outCubic);
        fx.shape(ring, {
          name: 'shock',
          at: startAt,
          dur: ringDur,
          pos: ringPos,
          size: [rxSoft, rySoft],
          color: i % 2 === 0 ? 'secondary' : 'primary',
          color2: hot('shock'),
          alpha: keys([0, 0.25], [0.18, 0.8], [0.82, 0.22], [1, 0]),
          glow: 0.85,
          p: {
            radius: 0.82 / RING_ROOM,
            width: ramp((0.16 * (0.7 + 0.3 * hissStrength)) / RING_ROOM, 0.03 / RING_ROOM, ease.out),
            bloom: 0.75,
          },
        });
      }
    }
  }

  // ---- 5. Lifted spiralling dust motes, heavier falling board grit, and outer dust puffs.
  const moteSizeOver = pix
    ? keys([0, 0.4], [0.14, 1], [0.74, 0.8], [1, 0])
    : keys([0, 0.3], [0.14, 1], [0.78, 0.7], [1, 0]);
  const dustAlpha = pix ? undefined : fade(0.08, 0.32);
  const dustEmit = 0.26 * puffLength;

  // Fine buoyant dust motes lifted from the board into a spiralling cloud above the cleared path.
  fx.sprites({
    name: 'dust',
    sprite: 'mote',
    at: 0.04,
    emit: dustEmit,
    count: Math.max(4, Math.round(dustCount * 0.54)) * fx.intensity,
    life: [0.3 * puffLength, 0.48 * puffLength],
    from: { shape: 'box', w: reach * 0.66, h: coneWidth * 0.52, at: [reach * 0.46, 0] },
    dir: 0,
    spread: Math.min(2.35, halfAngle * 2.3),
    speed: [1.9 * force, 4.6 * force],
    gravity: -2.6,
    drag: 3.9,
    wobble: calm ? undefined : { amp: 0.26 * swirl, freq: 3.6 + 1.2 * swirl },
    size: [0.075 * k, 0.148 * k],
    sizeOver: moteSizeOver,
    alphaOver: dustAlpha,
    color: own('dust') ? ['primary', 'secondary'] : ['secondary', 'accent', 'primary'],
    glow: soft ? 0.85 : 0.15,
  });

  // Coarser loosened capacitor grit kicked off the board that arcs and falls back down (positive gravity -> floor bounce).
  fx.sprites({
    name: 'dust',
    sprite: 'shard',
    at: 0.04,
    emit: dustEmit * 0.85,
    count: Math.max(3, Math.round(dustCount * 0.26)) * fx.intensity,
    life: [0.26 * puffLength, 0.45 * puffLength],
    from: { shape: 'box', w: reach * 0.6, h: coneWidth * 0.44, at: [reach * 0.44, 0] },
    dir: 0.12,
    spread: Math.min(2.0, halfAngle * 1.95),
    speed: [2.1 * force, 4.8 * force],
    gravity: 5.8,
    drag: 3.7,
    spin: calm ? 0 : [-7 * swirl, 7 * swirl],
    size: [0.068 * k, 0.125 * k],
    aspect: [1.15, 1.85],
    sizeOver: moteSizeOver,
    alphaOver: dustAlpha,
    color: own('dust') ? ['secondary', 'primary'] : ['accent', 'secondary'],
    glow: soft ? 0.65 : 0.1,
  });

  // Lifted dust puffs billowing out along the outer shear edge of the blast.
  fx.sprites({
    name: 'dust',
    sprite: 'puff',
    at: 0.05,
    emit: dustEmit * 0.9,
    count: Math.max(3, Math.round(dustCount * 0.2)) * fx.intensity,
    life: [0.25 * puffLength, 0.44 * puffLength],
    from: { shape: 'box', w: reach * 0.58, h: coneWidth * 0.62, at: [reach * 0.52, 0] },
    dir: 0,
    spread: Math.min(2.2, halfAngle * 2.1),
    speed: [1.5 * force, 3.4 * force],
    gravity: -0.95,
    drag: 4.3,
    wobble: calm ? undefined : { amp: 0.15 * swirl, freq: 2.4 + 0.8 * swirl },
    size: flat ? [0.13 * k, 0.23 * k] : [0.16 * k, 0.29 * k],
    sizeOver: keys([0, 0.4], [0.22, 1], [0.72, 0.85], [1, 0]),
    alpha: soft ? 0.66 : 1,
    alphaOver: dustAlpha,
    color: own('dust') ? ['primary', 'secondary'] : ['secondary', 'primary'],
    glow: soft ? 0.38 : 0,
  });

  // ---- 6. Clean copper circuit-trace glint flashing across the freshly cleared path behind the clearing cone.
  if (glintStrength > 0.01) {
    const gs = glintStrength;
    const glintAt = 0.26 * puffLength;
    const glintDur = 0.5 * puffLength;
    const traceW = (0.048 + 0.024 * Math.min(gs, 2)) * (flat ? Math.sqrt(chunk) : 1);
    const traceHalfW = reach * 0.48;
    const traceHalfH = Math.min(coneWidth * 0.82, reach * 0.44);
    const traceMain: Role = own('glint') ? 'primary' : 'accent';
    const traceRim: Role = own('glint') ? 'secondary' : 'primary';

    fx.shape(boardTraceGlint, {
      name: 'glint',
      at: glintAt,
      dur: glintDur,
      pos: [reach * 0.53, 0],
      size: [traceHalfW, traceHalfH],
      color: traceMain,
      color2: hot('glint'),
      color3: traceRim,
      alpha: flat ? 1 : keys([0, 0.25], [0.15, clamp01(0.8 + 0.2 * gs)], [0.8, clamp01(0.74 + 0.2 * gs)], [1, 0]),
      glow: soft ? 0.92 : 0.25,
      p: {
        sweep: ramp(-0.26, 1.32, ease.out),
        band: 0.34 + 0.08 * Math.min(gs, 2),
        width: traceW,
        pad: 0.125 + 0.025 * Math.min(gs, 2),
      },
    });

    // Crisp star-shaped specular sparkles winking along the cleared copper traces behind the glint wave.
    const flareScale = (0.75 + 0.45 * gs) * (soft ? 1.35 : 1) * k;
    fx.sprites({
      name: 'glint',
      sprite: 'flare',
      at: glintAt + 0.06 * puffLength,
      emit: 0.24 * puffLength,
      count: Math.max(4, Math.round(9 * gs)) * fx.intensity,
      life: [0.15 * puffLength, 0.24 * puffLength],
      from: { shape: 'box', w: reach * 0.78, h: traceHalfH * 1.35, at: [reach * 0.54, 0] },
      dir: 0,
      spread: 0.6,
      speed: [0.25, 0.85],
      drag: 3,
      size: [0.075 * flareScale, 0.15 * flareScale],
      sizeOver: keys([0, 0.22], [0.25, 1], [0.65, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.1, 0.35),
      color: own('glint') ? ['primary', 'secondary'] : [hot('glint'), 'accent', 'accent'],
      glow: soft ? 0.95 : 0.25,
    });

    fx.light({
      name: 'glint',
      at: glintAt,
      dur: glintDur,
      pos: [reach * 0.53, 0],
      color: 'accent',
      intensity: (u) => (0.9 + 0.55 * gs) * bump(0.45)(u),
      radius: reach * 1.4,
    });
  }

  // ---- Audio & tactile feedback.
  if (!calm) {
    fx.feel({ at: 0, shake: clamp01(0.08 + 0.11 * hissStrength), zoom: 0.015 * hissStrength });
  }
  fx.sound('whoosh', { at: 0, pitch: 1.2 + 0.25 * hissStrength, volume: clamp01(0.55 + 0.3 * hissStrength) });
  fx.sound('sweep', { at: 0.04 * puffLength, pitch: 1.15, volume: clamp01(0.35 + 0.2 * hissStrength) });
  if (glintStrength > 0.01) {
    fx.sound('sparkle', { at: 0.34 * puffLength, pitch: 1.35, volume: clamp01(0.32 + 0.2 * glintStrength) });
  }
}

export default defineEffect({
  id: 'tech.board-dust-air-blast',
  title: 'Board Dust Air Blast',
  category: 'tech',
  kind: 'spray',
  objects: [],
  use: 'A pressurised air duster blasts across a circuit board, lifting spiralling dust motes and flashing a clean copper glint across the cleared path; place at the straw nozzle tip pointing along +x.',
  find: {
    en: [
      'board dust air blast',
      'compressed air',
      'air duster',
      'straw nozzle',
      'circuit board clean',
      'pcb dust blast',
      'air cone',
      'hiss puff',
      'copper glint',
      'electronics workbench',
    ],
    zh: ['电路板除尘气喷', '压缩空气', '吹尘喷嘴', '气喷锥', '电路板清洁', '铜迹反光', '灰尘漩涡'],
  },
  events: ['debuff.clear', 'charge.release'],
  timing: 'once',
  duration: DURATION,
  extent: 2.15,
  center: [1.75, 0],
  extentMax: 3.65,
  elemental: true,
  source: 'board-dust-air-blast/straw-nozzle-hiss-cone',
  params: {
    coneWidth: {
      default: 1.15,
      min: 0.55,
      max: 1.95,
      about: 'Half-width of the expanding air cone at its far end, in units: 0.55 is a pinpoint straw jet, 1.95 a wide fan blast.',
    },
    hissStrength: {
      default: 1.0,
      min: 0.4,
      max: 1.8,
      about: 'Pressure of the air blast: scales jet core intensity, ribbon thickness, dust throw speed, pressure rings and camera kick.',
    },
    puffLength: {
      default: 0.82,
      min: 0.45,
      max: 1.0,
      about: 'Length of the active air puff as a share of the blast window: 0.45 is a crisp trigger tap, 1.0 a long sweeping hiss.',
    },
    reach: {
      default: 3.1,
      min: 1.6,
      max: 4.3,
      about: 'How far the pressurised cone and cleared circuit-trace path extend along the board, in units.',
    },
    dustCount: {
      default: 32,
      min: 6,
      max: 64,
      about: 'Number of buoyant dust motes, coarse grit shards and shear puffs lifted off the board.',
    },
    swirl: {
      default: 1.1,
      min: 0.15,
      max: 2.2,
      about: 'How tightly the lifted motes wobble and the outer air streams curl into eddies at the cone edge.',
    },
    glintStrength: {
      default: 1.15,
      min: 0,
      max: 2.0,
      about: 'Brightness and size of the copper circuit-trace sheen and specular flares along the cleared path; 0 for none.',
    },
    rings: {
      default: 3,
      min: 0,
      max: 6,
      about: 'Number of compressed-air wavefront rings racing down the cone; 0 for none. Rounded to a whole number.',
    },
  },
  variants: {
    quickPuff: {
      about: 'A sharp trigger tap: a narrow, short-lived straw puff that clears a tight spot with minimal dust.',
      speed: 1.35,
      params: { coneWidth: 0.6, puffLength: 0.45, reach: 2.0, dustCount: 14, rings: 2, glintStrength: 0.8 },
      parts: { shock: { size: 0.78 } },
    },
    whiteAirPuff: {
      about: 'A quick white puff of air fans out a short distance and dissolves into wisps.',
      colors: ['#f9fcff', '#d9e3ed', '#edf3f8', '#ffffff'],
      speed: 1.45,
      glow: 0.12,
      shake: 0,
      params: {
        coneWidth: 0.82,
        hissStrength: 0.45,
        puffLength: 0.62,
        reach: 1.65,
        dustCount: 36,
        swirl: 0.85,
        rings: 0,
        glintStrength: 0,
      },
      parts: { nozzle: { off: true }, dust: { size: 3.2, opacity: 0.2 }, streams: { opacity: 0.3 } },
    },
    workbenchClean: {
      about: 'A fresh green-and-copper bench clean: emerald air stream lifting pale dust to flash bright copper traces.',
      colors: ['#2fe38a', '#168a5c', '#ff9d3b', '#fff5d6'],
      params: { coneWidth: 1.3, reach: 3.5, dustCount: 44, swirl: 1.4, glintStrength: 1.75 },
    },
    compressorBlast: {
      about: 'A high-pressure shop compressor blow: wide, forceful cone sending rapid shock rings through a thick swirling cloud.',
      params: { coneWidth: 1.75, hissStrength: 1.7, puffLength: 0.95, reach: 3.9, dustCount: 56, swirl: 1.8, rings: 5 },
      shake: 1.8,
    },
    freezeSpray: {
      about: 'An inverted-can frost jet: icy cyan vapour misting across the board with heavy sinking frost flakes and no copper glint.',
      colors: ['#5ce1ff', '#1b72b8', '#d6f7ff', '#ffffff'],
      gravity: 1.8,
      params: { coneWidth: 1.45, puffLength: 0.9, dustCount: 48, swirl: 0.7, glintStrength: 0 },
      parts: { dust: { size: 1.3 } },
    },
    staticArc: {
      about: 'An electrostatic ionised purge: violet-gold air cone with crackling jitter and bright circuit-trace flashes.',
      colors: ['#9b6bff', '#4a23b5', '#ffd84d', '#ffffff'],
      jitter: 0.6,
      params: { coneWidth: 0.9, hissStrength: 1.4, swirl: 2.0, glintStrength: 1.9, rings: 4 },
      sounds: { whoosh: 'zap' },
    },
    sequentialDustRipple: {
      about: 'Pale air rings sweep forward one after another through a drifting cloud of sandy dust.',
      colors: ['#e2f5f6', '#b1dce6', '#dfb47d', '#fffaf0'],
      speed: 0.52,
      glow: 0.52,
      shake: 0,
      params: {
        coneWidth: 1.42,
        hissStrength: 0.84,
        puffLength: 1,
        reach: 3.85,
        dustCount: 44,
        swirl: 0.62,
        glintStrength: 0,
        rings: 4,
      },
      parts: {
        nozzle: { off: true },
        cone: { off: true },
        streams: { off: true },
        shock: { size: 1.1 },
        dust: { colors: ['#efd4a3', '#ad8053'], size: 1.45, opacity: 0.68 },
      },
    },
    redDustJets: {
      about: 'Pale jets of air lift a cloud of red dust and scatter heavier grains ahead of it.',
      colors: ['#d5e8ee', '#93b8c6', '#c15439', '#f8fcff'],
      glow: 0,
      density: 1.65,
      speed: 0.82,
      shake: 0,
      params: {
        coneWidth: 0.96,
        hissStrength: 1.48,
        puffLength: 1,
        reach: 3.25,
        dustCount: 60,
        swirl: 1.05,
        glintStrength: 0,
        rings: 0,
      },
      parts: {
        nozzle: { off: true },
        cone: { opacity: 0.32 },
        streams: { opacity: 0.72 },
        dust: { colors: ['#ed3926', '#a12119'], size: 1.04, opacity: 0.92 },
      },
    },
    stoneDustStream: {
      about: 'Weathered grey-tan dust streams and loose stone grit drifting through a narrow gap with no nozzle flash or circuit glint.',
      colors: ['#bfb39e', '#6f6960', '#968772', '#e0d6c5'],
      glow: 0.14,
      speed: 0.62,
      shake: 0,
      gravity: 0.55,
      params: {
        coneWidth: 1.05,
        hissStrength: 0.48,
        puffLength: 1.0,
        reach: 3.5,
        dustCount: 44,
        swirl: 1.65,
        glintStrength: 0,
        rings: 0,
      },
      parts: {
        nozzle: { off: true },
        shock: { off: true },
        glint: { off: true },
        cone: { opacity: 0.62 },
        streams: { opacity: 0.85 },
        dust: { size: 1.15 },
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
