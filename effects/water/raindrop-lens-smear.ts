import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { lensBead, lensMist } from '../../shapes/water-raindrop-lens-smear.ts';

type Param =
  | 'beadSize'
  | 'mistDensity'
  | 'highlightGlint'
  | 'smearSlide'
  | 'mistRadius'
  | 'dropletSag'
  | 'glintCount'
  | 'sideDrips';

const DOWN = -Math.PI / 2;
const DURATION = 1.25;

/** Path of the raindrop bead as it condenses on the upper lens, swells, then glides downward leaving a smear. */
function beadPoint(startY: number, slide: number, sway: number, u: number): readonly [number, number] {
  // Swells in place near startY until u = 0.20, then glides smoothly down the glass with a subtle S-waver.
  const slip = ease.inOut(clamp01((u - 0.20) / 0.80));
  const x = sway * Math.sin(slip * Math.PI * 1.35);
  const y = startY - slide * slip;
  return [x, y];
}

/** Shared builder for both normal and reduced-motion (`calm`) plays. */
function buildLensBead(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;

  const beadR = fx.p.beadSize * k;
  const glintAmt = fx.p.highlightGlint;
  const slide = (calm ? fx.p.smearSlide * 0.38 : fx.p.smearSlide) * k;
  const mistR = fx.p.mistRadius * k;
  const sag = fx.p.dropletSag;
  const phase = fx.rand.next();
  const sway = (calm ? 0.05 : 0.16) * k * fx.rand.sign();

  // Form high on the lens element so the long downward smear track fills the frame gracefully.
  const startY = Math.min(1.02 * k, 0.34 * k + 0.38 * slide);

  // ---- 1. Condensation mist film: delicate dew halo blooming around the upper condensation spot then clearing.
  const mistDur = 0.72;
  const mistRadiusCurve = (u: number): number => {
    const spread = 0.42 + 0.32 * ease.outCubic(clamp01(u / 0.32));
    const drawIn = 0.20 * ease.in(clamp01((u - 0.50) / 0.50));
    return Math.min(0.76, Math.max(0.24, spread - drawIn));
  };
  const mistWidthCurve = (u: number): number => {
    const base = pix ? 0.14 : flat ? 0.115 : 0.095;
    const env = flat
      ? keys([0, 0.36], [0.22, 0.96], [0.62, 0.80], [0.76, 0.55], [0.80, 0])(u)
      : keys([0, 0.24], [0.22, 0.96], [0.64, 0.72], [0.98, 0])(u);
    return base * env;
  };

  if (soft) {
    fx.shape(glow, {
      name: 'condensation',
      at: 0,
      dur: mistDur,
      pos: [0, startY],
      size: mistR * 1.15,
      color: 'secondary',
      color2: 'primary',
      glow: 0.5,
      alpha: keys([0, 0.12], [0.24, 0.38], [0.64, 0.24], [0.96, 0]),
      p: { radius: 0.86, power: 1.9 },
    });
  }

  fx.shape(lensMist, {
    name: 'condensation',
    at: 0,
    dur: mistDur,
    pos: [0, startY],
    size: mistR * 1.12,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.58 : 0,
    alpha: flat ? 1 : keys([0, 0.24], [0.18, 0.86], [0.68, 0.70], [0.98, 0]),
    p: {
      radius: mistRadiusCurve,
      width: mistWidthCurve,
      arcs: 3,
      phase,
    },
  });

  // ---- 2. Wet lens smear track: gleaming twin-tone water streak + tiny clinging micro-beads left behind the drop.
  const smearAt = 0.22;
  const smearDur = 0.86;
  const smearW = (0.24 + 0.18 * beadR) * (flat ? Math.min(1.15, Math.sqrt(fx.look.chunk)) : 1);
  fx.ribbon({
    name: 'smearTrack',
    at: smearAt,
    dur: smearDur,
    segments: 20,
    path: (s) => beadPoint(startY, slide, sway, 0.20 + 0.80 * s),
    head: ramp(0.05, 1, ease.inOut),
    tail: keys([0, 0], [0.56, 0.02], [0.84, 0.58], [1, 1]),
    width: keys([0, smearW * 0.5], [0.24, smearW], [0.76, smearW * 0.78], [1, 0]),
    taper: (s) => 0.32 + 0.68 * s,
    color: ['secondary', 'primary', 'accent'],
    alpha: flat ? 1 : keys([0, 0.3], [0.16, 0.92], [0.78, 0.72], [1, 0]),
    glow: soft ? 0.75 : 0,
  });

  // Narrow bright specular highlight edge running along the left lip of the wet smear track.
  fx.ribbon({
    name: 'smearTrack',
    at: smearAt + 0.02,
    dur: smearDur - 0.04,
    segments: 18,
    path: (s) => {
      const [bx, by] = beadPoint(startY, slide, sway, 0.20 + 0.80 * s);
      return [bx - 0.11 * beadR, by];
    },
    head: ramp(0.05, 1, ease.inOut),
    tail: keys([0, 0], [0.54, 0.03], [0.82, 0.60], [1, 1]),
    width: keys([0, smearW * 0.22], [0.24, smearW * 0.4], [0.76, smearW * 0.26], [1, 0]),
    taper: (s) => 0.25 + 0.75 * s,
    color: ['primary', 'accent', 'core'],
    alpha: flat ? 1 : keys([0, 0.32], [0.18, 0.94], [0.78, 0.68], [1, 0]),
    glow: soft ? 0.88 : 0,
  });

  // Two tiny clinging micro-beads left behind along the glistening smear track as the heavy drop passes.
  const residueSpots: readonly (readonly [number, number, number])[] = [
    [0.42, 0.24, 0.38],
    [0.64, 0.19, 0.56],
  ];
  for (const [trackU, rMul, atSec] of residueSpots) {
    const [rx, ry] = beadPoint(startY, slide, sway, trackU);
    fx.shape(lensBead, {
      name: 'smearTrack',
      at: atSec,
      dur: 0.48,
      pos: [rx, ry],
      size: (u) => {
        const pop = keys([0, 0.4], [0.18, 1], [0.72, 0.86], [0.84, flat ? 0 : 0.35], [1, 0])(u);
        return beadR * rMul * pop;
      },
      color: 'secondary',
      color2: 'primary',
      color3: 'accent',
      glow: soft ? 0.75 : 0,
      alpha: flat ? 1 : keys([0, 0.4], [0.18, 0.94], [0.75, 0.8], [0.98, 0]),
      p: { scale: 0.78, sag: 0.35, glint: glintAmt * 0.85, phase },
    });
  }

  // ---- 3. Hero swelling raindrop bead: condenses, swells with water, catches its crisp highlight, slides & clears.
  const beadAt = 0.01;
  const beadDur = 1.08;
  const beadSizeCurve = (u: number): number => {
    const swell = 0.34 + 0.66 * ease.outCubic(clamp01(u / 0.34));
    const close = flat
      ? keys([0, 1], [0.78, 0.96], [0.88, 0.58], [0.91, 0])(u)
      : keys([0, 1], [0.78, 0.96], [0.96, 0.36], [1, 0])(u);
    return beadR * 1.02 * swell * close;
  };
  const beadSagCurve = (u: number): number => {
    return sag * (0.18 + 0.88 * ease.inOut(clamp01((u - 0.14) / 0.46)));
  };
  const beadGlintCurve = (u: number): number => {
    const catchPeak = keys([0, 0.28], [0.20, 0.95], [0.36, 1.2], [0.74, 0.96], [0.96, 0.22])(u);
    return glintAmt * catchPeak;
  };

  fx.shape(lensBead, {
    name: 'bead',
    at: beadAt,
    dur: beadDur,
    pos: (u) => beadPoint(startY, slide, sway, u),
    size: beadSizeCurve,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.72 : 0,
    alpha: flat ? 1 : keys([0, 0.38], [0.12, 0.98], [0.78, 0.95], [0.98, 0]),
    p: {
      scale: 0.76,
      sag: beadSagCurve,
      glint: beadGlintCurve,
      phase,
    },
  });

  // ---- 4. Condensing mist specks: damp air moisture settling inward onto the upper lens around the bead.
  const mistTotal = fx.p.mistDensity * n;
  if (mistTotal >= 0.5) {
    const mistSizeOver = flat
      ? keys([0, 0.45], [0.2, 1.0], [0.68, 0.72], [0.80, 0.46], [0.82, 0])
      : bump(0.32);
    const mistAlphaOver = flat ? fade(0, 0) : fade(0.12, 0.4);

    fx.sprites({
      name: 'mist',
      sprite: 'mote',
      at: 0,
      emit: 0.30,
      count: mistTotal,
      life: [0.36, 0.52],
      from: { shape: 'ring', r: mistR * 0.92, at: [0, startY] },
      speed: [0.12 * k, 0.34 * k],
      pull: { to: [0, startY - 0.12 * slide], over: (u) => 0.72 * ease.in(u) },
      gravity: 1.2 * k,
      drag: 2.0,
      size: [0.062 * k, 0.105 * k],
      sizeOver: mistSizeOver,
      alphaOver: mistAlphaOver,
      color: ['secondary', 'primary', 'accent'],
      glow: 0.8,
    });
  }

  // ---- 5. Specular glass star-glints: crisp twinkles marking the refracted highlight along the wet track.
  const glintTotal = fx.p.glintCount * n;
  if (glintTotal >= 0.5) {
    const glintSizeOver = flat ? keys([0, 0.45], [0.22, 1], [0.68, 0.55], [0.72, 0]) : bump(0.28);
    const glintAlphaOver = flat ? fade(0, 0) : fade(0.08, 0.42);
    const gScale = 0.72 + 0.34 * glintAmt;

    fx.sprites({
      name: 'glints',
      sprite: 'flare',
      at: 0.18,
      emit: 0.34,
      count: glintTotal,
      life: [0.26, 0.42],
      from: { shape: 'line', from: [-0.15 * beadR, startY + 0.15 * beadR], to: [sway * 0.4, startY - 0.55 * slide] },
      speed: [0.28 * k, 0.82 * k],
      drag: 2.8,
      gravity: 1.5 * k,
      size: [0.105 * gScale * k, 0.185 * gScale * k],
      rot: pix ? 0 : [0, 1.5],
      spin: pix ? 0 : [-1.8, 1.8],
      sizeOver: glintSizeOver,
      alphaOver: glintAlphaOver,
      color: ['core', 'accent', 'accent'],
      glow: 0.95,
    });
  }

  // ---- 6. Companion lens drips: tiny droplets rolling downward under real gravity beside the smear.
  const dripTotal = fx.p.sideDrips * n;
  if (dripTotal >= 0.5) {
    const dripSizeOver = flat ? keys([0, 0.5], [0.18, 1], [0.7, 0.54], [0.74, 0]) : fall(0.38);
    const dripAlphaOver = flat ? fade(0, 0) : fade(0.08, 0.42);

    fx.sprites({
      name: 'drips',
      sprite: 'drop',
      at: 0.30,
      emit: 0.36,
      count: dripTotal,
      life: [0.34, 0.46],
      from: { shape: 'box', w: mistR * 1.15, h: 0.35 * k, at: [0, startY - 0.15 * slide] },
      dir: DOWN,
      spread: 0.32,
      speed: [0.35 * k, 0.95 * k],
      gravity: 4.8 * k,
      drag: 1.2,
      rot: 'velocity',
      size: [0.068 * k, 0.115 * k],
      aspect: [1.3, 2.0],
      sizeOver: dripSizeOver,
      alphaOver: dripAlphaOver,
      color: ['accent', 'primary', 'secondary'],
      glow: 0.72,
    });
  }

  // ---- 7. Soft refracted lens light and crisp water-bead sounds.
  fx.light({
    name: 'light',
    at: 0.04,
    dur: 1.02,
    pos: [0, startY - 0.35 * slide],
    color: 'primary',
    radius: (2.2 + mistR) * k,
    intensity: keys([0, 0], [0.24, 0.95 * glintAmt], [0.58, 1.15 * glintAmt], [1, 0]),
  });

  fx.sound('rain', { at: 0.02, volume: 0.32, pitch: 1.2 });
  fx.sound('pop', { at: 0.16, volume: 0.48, pitch: 1.45 });
  fx.sound('sparkle', { at: 0.34, volume: 0.42, pitch: 1.32 });
}

export default defineEffect({
  id: 'water.raindrop-lens-smear',
  title: 'Raindrop Lens Smear',
  category: 'water',
  kind: 'drops',
  objects: [],
  use: 'A cold raindrop condenses and swells on a glass lens element, catching a crisp specular highlight before sliding downward in a glistening smear track.',
  find: {
    en: ['raindrop lens', 'lens smear', 'water bead', 'glass droplet', 'condensation', 'rain on lens', 'camera drop', 'wet lens', 'dew bead'],
    zh: ['镜头水珠', '雨滴滑落', '玻璃水滴', '镜头雾气', '水痕拖尾', '凝露反光'],
  },
  events: ['water.splash', 'ui.select'],
  timing: 'once',
  duration: DURATION,
  extent: 2.0,
  extentMax: 3.4,
  elemental: true,
  source: 'raindrop-lens-smear/first-bead-on-lens-glass',
  params: {
    beadSize: { default: 0.82, min: 0.45, max: 1.35, about: 'Radius of the swollen raindrop bead on the lens glass, in units.' },
    mistDensity: { default: 16, min: 0, max: 38, about: 'How many fine moisture specks condense out of the damp air onto the lens; 0 for none.' },
    highlightGlint: { default: 1, min: 0.35, max: 1.8, about: 'Size and brilliance of the specular glass highlight and star glint on the bead.' },
    smearSlide: { default: 1.6, min: 0.5, max: 2.2, about: 'How far in units the heavy bead slides down the lens glass leaving a wet smear track.' },
    mistRadius: { default: 1.12, min: 0.6, max: 1.8, about: 'Radius of the condensing moisture film halo around the bead, in units.' },
    dropletSag: { default: 0.95, min: 0.25, max: 1.65, about: 'How heavily the swollen bead sags into a teardrop shape before running down the glass.' },
    glintCount: { default: 8, min: 0, max: 18, about: 'How many crisp specular star-glints twinkle along the wet glass track; 0 for none.' },
    sideDrips: { default: 10, min: 0, max: 26, about: 'How many tiny companion droplets run down the glass beside the main bead; 0 for none.' },
  },
  variants: {
    streetlightAmber: {
      about: 'A warm sodium-amber night raindrop catching bright golden streetlamp glints with heavy sag and a long smear.',
      colors: ['#ffb83d', '#8c3c10', '#fff3a8'],
      params: { beadSize: 1.1, highlightGlint: 1.6, smearSlide: 1.9, dropletSag: 1.45, glintCount: 14 },
    },
    frostDew: {
      about: 'A cold icy-cyan condensation bead forming slowly with dense mist, crisp diamond glints and minimal slide.',
      colors: ['#6ee8ff', '#1b5ec4', '#e8fcff'],
      speed: 0.72,
      shapes: { mote: 'diamond', flare: 'cross' },
      params: { mistDensity: 30, mistRadius: 1.5, smearSlide: 0.6, dropletSag: 0.35 },
    },
    stormStreak: {
      about: 'A brisk downpour bead racing far down the glass in a wind-slanted streak with heavy companion drips and no star glints.',
      colors: ['#4aa4f0', '#163a78', '#b8f0ff'],
      speed: 1.35,
      wind: 5,
      params: { smearSlide: 2.1, sideDrips: 22, mistDensity: 8, glintCount: 0 },
    },
    neonBokeh: {
      about: 'A vivid magenta-and-cyan city-night lens bead with dramatic refracted colour and bright star glints.',
      colors: ['#ff4fd8', '#5228c8', '#5ef5ff'],
      params: { beadSize: 1.05, highlightGlint: 1.7, glintCount: 16, mistRadius: 1.4 },
    },
    streetlightStreaks: {
      about: 'Luminous amber and gold streetlight streaks streaming across wet glass with crisp star glints and long vertical drips.',
      colors: ['#ffaa2b', '#c94b0e', '#fff4b0'],
      speed: 1.2,
      glow: 1.35,
      params: {
        beadSize: 0.48,
        mistDensity: 6,
        highlightGlint: 1.55,
        smearSlide: 2.2,
        mistRadius: 1.55,
        dropletSag: 1.6,
        glintCount: 10,
        sideDrips: 26,
      },
      parts: {
        condensation: { off: true },
        bead: { stretch: [0.65, 1.35], colors: ['#ffc44d', '#d95b12', '#fff9cc'] },
        smearTrack: { size: 1.25, colors: ['#ffbe42', '#e05810', '#fff9cf'] },
        drips: { size: 1.35, stretch: [0.58, 1.5], colors: ['#ffe070', '#ff8214', '#fffbe0'] },
        glints: { size: 0.85, colors: ['#fff7bf', '#ffc145', '#ffffff'] },
      },
    },
    rainbowDew: {
      about: 'Prismatic dew drops sliding down glass with a rainbow-refracted smear trail, iridescent mist and sparkling spectrum glints.',
      colors: [
        { at: 0, color: '#ff4f7a' },
        { at: 0.25, color: '#ffd93d' },
        { at: 0.5, color: '#3bf09c' },
        { at: 0.75, color: '#3cd8ff' },
        { at: 1, color: '#b45cff' },
      ],
      speed: 0.88,
      glow: 1.2,
      params: {
        beadSize: 0.78,
        mistDensity: 24,
        highlightGlint: 1.65,
        smearSlide: 1.85,
        mistRadius: 1.25,
        dropletSag: 0.8,
        glintCount: 16,
        sideDrips: 22,
      },
      parts: {
        condensation: { colors: ['#48e8ff', '#b85cff', '#ffe44d'] },
        bead: { colors: ['#5ee8ff', '#a85cff', '#fff494'] },
        smearTrack: {
          size: 1.15,
          colors: [
            { at: 0, color: '#ff4d79' },
            { at: 0.28, color: '#ffe042' },
            { at: 0.55, color: '#3af29e' },
            { at: 0.8, color: '#3fd4ff' },
            { at: 1, color: '#b85eff' },
          ],
        },
        drips: { size: 1.25, colors: ['#ff6384', '#3ef2a0', '#45d4ff'] },
        glints: { size: 1.15, colors: ['#fff066', '#ff52c8', '#52f0ff'] },
      },
    },
    rainbowStreaks: {
      about: 'Prismatic glass drip streaks streaming downward with vivid rainbow dispersion, elongated iridescent droplets and bright spectrum glints.',
      colors: [
        { at: 0, color: '#ff3b6b' },
        { at: 0.25, color: '#ffd93d' },
        { at: 0.5, color: '#2ef295' },
        { at: 0.75, color: '#38d4ff' },
        { at: 1, color: '#a84dff' },
      ],
      speed: 1.18,
      glow: 1.3,
      params: {
        beadSize: 0.52,
        mistDensity: 0,
        highlightGlint: 1.55,
        smearSlide: 2.2,
        mistRadius: 1.65,
        dropletSag: 1.6,
        glintCount: 12,
        sideDrips: 26,
      },
      parts: {
        condensation: { off: true },
        bead: { stretch: [0.66, 1.38], colors: ['#ff4d88', '#38d4ff', '#ffe95c'] },
        smearTrack: {
          size: 1.35,
          colors: [
            { at: 0, color: '#ff3b6b' },
            { at: 0.25, color: '#ffcf33' },
            { at: 0.5, color: '#2ef295' },
            { at: 0.75, color: '#38d4ff' },
            { at: 1, color: '#b04dff' },
          ],
        },
        drips: {
          size: 1.45,
          stretch: [0.55, 1.65],
          colors: [
            { at: 0, color: '#ff3b6b' },
            { at: 0.25, color: '#ffd93d' },
            { at: 0.5, color: '#2ef295' },
            { at: 0.75, color: '#38d4ff' },
            { at: 1, color: '#b04dff' },
          ],
        },
        glints: { size: 0.9, colors: ['#fff480', '#ff4fd8', '#52f0ff'] },
      },
    },
    silverSnailTrack: {
      about: 'A slow, glistening silver snail track winding downward with opalescent sheen and delicate specular glints, free of rain mist or side drips.',
      colors: ['#d6dfe8', '#7d8a98', '#ffffff'],
      speed: 0.72,
      glow: 1.15,
      params: {
        beadSize: 0.45,
        mistDensity: 0,
        highlightGlint: 1.6,
        smearSlide: 2.2,
        mistRadius: 0.85,
        dropletSag: 0.45,
        glintCount: 16,
        sideDrips: 0,
      },
      parts: {
        condensation: { off: true },
        bead: { size: 0.36, stretch: [0.68, 1.12], colors: ['#dce4ec', '#8692a0', '#ffffff'] },
        smearTrack: {
          size: 1.48,
          colors: [
            { at: 0, color: '#8e9ba8' },
            { at: 0.35, color: '#dce4ec' },
            { at: 0.7, color: '#f4f8fc' },
            { at: 1, color: '#b4c0cc' },
          ],
        },
        glints: { size: 0.72, delay: 0.22, colors: ['#ffffff', '#dbe6f0', '#b8c8d8'] },
      },
    },
    neonAdDrops: {
      about: 'Luminous neon-pink and electric-cyan raindrops sliding down an illuminated cyberpunk ad panel with bright glints and dense vertical drips.',
      colors: ['#ff1e8e', '#00f5ff', '#f7ff7a'],
      speed: 1.15,
      glow: 1.45,
      params: {
        beadSize: 0.56,
        mistDensity: 0,
        highlightGlint: 1.65,
        smearSlide: 2.2,
        mistRadius: 1.6,
        dropletSag: 1.5,
        glintCount: 12,
        sideDrips: 26,
      },
      parts: {
        condensation: { off: true },
        bead: { size: 0.92, stretch: [0.76, 1.32], colors: ['#ff2498', '#00e8ff', '#fff980'] },
        smearTrack: {
          size: 1.32,
          colors: [
            { at: 0, color: '#ff1a8c' },
            { at: 0.5, color: '#00f2ff' },
            { at: 1, color: '#ff2ec4' },
          ],
        },
        drips: {
          size: 1.55,
          stretch: [0.72, 1.5],
          colors: [
            { at: 0, color: '#ff1f96' },
            { at: 0.5, color: '#00f5ff' },
            { at: 1, color: '#ffee38' },
          ],
        },
        glints: { size: 0.92, colors: ['#fff88a', '#00f5ff', '#ff3db5'] },
      },
    },
    wetStoneBeads: {
      about: 'Subdued cool water beads trickling steadily down damp stone with a soft wet sheen, plump droplets and no glass fog or star glints.',
      colors: ['#8ea8b8', '#3c4e59', '#d2e2ec'],
      speed: 0.8,
      glow: 0.25,
      params: {
        beadSize: 0.52,
        mistDensity: 0,
        highlightGlint: 0.52,
        smearSlide: 1.95,
        mistRadius: 1.55,
        dropletSag: 1.15,
        glintCount: 0,
        sideDrips: 26,
      },
      parts: {
        condensation: { off: true },
        smearTrack: { size: 0.9, colors: ['#556873', '#2a3740', '#a8bec9'] },
        bead: { size: 0.86, stretch: [0.92, 1.08], colors: ['#8da4b2', '#3a4b56', '#d8e7f0'] },
        drips: { size: 1.45, stretch: [1.35, 0.82], colors: ['#9bb8c9', '#455966', '#e0eef7'] },
      },
    },
    bioluminescentRain: {
      about: 'Luminous cyan-and-emerald bioluminescent raindrops condensing and sliding down glass with a glowing trail, radiant mist specks and sparkling drips.',
      colors: ['#00f5d4', '#08588c', '#d8fff9'],
      speed: 0.95,
      glow: 1.7,
      params: {
        beadSize: 0.8,
        mistDensity: 28,
        highlightGlint: 1.75,
        smearSlide: 1.98,
        mistRadius: 1.35,
        dropletSag: 1.18,
        glintCount: 16,
        sideDrips: 26,
      },
      parts: {
        condensation: { size: 1.02, colors: ['#00e8d0', '#064670', '#a8fff5'] },
        bead: { size: 1.0, colors: ['#18ffd8', '#065d8c', '#e8fffc'] },
        smearTrack: {
          size: 1.18,
          colors: [
            { at: 0, color: '#0a5e9c' },
            { at: 0.45, color: '#00f2d0' },
            { at: 0.85, color: '#2effb0' },
            { at: 1, color: '#d0fff9' },
          ],
        },
        mist: { size: 1.18, colors: ['#28ffc4', '#00d8ff', '#dcfff9'] },
        drips: { size: 1.42, colors: ['#00f8d4', '#0088cc', '#dcfff9'] },
        glints: { size: 1.12, colors: ['#e8fffb', '#38ffd8', '#00d8ff'] },
      },
    },
    steelCondensation: {
      about: 'Cold metallic-sheen condensation beads gathering from fine vapour specks and dripping steadily down brushed steel with crisp silver-white highlights.',
      colors: ['#b8c7d4', '#394652', '#f7fbff'],
      speed: 0.86,
      glow: 0.55,
      params: {
        beadSize: 0.62,
        mistDensity: 34,
        highlightGlint: 1.36,
        smearSlide: 1.9,
        mistRadius: 1.35,
        dropletSag: 1.3,
        glintCount: 4,
        sideDrips: 26,
      },
      parts: {
        condensation: { off: true },
        bead: { size: 0.92, stretch: [0.92, 1.12], colors: ['#bccbd8', '#384654', '#f7fbff'] },
        smearTrack: { size: 0.82, colors: ['#748596', '#2e3a46', '#e4eef7'] },
        mist: { size: 0.82, colors: ['#a6b6c4', '#4e5f6e', '#ecf4fa'] },
        drips: { size: 1.5, stretch: [1.15, 0.95], colors: ['#c6d5e2', '#465666', '#f7fbff'] },
        glints: { size: 0.58, colors: ['#ffffff', '#dce8f2', '#90a3b5'] },
      },
    },
  },
  build(fx) {
    buildLensBead(fx, false);
  },
  reduced(fx) {
    buildLensBead(fx, true);
  },
});
