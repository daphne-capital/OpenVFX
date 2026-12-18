import { bump, clamp01, defineEffect, ease, fall, keys, lerp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import {
  storytellerLampPool,
  storytellerListenerRing,
  storytellerLowLamp,
} from '../../shapes/light-storyteller-lamp-circle.ts';

type Param =
  | 'warmth'
  | 'faceCount'
  | 'rimSoftness'
  | 'circleRadius'
  | 'pauseDepth'
  | 'lampSize'
  | 'motes'
  | 'sparks';

/** Seamless breathing cycle period in seconds (exact whole frames in both 15 fps toon and 12 fps pixel). */
const PERIOD = 2.0;
/** Smooth lamp snuff-out release duration when stop() is called. */
const RELEASE = 0.55;

/**
 * Storyteller lamp circle: a low brass oil lamp sits at the centre of a seated ring of listeners on felt cushions.
 * As the teller pauses in a gentle breathing rhythm, each face brightens and the shadows under the brows slowly deepen.
 * `calm` is the reduced-motion version: steady warm lamplight with gentler pause swell and no flying sparks.
 */
function buildLampCircle(fx: Fx<Param>, calm: boolean): void {
  const { warmth, faceCount, rimSoftness, circleRadius, pauseDepth, lampSize, motes, sparks } = fx.p;
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const soft = fx.look.edge > 0.2;
  const chunk = Math.sqrt(fx.look.chunk);

  const faces = Math.max(6, Math.min(14, Math.round(faceCount)));
  // Quad half-size gives comfortable margin outside the listener ring at r = 0.69 of quadHalf.
  const ringQuad = circleRadius / 0.68;
  const lampQuad = Math.min(circleRadius * 0.48, 0.64 * lampSize);

  // Seamless periodic storyteller pause curve (0 -> 1 -> 0 smoothly over PERIOD = 2.0 s).
  const pauseAt = (u: number): number => {
    const wave = 0.5 - 0.5 * Math.cos(u * Math.PI * 2);
    return calm ? 0.45 + 0.22 * wave : wave;
  };

  // Clean geometric shrink-shut close curves so toon & pixel end spotless with zero grey ghost or dither.
  const closeRing = (u: number): number => {
    const f = clamp01(u / 0.78);
    return f < 0.18 ? lerp(1, 1.04, f / 0.18) : 1 - ease.in((f - 0.18) / 0.82);
  };
  const closeLamp = (u: number): number => {
    const f = clamp01(u / 0.74);
    return f < 0.22 ? lerp(1, 1.10, f / 0.22) : 1 - ease.in((f - 0.22) / 0.78);
  };
  const closeStream = (u: number): number => 1 - clamp01(u / 0.34);

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // 1. Warm courtyard light pool and radial ring of stitched felt cushions on the ground plane.
  fx.shape(storytellerLampPool, {
    name: 'hearthPool',
    space: 'ground',
    dur: PERIOD,
    size: [ringQuad, ringQuad],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? Math.min(0.45, 0.22 * warmth) : 0,
    close: { size: closeRing },
    p: {
      faces,
      warmth,
      rimSoft: rimSoftness,
      pause: pauseAt,
      solid: flat ? 1 : 0,
      line: chunk,
    },
  });

  // 2. Seated ring of cloaked listeners whose faces brighten toward the lamp while brow shadows deepen.
  fx.shape(storytellerListenerRing, {
    name: 'listenerFaces',
    space: 'ground',
    dur: PERIOD,
    size: [ringQuad, ringQuad],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? Math.min(0.32, 0.16 * warmth) : 0,
    close: { size: closeRing },
    p: {
      faces,
      warmth,
      rimSoft: rimSoftness,
      pause: pauseAt,
      pauseAmp: calm ? Math.min(pauseDepth, 0.55) : pauseDepth,
      solid: flat ? 1 : 0,
      line: chunk,
    },
  });

  // 3. Two opposing warm storytelling air-shimmer arcs orbiting slowly between the lamp and the seated faces.
  const arcR = circleRadius * 0.52;
  const arcW = (0.048 + 0.036 * rimSoftness) * (flat ? chunk : 1);
  for (let a = 0; a < 2; a += 1) {
    const baseAngle = a * Math.PI + fx.rand.next() * 0.4;
    fx.ribbon({
      name: 'taleArcs',
      space: 'ground',
      dur: PERIOD,
      path: (s, u) => {
        // Completes exactly 1 smooth orbit per PERIOD so the loop closes seamlessly.
        const spin = calm ? u * Math.PI * 0.0 : u * Math.PI * 2;
        const theta = baseAngle + spin + (s - 0.5) * (1.25 + 0.35 * rimSoftness);
        const rad = arcR * (0.94 + 0.08 * pauseAt(u) + 0.05 * Math.sin(s * Math.PI));
        return [Math.cos(theta) * rad, Math.sin(theta) * rad];
      },
      width: (u) => arcW * (0.68 + 0.32 * pauseAt(u)),
      taper: (s) => Math.sin(s * Math.PI),
      color: own('taleArcs') ? ['primary', 'secondary'] : ['accent', hot('taleArcs'), 'primary'],
      alpha: flat ? 1 : 0.72,
      glow: soft ? Math.min(0.8, 0.5 * warmth) : 0.12,
      close: {
        size: (u) => 1 - clamp01(u / 0.45),
        alpha: (u) => 1 - clamp01(u / 0.45),
      },
      segments: 18,
    });
  }

  // 4. Low central brass oil lamp and dancing flame resting at the heart of the circle.
  fx.shape(storytellerLowLamp, {
    name: 'centerLamp',
    space: 'ground',
    dur: PERIOD,
    size: [lampQuad, lampQuad],
    color: 'primary',
    color2: 'secondary',
    color3: hot('centerLamp'),
    glow: soft ? Math.min(0.85, 0.45 * warmth) : 0,
    close: { size: closeLamp },
    p: {
      warmth,
      pause: pauseAt,
      flicker: (u) => u * Math.PI * 2,
      solid: flat ? 1 : 0,
      line: chunk,
    },
  });

  // Warm central courtyard hearth light shared under centerLamp.
  fx.light({
    name: 'centerLamp',
    dur: PERIOD,
    color: 'primary',
    intensity: (u) => (0.85 + 0.55 * pauseAt(u) * pauseDepth) * warmth,
    radius: circleRadius * (1.25 + 0.25 * rimSoftness),
    close: { alpha: (u) => 1 - ease.out(u) },
  });

  // Opening wick ignition flare (plays once at start, loop: false).
  fx.sprites({
    name: 'centerLamp',
    loop: false,
    sprite: 'flare',
    count: Math.max(3, Math.round(5 * n)),
    life: [0.20, 0.34],
    from: { shape: 'disc', r: 0.18 * lampSize },
    speed: [0.25, 0.75],
    drag: 2.8,
    gravity: -1.0,
    size: [0.065, 0.11],
    sizeOver: keys([0, 0.3], [0.25, 1], [1, 0]),
    color: own('centerLamp') ? ['primary', 'secondary'] : [hot('centerLamp'), 'accent'],
    alphaOver: pix ? undefined : fall(0.7),
    glow: soft ? 0.85 : 0.15,
  });

  // 5. Buoyant warm dust motes rising gently from the low lamp and inner circle (life 0.5 divides PERIOD 2.0!).
  const moteRate = calm ? motes * 0.45 : motes;
  if (moteRate > 0) {
    fx.sprites({
      name: 'lampMotes',
      sprite: 'mote',
      rate: moteRate * n,
      dur: PERIOD,
      life: [0.32, 0.50],
      from: { shape: 'ring', r: circleRadius * 0.34 },
      dir: Math.PI * 0.5,
      spread: 1.25,
      speed: calm ? [0.18, 0.44] : [0.32, 0.78],
      drag: 1.5,
      gravity: calm ? -0.8 : -1.6,
      size: pix ? [0.055, 0.085] : [0.055, 0.098],
      sizeOver: keys([0, 0.3], [0.25, 1], [0.76, 0.78], [1, 0]),
      color: own('lampMotes') ? ['primary', 'secondary'] : [hot('lampMotes'), 'primary', 'accent'],
      alphaOver: pix ? undefined : bump(0.35),
      glow: soft ? 0.78 : 0.15,
      close: { size: closeStream },
    });
  }

  // 6. Tiny oil-wick sparks drifting off the central flame and settling with real gravity (life 0.5 divides PERIOD 2.0!).
  const sparkRate = calm ? sparks * 0.3 : sparks;
  if (sparkRate > 0) {
    fx.sprites({
      name: 'emberAsh',
      sprite: 'spark',
      rate: sparkRate * n,
      dur: PERIOD,
      life: [0.26, 0.50],
      from: { shape: 'disc', r: 0.16 * lampSize },
      dir: Math.PI * 0.5,
      spread: 1.75,
      speed: calm ? [0.35, 0.72] : [0.85, 1.75],
      drag: 1.6,
      gravity: calm ? 1.8 : 3.6,
      size: pix ? [0.05, 0.075] : [0.055, 0.085],
      aspect: pix ? [1, 1.15] : [1.2, 1.9],
      sizeOver: keys([0, 0.5], [0.18, 1], [0.76, 0.75], [1, 0]),
      rot: 'velocity',
      color: ['accent', 'primary', 'secondary'],
      alphaOver: pix ? undefined : fall(0.65),
      glow: soft ? 0.68 : 0.12,
      close: { size: closeStream },
    });
  }

  // Gentle snuff-out wisp when the tale ends (when: 'stop').
  fx.sprites({
    name: 'centerLamp',
    when: 'stop',
    sprite: 'puff',
    count: Math.max(4, Math.round(6 * n)),
    life: [0.22, 0.34],
    from: { shape: 'disc', r: 0.18 * lampSize },
    dir: Math.PI * 0.5,
    spread: 1.1,
    speed: [0.35, 0.85],
    drag: 2.2,
    gravity: -1.4,
    size: pix ? [0.10, 0.16] : [0.12, 0.20],
    sizeOver: keys([0, 0.4], [0.28, 1], [1, 0]),
    color: ['primary', 'secondary'],
    alphaOver: pix ? undefined : fall(0.7),
    glow: soft ? 0.28 : 0,
  });

  // Opening ignition chime, soft ambient hearth loop sound (stops on release), and gentle snuff whoosh on stop().
  fx.sound('rise', { loop: false, at: 0, pitch: 0.92, volume: 0.55 });
  fx.sound('heal', { loop: true, pitch: 0.78, volume: 0.35 });
  fx.sound('whoosh', { when: 'stop', pitch: 0.85, volume: 0.52 });
}

export default defineEffect({
  id: 'light.storyteller-lamp-circle',
  title: 'Storyteller lamp circle',
  category: 'light',
  kind: 'glow',
  objects: ['listenerFaces', 'centerLamp'],
  use: 'Play around a campfire, courtyard brazier or gathering spot to show warm light from a low lamp resting on a seated ring of listeners whose faces brighten and brow shadows deepen during each pause.',
  find: {
    en: [
      'storyteller lamp', 'lamp circle', 'seated listeners', 'courtyard lamp', 'hearth circle',
      'campfire faces', 'felt cushions', 'warm gathering', 'oil lamp', 'caravanserai',
    ],
    zh: ['说书人灯圈', '围灯听故事', '庭院油灯', '暖光围坐', '坐垫圆环', '灯火人影'],
  },
  events: ['ambient.fireflies', 'ambient.dust', 'heal'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  extent: 2.6,
  // At circleRadius 2.35 (ringQuad ~3.46), everything stays cleanly inside 3.9 units.
  extentMax: 3.9,
  elemental: true,
  params: {
    warmth: {
      default: 1,
      min: 0.35,
      max: 1.85,
      about: 'Warmth and golden brightness of the low lamp, courtyard light pool and lit listener faces.',
    },
    faceCount: {
      default: 10,
      min: 6,
      max: 14,
      about: 'Number of seated listeners and felt cushions arranged around the storyteller lamp; rounded to a whole number.',
    },
    rimSoftness: {
      default: 1,
      min: 0.3,
      max: 1.85,
      about: 'Breadth and softness of the warm lamplight rim resting on each face, shoulder and courtyard pool edge.',
    },
    circleRadius: {
      default: 1.65,
      min: 1.1,
      max: 2.35,
      about: 'Radius of the seated listener circle and felt cushions around the low lamp, in units.',
    },
    pauseDepth: {
      default: 0.75,
      min: 0.2,
      max: 1.5,
      about: 'How noticeably each face brightens and brow shadows deepen as the storyteller pauses each cycle.',
    },
    lampSize: {
      default: 1,
      min: 0.6,
      max: 1.55,
      about: 'Scale of the central low brass oil lamp, scalloped dish and dancing flame.',
    },
    motes: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Warm dust motes drifting upward from the low lamp per second; 0 for none.',
    },
    sparks: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Tiny oil-wick sparks drifting off the lamp flame and falling with gravity per second; 0 for none.',
    },
  },
  variants: {
    caravanseraiNight: {
      about: 'Warm honey-amber desert courtyard gathering with twelve seated listeners, deep pauses and rising motes.',
      colors: ['#ffad3b', '#6b3622', '#ffe994', '#fffbe6'],
      params: { faceCount: 12, warmth: 1.35, pauseDepth: 1.25, motes: 26 },
    },
    moonlitHearth: {
      about: 'Cool silver-indigo evening circle of eight listeners bathed in broad soft rim light and calm breathing.',
      colors: ['#73d2ff', '#2b3a67', '#d6f5ff', '#f5ffff'],
      params: { faceCount: 8, rimSoftness: 1.65, pauseDepth: 0.5, circleRadius: 1.9 },
    },
    firesideTale: {
      about: 'Intimate six-listener circle huddled close around a blazing vermilion-gold brazier with lively sparks.',
      colors: ['#ff642e', '#6e211b', '#ffdd57', '#fff5d6'],
      params: { faceCount: 6, circleRadius: 1.25, lampSize: 1.4, warmth: 1.6, sparks: 22 },
    },
    quietVigil: {
      about: 'Compact ten-listener pale-gold circle with shallow gentle pauses and no floating motes or sparks.',
      colors: ['#e6c56c', '#4a4e5c', '#fff3c4'],
      params: { circleRadius: 1.4, pauseDepth: 0.35, motes: 0, sparks: 0 },
      parts: { lampMotes: { off: true }, emberAsh: { off: true } },
    },
    warmMistRing: {
      about: 'A broken ring of golden light turns through drifting mist around an amber oil lamp.',
      colors: ['#ffac47', '#854027', '#ffdb88', '#fff3bf'],
      speed: 0.44,
      glow: 1.15,
      density: 1.85,
      params: { circleRadius: 1.95, lampSize: 1.25, rimSoftness: 1.85, warmth: 1.2, pauseDepth: 0.4, motes: 32, sparks: 0 },
      parts: {
        listenerFaces: { off: true },
        hearthPool: { off: true },
        taleArcs: { colors: ['#ffae4d', '#ffe6a5'], size: 1.6 },
        lampMotes: { colors: ['#655e56', '#434c59'], size: 14 },
      },
    },
    eveningMist: {
      about: 'A slow ring of blue-grey mist curls around a lone amber oil lamp at dusk.',
      colors: ['#ffb65c', '#6b4036', '#ffe1aa', '#fff5d8'],
      speed: 0.38,
      glow: 1.55,
      density: 3,
      params: { circleRadius: 2.1, lampSize: 1.3, rimSoftness: 1.85, pauseDepth: 0.3, motes: 32, sparks: 0 },
      parts: {
        listenerFaces: { off: true },
        hearthPool: { off: true },
        taleArcs: { colors: ['#263748', '#49575d'], size: 0.75 },
        lampMotes: { colors: ['#364749', '#202e42'], size: 8.5 },
      },
    },
  },
  source: 'storyteller-lamp-circle/lamp-lit-listener-faces',
  build(fx) {
    buildLampCircle(fx, false);
  },
  reduced(fx) {
    buildLampCircle(fx, true);
  },
});
