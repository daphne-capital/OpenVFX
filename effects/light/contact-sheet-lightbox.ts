import { clamp01, defineEffect, ease, fade, fall, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { contactFrames, lightboxGlass } from '../../shapes/light-contact-sheet-lightbox.ts';

type Params =
  | 'glassWarmth'
  | 'bulbFlicker'
  | 'edgeFalloff'
  | 'panelWidth'
  | 'panelHeight'
  | 'frameCount'
  | 'markSize'
  | 'motes';

const UP = Math.PI / 2;
// 5/3 s = exact whole frames in stepped themes (25 at 15 fps toon, 20 at 12 fps pixel).
const DUR = 5 / 3;

function make(fx: Fx<Params>, calm: boolean): void {
  const warmth = fx.p.glassWarmth;
  const flicker = fx.p.bulbFlicker * (calm ? 0.15 : 1);
  const falloff = fx.p.edgeFalloff;
  const pw = fx.p.panelWidth;
  const ph = fx.p.panelHeight;
  const frameN = Math.round(fx.p.frameCount);
  const markScale = fx.p.markSize;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Pad quads by 1.32 so outer glow never clips at the quad border.
  const quadW = pw * 1.32 * k;
  const quadH = ph * 1.32 * k;

  // Panel open -> gradual bulb warmup -> steady even glow -> crisp shut-off before DUR (zero ghosts).
  const panelDur = 1.50;
  const panelEnv = (u: number): number => {
    if (u < 0.10) return 0.35 + 0.65 * ease.outBack(u / 0.10);
    if (u < 0.84) return 1;
    const c = 1 - ease.in(clamp01((u - 0.84) / 0.14));
    return flat && c < 0.22 ? 0 : c;
  };
  // Gradual bulb climb curve with two brief warmup dips scaled by bulbFlicker (smooth climb in reduced mode).
  const warmupCurve = (u: number): number => {
    const base = 0.08 + 0.92 * ease.smooth(clamp01(u / 0.50));
    if (calm) return base;
    const dip1 = Math.exp(-(((u - 0.20) / 0.036) ** 2)) * 0.30 * Math.min(1.4, flicker);
    const dip2 = Math.exp(-(((u - 0.35) / 0.032) ** 2)) * 0.22 * Math.min(1.4, flicker);
    return clamp01(base - dip1 - dip2);
  };

  // ---- 1. Milky backlit light-table glass panel.
  if (soft) {
    fx.shape(glow, {
      name: 'glass',
      at: 0.04,
      dur: 1.44,
      size: [(u) => quadW * (1.06 + 0.16 * warmth) * panelEnv(u), (u) => quadH * (1.06 + 0.16 * warmth) * panelEnv(u)],
      color: 'accent',
      color2: 'accent',
      glow: 0.85,
      alpha: (u) => (0.34 + 0.2 * warmth) * warmupCurve(u) * fade(0.08, 0.22)(u),
      p: { power: 1.55 },
    });
  }
  fx.shape(lightboxGlass, {
    name: 'glass',
    at: 0,
    dur: panelDur,
    size: [(u) => quadW * panelEnv(u), (u) => quadH * panelEnv(u)],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.42,
    alpha: flat ? 1 : fade(0.06, 0.14),
    p: {
      warmup: warmupCurve,
      warmth,
      flicker,
      falloff,
      phase: (u) => u * (calm ? 0.4 : 2.6),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Contact-sheet film strip with tiny backlit frames and glowing sprocket holes.
  fx.shape(contactFrames, {
    name: 'frames',
    at: 0.02,
    dur: 1.48,
    size: [(u) => quadW * 0.96 * panelEnv(u), (u) => quadH * 0.96 * panelEnv(u)],
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    glow: 0.48,
    alpha: flat ? 1 : fade(0.08, 0.14),
    p: {
      frames: frameN,
      lit: (u) => 0.3 + 0.85 * warmupCurve(u) * (0.7 + 0.3 * warmth),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 3. Hairline fluorescent flicker streaks zipping across the milky glass during warmup.
  const innerW = quadW * 0.60;
  const innerH = quadH * 0.52;
  const flickerSpecs: readonly { at: number; dur: number; yFrac: number; dir: number }[] = calm
    ? [{ at: 0.22, dur: 0.34, yFrac: 0.22, dir: 1 }]
    : [
        { at: 0.14, dur: 0.30, yFrac: 0.32, dir: 1 },
        { at: 0.28, dur: 0.30, yFrac: -0.28, dir: -1 },
      ];
  for (const fl of flickerSpecs) {
    const flW = Math.max((0.032 + 0.028 * fx.p.bulbFlicker) * k * (flat ? Math.max(1.2, chunk * 0.85) : 1), pix ? 0.09 : 0);
    const flEnv = (u: number): number => {
      const e = Math.sin(u * Math.PI);
      return flat && e < 0.25 ? 0 : e;
    };
    fx.ribbon({
      name: 'flickers',
      at: fl.at,
      dur: fl.dur,
      path: (s, u) => {
        const x = (-innerW + 2 * innerW * s) * fl.dir;
        const y = innerH * fl.yFrac + 0.06 * Math.sin(s * TAU + u * TAU) * innerH;
        return [x, y];
      },
      head: (u) => ease.outCubic(clamp01(u / 0.55)),
      tail: (u) => ease.in(clamp01((u - 0.32) / 0.68)),
      width: (u) => flW * flEnv(u),
      taper: (s) => 0.5 + 0.5 * Math.sin(s * Math.PI),
      color: ['accent', 'core', 'accent'],
      alpha: (u) => (flEnv(u) > 0.005 ? 1 : 0),
      glow: 0.95,
      segments: 14,
    });
  }

  // ---- 4. Hand-drawn grease-pencil keeper ring circling one selected frame once the glow settles.
  const markAt = 0.52;
  const markDur = 0.88;
  const cellSpan = (quadW * 0.62 * 1.88) / Math.max(2, frameN);
  const pickIdx = Math.min(frameN - 1, Math.floor(frameN * 0.62));
  const markCx = -quadW * 0.62 * 0.94 + (pickIdx + 0.5) * cellSpan;
  const markRx = Math.max(0.26, cellSpan * 0.54) * markScale;
  const markRy = quadH * 0.26 * markScale;
  const markW = Math.max(0.102 * k * (flat ? Math.max(1.15, chunk * 0.85) : 1), pix ? 0.115 : 0);
  const markEnv = (u: number): number => {
    if (u < 0.78) return 1;
    const c = 1 - ease.in(clamp01((u - 0.78) / 0.20));
    return flat && c < 0.22 ? 0 : c;
  };
  fx.ribbon({
    name: 'mark',
    at: markAt,
    dur: markDur,
    path: (s) => {
      // Slight hand-drawn overshoot loop (1.08 turns) with subtle organic pencil wobble.
      const ang = -0.35 + s * TAU * 1.08;
      const wob = 1 + 0.05 * Math.sin(ang * 3 + 0.8);
      return [markCx + Math.cos(ang) * markRx * wob, Math.sin(ang) * markRy * wob];
    },
    head: (u) => ease.outCubic(clamp01(u / 0.34)),
    tail: (u) => ease.in(clamp01((u - 0.78) / 0.22)),
    width: (u) => markW * markEnv(u),
    taper: (s) => 0.76 + 0.24 * Math.sin(s * Math.PI),
    color: ['accent', 'accent'],
    alpha: (u) => (markEnv(u) > 0.005 ? 1 : 0),
    glow: 0.65,
    segments: 24,
  });

  // ---- 5. Fluorescent ballast sparks popping briefly from the left & right tube sockets during warmup.
  const sparkCount = (5 + 6 * fx.p.bulbFlicker) * fx.intensity;
  fx.sprites({
    name: 'sparks',
    at: 0.12,
    sprite: 'spark',
    count: sparkCount,
    emit: 0.36,
    life: [0.22, 0.42],
    from: { shape: 'box', w: innerW * 1.9, h: innerH * 0.9 },
    dir: UP,
    spread: 1.5,
    speed: [0.4, 1.3],
    gravity: -1.1,
    drag: 2.2,
    size: [0.05, 0.085],
    aspect: [1.8, 3.0],
    sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.75, 0.65], [1, 0]) : fall(0.28),
    alphaOver: pix ? undefined : fade(0.1, 0.34),
    color: ['core', 'accent', 'primary'],
    glow: 1,
  });

  // ---- 6. Warm studio dust motes rising gently off the lit glass (real negative buoyancy gravity).
  if (fx.p.motes > 0) {
    fx.sprites({
      name: 'motes',
      at: 0.16,
      sprite: 'mote',
      count: fx.p.motes * fx.intensity,
      emit: 0.65,
      life: [0.32, 0.54],
      from: { shape: 'box', w: innerW * 1.75, h: innerH * 1.35 },
      dir: UP,
      spread: 0.75,
      speed: [0.25, 0.65],
      gravity: -1.45,
      drag: 1.6,
      size: [0.055, 0.10],
      sizeOver: pix
        ? keys([0, 0.35], [0.2, 1], [0.74, 0.72], [1, 0])
        : keys([0, 0.25], [0.2, 1], [0.76, 0.7], [1, 0.15]),
      alphaOver: pix ? undefined : fade(0.12, 0.34),
      wobble: calm ? undefined : { amp: 0.1, freq: 1.4 },
      color: ['accent', 'primary', 'secondary'],
      glow: 1,
    });
  }

  // ---- 7. Ambient table backlight climbing with warmup and easing cleanly out.
  fx.light({
    name: 'light',
    at: 0.02,
    dur: 1.5,
    pos: [0, 0],
    color: 'primary',
    intensity: (u) => (0.55 + 0.55 * warmth) * warmupCurve(u) * fall(0.78)(u),
    radius: pw * 2.2 + ph,
  });

  fx.feel({ at: 0.10, shake: 0.03, zoom: 0.015 });
  fx.sound('charge', { at: 0.04, volume: 0.45, pitch: 1.08 });
  fx.sound('sparkle', { at: 0.54, volume: 0.38, pitch: 1.18 });
}

export default defineEffect({
  id: 'light.contact-sheet-lightbox',
  title: 'Contact Sheet Lightbox',
  category: 'light',
  kind: 'glow',
  objects: ['glass', 'frames'],
  source: 'contact-sheet-lightbox/lightbox-warmup-glass',
  use: 'A milky studio light table warms up with hairline flickers until its backlit glass glows evenly beneath a contact-sheet film strip and keeper ring. Play it for inspection or selection.',
  find: {
    en: [
      'contact sheet',
      'lightbox',
      'light table',
      'photo strip',
      'milky glass',
      'bulb warmup',
      'grease pencil',
      'film strip',
      'inspection light',
    ],
    zh: ['灯箱', '看片台', '接触印相', '胶片条', '灯管预热', '光桌', '选片圈'],
  },
  events: ['ui.ready', 'ui.select'],
  timing: 'once',
  duration: DUR,
  extent: 2.6,
  // At max params (panelWidth 2.35, panelHeight 1.7, glassWarmth 1.3), the 1.32x padded light table and soft halo
  // reach ~3.7 horizontally and ~2.8 vertically.
  extentMax: 4.1,
  elemental: true,
  params: {
    glassWarmth: {
      default: 0.75,
      min: 0.2,
      max: 1.3,
      about: 'How brightly and broadly the milky backlit glass warms toward its glowing core.',
    },
    bulbFlicker: {
      default: 0.85,
      min: 0.1,
      max: 1.8,
      about: 'Strength of the hairline fluorescent warmup flickers and ballast sparks across the glass.',
    },
    edgeFalloff: {
      default: 0.75,
      min: 0.2,
      max: 1.5,
      about: 'How steeply the light-table brightness dims toward its outer frame and corners.',
    },
    panelWidth: {
      default: 1.65,
      min: 0.95,
      max: 2.35,
      about: 'Half-width of the glowing light-table glass panel in units.',
    },
    panelHeight: {
      default: 1.15,
      min: 0.65,
      max: 1.7,
      about: 'Half-height of the glowing light-table glass panel in units.',
    },
    frameCount: {
      default: 4,
      min: 2,
      max: 6,
      about: 'Number of tiny contact-sheet frames laid along the backlit film strip; rounded to a whole number.',
    },
    markSize: {
      default: 1.0,
      min: 0.55,
      max: 1.55,
      about: 'Scale of the hand-drawn grease-pencil keeper ring looped around the selected frame.',
    },
    motes: {
      default: 14,
      min: 0,
      max: 34,
      about: 'Warm studio dust motes drifting upward off the lit glass; 0 for none.',
    },
  },
  variants: {
    tungstenDesk: {
      about: 'A warm honey-amber night desk: broad warm glow, gentle flicker, five frames and a slower calm climb.',
      colors: ['#ffd166', '#8a4c16', '#ff6b4a'],
      speed: 0.8,
      params: { glassWarmth: 1.2, bulbFlicker: 0.4, frameCount: 5, edgeFalloff: 0.95 },
    },
    coldFluorescent: {
      about: 'A crisp daylight viewing box: wide blue-white panel, lively ballast flicker, six frames and vivid pink keeper ring.',
      colors: ['#7ce6ff', '#244a7a', '#ff4fa3'],
      params: { panelWidth: 2.1, bulbFlicker: 1.55, glassWarmth: 1.05, edgeFalloff: 0.45, frameCount: 6 },
    },
    darkroomRuby: {
      about: 'A compact ruby safelight table: steep corner falloff, three frames and no drifting dust motes.',
      colors: ['#ff5768', '#5e1120', '#ffbe55'],
      params: { panelWidth: 1.2, panelHeight: 0.9, edgeFalloff: 1.4, motes: 0, frameCount: 3 },
    },
    bareGlass: {
      about: 'Pure warming mint-emerald light-table glass with the contact-sheet film strip switched off.',
      colors: ['#6cf2b8', '#1c6e54', '#e6ff9c'],
      params: { glassWarmth: 1.15, bulbFlicker: 1.25, edgeFalloff: 0.8 },
      parts: { frames: { off: true } },
    },
    tableStripes: {
      about: 'Two golden stripes sweep across a light table as the glass warms to amber.',
      colors: ['#d78b3a', '#64311f', '#ffca56'],
      speed: 0.55,
      glow: 0.72,
      params: { panelWidth: 2.15, panelHeight: 0.98, glassWarmth: 0.65, bulbFlicker: 0.65, edgeFalloff: 0.52, motes: 0 },
      parts: { frames: { off: true }, mark: { off: true }, sparks: { off: true }, flickers: { size: 3 } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
