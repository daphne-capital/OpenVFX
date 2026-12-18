import { clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { decklePaper, inkCapillaryHalo, inkPaperBlot, inkWetPool } from '../../shapes/liquid-ink-bleed.ts';

type Params =
  | 'bleedRadius'
  | 'bleedSpeed'
  | 'feather'
  | 'veins'
  | 'soakHalo'
  | 'wetPool'
  | 'paperSize'
  | 'spatter';

const DURATION = 2.4;
const ACTIVE_DUR = 2.16;
const TOUCH = 0.05;

/** Smooth open-hold-retract curve that snaps cleanly to 0 in flat styles so no ghost remains. */
function cleanEnvelope(u: number, openEnd: number, closeStart: number, flat: boolean): number {
  if (u < openEnd) {
    const k = ease.outCubic(clamp01(u / Math.max(0.01, openEnd)));
    return flat && k < 0.25 ? 0 : k;
  }
  if (u <= closeStart) return 1;
  const k = 1 - ease.inCubic(clamp01((u - closeStart) / Math.max(0.01, 1 - closeStart)));
  return flat && k < 0.25 ? 0 : k;
}

function buildInkBleed(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);
  const P = fx.p;

  const bleedR = P.bleedRadius * k;
  const speed = P.bleedSpeed * (calm ? 0.72 : 1);
  const feather = P.feather;
  const soakScale = P.soakHalo;
  const wetScale = P.wetPool * k;
  const paperHalf = P.paperSize * k;

  // Gradual capillary diffusion time: brisk initial drop spread, then steady creeping wick into paper fibers.
  const soakTime = Math.max(0.70, Math.min(1.70, 1.34 / speed));

  // Colour roles:
  // Plain play renders authentic deep black carbon ink soaking into crisp deckled laid paper,
  // with subtle deep chromatographic pigment tone along the capillary edge so themes and tone shifts still shine.
  // Any game recolour (whole effect or individual part) routes cleanly through primary/secondary/accent/core.
  const paperRecolouredSelf = fx.recoloured('paper', true);
  const paperRecolouredAny = fx.recoloured('paper');
  const paperBody: Role = paperRecolouredSelf ? 'primary' : (paperRecolouredAny ? 'core' : 'light');

  const haloRecoloured = fx.recoloured('soakRim');
  const blotRecoloured = fx.recoloured('inkBlot');
  const poolRecoloured = fx.recoloured('wetCore');
  const veinsRecoloured = fx.recoloured('veins');
  const spatterRecoloured = fx.recoloured('spatter');

  // Synchronised ending envelope so black ink never turns washed-out grey over a still-bright paper sheet.
  const softExit = keys([0, 0], [0.05, 1], [0.88, 1], [1, 0]);

  // 1. Deckled fibrous laid-paper sheet (object part: turns off cleanly with objects: false).
  const paperQuad = paperHalf / 0.84;
  fx.shape(decklePaper, {
    name: 'paper',
    at: 0,
    dur: ACTIVE_DUR,
    size: [paperQuad * 1.04, paperQuad * 0.96],
    rot: fx.rand.range(-0.035, 0.035),
    color: paperBody,
    color2: 'accent',
    color3: paperRecolouredAny ? 'secondary' : 'dark',
    alpha: flat ? 1 : softExit,
    glow: 0,
    p: {
      open: (u) => cleanEnvelope(u, 0.05, 0.87, flat),
      grain: 0.45 + 0.45 * feather,
      stain: (u) => {
        const t = u * ACTIVE_DUR;
        return ease.outCubic(clamp01((t - TOUCH) / soakTime));
      },
      tintMix: paperRecolouredAny ? 0.28 : 0.06,
    },
  });

  // 2. Moist chromatographic capillary halo hugging and wicking slightly ahead of the dense black blot.
  const haloDur = ACTIVE_DUR - 0.10;
  const haloMaxR = bleedR * (1.05 + 0.16 * soakScale);
  const haloQuad = haloMaxR / 0.78;
  fx.shape(inkCapillaryHalo, {
    name: 'soakRim',
    at: TOUCH + 0.05,
    dur: haloDur,
    size: haloQuad,
    rot: 0,
    color: haloRecoloured ? 'accent' : 'dark',
    color2: haloRecoloured ? 'primary' : 'secondary',
    color3: haloRecoloured ? 'secondary' : 'secondary',
    alpha: flat ? 1 : softExit,
    glow: 0,
    p: {
      radius: (u) => {
        const t = u * haloDur;
        const grow = ease.out(clamp01(t / (soakTime * 1.05)));
        const creep = 0.09 * ease.linear(clamp01((t - soakTime * 0.32) / (haloDur * 0.68)));
        const shrink = cleanEnvelope(u, 0.05, 0.86, flat);
        return (lerp(0.15, 0.64, grow) + creep) * shrink;
      },
      feather,
      width: 0.10 + 0.12 * soakScale,
      reveal: (u) => cleanEnvelope(u, 0.07, 0.86, flat),
      chroma: haloRecoloured ? 0.56 : 0.34,
    },
  });

  // 3. Main organic black ink blot spreading steadily outward along 2D cellulose fibers.
  const blotDur = ACTIVE_DUR - 0.06;
  const blotQuad = (bleedR * (1.10 + 0.10 * feather)) / 0.76;
  fx.shape(inkPaperBlot, {
    name: 'inkBlot',
    at: TOUCH,
    dur: blotDur,
    size: blotQuad,
    rot: 0,
    color: blotRecoloured ? 'primary' : 'dark',
    color2: blotRecoloured ? 'secondary' : 'ink',
    color3: blotRecoloured ? 'accent' : 'secondary',
    alpha: flat ? 1 : keys([0, 0], [0.04, 1], [0.94, 1], [1, 0]),
    glow: 0,
    p: {
      radius: (u) => {
        const t = u * blotDur;
        // Fast initial wet drop spread, then visible steady capillary creep outward across paper fibers.
        const burst = ease.outCubic(clamp01(t / (soakTime * 0.52)));
        const creep = ease.out(clamp01((t - soakTime * 0.16) / (soakTime * 1.15)));
        return lerp(0.15, 0.44, burst) + 0.26 * creep;
      },
      feather,
      bleed: (u) => cleanEnvelope(u, 0.04, 0.87, flat),
      coreMix: blotRecoloured ? 0.46 : 0.66,
      chromaRim: blotRecoloured ? 0.46 : 0.24,
    },
  });

  // 4. Organic capillary ink tendrils wicking outward from inside the soaked stain along crooked paper pathways.
  const veinCount = Math.round(P.veins);
  const baseAngle = fx.rand.angle();
  const veinDur = ACTIVE_DUR - 0.14;
  for (let i = 0; i < veinCount; i += 1) {
    const ang0 = baseAngle + (i / Math.max(1, veinCount)) * TAU + fx.rand.range(-0.28, 0.28);
    const startR = bleedR * fx.rand.range(0.18, 0.30);
    const endR = bleedR * fx.rand.range(0.76, 1.04) * (0.90 + 0.12 * feather);
    const bend1 = fx.rand.range(-0.36, 0.36);
    const bend2 = fx.rand.range(-0.48, 0.48);
    const delay = TOUCH + 0.10 + fx.rand.range(0, 0.32) / speed;
    const dur = Math.max(0.62, veinDur - (delay - TOUCH));
    const widthScale = fx.rand.range(0.7, 1.18) * (pixel ? 1.25 : 1);
    const veinColor: readonly Role[] = veinsRecoloured
      ? (i % 2 === 0 ? ['secondary', 'primary', 'accent'] : ['primary', 'accent', 'secondary'])
      : ['ink', 'dark', 'secondary'];

    fx.ribbon({
      name: 'veins',
      at: delay,
      dur,
      segments: 16,
      path: (sPos, u) => {
        const t = u * dur;
        const grow = ease.outCubic(clamp01(t / (soakTime * 0.95)));
        const r = lerp(startR * Math.min(1, grow * 1.4), endR * grow, sPos);
        const kink = bend1 * Math.sin(sPos * Math.PI * 1.6) + bend2 * sPos * sPos * 0.55;
        const ang = ang0 + kink * (0.45 + 0.55 * feather);
        return [Math.cos(ang) * r, Math.sin(ang) * r];
      },
      head: ramp(0.08, 1, ease.outCubic),
      tail: keys([0, 0], [0.80, 0], [0.96, 0.96], [1, 1]),
      width: (u) => {
        const env = cleanEnvelope(u, 0.12, 0.82, flat);
        const w = (0.052 + 0.036 * feather) * widthScale * Math.sqrt(bleedR) * env;
        return flat && w < 0.03 ? 0 : w;
      },
      taper: (sPos) => Math.max(0.1, (1 - 0.86 * sPos) * (0.78 + 0.22 * Math.sin(sPos * Math.PI * 3))),
      color: veinColor,
      alpha: flat ? 1 : keys([0, 0.94], [0.84, 0.92], [1, 0]),
      glow: 0,
    });
  }

  // 5. Dense glossy central impact pool that gleams briefly on contact, then absorbs cleanly into the paper.
  const poolDur = Math.min(ACTIVE_DUR - 0.35, 0.92);
  const poolQuad = (0.24 + 0.20 * wetScale) / 0.58;
  fx.shape(inkWetPool, {
    name: 'wetCore',
    at: TOUCH,
    dur: poolDur,
    size: poolQuad,
    rot: fx.rand.range(-0.35, 0.35),
    color: poolRecoloured ? 'primary' : 'ink',
    color2: poolRecoloured ? 'secondary' : 'ink',
    color3: poolRecoloured ? 'core' : 'light',
    alpha: flat ? 1 : fade(0.05, 0.35),
    glow: 0,
    p: {
      radius: ramp(0.24, 0.50, ease.outCubic),
      gloss: (u) => (calm ? 0.55 : 0.92) * (1 - 0.85 * ease.out(u)),
      open: (u) => cleanEnvelope(u, 0.08, 0.64, flat),
    },
  });

  // 6. Fine ink spatter droplets flicked from impact and settling with real gravity and wind.
  const spatterCount = Math.round(P.spatter * fx.intensity * (calm ? 0.5 : 1));
  if (spatterCount >= 1) {
    const mainCount = Math.max(1, Math.round(spatterCount * 0.65));
    const fineCount = Math.max(1, spatterCount - mainCount);
    const dropSizeOver = flat
      ? keys([0, 0.5], [0.18, 1], [0.68, 0.6], [0.76, 0])
      : keys([0, 0.45], [0.16, 1], [0.74, 0.82], [1, 0]);

    fx.sprites({
      name: 'spatter',
      sprite: 'mote',
      at: TOUCH + 0.01,
      emit: 0.04,
      count: mainCount,
      life: [0.36, 0.72],
      from: { shape: 'disc', r: 0.14 * wetScale },
      speed: [1.0 * Math.sqrt(bleedR), 2.55 * Math.sqrt(bleedR)],
      drag: 3.6,
      gravity: 6.2,
      size: [0.05, 0.10],
      sizeOver: dropSizeOver,
      alphaOver: flat ? fade(0, 0) : fall(0.55),
      color: spatterRecoloured ? ['primary', 'secondary', 'accent'] : ['ink', 'dark', 'secondary'],
      glow: 0,
    });

    fx.sprites({
      name: 'spatter',
      sprite: 'spark',
      at: TOUCH + 0.02,
      emit: 0.04,
      count: fineCount,
      life: [0.30, 0.58],
      from: { shape: 'ring', r: 0.12 * wetScale },
      speed: [1.35 * Math.sqrt(bleedR), 2.9 * Math.sqrt(bleedR)],
      drag: 4.0,
      gravity: 5.6,
      size: [0.05, 0.08],
      aspect: pixel ? [1, 1.25] : [1.3, 2.2],
      sizeOver: dropSizeOver,
      alphaOver: flat ? fade(0, 0) : fall(0.45),
      color: spatterRecoloured ? ['accent', 'primary', 'secondary'] : ['ink', 'dark', 'secondary'],
      glow: 0,
    });
  }

  // 7. Subtle desk-lamp sheen light and organic wet ink audio.
  fx.light({
    name: 'inkLight',
    at: TOUCH,
    dur: 1.4,
    pos: [0, 0],
    color: 'accent',
    intensity: (u) => 0.65 * fade(0.12, 0.45)(u),
    radius: 2.5 * Math.sqrt(bleedR),
  });

  if (!calm) {
    fx.feel({ at: TOUCH, shake: 0.03 });
  }

  fx.sound('pop', { at: TOUCH, volume: 0.65, pitch: 0.76 });
  fx.sound('sweep', { at: TOUCH + 0.08, volume: 0.34, pitch: 0.68 });
}

export default defineEffect({
  id: 'liquid.ink-bleed',
  title: 'Ink Bleed into Paper',
  category: 'liquid',
  use: 'Black ink drops onto textured paper and bleeds outward into ragged capillary fibers, branching veins, and a moist soak halo. Place on a scroll, document, map, or surface where ink stains or spreads.',
  find: {
    en: [
      'black ink bleeding into paper',
      'ink bleed',
      'ink stain',
      'ink blot',
      'paper soak',
      'sumi ink',
      'calligraphy bleed',
      'ink soak',
      'capillary ink',
      'blotting paper',
      'fountain pen blot',
      'ink spread',
    ],
    zh: ['墨水洇纸', '黑墨晕染', '宣纸晕墨', '墨渍扩散', '水墨渗透', '墨点洇开'],
  },
  events: ['item.drop', 'ui.confirm'],
  timing: 'once',
  duration: DURATION,
  extent: 1.95,
  extentMax: 2.75,
  kind: 'creep',
  objects: ['paper'],
  params: {
    bleedRadius: {
      default: 1.14,
      min: 0.62,
      max: 1.56,
      about: 'Final radius of the spreading ink stain across the paper, in units.',
    },
    bleedSpeed: {
      default: 1.0,
      min: 0.55,
      max: 1.75,
      about: 'How briskly the ink wicks outward through the paper fibers.',
    },
    feather: {
      default: 0.70,
      min: 0.15,
      max: 1.0,
      about: 'How ragged and fibrous the outer ink bleed front frays along the paper grain.',
    },
    veins: {
      default: 8,
      min: 0,
      max: 14,
      about: 'How many branching capillary ink veins wick outward from the blot; 0 for none. Rounded to a whole number.',
    },
    soakHalo: {
      default: 0.74,
      min: 0.25,
      max: 1.25,
      about: 'Width and strength of the moist chromatographic soak halo ahead of the dark ink edge.',
    },
    wetPool: {
      default: 1.0,
      min: 0.5,
      max: 1.6,
      about: 'Size and prominence of the glossy wet central ink pool at the impact spot.',
    },
    paperSize: {
      default: 1.65,
      min: 1.15,
      max: 2.25,
      about: 'Half-size of the deckled fibrous paper sheet behind the ink stain, in units.',
    },
    spatter: {
      default: 12,
      min: 0,
      max: 26,
      about: 'How many fine ink spatter droplets scatter around the impact; 0 for none. Rounded to a whole number.',
    },
  },
  variants: {
    sumiCalligraphy: {
      about: 'Deep black carbon sumi ink bleeding deeply into warm cream rice paper with ragged fibrous tendrils.',
      colors: ['#232832', '#090b10', '#6d7b8f', '#f4eee2'],
      params: { bleedRadius: 1.34, feather: 0.94, veins: 12, soakHalo: 1.0 },
    },
    crimsonSeal: {
      about: 'Deep vermilion seal ink or blood soaking briskly into parchment with heavy spatter droplets.',
      colors: ['#c81e2b', '#520810', '#ff6e54', '#f6e7d4'],
      params: { bleedSpeed: 1.5, feather: 0.78, spatter: 22, wetPool: 1.35, veins: 10 },
    },
    indigoWash: {
      about: 'Slow Prussian-indigo fountain-pen ink blooming with a wide, soft chromatographic moisture halo.',
      colors: ['#2952a3', '#0e1d47', '#5eb8e6', '#edf2f7'],
      params: { bleedSpeed: 0.65, soakHalo: 1.2, feather: 0.85, veins: 6, spatter: 4 },
    },
    quickBlot: {
      about: 'Compact, brisk ink blot with tighter edges and no spatter for crisp map marks or UI cues.',
      scale: 0.72,
      speed: 1.35,
      params: { bleedRadius: 0.82, feather: 0.28, veins: 3, spatter: 0, paperSize: 1.25 },
      parts: { spatter: { off: true } },
    },
    inkOnly: {
      about: 'Creeping ink stain alone with the paper sheet switched off, ready to overlay on a game scroll or map.',
      colors: ['#3b4259', '#141724', '#8596bd', '#d8e2f5'],
      params: { bleedRadius: 1.28, feather: 0.9, veins: 11, soakHalo: 1.05 },
      parts: { paper: { off: true } },
    },
    wetPaperSeal: {
      about: 'Damp crimson-clay paper wafer seal pressed onto cream parchment, glistening wet at first before drying to a flat matte finish.',
      colors: ['#c97663', '#a65a49', '#d6c2a8', '#f2eadb'],
      params: { bleedRadius: 0.70, bleedSpeed: 1.75, feather: 0.15, veins: 0, soakHalo: 0.28, wetPool: 1.6, paperSize: 1.72, spatter: 0 },
      parts: {
        paper: { colors: ['#f2eadb', '#c4b399', '#dfd1bc'] },
        soakRim: { size: 0.92, colors: ['#d6c5ad', '#c2ae92', '#e2d4be'] },
        wetCore: { size: 1.38, speed: 0.78, colors: ['#8a382c', '#5e2119', '#b55c4c', '#fff7ee'] },
        veins: { off: true },
        spatter: { off: true },
        inkLight: { off: true },
      },
    },
    sinkingInkSpecks: {
      about: 'Dark ink bloom without paper dissolving into dense falling specks that sink slowly downward.',
      colors: ['#263047', '#0e131e', '#56698f', '#98aac9'],
      density: 3.0,
      intensity: 1.1,
      params: { bleedRadius: 0.62, bleedSpeed: 1.75, feather: 0.85, veins: 0, soakHalo: 0.30, wetPool: 0.50, spatter: 26 },
      parts: {
        paper: { off: true },
        veins: { off: true },
        soakRim: { speed: 2.2, size: 0.65, stretch: [0.88, 1.15] },
        inkBlot: { speed: 2.2, size: 0.64, stretch: [0.88, 1.15] },
        wetCore: { speed: 1.6, size: 0.68 },
        spatter: { delay: 0.40, speed: 0.36, size: 1.05, stretch: [0.72, 1.38], offset: [0, 0.14], colors: ['#1f283b', '#0d111a', '#4e6085'] },
        inkLight: { off: true },
      },
    },
    whiteGlueDrying: {
      about: 'Thick glossy white PVA glue dabbed onto warm craft paper, spreading smoothly and drying down into a cloudy matte film.',
      colors: ['#d4c6b0', '#c7b59a', '#b69c79', '#ffffff'],
      params: { bleedRadius: 0.66, bleedSpeed: 1.65, feather: 0.15, veins: 0, soakHalo: 0.26, wetPool: 1.6, paperSize: 1.78, spatter: 0 },
      parts: {
        paper: { colors: ['#caa97c', '#b89a70', '#dfc6a0'] },
        soakRim: { size: 0.92, colors: ['#b5966c', '#a3855c', '#c3a57c'] },
        inkBlot: { brightness: 1.08 },
        wetCore: { size: 1.54, speed: 0.70, brightness: 1.95, colors: ['#ffffff', '#f2f4f8', '#e2e7f0', '#ffffff'] },
        veins: { off: true },
        spatter: { off: true },
        inkLight: { off: true },
      },
    },
    terracottaSoak: {
      about: 'A bead of water loses its shine as a dark wet spot spreads through porous terracotta.',
      colors: ['#a54f33', '#8e412b', '#af5739', '#fff1d8'],
      params: { bleedRadius: 0.96, bleedSpeed: 0.82, feather: 0.15, veins: 0, soakHalo: 0.36, wetPool: 1.18, paperSize: 1.78, spatter: 0 },
      parts: {
        paper: { colors: ['#c76b49', '#9c482e', '#d87b53'] },
        soakRim: { colors: ['#af5537', '#a74d33', '#b86142'] },
        wetCore: { size: 1.22, colors: ['#bc7456', '#91462e', '#d68c65', '#fffaf0'] },
        inkLight: { off: true },
      },
    },
    greaseHalo: {
      about: 'A glossy drop leaves an amber grease halo that spreads outward and fades away.',
      colors: ['#b18b48', '#756038', '#d2b675', '#fff5cc'],
      params: { bleedRadius: 1.24, bleedSpeed: 0.8, feather: 0.15, veins: 0, soakHalo: 1.08, wetPool: 0.84, spatter: 0 },
      parts: {
        paper: { off: true },
        inkBlot: { off: true },
        soakRim: { stretch: [1.1, 0.88] },
        wetCore: { speed: 1.32, stretch: [1.1, 0.88], colors: ['#e2b761', '#b28a46', '#efcd87', '#fff9db'] },
        inkLight: { off: true },
      },
    },
    dryingInkSheen: {
      about: 'Fresh dark blue-black ink pooling with a bright glossy sheen on crisp paper, then gradually drying to a flat matte mark.',
      colors: ['#182644', '#09101f', '#2b416e', '#ffffff'],
      params: { bleedRadius: 0.78, bleedSpeed: 1.75, feather: 0.15, veins: 0, soakHalo: 0.26, wetPool: 1.6, paperSize: 1.76, spatter: 0 },
      parts: {
        paper: { colors: ['#f5f1e8', '#cfc8b8', '#e6e0d2'] },
        soakRim: { size: 0.90, stretch: [1.14, 0.92], colors: ['#c8c3b8', '#b0aba0', '#dcd7cc'] },
        inkBlot: { stretch: [1.14, 0.92] },
        wetCore: { size: 1.95, speed: 0.52, stretch: [1.14, 0.92], brightness: 2.2, colors: ['#142038', '#080d18', '#ffffff'] },
        veins: { off: true },
        spatter: { off: true },
      },
    },
    blueSparkInk: {
      about: 'Electric blue sparks scatter from a quick impact before blurring into a deep blue ink bloom.',
      colors: ['#1741ab', '#050e38', '#309cff', '#cafaff'],
      params: { bleedRadius: 1.22, bleedSpeed: 1.54, feather: 0.9, veins: 0, soakHalo: 1.17, wetPool: 1.45, spatter: 24 },
      parts: {
        paper: { off: true },
        wetCore: { off: true },
        inkLight: { off: true },
        spatter: { size: 1.45, speed: 0.82, colors: ['#168fff', '#064fff', '#60d5ff'] },
        soakRim: { delay: 0.26, speed: 1.2 },
        inkBlot: { delay: 0.31, speed: 1.2 },
      },
    },
  },
  build(fx) {
    buildInkBleed(fx, false);
  },
  reduced(fx) {
    buildInkBleed(fx, true);
  },
});
