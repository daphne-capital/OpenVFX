import { defineEffect, ease, fade, keys, lerp, pulse, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { fabricFloorShadow, fabricFloorSheet } from '../../shapes/shadow-fabric-wave-floor.ts';

type Param = 'width' | 'depth' | 'waveCount' | 'waveHeight' | 'waveSpeed' | 'sheen' | 'threads';

/** Two-second loop: an exact whole number of drawings at both 15 fps (toon) and 12 fps (pixel). */
const PERIOD = 2;
/** Opening unfold duration in seconds; standing looping layers begin seamlessly here. */
const OPEN = 0.35;
/** Clean settle release duration in seconds after stop(). */
const RELEASE = 0.6;

/** Flat-theme shrink curve over release (0 at stop, 1 at end), cutting cleanly well before release ends. */
function flatClose(finish = 0.52): (e: number) => number {
  return (e) => {
    const k = Math.max(0, 1 - ease.in(Math.min(1, e / finish)));
    return k < 0.38 ? 0 : k;
  };
}

/** Shared builder for full and reduced-motion (`calm`) plays. */
function make(fx: Fx<Param>, calm: boolean): void {
  const { width, depth, waveCount, sheen, threads } = fx.p;
  const waveHeight = calm ? fx.p.waveHeight * 0.55 : fx.p.waveHeight;
  const waveCycles = calm ? 1 : Math.max(1, Math.round(fx.p.waveSpeed));

  const n = fx.intensity;
  const k = Math.sqrt(n);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const onLight = fx.look.backdrop === 'light';
  const basePhase = fx.rand.next();

  const halfW = width * 0.5 * Math.sqrt(0.75 + 0.25 * n);
  const halfD = depth * 0.5 * Math.sqrt(0.75 + 0.25 * n);
  const ampScale = Math.min(waveHeight, 1.55);

  const flatEnd = flatClose(0.52);
  const shapeClose = flat
    ? { size: flatEnd }
    : { size: keys([0, 1], [0.62, 0.86]), alpha: keys([0, 1], [0.36, 0.32], [0.64, 0]) };
  const ribbonClose = flat
    ? { size: flatEnd, alpha: (e: number): number => (flatEnd(e) > 0 ? 1 : 0) }
    : shapeClose;

  const openGrow = (u: number): number => 0.35 + 0.65 * ease.outCubic(u);
  const openAlpha = (u: number): number => (u < 1 ? (flat ? 1 : 0.2 + 0.8 * ease.out(u)) : 0);

  const hotFor = (part: string, fallback: Role): Role =>
    fx.recoloured(part, true) || onLight ? fallback : 'core';

  // ---- 1. Grounded floor contact shadow (`floorShadow`): undulating shadow cast underneath the waving cloth.
  const shadowRecol = fx.recoloured('floorShadow') ? 1 : 0;
  const shadowParams = {
    waves: waveCount,
    amp: waveHeight,
    speed: waveCycles,
    recol: shadowRecol,
    solid: flat ? 1 : 0,
    phase: basePhase,
  };
  const shadowW = halfW * 1.04;
  const shadowD = halfD * 1.04;

  fx.shape(fabricFloorShadow, {
    name: 'floorShadow',
    space: 'ground',
    loop: false,
    dur: OPEN,
    pos: [0.05, -0.09],
    size: [(u) => shadowW * openGrow(u), (u) => shadowD * openGrow(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: (u) => (u < 1 ? (flat ? 1 : 0.68 * ease.out(u)) : 0),
    glow: 0,
    p: { ...shadowParams, speed: 0 },
  });
  fx.shape(fabricFloorShadow, {
    name: 'floorShadow',
    space: 'ground',
    at: OPEN,
    pos: [0.05, -0.09],
    size: [shadowW, shadowD],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? 1 : 0.72,
    glow: 0,
    p: shadowParams,
    close: shapeClose,
  });

  // ---- 2. Main draped black fabric sheet (`clothSheet`): obsidian velvet troughs, charcoal flanks and satin crests.
  const clothRecol = fx.recoloured('clothSheet') ? 1 : 0;
  const clothParams = {
    waves: waveCount,
    amp: waveHeight,
    speed: waveCycles,
    sheen,
    recol: clothRecol,
    solid: flat ? 1 : 0,
    phase: basePhase,
  };

  fx.shape(fabricFloorSheet, {
    name: 'clothSheet',
    space: 'ground',
    loop: false,
    dur: OPEN,
    pos: [0, 0],
    size: [(u) => halfW * openGrow(u), (u) => halfD * openGrow(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: openAlpha,
    glow: soft ? 0.16 * Math.min(1.25, 0.65 + 0.35 * sheen) : 0,
    p: { ...clothParams, speed: 0 },
  });
  fx.shape(fabricFloorSheet, {
    name: 'clothSheet',
    space: 'ground',
    at: OPEN,
    pos: [0, 0],
    size: [halfW, halfD],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: 1,
    glow: soft ? 0.16 * Math.min(1.25, 0.65 + 0.35 * sheen) : 0,
    p: clothParams,
    close: shapeClose,
  });

  // Subtle ambient ground sheen light linked to the clothSheet part.
  const breathe = pulse(1);
  fx.light({
    name: 'clothSheet',
    loop: false,
    dur: OPEN,
    pos: [0, 0],
    color: 'primary',
    intensity: (u) => (u < 1 ? 0.4 * ease.out(u) : 0),
    radius: Math.max(halfW, halfD) * 1.35,
  });
  fx.light({
    name: 'clothSheet',
    at: OPEN,
    pos: [0, 0],
    color: 'primary',
    intensity: (u) => (0.4 + 0.18 * sheen * breathe(u)) * k,
    radius: Math.max(halfW, halfD) * 1.35,
    close: { alpha: keys([0, 1], [0.6, 0]) },
  });

  // ---- 3. Synchronized satin wave-crest sheen ribbons (`waveCrests`): track the exact travelling ridge peaks
  // of `fabricFloorSheet` (where `uv.x * waveCount * PI - ph + crossCurve * 2.2 = PI/2 + 2*PI*m`), fading to 0 width
  // cleanly at the left and right edges of the cloth so wrapping is 100% seamless.
  const crestSlots = Math.min(4, Math.max(2, Math.ceil(waveCount * 0.55) + 1));
  const crestBaseW = (flat ? 0.058 : 0.092) * (0.5 + 0.5 * sheen) * Math.min(1.3, 0.72 + 0.28 * waveHeight);
  const crestColor: Role | readonly Role[] = flat
    ? 'accent'
    : ['primary', 'accent', hotFor('waveCrests', 'accent')];
  const crestSpanUvX = 0.74;
  const crestSpanUvY = 0.58;
  // Total uv.x window a crest traverses before wrapping to the next slot: exact integer wavelength spacing.
  const wavelengthUv = 2 / waveCount;
  const windowUv = crestSlots * wavelengthUv;

  for (let b = 0; b < crestSlots; b += 1) {
    const crestUvXAt = (u: number, standing: boolean): number => {
      const ph = standing ? u * TAU * waveCycles + basePhase * TAU : basePhase * TAU;
      // Align dead-centre with the key-lit rising specular wave slope (ang = 0.22 * PI + 2*PI*m).
      const raw = ((ph / Math.PI + 0.22) / waveCount + b * wavelengthUv) % windowUv;
      const wrapped = raw < 0 ? raw + windowUv : raw;
      return wrapped - windowUv * 0.5;
    };

    const crestPath = (standing: boolean) => (s: number, u: number): Vec2 => {
      const ph = standing ? u * TAU * waveCycles + basePhase * TAU : basePhase * TAU;
      const uScale = standing ? 1 : openGrow(u);
      const yUv = lerp(-crestSpanUvY, crestSpanUvY, s);
      const crossCurve = 0.24 * Math.sin(yUv * 2.8 + basePhase * TAU) + 0.16 * yUv * yUv;
      // Solve exact specular ridge curve xUv(yUv) matching the GLSL wave slope + billowX shift.
      const xUvCenter = crestUvXAt(u, standing);
      const billowX = (0.048 * Math.sin(yUv * 3.8 + ph) + 0.015) * ampScale;
      const xUv = xUvCenter - (crossCurve * 2.2) / (waveCount * Math.PI) + billowX;
      const clampedX = Math.max(-crestSpanUvX, Math.min(crestSpanUvX, xUv));
      const liftY = (0.046 + 0.024 * Math.sin(clampedX * 4.8 - ph)) * ampScale;
      return [clampedX * halfW * uScale, (yUv + liftY) * halfD * uScale];
    };

    const crestWidth = (standing: boolean) => (u: number): number => {
      if (!standing && u >= 1) return 0;
      const xUvCenter = crestUvXAt(u, standing);
      const norm = (xUvCenter + crestSpanUvX) / (2 * crestSpanUvX);
      if (norm <= 0.04 || norm >= 0.96) return 0;
      const env = Math.sin(norm * Math.PI);
      const w = crestBaseW * Math.pow(env, 0.75) * (standing ? 1 : ease.out(u));
      return flat && w < crestBaseW * 0.26 ? 0 : w;
    };

    fx.ribbon({
      name: 'waveCrests',
      space: 'ground',
      loop: false,
      dur: OPEN,
      path: crestPath(false),
      width: crestWidth(false),
      taper: (s) => Math.sin(s * Math.PI),
      color: crestColor,
      alpha: flat ? 1 : (u) => (u < 1 ? 0.64 * ease.out(u) : 0),
      glow: soft ? 0.52 * Math.min(1.25, 0.65 + 0.35 * sheen) : 0,
      segments: 16,
    });
    fx.ribbon({
      name: 'waveCrests',
      space: 'ground',
      at: OPEN,
      path: crestPath(true),
      width: crestWidth(true),
      taper: (s) => Math.sin(s * Math.PI),
      color: crestColor,
      alpha: flat ? 1 : 0.64,
      glow: soft ? 0.52 * Math.min(1.25, 0.65 + 0.35 * sheen) : 0,
      segments: 16,
      close: ribbonClose,
    });
  }

  // ---- 4. Rippling top & bottom cloth hem borders (`hemRipple`): sleek undulating selvedge trim hugging both hems.
  const hemW = (flat ? 0.056 : 0.074) * (0.68 + 0.32 * sheen);
  const hemColor: Role | readonly Role[] = flat ? 'primary' : ['secondary', 'primary', 'accent'];

  for (const side of [-1, 1] as const) {
    const hemPath = (standing: boolean) => (s: number, u: number): Vec2 => {
      const ph = standing ? u * TAU * waveCycles + basePhase * TAU : basePhase * TAU;
      const uScale = standing ? 1 : openGrow(u);
      const xBaseUv = lerp(-0.72, 0.72, s);
      const yBaseUv = side * 0.67;
      const crossCurve = 0.24 * Math.sin(yBaseUv * 2.8 + basePhase * TAU) + 0.16 * yBaseUv * yBaseUv;
      const ang = xBaseUv * waveCount * Math.PI - ph + crossCurve * 2.2;
      const ang2 = xBaseUv * waveCount * 2.0 * Math.PI - ph * 2.0 + yBaseUv * 2.8 + basePhase * TAU;
      const h = 0.74 * Math.sin(ang) + 0.26 * Math.sin(ang2);
      const billowX = (0.048 * Math.sin(yBaseUv * 3.8 + ph) + 0.024 * h) * ampScale;
      const liftY = (0.068 * h + 0.024 * Math.sin(xBaseUv * 4.8 - ph)) * ampScale;
      return [(xBaseUv + billowX) * halfW * uScale, (yBaseUv + liftY) * halfD * uScale];
    };

    fx.ribbon({
      name: 'hemRipple',
      space: 'ground',
      loop: false,
      dur: OPEN,
      path: hemPath(false),
      width: (u) => (u < 1 ? hemW * ease.out(u) : 0),
      taper: (s) => Math.pow(Math.sin(s * Math.PI), 0.4),
      color: hemColor,
      alpha: flat ? 1 : (u) => (u < 1 ? 0.68 * ease.out(u) : 0),
      glow: soft ? 0.36 : 0,
      segments: 22,
    });
    fx.ribbon({
      name: 'hemRipple',
      space: 'ground',
      at: OPEN,
      path: hemPath(true),
      width: hemW,
      taper: (s) => Math.pow(Math.sin(s * Math.PI), 0.4),
      color: hemColor,
      alpha: flat ? 1 : 0.7,
      glow: soft ? 0.36 : 0,
      segments: 22,
      close: ribbonClose,
    });
  }

  // ---- 5. Drifting silk thread glints & velvet dust (`fabricThreads`): lifted off passing waves, settling under gravity.
  // Longest life is 1.0 s (exact divisor of PERIOD = 2 s) so the particle stream loops seamlessly.
  if (threads >= 1) {
    const moteHot = hotFor('fabricThreads', 'accent');
    const threadMoteColor: Role | readonly Role[] = flat ? 'accent' : [moteHot, 'primary', 'secondary'];
    const threadSparkColor: Role | readonly Role[] = flat ? 'primary' : ['accent', 'primary', 'secondary'];
    const moteSize: readonly [number, number] = pixel ? [0.048, 0.07] : flat ? [0.052, 0.082] : [0.064, 0.105];
    const sparkSize: readonly [number, number] = pixel ? [0.046, 0.066] : [0.05, 0.078];
    const sizeOver = flat
      ? keys([0, 0.55], [0.22, 1], [0.72, 0.84], [0.80, 0.62], [0.805, 0])
      : keys([0, 0.25], [0.22, 1], [0.78, 0.85], [1, 0.18]);
    const alphaOver = flat ? fade(0, 0) : fade(0.18, 0.36);
    const spriteClose = { size: keys([0, 1], [0.28, 0]) };

    const moteRate = threads * 0.65 * n;
    const sparkRate = threads * 0.35 * n;

    fx.sprites({
      name: 'fabricThreads',
      sprite: 'mote',
      rate: moteRate,
      life: [0.55, 1.0],
      from: { shape: 'box', w: halfW * 1.45, h: halfD * 1.1, at: [0, 0] },
      dir: 0.42,
      spread: 1.4,
      speed: calm ? [0.2, 0.45] : [0.45, 0.95],
      drag: 1.4,
      gravity: 1.15,
      size: moteSize,
      sizeOver,
      alphaOver,
      wobble: calm ? undefined : { amp: 0.055 * ampScale, freq: 1.4 },
      color: threadMoteColor,
      glow: soft ? 0.68 : 0,
      close: spriteClose,
    });

    fx.sprites({
      name: 'fabricThreads',
      sprite: 'spark',
      rate: sparkRate,
      life: [0.45, 1.0],
      from: { shape: 'box', w: halfW * 1.35, h: halfD * 0.95, at: [0, 0] },
      dir: 0.26,
      spread: 1.1,
      speed: calm ? [0.25, 0.52] : [0.62, 1.28],
      drag: 1.65,
      gravity: 1.45,
      size: sparkSize,
      aspect: [1.8, 2.9],
      sizeOver,
      alphaOver,
      color: threadSparkColor,
      glow: soft ? 0.74 : 0,
      close: spriteClose,
    });

    // Brief calm settle dispersal when stop() is called — finishes cleanly before 0.34 s into the 0.6 s release.
    fx.sprites({
      name: 'fabricThreads',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(3, Math.round(threads * 0.45)) * n,
      emit: 0.08,
      life: [0.16, 0.24],
      from: { shape: 'box', w: halfW * 1.25, h: halfD * 0.9, at: [0, 0] },
      dir: 0.3,
      spread: 1.6,
      speed: calm ? [0.3, 0.6] : [0.5, 1.05],
      drag: 1.5,
      gravity: 1.35,
      size: moteSize,
      sizeOver: flat ? keys([0, 0.65], [0.24, 1], [0.7, 0.62], [0.705, 0]) : keys([0, 0.4], [0.22, 1], [1, 0]),
      alphaOver: flat ? fade(0, 0) : fade(0.1, 0.4),
      color: threadMoteColor,
      glow: soft ? 0.7 : 0,
    });
  }

  // ---- 6. Fabric unfold, continuous cloth rustle, and settle sweep sounds.
  fx.sound('whoosh', { loop: false, at: 0, volume: 0.42, pitch: 0.72 });
  fx.sound('rain', { loop: true, volume: 0.24, pitch: 0.54 });
  fx.sound('sweep', { when: 'stop', volume: 0.38, pitch: 0.68 });
}

export default defineEffect({
  id: 'shadow.fabric-wave-floor',
  title: 'Black Fabric Floor Wave',
  category: 'shadow',
  kind: 'deform',
  objects: ['clothSheet'],
  use: 'A draped black fabric sheet ripples across the floor in travelling velvet waves with satin crest highlights, fluttering hems and drifting silk motes; place on the ground and stop it when the wave settles.',
  find: {
    en: [
      'black fabric wave floor',
      'fabric wave floor',
      'cloth wave floor',
      'black cloth ripple',
      'velvet floor wave',
      'silk wave ground',
      'rippling carpet',
      'dark drapery floor',
      'waving black sheet',
      'undulating floor cloth',
    ],
    zh: ['黑色布料地面波浪', '黑布波浪地面', '地板布料波动', '黑色绸缎波纹', '暗色帷幕波浪', '丝绸地面起伏'],
  },
  events: ['debuff.curse', 'ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  extent: 2.15,
  // At width 4.8, depth 3.2, waveHeight 1.8 and threads 28 together, all drawn layers stay inside 3.65 units.
  extentMax: 3.65,
  elemental: true,
  params: {
    width: {
      default: 3.6,
      min: 2.0,
      max: 4.8,
      about: 'Length of the draped fabric sheet along the wave travel direction on the floor, in units.',
    },
    depth: {
      default: 2.35,
      min: 1.3,
      max: 3.2,
      about: 'Cross-floor depth of the draped fabric sheet from back hem to front hem, in units.',
    },
    waveCount: {
      default: 3.0,
      min: 1.5,
      max: 5.5,
      about: 'Number of fabric wave folds spanning across the floor sheet at once.',
    },
    waveHeight: {
      default: 1.0,
      min: 0.35,
      max: 1.8,
      about: 'Amplitude of the undulating cloth billows, fold shading contrast and hem ripple.',
    },
    waveSpeed: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Wave cycles rolling across the fabric every 2 s loop; rounded to a whole number for seamless looping.',
    },
    sheen: {
      default: 1.0,
      min: 0.25,
      max: 1.85,
      about: 'Strength of the satin silk specular sheen and highlight ribbons along the dark fabric folds.',
    },
    threads: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Silk dust motes and thread glints lifted off the rippling cloth per second; 0 for none.',
    },
  },
  variants: {
    velvetNight: {
      about: 'Deep indigo-obsidian velvet undulating slowly with broad dramatic folds and subdued cool sheen.',
      colors: ['#5c689e', '#232842', '#b8c4f0'],
      speed: 0.75,
      params: { waveCount: 2.2, waveHeight: 1.35, sheen: 0.65, threads: 6 },
    },
    crimsonSilk: {
      about: 'Rich blood-red satin cloth surging quickly across the floor with luminous scarlet-amber crest sheen.',
      colors: ['#e62e4d', '#541022', '#ffad66'],
      speed: 1.3,
      params: { waveCount: 4.2, waveHeight: 1.45, sheen: 1.65, threads: 22 },
    },
    crimsonTrail: {
      about: 'Quick folds flutter down a long strip of crimson silk with bright red hems.',
      colors: ['#e3123c', '#920225', '#ff5966'],
      glow: 0.1,
      params: { width: 4.8, depth: 1.3, waveCount: 3.8, waveHeight: 1.7, waveSpeed: 3, sheen: 0.54, threads: 0 },
      parts: {
        floorShadow: { off: true },
        waveCrests: { off: true },
        hemRipple: { size: 0.65 },
      },
    },
    darkFabricWake: {
      about: 'A narrow wake of charcoal silk ripples along the ground and fades when stopped.',
      colors: ['#50546a', '#1e2030', '#858ba7'],
      speed: 0.55,
      glow: 0,
      params: { width: 4.8, depth: 1.3, waveCount: 2.45, waveHeight: 1.65, waveSpeed: 2, sheen: 0.4, threads: 0 },
      parts: {
        floorShadow: { off: true },
        hemRipple: { off: true },
        waveCrests: { off: true },
      },
    },
    twoToneStreamer: {
      about: 'Ripples travel along a narrow blue silk streamer edged in gold.',
      colors: ['#176bec', '#153eae', '#ffcd32'],
      speed: 0.9,
      glow: 0,
      params: { width: 4.8, depth: 1.3, waveCount: 2.65, waveHeight: 1.75, waveSpeed: 2, sheen: 0.76, threads: 0 },
      parts: {
        floorShadow: { off: true },
        waveCrests: { off: true },
        hemRipple: { colors: ['#ffcd32', '#ed9215', '#ffe06a'], size: 3 },
      },
    },
    phantomShroud: {
      about: 'Wide spectral teal burial shroud billowing gently without hem borders and shedding ghostly motes.',
      colors: ['#38e0c4', '#16454d', '#c4fff4'],
      speed: 0.7,
      params: { width: 4.2, depth: 2.7, waveCount: 2.0, waveSpeed: 1, threads: 24 },
      parts: { hemRipple: { off: true } },
    },
    goldenTapestry: {
      about: 'Narrow royal gold woven floor runner rippling crisply with bright metallic sheen and no loose threads.',
      colors: ['#f5b83d', '#6e4512', '#fff0a8'],
      params: { width: 4.5, depth: 1.45, waveCount: 4.8, sheen: 1.7, threads: 0 },
      parts: { fabricThreads: { off: true } },
    },
    inkTide: {
      about: 'High-contrast dark slate ink-cloth churning with rapid tight ripples and bold silver-blue crests.',
      colors: ['#637082', '#1d222b', '#d4e2f2'],
      params: { waveSpeed: 4, waveCount: 5.0, waveHeight: 1.65, sheen: 1.35 },
    },
    darkFurSheen: {
      about: 'Deep sable-black velvety fur surface with a soft silver-taupe sheen rippling smoothly across low gentle waves.',
      colors: ['#4f453e', '#14110f', '#ada39a'],
      speed: 0.8,
      glow: 0.2,
      params: { width: 3.0, depth: 2.3, waveCount: 2.2, waveHeight: 0.38, waveSpeed: 1, sheen: 0.72, threads: 0 },
      parts: {
        floorShadow: { off: true },
        waveCrests: { off: true },
        hemRipple: { off: true },
        fabricThreads: { off: true },
      },
    },
    wobblingMetalSheet: {
      about: 'Flexing brushed-steel metal sheet wobbling rapidly with crisp chrome highlights and an undulating cast shadow.',
      colors: ['#969ea8', '#252a30', '#eef4fa'],
      speed: 1.25,
      glow: 0.45,
      params: { width: 4.1, depth: 2.75, waveCount: 1.8, waveHeight: 1.55, waveSpeed: 4, sheen: 1.85, threads: 0 },
      parts: {
        fabricThreads: { off: true },
        floorShadow: { offset: [0.18, -0.22], size: 1.12 },
        hemRipple: { colors: ['#bec6cf', '#3d444d', '#f2f7fc'], size: 0.85 },
      },
    },
    twistedShadowStripes: {
      about: 'Bands of shadow twist across a rippling sheet of silver fabric.',
      colors: ['#b7b6c0', '#4f4a5b', '#eeeaf1'],
      speed: 0.7,
      glow: 0,
      params: { width: 4.4, depth: 3.2, waveCount: 5.2, waveHeight: 1.25, waveSpeed: 1, sheen: 0.85, threads: 0 },
      parts: {
        floorShadow: { size: 0.93 },
        waveCrests: { colors: ['#15141b', '#090910', '#1b1921'], size: 2.6 },
        hemRipple: { off: true },
        fabricThreads: { off: true },
      },
    },
    clothDustWave: {
      about: 'A broad fold sweeps across rough canvas and lifts a wave of pale dust above the cloth.',
      colors: ['#626263', '#262529', '#a09380'],
      glow: 0,
      density: 3,
      intensity: 1.65,
      params: { width: 3.1, depth: 1.3, waveCount: 1.8, waveHeight: 1.65, waveSpeed: 2, sheen: 0.28, threads: 28 },
      parts: {
        waveCrests: { off: true },
        fabricThreads: { colors: ['#c5a178', '#896244', '#e2c69e'], size: 0.8, offset: [0.04, 0.5] },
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
