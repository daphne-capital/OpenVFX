import { clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { kilnWhistleJar, whistleNoteHalo } from '../../shapes/water-rain-coaxing-whistles.ts';

type Params =
  | 'throatWidth'
  | 'glazeShine'
  | 'notePitch'
  | 'jarScale'
  | 'noteHeight'
  | 'dustCount'
  | 'drizzleCount'
  | 'mistPuffs';

const DURATION = 1.45;

/** Clean pop-in and shrink-out envelope ending well before DURATION with zero lingering ghosts. */
function cleanWindow(flat: boolean): (u: number) => number {
  return (u) => {
    const s = u < 0.09
      ? 0.34 + 0.66 * ease.outBack(u / 0.09)
      : u < 0.76
        ? 1
        : 1 - ease.in(Math.min(1, (u - 0.76) / 0.16));
    const cutoff = flat ? 0.28 : 0.08;
    return s < cutoff ? 0 : s;
  };
}

/** Shared builder for full and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const throat = fx.p.throatWidth;
  const glaze = fx.p.glazeShine;
  const pitch = fx.p.notePitch;
  const jarS = fx.p.jarScale;
  const noteH = fx.p.noteHeight;
  const k = fx.intensity;

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const onDark = fx.look.backdrop !== 'light';

  const hot: Role = onDark ? 'core' : 'accent';
  const win = cleanWindow(flat);

  // Beat 1 (0..0.38s): freshly thrown clay whistle jar spins on the potter's wheel.
  // Beat 2 (0.14..0.88s): potter trims the throat, sharpening the pale rising whistle note ribbons & acoustic rings + lifting glaze dust!
  // Beat 3 (0.48..1.08s): coaxed gentle rain drizzle shimmers down around the jar before everything settles cleanly!
  const jarX = 0.0;
  const jarY = -0.58;
  const jarDur = DURATION * 0.88;
  const mouthY = jarY + 0.45 * (jarS * 1.15 / 1.26);

  // 1. Soft workshop mist puffs rising behind the jar rim (buoyant lift, never obscuring the jar in flat themes).
  const mistTotal = Math.round(fx.p.mistPuffs * k);
  if (mistTotal > 0) {
    fx.sprites({
      name: 'rimMist',
      at: 0.12,
      sprite: 'puff',
      count: mistTotal,
      emit: 0.48,
      life: [0.3, 0.46],
      from: { shape: 'line', from: [jarX - 0.26 * jarS, mouthY + 0.14], to: [jarX + 0.26 * jarS, mouthY + 0.18] },
      dir: Math.PI / 2,
      spread: 0.9,
      speed: [0.55, 1.2],
      gravity: -0.65,
      drag: 1.5,
      size: flat ? [0.1, 0.17] : [0.16, 0.27],
      sizeOver: pix
        ? keys([0, 0.45], [0.24, 1], [0.72, 0.85], [0.94, 0], [1, 0])
        : keys([0, 0.35], [0.28, 1], [0.76, 1.12], [0.95, 0], [1, 0]),
      rot: [-3.14, 3.14],
      spin: calm ? [-0.3, 0.3] : [-1.2, 1.2],
      alpha: flat ? 1 : 0.5,
      alphaOver: pix ? undefined : fade(0.14, 0.45),
      color: ['primary', 'secondary'],
      glow: 0.36,
    });
  }

  // 2. Glazed clay whistle jar spinning on the potter's wheel as its throat is trimmed and tuned!
  fx.shape(kilnWhistleJar, {
    name: 'whistleJar',
    dur: jarDur,
    pos: [jarX, jarY],
    size: (u) => jarS * 1.15 * win(u),
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: 0.45 + 0.12 * glaze,
    p: {
      throat,
      trim: (u) => ease.inOut(clamp01((u - 0.16) / 0.42)),
      glaze,
      spin: (u) => (calm ? u * 0.4 : u * 2.2),
      bloom: 0.65,
    },
  });

  // 3. Ascending harmonic whistle-note oval rings pulsing upward out of the jar's open mouth!
  const haloDur = DURATION * 0.66;
  fx.shape(whistleNoteHalo, {
    name: 'noteHalo',
    at: 0.12,
    dur: haloDur,
    pos: [jarX, mouthY + 0.54 * (noteH / 1.55)],
    size: 1.2 + 0.38 * (noteH / 1.55),
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: 0.62,
    p: {
      rise: (u) => ease.outCubic(clamp01(u / 0.84)),
      pitch,
      glaze,
      life: (u) => (u < 0.68 ? 1 : 1 - ease.in(clamp01((u - 0.68) / 0.24))),
      bloom: 0.72,
    },
  });

  // 4. Two pale rising musical whistle-note ribbons spiralling upward from the jar mouth + kiln-mouth tune light!
  const ribDur = 0.84;
  for (let r = 0; r < 2; r++) {
    const sign = r === 0 ? 1 : -1;
    const ribWidth = (r === 0 ? 0.105 : 0.072) * (0.72 + 0.28 * glaze);
    fx.ribbon({
      name: 'noteRibbon',
      at: 0.1 + r * 0.08,
      dur: ribDur - r * 0.06,
      head: (u) => ease.outCubic(Math.min(1, u / 0.52)),
      tail: (u) => ease.in(clamp01((u - 0.34) / 0.56)),
      width: (u) => ribWidth * keys([0, 0.35], [0.22, 1], [0.76, 0.6], [0.91, 0], [1, 0])(u),
      taper: (s) => Math.sin(Math.PI * Math.min(1, s)),
      color: r === 0
        ? (onDark ? [hot, 'accent', 'primary'] : ['accent', 'primary', 'secondary'])
        : ['primary', 'accent', 'secondary'],
      alpha: flat ? keys([0, 1], [0.87, 1], [0.92, 0]) : keys([0, 0.9], [0.72, 0.78], [0.93, 0]),
      glow: 0.78,
      segments: 22,
      path: (s, u) => {
        const y = mouthY + s * noteH;
        const swayAmp = (calm ? 0.08 : 0.22 + 0.08 * throat) * Math.sin(Math.PI * Math.min(1, s * 0.95));
        const freq = 1.15 + 0.75 * pitch;
        const x = jarX + sign * swayAmp * Math.sin(TAU * (s * freq - u * (calm ? 0.6 : 1.55)) + r * 1.4);
        return [x, y];
      },
    });
  }

  fx.light({
    name: 'noteRibbon',
    at: 0.14,
    dur: 0.68,
    pos: [jarX, mouthY + 0.12],
    color: 'accent',
    intensity: keys([0, 0.4 * glaze], [0.42, 1.35 * glaze], [1, 0]),
    radius: jarS * 1.85,
  });

  // 5. Fine glittering glaze dust lifting off the trimmed ceramic rim and catching the light (buoyant negative gravity).
  const dustTotal = Math.round(fx.p.dustCount * k);
  if (dustTotal > 0) {
    fx.sprites({
      name: 'glazeDust',
      at: 0.16,
      sprite: 'star',
      count: dustTotal,
      emit: 0.46,
      life: [0.28, 0.46],
      from: {
        shape: 'line',
        from: [jarX - 0.22 * throat * jarS, mouthY],
        to: [jarX + 0.22 * throat * jarS, mouthY],
      },
      dir: Math.PI / 2,
      spread: 1.15,
      speed: [0.45, 1.15],
      gravity: -0.95,
      drag: 1.45,
      size: [0.068 + 0.02 * glaze, 0.118 + 0.03 * glaze],
      sizeOver: pix ? keys([0, 0.5], [0.22, 1], [0.72, 0.85], [0.94, 0], [1, 0]) : keys([0, 0.35], [0.22, 1], [0.95, 0], [1, 0]),
      rot: [-3.14, 3.14],
      spin: calm ? [-0.5, 0.5] : [-2.6, 2.6],
      wobble: { amp: calm ? 0.02 : 0.09, freq: 2.0 },
      alphaOver: pix ? undefined : fade(0.1, 0.36),
      color: onDark ? [hot, 'accent', 'primary'] : ['accent', 'primary', 'secondary'],
      glow: 0.88,
    });
  }

  // 6. Gentle coaxed drizzle droplets answering the whistle from above (real downward gravity!).
  const drizzleTotal = Math.round(fx.p.drizzleCount * k);
  if (drizzleTotal > 0) {
    fx.sprites({
      name: 'coaxedDrizzle',
      at: 0.46,
      sprite: 'shard',
      count: drizzleTotal,
      emit: 0.28,
      life: [0.26, 0.42],
      from: {
        shape: 'box',
        w: 1.35 * jarS,
        h: 0.35,
        at: [jarX, mouthY + noteH * 0.78],
      },
      dir: -Math.PI / 2 + 0.1,
      spread: 0.22,
      speed: [0.7, 1.4],
      gravity: 3.4,
      drag: 0.7,
      size: [0.068, 0.105],
      aspect: [1.85, 2.55],
      sizeOver: pix ? keys([0, 0.55], [0.2, 1], [0.74, 0.85], [0.94, 0], [1, 0]) : keys([0, 0.4], [0.2, 1], [0.95, 0], [1, 0]),
      rot: [-Math.PI / 2 + 0.1, -Math.PI / 2 + 0.1],
      spin: [0, 0],
      alphaOver: pix ? undefined : fade(0.08, 0.32),
      color: ['primary', 'accent', 'secondary'],
      glow: 0.65,
    });
  }

  // ---- Timed workshop audio & subtle wheel-tune feel: breath across rim, sharpening whistle chime, gentle rain shimmer.
  fx.sound('whoosh', { at: 0.1, volume: 0.3, pitch: 0.75 + 0.18 * pitch });
  fx.sound('sparkle', { at: 0.22, volume: 0.45, pitch: 0.82 + 0.36 * pitch });
  fx.sound('sweep', { at: 0.5, volume: 0.34, pitch: 1.05 + 0.2 * pitch });
  fx.feel({ at: 0.24, shake: 0.05 });
}

export default defineEffect({
  id: 'water.rain-coaxing-whistles',
  title: 'Rain Coaxing Whistles',
  category: 'water',
  kind: 'drops',
  objects: ['whistleJar'],
  source: 'rain-coaxing-whistles/kiln-jar-throat-tuning',
  use: 'A glazed clay whistle jar turns on a wheel as its open throat is trimmed, sending rising pale note ribbons, rings and glaze dust skyward to coax a gentle drizzle; play for water charms or chimes.',
  find: {
    en: ['rain whistle', 'clay jar', 'pottery wheel', 'glaze dust', 'note ribbon', 'drizzle', 'ceramic', 'kiln', 'tuning', 'water chime'],
    zh: ['唤雨哨', '陶罐', '陶轮', '釉粉', '音符丝带', '细雨', '调音', '水魔法'],
  },
  events: ['spell.cast', 'water.splash', 'ui.confirm'],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  center: [0, 0.28],
  // At jarScale 1.6, noteHeight 2.35, throatWidth 1.75, notePitch 1.9.
  extentMax: 3.85,
  elemental: true,
  params: {
    throatWidth: {
      default: 1.0, min: 0.45, max: 1.75,
      about: 'Width of the clay jar open whistle throat and mouth lip before trimming.',
    },
    glazeShine: {
      default: 1.0, min: 0.3, max: 2.0,
      about: 'Glossy kiln-glaze highlight width, luminous collar band and light shimmer on the jar.',
    },
    notePitch: {
      default: 1.0, min: 0.5, max: 1.9,
      about: 'Pitch of the rising whistle note — higher values tighten the ribbon waves, lift the rings higher and raise the tone.',
    },
    jarScale: {
      default: 1.38, min: 0.8, max: 1.6,
      about: 'Size of the glazed clay whistle jar and potter wheel.',
    },
    noteHeight: {
      default: 1.55, min: 0.85, max: 2.35,
      about: 'How high the pale whistle-note ribbons and harmonic rings climb above the jar mouth, in units.',
    },
    dustCount: {
      default: 18, min: 0, max: 42,
      about: 'Fine glaze-dust sparkles lifting upward off the trimmed jar rim; 0 for none.',
    },
    drizzleCount: {
      default: 18, min: 0, max: 42,
      about: 'Coaxed gentle drizzle droplets falling around the whistle jar under gravity; 0 for none.',
    },
    mistPuffs: {
      default: 12, min: 0, max: 28,
      about: 'Soft workshop mist wisps curling off the tuned whistle mouth; 0 for none.',
    },
  },
  variants: {
    celadonKiln: {
      about: 'Pale jade-celadon ceramic glaze and deep slate stoneware with bright gold rim shimmer, high pitch and sparkling dust.',
      colors: ['#63d2b4', '#22444a', '#ffd166'],
      params: { glazeShine: 1.65, notePitch: 1.55, dustCount: 34, throatWidth: 0.85 },
    },
    terracottaRain: {
      about: 'Warm kiln-fired clay vessel coaxing a cool sky-blue drizzle with a wide open throat and steady falling raindrops.',
      colors: ['#e07a5f', '#5c2c24', '#6ec6ff'],
      params: { throatWidth: 1.55, drizzleCount: 38, noteHeight: 1.85, jarScale: 1.45 },
    },
    indigoOcarina: {
      about: 'Deep cobalt twilight glaze sending tall shimmering cyan-violet note ribbons soaring high into the evening air.',
      colors: ['#6c7cff', '#232052', '#5ce1e6'],
      glow: 1.25,
      params: { noteHeight: 2.2, glazeShine: 1.75, notePitch: 1.35, mistPuffs: 24 },
    },
    quietWheel: {
      about: 'Slow intimate clay-throat tuning on a compact jar with no drizzle, no mist puffs and note rings switched off.',
      speed: 0.78,
      params: { jarScale: 0.96, noteHeight: 1.05, drizzleCount: 0, mistPuffs: 0, notePitch: 0.7 },
      parts: { noteHalo: { off: true } },
    },
    fairgroundFlute: {
      about: 'Brisk festival-bright whistle jar bursting with high harmonic ripples, rapid sparkle dust and playful rain.',
      colors: ['#ff8fab', '#4a1d47', '#ffe066'],
      speed: 1.22,
      params: { notePitch: 1.8, dustCount: 36, drizzleCount: 32, glazeShine: 1.5 },
    },
    risingAirRings: {
      about: 'Pale rising air rings expanding upward and breaking apart into fine drifting mist motes with no jar, ribbons or rain.',
      colors: ['#96dcf8', '#356c8f', '#eefaff'],
      speed: 0.9,
      glow: 0.85,
      params: {
        noteHeight: 1.45,
        notePitch: 1.75,
        glazeShine: 1.35,
        jarScale: 1.25,
        dustCount: 14,
        drizzleCount: 0,
        mistPuffs: 0,
      },
      parts: {
        whistleJar: { off: true },
        noteRibbon: { off: true },
        noteHalo: { size: 1.2 },
        glazeDust: { size: 0.55 },
      },
    },
    singingSilk: {
      about: 'A sung note sends two silk ribbons spiralling upward through ripples of sound.',
      colors: ['#fa5285', '#66319e', '#aa83ed'],
      scale: 1.45,
      speed: 0.68,
      glow: 0.32,
      params: {
        throatWidth: 1.72, glazeShine: 1.85, notePitch: 0.78, noteHeight: 1.95,
        jarScale: 0.85, dustCount: 10, drizzleCount: 0, mistPuffs: 0,
      },
      parts: {
        whistleJar: { off: true },
        noteRibbon: { size: 3.25 },
        noteHalo: { size: 0.63 },
        glazeDust: { size: 0.65 },
      },
    },
    risingClayDust: {
      about: 'A soft puff of red clay dust rises and disperses into pale terracotta wisps.',
      colors: ['#bb603d', '#e9ac78', '#91442f'],
      scale: 1.85,
      speed: 0.88,
      glow: 0,
      params: { jarScale: 0.82, mistPuffs: 22, dustCount: 20, drizzleCount: 0, throatWidth: 1.65 },
      parts: {
        whistleJar: { off: true },
        noteRibbon: { off: true },
        noteHalo: { off: true },
        rimMist: { size: 1.55 },
        glazeDust: { size: 0.32 },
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
