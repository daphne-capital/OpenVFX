import { bump, defineEffect, ease, fade, fall, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { balladCore, balladVeil } from '../../shapes/energy-ballad-rain-veil.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'veilWidth'
  | 'veilHeight'
  | 'dropDensity'
  | 'glowCore'
  | 'breathLength'
  | 'strandCount'
  | 'ribbonWave'
  | 'shimmerAmount'
  | 'cascadeForce';

// Two seconds: exact 30 frames at 15 fps (toon) and 24 frames at 12 fps (pixel), so stepped themes loop cleanly.
const PERIOD = 2;
// Seconds the sung opening chord takes to unfurl the rain veil.
const OPEN = 0.35;
// Seconds the release takes after stop(): enough time for the suspended drops to cascade downward and finish cleanly.
const RELEASE = 0.75;
// Extra quad room on soft rings so their outer halo never clips against the quad edge.
const ROOM = 1.2;
const DOWN = -Math.PI / 2;
const UP = Math.PI / 2;

/** Both full and reduced-motion versions share one builder; `calm` steadies the sway and waves while keeping the veil legible. */
function make(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.veilWidth;
  const H = fx.p.veilHeight;
  const halfW = W * 0.5;
  const halfH = H * 0.5;
  const k = Math.sqrt(fx.intensity);
  const density = fx.p.dropDensity;
  const coreScale = fx.p.glowCore;
  const breath = fx.p.breathLength;
  const strands = Math.round(fx.p.strandCount);
  const waveScale = fx.p.ribbonWave;
  const shimmerRate = fx.p.shimmerAmount * fx.intensity;
  const cascade = fx.p.cascadeForce;
  const phase = fx.rand.next();

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const breathe = pulse(1);

  // Curtain quad size: leaves a soft margin around the 0.86 x 0.86 arched silhouette inside the shader.
  const quadW = halfW / 0.86;
  const quadH = halfH / 0.86;
  const ringR = Math.max(halfW, halfH) * (0.76 + 0.14 * breath);

  const veilBase = {
    strands,
    sway: calm ? 0.015 : 0.072 * (0.65 + 0.35 * breath),
    breath,
    coreGlow: coreScale,
    beads: 0.62 + 0.48 * density,
    phase,
    solid: flat ? 1 : 0,
  };

  // ---- 1. Opening & Standing Curtain: the sung note unfurls an arched veil of silky water filaments and beads.
  fx.shape(balladVeil, {
    name: 'curtain',
    loop: false,
    dur: OPEN,
    size: [quadW, quadH],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.62 : 0.16,
    alpha: (u) => (u < 1 ? (flat ? 1 : fade(0.16, 0)(u)) : 0),
    p: { ...veilBase, unfurl: ramp(0.14, 1, ease.outCubic) },
  });

  // Standing curtain: loops seamlessly every 2 s; on stop() it releases cleanly as the cascading drops break free.
  fx.shape(balladVeil, {
    name: 'curtain',
    at: OPEN,
    size: [quadW, quadH],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.62 : 0.16,
    p: { ...veilBase, unfurl: 1 },
    close: {
      size: keys([0, 1], [0.1, 1.04], [0.42, 0]),
      p: {
        unfurl: keys([0, 1], [0.4, 0]),
        coreGlow: keys([0, 1.15], [0.3, 0]),
      },
    },
  });

  // ---- 2. Inner glowing breath heart (warm lamplight in soft themes, crisp harmonic star in flat themes) + light.
  const coreQuad = (0.36 + 0.22 * coreScale) * Math.min(halfW, halfH);
  const coreParams = {
    radius: 0.56,
    pulse: (calm ? 0.15 : 0.4) * breath,
    solid: flat ? 1 : 0,
  };
  fx.shape(balladCore, {
    name: 'glowCore',
    loop: false,
    dur: OPEN,
    size: (u) => coreQuad * (0.12 + 0.88 * ease.outBack(u)),
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 0.82 : 0.22,
    alpha: (u) => (u < 1 ? (flat ? 1 : fade(0.14, 0)(u)) : 0),
    p: coreParams,
  });
  fx.shape(balladCore, {
    name: 'glowCore',
    at: OPEN,
    size: coreQuad,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 0.82 : 0.22,
    p: coreParams,
    close: { size: keys([0, 1], [0.1, 1.14], [0.38, 0]) },
  });
  fx.light({
    name: 'glowCore',
    at: OPEN,
    color: 'primary',
    intensity: (u) => (0.52 + 0.32 * coreScale) * (0.82 + 0.24 * breath * breathe(u)),
    radius: Math.max(W, H) * 1.4,
    close: { alpha: keys([0, 1], [0.14, 1.2], [0.55, 0]) },
  });
  fx.light({
    name: 'glowCore',
    loop: false,
    dur: OPEN,
    color: 'primary',
    intensity: ramp(0.2, 0.52 + 0.32 * coreScale, ease.out),
    radius: Math.max(W, H) * 1.3,
  });

  // ---- 3. Sweeping harmonic musical ribbons weaving across and slightly beyond the rain curtain.
  const ribbonSpecs = [
    { yOff: halfH * 0.34, span: 1.06, dir: 1, cycles: 1.5, phaseOff: 0, widthMul: 1.05, color: ['core', 'accent', 'primary'] as const },
    { yOff: 0, span: 1.12, dir: -1, cycles: 1.0, phaseOff: 1.4, widthMul: 0.9, color: ['primary', 'accent', 'core'] as const },
    { yOff: -halfH * 0.32, span: 1.02, dir: 1, cycles: 2.0, phaseOff: 2.8, widthMul: 0.82, color: ['secondary', 'accent', 'core'] as const },
  ];
  const ribbonW = (0.075 + 0.05 * waveScale) * (flat ? 1.15 : 1);
  const ribbonAmp = Math.min(halfH * 0.30, (0.16 + 0.14 * waveScale) * (calm ? 0.45 : 1));
  const ribbonClose = {
    size: keys([0, 1], [0.12, 1.18], [0.34, 0]),
    alpha: keys([0, 1], [0.34, 1], [0.36, 0]),
  };

  for (const rb of ribbonSpecs) {
    const wavePath = (s: number, u: number, spanScale = 1): Vec2 => {
      const x = (s * 2 - 1) * halfW * rb.span * spanScale;
      const travel = calm ? 0 : rb.dir * u * TAU;
      const env = Math.sin(s * Math.PI);
      const y =
        rb.yOff +
        Math.sin(s * rb.cycles * TAU - travel + phase * TAU + rb.phaseOff) * ribbonAmp * (0.3 + 0.7 * env) +
        Math.cos(u * TAU + rb.phaseOff) * 0.04 * breath * halfH;
      return [x, y];
    };
    fx.ribbon({
      name: 'ribbons',
      loop: false,
      dur: OPEN,
      path: (s, u) => wavePath(s, 0, 0.2 + 0.8 * ease.outCubic(u)),
      head: ramp(0.12, 1, ease.outCubic),
      tail: 0,
      width: (u) => (u < 1 ? ribbonW * rb.widthMul * (0.35 + 0.65 * ease.out(u)) : 0),
      taper: (s) => 0.12 + 0.88 * Math.sin(s * Math.PI),
      color: rb.color,
      alpha: flat ? 1 : 0.88,
      glow: soft ? 0.9 : 0.22,
      segments: 24,
    });
    fx.ribbon({
      name: 'ribbons',
      at: OPEN,
      path: (s, u) => wavePath(s, u, 1),
      head: 1,
      tail: 0,
      width: (u) => ribbonW * rb.widthMul * (0.86 + 0.18 * breath * breathe(u)),
      taper: (s) => 0.12 + 0.88 * Math.sin(s * Math.PI),
      color: rb.color,
      alpha: flat ? 1 : (u) => 0.78 + 0.18 * breathe(u),
      glow: soft ? 0.9 : 0.22,
      segments: 28,
      close: ribbonClose,
    });
  }

  // ---- 4. Sung note resonance rings (opening chord, rhythmic breath pulse, and release wave on stop).
  const ringQuad = ringR * (flat ? 1 : ROOM);
  const ringScale = flat ? 1 : 1 / ROOM;
  if (flat) {
    fx.shape(solidRing, {
      name: 'noteRing',
      loop: false,
      dur: 0.42,
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0,
      p: { radius: ramp(0.14, 0.88, ease.outCubic), width: ramp(0.075 * chunk, 0) },
    });
    fx.shape(solidRing, {
      name: 'noteRing',
      at: OPEN,
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      color3: 'secondary',
      glow: 0,
      p: {
        radius: (u) => 0.24 + 0.64 * ease.out(Math.max(0, (u - 0.15) / 0.85)),
        width: keys([0, 0], [0.15, 0], [0.22, 0.055 * chunk * (0.7 + 0.3 * breath)], [0.88, 0]),
      },
      close: { size: keys([0, 1], [0.28, 0]) },
    });
    fx.shape(solidRing, {
      name: 'noteRing',
      when: 'stop',
      dur: 0.32,
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0,
      p: { radius: ramp(0.28, 0.94, ease.outCubic), width: ramp(0.085 * chunk, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'noteRing',
      loop: false,
      dur: 0.42,
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0.85,
      alpha: fall(0.2, ease.out),
      p: { radius: ramp(0.14 * ringScale, 0.88 * ringScale, ease.outCubic), width: ramp(0.12 * ringScale, 0.025 * ringScale, ease.out) },
    });
    fx.shape(ring, {
      name: 'noteRing',
      at: OPEN,
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      color3: 'secondary',
      glow: 0.78,
      alpha: keys([0, 0], [0.15, 0], [0.32, 0.45 + 0.2 * Math.min(1, breath * 0.6)], [0.95, 0]),
      p: {
        radius: (u) => (0.24 + 0.64 * ease.out(Math.max(0, (u - 0.15) / 0.85))) * ringScale,
        width: ramp(0.08 * ringScale, 0.02 * ringScale, ease.out),
        bloom: 0.75,
      },
      close: { size: keys([0, 1], [0.3, 0]) },
    });
    fx.shape(ring, {
      name: 'noteRing',
      when: 'stop',
      dur: 0.32,
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0.9,
      alpha: keys([0, 0.7], [0.22, 0.9], [1, 0]),
      p: { radius: ramp(0.28 * ringScale, 0.94 * ringScale, ease.outCubic), width: ramp(0.11 * ringScale, 0.02 * ringScale, ease.out) },
    });
  }

  // ---- 5. Suspended glowing water drops (slow buoyant drift in mid-air) + cascading waterfall on stop().
  const holdDropSize = pix ? keys([0, 0.35], [0.16, 1], [0.76, 0.85], [1, 0]) : keys([0, 0.25], [0.16, 1], [0.78, 0.85], [1, 0.15]);
  const holdDropAlpha = pix ? undefined : fade(0.14, 0.3);
  const quickShrink = { size: keys([0, 1], [0.22, 0]) };
  const pixThin = pix ? 0.74 : 1;

  // Suspended teardrops drifting gently in slow motion under real gravity + high drag so they respond to gravity & wind.
  fx.sprites({
    name: 'drops',
    sprite: 'drop',
    rate: 16 * density * fx.intensity * pixThin,
    life: [0.65, 1.0],
    from: { shape: 'box', w: W * 0.86, h: H * 0.74, at: [0, H * 0.05] },
    dir: DOWN,
    spread: 0.12,
    speed: [0.06 * cascade, 0.18 * cascade],
    gravity: 1.3 * cascade,
    drag: 3.5,
    size: [0.065, 0.105],
    aspect: [1.05, 1.38],
    rot: 'velocity',
    sizeOver: holdDropSize,
    alphaOver: holdDropAlpha,
    wobble: calm ? { amp: 0.02, freq: 0.6 } : { amp: 0.08, freq: 1.2 },
    color: ['core', 'primary', 'secondary'],
    glow: soft ? 0.85 : 0.2,
    close: quickShrink,
  });

  // Luminous themed water-beads alongside the teardrops so Styling.shapes reaches this part cleanly.
  fx.sprites({
    name: 'drops',
    sprite: 'mote',
    rate: 11 * density * fx.intensity * pixThin,
    life: [0.5, 1.0],
    from: { shape: 'box', w: W * 0.84, h: H * 0.76, at: [0, H * 0.03] },
    dir: DOWN,
    spread: 0.18,
    speed: [0.05 * cascade, 0.15 * cascade],
    gravity: 0.9 * cascade,
    drag: 3.6,
    size: [0.055, 0.09],
    sizeOver: holdDropSize,
    alphaOver: holdDropAlpha,
    wobble: calm ? { amp: 0.015, freq: 0.5 } : { amp: 0.06, freq: 1.0 },
    color: ['core', 'secondary', 'primary'],
    glow: soft ? 0.92 : 0.2,
    close: quickShrink,
  });

  // On stop(): the sung note releases and the suspended drops cascade downward in a gleaming shower, finishing by 0.60 s.
  const cascadeShrink = keys([0, 0.72], [0.16, 1], [0.74, 0.86], [1, 0]);
  fx.sprites({
    name: 'drops',
    when: 'stop',
    sprite: 'drop',
    count: 34 * density * k,
    emit: 0.14,
    life: [0.3, 0.44],
    from: { shape: 'box', w: W * 0.92, h: H * 0.64, at: [0, H * 0.14] },
    dir: DOWN,
    spread: 0.14,
    speed: [1.15 * cascade, 2.25 * cascade],
    gravity: 7.6 * cascade,
    drag: 2.3,
    size: [0.072, 0.115],
    aspect: [1.15, 1.6],
    rot: 'velocity',
    sizeOver: cascadeShrink,
    alphaOver: pix ? undefined : fade(0.05, 0.24),
    color: ['core', 'primary', 'secondary'],
    glow: soft ? 0.9 : 0.22,
  });

  // Sleek falling rain-streaks accelerating through the release cascade.
  fx.sprites({
    name: 'drops',
    when: 'stop',
    sprite: 'spark',
    count: 22 * density * k,
    emit: 0.13,
    life: [0.26, 0.39],
    from: { shape: 'box', w: W * 0.9, h: H * 0.6, at: [0, H * 0.16] },
    dir: DOWN,
    spread: 0.12,
    speed: [1.5 * cascade, 2.6 * cascade],
    gravity: 8.8 * cascade,
    drag: 2.3,
    size: [0.048, 0.075],
    aspect: [2.2, 3.6],
    rot: 'velocity',
    sizeOver: cascadeShrink,
    alphaOver: pix ? undefined : fade(0.05, 0.24),
    color: ['core', 'accent', 'primary'],
    glow: soft ? 1 : 0.22,
  });

  // Delicate splash droplets hopping along the lower hem as the released rain lands (all done by 0.58 s).
  fx.sprites({
    name: 'drops',
    when: 'stop',
    at: 0.2,
    sprite: 'mote',
    count: 18 * density * k,
    emit: 0.18,
    life: [0.14, 0.2],
    from: { shape: 'box', w: W * 0.88, h: 0.22, at: [0, -halfH * 0.96] },
    dir: UP,
    spread: 1.5,
    speed: [0.6, 1.35],
    gravity: 5.5 * cascade,
    drag: 1.8,
    size: [0.058, 0.09],
    sizeOver: keys([0, 0.5], [0.2, 1], [1, 0]),
    alphaOver: pix ? undefined : fade(0.08, 0.38),
    color: ['core', 'secondary'],
    glow: soft ? 0.88 : 0.2,
  });

  // ---- 6. Buoyant rising harmonic sparkles drifting gently upward through the rain veil.
  if (shimmerRate > 0) {
    fx.sprites({
      name: 'shimmer',
      sprite: 'flare',
      rate: shimmerRate * 0.65 * pixThin,
      life: [0.6, 1.0],
      from: { shape: 'box', w: W * 0.94, h: H * 0.7, at: [0, -H * 0.06] },
      dir: UP,
      spread: 0.35,
      speed: [0.12, 0.38],
      gravity: -0.95,
      drag: 1.8,
      size: [0.09, 0.155],
      sizeOver: pix ? keys([0, 0.35], [0.22, 1], [0.75, 0.85], [1, 0]) : bump(0.35),
      alphaOver: pix ? undefined : bump(0.35),
      spin: calm ? 0 : [-2.2, 2.2],
      wobble: calm ? { amp: 0.02, freq: 0.6 } : { amp: 0.1, freq: 1.1 },
      color: ['core', 'accent', 'secondary'],
      glow: soft ? 1 : 0.22,
      close: quickShrink,
    });
    fx.sprites({
      name: 'shimmer',
      sprite: 'mote',
      rate: shimmerRate * 0.35 * pixThin,
      life: [0.5, 1.0],
      from: { shape: 'box', w: W * 0.92, h: H * 0.72, at: [0, -H * 0.05] },
      dir: UP,
      spread: 0.45,
      speed: [0.15, 0.42],
      gravity: -1.1,
      drag: 1.6,
      size: [0.055, 0.088],
      sizeOver: holdDropSize,
      alphaOver: holdDropAlpha,
      wobble: calm ? { amp: 0.015, freq: 0.5 } : { amp: 0.08, freq: 1.0 },
      color: ['accent', 'primary'],
      glow: soft ? 0.95 : 0.2,
      close: quickShrink,
    });
  }

  // ---- Audio and camera feel.
  fx.sound('heal', { volume: 0.55, pitch: 1.12 });
  fx.sound('rain', { loop: true, volume: 0.42 });
  fx.sound('whoosh', { when: 'stop', volume: 0.52, pitch: 0.95 });
  fx.sound('sparkle', { when: 'stop', at: 0.06, volume: 0.45 });
  if (!calm) {
    fx.feel({ zoom: 0.012 });
    fx.feel({ when: 'stop', shake: 0.055 });
  }
}

export default defineEffect({
  id: 'energy.ballad-rain-veil',
  title: 'Ballad Rain Veil',
  category: 'energy',
  use: 'A sung musical note suspends a shimmering curtain of glowing water drops and harmonic ribbons in mid-air; stop it to release the note and let the drops cascade downward.',
  find: {
    en: ['ballad rain veil', 'sound magic', 'singing rain', 'harmonic curtain', 'water veil', 'suspended rain', 'bard barrier', 'musical rain'],
    zh: ['歌谣雨幕', '音律水幕', '悬浮雨帘', '吟唱水幕', '声波雨帘'],
  },
  events: ['shield.on', 'buff.defense', 'weather.rain'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.1,
  center: [0, -0.12],
  extentMax: 2.7,
  elemental: true,
  source: 'ballad-rain-veil/ballad-breath-curtain',
  params: {
    veilWidth: { default: 2.5, min: 1.5, max: 3.5, about: 'Horizontal span of the suspended rain curtain in units.' },
    veilHeight: { default: 2.4, min: 1.5, max: 3.4, about: 'Vertical height of the hanging rain curtain in units.' },
    dropDensity: { default: 1, min: 0.3, max: 2.2, about: 'Density of suspended water drops during the note and cascading drops on release.' },
    glowCore: { default: 1, min: 0.3, max: 1.7, about: 'Size and radiance of the glowing harmonic heart inside the curtain.' },
    breathLength: { default: 1, min: 0.3, max: 2, about: 'Depth and reach of each sung breath swell across the veil, core and resonance rings.' },
    strandCount: { default: 9, min: 5, max: 15, about: 'Number of hanging water columns pleated across the curtain; rounded to a whole number.' },
    ribbonWave: { default: 1, min: 0.25, max: 2.2, about: 'Amplitude and thickness of the harmonic musical ribbons weaving across the veil.' },
    shimmerAmount: { default: 10, min: 0, max: 24, about: 'Buoyant musical sparkles rising through the veil per second; 0 for none.' },
    cascadeForce: { default: 1, min: 0.4, max: 1.8, about: 'Downward pull of the water drops in suspension and when the note releases on stop.' },
  },
  variants: {
    lullaby: {
      about: 'A hushed moonlit veil: a narrower, slower curtain with soft waves and sparse drops for a quiet sanctuary.',
      colors: ['#9ec8ff', '#3a5fa8', '#e6f4ff'],
      speed: 0.7,
      volume: 0.65,
      params: { veilWidth: 1.7, dropDensity: 0.55, ribbonWave: 0.5, shimmerAmount: 6, breathLength: 0.65 },
    },
    aria: {
      about: 'A soaring golden crescendo: a wide, radiant curtain with bold harmonic ribbons, dense drops and a glowing heart.',
      colors: ['#ffd24c', '#c96a12', '#fff4b8'],
      glow: 1.25,
      params: { veilWidth: 3.2, veilHeight: 2.9, glowCore: 1.45, ribbonWave: 1.8, dropDensity: 1.7, shimmerAmount: 18 },
    },
    elegy: {
      about: 'A sombre crimson rain veil: tightly pleated filaments without rising sparkles that break into a heavy downward torrent.',
      colors: ['#d93860', '#5a1030', '#ff9eb5'],
      pitch: 0.82,
      params: { strandCount: 14, dropDensity: 1.6, cascadeForce: 1.6, shimmerAmount: 0, glowCore: 0.6 },
      parts: { shimmer: { off: true } },
    },
    chorale: {
      about: 'An emerald-teal forest hymn: compact resonant breath rings and lush rising sparkles with softened ribbons.',
      colors: ['#2ee6a6', '#0e6b5e', '#b8ff6b'],
      params: { veilWidth: 1.8, veilHeight: 1.9, breathLength: 1.6, shimmerAmount: 20, ribbonWave: 0.45 },
      parts: { ribbons: { hue: 35, opacity: 0.75 } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
