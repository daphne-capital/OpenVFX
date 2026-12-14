import { clamp01, defineEffect, ease, fade, keys, lerp, TAU } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';

type Params = 'density' | 'area' | 'drift' | 'size' | 'wander' | 'bandWidth' | 'bandAngle' | 'contrast';

/** Six seconds: matches the brief and divides cleanly at 15 fps (90 frames) and 12 fps (72 frames). */
const PERIOD = 6;
/** Gentle fade-in of ambient dust when the effect begins. */
const ATTACK = 0.35;
/** Fade-out window after stop() is called. */
const RELEASE = 0.9;
/** Cap on specks in flight at intensity 1 so large areas and dense rooms stay inside the 1200-particle budget. */
const MOST = 1060;

/**
 * Shared builder for the normal and reduced-motion versions.
 * Tiny pale dust specks float lazily across the area on slow wandering paths, rising and sinking gently,
 * brightening as they drift through a slanted band of light and dimming outside it.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const area = fx.p.area;
  const halfW = area / 2;
  const halfH = area * 0.46;
  const drift = fx.p.drift * (calm ? 0.18 : 1);
  const sz = fx.p.size * (calm ? 1.12 : 1);
  const contrast = fx.p.contrast;
  const soft = fx.look.edge > 0.2;
  const coarse = fx.look.theme.pixel > 0;
  const darkBg = fx.look.backdrop === 'dark';

  // Soft themes draw 'mote' as a radial glow whose bright core is roughly half its quad radius;
  // compensating keeps soft specks crisp and visible at game scale while still reading as fine dust.
  const softSize = 1 + 1.32 * fx.look.edge;

  // Normal vector perpendicular to the slanted band of light.
  const angleRad = (fx.p.bandAngle * Math.PI) / 180;
  const nx = Math.cos(angleRad);
  const ny = Math.sin(angleRad);
  const bandHalf = area * fx.p.bandWidth * 0.5;
  // Visibility floor outside the light band: 1 when contrast is 0 (even room light), dim when contrast is high.
  const outsideFloor = 1 - contrast * (darkBg ? (calm ? 0.66 : 0.74) : 0.64);

  // Soft boundary margin so specks fade naturally at the edges of the area instead of cutting off in a hard box.
  const edgeW = Math.min(0.6, halfW * 0.22);
  const edgeH = Math.min(0.55, halfH * 0.22);

  // Scale speck rate smoothly with area so wider rooms stay evenly dusted without blowing the particle budget.
  const areaFactor = Math.pow(area / 5.5, 1.15);
  const calmFill = calm ? 1.18 : 1;
  const rawFar = 132 * areaFactor * calmFill;
  const rawMain = 175 * areaFactor * calmFill;
  const rawGlint = 115 * areaFactor * calmFill;
  // Estimate specks actually drawn (glints outside the band are culled) and cap cleanly inside budget.
  const litShare = Math.min(1, fx.p.bandWidth * 1.45 + (1 - contrast) * 0.4);
  const estInAir = (rawFar * 3 + rawMain * 3 + rawGlint * 2 * litShare) * fx.p.density * fx.intensity;
  const cap = MOST * Math.min(2, fx.intensity);
  const k = fx.p.density * fx.intensity * Math.min(1, cap / Math.max(1e-6, estInAir));

  // Spawn slightly beyond the soft edges so drifting specks glide in seamlessly from all sides.
  const box = { shape: 'box' as const, w: area * 1.04, h: halfH * 2.04 };

  // Slow organic air currents (stilled in reduced motion).
  const wanderAmp = calm ? 0 : 0.22 * fx.p.wander * Math.min(1.4, Math.sqrt(fx.p.drift));
  const wanderFreq = 0.42 * Math.sqrt(fx.p.drift);
  const wobbleMain = wanderAmp > 0 ? { amp: wanderAmp, freq: wanderFreq } : undefined;
  const wobbleFar = wanderAmp > 0 ? { amp: wanderAmp * 0.55, freq: wanderFreq * 0.7 } : undefined;

  // On stop: soft themes fade specks gently out; flat themes shrink them cleanly away with no ghost or checkerboard.
  const ending = soft
    ? { alpha: keys([0, 1], [0.8, 0.12], [0.94, 0]), size: keys([0, 1], [0.94, 0.55]) }
    : { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.54, 0]) };

  /** Illumination 0..1 at (x, y) inside the diagonal band of light. */
  const bandLit = (x: number, y: number): number => {
    const dist = Math.abs(x * nx + y * ny);
    return 1 - ease.smooth(clamp01((dist - bandHalf * 0.28) / Math.max(0.14, bandHalf * 0.95)));
  };

  /** Soft box clip 0..1 so specks stay inside the declared area. */
  const boxClip = (x: number, y: number): number =>
    ease.smooth(clamp01((halfW - Math.abs(x)) / edgeW)) * ease.smooth(clamp01((halfH - Math.abs(y)) / edgeH));

  /** Brighten/dim a speck according to its place in the light band while preserving any game or part recolour. */
  const shadeMote = (baseDim: number, isFar: boolean) => (p: Particle): void => {
    const inside = boxClip(p.x, p.y);
    if (inside <= 0.004) {
      p.alpha = 0;
      return;
    }
    const lit = bandLit(p.x, p.y);
    const shine = lerp(outsideFloor, 1, lit);
    // Gentle slow tumble shimmer (not blinking) as tiny dust flakes turn in air currents.
    const tumble = calm ? 1 : 0.88 + 0.12 * Math.sin(p.age * (1.4 + p.r[0] * 1.2) + p.r[1] * TAU);

    if (darkBg) {
      // Dim specks outside the band and warm in-band specks toward pale sunlit dust while preserving hue.
      const dim = lerp(0.46, 1, shine);
      const lift = (isFar ? 0.3 : 0.54) * lit;
      p.rgb[0] = p.rgb[0] * dim + (1 - p.rgb[0] * dim) * lift;
      p.rgb[1] = p.rgb[1] * dim + (1 - p.rgb[1] * dim) * lift;
      p.rgb[2] = p.rgb[2] * dim + (1 - p.rgb[2] * dim) * lift;
    } else {
      // Over light backdrops, keep in-band specks deeper and crisper against paper while outside specks stay gentle.
      const deepen = lerp(1.02, 0.7, lit);
      p.rgb[0] = clamp01(p.rgb[0] * deepen);
      p.rgb[1] = clamp01(p.rgb[1] * deepen);
      p.rgb[2] = clamp01(p.rgb[2] * deepen);
    }

    if (soft) {
      p.alpha *= inside * shine * tumble * baseDim;
      p.size *= lerp(0.76, 1.18, lit);
      p.glow *= lerp(0.28, 1, lit);
    } else if (coarse) {
      // Pixel theme: keep drawn specks solid (avoiding dither flicker) and express the light band by tone, size and density.
      const vis = inside * shine;
      if (vis < 0.28 && p.r[3] > vis * 2.2) {
        p.alpha = 0;
        return;
      }
      p.size *= lerp(0.7, 1.1, lit) * Math.sqrt(clamp01(inside * 1.3));
      p.alpha *= vis < 0.4 ? 0.76 : 0.98;
    } else {
      // Toon theme: crisp inked specks, smaller and quieter outside the light band, fuller and brighter inside it.
      p.size *= lerp(0.76, 1.14, lit) * ease.smooth(clamp01(inside * 1.5));
      p.alpha *= ease.smooth(clamp01(inside * 1.6)) * lerp(0.62, 0.98, shine) * tumble;
    }
  };

  // ---- 1. Distant fine background dust: faint, slow-drifting specks giving quiet atmospheric depth.
  fx.sprites({
    name: 'farDust',
    sprite: 'mote',
    rate: rawFar * k,
    life: [2.4, 3],
    from: box,
    dir: 0.22,
    spread: 2.6,
    speed: [0.06 * drift, 0.18 * drift],
    gravity: 0.055 * drift,
    drag: 1.2,
    wobble: wobbleFar,
    size: [0.054 * sz * softSize, 0.078 * sz * softSize],
    sizeOver: keys([0, 0.5], [0.16, 1], [0.84, 0.95], [1, 0.4]),
    alpha: soft ? (darkBg ? 0.88 : 0.92) : 0.95,
    alphaOver: fade(0.16, 0.22),
    color: ['secondary', 'primary', 'secondary'],
    glow: 0.72,
    depth: 1.2,
    each: shadeMote(0.84, true),
    close: ending,
  });

  // ---- 2. Main dust motes: lazy wandering specks rising slightly then settling, brightening across the band of light.
  fx.sprites({
    name: 'motes',
    sprite: 'mote',
    rate: rawMain * k,
    life: [2.2, 3],
    from: box,
    dir: 0.36,
    spread: 2.4,
    speed: [0.12 * drift, 0.36 * drift],
    gravity: 0.095 * drift,
    drag: 1.15,
    wobble: wobbleMain,
    size: [0.06 * sz * softSize, 0.086 * sz * softSize],
    sizeOver: keys([0, 0.45], [0.15, 1], [0.85, 0.95], [1, 0.35]),
    alpha: 1,
    alphaOver: fade(0.15, 0.2),
    color: ['primary', 'primary', 'core'],
    glow: 0.92,
    depth: 0.6,
    each: shadeMote(1, false),
    close: ending,
  });

  // ---- 3. Sunbeam glints: tiny crisp flecks catching the heart of the light band as they drift across it.
  fx.sprites({
    name: 'glints',
    sprite: 'flare',
    rate: rawGlint * k,
    life: [1.5, 2],
    from: box,
    dir: 0.3,
    spread: 2.2,
    speed: [0.1 * drift, 0.28 * drift],
    gravity: 0.075 * drift,
    drag: 1.1,
    wobble: wobbleMain,
    size: coarse ? [0.05 * sz, 0.07 * sz] : [0.068 * sz * (1 + 0.68 * fx.look.edge), 0.1 * sz * (1 + 0.68 * fx.look.edge)],
    sizeOver: keys([0, 0.25], [0.32, 1], [0.68, 1], [1, 0.25]),
    rot: [0, TAU],
    spin: calm ? 0 : [-0.6, 0.6],
    alpha: 1,
    alphaOver: fade(0.18, 0.24),
    color: ['primary', 'core', 'primary'],
    glow: 0.96,
    depth: 0.3,
    each(p) {
      const inside = boxClip(p.x, p.y);
      const lit = bandLit(p.x, p.y);
      // Glints shine inside the light band (or scatter gently across the area when contrast is near 0).
      const beamGate = lerp(0.6, ease.in(lit), clamp01(contrast * 1.15));
      const vis = inside * beamGate;
      if (vis <= (coarse ? 0.25 : 0.04)) {
        p.alpha = 0;
        return;
      }
      if (darkBg && lit > 0.01) {
        const lift = 0.6 * lit;
        p.rgb[0] += (1 - p.rgb[0]) * lift;
        p.rgb[1] += (1 - p.rgb[1]) * lift;
        p.rgb[2] += (1 - p.rgb[2]) * lift;
      }
      const shimmer = calm ? 1 : 0.78 + 0.22 * Math.sin(p.age * (2.2 + p.r[0] * 1.5) + p.r[2] * TAU);
      if (soft) {
        p.alpha *= vis * shimmer;
        p.size *= lerp(0.74, 1.14, lit);
      } else {
        p.size *= lerp(0.66, 1.04, vis);
        p.alpha *= coarse ? 0.96 : ease.smooth(clamp01(vis * 1.7));
      }
    },
    close: ending,
  });

  // ---- 4. Soft ambient light for 3D / lit hosts, centred on the dusted band.
  fx.light({
    name: 'light',
    pos: [0, 0],
    color: 'primary',
    intensity: (u) => 0.24 + 0.04 * Math.sin(u * TAU),
    radius: area * 0.72,
    close: { alpha: keys([0, 1], [0.9, 0]) },
  });

  // Very quiet airy hush that loops seamlessly and stops when the effect stops.
  fx.sound('rain', { loop: true, volume: Math.min(0.28, 0.08 + 0.06 * fx.p.density), pitch: 0.65 });
}

export default defineEffect({
  id: 'ambient.dust-motes',
  title: 'Dust motes',
  category: 'ambient',
  use: 'Fine dust hangs lazily in the air of a room, cave or sunbeam: play it centred on the area and stop it when the scene changes.',
  find: {
    en: ['dust motes', 'dust', 'floating dust', 'sunbeam dust', 'air specks', 'ambient dust', 'attic dust', 'cave dust', 'pollen'],
    zh: ['尘埃', '灰尘', '浮尘', '微尘', '光束灰尘', '空气颗粒', '光尘'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  attack: ATTACK,
  release: RELEASE,
  extent: 2.95,
  extentMax: 7.4,
  params: {
    density: { default: 1, min: 0.25, max: 2.5, about: 'How thick the dust hangs in the air: 0.25 is a few sparse specks, 2.5 a dusty room or cave.' },
    area: { default: 5.5, min: 2.5, max: 14, about: 'Width of the dusted area in units; height follows at nearly the same span.' },
    drift: { default: 1, min: 0.2, max: 2.5, about: 'How briskly the specks drift across the air: 0.2 is nearly still, 2.5 a lively draught.' },
    size: { default: 1, min: 0.65, max: 1.45, about: 'Size of each speck: 0.65 is fine pinprick dust, 1.45 slightly coarser flakes.' },
    wander: { default: 1, min: 0.15, max: 2.5, about: 'How widely specks weave and bob on curling air currents: 0.15 drifts straight, 2.5 curls lazily.' },
    bandWidth: { default: 0.34, min: 0.12, max: 0.85, about: 'Width of the band of light across the area, as a share of the area width.' },
    bandAngle: { default: 32, min: -75, max: 75, about: 'Tilt of the band of light in degrees from vertical: 0 is straight down, 32 an angled sunbeam, negative tilts the other way.' },
    contrast: { default: 0.78, min: 0, max: 1, about: 'How strongly specks dim outside the light band: 0 lights the whole area evenly, 1 hides dust outside the beam.' },
  },
  variants: {
    sunbeam: {
      about: 'Warm golden motes catching a narrow, high-contrast diagonal sunbeam while the air outside stays dim.',
      colors: ['#ffd97a', '#a67a38', '#fff4cc'],
      glow: 1.3,
      params: { bandWidth: 0.22, bandAngle: 36, contrast: 0.95, density: 1.4, drift: 0.7 },
    },
    cavern: {
      about: 'Cool blue-grey cave dust hanging slowly across a wide, dimly lit cavern with even light and no sharp glints.',
      colors: ['#8cb4d8', '#425b78', '#d4e8fa'],
      params: { density: 1.6, area: 8.5, drift: 0.35, wander: 0.5, contrast: 0.25, size: 1.25 },
      parts: { glints: { off: true } },
    },
    spores: {
      about: 'Pale emerald forest spores drifting gently upward on wide, curling currents.',
      colors: ['#96ff7a', '#358c44', '#e8ffd1'],
      gravity: -1.5,
      params: { size: 1.15, wander: 2.2, drift: 1.3, bandWidth: 0.55, contrast: 0.45 },
    },
    ash: {
      about: 'Fine pale-grey ash drifting steadily sideways in a cross-breeze, with no sparkling glints.',
      colors: ['#c8c4be', '#6e6a66', '#f2ede6'],
      wind: 0.55,
      gravity: 1.8,
      params: { density: 1.8, drift: 1.5, wander: 0.6, contrast: 0.3, size: 1.3 },
      parts: { glints: { off: true } },
    },
    sparse: {
      about: 'A whisper of fine dust in a quiet room: few tiny motes, slow drift and broad, even light.',
      params: { density: 0.35, size: 0.75, drift: 0.45, contrast: 0.2, bandWidth: 0.7 },
      parts: { farDust: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
