import { defineEffect, ease, fade, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { squeegeeRidge, stencilPlate } from '../../shapes/tech-solder-paste-stencil-wipe.ts';

type Param =
  | 'ridgeHeight'
  | 'bladeSpeed'
  | 'pasteSheen'
  | 'stencilWidth'
  | 'bladeTilt'
  | 'apertures'
  | 'specks'
  | 'glints';

/** Two-second cycle: exact whole drawings at both 15 fps (toon) and 12 fps (pixel) so loops stay crisp. */
const PERIOD = 2;
/** Opening duration in seconds as the stencil appears and the squeegee blade settles onto the foil. */
const OPEN = 0.3;
/** Release duration in seconds after stop(): the blade lifts away, thinning the bead into a dull smear, then clears. */
const RELEASE = 0.55;

/** Flat-theme shrink curve over the second half of release, cutting cleanly to 0 so no tiny ink scraps linger. */
function flatClose(start = 0.28, finish = 0.7): (e: number) => number {
  return (e) => {
    if (e <= start) return 1;
    const k = Math.max(0, 1 - ease.in(Math.min(1, (e - start) / (finish - start))));
    return k < 0.4 ? 0 : k;
  };
}

/** Shared builder for full and reduced motion (`calm`: holds the blade calm over a steady bead, no scatter wobble). */
function make(fx: Fx<Param>, calm: boolean): void {
  const { ridgeHeight, pasteSheen, stencilWidth, bladeTilt, specks, glints } = fx.p;
  const speed = calm ? 0 : Math.round(fx.p.bladeSpeed);
  const cols = Math.round(fx.p.apertures);
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const onLight = fx.look.backdrop === 'light';
  const basePhase = fx.rand.next();

  const W = stencilWidth * k;
  const flatEnd = flatClose(0.28, 0.7);
  const liftCurve = keys([0, 1], [0.42, 0]);

  // On release, the squeegee lifts away first (`seat: 1 -> 0`, thinning the bead into a dull smear), then both foil
  // and blade fade (soft themes) or shrink cleanly away (flat themes) well before RELEASE ends.
  const plateClose = flat
    ? { size: flatEnd }
    : { size: keys([0, 1], [0.76, 0.88]), alpha: keys([0, 1], [0.42, 0.55], [0.76, 0]) };
  const bladeClose = flat
    ? { size: flatEnd, p: { seat: liftCurve } }
    : { size: keys([0, 1], [0.76, 0.9]), alpha: keys([0, 1], [0.45, 0.6], [0.76, 0]), p: { seat: liftCurve } };
  const ribbonClose = flat
    ? { size: flatEnd, alpha: (e: number): number => (flatEnd(e) > 0 ? 1 : 0) }
    : { size: keys([0, 1], [0.7, 0.78]), alpha: keys([0, 1], [0.38, 0.3], [0.7, 0]) };

  const hotFor = (part: string, fallback: Role): Role =>
    fx.recoloured(part, true) || onLight ? fallback : 'core';

  const foilY = -0.36 * k;
  const plateW = W * 1.2;
  const plateH = 1.0 * k;
  const bladeW = W * 1.2;
  const bladeH = 1.24 * k;
  // Align squeegee contact edge (uv.y = -0.26 of squeegeeRidge) directly onto the top of the stencil plate.
  const bladeY = foilY + 0.18 * plateH + 0.26 * bladeH;
  const openGrow = (u: number): number => 0.42 + 0.58 * ease.outCubic(u);
  const openAlpha = (u: number): number => (u < 1 ? (flat ? 1 : 0.25 + 0.75 * ease.out(u)) : 0);

  // ---- 1. Perforated brushed steel stencil plate (`stencilFoil`): neat square PCB apertures packing with paste.
  const plateParams = {
    speed,
    sheen: pasteSheen,
    cols,
    solid: flat ? 1 : 0,
    phase: basePhase,
  };
  fx.shape(stencilPlate, {
    name: 'stencilFoil',
    loop: false,
    dur: OPEN,
    pos: [0, foilY],
    size: [(u) => plateW * openGrow(u), (u) => plateH * openGrow(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: openAlpha,
    glow: soft ? 0.35 : 0,
    p: { ...plateParams, speed: 0 },
  });
  fx.shape(stencilPlate, {
    name: 'stencilFoil',
    at: OPEN,
    pos: [0, foilY],
    size: [plateW, plateH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: 1,
    glow: soft ? 0.35 : 0,
    p: plateParams,
    close: plateClose,
  });

  // ---- 2. Tilted squeegee blade & rolling solder-paste bead (`squeegeeBlade`): settles onto the stencil on open,
  // rolls a thick glossy bead back and forth, and lifts away on stop while the bead thins to a dull smear.
  const bladeParams = {
    ridge: ridgeHeight,
    speed,
    sheen: pasteSheen,
    tilt: bladeTilt,
    seat: 1,
    solid: flat ? 1 : 0,
    phase: basePhase,
  };
  fx.shape(squeegeeRidge, {
    name: 'squeegeeBlade',
    loop: false,
    dur: OPEN,
    pos: [0, bladeY],
    size: [bladeW, bladeH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: openAlpha,
    glow: soft ? 0.48 : 0,
    p: { ...bladeParams, speed: 0, seat: ramp(0, 1, ease.outCubic) },
  });
  fx.shape(squeegeeRidge, {
    name: 'squeegeeBlade',
    at: OPEN,
    pos: [0, bladeY],
    size: [bladeW, bladeH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: 1,
    glow: soft ? 0.48 : 0,
    p: bladeParams,
    close: bladeClose,
  });

  // ---- 3. Freshly wiped paste smear & metallic sheen trail (`smearTrail`): twin sleek ribbons tracking right
  // behind the squeegee's contact line across the stencil foil.
  const contactY = foilY + 0.18 * plateH;
  const smearW = (flat ? 0.085 : 0.12) * (0.72 + 0.28 * ridgeHeight) * k;
  const sheenW = (flat ? 0.055 : 0.08) * (0.7 + 0.3 * pasteSheen) * k;
  const smearColor: Role | readonly Role[] = flat ? 'primary' : ['secondary', 'primary', 'primary'];
  const sheenColor: Role | readonly Role[] = flat ? 'accent' : ['primary', 'accent', hotFor('smearTrail', 'accent')];

  const smearPath = (standing: boolean, yOff: number, spanScale: number) => (s: number, u: number): [number, number] => {
    const ph = standing ? u * TAU * speed + basePhase * TAU : basePhase * TAU;
    const bx = -0.44 * Math.cos(ph) * bladeW;
    const vel = speed > 0 ? Math.sin(ph) : (Math.sin(ph) >= 0 ? 0.25 : -0.25);
    const dir = vel >= 0 ? 1 : -1;
    const trailLen = (0.48 + 0.24 * Math.abs(vel)) * W * spanScale;
    const x = lerp(bx - dir * trailLen, bx, s);
    // Keep ribbon neatly inside the stencil plate span.
    const clampedX = Math.max(-0.62 * plateW, Math.min(0.62 * plateW, x));
    const ripple = (calm ? 0 : 0.012) * Math.sin(s * Math.PI * 3 - ph);
    return [clampedX, contactY + yOff + ripple];
  };

  fx.ribbon({
    name: 'smearTrail',
    loop: false,
    at: OPEN * 0.65,
    dur: OPEN * 0.35,
    path: smearPath(false, 0.01 * k, 0.82),
    width: (u) => (u < 1 ? smearW * ease.out(u) : 0),
    taper: (s) => 0.25 + 0.75 * Math.sin(s * Math.PI * 0.85),
    color: smearColor,
    alpha: flat ? 1 : (u) => (u < 1 ? 0.64 * ease.out(u) : 0),
    glow: soft ? 0.38 : 0,
    segments: 18,
  });
  fx.ribbon({
    name: 'smearTrail',
    at: OPEN,
    path: smearPath(true, 0.01 * k, 0.92),
    width: smearW,
    taper: (s) => 0.25 + 0.75 * Math.sin(s * Math.PI * 0.85),
    color: smearColor,
    alpha: flat ? 1 : 0.64,
    glow: soft ? 0.38 : 0,
    segments: 18,
    close: ribbonClose,
  });

  fx.ribbon({
    name: 'smearTrail',
    loop: false,
    at: OPEN * 0.65,
    dur: OPEN * 0.35,
    path: smearPath(false, 0.055 * k, 0.62),
    width: (u) => (u < 1 ? sheenW * ease.out(u) : 0),
    taper: (s) => Math.sin(s * Math.PI),
    color: sheenColor,
    alpha: flat ? 1 : (u) => (u < 1 ? 0.58 * ease.out(u) : 0),
    glow: soft ? 0.75 : 0,
    segments: 16,
  });
  fx.ribbon({
    name: 'smearTrail',
    at: OPEN,
    path: smearPath(true, 0.055 * k, 0.68),
    width: sheenW,
    taper: (s) => Math.sin(s * Math.PI),
    color: sheenColor,
    alpha: flat ? 1 : 0.58,
    glow: soft ? 0.75 : 0,
    segments: 16,
    close: ribbonClose,
  });

  // ---- 4. Tiny solder-paste beads (`pasteSpecks`): micro paste specks flicking off the squeegee edge and
  // dropping back onto the stencil under real downward gravity (so `gravity: 0` visibly changes them -> forces-kept).
  // Max life is 0.5 s (exact divisor of PERIOD = 2 s) so the stream loops seamlessly.
  if (specks >= 1) {
    const speckColor: Role | readonly Role[] = flat ? 'accent' : [hotFor('pasteSpecks', 'accent'), 'accent', 'primary'];
    const speckSize: readonly [number, number] = pixel ? [0.045, 0.068] : flat ? [0.052, 0.08] : [0.062, 0.098];
    const speckSizeOver = flat
      ? keys([0, 0.5], [0.2, 1], [0.72, 0.85], [0.8, 0.62], [0.805, 0])
      : keys([0, 0.35], [0.2, 1], [0.8, 0.8], [1, 0.15]);
    const speckClose = { size: keys([0, 1], [0.35, 0]) };

    fx.sprites({
      name: 'pasteSpecks',
      sprite: 'shard',
      rate: specks * n,
      life: [0.3, 0.5],
      from: { shape: 'line', from: [-0.52 * plateW, contactY + 0.08], to: [0.52 * plateW, contactY + 0.08] },
      dir: Math.PI / 2,
      spread: 1.45,
      speed: calm ? [0.4, 0.9] : [0.95, 2.2],
      drag: 1.8,
      gravity: 6.2,
      size: speckSize,
      aspect: pixel ? 1 : [1, 1.35],
      rot: pixel ? 0 : [0, TAU],
      spin: calm || pixel ? 0 : [-4, 4],
      sizeOver: speckSizeOver,
      alphaOver: flat ? fade(0, 0) : fade(0.08, 0.32),
      color: speckColor,
      glow: soft ? 0.65 : 0,
      close: speckClose,
    });
  }

  // ---- 5. Workshop foil & paste crest glints (`foilGlints`): crisp specular sparkles catching the overhead lamp
  // across the steel stencil and rolling paste ridge, plus a quick lift-off flash of glints on stop.
  // Max life is 0.5 s (exact divisor of PERIOD = 2 s).
  if (glints >= 1) {
    const glintHot = hotFor('foilGlints', 'accent');
    const glintColor: Role | readonly Role[] = flat ? 'accent' : [glintHot, 'accent', 'primary'];
    const glintSize: readonly [number, number] = pixel ? [0.052, 0.078] : flat ? [0.062, 0.1] : [0.082, 0.14];
    const glintSizeOver = flat
      ? keys([0, 0.45], [0.25, 1], [0.72, 0.64], [0.725, 0])
      : keys([0, 0.25], [0.28, 1], [0.75, 0.75], [1, 0]);
    const glintClose = { size: keys([0, 1], [0.35, 0]) };

    fx.sprites({
      name: 'foilGlints',
      sprite: 'flare',
      rate: glints * n,
      life: [0.28, 0.5],
      from: { shape: 'box', w: 1.18 * plateW, h: 0.46 * plateH, at: [0, contactY + 0.04] },
      dir: Math.PI / 2,
      spread: 1.6,
      speed: calm ? [0.1, 0.25] : [0.25, 0.55],
      drag: 2.0,
      gravity: -0.65,
      size: glintSize,
      rot: pixel ? 0 : [0, 1.5],
      spin: calm || pixel ? 0 : [-2.2, 2.2],
      sizeOver: glintSizeOver,
      alphaOver: flat ? fade(0, 0) : fade(0.15, 0.35),
      color: glintColor,
      glow: soft ? 0.92 : 0,
      close: glintClose,
    });

    // Crisp lift-off sheen glints along the stencil as the squeegee pulls clean away on stop().
    fx.sprites({
      name: 'foilGlints',
      when: 'stop',
      sprite: 'flare',
      count: Math.max(3, Math.round(glints * 0.6)) * n,
      emit: 0.1,
      life: [0.16, 0.25],
      from: { shape: 'line', from: [-0.52 * plateW, contactY + 0.04], to: [0.52 * plateW, contactY + 0.04] },
      dir: Math.PI / 2,
      spread: 1.2,
      speed: calm ? [0.35, 0.75] : [0.7, 1.4],
      drag: 2.2,
      gravity: -0.9,
      size: glintSize,
      rot: pixel ? 0 : [0, 1.5],
      sizeOver: flat ? keys([0, 0.65], [0.25, 1], [0.74, 0.65], [0.745, 0]) : keys([0, 0.4], [0.25, 1], [1, 0]),
      alphaOver: flat ? fade(0, 0) : fade(0.1, 0.4),
      color: glintColor,
      glow: soft ? 0.95 : 0,
    });
  }

  // ---- 6. Crisp overhead workbench inspection light & tactile squeegee sounds.
  fx.light({
    name: 'benchLight',
    loop: false,
    dur: OPEN,
    pos: [0, contactY + 0.45 * k],
    color: 'accent',
    intensity: (u) => (u < 1 ? (0.65 + 0.3 * pasteSheen) * ease.out(u) : 0),
    radius: 2.6 * k,
  });
  fx.light({
    name: 'benchLight',
    at: OPEN,
    pos: [0, contactY + 0.45 * k],
    color: 'accent',
    intensity: (u) => (0.65 + 0.3 * pasteSheen) * (0.88 + 0.12 * Math.cos(u * TAU * Math.max(1, speed))),
    radius: 2.6 * k,
    close: { alpha: keys([0, 1], [0.7, 0]) },
  });

  fx.sound('sweep', { loop: true, volume: 0.28, pitch: 0.92 });
  fx.sound('pop', { when: 'stop', volume: 0.4, pitch: 1.25 });
}

export default defineEffect({
  id: 'tech.solder-paste-stencil-wipe',
  title: 'Solder Paste Stencil Wipe',
  category: 'tech',
  use: 'A tilted squeegee glides across a steel PCB stencil pushing a glossy rolling bead of solder paste that thickens as it slows and thins when lifted. Place over a board or bench and stop when done.',
  find: {
    en: [
      'solder paste',
      'stencil wipe',
      'squeegee blade',
      'pcb stencil',
      'paste bead',
      'electronics bench',
      'solder printing',
      'steel stencil',
      'tech wipe',
      'smear trail',
    ],
    zh: ['锡膏钢网刮涂', '刮刀锡膏', '钢网印刷', '电路板锡膏', '锡膏滚珠', '精密刮涂'],
  },
  events: ['slide', 'charge.gather', 'ui.target'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.25,
  extent: 1.9,
  center: [0, 0.06],
  // At stencilWidth 2.3, ridgeHeight 1.85, bladeTilt 1.8, all quads and flecks stay inside 3.3 units of center.
  extentMax: 3.3,
  elemental: true,
  params: {
    ridgeHeight: {
      default: 1,
      min: 0.45,
      max: 1.85,
      about: 'Thickness and height of the rolling solder-paste bead pushed ahead of the squeegee edge.',
    },
    bladeSpeed: {
      default: 1,
      min: 0,
      max: 3,
      about: 'Full back-and-forth squeegee wipe cycles per 2 s loop; 0 holds the blade paused over a thick bead. Rounded to a whole number so the loop has no jump.',
    },
    pasteSheen: {
      default: 1,
      min: 0.3,
      max: 2.0,
      about: 'Strength and breadth of the glossy metallic highlight rolling across the solder-paste crest and brushed steel foil.',
    },
    stencilWidth: {
      default: 1.5,
      min: 0.85,
      max: 2.3,
      about: 'Width of the steel stencil plate and squeegee stroke span, in units.',
    },
    bladeTilt: {
      default: 1,
      min: 0.3,
      max: 1.8,
      about: 'How steeply the rubber squeegee blade leans forward into its wipe stroke.',
    },
    apertures: {
      default: 6,
      min: 3,
      max: 10,
      about: 'Columns of square laser-cut PCB apertures across the steel stencil foil; rounded to a whole number.',
    },
    specks: {
      default: 10,
      min: 0,
      max: 26,
      about: 'Tiny solder-paste beads flicking off the squeegee edge per second; 0 for none.',
    },
    glints: {
      default: 8,
      min: 0,
      max: 22,
      about: 'Overhead workshop light glints catching the stencil foil and paste crest per second; 0 for none.',
    },
  },
  variants: {
    leadFreeSilver: {
      about: 'Classic silver-grey lead-free solder paste on brushed steel: cool pewter tones with a crisp metallic sheen.',
      colors: ['#b8c2cc', '#55606e', '#eef6ff'],
      params: { pasteSheen: 1.55, ridgeHeight: 1.15, apertures: 8 },
    },
    heavyBead: {
      about: 'A slow, thick production pass: a tall rolling paste ridge with steep blade tilt and lively speck scatter.',
      speed: 0.75,
      params: { ridgeHeight: 1.75, bladeTilt: 1.6, stencilWidth: 2.0, specks: 22 },
    },
    copperFlux: {
      about: 'Warm copper-clad PCB stencil print: glowing amber-copper pads shining under a fast twin-pass wipe.',
      colors: ['#e8944a', '#5c3b2e', '#ffe082'],
      params: { bladeSpeed: 2, pasteSheen: 1.6, glints: 18, specks: 8 },
    },
    cleanBench: {
      about: 'A tidy, low-paste calibration pass: thin sheen smear across wide apertures with no stray paste specks.',
      colors: ['#78d6e8', '#335c75', '#d4fbff'],
      params: { ridgeHeight: 0.55, bladeTilt: 0.5, specks: 0, glints: 12 },
      parts: { pasteSpecks: { off: true } },
    },
  },
  source: 'solder-paste-stencil-wipe/squeegee-blade-grey-ridge',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
