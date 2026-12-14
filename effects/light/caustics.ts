import { bump, defineEffect, ease, keys, pulse, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { causticPool, causticWeb } from '../../shapes/caustics.ts';

type Params = 'scale' | 'speed' | 'strength' | 'cells' | 'thickness' | 'warp' | 'breath' | 'glints';

/** Three seconds: 45 drawings in toon (15 fps) and 36 in pixel (12 fps), so stepped loops never stutter. */
const PERIOD = 3;
/** Seconds the solid opening takes in flat themes before handing off to the looping web. */
const OPEN = 0.24;
/** Seconds the gentle fade/contraction takes after stop(). */
const RELEASE = 0.6;

/**
 * Shared builder for normal and reduced-motion playback. `calm` holds the cellular flow still (0 cycles)
 * and removes twinkling glints' spin while keeping the luminous caustic net clearly visible.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.scale;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const isPixel = fx.look.theme.pixel > 0;
  const cycles = calm ? 0 : Math.round(fx.p.speed);
  // Pixel themes draw chunky 3 px blocks; fewer, wider cells keep the water-caustic web crisp instead of noisy.
  const cells = fx.p.cells * (isPixel ? 0.58 : flat ? 0.85 : 1);
  const strength = fx.p.strength;
  const warp = calm ? fx.p.warp * 0.35 : fx.p.warp;
  const breath = fx.p.breath;
  const breathe = pulse(1);

  // Base caustic line width in cell-edge units; flat themes stay bold enough to read without a soft halo.
  const baseWidth = (isPixel ? 0.145 : flat ? 0.175 : 0.135) * fx.p.thickness;
  const ampCurve = (u: number): number => strength * (1 - breath * 0.5 + breath * 0.5 * breathe(u));
  // Thin the caustic lines away to 0 BEFORE collapsing the quad size unseen, so flat/pixel themes never clump.
  const closeWeb = {
    size: keys([0, 1], [0.58, 0.88], [0.72, 0]),
    p: { width: keys([0, 1], [0.54, 0]) },
    ...(flat ? {} : { alpha: keys([0, 1], [0.68, 0]) }),
  };

  // ---- 1. Ambient refracted pool wash underneath the caustic lines (soft themes only: no beige puddle in toon)
  if (soft) {
    fx.shape(causticPool, {
      name: 'pool', space: 'ground', size: S,
      color: 'primary', color2: 'secondary', glow: 0.45,
      alpha: (u) => Math.min(1, ampCurve(u) * 0.85),
      p: { radius: 0.84, cycles, glow: 0.9 },
      close: { size: keys([0, 1], [0.58, 0.85], [0.7, 0]), alpha: keys([0, 1], [0.55, 0]) },
    });
  }

  // ---- 2. Flat-theme opening growth so the caustic patch enters cleanly without grey ghosts or dithering
  if (flat) {
    fx.shape(causticWeb, {
      name: 'web', space: 'ground', loop: false, dur: OPEN,
      size: (u) => S * (0.45 + 0.55 * ease.outCubic(u)),
      color: 'core', color2: 'primary', color3: 'secondary', glow: 0.3,
      p: {
        cells, cycles: 0, width: ramp(baseWidth * 0.65, baseWidth), warp,
        strength: Math.min(1.4, strength), spin: 0, offset: 0, radius: 0.86,
      },
      close: closeWeb,
    });
  }

  // ---- 3. Primary rippling cellular caustic web (painted in core/primary/secondary so recolours reach 100%)
  fx.shape(causticWeb, {
    name: 'web', space: 'ground', at: flat ? OPEN : 0, size: S,
    color: 'core', color2: 'primary', color3: 'secondary', glow: 0.9,
    alpha: flat ? 1 : (u) => Math.min(1, 0.78 + 0.22 * breathe(u)),
    p: {
      cells, cycles, width: baseWidth, warp,
      strength: ampCurve, spin: 0, offset: 0, radius: 0.86,
    },
    close: closeWeb,
  });

  // ---- 4. Secondary counter-flowing shimmer net (wider lazy ripples creating multi-scale optical interference)
  fx.shape(causticWeb, {
    name: 'shimmer', space: 'ground', at: flat ? OPEN : 0, size: S * 0.96,
    color: 'core', color2: 'accent', color3: 'primary', glow: 0.85,
    alpha: isPixel ? 1 : flat ? 0.82 : (u) => Math.min(1, (0.5 + 0.18 * breathe(u)) * Math.min(1.2, strength)),
    p: {
      cells: cells * 0.74, cycles: cycles > 0 ? -cycles : 0,
      width: baseWidth * (isPixel ? 0.55 : flat ? 0.62 : 0.82), warp: warp * 1.15,
      strength: (u) => ampCurve(u) * (isPixel ? 1 : flat ? 0.82 : 0.72),
      spin: 0.52, offset: 2.3, radius: 0.82,
    },
    close: closeWeb,
  });

  // ---- 5. Gentle sparkling light glints drifting over the sunlit surface (max life 1.5 s divides PERIOD 3 s)
  if (fx.p.glints >= 0.5) {
    fx.sprites({
      name: 'glints', space: 'ground', sprite: 'flare', rate: fx.p.glints * n, life: [0.75, 1.5],
      from: { shape: 'disc', r: S * 0.76 }, speed: [0.06, 0.22], drag: 0.8,
      size: [0.065 * Math.sqrt(S / 2.2), 0.12 * Math.sqrt(S / 2.2)],
      sizeOver: bump(0.45), alphaOver: flat ? keys([0, 1], [0.85, 1], [1, 0]) : bump(0.45),
      spin: calm ? 0 : [-1.2, 1.2], color: ['core', 'primary', 'core'], glow: 1,
      close: { size: keys([0, 1], [0.35, 0]) },
    });
  }

  // ---- 6. Undulating reflected water light
  fx.light({
    name: 'light', pos: [0, 0.6], color: 'primary', radius: S * 2.2 + 1,
    intensity: (u) => 0.7 * k * ampCurve(u),
    close: { alpha: keys([0, 1], [0.7, 0]) },
  });

  // ---- Gentle ambient water wash and soft water-light sparkle
  fx.sound('rain', { loop: true, volume: 0.28, pitch: 0.8 });
  fx.sound('sparkle', { at: 0.15, volume: 0.24, pitch: 1.15 });
}

export default defineEffect({
  id: 'light.caustics',
  title: 'Water caustics',
  category: 'light',
  use: 'Rippling patterns of refracted water light dance across a pool floor, reef or hull. Place it on the lit surface and stop it when leaving the area.',
  find: {
    en: ['caustics', 'water caustics', 'water light', 'pool light', 'underwater light', 'sun ripples', 'refracted light', 'shimmer'],
    zh: ['焦散', '水波光斑', '水底光线', '水面折射', '波光粼粼', '池底光影'],
  },
  events: [],
  timing: 'loop',
  duration: PERIOD,
  attack: 0.22,
  release: RELEASE,
  extent: 2.3,
  extentMax: 4.6,
  elemental: true,
  params: {
    scale: {
      default: 2.2, min: 1, max: 4.5,
      about: 'Radius of the lit caustic patch on the surface, in units.',
    },
    speed: {
      default: 1, min: 0, max: 3,
      about: 'Flow cycles per 3 s loop; 0 holds the pattern still, 3 flows briskly. Rounded to a whole number so the loop stays seamless.',
    },
    strength: {
      default: 1, min: 0.35, max: 1.8,
      about: 'Brightness and intensity of the rippling caustic web and its shimmer.',
    },
    cells: {
      default: 3.2, min: 1.8, max: 6.5,
      about: 'Density of the cellular net across the patch: low values draw wide lagoon cells, high values a fine pool mesh.',
    },
    thickness: {
      default: 1, min: 0.45, max: 2,
      about: 'Width of the bright caustic lines: 0.45 draws fine threads, 2 draws bold luminous bands.',
    },
    warp: {
      default: 1, min: 0, max: 2.2,
      about: 'How strongly the caustic cells stretch and bend as the water moves; 0 keeps crisp geometric cells.',
    },
    breath: {
      default: 0.25, min: 0, max: 0.65,
      about: 'How deeply the light brightens and dims gently across each 3 s loop; 0 holds steady.',
    },
    glints: {
      default: 8, min: 0, max: 26,
      about: 'Small sparkling water-light glints twinkling across the caustic patch per second.',
    },
  },
  variants: {
    sunlit: {
      about: 'Warm golden sunlight dancing across a shallow reef: bright amber-gold lines with lively glints.',
      colors: ['#ffd966', '#ff9d2e', '#fff9db'],
      params: { cells: 3, thickness: 1.2, glints: 18, strength: 1.3 },
    },
    deep: {
      about: 'Slow abyssal caustics under deep water: wide, moody indigo-cyan cells with no surface glints.',
      colors: ['#2b8fff', '#1438a6', '#9ee6ff'],
      params: { scale: 3.4, cells: 2.2, thickness: 1.4, strength: 0.7, glints: 0 },
      parts: { glints: { off: true } }, pitch: 0.75,
    },
    emerald: {
      about: 'A glowing cave grotto: tight emerald-turquoise caustic web warping briskly with bright shimmer.',
      colors: ['#2effb8', '#0a8a78', '#d4ffef'],
      params: { cells: 5.2, speed: 2, warp: 1.8, strength: 1.25 },
    },
    lava: {
      about: 'Reflected magma glow on a cavern floor: thick, slow orange-red ripples with no pool wash.',
      colors: ['#ff6a1a', '#a81800', '#ffe066'],
      params: { cells: 2.6, thickness: 1.7, warp: 1.6, glints: 12 },
      parts: { pool: { off: true } }, pitch: 0.8,
    },
    still: {
      about: 'Gentle fountain reflections in a small basin: compact, finely drawn lines with steady light.',
      params: { scale: 1.2, cells: 4.5, thickness: 0.65, warp: 0.3, breath: 0, glints: 4 },
      volume: 0.5,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
