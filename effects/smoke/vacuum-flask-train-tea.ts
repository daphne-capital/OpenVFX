import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { flaskMouth, steamCollar } from '../../shapes/smoke-vacuum-flask-train-tea.ts';

type Param =
  | 'puffVolume'
  | 'capTwistSpeed'
  | 'riseHeight'
  | 'carriageSway'
  | 'mouthWidth'
  | 'curlAmount'
  | 'windowGlints';

/** Duration of the vacuum flask steam puff in seconds ("within a second"). */
const DURATION = 0.92;
const UP = Math.PI / 2;

/** Shared builder for normal and reduced-motion plays. */
function make(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const vol = fx.p.puffVolume;
  const twistSpeed = fx.p.capTwistSpeed;
  const rise = fx.p.riseHeight;
  const sway = fx.p.carriageSway * (calm ? 0.3 : 1);
  const mouth = fx.p.mouthWidth;
  const curl = fx.p.curlAmount * (calm ? 0.35 : 1);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // When a part is recoloured on its own, use its primary colour in place of near-white core so single-part recolours pop.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) || fx.look.backdrop === 'light' ? 'primary' : 'core');

  // ---- 1. Open steel flask mouth & spinning cap-twist rim glint (0.00s - 0.50s)
  const rimDur = Math.min(0.54, Math.max(0.32, 0.46 / Math.pow(twistSpeed, 0.25)));
  const rimQuad = mouth * 1.48 * k;
  const rimBaseW = Math.max(0.16 * (flat ? chunk * 0.9 : 1), pix ? 0.145 / Math.max(0.4, rimQuad) : 0);
  fx.shape(flaskMouth, {
    name: 'rim',
    dur: rimDur,
    pos: [0, -0.05],
    size: rimQuad,
    color: 'primary',
    color2: 'secondary',
    color3: own('rim') ? 'primary' : 'accent',
    alpha: flat ? 1 : keys([0, 0.95], [0.55, 0.85], [1, 0]),
    glow: 0.55,
    p: {
      radius: ramp(0.64, 0.76, ease.outCubic),
      width: flat
        ? keys([0, rimBaseW], [0.58, rimBaseW * 0.85], [0.86, 0])
        : ramp(rimBaseW, rimBaseW * 0.38, ease.out),
      twist: calm ? fx.rand.angle() : ramp(0, TAU * 1.65 * twistSpeed, ease.outCubic),
      tilt: 1.85,
      bloom: 0.75,
    },
  });

  // ---- 2. Cap-twist release ribbons spiralling up off the threads (0.00s - 0.32s)
  const twistDur = Math.min(0.35, Math.max(0.18, 0.28 / Math.sqrt(twistSpeed)));
  const twistW = Math.max(0.09 * (0.7 + 0.3 * mouth) * (flat ? 1.15 : 1), pix ? 0.105 : 0);
  const twistHead = ramp(0.15, 1, ease.outCubic);
  const twistTail = keys([0, 0], [0.36, 0.08], [0.95, 0.92], [1, 1]);
  const twistWidth = keys([0, twistW], [0.52, twistW * 0.82], [0.9, 0]);
  const twistAlpha = flat ? 1 : fall(0.68);
  const twistTurns = calm ? 0.35 : 1.05 * twistSpeed;

  for (const side of [0, 1] as const) {
    const startAng = side * Math.PI + fx.rand.range(-0.35, 0.35);
    fx.ribbon({
      name: 'twistArc',
      dur: twistDur,
      path: (s, u): Vec2 => {
        const ang = startAng + s * Math.PI * 1.15 + u * TAU * twistTurns;
        const rad = mouth * (0.9 + 0.42 * ease.outCubic(u)) * (1 + 0.18 * s);
        const y = 0.02 + (0.32 + 0.38 * ease.outCubic(u)) * s * rise;
        return [Math.cos(ang) * rad + sway * 0.18 * s, y + Math.sin(ang) * rad * 0.36];
      },
      head: twistHead,
      tail: twistTail,
      width: twistWidth,
      taper: (s) => 0.35 + 0.65 * Math.sin(s * Math.PI),
      color: own('twistArc')
        ? ['secondary', 'primary', 'primary']
        : soft
          ? ['secondary', 'accent', hot('twistArc')]
          : 'accent',
      alpha: twistAlpha,
      glow: 0.85,
      segments: 22,
    });
  }

  // ---- 3. Pressurised warm vapour collar rolling out over the flask lip (0.04s - 0.50s)
  // Pad the quad by COLLAR_ROOM and match its vertical aspect to the tilted rim so lobes/halos never clip.
  const COLLAR_ROOM = 1.38;
  const collarDur = Math.min(0.52, Math.max(0.32, 0.44 / Math.pow(twistSpeed, 0.2)));
  const collarQuad = mouth * (1.38 + 0.5 * vol) * COLLAR_ROOM * k;
  const collarBaseW = Math.max((0.24 * (flat ? chunk * 0.85 : 1)) / COLLAR_ROOM, pix ? 0.165 / Math.max(0.5, collarQuad) : 0);
  fx.shape(steamCollar, {
    name: 'collar',
    at: 0.04,
    dur: collarDur,
    pos: (u) => [sway * 0.26 * ease.out(u), 0.08 + 0.48 * rise * ease.outCubic(u)],
    size: [collarQuad, collarQuad / 1.35],
    color: 'primary',
    color2: 'secondary',
    color3: own('collar') ? 'primary' : 'accent',
    alpha: flat ? 1 : keys([0, 0.86], [0.35, 0.78], [1, 0]),
    glow: 0.65,
    p: {
      radius: ramp(0.22 / COLLAR_ROOM, 0.78 / COLLAR_ROOM, ease.outCubic),
      width: flat
        ? keys([0, collarBaseW], [0.46, collarBaseW * 0.8], [0.76, 0])
        : ramp(collarBaseW, collarBaseW * 0.24, ease.out),
      lobes: 6,
      lobeAmp: 0.095 / COLLAR_ROOM,
      spin: calm ? 0 : ramp(0, 0.9 * twistSpeed),
      tilt: 1.08,
      bloom: 0.95,
    },
  });

  // ---- 4. Rising warm tea vapour puffs rolling over the rim into the carriage air (0.04s - 0.88s)
  // Real negative gravity gives buoyant thermal rise that responds cleanly to game gravity/wind options.
  const leanAngle = UP - sway * 0.42;
  const puffBaseCount = Math.round(13 * vol);
  const puffScale = Math.sqrt(vol) * (0.8 + 0.32 * mouth);
  const puffSize: [number, number] = soft
    ? [0.22 * puffScale, 0.4 * puffScale]
    : [0.15 * puffScale, 0.29 * puffScale];
  const puffSizeOver = pix
    ? keys([0, 0.45], [0.22, 1], [0.68, 0.88], [1, 0])
    : keys([0, 0.35], [0.28, 1.15], [0.76, 0.88], [1, 0.18]);
  const puffAlphaOver = pix ? undefined : fade(0.1, 0.42);

  // Lower warm dense puffs rolling over the flask mouth.
  fx.sprites({
    name: 'plume',
    sprite: 'puff',
    at: 0.04,
    emit: Math.min(0.24, 0.2 / Math.pow(twistSpeed, 0.25)),
    count: puffBaseCount * n,
    life: pix ? [0.34, 0.56] : [0.42, 0.68],
    from: { shape: 'box', w: mouth * 1.1, h: 0.14, at: [0, 0.08] },
    dir: leanAngle,
    spread: 1.0,
    speed: [1.2 * rise * Math.pow(twistSpeed, 0.2), 2.5 * rise * Math.pow(twistSpeed, 0.25)],
    drag: 1.85,
    gravity: -2.6 * rise,
    wobble: calm ? undefined : { amp: 0.2 + 0.18 * Math.abs(sway), freq: 1.8 },
    size: puffSize,
    sizeOver: puffSizeOver,
    alphaOver: puffAlphaOver,
    color: own('plume')
      ? ['primary', 'secondary']
      : soft
        ? [hot('plume'), 'primary', 'secondary', 'secondary']
        : ['primary', 'secondary'],
    glow: 0.55,
  });

  // Upper airy thinning vapour wisps separating as they climb into the carriage draught.
  fx.sprites({
    name: 'plume',
    sprite: 'puff',
    at: 0.1,
    emit: 0.2,
    count: Math.max(4, Math.round(9 * vol)) * n,
    life: pix ? [0.32, 0.52] : [0.4, 0.64],
    from: { shape: 'box', w: mouth * 1.35, h: 0.22, at: [sway * 0.16, 0.28 * rise] },
    dir: leanAngle - sway * 0.2,
    spread: 1.15,
    speed: [1.5 * rise, 2.9 * rise],
    drag: 1.55,
    gravity: -3.1 * rise,
    wobble: calm ? undefined : { amp: 0.26 + 0.2 * Math.abs(sway), freq: 1.45 },
    size: [puffSize[0] * 0.8, puffSize[1] * 0.92],
    sizeOver: pix
      ? keys([0, 0.4], [0.22, 1], [0.7, 0.72], [1, 0])
      : keys([0, 0.3], [0.26, 1.1], [0.74, 0.78], [1, 0.12]),
    alphaOver: pix ? undefined : fade(0.12, 0.45),
    color: own('plume') ? ['secondary', 'primary'] : ['secondary', 'secondary', 'accent'],
    glow: 0.45,
  });

  // ---- 5. Asymmetric curling vapour wisp ribbons rising & dispersing in the carriage light (0.07s - 0.80s)
  const curlW = Math.max(0.13 * Math.sqrt(vol) * (flat ? 1.12 : 1), pix ? 0.115 : 0);
  const curlHead = ramp(0.12, 1, ease.outCubic);
  const curlTail = keys([0, 0], [0.36, 0.08], [0.95, 0.92], [1, 1]);
  const curlWidth = keys([0, curlW * 0.72], [0.42, curlW], [0.9, 0]);
  const curlAlpha = flat ? 1 : fall(0.72);
  const seedPhase = fx.rand.angle();

  const ribbonSpecs = [
    { side: -1, height: 2.05 * rise, freq: 1.15, at: 0.07, phase: seedPhase, spreadMul: 0.52 },
    { side: 1, height: 1.72 * rise, freq: 1.45, at: 0.11, phase: seedPhase + 2.35, spreadMul: 0.62 },
  ] as const;

  for (const r of ribbonSpecs) {
    fx.ribbon({
      name: 'curls',
      at: r.at,
      dur: pix ? 0.6 : 0.7,
      path: (s, u): Vec2 => {
        const climb = s * r.height * (0.28 + 0.72 * ease.outCubic(u));
        // Roll outward over the rim, then gently fan outward in an organic rising spiral instead of pinching together.
        const rimOut = r.side * mouth * r.spreadMul * (0.45 + 0.85 * s);
        const wave =
          Math.sin(s * r.freq * TAU - u * (calm ? 1.1 : 3.9) + r.phase) *
          curl *
          (0.32 + 0.68 * s);
        const drift = sway * (0.52 * s + 0.48 * s * s) * (0.45 + 0.55 * u);
        return [rimOut + wave + drift, 0.05 + climb];
      },
      head: curlHead,
      tail: curlTail,
      width: curlWidth,
      taper: (s) => 0.35 + 0.65 * Math.sin(s * Math.PI * 0.92),
      color: own('curls')
        ? ['secondary', 'primary', 'primary']
        : soft
          ? ['secondary', 'accent', hot('curls')]
          : 'accent',
      alpha: curlAlpha,
      glow: 0.78,
      segments: 26,
    });
  }

  // ---- 6. Sunlit carriage window-light glints catching the rising vapour (0.09s - 0.84s)
  if (fx.p.windowGlints >= 1) {
    const glintSize: [number, number] = soft ? [0.095, 0.165] : [0.07, 0.115];
    fx.sprites({
      name: 'windowGlint',
      sprite: 'flare',
      at: 0.09,
      emit: 0.22,
      count: fx.p.windowGlints * n,
      life: pix ? [0.28, 0.46] : [0.36, 0.56],
      from: { shape: 'box', w: mouth * 1.6, h: 0.45 * rise, at: [sway * 0.22, 0.45 * rise] },
      dir: leanAngle,
      spread: 0.95,
      speed: [0.85 * rise, 1.95 * rise],
      drag: 1.7,
      gravity: -2.1 * rise,
      wobble: calm ? undefined : { amp: 0.16, freq: 2.2 },
      size: glintSize,
      sizeOver: pix
        ? keys([0, 0.45], [0.22, 1], [0.7, 0.75], [1, 0])
        : keys([0, 0.3], [0.25, 1], [0.75, 0.8], [1, 0.15]),
      alphaOver: pix ? undefined : fade(0.12, 0.38),
      color: own('windowGlint')
        ? ['primary', 'secondary']
        : soft
          ? [hot('windowGlint'), 'accent', 'secondary']
          : ['accent', 'primary'],
      glow: 0.9,
    });
  }

  // ---- Warm window-catch light, subtle tactile pop, and steam sounds
  fx.light({
    name: 'light',
    at: 0.02,
    dur: 0.52,
    pos: [0, 0.42 * rise],
    color: 'accent',
    intensity: keys([0, 0.9], [0.25, 1.35], [1, 0]),
    radius: (1.9 + mouth * 1.2) * k,
  });
  fx.feel({ at: 0, shake: 0.04 });
  fx.sound('pop', { at: 0, volume: 0.52, pitch: 1.25 });
  fx.sound('whoosh', { at: 0.05, volume: 0.48, pitch: 1.35 });
  fx.sound('sparkle', { at: 0.15, volume: 0.34, pitch: 1.15 });
}

export default defineEffect({
  id: 'smoke.vacuum-flask-train-tea',
  title: 'Vacuum Flask Train Tea',
  category: 'smoke',
  kind: 'vapour',
  objects: ['rim'],
  use: 'A steel cap twists off a warm vacuum flask on a swaying train tray and a curling puff of sunlit tea vapour rolls over the rim and thins into the carriage air. Place it at the flask mouth.',
  find: {
    en: [
      'vacuum flask',
      'thermos steam',
      'tea steam',
      'steam puff',
      'flask cap',
      'train tea',
      'warm vapour',
      'tea vapour',
    ],
    zh: ['保温瓶蒸汽', '茶烟', '火车茶雾', '热水蒸汽', '开盖蒸汽', '热气腾腾'],
  },
  events: ['pickup.health', 'pickup.item', 'chest.open'],
  timing: 'once',
  duration: DURATION,
  extent: 1.75,
  center: [0.1, 0.75],
  extentMax: 4.1,
  elemental: true,
  source: 'vacuum-flask-train-tea/flask-cap-steam-puff',
  params: {
    puffVolume: {
      default: 1,
      min: 0.45,
      max: 1.85,
      about: 'Volume and fullness of the warm vapour puff escaping the flask mouth: 0.45 a delicate wisp, 1.85 a billowing cloud.',
    },
    capTwistSpeed: {
      default: 1,
      min: 0.45,
      max: 2,
      about: 'How briskly the steel cap twists off, speeding the spiral release ribbons and initial steam pop.',
    },
    riseHeight: {
      default: 1,
      min: 0.55,
      max: 1.65,
      about: 'How high the warm tea vapour climbs into the carriage air before thinning away.',
    },
    carriageSway: {
      default: 0.35,
      min: -0.9,
      max: 0.9,
      about: 'Sideways lean and gentle sway of the steam plume as the train carriage rocks; negative leans left.',
    },
    mouthWidth: {
      default: 0.55,
      min: 0.3,
      max: 0.95,
      about: 'Half-width of the open vacuum flask mouth and its rolling vapour collar, in units.',
    },
    curlAmount: {
      default: 0.32,
      min: 0.08,
      max: 0.65,
      about: 'How tightly the rising steam ribbons curl and weave as they roll over the rim.',
    },
    windowGlints: {
      default: 10,
      min: 0,
      max: 26,
      about: 'Sunlit condensation sparkles catching the carriage window light inside the steam; 0 for none.',
    },
  },
  variants: {
    morningSun: {
      about: 'Warm morning sunlight pouring through the train window: amber-gold steam lit with bright cream glints and tall rising curls.',
      colors: ['#ffd98e', '#c97b3e', '#fff4c2'],
      params: { puffVolume: 1.35, riseHeight: 1.3, windowGlints: 22, carriageSway: 0.55 },
    },
    nightExpress: {
      about: 'Cool sleeper-carriage steam under a blue reading lamp: slow, leaning indigo-silver vapour with a deep, hushed puff and no sparkles.',
      colors: ['#8cb8ff', '#3b5280', '#d6f0ff'],
      speed: 0.78,
      params: { puffVolume: 1.2, capTwistSpeed: 0.65, carriageSway: -0.7, windowGlints: 0, curlAmount: 0.52 },
      parts: { windowGlint: { off: true } },
    },
    boilingHiss: {
      about: 'A freshly boiled flask unsealed fast: brisk cap twist, wide pressurised steam collar and a dense rapid jet of vapour.',
      colors: ['#ffe8d1', '#b86852', '#7de8ff'],
      speed: 1.35,
      params: { capTwistSpeed: 1.85, puffVolume: 1.7, mouthWidth: 0.82, riseHeight: 1.4, windowGlints: 16 },
    },
    mintInfusion: {
      about: 'A light herbal tea puff on a still platform halt: slender emerald-mint vapour rising almost straight up with no metal rim ring.',
      colors: ['#8ef2c8', '#34997a', '#d4ff8a'],
      params: { puffVolume: 0.7, carriageSway: 0.05, curlAmount: 0.45, riseHeight: 1.15, windowGlints: 12 },
      parts: { rim: { off: true } },
    },
    stoveWisps: {
      about: 'Two pale wisps of steam curl above a warm stove and fade into the morning light.',
      colors: ['#87969d', '#778b99', '#ffe5bd'],
      speed: 0.42,
      glow: 0.46,
      scale: 1.28,
      params: {
        puffVolume: 1.3, riseHeight: 0.91, carriageSway: 0.12,
        mouthWidth: 0.54, curlAmount: 0.31, windowGlints: 0,
      },
      parts: {
        rim: { off: true }, twistArc: { off: true }, collar: { off: true },
        windowGlint: { off: true }, light: { off: true },
        plume: { off: true },
      },
    },
    stoneDrift: {
      about: 'Cool grey wisps curl to the right and thin out as they drift past a stone edge.',
      colors: ['#beced3', '#738996', '#e0e9e8'],
      speed: 0.48,
      glow: 0.12,
      params: {
        puffVolume: 0.82, capTwistSpeed: 0.55, riseHeight: 0.78, carriageSway: 0.9,
        mouthWidth: 0.52, curlAmount: 0.56, windowGlints: 0,
      },
      parts: {
        rim: { off: true }, twistArc: { off: true }, collar: { off: true },
        windowGlint: { off: true }, light: { off: true },
        plume: { size: 1.6, colors: ['#a5b9be', '#718792', '#cfdbdd'] },
        curls: { colors: ['#94aeb9', '#667d87', '#bfccd0'] },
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
