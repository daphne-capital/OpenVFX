import { defineEffect, ease, fade, keys, lerp, pulse } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import {
  amberRimCrest,
  amberRimHalo,
  amberRimWater,
} from '../../shapes/light-amber-rim-light-over-water.ts';

type Params =
  | 'span'
  | 'rimThickness'
  | 'crestArch'
  | 'waveFreq'
  | 'shimmer'
  | 'raySpread'
  | 'glintRate'
  | 'mistRate';

// Two seconds: exact whole steps in toon (30 at 15 fps) and pixel (24 at 12 fps) so loops never stutter.
const PERIOD = 2;
const OPEN = 0.28;
const RELEASE = 0.55;

/** Clean solid closing curve over release (0 at stop, 1 at end): shrinks cleanly into the waterline by e = 0.56. */
function closeShut(e: number): number {
  if (e > 0.56) return 0;
  return 1 - ease.in(e / 0.56);
}

/** Backlight rays contract slightly ahead of the rim crest and water reflection. */
function closeHalo(e: number): number {
  if (e > 0.48) return 0;
  return 1 - ease.in(e / 0.48);
}

/** Shared builder for normal and reduced-motion (calm) playback. */
function make(fx: Fx<Params>, calm: boolean): void {
  const span = fx.p.span;
  const thick = fx.p.rimThickness;
  const arch = fx.p.crestArch;
  const waveFreq = fx.p.waveFreq;
  const shimmer = fx.p.shimmer;
  const raySpread = fx.p.raySpread;
  const glintPerSec = fx.p.glintRate;
  const mistPerSec = fx.p.mistRate;

  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Part-specific recolour helper: when a part receives its own colour, paint its core with primary.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const breathe = pulse(1);
  const seedShift = fx.rand.range(-0.08, 0.08);

  // Wide panoramic horizon framing anchored strictly on the waterline pos [0, 0] (uv.y = 0 in all three shapes).
  // Anchoring all three at [0, 0] guarantees zero gap/split between crest and water during intro and close!
  const halfSpan = span * 0.5 * k;
  const waterQuadW = halfSpan * 1.18;
  const waterQuadH = halfSpan * 0.66;

  const crestQuadW = halfSpan * 1.16;
  const crestQuadH = (0.76 + 0.52 * arch) * k;

  const haloQuadW = halfSpan * (1.04 + 0.18 * raySpread);
  const haloQuadH = (1.02 + 0.56 * raySpread) * k;

  const introScale = (u: number): number => 0.12 + 0.88 * ease.outCubic(u);
  const phaseLoop = (u: number): number => (calm ? 0.25 + seedShift * 0.3 : u);
  const breathLoop = (u: number): number => (calm ? 0.58 : 0.34 + 0.66 * breathe(u));

  // ---- 1. Wide low atmospheric backlight glow & separated grazing rays behind the rim crest
  fx.shape(amberRimHalo, {
    name: 'rimHalo', loop: false, dur: OPEN,
    pos: [0, 0],
    size: [(u) => haloQuadW * introScale(u), (u) => haloQuadH * introScale(u)],
    color: 'primary', color2: 'accent', color3: hot('rimHalo'),
    glow: soft ? 0.92 : 0.18,
    p: { breath: (u) => ease.outCubic(u), spread: raySpread, phase: 0, glow: soft ? 0.96 : 0 },
    close: { size: closeHalo },
  });
  fx.shape(amberRimHalo, {
    name: 'rimHalo', at: OPEN,
    pos: [0, 0],
    size: [haloQuadW, haloQuadH],
    color: 'primary', color2: 'accent', color3: hot('rimHalo'),
    glow: soft ? 0.95 : 0.2,
    p: { breath: breathLoop, spread: raySpread, phase: phaseLoop, glow: soft ? 0.98 : 0 },
    close: { size: closeHalo },
  });

  // Scene light shared with rimHalo so toggling rimHalo toggles both the halo and scene light.
  fx.light({
    name: 'rimHalo', at: OPEN * 0.5,
    pos: [0, crestQuadH * 0.35],
    color: 'primary',
    radius: halfSpan * 2.5 + 1.2,
    intensity: (u) => (0.72 + 0.34 * breathLoop(u)) * (0.75 + 0.3 * shimmer) * k,
    close: { alpha: keys([0, 1], [0.58, 0]) },
  });

  // ---- 2. Wide rippling reflective water plane carrying the broken amber light path below y = 0
  fx.shape(amberRimWater, {
    name: 'waterReflection', loop: false, dur: OPEN,
    pos: [0, 0],
    size: [(u) => waterQuadW * introScale(u), (u) => waterQuadH * introScale(u)],
    color: 'secondary', color2: 'primary', color3: 'accent',
    glow: soft ? 0.65 : 0.12,
    p: { phase: 0, waveFreq, shimmer: (u) => shimmer * ease.outCubic(u), glow: soft ? 0.88 : 0 },
    close: { size: closeShut },
  });
  fx.shape(amberRimWater, {
    name: 'waterReflection', at: OPEN,
    pos: [0, 0],
    size: [waterQuadW, waterQuadH],
    color: 'secondary', color2: 'primary', color3: 'accent',
    glow: soft ? 0.72 : 0.14,
    p: { phase: phaseLoop, waveFreq, shimmer, glow: soft ? 0.92 : 0 },
    close: { size: closeShut },
  });

  // ---- 3. Hero backlit horizon crest with its blazing luminous rim-light contour along y >= 0
  fx.shape(amberRimCrest, {
    name: 'rimCrest', loop: false, dur: OPEN,
    pos: [0, 0],
    size: [(u) => crestQuadW * introScale(u), (u) => crestQuadH * introScale(u)],
    color: 'secondary', color2: 'primary', color3: hot('rimCrest'),
    glow: soft ? 0.88 : 0.22,
    p: { thickness: thick, arch, phase: 0, pulse: (u) => shimmer * ease.outCubic(u), glow: soft ? 0.95 : 0 },
    close: { size: closeShut },
  });
  fx.shape(amberRimCrest, {
    name: 'rimCrest', at: OPEN,
    pos: [0, 0],
    size: [crestQuadW, crestQuadH],
    color: 'secondary', color2: 'primary', color3: hot('rimCrest'),
    glow: soft ? 0.94 : 0.24,
    p: { thickness: thick, arch, phase: phaseLoop, pulse: shimmer, glow: soft ? 0.98 : 0 },
    close: { size: closeShut },
  });

  // ---- 4. Animated horizontal water-ripple reflection ribbons skimming across the water surface
  const ribbonCount = 3;
  const ribbonClose = flat
    ? { size: keys([0, 1], [0.46, 0]), alpha: keys([0, 1], [0.45, 1], [0.48, 0]) }
    : { size: keys([0, 1], [0.52, 0]), alpha: keys([0, 1], [0.52, 0]) };
  const baseBandW = (0.048 + 0.024 * shimmer) * (flat ? Math.min(chunk, 1.25) : 1) * k;

  for (let i = 0; i < ribbonCount; i += 1) {
    const rowFrac = (i + 0.36) / ribbonCount;
    const rowY = -waterQuadH * (0.12 + 0.54 * rowFrac);
    const rowHalfW = halfSpan * lerp(0.84, 0.44, rowFrac);
    const dirSign = i % 2 === 0 ? 1 : -1;
    const phaseOff = i * 0.31;

    fx.ribbon({
      name: 'rippleBands', at: OPEN * 0.45, segments: 14,
      path: (s, u): Vec2 => {
        const drift = calm ? 0 : dirSign * 0.08 * halfSpan * Math.sin((u + phaseOff) * Math.PI * 2);
        const x = lerp(-rowHalfW, rowHalfW, s) + drift;
        const undulate = calm ? 0 : 0.026 * k * Math.sin(s * Math.PI * (2 + waveFreq) + (u + phaseOff) * Math.PI * 2 * dirSign);
        return [x, rowY + undulate];
      },
      width: (u) => baseBandW * lerp(1.18, 0.72, rowFrac) * (calm ? 0.95 : 0.72 + 0.28 * Math.sin((u + phaseOff) * Math.PI * 2)),
      taper: (s) => Math.sin(s * Math.PI),
      color: own('rippleBands') ? ['primary', 'accent', 'secondary'] : [hot('rippleBands'), 'primary', 'accent'],
      alpha: flat ? 1 : 0.90,
      glow: soft ? 0.94 : 0.16,
      close: ribbonClose,
    });
  }

  // ---- 5. Sparkling specular water glints twinkling across the reflection path (max life 1 s divides PERIOD 2 s)
  const particleClose = { size: keys([0, 1], [0.34, 0]) };
  if (glintPerSec > 0) {
    fx.sprites({
      name: 'waterGlints', sprite: 'flare',
      rate: glintPerSec * n, life: [0.45, 1.0],
      from: {
        shape: 'box',
        w: halfSpan * 1.25,
        h: waterQuadH * 0.62,
        at: [0, -waterQuadH * 0.36],
      },
      dir: Math.PI / 2, spread: 1.4,
      speed: [0.12 * k, 0.36 * k],
      gravity: 0.78 * k,
      drag: 1.5,
      size: [0.084 * k, 0.155 * k],
      sizeOver: pix ? keys([0, 0.44], [0.22, 1], [0.72, 0.82], [1, 0]) : keys([0, 0.2], [0.24, 1], [0.74, 0.78], [1, 0]),
      alphaOver: flat ? undefined : fade(0.12, 0.34),
      rot: [-0.35, 0.35],
      spin: calm ? 0 : [-1.4, 1.4],
      color: [hot('waterGlints'), 'accent', 'primary'],
      glow: soft ? 1 : 0.24,
      close: particleClose,
    });
  }

  // ---- 6. Warm sunlit mist motes lifting gently upward from the water into the rim light (max life 1 s divides PERIOD 2 s)
  if (mistPerSec > 0) {
    fx.sprites({
      name: 'mistMotes', sprite: 'mote',
      rate: mistPerSec * n, life: [0.5, 1.0],
      from: {
        shape: 'box',
        w: halfSpan * 1.4,
        h: 0.26 * k,
        at: [0, -0.06 * k],
      },
      dir: Math.PI / 2, spread: 0.65,
      speed: [0.22 * k, 0.56 * k],
      gravity: -1.55 * k,
      drag: 0.82,
      wobble: calm ? undefined : { amp: 0.13 * k, freq: 1.6 },
      size: [0.068 * k, 0.122 * k],
      sizeOver: pix ? keys([0, 0.46], [0.2, 1], [0.74, 0.82], [1, 0]) : keys([0, 0.22], [0.22, 1], [0.74, 0.8], [1, 0]),
      alphaOver: flat ? undefined : fade(0.14, 0.34),
      color: own('mistMotes') ? ['primary', 'accent', 'secondary'] : ['accent', 'primary', 'secondary'],
      glow: soft ? 0.88 : 0.16,
      close: particleClose,
    });

    // Brief warm shimmer puff rising from the waterline when the rim light fades out (finishes cleanly inside RELEASE).
    fx.sprites({
      name: 'mistMotes', when: 'stop', sprite: 'mote',
      count: Math.max(4, Math.round(mistPerSec * 0.45)) * n, emit: 0.08,
      life: [0.16, 0.28],
      from: { shape: 'line', from: [-halfSpan * 0.72, 0.02], to: [halfSpan * 0.72, 0.02] },
      dir: Math.PI / 2, spread: 0.75,
      speed: [0.42 * k, 0.95 * k],
      gravity: -1.1 * k,
      drag: 1.4,
      size: [0.064 * k, 0.108 * k],
      sizeOver: keys([0, 0.45], [0.22, 1], [0.72, 0.78], [1, 0]),
      alphaOver: flat ? undefined : fade(0.1, 0.3),
      color: [hot('mistMotes'), 'primary', 'accent'],
      glow: soft ? 0.92 : 0.18,
    });
  }

  // ---- Gentle twilight water and light-shimmer audio cues
  fx.sound('sparkle', { at: 0.05, pitch: 0.95, volume: 0.34 });
  fx.sound('rain', { loop: true, pitch: 0.76, volume: 0.24 });
  fx.sound('whoosh', { when: 'stop', pitch: 0.84, volume: 0.38 });
}

export default defineEffect({
  id: 'light.amber-rim-light-over-water',
  title: 'Amber Rim Light Over Water',
  category: 'light',
  kind: 'reflect',
  objects: [],
  use: 'A luminous amber rim light traces a backlit horizon crest over rippling water, casting a shimmering reflection path, grazing rays, sparkling glints and rising sunlit mist. Place it at the waterline and stop it when the lighting fades.',
  find: {
    en: [
      'amber rim light over water',
      'amber rim light',
      'water rim light',
      'sunset water reflection',
      'golden hour water',
      'backlit water horizon',
      'amber water shimmer',
      'horizon rim glow',
      'warm water reflection',
    ],
    zh: [
      '水面琥珀轮廓光',
      '水波金边逆光',
      '日落水面轮廓光',
      '琥珀水面反光',
      '金色水天轮廓光',
      '水面逆光倒影',
    ],
  },
  events: ['ambient.fireflies'],
  timing: 'sustained',
  duration: PERIOD,
  attack: 0.24,
  release: RELEASE,
  center: [0, 0.08],
  extent: 2.25,
  extentMax: 3.6,
  elemental: true,
  params: {
    span: {
      default: 3.05, min: 1.9, max: 4.0,
      about: 'Horizontal width of the backlit horizon crest and reflective water surface, in world units.',
    },
    rimThickness: {
      default: 1.05, min: 0.45, max: 1.9,
      about: 'Thickness of the glowing rim-light band hugging the upper edge of the horizon crest.',
    },
    crestArch: {
      default: 0.74, min: 0.35, max: 1.15,
      about: 'Height and curvature of the backlit horizon crest rising above the waterline.',
    },
    waveFreq: {
      default: 1.0, min: 0.45, max: 1.85,
      about: 'Density of the horizontal water ripples breaking up the reflected rim light.',
    },
    shimmer: {
      default: 0.8, min: 0.15, max: 1.4,
      about: 'Liveliness of the travelling rim-light pulse and the reflected water shimmer bars.',
    },
    raySpread: {
      default: 0.85, min: 0.25, max: 1.5,
      about: 'Reach and brightness of the warm backlit atmospheric halo and fanning rays above the rim.',
    },
    glintRate: {
      default: 16, min: 0, max: 34,
      about: 'Sparkling specular glints twinkling across the reflected water path per second; 0 for none.',
    },
    mistRate: {
      default: 14, min: 0, max: 30,
      about: 'Warm sunlit mist motes drifting gently upward off the water surface per second; 0 for none.',
    },
  },
  variants: {
    goldenHour: {
      about: 'Molten amber sunset rim light blazing over deep dusk water with lively golden glints.',
      colors: ['#ffae2b', '#4a2538', '#ffe98a'],
      params: { rimThickness: 1.35, shimmer: 1.15, raySpread: 1.25, glintRate: 24 },
    },
    moonlitTide: {
      about: 'Cool silver-azure lunar rim light over crisp midnight swells with fine ripples and gentle mist.',
      colors: ['#63d2ff', '#162d59', '#d8f6ff'],
      params: { rimThickness: 0.65, crestArch: 0.55, waveFreq: 1.55, shimmer: 0.5, raySpread: 0.65, mistRate: 8 },
      pitch: 1.14,
    },
    crimsonDusk: {
      about: 'Dramatic ember-crimson twilight rim light over glassy deep-violet water with no rising mist.',
      colors: ['#ff4f2e', '#381642', '#ffc970'],
      params: { span: 3.45, crestArch: 1.05, rimThickness: 1.55, waveFreq: 0.65, raySpread: 1.35, mistRate: 0 },
      parts: { mistMotes: { off: true } },
      speed: 0.8,
      pitch: 0.85,
    },
    dawnMist: {
      about: 'Compact warm peach-gold sunrise rim skimming briskly over misty shallows for smaller scenes.',
      scale: 0.72,
      speed: 1.22,
      colors: ['#ffbe6b', '#5c3342', '#fff1bd'],
      params: { span: 2.15, rimThickness: 0.85, raySpread: 0.42, mistRate: 24, glintRate: 10 },
    },
    goldenRimSlide: {
      about: 'Sleek golden rim light sliding briskly along a low curved edge without water reflections or rays.',
      colors: ['#ffd700', '#3d2808', '#fff7c2'],
      params: { span: 3.1, rimThickness: 0.85, crestArch: 0.52, shimmer: 1.4, raySpread: 0.25, glintRate: 0, mistRate: 0 },
      parts: {
        rimHalo: { off: true },
        waterReflection: { off: true },
        rippleBands: { off: true },
        waterGlints: { off: true },
        mistMotes: { off: true },
      },
      speed: 1.35,
      pitch: 1.08,
    },
    dawnPaddyWave: {
      about: 'Wide golden-rose dawn light wave sweeping across flooded emerald paddy shallows with soft morning mist.',
      colors: ['#ffc86b', '#1f4a2c', '#fff3bd'],
      params: { span: 3.45, rimThickness: 0.92, crestArch: 0.38, waveFreq: 1.55, shimmer: 1.32, raySpread: 0.76, glintRate: 14, mistRate: 20 },
      speed: 1.15,
      pitch: 1.05,
    },
    planetHorizonRim: {
      about: 'Bright cyan-white atmospheric horizon rim glowing slowly along a wide curved planetary limb against dark space.',
      speed: 0.6,
      glow: 1.5,
      intensity: 1.1,
      colors: ['#4fd8ff', '#071124', '#f2fdff'],
      params: { span: 3.65, rimThickness: 1.65, crestArch: 0.82, shimmer: 0.55, raySpread: 0.25, glintRate: 0, mistRate: 0 },
      parts: {
        rimHalo: { off: true },
        waterReflection: { off: true },
        rippleBands: { off: true },
        waterGlints: { off: true },
        mistMotes: { off: true },
      },
      pitch: 0.78,
    },
    sunsetRidgeGlint: {
      about: 'Backlit dusk mountain ridge silhouetted against warm sundown rays with a sharp amber-gold glint and sparkling edge flares along its crest.',
      colors: ['#ff7a1f', '#24111c', '#fff3b8'],
      glow: 1.15,
      speed: 0.9,
      params: { span: 3.3, rimThickness: 0.72, crestArch: 1.15, shimmer: 1.4, raySpread: 1.1, glintRate: 18, mistRate: 0 },
      parts: {
        rimHalo: { offset: [0, 0.1], brightness: 0.78 },
        waterReflection: { off: true },
        rippleBands: { off: true },
        mistMotes: { off: true },
        waterGlints: { offset: [0, 0.7], stretch: [0.8, 0.65], size: 1.4 },
      },
      pitch: 0.94,
    },
    glassRimRipple: {
      about: 'Crystalline aqua-white light rippling along a curved glass rim with shimmering caustic ribbons and sparkling edge glints.',
      colors: ['#24b8e8', '#143f59', '#d8f8ff'],
      glow: 0.9,
      speed: 1.28,
      params: { span: 2.85, rimThickness: 0.52, crestArch: 0.48, waveFreq: 1.85, shimmer: 1.4, raySpread: 0.25, glintRate: 18, mistRate: 0 },
      parts: {
        rimHalo: { off: true },
        waterReflection: { off: true },
        mistMotes: { off: true },
        rippleBands: { offset: [0, 0.25], stretch: [0.92, 0.34], size: 0.78, colors: ['#28c4f2', '#104966', '#e6fbff'] },
        waterGlints: { offset: [0, 0.27], stretch: [0.9, 0.42], size: 0.95, colors: ['#22b8e8', '#124a68', '#ffffff'] },
      },
      pitch: 1.38,
    },
    warmAmberLeather: {
      about: 'Warm amber lamplight washing gently across a curved saddle-brown leather contour with a soft golden-amber glow.',
      colors: ['#ffbf00', '#6b3516', '#ffd966'],
      glow: 0.78,
      speed: 0.78,
      params: { span: 2.85, rimThickness: 1.08, crestArch: 0.92, shimmer: 0.38, raySpread: 0.25, glintRate: 0, mistRate: 0 },
      parts: {
        rimCrest: { colors: ['#ffbf00', '#6b3516', '#ffd966'] },
        rimHalo: { size: 0.85, brightness: 0.3, colors: ['#ffbf00', '#6b3516', '#ffd966'] },
        waterReflection: { off: true },
        rippleBands: { off: true },
        waterGlints: { off: true },
        mistMotes: { off: true },
      },
      pitch: 0.9,
    },
    dimEarthenRim: {
      about: 'Subdued ochre rim light resting faintly along a curved terracotta-brown earthen rim in low ambient light.',
      colors: ['#b57e46', '#4a2e20', '#d6b488'],
      glow: 0.36,
      intensity: 0.72,
      speed: 0.65,
      params: { span: 2.6, rimThickness: 0.62, crestArch: 0.48, shimmer: 0.24, raySpread: 0.25, glintRate: 0, mistRate: 0 },
      parts: {
        rimCrest: { colors: ['#b57e46', '#4a2e20', '#d6b488'] },
        rimHalo: { size: 0.72, brightness: 0.22, colors: ['#b57e46', '#4a2e20', '#d6b488'] },
        waterReflection: { off: true },
        rippleBands: { off: true },
        waterGlints: { off: true },
        mistMotes: { off: true },
      },
      pitch: 0.82,
    },
    lanternWaves: {
      about: 'Warm lantern lights drift above dark water as bands of reflected gold roll across the waves.',
      colors: ['#ff852c', '#102642', '#ffda78'],
      speed: 0.65,
      glow: 0.92,
      params: { span: 3.65, crestArch: 0.36, rimThickness: 0.7, waveFreq: 1.28, shimmer: 1.08, glintRate: 5, mistRate: 8 },
      parts: {
        rimCrest: { stretch: [0.92, 0.36], brightness: 0.72, colors: ['#ff9e43', '#102642', '#ffda78'] },
        rimHalo: { off: true },
        mistMotes: { size: 2.25, stretch: [1.12, 1.25], offset: [0, 0.22], colors: ['#ffe393', '#ec4916', '#ff962b'] },
        rippleBands: { colors: ['#ffda84', '#e65a18', '#ff9b30'] },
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
