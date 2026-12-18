import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { frostPrintRing, pearwoodStamp } from '../../shapes/ice-frost-seal-stamping.ts';

type Params =
  | 'grainDepth'
  | 'glintCount'
  | 'stampSize'
  | 'rosetteArms'
  | 'haloReach'
  | 'liftTilt'
  | 'frostDust'
  | 'rimSparkle';

const DUR = 1.65;
const END = 1.48;

function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const grain = fx.p.grainDepth;
  const glints = Math.round(fx.p.glintCount);
  const stampR = fx.p.stampSize * (0.92 + 0.08 * k);
  const arms = Math.round(fx.p.rosetteArms);
  const haloR = fx.p.haloReach * (0.92 + 0.08 * k);
  const tilt = fx.p.liftTilt;

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const lightBg = fx.look.backdrop === 'light';
  const hot: Role = lightBg ? 'accent' : 'core';

  // Stamp block lift & settle envelope: lifts cleanly off the felt tray, holds while frost sinks back into oiled wood, then retires.
  const stampScale = (u: number): number => {
    let s = 1;
    if (u < 0.14) s = 0.25 + 0.75 * ease.outBack(u / 0.14);
    else if (u > 0.76) s = Math.max(0, 1 - ease.in((u - 0.76) / 0.19));
    if (flat && s < 0.28) return 0;
    return s;
  };

  // Silver frost gathers smoothly in the carved grooves (0.06..0.38), holds crisp, then sinks back (0.56..0.80) leaving oiled wood.
  const rimeCurve = (u: number): number => {
    if (u < 0.06) return 0.10;
    if (u < 0.36) return 0.10 + 1.05 * ease.outCubic((u - 0.06) / 0.30);
    if (u < 0.56) return 1.15;
    if (u < 0.80) return Math.max(0.06, 1.15 * (1 - ease.inOut((u - 0.56) / 0.24)));
    return 0.06;
  };

  // ---- 1. Expanding crystalline frost-seal ring blooming behind the lifted stamp ----
  const haloWidth = (u: number): number => {
    let w = 1;
    if (u < 0.12) w = 0.35 + 0.65 * ease.out(u / 0.12);
    else if (u > 0.52) w = Math.max(0, 1 - ease.in((u - 0.52) / 0.36));
    if (flat && w < 0.38) return 0;
    return w;
  };

  fx.shape(frostPrintRing, {
    name: 'frostHalo', at: 0.04, dur: END - 0.08,
    size: haloR,
    rot: (u) => (calm ? 0 : 0.18 * u),
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.76,
    alpha: flat ? (u) => (haloWidth(u) > 0 ? 1 : 0) : keys([0, 0.2], [0.14, 0.95], [0.64, 0.85], [0.95, 0]),
    p: {
      progress: (u) => ease.outCubic(Math.min(1, u * 1.12)),
      arms,
      width: haloWidth,
    },
  });

  // ---- 2. Carved pearwood stamp face lifting and tilting to catch the last blue light ----
  fx.shape(pearwoodStamp, {
    name: 'stampFace', dur: END,
    pos: (u) => {
      const lift = Math.sin(Math.min(1, u * 1.15) * Math.PI) * tilt * 0.45;
      return [0, lift];
    },
    size: (u) => stampR * stampScale(u),
    rot: (u) => (calm ? tilt * 0.25 : tilt * 0.65 * Math.sin(u * Math.PI * 1.25 - 0.25)),
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.62,
    alpha: flat ? (u) => (stampScale(u) > 0 ? 1 : 0) : keys([0, 0.2], [0.10, 1], [0.76, 0.96], [0.96, 0]),
    p: {
      grain,
      rime: rimeCurve,
      sheen: (u) => (calm ? 0 : -1.15 + 2.30 * ease.inOut(Math.min(1, u / 0.88))),
      arms,
    },
  });

  // ---- 3. Sweeping dusk-light specular arc gliding across the lifted carved face ----
  const sheenW = Math.max(0.068 * fx.look.chunk, 0.064);
  const sheenEnv = (u: number): number => {
    const env = Math.sin(Math.min(1, u) * Math.PI) ** 0.75;
    if (flat && env < 0.24) return 0;
    return env;
  };
  fx.ribbon({
    name: 'rimeSheen', at: 0.14, dur: 0.84, segments: 14,
    path: (s, u) => {
      const sweep = -0.65 + 1.30 * ease.inOut(u);
      const along = (s - 0.5) * stampR * 1.15;
      const lift = Math.sin(Math.min(1, (0.14 + u * 0.84) / END * 1.15) * Math.PI) * tilt * 0.45;
      return [sweep * stampR * 0.55 + along * 0.68, lift - sweep * stampR * 0.45 + along * 0.68];
    },
    width: (u) => sheenW * sheenEnv(u),
    taper: (s) => Math.sin(s * Math.PI) ** 0.65,
    color: ['secondary', 'accent', hot],
    alpha: flat ? keys([0, 1], [0.86, 1], [0.90, 0]) : keys([0, 0], [0.22, 0.90], [0.74, 0.78], [0.96, 0]),
    glow: 0.94,
  });

  // ---- 4. Silver frost glints twinkling in the carved grooves & rim (glintCount) ----
  const glintTotal = Math.max(2, Math.round(glints * (calm ? 0.5 : 1) * fx.intensity));
  fx.sprites({
    name: 'faceGlints', sprite: 'flare', at: 0.10, emit: 0.72, count: glintTotal,
    life: [0.26, 0.46],
    from: { shape: 'disc', r: stampR * 0.94 },
    dir: Math.PI / 2, spread: Math.PI, speed: [0.06, 0.22], gravity: -0.55, drag: 1.8,
    size: [0.10, 0.19],
    sizeOver: pix ? keys([0, 0.35], [0.22, 1], [0.74, 0.82], [1, 0]) : keys([0, 0.2], [0.25, 1], [1, 0]),
    alphaOver: flat ? undefined : fade(0.12, 0.36),
    color: [hot, 'accent', 'primary', 'secondary'], glow: 1,
  });

  // ---- 5. Loose frost powder dropping off the lifted block back onto the felt tray (real downward gravity) ----
  const dustTotal = Math.round(fx.p.frostDust * (calm ? 0.45 : 1) * fx.intensity);
  if (dustTotal > 0) {
    fx.sprites({
      name: 'rimeDust', sprite: 'mote', at: 0.06, emit: 0.66, count: dustTotal,
      life: [0.34, 0.56],
      from: { shape: 'box', w: stampR * 1.55, h: stampR * 0.85, at: [0, -stampR * 0.24] },
      dir: -Math.PI / 2, spread: 0.65, speed: [0.18, 0.52], gravity: 2.8, drag: 0.6,
      wobble: calm ? undefined : { amp: 0.10, freq: 2.2 },
      size: [0.052, 0.095],
      sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.74, 0.8], [1, 0]) : keys([0, 0.2], [0.2, 1], [0.75, 0.8], [1, 0]),
      alphaOver: flat ? undefined : fade(0.10, 0.34),
      color: ['accent', 'primary', 'secondary', hot], glow: 0.9,
    });
  }

  // ---- 6. Crisp ice sparks flicking off the chamfered rim ----
  const sparkTotal = Math.round(fx.p.rimSparkle * (calm ? 0.4 : 1) * fx.intensity);
  if (sparkTotal > 0) {
    fx.sprites({
      name: 'rimSparks', sprite: 'spark', at: 0.08, emit: 0.55, count: sparkTotal,
      life: [0.24, 0.44],
      from: { shape: 'ring', r: stampR * 0.86 },
      speed: [0.55, 1.35], gravity: 1.9, drag: 1.8,
      rot: 'velocity', size: [0.04, 0.072], aspect: [2.1, 3.6],
      sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.75, 0.78], [1, 0]) : ramp(1, 0),
      alphaOver: flat ? undefined : fade(0.10, 0.38),
      color: [hot, 'accent', 'primary'], glow: 1,
    });
  }

  // Dusk blue-silver stamp gleam light.
  fx.light({
    name: 'light', dur: END, pos: [0, tilt * 0.2],
    color: 'accent', radius: haloR * 2.3,
    intensity: (u) => 0.95 * rimeCurve(u) * stampScale(u),
  });

  // Crisp wood lift pop and crystalline frost chime.
  fx.feel({ shake: 0.04 * k, at: 0.02 });
  fx.sound('pop', { at: 0.02, volume: 0.34, pitch: 0.86 });
  fx.sound('sparkle', { at: 0.16, volume: 0.38, pitch: 1.18 });
}

export default defineEffect({
  id: 'ice.frost-seal-stamping',
  title: 'Frost Seal Stamping',
  category: 'ice',
  kind: 'creep',
  objects: ['stampFace'],
  source: 'frost-seal-stamping/pearwood-stamp-face-glint',
  use: 'A carved pearwood frost-seal stamp lifts off its tray, filling its rosette grooves with silver frost and glints before settling freshly oiled; play for ice crafting or seal imprints.',
  find: {
    en: ['frost seal', 'pearwood stamp', 'ice stamp', 'carved seal', 'rime imprint', 'frost glint', 'wood block', 'frost rosette', 'ice craft'],
    zh: ['霜印', '木刻印章', '冰霜印记', '梨木印章', '寒霜纹章', '霜花微光'],
  },
  events: ['ui.confirm', 'pickup.item', 'spell.cast'],
  timing: 'once',
  duration: DUR,
  attack: 0.16,
  extent: 1.8,
  extentMax: 2.8,
  elemental: true,
  params: {
    grainDepth: {
      default: 1, min: 0.25, max: 1.75,
      about: 'Depth and contrast of the carved pearwood grain lines and recessed seal grooves.',
    },
    glintCount: {
      default: 14, min: 4, max: 36,
      about: 'Number of silver frost glints twinkling across the carved face and rim as it catches the light.',
    },
    stampSize: {
      default: 0.96, min: 0.55, max: 1.45,
      about: 'Half-size of the carved pearwood stamp block face, in world units.',
    },
    rosetteArms: {
      default: 6, min: 4, max: 8,
      about: 'Number of carved frost-rosette grooves on the stamp face and halo spokes; rounded to a whole number.',
    },
    haloReach: {
      default: 1.55, min: 0.9, max: 2.3,
      about: 'Outer reach of the spreading crystalline frost ring around the stamp, in world units.',
    },
    liftTilt: {
      default: 0.22, min: 0.04, max: 0.45,
      about: 'How far the stamp lifts and tilts as it rises off the tray to catch the dusk light.',
    },
    frostDust: {
      default: 18, min: 0, max: 44,
      about: 'Loose frost crystals dropping off the lifted block face back toward the tray; 0 for none.',
    },
    rimSparkle: {
      default: 10, min: 0, max: 28,
      about: 'Fine icy sparks flicking off the chamfered stamp rim; 0 for none.',
    },
  },
  variants: {
    duskPearwood: {
      about: 'Warm oiled pearwood block catching twilight-blue sky light with crisp silver six-petal frost grooves.',
      colors: ['#69a8ff', '#3a2c5e', '#e8f6ff'],
      params: { grainDepth: 1.15, glintCount: 18, rosetteArms: 6 },
    },
    copperCedar: {
      about: 'Amber-copper rimmed cedar stamp with deep carved eight-spoke star and heavy falling rime dust.',
      colors: ['#e8904a', '#5c2818', '#fff0b8'],
      params: { grainDepth: 1.55, rosetteArms: 8, frostDust: 36, rimSparkle: 22 },
    },
    glacialSeal: {
      about: 'Oversized diamond-bright cyan ice seal expanding a wide crystalline ring rapidly with four bold grooves.',
      colors: ['#38d9ff', '#16459e', '#e0fbff'],
      speed: 1.25,
      params: { stampSize: 1.28, haloReach: 2.15, rosetteArms: 4, glintCount: 28, frostDust: 0 },
    },
    sugarDip: {
      about: 'A pink flower stamp lifts from a sugar dip and scatters bright grains of lemon, berry and mint.',
      colors: ['#ff759e', '#ab305c', '#ffedab'],
      glow: 0.08, density: 2, speed: 1.18,
      params: { grainDepth: 0.25, stampSize: 0.86, rosetteArms: 5, liftTilt: 0.35, glintCount: 5, frostDust: 44, rimSparkle: 18 },
      parts: {
        frostHalo: { off: true }, rimeSheen: { off: true }, light: { off: true },
        rimeDust: { colors: ['#ff3777', '#29dabb', '#ffca29'], size: 1.2, offset: [0, -0.41] },
        rimSparks: { colors: ['#ff4789', '#ffdf67', '#40e7cc'], size: 0.82 },
      },
    },
    oiledPocket: {
      about: 'Compact workshop pocket stamp lifting gently with subtle grain, calm sheen and no rim sparks.',
      colors: ['#8ce0b8', '#24524a', '#f2ffe8'],
      speed: 0.8,
      params: { stampSize: 0.68, haloReach: 1.05, liftTilt: 0.1, rimSparkle: 0, frostDust: 10 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
