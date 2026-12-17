import { defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Closing, Fx, Role, ShapeSpec } from '../../core/index.ts';
import { heatHazeLines, heatHazeWarp, heatMirage } from '../../shapes/heat-haze.ts';

type Params = 'strength' | 'height' | 'width' | 'waves' | 'curl' | 'thickness' | 'mirage' | 'glints';

// Two seconds: exact integer frames in every stepped theme (30 at 15 fps toon, 24 at 12 fps pixel).
const PERIOD = 2;
// Smooth settle when stop() is called.
const RELEASE = 0.7;
const UP = Math.PI / 2;

/**
 * Shared builder for full and reduced-motion (`calm`) heat haze.
 * Full motion warps the scene behind hot ground (with wavy horizontal light lines as fallback without a scene image),
 * layered with rising horizontal ripple crests, a ground mirage sheen, and tiny buoyant heat glints.
 * Reduced motion drops the scene warp and slows the waves to a calm, steady ground shimmer.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.width;
  const H = fx.p.height;
  const S = fx.p.strength;
  const waves = Math.round(fx.p.waves);
  const curl = fx.p.curl;
  const thick = fx.p.thickness;
  const mirage = fx.p.mirage;
  const glintRate = fx.p.glints;
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const soft = fx.look.edge > 0.2;
  const solidFlag = flat ? 1 : 0;

  // Flat-theme close curves: shrink/thin solidly to 0 before breaking into sub-pixel hairlines or checker dither.
  const closeFlatSize = keys([0, 1], [0.64, 0], [1, 0]);
  const closeFlatAlpha = keys([0, 1], [0.66, 1], [0.70, 0], [1, 0]);
  const closeRibbonFlatSize = keys([0, 1], [0.42, 0.45], [0.48, 0], [1, 0]);
  const closeRibbonFlatAlpha = keys([0, 1], [0.46, 1], [0.49, 0], [1, 0]);
  const closeSoftAlpha = keys([0, 1], [0.85, 0], [1, 0]);

  // 1. Primary shimmer layer: declared FIRST so the scene warp is always the first item in frame.items.
  //    With a scene image, `heatHazeWarp` bends the background in rising horizontal ripples; without one,
  //    `heatHazeLines` draws faint wavy horizontal light lines drifting upward.
  //    In reduced motion the warp is omitted and replaced by a calm, stationary horizontal shimmer shape.
  const lineThick = (flat ? (pix ? 0.062 : 0.048) : 0.052) * thick;
  const linesClose: Closing = flat
    ? { size: closeFlatSize, p: { thick: keys([0, 1], [0.62, 0], [1, 0]) }, alpha: closeFlatAlpha }
    : { alpha: closeSoftAlpha, p: { strength: ramp(1, 0.15, ease.outCubic) } };
  const linesSpec: ShapeSpec = {
    name: 'shimmer',
    pos: [0, H * 0.5],
    size: [W * 0.54, H * 0.54],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: flat ? 1 : Math.min(0.88, 0.58 + 0.14 * S),
    glow: flat ? 0 : 0.72,
    p: {
      waves,
      curl,
      thick: lineThick,
      strength: calm ? S * 0.45 : S,
      drift: calm ? 0 : 3,
      solid: solidFlag,
    },
    close: linesClose,
  };

  if (calm) {
    fx.shape(heatHazeLines, linesSpec);
  } else {
    fx.post(heatHazeWarp, {
      name: 'shimmer',
      anchored: true,
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      alpha: 1,
      p: {
        width: W,
        height: H,
        strength: 0.10 * S * Math.min(1.5, k),
        waves,
        curl,
      },
      close: { alpha: keys([0, 1], [0.88, 0], [1, 0]) },
      fallback: { shape: heatHazeLines, spec: linesSpec },
    });
  }

  // 2. Ground mirage sheen: sleek horizontal hot-surface refraction streaks hugging the floor.
  if (mirage > 0) {
    const mirageH = (0.19 + 0.065 * mirage) * (pix ? 1.15 : 1);
    fx.shape(heatMirage, {
      name: 'mirage',
      space: 'ground',
      pos: [0, 0.04],
      size: [W * 0.5, mirageH],
      color: 'secondary',
      color2: 'primary',
      color3: 'accent',
      alpha: flat ? 1 : Math.min(0.78, 0.42 + 0.18 * mirage),
      glow: flat ? 0 : 0.65,
      p: {
        curl,
        strength: calm ? S * 0.35 : S,
        thick: 0.52 + 0.24 * mirage,
        drift: calm ? 0 : 1,
        solid: solidFlag,
      },
      close: flat
        ? { size: closeFlatSize, p: { thick: keys([0, 1], [0.62, 0], [1, 0]) }, alpha: closeFlatAlpha }
        : { size: ramp(1, 0.4, ease.outCubic), alpha: closeSoftAlpha },
    });
  }

  // 3. Rising horizontal heat ripples: slender undulating ribbons lifting off the hot floor and thinning out upward.
  //    Each ribbon wraps its phase smoothly at width = 0, so the 2 s loop is completely seamless.
  //    Each ribbon keeps pure or analogous colour roles so complementary theme colours never muddy mid-stroke.
  const ribbonCount = calm ? Math.max(2, Math.round(waves * 0.5)) : waves;
  const palettes: readonly Role[] = ['primary', 'secondary', 'accent'];
  const baseRibbonW = (flat ? (pix ? 0.105 : 0.078) : 0.078) * thick * Math.min(1.3, 0.78 + 0.22 * S);

  for (let i = 0; i < ribbonCount; i += 1) {
    const offset = (i + fx.rand.range(-0.18, 0.18)) / ribbonCount;
    const xShift = fx.rand.range(-0.14, 0.14) * W;
    const spanFrac = fx.rand.range(0.46, 0.78);
    const wavePhase = fx.rand.angle();
    const waveFreq = (1.1 + fx.rand.next() * 0.65) * curl;
    const paint = palettes[i % palettes.length] ?? 'primary';
    // Static calm height in reduced motion; smooth rising wrap in normal motion.
    const staticPhi = ((i + 0.35) / ribbonCount) * 0.76 + 0.08;

    fx.ribbon({
      name: 'ripples',
      segments: 28,
      color: paint,
      alpha: flat ? 1 : (soft ? 0.54 : 0.68),
      glow: flat ? 0 : 0.75,
      width: (u) => {
        const phi = calm ? staticPhi : (((u + offset) % 1) + 1) % 1;
        // Strongest in lower-to-mid zone (phi ~ 0.16..0.38), smoothly 0 at phi = 0 and phi = 1.
        const enter = ease.smooth(Math.min(1, phi / 0.16));
        const fadeUp = Math.pow(Math.max(0, 1 - phi), 1.15);
        const w = baseRibbonW * enter * fadeUp * (calm ? 0.85 : 1);
        const cut = pix ? 0.046 : flat ? 0.032 : 0;
        return w < cut ? 0 : w;
      },
      taper: (s) => Math.sin(s * Math.PI),
      path: (s, u) => {
        const phi = calm ? staticPhi : (((u + offset) % 1) + 1) % 1;
        const yBase = (0.1 + 0.84 * ease.out(phi)) * H;
        // Narrow slightly as the hot air column rises.
        const halfSpan = W * 0.42 * spanFrac * (1 - 0.2 * phi);
        const x = xShift * (1 - 0.35 * phi) + (s * 2 - 1) * halfSpan;
        const amp = (calm ? 0.042 : 0.085) * S * (1 - 0.4 * phi) * Math.min(1.25, H * 0.42) * Math.min(1, W / 2.4);
        const undulate = Math.sin(s * TAU * waveFreq - (calm ? 0 : u * TAU * 2) + wavePhase) * amp;
        const driftX = calm ? 0 : Math.sin(phi * TAU + wavePhase) * 0.08 * S;
        return [x + driftX, yBase + undulate];
      },
      close: flat
        ? { size: closeRibbonFlatSize, alpha: closeRibbonFlatAlpha }
        : { size: ramp(1, 0.2, ease.outCubic), alpha: closeSoftAlpha },
    });
  }

  // 4. Shimmering buoyant heat glints: tiny horizontally-stretched flecks rising gently off the hot ground
  //    with real negative gravity (buoyancy) so Styling.gravity and Styling.wind act naturally on them.
  //    Counter flat-theme chunk enlargement so comic/pixel glints stay sleek shimmering dashes rather than fat ovals.
  if (glintRate > 0) {
    const riseScale = H / 2.4;
    const glintRateNow = (calm ? glintRate * 0.45 : glintRate) * fx.intensity;
    const glintScale = Math.sqrt(thick) / (flat ? Math.sqrt(fx.look.chunk) : 1);
    fx.sprites({
      name: 'glints',
      sprite: 'mote',
      rate: glintRateNow,
      // Max life 1.0 s divides the 2 s period cleanly so loops repeat seamlessly.
      life: [0.55, 1.0],
      from: { shape: 'box', w: W * 0.76, h: Math.min(0.32, H * 0.14), at: [0, Math.min(0.22, H * 0.1)] },
      dir: UP,
      spread: 0.28,
      speed: [0.5 * riseScale, 0.95 * riseScale],
      // Negative gravity = warm air buoyancy; gravity: 0 leaves only the initial gentle lift.
      gravity: -1.15 * riseScale,
      drag: 2.0,
      size: [0.046 * glintScale, 0.066 * glintScale],
      aspect: [2.4, 3.8],
      rot: 0,
      sizeOver: flat
        ? keys([0, 0.35], [0.18, 1], [0.7, 0.8], [1, 0])
        : keys([0, 0.25], [0.2, 1], [0.75, 0.75], [1, 0]),
      alphaOver: flat ? undefined : fade(0.15, 0.35),
      wobble: calm ? undefined : { amp: 0.08 * S, freq: 1.6 },
      color: 'accent',
      alpha: flat ? 1 : 0.76,
      glow: flat ? 0 : 0.85,
      close: { size: keys([0, 1], [0.35, 0]) },
    });
  }

  // 5. Warm radiant ground light pulsing gently in sync with the 2 s shimmer loop.
  fx.light({
    name: 'light',
    pos: [0, H * 0.28],
    color: 'primary',
    intensity: (u) => (0.45 + 0.14 * Math.sin(u * TAU)) * Math.sqrt(S) * k,
    radius: Math.max(W, H) * 0.95,
    close: { alpha: closeSoftAlpha },
  });

  // Subtle low shimmering heat hum, settling softly on stop.
  fx.sound('portal', { loop: true, volume: Math.min(0.55, 0.22 + 0.14 * S), pitch: 0.55 });
  fx.sound('whoosh', { when: 'stop', volume: 0.25, pitch: 0.7 });
}

export default defineEffect({
  id: 'weather.heat-haze',
  title: 'Heat haze',
  category: 'weather',
  kind: 'shimmer',
  objects: [],
  use: 'Air shimmering over hot ground, desert sand, sunlit asphalt or lava: place it along the floor and stop it when the area cools.',
  find: {
    en: ['heat haze', 'heat shimmer', 'mirage', 'hot air', 'desert heat', 'shimmer', 'heat distortion', 'lava heat', 'thermal'],
    zh: ['热浪', '热雾', '海市蜃楼', '热气扭曲', '高温闪烁', '炙热空气'],
  },
  events: [],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.25,
  extent: 2.2,
  center: [0, 1.1],
  // At max width (6.4) and max height (4.8), the shimmer column spans y = [-0.4, 5.0] and x = [-3.46, 3.46];
  // distance from center [0, 1.1] reaches ~3.9 units.
  extentMax: 4.2,
  elemental: true,
  needs: ['scene-image'],
  params: {
    strength: { default: 1, min: 0.3, max: 2.2, about: 'How strongly the air bends and shimmers: 0.3 is faint warmth, 2.2 blistering desert heat.' },
    height: { default: 2.4, min: 1.0, max: 4.8, about: 'Height of the shimmering air column above the hot ground, in units.' },
    width: { default: 3.6, min: 1.4, max: 6.4, about: 'Width of the hot ground area covered by the shimmer, in units.' },
    waves: { default: 5, min: 2, max: 9, about: 'Number of rising wavy horizontal shimmer bands; rounded to a whole number.' },
    curl: { default: 1, min: 0.25, max: 2.2, about: 'How tightly the horizontal heat waves undulate side-to-side.' },
    thickness: { default: 1, min: 0.5, max: 2.0, about: 'Thickness of the rising shimmer lines and ripple crests.' },
    mirage: { default: 1, min: 0, max: 2.0, about: 'Strength of the shimmering mirage streaks hugging the hot ground; 0 for none.' },
    glints: { default: 8, min: 0, max: 24, about: 'Tiny buoyant heat-shimmer flecks rising off the floor per second; 0 for none.' },
  },
  variants: {
    desert: {
      about: 'Scorching midday desert shimmer: tall amber-gold waves with a bright ground mirage and rising heat glints.',
      colors: ['#ff9e1b', '#d9480f', '#ffd43b'],
      params: { height: 3.4, strength: 1.5, mirage: 1.6, glints: 12 },
    },
    volcanic: {
      about: 'Blistering magma heat distortion: fast, turbulent crimson-orange waves and dense shimmering embers.',
      colors: ['#ff551a', '#b81d00', '#ffd24d'],
      speed: 1.35,
      params: { strength: 2.0, curl: 1.8, waves: 8, thickness: 1.35, glints: 18 },
    },
    asphalt: {
      about: 'Low road-mirage shimmer over hot pavement: wide, shallow refraction with strong ground streaks and no glints.',
      colors: ['#c99738', '#526f8f', '#f0c451'],
      params: { height: 1.4, width: 4.8, mirage: 1.9, glints: 0 },
    },
    subtle: {
      about: 'Gentle air shimmer over a torch, brazier or engine exhaust: narrow, delicate lines with light mirage.',
      params: { width: 2.4, height: 1.9, strength: 0.72, waves: 4, thickness: 0.9, mirage: 0.7, glints: 5 },
    },
    arcane: {
      about: 'Ethereal violet-cyan rift shimmer: slow, tall, sinuous waves for magical heat or reality distortion.',
      colors: ['#9b5cff', '#29d8ff', '#ff5cc8'],
      speed: 0.7,
      params: { height: 3.8, curl: 1.9, waves: 6, mirage: 1.3 },
    },
    cave: {
      about: 'Faint, cool air shimmer drifting through a dark cave: slow sparse slate-blue waves with no ground mirage.',
      colors: ['#7e9ab5', '#4c657d', '#bfd4e6'],
      speed: 0.55,
      intensity: 0.72,
      glow: 0.45,
      params: { width: 3.4, height: 2.8, strength: 0.45, waves: 3, curl: 0.55, thickness: 0.72, mirage: 0, glints: 0 },
    },
    brakeHeat: {
      about: 'Compact, intense hot air shimmer rising off an overheated brake caliper: fast narrow glowing-orange ripples with no floor mirage.',
      colors: ['#e84a17', '#9c1608', '#e68a24'],
      speed: 1.45,
      params: { width: 2.3, height: 2.5, strength: 1.65, waves: 6, curl: 1.45, thickness: 1.15, mirage: 0, glints: 5 },
    },
    harmonic: {
      about: 'Delicate shimmering air field floating between musical instruments: soft warm golden-amber ripples drifting gently with no ground mirage.',
      colors: ['#cf8c26', '#944e1c', '#dfa53a'],
      speed: 0.6,
      intensity: 0.9,
      glow: 0.55,
      params: { width: 3.6, height: 2.0, strength: 0.72, waves: 5, curl: 1.55, thickness: 0.95, mirage: 0, glints: 6 },
    },
    faintRipple: {
      about: 'Faint heat ripple rising from a latch or warm metal fixture: clean pale-bronze and steel-grey waves with no mirage or glints.',
      colors: ['#a88862', '#576d82', '#bf965a'],
      speed: 0.95,
      intensity: 0.85,
      glow: 0.45,
      params: { width: 2.7, height: 2.4, strength: 0.65, waves: 4, curl: 1.05, thickness: 0.95, mirage: 0, glints: 0 },
    },
    metalStrain: {
      about: 'Taut thermal strain ripples across a heated metal sheet: wide, low cool-steel and pale-straw waves with a faint metallic sheen and no glints.',
      colors: ['#8fb0cc', '#486078', '#d9ae62'],
      speed: 0.72,
      glow: 0.5,
      params: { width: 5.2, height: 1.65, strength: 1.25, waves: 7, curl: 1.65, thickness: 0.95, mirage: 0.75, glints: 0 },
    },
    latticeShimmer: {
      about: 'Fine warm air shimmering upward through a metal lattice or mesh tray: closely spaced smoky-amber and iron-grey waves with rising specks and no floor mirage.',
      colors: ['#d67e38', '#4f606e', '#f0c06e'],
      speed: 0.9,
      glow: 0.6,
      params: { width: 4.4, height: 2.3, strength: 1.05, waves: 8, curl: 1.45, thickness: 0.92, mirage: 0, glints: 14 },
    },
    metalShimmer: {
      about: 'Dense overlapping bands of shimmering air lifting off heated metal: broad interwoven silver-steel and gunmetal waves layered over a bright metallic surface mirage.',
      colors: ['#639eb8', '#3b4e66', '#b8cdd9'],
      speed: 1.15,
      glow: 0.72,
      params: { width: 4.0, height: 2.45, strength: 1.38, waves: 9, curl: 1.65, thickness: 1.45, mirage: 1.35, glints: 0 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
