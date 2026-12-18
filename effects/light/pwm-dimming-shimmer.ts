import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { pwmHalo, pwmLamp } from '../../shapes/light-pwm-dimming-shimmer.ts';

type Params =
  | 'breathPeriod'
  | 'depthRange'
  | 'warmTint'
  | 'bulbSize'
  | 'haloReach'
  | 'shimmerBands'
  | 'dustCount'
  | 'glints';

// Two seconds: exact whole frames in both stepped themes (30 at 15 fps toon, 24 at 12 fps pixel).
const PERIOD = 2;
const OPEN = 0.24;
const RELEASE = 0.55;
const UP = Math.PI / 2;

/** Swells softly on stop, then shrinks cleanly to 0 before the release ends so flat themes leave no ghost. */
function closeShut(flat: boolean): (e: number) => number {
  return (e) => {
    if (e < 0.14) return 1 + 0.06 * ease.out(e / 0.14);
    const t = Math.min(1, (e - 0.14) / 0.56);
    const s = 1.06 * (1 - ease.in(t));
    if (flat && s < 0.42) return 0;
    return s <= 0.01 ? 0 : s;
  };
}

function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  // Snap breathPeriod to whole cycles per 2 s period (1, 2, or 3 -> 2 s, 1 s, 0.67 s) so loops wrap seamlessly.
  const cycles = calm ? 1 : Math.max(1, Math.min(3, Math.round(PERIOD / fx.p.breathPeriod)));
  const depth = fx.p.depthRange;
  const warm = fx.p.warmTint;
  const bulbR = fx.p.bulbSize;
  const haloR = fx.p.haloReach;
  const bands = Math.max(1, Math.round(fx.p.shimmerBands));

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Per-play organic breath phase and cabinet glass ray lean.
  const phase = fx.rand.next();
  const introPhase = phase - (OPEN / PERIOD) * cycles;
  const rayTilt = fx.rand.range(-0.14, 0.14);

  const shut = closeShut(flat);
  const shrinkOut = { size: keys([0, 1], [0.34, 0]) };
  const haloQuad = haloR * 1.18 * k;
  const lampQuad = bulbR * 1.15 * k;
  const introScale = (u: number): number => 0.48 + 0.52 * ease.outCubic(u);
  const steady = calm ? 1 : 0;

  // ---- 1. Breathing cabinet light halo & calm rolling PWM shimmer bands (behind the glass lamp)
  fx.shape(pwmHalo, {
    name: 'halo',
    loop: false,
    dur: OPEN,
    pos: [0, bulbR * 0.14 * k],
    size: (u) => haloQuad * introScale(u),
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.78,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { cycles: (OPEN / PERIOD) * cycles, depth, bands, warm, phase: introPhase, steady },
  });
  fx.shape(pwmHalo, {
    name: 'halo',
    at: OPEN,
    pos: [0, bulbR * 0.14 * k],
    size: haloQuad,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.78,
    p: { cycles, depth, bands, warm, phase, steady },
    close: { size: shut },
  });

  fx.light({
    name: 'halo',
    at: OPEN,
    pos: [0, bulbR * 0.16],
    color: 'primary',
    intensity: (u) => {
      const wave = 0.5 - 0.5 * Math.cos((u * cycles + phase) * TAU);
      const b = calm ? 0.82 : 1 - depth * (1 - wave);
      return (0.6 + 0.9 * b) * (0.65 + 0.35 * warm);
    },
    radius: haloR * 2.5 + 1,
    close: { alpha: keys([0, 1], [0.15, 1.1], [0.85, 0]) },
  });

  // ---- 2. Soft expanding breath ring pulsing outward on each swell crest
  const ringPeriod = PERIOD / cycles;
  const ringQuad = haloR * 1.06 * k;
  if (flat) {
    fx.shape(solidRing, {
      name: 'pulseRing',
      at: OPEN,
      dur: ringPeriod,
      pos: [0, bulbR * 0.14 * k],
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: {
        radius: (u) => 0.3 + 0.58 * ease.outCubic(u),
        width: (u) => 0.08 * chunk * (1 - 0.4 * depth) * keys([0, 0], [0.18, 1], [0.82, 0], [1, 0])(u),
      },
      close: { size: shut },
    });
  } else {
    fx.shape(ring, {
      name: 'pulseRing',
      at: OPEN,
      dur: ringPeriod,
      pos: [0, bulbR * 0.14 * k],
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      glow: 0.72,
      alpha: (u) => (0.28 + 0.45 * (1 - depth * 0.3)) * keys([0, 0], [0.22, 1], [0.85, 0], [1, 0])(u),
      p: {
        radius: (u) => 0.3 + 0.54 * ease.outCubic(u),
        width: ramp(0.09, 0.025, ease.out),
        bloom: 0.65,
      },
      close: { size: shut },
    });
  }

  // ---- 3. Paired curved cabinet-glass reflection sheen streaks gliding gently beside the bulb
  const rayBaseW = (0.075 + 0.03 * chunk) * Math.min(1.2, 0.55 + 0.45 * bulbR) * k;
  const rayAlpha = flat ? 1 : 0.78;
  for (const side of [-1, 1] as const) {
    fx.ribbon({
      name: 'rays',
      at: OPEN,
      segments: 14,
      path: (s) => {
        const y = (-0.52 + 1.24 * s) * bulbR * k;
        const arch = Math.sin(s * Math.PI) * 0.18 * bulbR * k;
        return [side * (0.62 * bulbR * k + arch) + rayTilt * y * 0.25, y + bulbR * 0.12 * k];
      },
      head: (u) => {
        const p = (u * cycles + phase) % 1;
        return clamp01(p * 1.3);
      },
      tail: (u) => {
        const p = (u * cycles + phase) % 1;
        return clamp01((p - 0.3) * 1.3);
      },
      width: (u) => {
        const p = (u * cycles + phase) % 1;
        return rayBaseW * Math.sin(p * Math.PI);
      },
      taper: (s) => Math.sin(s * Math.PI),
      color: ['core', 'accent', 'primary'],
      alpha: rayAlpha,
      glow: 0.85,
      close: { size: keys([0, 1], [0.24, 0]), alpha: keys([0, 1], [0.24, 0]) },
    });
  }

  // ---- 4. Small glass display-cabinet bulb, coiled glowing filament, and hidden PWM controller base
  fx.shape(pwmLamp, {
    name: 'lamp',
    loop: false,
    dur: OPEN,
    size: (u) => lampQuad * introScale(u),
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: 0.58,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { cycles: (OPEN / PERIOD) * cycles, depth, warm, phase: introPhase, steady },
  });
  fx.shape(pwmLamp, {
    name: 'lamp',
    at: OPEN,
    size: lampQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: 0.58,
    p: { cycles, depth, warm, phase, steady },
    close: { size: shut },
  });

  // ---- 5. Warm cabinet dust motes drifting gently downward through the lamp light (max life 1 s divides 2 s)
  const dustRate = fx.p.dustCount * fx.intensity;
  if (dustRate > 0) {
    fx.sprites({
      name: 'dust',
      sprite: 'mote',
      rate: dustRate,
      life: [0.5, 1],
      from: { shape: 'box', w: haloR * 1.55, h: haloR * 1.15, at: [0, bulbR * 0.25] },
      dir: -UP,
      spread: 1.4,
      speed: [0.18, 0.55],
      drag: 1.5,
      gravity: 0.9,
      wobble: calm ? undefined : { amp: 0.14, freq: 1.8 },
      size: [0.068, 0.11],
      sizeOver: pix ? keys([0, 0.35], [0.22, 1], [0.76, 0.8], [1, 0]) : bump(0.32),
      alphaOver: pix ? undefined : fade(0.15, 0.38),
      color: ['accent', 'primary', 'secondary'],
      glow: 0.85,
      close: shrinkOut,
    });
  }

  // ---- 6. Soft buoyant warmth glints lifting gently off the bulb crest (max life 1 s divides 2 s)
  const glintRate = fx.p.glints * fx.intensity;
  if (glintRate > 0) {
    fx.sprites({
      name: 'glints',
      sprite: 'flare',
      rate: glintRate,
      life: [0.5, 1],
      from: { shape: 'ring', r: bulbR * 0.52, at: [0, bulbR * 0.18] },
      dir: UP,
      spread: 1.6,
      speed: [0.28, 0.85],
      drag: 1.6,
      gravity: -1.15,
      size: [0.088, 0.15],
      sizeOver: pix ? keys([0, 0.4], [0.25, 1], [0.75, 0.75], [1, 0]) : bump(0.28),
      alphaOver: pix ? undefined : fade(0.15, 0.36),
      rot: pix ? 0 : [-0.35, 0.35],
      spin: pix || calm ? 0 : [-1.5, 1.5],
      color: ['core', 'accent', 'primary'],
      glow: 0.92,
      close: shrinkOut,
    });
  }

  // ---- 7. Gentle closing ember-settling pop on stop
  if (glintRate > 0) {
    fx.sprites({
      name: 'glints',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(3, Math.round(fx.p.glints * 0.45)) * fx.intensity,
      emit: 0.08,
      life: [0.18, 0.28],
      from: { shape: 'disc', r: bulbR * 0.45, at: [0, bulbR * 0.15] },
      dir: UP,
      spread: 1.8,
      speed: [0.6, 1.4],
      drag: 2.5,
      gravity: -0.9,
      size: [0.06, 0.1],
      sizeOver: keys([0, 1], [0.72, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0),
      color: ['core', 'accent', 'primary'],
      glow: 0.9,
    });
  }

  fx.sound('pop', { loop: false, volume: 0.45, pitch: 1.3 });
  fx.sound('charge', { loop: true, volume: 0.22, pitch: 0.85 });
  fx.sound('pop', { when: 'stop', volume: 0.4, pitch: 0.9 });
}

export default defineEffect({
  id: 'light.pwm-dimming-shimmer',
  title: 'PWM Dimming Shimmer',
  category: 'light',
  kind: 'glow',
  objects: ['lamp'],
  use: 'A small glass filament lamp in a display cabinet breathes gently under pulse-width dimming control, keeping a warm glow between slow swells until switched off.',
  find: {
    en: ['pwm dimming shimmer', 'dimmer lamp', 'breathing bulb', 'filament lamp', 'cabinet light', 'warm glow', 'soft dimmer', 'display lamp'],
    zh: ['脉宽调光微闪', '呼吸灯', '灯丝微光', '展示柜灯光', '调光灯泡', '柔和暖光'],
  },
  events: ['ambient.dust', 'ambient.fireflies', 'objective'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 2.05,
  // At max haloReach (2.35), bulbSize (1.75), dustCount (30) and glints (22), all shapes and particles stay inside 3.5 units.
  extentMax: 3.5,
  elemental: true,
  source: 'pwm-dimming-shimmer/pwm-filament-breath-cabinet',
  params: {
    breathPeriod: {
      default: 2, min: 0.67, max: 2,
      about: 'Seconds per smooth dimming breath cycle; snapped to whole cycles per 2 s loop (2 s, 1 s or 0.67 s) so the loop never jumps.',
    },
    depthRange: { default: 0.62, min: 0.2, max: 0.88, about: 'How deeply the lamp dims between swells: 0.2 holds nearly steady, 0.88 dips to a low ember floor.' },
    warmTint: { default: 1, min: 0.25, max: 2, about: 'Warmth balance of the glowing filament, glass sheen and surrounding cabinet halo.' },
    bulbSize: { default: 1.15, min: 0.65, max: 1.75, about: 'Half-size of the glass cabinet lamp and controller base in units.' },
    haloReach: { default: 1.55, min: 0.85, max: 2.35, about: 'Radius of the breathing cabinet halo and pulse ring surrounding the lamp in units.' },
    shimmerBands: { default: 3, min: 1, max: 6, about: 'Number of calm rolling PWM luminance bands drifting through the halo; rounded to a whole number.' },
    dustCount: { default: 12, min: 0, max: 30, about: 'Warm cabinet dust motes drifting slowly through the light per second; 0 for none.' },
    glints: { default: 8, min: 0, max: 22, about: 'Soft buoyant warmth glints lifting off the lamp crest per second; 0 for none.' },
  },
  variants: {
    amberCabinet: {
      about: 'A warm tungsten display-cabinet lamp with a honey-amber filament, brass base, slow two-second breath and drifting dust.',
      colors: ['#ffaa33', '#7a3e12', '#fff0a8', '#fffbe6'],
      params: { breathPeriod: 2, depthRange: 0.68, warmTint: 1.7, haloReach: 1.85, dustCount: 18 },
    },
    phosphorLab: {
      about: 'A cool workbench LED driver lamp breathing every second with vivid cyan-mint shimmer bands and no dust.',
      colors: ['#4af2d8', '#1d4c6e', '#d6fffa', '#ffffff'],
      params: { breathPeriod: 1, shimmerBands: 5, warmTint: 0.45, dustCount: 0, glints: 14 },
    },
    nightEmber: {
      about: 'A quiet bedside nursery bulb dipping deeply to a cosy coral ember with a compact halo and calm settling dust.',
      colors: ['#ff6e54', '#5c1d28', '#ffcca8', '#fff2e6'],
      speed: 0.75,
      params: { bulbSize: 0.85, haloReach: 1.1, depthRange: 0.84, shimmerBands: 1, glints: 0 },
    },
    gallerySpot: {
      about: 'A bright museum-case showcase lamp with a large glass globe, broad golden wash and lively rising warmth glints.',
      colors: ['#ffd966', '#8a6b28', '#ffffff', '#fffff2'],
      params: { bulbSize: 1.5, haloReach: 2.15, depthRange: 0.45, warmTint: 1.5, glints: 20, dustCount: 16 },
    },
    warmNestGlow: {
      about: 'A soft lamp-free golden-amber glow that cradles a cosy nest, dimming deeply to a quiet hush with gently settling warm motes.',
      colors: ['#ff9f2e', '#6e2d0a', '#ffb83d', '#ffebc2'],
      speed: 0.72,
      stretch: [1.18, 0.88],
      params: { breathPeriod: 2, depthRange: 0.84, warmTint: 1.85, bulbSize: 0.95, haloReach: 1.75, shimmerBands: 1, dustCount: 9, glints: 0 },
      parts: { lamp: { off: true }, rays: { off: true } },
    },
    warmGasBands: {
      about: 'Horizontal warm ochre and rust gas bands rolling and pulsing softly with golden light across a wide lamp-free glow.',
      colors: ['#ffaa3b', '#8c2d0e', '#ffd980', '#fff4d1'],
      speed: 0.85,
      stretch: [1.52, 0.92],
      intensity: 1.2,
      glow: 1.25,
      params: { breathPeriod: 2, depthRange: 0.72, warmTint: 1.95, bulbSize: 0.85, haloReach: 2.15, shimmerBands: 6, dustCount: 0, glints: 0 },
      parts: { lamp: { off: true }, rays: { off: true }, pulseRing: { off: true } },
    },
    slowDimmingWave: {
      about: 'A slow, hushed twilight light wave expanding and dimming gently outward without a lamp or stray sparks.',
      colors: ['#6ec6ff', '#1c4078', '#b8e4ff', '#f2faff'],
      speed: 0.55,
      stretch: [1.2, 0.92],
      glow: 1.25,
      params: { breathPeriod: 2, depthRange: 0.82, warmTint: 0.6, bulbSize: 0.85, haloReach: 1.65, shimmerBands: 3, dustCount: 0, glints: 0 },
      parts: { lamp: { off: true }, rays: { off: true }, pulseRing: { brightness: 1.35 } },
    },
    dawnDimmingLamp: {
      about: 'A warm amber filament lamp dimming deeply inside a wide rose-peach and morning-pink dawn light wash with gentle drifting dust.',
      colors: ['#ff9624', '#6e2c0a', '#ffd48a', '#fff2d6'],
      speed: 0.65,
      glow: 1.15,
      params: { breathPeriod: 2, depthRange: 0.88, warmTint: 1.6, bulbSize: 0.95, haloReach: 2.1, shimmerBands: 2, dustCount: 12, glints: 0 },
      parts: {
        halo: { colors: ['#ff7f54', '#d66fa0', '#ffdf9e'], stretch: [1.38, 1.05], offset: [0, 0.16], brightness: 1.25, saturation: 1.35 },
        lamp: { colors: ['#ff9620', '#6e2c0a', '#ffd07a', '#fff0c2'] },
        rays: { off: true },
        pulseRing: { off: true },
        dust: { colors: ['#ffd6a8', '#ff9878', '#f0a8c8'] },
      },
    },
    paleDiscShimmer: {
      about: 'A flattened, pulsing pale pearl-ice shimmer cushion and soft rim ring breathing gently beneath a disc or puck.',
      colors: ['#a4d8f8', '#4a78a3', '#d8f0ff', '#f5fbff'],
      speed: 1.15,
      stretch: [1.52, 0.56],
      intensity: 1.15,
      glow: 1.15,
      params: { breathPeriod: 1, depthRange: 0.58, warmTint: 0.9, bulbSize: 0.65, haloReach: 1.65, shimmerBands: 4, dustCount: 0, glints: 0 },
      parts: {
        lamp: { off: true },
        rays: { off: true },
        halo: { saturation: 1.15 },
        pulseRing: { brightness: 1.25, size: 0.96 },
      },
    },
    dimmingWarmGlow: {
      about: 'A simple, lamp-free warm amber glow that dims deeply into darkness with no rings, sparks or drifting dust.',
      colors: ['#ff9824', '#4d1a05', '#ffbe55', '#ffdf99'],
      speed: 0.65,
      glow: 1.0,
      params: { breathPeriod: 2, depthRange: 0.88, warmTint: 1.9, bulbSize: 0.85, haloReach: 1.9, shimmerBands: 1, dustCount: 0, glints: 0 },
      parts: {
        lamp: { off: true },
        rays: { off: true },
        pulseRing: { off: true },
        halo: { brightness: 1.02, saturation: 1.25 },
      },
    },
    emberSheddingLamp: {
      about: 'A deeply dimming amber filament lamp shedding a shower of glowing orange-red embers into the dark around it.',
      colors: ['#ff6a1a', '#4a1408', '#ffad42', '#ffe6a3'],
      speed: 0.72,
      glow: 1.05,
      params: { breathPeriod: 2, depthRange: 0.88, warmTint: 1.85, bulbSize: 1.05, haloReach: 1.65, shimmerBands: 1, dustCount: 30, glints: 8 },
      parts: {
        rays: { off: true },
        pulseRing: { off: true },
        halo: { colors: ['#e65c14', '#421004', '#ff9c38', '#ffd27a'], brightness: 1.0, saturation: 1.25 },
        lamp: { colors: ['#ff7824', '#4d180a', '#ffba52', '#ffebb0'] },
        dust: { colors: ['#ff5a10', '#d92604', '#ff9922', '#ffbe55'], brightness: 1.15, saturation: 1.5, size: 1.45 },
        glints: { colors: ['#ff6a14', '#cc2204', '#ff9e2c', '#ffcc5c'], brightness: 1.05, saturation: 1.45, size: 0.9 },
      },
    },
    forgeBreath: {
      about: 'A wide bed of orange forge light swells and cools to ember red as a few sparks drift upward.',
      colors: ['#ff7006', '#a82002', '#ff9520', '#ff990d'],
      speed: 0.78,
      stretch: [1.32, 0.78],
      glow: 1.15,
      intensity: 1.15,
      params: { breathPeriod: 2, depthRange: 0.8, warmTint: 1.85, bulbSize: 1.35, haloReach: 2.15, shimmerBands: 1, dustCount: 0, glints: 5 },
      parts: {
        lamp: { off: true },
        rays: { off: true },
        pulseRing: { off: true },
        halo: { brightness: 1.35, saturation: 1.4 },
        glints: { colors: ['#ff5b0a', '#af1903', '#ff8b16', '#ffb536'], size: 1.05 },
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
