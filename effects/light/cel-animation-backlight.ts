import { clamp01, defineEffect, ease, fade, keys, pulse, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { celAcetateStack, celBacklightBeam, celFrostedGlass } from '../../shapes/light-cel-animation-backlight.ts';

type Params =
  | 'layerGap'
  | 'glowStrength'
  | 'sheetCount'
  | 'sheetWidth'
  | 'climbSpeed'
  | 'sheetSkew'
  | 'glassTilt'
  | 'dust';

// Two seconds: a whole number of drawings in both stepped themes (30 at 15 fps toon, 24 at 12 fps pixel),
// and evenly divisible by the particle maximum lives (1 s and 0.5 s).
const PERIOD = 2;
const RELEASE = 0.6;
const UP = Math.PI / 2;

/** Smooth close curve over release: vanishes cleanly before the end with no lingering speck on flat themes. */
function closeTable(flat: boolean): (e: number) => number {
  return (e) => {
    const s = 1 - ease.in(clamp01(e / 0.78));
    return flat && s < 0.16 ? 0 : s;
  };
}

/** Shared builder for full and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const gap = fx.p.layerGap;
  const glow = fx.p.glowStrength;
  const sheets = Math.round(fx.p.sheetCount);
  const sheetW = fx.p.sheetWidth;
  const climb = Math.round(fx.p.climbSpeed);
  const skew = fx.p.sheetSkew;
  const tilt = fx.p.glassTilt;
  const phase = fx.rand.next();
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const shut = closeTable(flat);
  const settleGap = ramp(1, 0.18, ease.out);
  const ribbonClose = { size: keys([0, 1], [0.22, 0]), alpha: keys([0, 1], [0.22, 1], [0.24, 0]) };
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };

  // Unified quad centred at [0, 0] across all three shapes so close(), scale and stretch stay aligned,
  // with generous margin so halos and rising rays never clip a quad border even at max parameters.
  const stackH = (sheets - 1) * gap;
  const quadW = sheetW * 1.12 + Math.abs(skew) * 0.45 * (sheets - 1) + 0.44;
  const quadH = 0.5 * stackH + sheetW * tilt * 1.16 + 0.68;
  const baseY = -0.5 * stackH - 0.14;

  const table = {
    hx: quadW,
    hy: quadH,
    sheetW,
    tilt,
    gap,
    sheets,
    skew,
    glow,
    climb,
    solid: flat ? 1 : 0,
    calm: calm ? 1 : 0,
    phase,
  };

  // ---- 1. Frosted glass light-table slab & registration peg bar underneath the cel stack.
  fx.shape(celFrostedGlass, {
    name: 'frostedGlass',
    pos: [0, 0],
    size: [quadW, quadH],
    color: 'secondary',
    color2: 'core',
    color3: 'primary',
    glow: 0.48,
    p: { ...table, width: 0.08 * Math.sqrt(chunk) },
    close: { size: shut, p: { gap: settleGap } },
  });

  // ---- 2. Soft rising backlight column & studio rays passing up from the frosted glass.
  fx.shape(celBacklightBeam, {
    name: 'backlightBeam',
    pos: [0, 0],
    size: [quadW, quadH],
    color: 'core',
    color2: 'primary',
    color3: 'accent',
    glow: 0.92,
    p: { ...table, width: 0.1 * Math.sqrt(chunk) },
    close: { size: shut, p: { gap: settleGap, width: ramp(1, 0, ease.out) } },
  });

  // ---- 3. Stacked clear painted acetate sheets illuminating in turn from bottom to top.
  fx.shape(celAcetateStack, {
    name: 'acetateStack',
    pos: [0, 0],
    size: [quadW, quadH],
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    glow: 0.65,
    p: { ...table, width: 0.046 * Math.sqrt(chunk) },
    close: { size: shut, p: { gap: settleGap } },
  });

  // ---- 4. Luminous edge-seam light leaks grazing the front rims of the mid and top acetate sheets.
  const leakWidth = (0.062 + 0.025 * Math.min(glow, 1.8)) * Math.sqrt(chunk);
  const mid = 0.5 * (sheets - 1);
  for (let idx = 0; idx < 2; idx += 1) {
    const fi = idx === 0 ? Math.max(0, sheets - 1) : Math.floor(mid);
    const sx = (fi - mid) * skew * 0.44;
    const sy = baseY + 0.15 + fi * gap;
    const sw = sheetW * 0.88;
    const sh = sheetW * tilt * 0.88;
    const level = fi / Math.max(sheets - 1, 1);
    fx.ribbon({
      name: 'edgeLeaks',
      path: (s): Vec2 => {
        const x = sx + (s - 0.5) * 1.82 * sw - 0.14 * sh;
        const y = sy - sh * 0.92;
        return [x, y];
      },
      head: calm ? 0.92 : (u) => clamp01(((u * climb + phase + 1 - level * 0.5) % 1) * 1.45),
      tail: calm ? 0.08 : (u) => clamp01((((u * climb + phase + 1 - level * 0.5) % 1) - 0.35) * 1.55),
      width: (u) => {
        const p = (u * climb + phase) % 1;
        const dWave = Math.abs((((level - p + 0.5) % 1) + 1) % 1 - 0.5);
        const lit = calm ? 0.85 : Math.exp(-((dWave / 0.25) ** 2));
        return leakWidth * (0.35 + 0.65 * lit);
      },
      taper: (s) => Math.sin(s * Math.PI),
      color: ['accent', 'core', 'primary'],
      alpha: flat ? 1 : 0.88,
      glow: 0.95,
      segments: 16,
      close: ribbonClose,
    });
  }

  // ---- 5. Warm studio dust motes rising gently in the lamp beam above the frosted glass.
  const moteRate = fx.p.dust * 0.62 * fx.intensity;
  const moteSize = pix ? keys([0, 0.35], [0.16, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.25], [0.16, 1], [0.78, 0.85], [1, 0.15]);
  const moteAlpha = pix ? undefined : fade(0.14, 0.32);
  fx.sprites({
    name: 'beamDust',
    sprite: 'mote',
    rate: moteRate,
    life: [0.55, 1],
    from: { shape: 'box', w: sheetW * 1.35, h: Math.max(0.35, stackH * 0.65), at: [0, 0.05] },
    dir: UP,
    spread: 0.42,
    speed: calm ? [0.06, 0.14] : [0.16, 0.36],
    gravity: calm ? -0.45 : -1.35,
    drag: 1.55,
    wobble: calm ? undefined : { amp: 0.09, freq: 1.3 },
    size: [0.052, 0.095],
    sizeOver: moteSize,
    alphaOver: moteAlpha,
    color: ['core', 'accent', 'primary'],
    glow: 0.88,
    close: shrinkOut,
  });

  // ---- 6. Fine pigment / acetate specks drifting softly back down onto the lit frosted glass.
  const speckRate = fx.p.dust * 0.38 * fx.intensity;
  fx.sprites({
    name: 'celSpecks',
    sprite: 'shard',
    rate: speckRate,
    life: [0.3, 0.5],
    from: { shape: 'box', w: sheetW * 1.4, h: Math.max(0.3, stackH * 0.5), at: [0, 0.12] },
    dir: UP,
    spread: 1.2,
    speed: calm ? [0.08, 0.2] : [0.22, 0.52],
    gravity: calm ? 0.85 : 2.1,
    drag: 1.25,
    size: [0.046, 0.08],
    aspect: [1.1, 1.7],
    sizeOver: pix ? keys([0, 0.4], [0.15, 1], [0.75, 0.75], [1, 0]) : keys([0, 0.3], [0.15, 1], [1, 0.25]),
    alphaOver: pix ? undefined : fade(0.1, 0.32),
    color: ['accent', 'secondary', 'primary'],
    glow: 0.62,
    close: shrinkOut,
  });

  // ---- 7. Sustained under-glass studio lamp light warming up and holding steady.
  const breathe = pulse(1);
  fx.light({
    name: 'tableLight',
    pos: [0, baseY + 0.2],
    color: 'primary',
    intensity: (u) => (calm ? 0.85 : 0.75 + 0.25 * breathe(u)) * Math.min(1.6, 0.65 + 0.5 * glow),
    radius: sheetW * 2.4 + 1.4,
    close: { alpha: keys([0, 1], [0.8, 0]) },
  });

  // ---- Opening warm-up puff of beam motes right as the under-glass lamp clicks on.
  if (fx.p.dust > 0) {
    fx.sprites({
      name: 'beamDust',
      at: 0.14,
      loop: false,
      sprite: 'mote',
      count: Math.max(3, Math.round(fx.p.dust * 0.35 * k)),
      emit: 0.16,
      life: [0.35, 0.6],
      from: { shape: 'line', from: [-sheetW * 0.65, baseY + 0.15], to: [sheetW * 0.65, baseY + 0.15] },
      dir: UP,
      spread: 0.5,
      speed: [0.3, 0.7],
      gravity: -1.1,
      drag: 1.6,
      size: [0.05, 0.09],
      sizeOver: moteSize,
      alphaOver: moteAlpha,
      color: ['core', 'accent'],
      glow: 0.9,
      close: shrinkOut,
    });
    // Final brief warm-air lift as the lamp clicks off (finishes well before RELEASE ends).
    fx.sprites({
      name: 'beamDust',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(2, Math.round(fx.p.dust * 0.28 * k)),
      emit: 0.1,
      life: [0.16, 0.24],
      from: { shape: 'line', from: [-sheetW * 0.55, 0], to: [sheetW * 0.55, 0] },
      dir: UP,
      spread: 0.45,
      speed: [0.22, 0.5],
      gravity: -1.1,
      drag: 1.5,
      size: [0.05, 0.085],
      sizeOver: keys([0, 1], [0.65, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.25),
      color: ['core', 'accent'],
      glow: 0.85,
    });
  }

  // ---- Subtle lamp-switch click feel & quiet workroom studio audio.
  fx.feel({ at: 0.06, shake: 0.03, zoom: 0.014 });
  fx.sound('charge', { at: 0.02, volume: 0.32, pitch: 1.15 });
  fx.sound('portal', { loop: true, volume: 0.16, pitch: 1.35 });
  fx.sound('pop', { when: 'stop', volume: 0.34, pitch: 0.78 });
}

export default defineEffect({
  id: 'light.cel-animation-backlight',
  title: 'Cel Animation Backlight',
  category: 'light',
  kind: 'lightcast',
  objects: ['frostedGlass', 'acetateStack'],
  source: 'cel-animation-backlight/acetate-stack-glow-through',
  use: 'A stack of clear painted acetate cel sheets rests over a lit frosted glass table as backlight climbs through each layer in turn. Place it on a studio desk, drafting prop or glowing arcane altar and stop it to click the lamp off.',
  find: {
    en: [
      'cel animation',
      'backlight',
      'light table',
      'acetate sheets',
      'frosted glass',
      'cel stack',
      'multiplane',
      'glow through',
      'animation desk',
    ],
    zh: ['赛璐璐动画', '背光灯箱', '透写台', '透明赛璐璐片', '磨砂玻璃灯', '分层透光'],
  },
  events: ['objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.18,
  extent: 2.4,
  // At max params (sheetWidth 2.1, sheetCount 6, layerGap 0.48, sheetSkew 0.35, glassTilt 0.58): quadW ~3.34, quadH ~3.29.
  extentMax: 3.6,
  elemental: true,
  params: {
    layerGap: {
      default: 0.3,
      min: 0.12,
      max: 0.48,
      about: 'Vertical gap between stacked acetate sheets in units: 0.12 for a tight pile, 0.48 for an exploded multiplane stack.',
    },
    glowStrength: {
      default: 1,
      min: 0.35,
      max: 1.85,
      about: 'Strength of the backlight passing up through the frosted glass and each acetate sheet.',
    },
    sheetCount: {
      default: 4,
      min: 2,
      max: 6,
      about: 'Number of painted acetate cel sheets stacked over the light table; rounded to a whole number.',
    },
    sheetWidth: {
      default: 1.45,
      min: 0.85,
      max: 2.1,
      about: 'Half-width of the frosted glass light table and stacked acetate sheets in units.',
    },
    climbSpeed: {
      default: 1,
      min: 1,
      max: 3,
      about: 'Backlight waves climbing from the bottom sheet to the top per 2 s cycle; rounded to a whole number.',
    },
    sheetSkew: {
      default: 0.24,
      min: -0.35,
      max: 0.35,
      about: 'Sideways fan offset between successive sheets in the stack; 0 aligns every cel squarely on the pegs.',
    },
    glassTilt: {
      default: 0.42,
      min: 0.28,
      max: 0.58,
      about: 'Perspective foreshortening of the light table and cel sheets: 0.28 for a shallow angle, 0.58 for a steeper view.',
    },
    dust: {
      default: 14,
      min: 0,
      max: 36,
      about: 'Warm studio dust motes rising in the lamp beam and fine specks settling onto the glass per second; 0 for none.',
    },
  },
  variants: {
    tungstenStudio: {
      about: 'Warm vintage tungsten animation desk: golden-amber lamp climbing steadily through five aligned cels.',
      colors: ['#ffb84d', '#5c2e14', '#ffe699'],
      params: { sheetCount: 5, layerGap: 0.26, glowStrength: 1.25, sheetSkew: 0.08 },
    },
    daylightFluorescent: {
      about: 'Cool-white drafting tube lighting a tall six-sheet multiplane stack fanned cleanly to the side.',
      colors: ['#7ae4ff', '#1e4268', '#d9f8ff'],
      params: { sheetCount: 6, layerGap: 0.42, sheetSkew: 0.3, glowStrength: 1.35 },
    },
    colorKeyGel: {
      about: 'Vivid magenta-cyan optical printer gel test with rapid climbing light passes and lively rising beam dust.',
      colors: ['#ff4da6', '#331a66', '#4df2ff'],
      glow: 1.3,
      params: { climbSpeed: 3, glowStrength: 1.6, sheetCount: 4, dust: 30 },
    },
    nightDesk: {
      about: 'Dim after-hours studio workroom: low warm bulb, tight three-sheet pile, slow hum, and no settling specks.',
      colors: ['#d4a46a', '#2e2438', '#f5e0b8'],
      speed: 0.65,
      params: { glowStrength: 0.45, sheetCount: 3, layerGap: 0.16, dust: 6 },
      parts: { celSpecks: { off: true } },
    },
    glassPulse: {
      about: 'Turquoise light pulses through violet frosted glass and catches along the front edge.',
      colors: ['#006c85', '#311072', '#51ffda'],
      glow: 1.2,
      params: { sheetCount: 2, layerGap: 0.12, sheetSkew: 0, glassTilt: 0.52, climbSpeed: 2, glowStrength: 0.88, dust: 0 },
    },
    gemTableFade: {
      about: 'Emerald light glints off tiny shards above a glass tabletop and fades when stopped.',
      colors: ['#016456', '#291867', '#82fff3'],
      speed: 0.62,
      scale: 1.3,
      glow: 0.95,
      params: { sheetCount: 2, layerGap: 0.12, sheetWidth: 1.2, sheetSkew: 0, glassTilt: 0.32, glowStrength: 0.84, dust: 22 },
      parts: {
        acetateStack: { off: true },
        edgeLeaks: { off: true },
        beamDust: { off: true },
        celSpecks: { size: 7, colors: ['#dcffff', '#7133ff', '#18ffd5'] },
      },
    },
    compactPeg: {
      about: 'Small two-sheet key-frame check over a narrow tabletop lightbox with no studio dust.',
      params: { sheetWidth: 0.95, sheetCount: 2, layerGap: 0.2, dust: 0 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
