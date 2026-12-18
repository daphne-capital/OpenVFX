import { clamp01, defineEffect, ease, fade, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { hexSaucer } from '../../shapes/debuff-bitter-tea-steam-hex.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'radius'
  | 'height'
  | 'coilTightness'
  | 'steamThickness'
  | 'curlSpeed'
  | 'vapourRate'
  | 'motes'
  | 'saucerRim';

const UP = Math.PI / 2;
// Two seconds: a whole number of drawings in both stepped themes (30 at 15 fps toon, 24 at 12 fps pixel).
const PERIOD = 2;
// Seconds the opening uncoil takes before handing off seamlessly to the loop.
const OPEN = 0.3;
// Seconds the curse takes to dissolve cleanly when stop() is called.
const RELEASE = 0.65;
// Extra quad margin around soft rings so their bloom never clips into flat sides.
const ROOM = 1.22;

/** Closing curve for the saucer and standing rings: brief swell, then collapse to zero before the release ends. */
function closeIn(e: number): number {
  if (e < 0.14) return 1 + 0.07 * ease.out(e / 0.14);
  return 1.07 * (1 - ease.in(clamp01((e - 0.14) / 0.72)));
}

/** Closing size curve for ribbons: thins smoothly to zero well before the release ends (no grey ghosts in flat themes). */
const closeRibbonSize = keys([0, 1], [0.1, 1.08], [0.58, 0]);

/**
 * Coiling steam serpent ribbon path from the saucer (s = 0) up to its poised serpent crest (s = 1).
 * `turnPhase` is the current phase in turns; when `curlTurns` is a whole integer per period, u = 0 and u = 1 match
 * identically so the loop closes with no seam.
 */
function serpentPoint(
  s: number,
  turnPhase: number,
  radius: number,
  height: number,
  coils: number,
  seedAngle: number,
  lateralOffset = 0,
  verticalOffset = 0,
): Vec2 {
  // Radius envelope: emerges inside the saucer, swells organically through the coils, narrows smoothly at the neck,
  // and arches into a poised serpentine crest without sharp hairpin kinks.
  const flare = Math.sin(Math.PI * clamp01(s));
  const hood = Math.exp(-(((s - 0.82) / 0.14) ** 2));
  const breatheCoil = 1 + 0.08 * Math.sin(TAU * (turnPhase + 1.5 * s));
  const topTaper = 1 - 0.48 * s * s;
  const coilR = radius * (0.28 + 0.54 * flare + 0.14 * hood) * topTaper * breatheCoil;
  const angle = seedAngle + TAU * (turnPhase - coils * s);
  const c = Math.cos(angle);
  const sn = Math.sin(angle);
  // Subtle S-sway along the column so the coils feel like living steam rather than a rigid metal spring.
  const sway = 0.09 * radius * Math.sin(TAU * (turnPhase - 0.75 * s)) * smoothRange(0.15, 0.85, s);
  const x = c * (coilR + lateralOffset) + sway;
  // Perspective foreshortening in y makes front and back coils read with depth above the saucer.
  const riseEase = s + 0.04 * Math.sin(Math.PI * s);
  const y = 0.06 + riseEase * height - 0.15 * coilR * sn + verticalOffset;
  return [x, y];
}

/** Taper along the steam serpent: wispy tail at the cup, lush coiling body, broad serpent hood, graceful steam tip. */
function serpentTaper(s: number): number {
  const base = smoothRange(0, 0.18, s);
  const hood = 1 + 0.36 * Math.exp(-(((s - 0.83) / 0.09) ** 2));
  const neck = 1 - 0.18 * Math.exp(-(((s - 0.7) / 0.08) ** 2));
  const tip = 1 - 0.92 * smoothRange(0.88, 1, s);
  return Math.max(0.06, (0.28 + 0.72 * base) * neck * hood * tip);
}

function smoothRange(a: number, b: number, x: number): number {
  return ease.smooth(clamp01((x - a) / Math.max(1e-6, b - a)));
}

/**
 * Shared builder for full and reduced-motion plays. In reduced motion (`calm`), the coil holds its silhouette gently
 * in place, the saucer marks do not spin, and the motes drift upward softly instead of orbiting.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const H = fx.p.height;
  const coils = fx.p.coilTightness;
  const thick = fx.p.steamThickness;
  // Whole turns per period so the helical wave joins up with zero seam at u = 0 and u = 1.
  const curlTurns = calm ? 0 : Math.round(fx.p.curlSpeed);
  const omega = (TAU * (curlTurns === 0 ? 1 : curlTurns)) / PERIOD;
  const seedAngle = fx.rand.angle();
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const onDark = fx.look.backdrop !== 'light';
  const breathe = pulse(1);

  // Per-part hot colour helper: if the game recoloured a single part with one colour, paint its bright ridge in
  // primary instead of near-white core so the asked colour dominates.
  const hot = (part: string): Role => (fx.recoloured(part, true) || !onDark ? 'accent' : 'core');
  // Ribbon close: in flat themes stay solid while thinning to zero, then drop alpha to zero once width is gone so no
  // zero-width vertices remain on the final frame; in soft themes fade out cleanly alongside the thinning.
  const closeRibbon = {
    size: closeRibbonSize,
    alpha: flat ? (e: number) => (e < 0.6 ? 1 : 0) : keys([0, 1], [0.48, 1], [0.64, 0]),
  };

  // ---- 1. Saucer (ground ringed saucer + subtle brewing haze on soft themes + ground light) ----
  const saucerSize = 1.42 * R;
  const rimWidth = Math.max(0.056 * chunk * fx.p.saucerRim, pix ? 0.085 / saucerSize : 0);
  const saucerParams = {
    radius: 0.7,
    inner: 0.42,
    width: rimWidth,
    marks: 6,
    mark: 0.078 * Math.sqrt(chunk) * (0.72 + 0.28 * fx.p.saucerRim),
    pool: flat ? 0 : 0.36,
    bloom: soft ? 1 : 0,
  };
  const saucerClose = flat
    ? {
        size: (e: number) => (closeIn(e) < 0.34 ? 0 : closeIn(e)),
        p: { width: (e: number) => Math.min(2, 1 / Math.max(closeIn(e), 0.34)) },
      }
    : { size: closeIn };

  // Opening saucer grow, handing off cleanly at OPEN.
  fx.shape(hexSaucer, {
    name: 'saucer',
    loop: false,
    dur: OPEN,
    space: 'ground',
    size: (u) => saucerSize * (0.2 + 0.8 * ease.outBack(u)),
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.55 : 0,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { ...saucerParams, turn: 0 },
  });
  fx.shape(hexSaucer, {
    name: 'saucer',
    at: OPEN,
    space: 'ground',
    size: saucerSize,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.55 : 0,
    p: {
      ...saucerParams,
      radius: (u) => 0.7 + 0.016 * breathe(u),
      turn: calm ? 0 : curlTurns === 0 ? 1 : Math.sign(curlTurns),
    },
    close: saucerClose,
  });
  if (soft) {
    fx.shape(glow, {
      name: 'saucer',
      at: OPEN,
      space: 'ground',
      size: 1.15 * R,
      color: 'secondary',
      color2: 'primary',
      glow: 0.65,
      alpha: (u) => 0.22 + 0.1 * breathe(u),
      p: { power: 1.7 },
      close: { size: closeIn, alpha: keys([0, 1], [0.75, 0]) },
    });
  }
  fx.light({
    name: 'saucer',
    at: OPEN,
    pos: [0, 0.2],
    color: 'primary',
    intensity: (u) => 0.65 + 0.2 * breathe(u),
    radius: 2.6 * R + 0.8,
    close: { alpha: keys([0, 1], [0.8, 0]) },
  });

  // ---- 2. Ripple (cooling hex ring pulsing outward across the saucer) ----
  if (flat) {
    fx.shape(solidRing, {
      name: 'ripple',
      loop: false,
      dur: 0.55,
      space: 'ground',
      size: saucerSize,
      color: 'secondary',
      color2: 'accent',
      glow: 0,
      p: {
        radius: ramp(0.22, 0.9, ease.outCubic),
        width: ramp(0.08 * chunk * fx.p.saucerRim, 0),
      },
    });
    fx.shape(solidRing, {
      name: 'ripple',
      at: OPEN,
      space: 'ground',
      size: saucerSize,
      color: 'secondary',
      color2: 'accent',
      glow: 0,
      p: {
        radius: (u) => 0.26 + 0.66 * ease.out(clamp01((u - 0.18) / 0.72)),
        width: keys([0, 0], [0.18, 0], [0.26, 0.075 * chunk * fx.p.saucerRim], [0.9, 0]),
      },
      close: { size: closeIn },
    });
  } else {
    fx.shape(ring, {
      name: 'ripple',
      loop: false,
      dur: 0.55,
      space: 'ground',
      size: saucerSize * ROOM,
      color: 'secondary',
      color2: 'accent',
      glow: 0.75,
      alpha: keys([0, 0], [0.15, 0.85], [1, 0]),
      p: {
        radius: ramp(0.22 / ROOM, 0.9 / ROOM, ease.outCubic),
        width: ramp((0.12 * fx.p.saucerRim) / ROOM, 0.025 / ROOM, ease.out),
      },
    });
    fx.shape(ring, {
      name: 'ripple',
      at: OPEN,
      space: 'ground',
      size: saucerSize * ROOM,
      color: 'secondary',
      color2: 'accent',
      glow: 0.75,
      alpha: keys([0, 0], [0.18, 0], [0.32, 0.6], [0.94, 0]),
      p: {
        radius: (u) => (0.26 + 0.66 * ease.out(clamp01((u - 0.18) / 0.76))) / ROOM,
        width: ramp((0.08 * fx.p.saucerRim) / ROOM, 0.02 / ROOM),
        bloom: 0.75,
      },
      close: { size: closeIn, alpha: keys([0, 1], [0.7, 0]) },
    });
  }

  // ---- 3. Serpent (coiling rising steam serpent body + glowing inner hex spine) ----
  // Keep ribbon width proportionate to radius/height so tight coils remain legible as a serpent ribbon.
  const bodyW = Math.min(thick * (soft ? 1.22 : 1.08), 0.58 * R, 0.36 * H);
  const spineW = bodyW * (flat ? 0.44 : 0.38);
  const introPhase = (u: number): number => curlTurns * (u - 1) * (OPEN / PERIOD);
  const loopPhase = (u: number): number => curlTurns * u;

  // Opening uncoil: grows cleanly from the saucer to full height, arriving at exact loop phase 0.
  const introHead = ramp(0, 1, ease.outCubic);
  fx.ribbon({
    name: 'serpent',
    loop: false,
    dur: OPEN,
    path: (s, u) => serpentPoint(s, introPhase(u), R, H, coils, seedAngle),
    head: introHead,
    tail: 0,
    width: (u) => (u < 1 ? bodyW : 0),
    taper: serpentTaper,
    color: soft ? ['secondary', 'secondary', 'primary'] : 'secondary',
    alpha: 1,
    glow: soft ? 0.38 : 0,
    segments: 38,
  });
  fx.ribbon({
    name: 'serpent',
    loop: false,
    dur: OPEN,
    path: (s, u) => serpentPoint(s, introPhase(u), R, H, coils, seedAngle, 0, 0.02),
    head: introHead,
    tail: 0,
    width: (u) => (u < 1 ? spineW : 0),
    taper: (s) => serpentTaper(s) * 0.88,
    color: soft ? ['primary', 'accent', hot('serpent')] : 'primary',
    alpha: 1,
    glow: soft ? 0.88 : 0.25,
    segments: 38,
  });

  // Standing looping serpent: smooth continuous helical climb with gentle breathing width.
  fx.ribbon({
    name: 'serpent',
    at: OPEN,
    path: (s, u) => serpentPoint(s, loopPhase(u), R, H, coils, seedAngle),
    head: 1,
    tail: 0,
    width: (u) => bodyW * (0.94 + 0.1 * breathe(u)),
    taper: serpentTaper,
    color: soft ? ['secondary', 'secondary', 'primary'] : 'secondary',
    alpha: 1,
    glow: soft ? 0.4 : 0,
    segments: 40,
    close: closeRibbon,
  });
  fx.ribbon({
    name: 'serpent',
    at: OPEN,
    path: (s, u) => serpentPoint(s, loopPhase(u), R, H, coils, seedAngle, 0, 0.02),
    head: 1,
    tail: 0,
    width: (u) => spineW * (0.9 + 0.16 * breathe(u)),
    taper: (s) => serpentTaper(s) * 0.88,
    color: soft ? ['primary', 'accent', hot('serpent')] : 'primary',
    alpha: 1,
    glow: soft ? 0.9 : 0.25,
    segments: 40,
    close: closeRibbon,
  });
  if (soft) {
    // Soft atmospheric steam glow riding the serpent column.
    fx.shape(glow, {
      name: 'serpent',
      at: OPEN,
      pos: [0, 0.55 * H],
      size: [0.95 * R + 0.25, 0.72 * H],
      color: 'primary',
      color2: 'accent',
      glow: 0.75,
      alpha: (u) => 0.18 + 0.08 * breathe(u),
      p: { power: 1.8 },
      close: { size: closeRibbonSize, alpha: keys([0, 1], [0.65, 0]) },
    });
  }
  fx.light({
    name: 'serpent',
    at: OPEN,
    pos: [0, 0.75 * H],
    color: 'accent',
    intensity: (u) => 0.5 + 0.2 * breathe(u),
    radius: 2.2 * R + 0.8,
    close: { alpha: keys([0, 1], [0.7, 0]) },
  });

  // ---- 4. Curls (shedding vapour curl ribbons + buoyant rising vapour puffs) ----
  // Two alternating vapour curls peel off the outer bends of the serpent in a graceful hook spiral and drift upward,
  // vanishing cleanly at both ends of their active window so the loop is seamless.
  const curlW = bodyW * (flat ? 0.46 : 0.56);
  const addCurlRibbon = (side: number, startU: number, endU: number, baseFrac: number, paint: Role | readonly Role[]) => {
    const span = endU - startU;
    const localU = (u: number): number => clamp01((u - startU) / span);
    fx.ribbon({
      name: 'curls',
      at: OPEN,
      path: (s, u) => {
        const lu = calm ? 0.45 : localU(u);
        const drift = ease.out(lu);
        const startS = baseFrac + 0.08 * lu;
        const anchor = serpentPoint(startS, loopPhase(u), R, H, coils, seedAngle);
        // Smooth rising S-curl vapour wisp: sweeps gracefully outward and curls softly upward without hairpin kinks.
        const outReach = (0.36 * R + 0.14 * H) * (0.72 + 0.32 * drift);
        const curveOut = Math.sin(s * Math.PI * 0.85) * outReach;
        const wave = 0.1 * R * Math.sin(s * Math.PI * 1.6);
        const x = anchor[0] + side * (curveOut + wave);
        const y = anchor[1] + s * (0.28 * H + 0.18 * H * drift) + 0.08 * H * (1 - Math.cos(s * Math.PI));
        return [x, y];
      },
      head: (u) => (calm ? 1 : ease.outCubic(clamp01(localU(u) / 0.52))),
      tail: (u) => (calm ? 0 : ease.in(clamp01((localU(u) - 0.34) / 0.66))),
      width: (u) => {
        if (calm) return curlW * (0.62 + 0.24 * breathe(u));
        const lu = localU(u);
        if (lu <= 0 || lu >= 1) return 0;
        return curlW * Math.sin(lu * Math.PI);
      },
      taper: (s) => Math.max(0.08, Math.sin(Math.PI * clamp01(s * 0.9 + 0.05))),
      color: paint,
      alpha: 1,
      glow: soft ? 0.8 : 0.15,
      segments: 22,
      close: closeRibbon,
    });
  };
  addCurlRibbon(1, 0.02, 0.68, 0.36, soft ? ['accent', 'primary', hot('curls')] : 'accent');
  addCurlRibbon(-1, 0.34, 0.98, 0.56, soft ? ['primary', 'accent', hot('curls')] : 'accent');

  // Rising buoyant vapour puffs shed from the steam coils: real negative gravity so Styling.gravity reaches them.
  // Flat and pixel themes enlarge marks by fx.look.chunk, so they draw smaller puffs to stay airy around the serpent.
  const puffSize = pix ? 0.055 + 0.11 * bodyW : flat ? 0.075 + 0.16 * bodyW : 0.14 + 0.32 * bodyW;
  const puffSizeOver = pix ? keys([0, 0.45], [0.2, 1], [0.72, 0.8], [1, 0]) : keys([0, 0.35], [0.22, 1], [0.78, 0.92], [1, 0.18]);
  const puffAlphaOver = pix ? undefined : fade(0.14, 0.38);
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };
  const riseForce = 0.62 * H;

  if (fx.p.vapourRate > 0) {
    fx.sprites({
      name: 'curls',
      sprite: 'puff',
      rate: fx.p.vapourRate * fx.intensity,
      life: [0.65, 1],
      from: { shape: 'box', w: 1.35 * R, h: 0.62 * H, at: [0, 0.48 * H] },
      dir: UP,
      spread: 0.52,
      speed: [0.12 * H, 0.28 * H],
      gravity: -0.95 * riseForce,
      drag: 1.15,
      wobble: { amp: calm ? 0.03 : 0.12 * R, freq: 1.2 },
      size: [puffSize * 0.78, puffSize * 1.28],
      sizeOver: puffSizeOver,
      alpha: soft ? 0.86 : 0.95,
      alphaOver: puffAlphaOver,
      color: onDark ? ['accent', 'primary'] : ['primary', 'accent'],
      glow: soft ? 0.68 : 0,
      close: shrinkOut,
    });
    // Quick dissipation puff when the hex is lifted.
    fx.sprites({
      name: 'curls',
      when: 'stop',
      sprite: 'puff',
      count: Math.min(14, Math.max(4, Math.round(fx.p.vapourRate * 0.5))) * k,
      emit: 0.1,
      life: [0.18, 0.28],
      from: { shape: 'box', w: 1.25 * R, h: 0.6 * H, at: [0, 0.48 * H] },
      dir: UP,
      spread: 0.75,
      speed: [0.4 * H, 0.75 * H],
      gravity: -0.9 * riseForce,
      drag: 1.5,
      size: [puffSize * 0.7, puffSize * 1.1],
      sizeOver: keys([0, 1], [0.65, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0),
      color: ['accent', 'primary'],
      glow: soft ? 0.6 : 0,
    });
  }

  // ---- 5. Motes (murky swirl motes orbiting and rising with buoyancy around the coils) ----
  const moteSizeOver = pix ? keys([0, 0.4], [0.16, 1], [0.72, 0.8], [1, 0]) : keys([0, 0.25], [0.16, 1], [0.78, 0.75], [1, 0.2]);
  const moteAlphaOver = pix ? undefined : fade(0.1, 0.35);
  const motePaint: readonly Role[] = onDark ? [hot('motes'), 'accent', 'secondary'] : ['accent', 'secondary'];
  const moteSize: readonly [number, number] = pix ? [0.045, 0.075] : [0.065, 0.12];

  if (fx.p.motes > 0) {
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: fx.p.motes * fx.intensity,
      life: [0.6, 1],
      from: { shape: 'ring', r: 0.88 * R, at: [0, 0.24 * H] },
      dir: UP,
      spread: 0.35,
      speed: [0.14 * H, 0.3 * H],
      gravity: -1.1 * riseForce,
      drag: 0.95,
      orbit: calm ? 0 : [omega * 0.65, omega * 1.15],
      wobble: { amp: calm ? 0.02 : 0.08 * R, freq: 1.4 },
      size: moteSize,
      sizeOver: moteSizeOver,
      alphaOver: moteAlphaOver,
      color: motePaint,
      glow: 0.95,
      close: shrinkOut,
    });
    // Opening swirl burst as the saucer rings open.
    fx.sprites({
      name: 'motes',
      loop: false,
      sprite: 'mote',
      count: Math.min(16, Math.max(4, Math.round(fx.p.motes * 0.55))) * k,
      emit: 0.14,
      life: [0.45, 0.75],
      from: { shape: 'ring', r: 0.85 * R, at: [0, 0.1] },
      dir: UP,
      spread: 0.6,
      speed: [0.35 * H, 0.7 * H],
      gravity: -0.9 * riseForce,
      drag: 1.2,
      orbit: calm ? 0 : [omega * 0.8, omega * 1.3],
      size: moteSize,
      sizeOver: moteSizeOver,
      alphaOver: moteAlphaOver,
      color: motePaint,
      glow: 0.95,
    });
    // Quick last scatter on stop().
    fx.sprites({
      name: 'motes',
      when: 'stop',
      sprite: 'mote',
      count: Math.min(12, Math.max(4, Math.round(fx.p.motes * 0.45))) * k,
      emit: 0.1,
      life: [0.18, 0.26],
      from: { shape: 'box', w: 1.35 * R, h: 0.7 * H, at: [0, 0.55 * H] },
      dir: UP,
      spread: 0.9,
      speed: [0.6 * H, 1.1 * H],
      gravity: -0.85 * riseForce,
      drag: 1.5,
      size: moteSize,
      sizeOver: keys([0, 1], [0.65, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0),
      color: motePaint,
      glow: 0.95,
    });
  }

  // ---- Sound & camera feel ----
  fx.feel({ at: 0, shake: 0.1, zoom: 0.015 });
  fx.sound('whoosh', { at: 0, pitch: 0.82, volume: 0.6 });
  fx.sound('portal', { loop: true, pitch: 0.76, volume: 0.55 });
  fx.sound('whoosh', { when: 'stop', pitch: 1.18, volume: 0.5 });
}

export default defineEffect({
  id: 'debuff.bitter-tea-steam-hex',
  title: 'Bitter Tea Steam Hex',
  category: 'debuff',
  kind: 'vapour',
  objects: ['saucer'],
  use: 'A character or cursed prop is afflicted by a bitter tea hex: place it at their feet or under the cup and stop it when the curse lifts.',
  find: {
    en: ['bitter tea', 'tea hex', 'steam hex', 'steam serpent', 'curse', 'hex', 'debuff', 'poison', 'miasma', 'saucer'],
    zh: ['苦茶诅咒', '蒸汽蛇', '诅咒', '减益', '毒雾', '妖气', '茶碟'],
  },
  events: ['debuff.curse', 'debuff.poison'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 3.3,
  center: [0, 1.25],
  extentMax: 5.8,
  elemental: true,
  source: 'bitter-tea-steam-hex/bitter-tea-steam-serpent',
  params: {
    radius: {
      default: 1.05,
      min: 0.55,
      max: 1.75,
      about: 'Radius of the ringed saucer and base of the steam coil, in units; 1.05 frames one cursed character.',
    },
    height: {
      default: 2.2,
      min: 1.2,
      max: 3.4,
      about: 'How high the coiling steam serpent rises above the saucer, in units.',
    },
    coilTightness: {
      default: 1.8,
      min: 0.7,
      max: 3.2,
      about: 'Helical turns the steam serpent winds from saucer to crest: 0.7 is a loose S-curve, 3.2 a tight corkscrew.',
    },
    steamThickness: {
      default: 0.28,
      min: 0.12,
      max: 0.5,
      about: 'Width of the rising steam serpent ribbon and its peeling vapour curls, in units.',
    },
    curlSpeed: {
      default: 1,
      min: -2,
      max: 2,
      about: 'Whole coiling turns the serpent climbs per 2 s loop; negative winds the opposite way, 0 holds the coil steady. Rounded to a whole number so the loop has no jump.',
    },
    vapourRate: {
      default: 10,
      min: 0,
      max: 26,
      about: 'Buoyant vapour puffs shedding upward from the serpent coils per second; 0 for none.',
    },
    motes: {
      default: 14,
      min: 0,
      max: 34,
      about: 'Murky swirl motes orbiting and rising around the steam serpent per second; 0 for none.',
    },
    saucerRim: {
      default: 1,
      min: 0.5,
      max: 1.8,
      about: 'Thickness of the ringed saucer bands and hex marks on the floor: 0.5 is fine porcelain, 1.8 a heavy cursed stain.',
    },
  },
  variants: {
    venom: {
      about: 'A noxious brew: acidic green and bitter olive coils with thick rising vapour and brisk upward spin.',
      colors: ['#7be838', '#2a521b', '#d8ff52'],
      params: { steamThickness: 0.4, coilTightness: 2.5, curlSpeed: 2, vapourRate: 20 },
    },
    stagnant: {
      about: 'A cold, spoiled tea hex: murky sepia-violet steam hanging low with sluggish coils, heavy saucer rings and no motes.',
      colors: ['#9e8355', '#4c2c52', '#b8db6c'],
      speed: 0.65,
      params: { height: 1.45, coilTightness: 1.05, saucerRim: 1.6, motes: 0 },
      parts: { ripple: { off: true } },
    },
    scalding: {
      about: 'A boiling kettle curse: tall, fast-coiling amber-crimson steam with a narrow whip-like serpent and dense swirl motes.',
      colors: ['#ff8c3a', '#7c2020', '#ffe266'],
      speed: 1.3,
      params: { height: 3.1, steamThickness: 0.17, coilTightness: 2.9, curlSpeed: -2, motes: 28 },
    },
    compact: {
      about: 'A tight teacup hex for small props or minions: a compact saucer with a short, crisp ribbon and sparse vapour.',
      params: { radius: 0.65, height: 1.35, steamThickness: 0.2, vapourRate: 4, motes: 6 },
    },
    vapourRibbon: {
      about: 'A lone ribbon of silver-blue vapour curls upward and thins away when stopped.',
      colors: ['#a1bfcd', '#809ba9', '#c6dfe7'],
      speed: 0.65,
      glow: 0.24,
      params: { radius: 0.82, height: 2.85, coilTightness: 1.08, steamThickness: 0.25 },
      parts: { saucer: { off: true }, ripple: { off: true }, motes: { off: true }, curls: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
