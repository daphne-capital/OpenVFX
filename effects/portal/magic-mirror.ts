import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { mirrorFrame, mirrorGlass, mirrorGlints, mirrorShine } from '../../shapes/mirror.ts';

type Params =
  | 'width'
  | 'height'
  | 'shineSpeed'
  | 'shineWidth'
  | 'frame'
  | 'ornate'
  | 'glints'
  | 'motes'
  | 'shards';

// Two seconds: a whole number of frames in the stepped themes (30 at 15 fps toon, 24 at 12 fps pixel).
const PERIOD = 2;
// Seconds the opening trace takes before handing off seamlessly to the standing loop.
const OPEN = 0.42;
// Seconds the closing fracture and fade takes after stop().
const RELEASE = 0.8;
// Oval radius inside its quad (-1..1), leaving ample room for finials, glints and outer glow halo.
const OVAL_R = 0.72;
const SHINE_R = 0.695;
// Extra quad room for frame star glints so their soft halo never clips the quad edge.
const GLINT_ROOM = 1.28;

/** Shared builder for normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.width;
  const H = fx.p.height;
  const k = Math.sqrt(fx.intensity);
  const quadW = W / OVAL_R;
  const quadH = H / OVAL_R;
  const ratio = W / Math.max(H, 0.1);
  const phase = fx.rand.next();

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const solid = flat ? 1 : 0;
  const chunk = Math.min(fx.look.chunk, 1.45);
  const rimWidth = 0.048 * chunk * fx.p.frame;
  const sweep = calm ? 0 : Math.round(fx.p.shineSpeed);
  const glintCount = Math.round(fx.p.glints);
  const glintSize = 0.112 * Math.sqrt(chunk);

  // Live 'touch' input drives outward ripples across the mirror glass.
  const touchRipple = (): number => clamp01(fx.input('touch', 0));
  // Gentle opening settle ripple as the glass seals inside the frame.
  const introRipple = (u: number): number => 0.55 * bump(0.68)(u);

  // Closing curves over release e in 0..1:
  // `hold` ramps 1 -> 0 so `closeE = 1 - hold` drives cracks (0..0.38) and shard-by-shard dissolve (0.22..0.86).
  const closeHold = ramp(1, 0);
  const closeGlassSize = keys([0, 1], [0.90, 1], [0.96, 0]);
  const closeFrameRim = keys([0, 1], [0.32, 1], [0.82, 0]);
  const closeFrameSize = keys([0, 1], [0.80, 1], [0.92, 0]);
  const closeGlintSize = keys([0, 1], [0.28, 0]);
  const closeMoteSize = keys([0, 1], [0.34, 0]);

  // ---- Opening (0..OPEN): the oval frame draws itself symmetrically from the top crown down both sides,
  // while the mirror surface wipes cleanly open inside it and brief rim sparkles mark the seal.
  const introOpen = (u: number): number => ease.outCubic(clamp01((u - 0.10) / 0.90));
  const introDraw = (u: number): number => 0.08 + 0.92 * ease.outCubic(u);

  fx.shape(mirrorGlass, {
    name: 'glass',
    loop: false,
    dur: OPEN,
    size: [quadW, quadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: flat ? 0 : 0.22,
    p: {
      radius: OVAL_R,
      ratio,
      open: introOpen,
      touch: touchRipple,
      ripple: introRipple,
      hold: 1,
      phase,
      solid,
    },
  });

  fx.shape(mirrorShine, {
    name: 'shine',
    loop: false,
    dur: OPEN,
    size: [quadW, quadH],
    color: 'core',
    color2: 'primary',
    color3: 'accent',
    glow: flat ? 0 : 0.85,
    p: {
      radius: SHINE_R,
      ratio,
      open: introOpen,
      sweep: 0,
      band: fx.p.shineWidth,
      touch: touchRipple,
      ripple: introRipple,
      hold: 1,
      phase,
      solid,
    },
  });

  fx.shape(mirrorFrame, {
    name: 'frame',
    loop: false,
    dur: OPEN,
    size: [quadW, quadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: flat ? 0 : 0.72,
    p: {
      radius: OVAL_R,
      ratio,
      rim: rimWidth,
      draw: introDraw,
      ornate: fx.p.ornate,
      shimmer: calm ? 0 : 1,
      phase,
      solid,
    },
  });

  if (glintCount > 0) {
    fx.sprites({
      name: 'glints',
      loop: false,
      at: OPEN * 0.52,
      sprite: 'flare',
      count: Math.max(2, Math.round(glintCount * 1.1 * k)),
      emit: 0.16,
      life: [0.22, 0.34],
      from: { shape: 'box', w: W * 1.45, h: H * 1.55 },
      dir: Math.PI / 2,
      spread: TAU,
      speed: [0.15, 0.45],
      gravity: -0.45,
      drag: 2.5,
      size: [0.06, 0.11],
      sizeOver: flat ? keys([0, 0.4], [0.25, 1], [0.75, 0.8], [1, 0]) : bump(0.35),
      alphaOver: flat ? undefined : fade(0.1, 0.35),
      spin: calm ? 0 : [-2.5, 2.5],
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0 : 0.9,
    });
  }

  fx.light({
    name: 'light',
    loop: false,
    dur: OPEN,
    color: 'primary',
    intensity: ramp(0.2, 1.15, ease.out),
    radius: Math.max(W, H) * 3.2,
  });

  // ---- Standing loop (at: OPEN, period: 2 s): smooth reflective glass, slow diagonal twin shine,
  // ornate beveled oval frame, small star glints resting on the frame, and gentle buoyant mirror motes.
  fx.shape(mirrorGlass, {
    name: 'glass',
    at: OPEN,
    size: [quadW, quadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: flat ? 0 : 0.22,
    p: {
      radius: OVAL_R,
      ratio,
      open: 1,
      touch: touchRipple,
      ripple: 0,
      hold: 1,
      phase,
      solid,
    },
    close: {
      size: closeGlassSize,
      p: { hold: closeHold },
    },
  });

  fx.shape(mirrorShine, {
    name: 'shine',
    at: OPEN,
    size: [quadW, quadH],
    color: 'core',
    color2: 'primary',
    color3: 'accent',
    glow: flat ? 0 : 0.88,
    p: {
      radius: SHINE_R,
      ratio,
      open: 1,
      sweep,
      band: fx.p.shineWidth,
      touch: touchRipple,
      ripple: 0,
      hold: 1,
      phase,
      solid,
    },
    close: {
      size: closeGlassSize,
      p: { hold: closeHold },
    },
  });

  fx.shape(mirrorFrame, {
    name: 'frame',
    at: OPEN,
    size: [quadW, quadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: flat ? 0 : 0.72,
    p: {
      radius: OVAL_R,
      ratio,
      rim: rimWidth,
      draw: 1,
      ornate: fx.p.ornate,
      shimmer: calm ? 0 : 1,
      phase,
      solid,
    },
    close: {
      size: closeFrameSize,
      p: { rim: closeFrameRim },
    },
  });

  if (glintCount > 0) {
    fx.shape(mirrorGlints, {
      name: 'glints',
      at: OPEN,
      size: [quadW * GLINT_ROOM, quadH * GLINT_ROOM],
      color: 'core',
      color2: 'accent',
      color3: 'primary',
      glow: flat ? 0 : 0.95,
      p: {
        radius: OVAL_R / GLINT_ROOM,
        ratio,
        count: glintCount,
        size: glintSize / GLINT_ROOM,
        calm: calm ? 1 : 0,
        phase,
        solid,
      },
      close: { size: closeGlintSize },
    });
  }

  // Gentle reflective dust motes drifting upward around the mirror with real buoyant negative gravity.
  // Max life 1.0 divides PERIOD (2.0) evenly so the looping stream closes seamlessly.
  if (fx.p.motes > 0) {
    fx.sprites({
      name: 'motes',
      at: OPEN,
      sprite: 'mote',
      rate: fx.p.motes * fx.intensity,
      life: [0.6, 1.0],
      from: { shape: 'box', w: W * 1.5, h: H * 1.45 },
      dir: Math.PI / 2,
      spread: 0.7,
      speed: [0.1, 0.3],
      gravity: -0.65,
      drag: 0.6,
      size: [0.06, 0.105],
      sizeOver: pix
        ? keys([0, 0.4], [0.18, 1], [0.75, 0.8], [1, 0])
        : flat
          ? keys([0, 0.3], [0.18, 1], [0.78, 0.85], [1, 0])
          : keys([0, 0.2], [0.18, 1], [0.75, 0.7], [1, 0.1]),
      alphaOver: flat ? undefined : fade(0.14, 0.35),
      wobble: calm ? undefined : { amp: 0.08, freq: 1.0 },
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0 : 0.85,
      close: { size: closeMoteSize },
    });
  }

  fx.light({
    name: 'light',
    at: OPEN,
    color: 'primary',
    intensity: (u) => 0.85 + 0.15 * Math.cos(u * TAU),
    radius: Math.max(W, H) * 3.0,
    close: { alpha: keys([0, 1], [0.2, 1.15], [0.85, 0]) },
  });

  // ---- Closing (when: 'stop'): as the glass cracks into fine lines and dissolves, crystalline glass
  // shards detach and fall under real gravity so gravity, wind and floor bounce all reach them.
  if (fx.p.shards > 0) {
    fx.sprites({
      name: 'shards',
      when: 'stop',
      at: 0.15,
      sprite: 'shard',
      count: fx.p.shards * k,
      emit: 0.1,
      life: [0.26, 0.42],
      from: { shape: 'box', w: W * 1.2, h: H * 1.3 },
      dir: Math.PI / 2,
      spread: TAU,
      speed: calm ? [0.25, 0.6] : [0.6, 1.45],
      gravity: 5.5,
      drag: 1.0,
      size: flat ? [0.055, 0.095] : [0.075, 0.13],
      aspect: [1.3, 2.2],
      rot: [0, TAU],
      spin: calm ? 0 : [-7, 7],
      sizeOver: flat ? keys([0, 1], [0.7, 0.88], [1, 0]) : fall(0.45),
      alphaOver: flat ? undefined : fall(0.5),
      color: ['core', 'accent', 'primary', 'secondary'],
      glow: flat ? 0 : 0.78,
    });
  }

  // ---- Audio & camera feel
  fx.sound('sparkle', { volume: 0.65, pitch: 1.05 });
  fx.sound('portal', { loop: true, volume: 0.55, pitch: 1.15 });
  fx.sound('pop', { when: 'stop', at: 0.08, volume: 0.7, pitch: 1.35 });
  fx.sound('whoosh', { when: 'stop', at: 0.24, volume: 0.45, pitch: 1.1 });

  if (!calm) {
    fx.feel({ at: OPEN * 0.85, shake: 0.04, zoom: 0.012 });
    fx.feel({ when: 'stop', at: 0.06, shake: 0.07 });
  }
}

export default defineEffect({
  id: 'portal.magic-mirror',
  title: 'Mirror portal',
  category: 'portal',
  use: 'An oval mirror portal that a character can step through; place it upright at the gateway and stop it to crack the glass shut.',
  find: {
    en: ['magic mirror', 'mirror portal', 'looking glass', 'reflective portal', 'oval portal', 'scrying mirror', 'glass gate'],
    zh: ['魔镜', '镜子传送门', '水银镜门', '椭圆传送门', '镜面门'],
  },
  events: ['portal.open', 'teleport.gate'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 2.25,
  extentMax: 3.6,
  elemental: true,
  params: {
    width: { default: 0.78, min: 0.45, max: 1.4, about: 'Half-width of the oval mirror in units.' },
    height: { default: 1.25, min: 0.75, max: 2.0, about: 'Half-height of the oval mirror in units.' },
    shineSpeed: {
      default: 1,
      min: 0,
      max: 3,
      about: 'Diagonal shine sweeps across the mirror every 2 s; 0 for none. Rounded to a whole number.',
    },
    shineWidth: { default: 1, min: 0.4, max: 2.2, about: 'Width of the diagonal shine ribbons drifting across the glass.' },
    frame: { default: 1, min: 0.45, max: 1.9, about: 'Thickness of the oval mirror frame.' },
    ornate: { default: 1, min: 0, max: 1.8, about: 'Size of the top crown, base finial and side clasps on the frame; 0 for none.' },
    glints: { default: 5, min: 0, max: 8, about: 'Small star glints resting around the oval frame; 0 for none. Rounded to a whole number.' },
    motes: { default: 10, min: 0, max: 28, about: 'Reflective dust motes drifting upward around the mirror per second; 0 for none.' },
    shards: { default: 14, min: 0, max: 32, about: 'Crystalline glass shards falling when the mirror cracks on stop; 0 for none.' },
  },
  variants: {
    silver: {
      about: 'A classic moonlight looking-glass in cool silver and ice with a slender ornate frame.',
      colors: ['#9ec5f0', '#3b4f78', '#6ed4ff'],
      params: { frame: 0.8, ornate: 1.25, shineWidth: 1.25 },
    },
    royal: {
      about: 'A grand gilded archway mirror with a tall crown, heavy sculpted border and rich amethyst glass.',
      colors: ['#ffd24c', '#9c5a10', '#b56bff'],
      params: { frame: 1.6, ornate: 1.7, glints: 8, width: 0.92, height: 1.5 },
    },
    shadow: {
      about: 'A dark scrying glass in obsidian violet with a still surface, faint glints and a sharp shatter.',
      colors: ['#6b4cff', '#1c1038', '#c46bff'],
      params: { shineSpeed: 0, ornate: 0.5, glints: 2, motes: 4, shards: 24 },
      parts: { shine: { opacity: 0.55 } },
    },
    handMirror: {
      about: 'A compact scrying mirror with a delicate rim, swift double shine and a light shatter.',
      params: { width: 0.62, height: 0.78, frame: 0.62, ornate: 0.35, shineSpeed: 2, motes: 4, shards: 8 },
      volume: 0.7,
    },
    grand: {
      about: 'A wide luminous gateway mirror with broad twin gleams, lively glints and a heavy glass shatter.',
      colors: ['#62e8ff', '#2a4fb8', '#ff7ee2'],
      params: { width: 1.22, height: 1.75, shineSpeed: 2, shineWidth: 1.7, glints: 8, motes: 22, shards: 28 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
