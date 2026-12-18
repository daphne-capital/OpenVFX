import { bump, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { clayTamper, rammedClayKnoll } from '../../shapes/earth-cyclone-shelter-mounds-raised.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'courseHeight'
  | 'courseCount'
  | 'moundWidth'
  | 'tampRate'
  | 'dustPuff'
  | 'clodCount'
  | 'tampLift'
  | 'settleDepth';

/** One sustained cycle: 2 s is an exact whole number of frames in both toon (30) and pixel (24). */
const PERIOD = 2;
/** Opening build time before the steady tamping loop takes over (past attack = 0.2 s). */
const OPEN = 0.30;
/** Release length after stop() is called. */
const RELEASE = 0.55;
/** Blow impact moment inside each tamp sub-cycle (0..1), matching the shader's compaction wave. */
const IMPACT = 0.45;
/** Extra quad margin for soft shockwave rings so their halo never clips against quad sides. */
const ROOM = 1.25;

/**
 * Tamper vertical lift curve over one blow cycle (0..1), matching rammedClayKnoll's IMPACT = 0.45:
 * lifts cleanly from 0.24 up to 1.0, drops hard onto 0.0 at 0.45, presses in briefly, then starts lifting back to 0.24.
 */
function tamperLiftAt(cyc: number): number {
  if (cyc < 0.28) return 0.24 + 0.76 * ease.outCubic(cyc / 0.28);
  if (cyc < 0.33) return 1;
  if (cyc < IMPACT) return 1 - ease.inCubic((cyc - 0.33) / (IMPACT - 0.33));
  if (cyc < 0.62) {
    const s = (cyc - IMPACT) / (0.62 - IMPACT);
    return -0.05 * Math.sin(s * Math.PI);
  }
  if (cyc < 0.78) return 0;
  return 0.24 * ease.inOut((cyc - 0.78) / 0.22);
}

/** Strike sheen intensity (0..1) on the tamper's underside shoe right as it slams onto damp clay. */
function strikeAt(cyc: number): number {
  if (cyc < 0.38 || cyc > 0.72) return 0;
  if (cyc < IMPACT) return ease.in((cyc - 0.38) / (IMPACT - 0.38));
  return 1 - ease.out((cyc - IMPACT) / (0.72 - IMPACT));
}

/** Shared builder for full motion and reduced motion (`calm`). */
function make(fx: Fx<Params>, calm: boolean): void {
  const courses = Math.round(fx.p.courseCount);
  const cH = fx.p.courseHeight;
  const W = fx.p.moundWidth;
  const tamps = Math.round(fx.p.tampRate);
  const dust = fx.p.dustPuff;
  const clods = fx.p.clodCount;
  const lift = calm ? fx.p.tampLift * 0.25 : fx.p.tampLift;
  const settle = calm ? fx.p.settleDepth * 0.35 : fx.p.settleDepth;
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const phase = fx.rand.next();

  // Mound geometry in world units: base rests on the plain at y = 0, crown stands at y = H.
  const H = courses * cH;
  const halfBase = W * 0.5;
  const halfCrown = halfBase * 0.56;
  // Mound quad spans horizontally across the base with margin and vertically from y = -0.22 to H + 0.38.
  const moundQuadX = halfBase / 0.78;
  const moundQuadY = (H + 0.56) * 0.5;
  const moundCenterY = moundQuadY * 0.82 - 0.04;
  // Map mound height into the shape's uv space (bottom at uv.y = -0.82).
  const uvHeight = Math.min(1.56, H / moundQuadY);
  const uvBaseW = Math.min(0.80, halfBase / moundQuadX);
  const uvCrownW = Math.min(0.54, halfCrown / moundQuadX);

  const knollParams = {
    height: uvHeight,
    baseW: uvBaseW,
    crownW: uvCrownW,
    courses,
    tamps: calm ? 0 : tamps,
    settle,
    phase,
    solid: flat ? 1 : 0,
  };

  // Closing curves over release (0 at stop -> 1 at end): firm settling dip, then cleanly gone before release ends.
  const closeMoundSize = (e: number): number => {
    const v = e < 0.14 ? 1 - 0.06 * Math.sin((e / 0.14) * Math.PI) : 1 - ease.in(Math.min(1, (e - 0.14) / 0.42));
    return flat && v < 0.2 ? 0 : Math.max(0, v);
  };
  const closeTamperSize = (e: number): number => {
    const v = 1 - ease.in(Math.min(1, e / 0.36));
    return flat && v < 0.2 ? 0 : Math.max(0, v);
  };
  const shrinkParticle = { size: keys([0, 1], [0.32, 0]) };

  // ---- 1. Rammed-clay refuge knoll (part: 'mound')
  // Opening copy rises course by course from the plain, then hands off seamlessly at OPEN to the standing loop.
  fx.shape(rammedClayKnoll, {
    name: 'mound',
    loop: false,
    dur: OPEN,
    pos: [0, moundCenterY],
    size: [moundQuadX, moundQuadY],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: flat ? 0 : 0.25,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { ...knollParams, tamps: 0, progress: ramp(0.18, 1, ease.outCubic) },
    close: { size: closeMoundSize },
  });
  fx.shape(rammedClayKnoll, {
    name: 'mound',
    at: OPEN,
    dur: PERIOD,
    pos: [0, moundCenterY],
    size: [moundQuadX, moundQuadY],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: flat ? 0 : 0.25,
    p: { ...knollParams, progress: 1 },
    close: { size: closeMoundSize },
  });

  // ---- 2. Heavy hand tamper (part: 'tamper')
  // Sized proportionally to the mound crown so it reads crisply on both small berms and tall bastions.
  const tamperHalfW = Math.min(0.64, Math.max(0.32, halfCrown * 0.62));
  const tamperHalfH = Math.min(0.66, Math.max(0.4, 0.34 + H * 0.14));
  // Resting y places the shoe sole (uv.y = -0.78) flush on the top clay course at y = H.
  const tamperRestY = H + tamperHalfH * 0.78 - 0.02;

  fx.shape(clayTamper, {
    name: 'tamper',
    loop: false,
    dur: OPEN,
    pos: (u) => [0, tamperRestY + lift * (0.95 - 0.71 * ease.outCubic(u))],
    size: [
      (u) => tamperHalfW * (0.45 + 0.55 * ease.outBack(u)),
      (u) => tamperHalfH * (0.45 + 0.55 * ease.outBack(u)),
    ],
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: flat ? 0 : 0.35,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { strike: 0, solid: flat ? 1 : 0 },
    close: { size: closeTamperSize },
  });
  fx.shape(clayTamper, {
    name: 'tamper',
    at: OPEN,
    dur: PERIOD,
    pos: (u) => {
      if (calm) return [0, tamperRestY + lift * (0.35 + 0.12 * Math.sin(u * TAU))];
      const cyc = (u * tamps) % 1;
      return [0, tamperRestY + lift * tamperLiftAt(cyc)];
    },
    size: [tamperHalfW, tamperHalfH],
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: flat ? 0 : 0.35,
    p: {
      strike: (u) => (calm ? 0.15 : strikeAt((u * tamps) % 1)),
      solid: flat ? 1 : 0,
    },
    close: { size: closeTamperSize },
  });

  // ---- 3. Compaction shockwaves & ground-plane perspective ellipses (part: 'shockwave')
  // Drawn as shallow perspective ellipses hugging the plain footing (y = 0) and the flat refuge crown (y = H)
  // so they sit naturally on the ground plane in side elevation without hanging below the mound.
  const baseRingR = halfBase * (1.12 + 0.12 * settle);
  const crownRingR = halfCrown * (1.28 + 0.18 * settle);
  const flatAspect = 0.27;
  const ringThick = (0.095 + 0.045 * settle) * Math.sqrt(chunk);

  if (flat) {
    fx.shape(solidRing, {
      name: 'shockwave',
      loop: false,
      dur: 0.30,
      pos: [0, 0.0],
      size: [baseRingR, baseRingR * flatAspect],
      color: 'accent',
      color2: 'core',
      color3: 'secondary',
      glow: 0,
      p: { radius: ramp(0.4, 0.92, ease.outCubic), width: keys([0, ringThick * 1.3], [0.68, ringThick * 0.65], [0.9, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'shockwave',
      loop: false,
      dur: 0.34,
      pos: [0, 0.0],
      size: [baseRingR * ROOM, baseRingR * flatAspect * ROOM],
      color: 'accent',
      color2: 'core',
      color3: 'secondary',
      glow: 0.85,
      alpha: keys([0, 0], [0.18, 0.85], [1, 0]),
      p: { radius: ramp(0.35 / ROOM, 0.92 / ROOM, ease.outCubic), width: ramp(ringThick / ROOM, 0.03 / ROOM), bloom: 0.8 },
    });
  }

  // Rhythmic crown & base compaction rings firing on every tamper blow inside the 2 s sustained cycle.
  // In calm (reduced motion), a single gentle settling ring breathes once per period instead of rapid impacts.
  const blowStep = calm ? PERIOD : PERIOD / tamps;
  const ringDur = Math.min(0.42, blowStep * 0.45);
  const impactOffset = calm ? 0.25 : IMPACT * blowStep;
  const ringClose = { size: keys([0, 1], [0.3, 0]) };

  if (flat) {
    fx.shape(solidRing, {
      name: 'shockwave',
      at: OPEN + impactOffset,
      dur: blowStep,
      pos: [0, H - 0.01],
      size: [crownRingR, crownRingR * flatAspect],
      color: 'accent',
      color2: 'core',
      color3: 'secondary',
      glow: 0,
      p: {
        radius: (u) => 0.28 + 0.67 * ease.outCubic(Math.min(1, (u * blowStep) / ringDur)),
        width: (u) => {
          const p = (u * blowStep) / ringDur;
          return p >= 0.88 ? 0 : ringThick * (1.35 - 0.85 * ease.out(p / 0.88));
        },
      },
      close: ringClose,
    });
    // Footing compaction ripple at y = 0 as each tamp blow seats the lower clay courses into the plain.
    fx.shape(solidRing, {
      name: 'shockwave',
      at: OPEN + impactOffset + 0.04,
      dur: blowStep,
      pos: [0, 0.0],
      size: [baseRingR, baseRingR * flatAspect],
      color: 'secondary',
      color2: 'accent',
      color3: 'core',
      glow: 0,
      p: {
        radius: (u) => 0.68 + 0.27 * ease.outCubic(Math.min(1, (u * blowStep) / ringDur)),
        width: (u) => {
          const p = (u * blowStep) / ringDur;
          return p >= 0.88 ? 0 : ringThick * (1.05 - 0.6 * ease.out(p / 0.88));
        },
      },
      close: ringClose,
    });
  } else {
    fx.shape(ring, {
      name: 'shockwave',
      at: OPEN + impactOffset,
      dur: blowStep,
      pos: [0, H - 0.01],
      size: [crownRingR * ROOM, crownRingR * flatAspect * ROOM],
      color: 'accent',
      color2: 'core',
      color3: 'secondary',
      glow: 0.9,
      alpha: (u) => {
        const p = (u * blowStep) / ringDur;
        return p >= 1 ? 0 : (calm ? 0.35 : 0.6 + 0.35 * settle) * (1 - ease.out(p));
      },
      p: {
        radius: (u) => (0.24 + 0.7 * ease.outCubic(Math.min(1, (u * blowStep) / ringDur))) / ROOM,
        width: (u) => (ringThick * (1.25 - 0.75 * Math.min(1, (u * blowStep) / ringDur))) / ROOM,
        bloom: 0.85,
      },
      close: ringClose,
    });
    fx.shape(ring, {
      name: 'shockwave',
      at: OPEN + impactOffset + 0.04,
      dur: blowStep,
      pos: [0, 0.0],
      size: [baseRingR * ROOM, baseRingR * flatAspect * ROOM],
      color: 'secondary',
      color2: 'accent',
      color3: 'core',
      glow: 0.65,
      alpha: (u) => {
        const p = (u * blowStep) / ringDur;
        return p >= 1 ? 0 : (calm ? 0.32 : 0.62) * (1 - ease.out(p));
      },
      p: {
        radius: (u) => (0.68 + 0.28 * ease.outCubic(Math.min(1, (u * blowStep) / ringDur))) / ROOM,
        width: (u) => (ringThick * (0.95 - 0.55 * Math.min(1, (u * blowStep) / ringDur))) / ROOM,
        bloom: 0.7,
      },
      close: ringClose,
    });
    // Soft warm strike glow on the clay crown at each blow.
    fx.shape(glow, {
      name: 'shockwave',
      at: OPEN + impactOffset,
      dur: blowStep,
      pos: [0, H + 0.04],
      size: [halfCrown * 1.2, 0.4 + 0.14 * settle],
      color: 'accent',
      color2: 'core',
      glow: 0.9,
      alpha: (u) => {
        const p = (u * blowStep) / Math.min(0.24, blowStep * 0.3);
        return p >= 1 ? 0 : (calm ? 0.24 : 0.52) * bump(0.2)(p);
      },
      p: { power: 1.7 },
      close: { alpha: fall(0, ease.out) },
    });
  }

  // Final settling compaction ring when stop() is called (finishes well before release ends).
  if (flat) {
    fx.shape(solidRing, {
      name: 'shockwave',
      when: 'stop',
      dur: 0.26,
      pos: [0, 0.0],
      size: [baseRingR * 1.05, baseRingR * flatAspect * 1.05],
      color: 'accent',
      color2: 'core',
      color3: 'secondary',
      glow: 0,
      p: { radius: ramp(0.45, 0.94, ease.outCubic), width: keys([0, ringThick * 1.25], [0.68, ringThick * 0.6], [0.88, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'shockwave',
      when: 'stop',
      dur: 0.30,
      pos: [0, 0.0],
      size: [baseRingR * 1.05 * ROOM, baseRingR * flatAspect * 1.05 * ROOM],
      color: 'accent',
      color2: 'core',
      color3: 'secondary',
      glow: 0.8,
      alpha: keys([0, 0.82], [0.25, 0.65], [1, 0]),
      p: { radius: ramp(0.45 / ROOM, 0.94 / ROOM, ease.outCubic), width: ramp(ringThick / ROOM, 0.025 / ROOM), bloom: 0.75 },
    });
  }
  fx.light({
    name: 'shockwave',
    at: OPEN,
    dur: PERIOD,
    pos: [0, H + 0.2],
    color: 'accent',
    intensity: (u) => (calm ? 0.35 : 0.25 + 0.65 * strikeAt((u * tamps) % 1) * settle),
    radius: W * 1.6 + 1,
    close: { alpha: fall(0, ease.out) },
  });

  // ---- 4. Dust puffs rising from under the tamper shoe at each blow (part: 'dustPuffs')
  // Uses primary/secondary/accent/core only (no dark/light) so every recolour reaches all dust clouds cleanly.
  if (dust > 0) {
    const dustScale = 0.72 + 0.45 * dust;
    const puffLife = Math.min(0.66, blowStep * 0.82);
    const puffCount = Math.max(4, Math.round((5 + 6 * dust) * k));
    const dustSizeOver = pix ? keys([0, 0.45], [0.25, 1], [0.75, 0.75], [1, 0]) : keys([0, 0.45], [0.3, 1.15], [1, 0.3]);
    const dustAlphaOver = pix ? undefined : fade(0.08, 0.55);

    // Left and right lateral dust puffs ejected from under the tamper shoe on each blow, curling upward buoyantly.
    for (const side of [-1, 1] as const) {
      fx.sprites({
        name: 'dustPuffs',
        at: OPEN + impactOffset,
        dur: blowStep,
        sprite: 'puff',
        count: Math.max(2, Math.round(puffCount * 0.5)),
        emit: 0.05,
        life: [puffLife * 0.65, puffLife],
        from: { shape: 'box', w: halfCrown * 0.6, h: 0.16, at: [side * halfCrown * 0.52, H + 0.03] },
        dir: side > 0 ? 0.35 : Math.PI - 0.35,
        spread: 0.62,
        speed: [0.85 * dustScale, 1.75 * dustScale],
        drag: 3.0,
        gravity: -1.1 * (0.7 + 0.3 * dust),
        size: [0.15 * dustScale, 0.25 * dustScale],
        sizeOver: dustSizeOver,
        alphaOver: dustAlphaOver,
        spin: [-1.8, 1.8],
        wobble: { amp: 0.09, freq: 1.4 },
        color: ['core', 'accent', 'secondary'],
        glow: flat ? 0 : 0.28,
        close: shrinkParticle,
      });
    }

    // Fine sunlit dust motes drifting buoyantly above the crown across the sustained loop.
    fx.sprites({
      name: 'dustPuffs',
      at: OPEN,
      sprite: 'mote',
      rate: (5 + 6 * dust) * fx.intensity,
      life: [0.55, 1],
      from: { shape: 'box', w: halfCrown * 2.0, h: 0.26, at: [0, H + 0.1] },
      dir: Math.PI / 2,
      spread: 0.65,
      speed: [0.28, 0.7],
      drag: 1.1,
      gravity: -0.9,
      size: [0.06 * (0.8 + 0.2 * dust), 0.105 * (0.8 + 0.2 * dust)],
      sizeOver: pix ? keys([0, 0.35], [0.2, 1], [0.75, 0.7], [1, 0]) : bump(0.3),
      alphaOver: pix ? undefined : fade(0.12, 0.45),
      wobble: { amp: 0.09, freq: 1.2 },
      color: ['core', 'accent'],
      glow: flat ? 0 : 0.55,
      close: shrinkParticle,
    });

    // Opening base dust puff as the first clay layer seats onto the plain.
    fx.sprites({
      name: 'dustPuffs',
      loop: false,
      at: 0.06,
      sprite: 'puff',
      count: Math.max(4, Math.round(8 * dust * k)),
      emit: 0.08,
      life: [0.28, 0.46],
      from: { shape: 'box', w: W * 0.85, h: 0.14, at: [0, 0.06] },
      dir: Math.PI / 2,
      spread: 1.5,
      speed: [0.65, 1.45],
      drag: 3.0,
      gravity: -0.8,
      size: [0.14 * dustScale, 0.23 * dustScale],
      sizeOver: dustSizeOver,
      alphaOver: dustAlphaOver,
      color: ['core', 'primary', 'secondary'],
      glow: flat ? 0 : 0.22,
    });

    // Final settling dust puff when stop() is called.
    fx.sprites({
      name: 'dustPuffs',
      when: 'stop',
      sprite: 'puff',
      count: Math.max(4, Math.round(8 * dust * k)),
      emit: 0.05,
      life: [0.20, 0.32],
      from: { shape: 'box', w: W * 0.8, h: 0.16, at: [0, 0.12] },
      dir: Math.PI / 2,
      spread: 1.6,
      speed: [0.7, 1.5],
      drag: 3.2,
      gravity: -0.85,
      size: [0.13 * dustScale, 0.22 * dustScale],
      sizeOver: keys([0, 0.5], [0.3, 1], [0.75, 0.65], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.5),
      color: ['core', 'accent', 'secondary'],
      glow: flat ? 0 : 0.22,
    });
  }

  // ---- 5. Damp clay clods & gravel crumbs kicked off the crown on each blow (part: 'clayClods')
  // Real positive gravity so clods arc outward and fall down the mound flanks (and respond to gravity: 0 & floor).
  if (clods > 0) {
    const clodLife = Math.min(0.48, blowStep * 0.65);
    const clodSize = pix ? [0.075, 0.12] as const : [0.09, 0.145] as const;
    const clodSizeOver = keys([0, 0.72], [0.18, 1], [0.76, 0.85], [1, 0]);
    const clodAlphaOver = pix ? undefined : fade(0.05, 0.25);

    for (const side of [-1, 1] as const) {
      fx.sprites({
        name: 'clayClods',
        at: OPEN + impactOffset,
        dur: blowStep,
        sprite: 'shard',
        count: Math.max(1, Math.round(clods * 0.5 * k)),
        emit: 0.04,
        life: [clodLife * 0.65, clodLife],
        from: { shape: 'box', w: halfCrown * 0.65, h: 0.14, at: [side * halfCrown * 0.54, H + 0.04] },
        dir: side > 0 ? 0.92 : Math.PI - 0.92,
        spread: 0.58,
        speed: [1.35 + 0.35 * settle, 2.4 + 0.55 * settle],
        drag: 0.8,
        gravity: 7.2,
        size: clodSize,
        aspect: pix ? [1, 1.35] : [1.1, 1.75],
        rot: pix ? 0 : [0, TAU],
        spin: calm || pix ? 0 : [-8, 8],
        sizeOver: clodSizeOver,
        alphaOver: clodAlphaOver,
        color: ['primary', 'secondary'],
        glow: flat ? 0 : 0.18,
        close: shrinkParticle,
      });
    }

    // Final tumbling crumbs on stop() as the knoll settles.
    fx.sprites({
      name: 'clayClods',
      when: 'stop',
      sprite: 'shard',
      count: Math.max(2, Math.round(clods * 0.65 * k)),
      emit: 0.04,
      life: [0.20, 0.30],
      from: { shape: 'box', w: halfBase * 1.4, h: 0.22, at: [0, H * 0.45] },
      dir: Math.PI / 2,
      spread: 1.5,
      speed: [1.1, 2.1],
      drag: 0.9,
      gravity: 6.8,
      size: clodSize,
      aspect: pix ? [1, 1.35] : [1.1, 1.7],
      rot: pix ? 0 : [0, TAU],
      spin: calm || pix ? 0 : [-7, 7],
      sizeOver: clodSizeOver,
      alphaOver: clodAlphaOver,
      color: ['primary', 'secondary'],
      glow: flat ? 0 : 0.18,
    });
  }

  // ---- Audio and camera feel
  fx.sound('heavy', { volume: 0.72, pitch: 0.85 });
  fx.sound('heavy', { when: 'stop', volume: 0.62, pitch: 0.78 });
  fx.sound('whoosh', { when: 'stop', at: 0.05, volume: 0.38, pitch: 0.85 });
  if (!calm) {
    fx.feel({ shake: 0.08 * settle, zoom: 0.012 });
    fx.feel({ when: 'stop', shake: 0.07 });
  }
}

export default defineEffect({
  id: 'earth.cyclone-shelter-mounds-raised',
  title: 'Rammed Clay Knoll Courses',
  category: 'earth',
  kind: 'debris',
  objects: ['mound', 'tamper'],
  source: 'cyclone-shelter-mounds-raised/rammed-clay-knoll-courses',
  use: 'An earthen cyclone shelter mound is built up and tamped course by course on the plain. Place at ground level where the refuge knoll rises and stop when construction finishes.',
  find: {
    en: [
      'rammed clay',
      'knoll courses',
      'shelter mound',
      'earthwork',
      'tamper',
      'clay mound',
      'cyclone shelter',
      'earth fortify',
      'earthen berm',
      'compacted earth',
    ],
    zh: ['夯土', '土丘', '避风土墩', '夯实粘土', '筑丘', '防风堤', '土石工事'],
  },
  events: ['buff.defense', 'world.quake'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 2.2,
  center: [0, 1.15],
  extentMax: 4.0,
  params: {
    courseHeight: {
      default: 0.33,
      min: 0.2,
      max: 0.42,
      about: 'Height of each compacted clay course in units; taller courses raise a higher shelter mound.',
    },
    courseCount: {
      default: 4,
      min: 2,
      max: 6,
      about: 'Number of stacked rammed-clay courses forming the refuge knoll; rounded to a whole number.',
    },
    moundWidth: {
      default: 2.5,
      min: 1.3,
      max: 3.2,
      about: 'Base width of the raised clay knoll across the plain, in units.',
    },
    tampRate: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Tamper blows per 2 s cycle; rounded to a whole number so the sustained loop stays seamless.',
    },
    dustPuff: {
      default: 1,
      min: 0,
      max: 2,
      about: 'Size and volume of the dust puffs rising from the crown at each blow; 0 for none.',
    },
    clodCount: {
      default: 10,
      min: 0,
      max: 22,
      about: 'Damp clay clods and crumbs kicked off the crown on each tamper blow; 0 for none.',
    },
    tampLift: {
      default: 0.72,
      min: 0.35,
      max: 1.2,
      about: 'Height the tamper lifts above the mound crown before dropping onto the fresh course, in units.',
    },
    settleDepth: {
      default: 1,
      min: 0.25,
      max: 2,
      about: 'Strength of the course compression squash and ground compaction ring on each blow.',
    },
  },
  variants: {
    monsoonClay: {
      about: 'Heavy rain-darkened coastal clay raised in six tall courses with brisk blows and thick clod spray.',
      colors: ['#a85834', '#5c2c1a', '#f2bc5a', '#fff0c4'],
      params: { courseCount: 6, courseHeight: 0.38, moundWidth: 2.8, tampRate: 3, clodCount: 18, settleDepth: 1.65 },
    },
    limestoneChalk: {
      about: 'Warm coastal lime-sandstone courses throwing billowing pale dust clouds with rapid light strokes.',
      colors: ['#b89f6d', '#6b5e45', '#42b8a8', '#ffffff'],
      params: { courseCount: 4, courseHeight: 0.28, tampRate: 4, dustPuff: 1.9, clodCount: 5, tampLift: 0.52 },
    },
    lowBerm: {
      about: 'A low, wide two-course flood berm tamped slowly without flying clods, for an early earthwork stage.',
      colors: ['#c97b3e', '#78421e', '#e8b648'],
      params: { courseCount: 2, courseHeight: 0.24, moundWidth: 2.9, tampRate: 1, dustPuff: 0.7, clodCount: 0 },
      parts: { clayClods: { off: true } },
      scale: 0.9,
      volume: 0.7,
    },
    bastion: {
      about: 'A fortified red-ochre refuge bastion struck with towering heavy blows and broad ground compaction waves.',
      colors: ['#d64c2c', '#7a1f16', '#ffb62e'],
      params: { courseCount: 5, courseHeight: 0.4, moundWidth: 3.0, tampLift: 1.15, settleDepth: 1.85, dustPuff: 1.5, clodCount: 16 },
      shake: 1.6,
      pitch: 0.75,
    },
    quietSettle: {
      about: 'A compact, dust-free shelter mound settling softly without the tamper or camera shake, for background construction.',
      colors: ['#9e7a52', '#59422e', '#d6b27c'],
      params: { courseCount: 3, courseHeight: 0.26, moundWidth: 1.7, tampRate: 1, dustPuff: 0, clodCount: 0, settleDepth: 0.55 },
      parts: { tamper: { off: true }, dustPuffs: { off: true }, clayClods: { off: true } },
      shake: 0,
      volume: 0.4,
    },
    slowWhiteMound: {
      about: 'A broad white mound rises slowly from the ground in softly shaded layers.',
      colors: ['#ffffff', '#bfccd9', '#edf4fb', '#ffffff'],
      speed: 0.1,
      glow: 0.15,
      params: { courseCount: 5, courseHeight: 0.23, moundWidth: 3, tampRate: 1, dustPuff: 0, clodCount: 0, settleDepth: 0.25 },
      parts: { tamper: { off: true }, shockwave: { off: true } },
      shake: 0,
      volume: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
