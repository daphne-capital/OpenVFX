import { defineEffect, ease, fade, keys, lerp, pulse, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { paddockBunting, stripedAwning } from '../../shapes/ambient-paddock-awning-tents.ts';
import { glow } from '../../shapes/basic.ts';

type Params = 'tentWidth' | 'rippleLength' | 'windSpeed' | 'stripeContrast' | 'stripes' | 'rippleDepth' | 'dust' | 'glints';

/** Three-second period: exact integer frames at both 15 fps (toon: 45) and 12 fps (pixel: 36). */
const PERIOD = 3;
/** Opening unfurl duration before the sustained ripple takes over. */
const OPEN = 0.35;
/** Release duration after stop(). */
const RELEASE = 0.65;

/** Closing size curve over release (0 at stop, 1 at end): settles flat then folds cleanly to 0 before release ends. */
function closeShrink(e: number): number {
  if (e < 0.14) return 1 + 0.04 * ease.out(e / 0.14);
  return 1.04 * (1 - ease.inCubic(Math.min(1, (e - 0.14) / 0.62)));
}

/** Shared builder for full and reduced-motion versions (`calm` holds ripples gentle and removes wobble). */
function make(fx: Fx<Params>, calm: boolean): void {
  const { tentWidth, rippleLength, stripeContrast, rippleDepth } = fx.p;
  const stripes = Math.round(fx.p.stripes);
  const cycles = calm ? 0 : Math.round(fx.p.windSpeed);
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const onDark = fx.look.backdrop !== 'light';

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const introAlpha = flat ? 1 : fade(0.12, 0);
  const shrinkParticle = { size: keys([0, 1], [0.35, 0]) };
  const closeFlatClean = (e: number): number => {
    const v = closeShrink(e);
    return flat && v < 0.30 ? 0 : v;
  };
  const closeSoftFade = keys([0, 1], [0.42, 0.9], [0.74, 0]);
  const closeAlphaClean = (e: number): number => {
    if (flat) return closeFlatClean(e) <= 0 ? 0 : 1;
    return keys([0, 1], [0.25, 0.85], [0.64, 0])(e);
  };

  // Roof dimensions: half-width `tentWidth`, half-height scaled proportionally for clean 3/4 paddock silhouette.
  const roofW = tentWidth * (0.94 + 0.06 * Math.min(k, 1.3));
  const roofH = (0.76 + 0.18 * (tentWidth / 1.4)) * (0.94 + 0.06 * Math.min(k, 1.3));
  const freq = 5.8 / Math.max(0.4, rippleLength);
  const amp = (calm ? 0.022 : 0.098) * rippleDepth;

  // ---- 1. Warm dusk glow pool under the striped awning on soft themes (shares `canopy` part so recolour reaches it).
  if (soft) {
    fx.shape(glow, {
      name: 'canopy', at: OPEN, dur: PERIOD, pos: [0, -0.05 * roofH], size: [roofW * 1.06, roofH * 0.92],
      color: 'primary', color2: hot('canopy'), glow: 1,
      alpha: (u) => 0.14 + 0.1 * pulse(Math.max(1, cycles))(u),
      p: { power: 1.8 },
      close: { size: closeShrink, alpha: keys([0, 1], [0.80, 0]) },
    });
  }

  // ---- 2. Striped paddock awning canopy row with travelling front-to-back wind ripple and frame poles.
  const awningP = { stripes, contrast: stripeContrast, freq, bloom: soft ? 0.55 : 0 };
  const canopyTrim: Role = own('canopy') ? 'primary' : 'accent';
  fx.shape(stripedAwning, {
    name: 'canopy', loop: false, dur: OPEN,
    size: [(u) => roofW * (0.35 + 0.65 * ease.outBack(u)), (u) => roofH * (0.35 + 0.65 * ease.outBack(u))],
    color: 'primary', color2: 'secondary', color3: canopyTrim,
    alpha: introAlpha, glow: soft ? 0.32 : 0,
    p: { ...awningP, cycles: 0, amp: amp * 0.35 },
  });
  fx.shape(stripedAwning, {
    name: 'canopy', at: OPEN, dur: PERIOD,
    size: [roofW, roofH],
    color: 'primary', color2: 'secondary', color3: canopyTrim,
    glow: soft ? 0.32 : 0,
    p: { ...awningP, cycles, amp },
    // On stop, ripple damps flat first and then canopy folds cleanly to zero.
    close: { size: closeFlatClean, alpha: soft ? closeSoftFade : undefined, p: { amp: keys([0, 1], [0.28, 0]) } },
  });

  // ---- 3. Swaying two-bay triangular paddock bunting string draped cleanly beneath the front valance.
  const buntingPos: Vec2 = [0, -0.31 * roofH];
  const buntingW = roofW * 0.98;
  const buntingH = roofH * 0.56;
  const flagCount = Math.max(6, Math.min(12, Math.round(stripes * 0.95 + 1)));
  const sway = (calm ? 0.018 : 0.088) * rippleDepth;

  fx.shape(paddockBunting, {
    name: 'bunting', loop: false, dur: OPEN, pos: buntingPos,
    size: [(u) => buntingW * (0.35 + 0.65 * ease.outBack(u)), (u) => buntingH * (0.35 + 0.65 * ease.outBack(u))],
    color: own('bunting') ? 'primary' : 'accent', color2: 'primary', color3: hot('bunting'),
    alpha: introAlpha, glow: soft ? 0.42 : 0,
    p: { flags: flagCount, cycles: 0, sway: sway * 0.35, bloom: soft ? 0.55 : 0 },
  });
  fx.shape(paddockBunting, {
    name: 'bunting', at: OPEN, dur: PERIOD, pos: buntingPos,
    size: [buntingW, buntingH],
    color: own('bunting') ? 'primary' : 'accent', color2: 'primary', color3: hot('bunting'),
    glow: soft ? 0.42 : 0,
    p: { flags: flagCount, cycles, sway, bloom: soft ? 0.55 : 0 },
    close: { size: closeFlatClean, alpha: soft ? closeSoftFade : undefined, p: { sway: keys([0, 1], [0.28, 0]) } },
  });

  // ---- 4. Sleek wind-gust stream ribbons rolling across the awning in sync with the travelling ripple crest.
  // Each lane repeats on integer `cycles` per PERIOD so u = 0 and u = 1 match seamlessly.
  const gustCycles = Math.max(1, cycles);
  const gustW = (0.068 + 0.03 * rippleDepth) * (0.85 + 0.15 * (tentWidth / 1.4));
  const gustCol: readonly Role[] = own('gustRibbons')
    ? ['primary', 'secondary']
    : onDark ? ['accent', hot('gustRibbons'), 'accent'] : ['accent', 'secondary'];

  for (let lane = 0; lane < 2; lane += 1) {
    const laneOffset = lane * 0.09;
    const laneShiftX = lane === 0 ? -0.14 * roofW : 0.16 * roofW;
    fx.ribbon({
      name: 'gustRibbons', at: OPEN, dur: PERIOD,
      path: (s, u) => {
        const localU = calm ? 0.45 : (u * gustCycles + laneOffset) % 1;
        // Sweep from front scalloped edge (-0.28 * roofH) to back ridge seam (+0.40 * roofH) as the gust rolls over.
        const tSweep = Math.min(1, localU / 0.84);
        const travel = lerp(-0.28 * roofH, 0.40 * roofH, tSweep);
        const x = laneShiftX + lerp(-0.58 * roofW, 0.58 * roofW, s);
        const slant = -0.11 * roofH * (s - 0.5);
        const waveY = Math.sin(s * Math.PI * 2 + localU * TAU) * (calm ? 0.02 : 0.055) * roofH * rippleDepth;
        return [x, travel + slant + waveY];
      },
      head: (u) => {
        if (calm) return 0.85;
        const localU = (u * gustCycles + laneOffset) % 1;
        return ease.out(Math.min(1, localU / 0.52));
      },
      tail: (u) => {
        if (calm) return 0.15;
        const localU = (u * gustCycles + laneOffset) % 1;
        return ease.in(Math.max(0, (localU - 0.22) / 0.62));
      },
      width: (u) => {
        if (calm) return gustW * 0.55;
        const localU = (u * gustCycles + laneOffset) % 1;
        // Fade cleanly to zero during the final settle beat between gusts.
        const env = localU > 0.84 ? 0 : Math.sin((localU / 0.84) * Math.PI);
        return gustW * env;
      },
      taper: (s) => Math.sin(Math.min(1, Math.max(0, s)) * Math.PI) ** 0.75,
      color: gustCol,
      alpha: calm ? (flat ? 0.5 : 0.38) : (flat ? 0.96 : 0.82),
      glow: soft ? 0.78 : 0.08,
      segments: 20,
      close: { size: closeFlatClean, alpha: closeAlphaClean },
    });
  }

  // ---- 5. Fine sunlit paddock dust motes drifting across the shaded bay (max life 1 s divides PERIOD = 3 s).
  if (fx.p.dust > 0) {
    const dustRate = fx.p.dust * fx.intensity;
    const dustCol: readonly Role[] = own('dust')
      ? ['primary', 'secondary']
      : onDark ? ['core', 'accent', 'primary'] : ['accent', 'primary'];
    const dMin = pix ? 0.044 : flat ? 0.032 : 0.042;
    const dMax = pix ? 0.068 : flat ? 0.054 : 0.072;
    fx.sprites({
      name: 'dust', sprite: 'mote', rate: dustRate, life: [0.55, 1],
      from: { shape: 'box', w: roofW * 1.45, h: roofH * 0.42, at: [0, -0.52 * roofH] },
      dir: 0.22, spread: 0.85,
      speed: [0.35 * (calm ? 0.4 : 1), 0.95 * (calm ? 0.4 : 1)],
      gravity: -0.55, drag: 1.6,
      size: [dMin, dMax],
      sizeOver: pix ? keys([0, 0.4], [0.16, 1], [0.74, 0.8], [1, 0]) : keys([0, 0.22], [0.16, 1], [0.76, 0.8], [1, 0.18]),
      wobble: calm ? undefined : { amp: 0.08, freq: 1.7 },
      alphaOver: pix ? undefined : fade(0.14, 0.34),
      color: dustCol, glow: soft ? 0.78 : 0.12,
      close: shrinkParticle,
    });
  }

  // ---- 6. Crisp dew & stitch glints winking along the awning seams (max life 1 s divides PERIOD = 3 s).
  if (fx.p.glints > 0) {
    const glintRate = fx.p.glints * fx.intensity;
    const glintCol: readonly Role[] = own('glints')
      ? ['primary', 'secondary']
      : onDark ? ['core', 'accent', 'secondary'] : ['accent', 'secondary'];
    const gs = soft ? 1.32 : 0.92;
    fx.sprites({
      name: 'glints', sprite: 'flare', rate: glintRate, life: [0.45, 1],
      from: { shape: 'box', w: roofW * 1.38, h: roofH * 0.48, at: [0, 0.08 * roofH] },
      dir: Math.PI / 2, spread: 1.7,
      speed: [0.14 * (calm ? 0.4 : 1), 0.46 * (calm ? 0.4 : 1)],
      gravity: -0.45, drag: 2.0,
      size: pix ? [0.056 * gs, 0.085 * gs] : [0.058 * gs, 0.095 * gs],
      sizeOver: keys([0, 0.2], [0.22, 1], [0.72, 0.8], [1, 0]),
      rot: [-0.3, 0.3], spin: calm ? 0 : [-1.8, 1.8],
      alphaOver: pix ? undefined : fade(0.12, 0.36),
      color: glintCol, glow: 1,
      close: shrinkParticle,
    });
  }

  // ---- 7. Warm paddock tent lamp light and sustained breeze audio.
  fx.light({
    name: 'light', at: OPEN, dur: PERIOD, pos: [0, -0.1 * roofH], color: 'primary',
    intensity: (u) => 0.65 + 0.3 * pulse(Math.max(1, cycles))(u),
    radius: roofW * 3.0,
    close: { alpha: keys([0, 1], [0.80, 0]) },
  });
  fx.sound('sweep', { loop: false, volume: 0.45, pitch: 1.05 });
  fx.sound('whoosh', { loop: true, volume: 0.38, pitch: 0.82 + 0.12 * fx.p.windSpeed });
  fx.sound('pop', { when: 'stop', volume: 0.32, pitch: 0.95 });
}

export default defineEffect({
  id: 'ambient.paddock-awning-tents',
  title: 'Paddock Awning Tents',
  category: 'ambient',
  kind: 'strips',
  objects: ['canopy', 'bunting'],
  use: 'A breeze rolls across a striped motorsport paddock awning tent, bending its stripes and bunting before settling flat again; place it over a pit bay, stall or camp shelter.',
  find: {
    en: ['paddock awning', 'striped tent', 'canopy ripple', 'wind awning', 'bunting', 'race paddock', 'market canopy', 'tent wind'],
    zh: ['围场遮阳篷', '条纹帐篷', '帆布波纹', '彩旗飘动', '赛场帐篷', '微风遮棚'],
  },
  events: ['ambient.dust', 'weather.fog'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.18,
  extent: 2.0,
  // At max tentWidth (2.1), rippleDepth (1.8), and drifting dust/glints, stays within 3.6 units.
  extentMax: 3.6,
  elemental: true,
  params: {
    tentWidth: { default: 1.4, min: 0.85, max: 2.1, about: 'Half-width of the striped paddock awning canopy in units.' },
    rippleLength: { default: 1, min: 0.45, max: 1.85, about: 'Wavelength of the wind ripple travelling from front hem to back seam: 0.45 tight flutter, 1.85 long rolling swell.' },
    windSpeed: { default: 2, min: 1, max: 4, about: 'Wind gusts rolling across the awning per 3 s cycle; rounded to a whole number so the loop is seamless.' },
    stripeContrast: { default: 1, min: 0.25, max: 1.75, about: 'Boldness of the alternating paddock stripes and ripple highlight shading.' },
    stripes: { default: 7, min: 3, max: 13, about: 'Number of alternating stripes across the awning canvas; rounded to a whole number.' },
    rippleDepth: { default: 1, min: 0.3, max: 1.8, about: 'How deeply the wind ripple bends the awning stripes and front scalloped hem.' },
    dust: { default: 12, min: 0, max: 30, about: 'Sunlit paddock dust motes lifting beneath the awning per second; 0 for none.' },
    glints: { default: 8, min: 0, max: 22, about: 'Crisp stitch and dew glints winking along the canopy seams per second; 0 for none.' },
  },
  variants: {
    classicPaddock: {
      about: 'Classic crimson-and-cream racing paddock awning with crisp bunting pennants and lively sunlit dust.',
      colors: ['#e03131', '#f8f9fa', '#ffd43b', '#fff9db'],
      params: { stripes: 9, stripeContrast: 1.45, windSpeed: 3, dust: 16, glints: 12 },
    },
    stormGust: {
      about: 'A heavy squall whipping across a deep navy-and-cyan canopy: rapid deep ripples and fast wind streams.',
      colors: ['#339af0', '#1c2e59', '#66d9e8', '#e7f5ff'],
      params: { tentWidth: 1.8, windSpeed: 4, rippleDepth: 1.7, rippleLength: 0.6, dust: 26, glints: 10 },
    },
    duskGenerator: {
      about: 'Warm amber generator-lit tent at dusk: wide soft rolling swell, calm speed and golden lamp glow.',
      colors: ['#ff922b', '#5c3c24', '#ffd43b', '#fff4d6'],
      speed: 0.8,
      params: { windSpeed: 1, rippleLength: 1.65, rippleDepth: 0.7, dust: 14, glints: 16 },
      glow: 1.3,
    },
    quietPit: {
      about: 'A calm compact paddock shelter: gentle emerald awning with subtle breeze, no bunting and no drifting dust.',
      colors: ['#40c057', '#2b8a3e', '#96f2d7', '#ebfbee'],
      params: { tentWidth: 1.0, stripes: 5, windSpeed: 1, rippleDepth: 0.45, dust: 0, glints: 6 },
      parts: { bunting: { off: true } },
    },
    strawRoofRipple: {
      about: 'Wind rippling across a golden thatched straw roof with fine ribbed reeds, drifting chaff dust and sunlit glints.',
      colors: ['#c89b3c', '#8f6822', '#ebd084', '#fff3cc'],
      glow: 0.65,
      params: { tentWidth: 1.6, stripes: 13, stripeContrast: 0.3, windSpeed: 3, rippleDepth: 1.35, rippleLength: 0.75, dust: 18, glints: 10 },
      parts: { bunting: { off: true } },
    },
  },
  source: 'paddock-awning-tents/paddock-awning-wind-ripple',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
