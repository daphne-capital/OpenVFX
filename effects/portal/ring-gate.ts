import { clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { gateBulge, gateFrame, gateSurface } from '../../shapes/ring-gate.ts';

type Params = 'radius' | 'ripple' | 'waves' | 'tilt' | 'rimWidth' | 'bulge' | 'glints' | 'glintSpeed' | 'droplets';

/** Two seconds: a whole number of drawings at 15 fps (toon) and 12 fps (pixel). */
const PERIOD = 2;
/** Opening duration: ring appears, liquid sheet fills from rim inward, bulges out along +x and settles back. */
const OPEN = 0.6;
/** Closing duration after stop(): sheet drains toward centre, then rim fades out cleanly. */
const RELEASE = 0.75;
/** Ring radius inside its square quad: leaves clean margin for the rim halo so quad-clipped stays 0%. */
const DISC = 0.76;

/** Smooth close for the draining liquid sheet: shrinks cleanly to the centre within 62% of the release. */
function drainSize(e: number): number {
  return 1 - ease.in(clamp01(e / 0.62));
}

function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const tilt = fx.p.tilt;
  const quad = R / DISC;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  // In toon (outline 0.16), a band under ~0.07 uv turns all ink; keep flat non-pixel rings wide enough to show bright fill inside the ink.
  const rimW = soft
    ? 0.048 * fx.p.rimWidth
    : pixel
      ? 0.056 * fx.p.rimWidth
      : Math.max(0.082, 0.092 * fx.p.rimWidth);
  const n = fx.intensity;
  const waves = Math.round(fx.p.waves);
  const flow = calm ? 0 : 2;
  const glintTurns = calm ? 0 : 1;

  // ---- 1. Opening (0..0.6 s): upright ring appears, liquid sheet fills rim-inward, bulges out along +x, settles back.
  fx.shape(gateFrame, {
    name: 'frame', loop: false, dur: OPEN,
    size: (u) => quad * (0.74 + 0.26 * ease.outCubic(clamp01(u / 0.26))),
    color: 'primary', color2: 'core', color3: 'secondary',
    alpha: soft ? fade(0.12, 0) : 1,
    glow: soft ? 0.85 : 0.08,
    p: { radius: DISC, tilt, width: (u) => rimW * (0.8 + 0.2 * ease.outCubic(clamp01(u / 0.24))), glint: 0 },
  });

  // Opening liquid surface: fills from the rim inward (hole 1 -> 0 over 0.08..0.40 s), then settles into standing ripples at 0.6 s.
  fx.shape(gateSurface, {
    name: 'surface', loop: false, at: 0.08, dur: OPEN - 0.08, size: quad,
    color: 'primary', color2: 'core', color3: 'secondary',
    alpha: soft ? fade(0.14, 0) : 1,
    glow: soft ? 0.55 : 0.08,
    p: {
      radius: DISC - rimW * 0.38, tilt,
      hole: (u) => 1 - ease.outCubic(clamp01(u / 0.54)),
      ripple: (u) => fx.p.ripple * (1 + 0.4 * Math.sin(clamp01((u - 0.35) / 0.65) * Math.PI)),
      waves, flow: calm ? 0 : 1,
    },
  });

  // Opening liquid bulge along +x: erupts out as the sheet seals at the centre and settles completely back by 0.56 s.
  const bulgeAmt = fx.p.bulge;
  if (!calm && bulgeAmt > 0) {
    const bulgeHalfW = R * (0.5 + 0.46 * bulgeAmt);
    const bulgeHalfH = R * 0.9;
    const bulgeX = R * (0.14 + 0.36 * bulgeAmt);
    fx.shape(gateBulge, {
      name: 'bulge', loop: false, at: 0.2, dur: 0.35,
      pos: [bulgeX, 0], size: [bulgeHalfW, bulgeHalfH],
      color: 'primary', color2: 'core', color3: 'secondary',
      alpha: soft ? keys([0, 0], [0.16, 0.94], [0.76, 0.72], [1, 0]) : 1,
      glow: soft ? 0.72 : 0.08,
      p: {
        reach: (u) => {
          const up = ease.outCubic(clamp01(u / 0.44));
          const back = 1 - ease.inOut(clamp01((u - 0.44) / 0.52));
          return u < 0.44 ? up : back;
        },
        height: 0.6,
        ripple: fx.p.ripple,
      },
    });
  }

  // Opening liquid droplets: tossed forward along +x by the surging bulge and arcing down under real gravity.
  const dropCount = Math.round(fx.p.droplets * Math.sqrt(n));
  if (dropCount > 0 && bulgeAmt > 0) {
    fx.sprites({
      name: 'droplets', loop: false, at: 0.25, sprite: 'mote', count: calm ? Math.max(2, Math.round(dropCount * 0.4)) : dropCount,
      emit: 0.12, life: [0.24, 0.42],
      from: { shape: 'line', from: [R * 0.15, -R * 0.48], to: [R * 0.15, R * 0.48] },
      dir: 0.14, spread: 0.72, speed: [R * (1.2 + 0.9 * bulgeAmt), R * (2.2 + 1.3 * bulgeAmt)],
      drag: 2.6, gravity: 5.5,
      size: [0.06, 0.1], aspect: soft ? [1.6, 2.8] : 1, rot: 'velocity',
      sizeOver: keys([0, 0.4], [0.2, 1], [0.8, 0.7], [1, 0]),
      alphaOver: fade(0.06, 0.4), color: ['core', 'primary', 'accent'], glow: soft ? 0.88 : 0.08,
    });
  }

  // ---- 2. Standing loop (at OPEN = 0.6 s): gently rippling liquid surface, upright ring frame, orbiting rim glints.
  fx.shape(gateSurface, {
    name: 'surface', at: OPEN, size: quad,
    color: 'primary', color2: 'core', color3: 'secondary',
    alpha: 1, glow: soft ? 0.55 : 0.08,
    p: { radius: DISC - rimW * 0.38, tilt, hole: 0, ripple: fx.p.ripple, waves, flow },
    close: {
      size: drainSize,
      p: { ripple: ramp(1, 1.5) },
    },
  });

  fx.shape(gateFrame, {
    name: 'frame', at: OPEN, size: quad,
    color: 'primary', color2: 'core', color3: 'secondary',
    alpha: 1, glow: soft ? 0.85 : 0.08,
    p: { radius: DISC, tilt, width: rimW, glint: glintTurns },
    close: soft
      ? { alpha: keys([0, 1], [0.4, 0.86], [0.82, 0]) }
      : { p: { width: keys([0, 1], [0.48, 1], [0.78, 0]) }, size: keys([0, 1], [0.76, 1], [0.8, 0]) },
  });

  // Small bright glints running smoothly around the upright elliptical rim. Max life 1 s divides PERIOD = 2 s cleanly.
  const glintRate = fx.p.glints * n;
  if (glintRate > 0) {
    const omega = (calm ? 0.15 : fx.p.glintSpeed) * 1.45;
    fx.sprites({
      name: 'glints', at: OPEN * 0.35, sprite: 'flare', rate: glintRate, life: [0.55, 1],
      from: { shape: 'point' }, speed: 0,
      size: soft ? [0.1, 0.17] : pixel ? [0.065, 0.1] : [0.08, 0.125],
      sizeOver: keys([0, 0.2], [0.22, 1], [0.78, 0.9], [1, 0]),
      alphaOver: fade(0.16, 0.32),
      color: ['core', 'primary', 'accent'], glow: soft ? 0.95 : 0.12,
      close: { size: keys([0, 1], [0.38, 0]) },
      each: (p: Particle) => {
        const ang = p.r[0] * TAU + omega * p.age;
        const radialJit = 0.96 + 0.08 * p.r[1];
        p.x = Math.cos(ang) * R * tilt * radialJit;
        p.y = Math.sin(ang) * R * radialJit;
        p.rot = soft ? ang + Math.PI * 0.5 : 0;
      },
    });
  }

  // ---- 3. Closing pinch on stop(): a brief shimmer at the centre right as the liquid sheet finishes draining shut.
  fx.sprites({
    name: 'glints', when: 'stop', at: RELEASE * 0.52, sprite: 'flare', count: Math.max(3, Math.round(5 * Math.sqrt(n))),
    emit: 0.05, life: [0.16, 0.24], from: { shape: 'disc', r: R * 0.12 },
    speed: [0.2, 0.7], drag: 3, size: [0.075, 0.13], sizeOver: fall(0.25),
    alphaOver: fade(0.08, 0.4), color: ['core', 'primary'], glow: soft ? 0.92 : 0.1,
  });

  // ---- 4. Soft light from the gate surface for lit hosts.
  fx.light({
    name: 'light', color: 'primary',
    intensity: (u) => 0.85 + 0.12 * Math.cos(u * TAU),
    radius: R * 3.2,
    close: { alpha: keys([0, 1], [0.72, 0]) },
  });

  // ---- Feel & sound.
  if (bulgeAmt > 0.1) {
    fx.feel({ at: 0.22, zoom: 0.025 * Math.min(1.4, bulgeAmt), shake: 0.04 * Math.min(1.4, bulgeAmt) });
  }
  fx.sound('whoosh', { at: 0.2, volume: 0.55, pitch: 0.95 });
  fx.sound('portal', { loop: true, volume: 0.45, pitch: 1.05 });
  fx.sound('sparkle', { when: 'stop', at: 0.15, volume: 0.45, pitch: 0.85 });
}

export default defineEffect({
  id: 'portal.ring-gate',
  title: 'Ring gate',
  category: 'portal',
  use: 'A standing ring gateway with a rippling liquid surface: place it upright where players pass through, let it open with its 0.6 s liquid surge, and stop() it to drain shut.',
  find: {
    en: ['ring gate', 'ring portal', 'water portal', 'liquid portal', 'ripple gate', 'standing portal', 'mirror gate', 'dimension gate'],
    zh: ['环门', '水镜传送门', '星门', '涟漪之门', '空间环', '光幕门'],
  },
  events: ['teleport.gate', 'portal.open'],
  timing: 'loop',
  duration: PERIOD,
  attack: 0,
  release: RELEASE,
  extent: 2.0,
  center: [0.22, 0],
  extentMax: 5.4,
  elemental: true,
  params: {
    radius: { default: 1.25, min: 0.55, max: 2.6, about: 'Radius of the standing ring frame in units; 1.25 fits a character passing through.' },
    ripple: { default: 1, min: 0.15, max: 2.2, about: 'Strength and highlight contrast of the outward-travelling liquid ripples on the surface.' },
    waves: { default: 3, min: 1, max: 6, about: 'Number of concentric ripple rings crossing the surface; rounded to a whole number.' },
    tilt: { default: 0.65, min: 0.35, max: 1, about: 'Horizontal width of the upright ring as a share of its height: 0.35 is sharply angled, 1 is a front-facing circle.' },
    rimWidth: { default: 1, min: 0.45, max: 2.2, about: 'Thickness of the standing ring frame, as a multiple of the usual band.' },
    bulge: { default: 1, min: 0, max: 1.8, about: 'How far the liquid sheet bulges outward along +x during the 0.6 s opening before settling back; 0 opens flat.' },
    glints: { default: 12, min: 0, max: 32, about: 'Small bright glints running around the rim per second; 0 leaves a plain rim.' },
    glintSpeed: { default: 1, min: -2.5, max: 2.5, about: 'Speed and direction of the glints travelling around the rim; negative reverses direction, 0 holds them in place.' },
    droplets: { default: 10, min: 0, max: 28, about: 'Shimmering droplets tossed forward when the opening liquid sheet bulges and settles.' },
  },
  variants: {
    water: {
      about: 'A serene azure water mirror: gentle glassy ripples, slow rim glints and a soft opening surge.',
      colors: ['#45d6ff', '#1658c7', '#e8fbff'], speed: 0.8,
      params: { ripple: 0.75, waves: 4, glints: 8, bulge: 0.8 },
    },
    starlight: {
      about: 'A tall golden-ivory astral archway: wide front-facing ring, dense lively glints and bright crests.',
      colors: ['#ffd966', '#9a63ff', '#fffbe6'],
      params: { radius: 1.8, tilt: 0.9, rimWidth: 1.35, glints: 26, glintSpeed: 1.8 },
    },
    mercury: {
      about: 'A heavy quicksilver mirror: sharply angled silver ring with bold ripples, thick rim and a dramatic opening surge.',
      colors: ['#d8e6f5', '#687e99', '#ffffff'],
      params: { tilt: 0.48, ripple: 1.8, rimWidth: 1.6, bulge: 1.6, droplets: 22 },
    },
    infernal: {
      about: 'A blazing molten threshold: fiery ripples surging from a slender rim with fast reverse-orbiting glints.',
      colors: ['#ff7a1f', '#9c1900', '#ffe680'], glow: 1.3,
      params: { waves: 5, ripple: 1.5, rimWidth: 0.75, glintSpeed: -2, droplets: 20 },
    },
    quiet: {
      about: 'A minimal standing gateway: opens flat with no liquid bulge, no droplets and only a few faint rim glints.',
      params: { bulge: 0, droplets: 0, glints: 4, ripple: 0.5 },
      parts: { bulge: { off: true }, droplets: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
