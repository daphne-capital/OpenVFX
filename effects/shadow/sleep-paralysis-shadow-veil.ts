import { defineEffect, ease, fade, keys, lerp, pulse, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { skirtingPool, wardrobeVeil } from '../../shapes/shadow-sleep-paralysis-shadow-veil.ts';

type Param =
  | 'veilDensity'
  | 'driftSpeed'
  | 'edgeSoftness'
  | 'gapHeight'
  | 'skirtingSpread'
  | 'breathDepth'
  | 'wisps'
  | 'motes';

/** Two-second breath: an exact whole number of drawings at both 15 fps (toon) and 12 fps (pixel). */
const PERIOD = 2;
/** Opening grow-in duration in seconds; standing looping layers begin seamlessly right here. */
const OPEN = 0.35;
/** Calm release duration in seconds after stop(), long enough for the veil to dissolve quietly back into the corner. */
const RELEASE = 0.6;

/** Flat-theme shrink curve over release (0 at stop, 1 at end), cutting cleanly so no tiny ink needle lingers. */
function flatClose(finish = 0.65): (e: number) => number {
  return (e) => {
    const k = Math.max(0, 1 - ease.in(Math.min(1, e / finish)));
    return k < 0.42 ? 0 : k;
  };
}

/** Shared builder for full and reduced motion (`calm`: holds drift still, removes sway, keeps calm breath). */
function make(fx: Fx<Param>, calm: boolean): void {
  const { veilDensity, edgeSoftness, gapHeight, skirtingSpread, breathDepth, wisps, motes } = fx.p;
  const drift = calm ? 0 : Math.round(fx.p.driftSpeed);
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const onLight = fx.look.backdrop === 'light';
  const basePhase = fx.rand.next();

  const H = gapHeight * k;
  const W = skirtingSpread * k;
  const breathe = pulse(1);

  // Soft themes dissolve smoothly into thin night air; flat themes shrink cleanly together without ghosts or dithering.
  const flatEnd = flatClose(0.65);
  const veilClose = flat
    ? { size: flatEnd }
    : { size: keys([0, 1], [0.74, 0.86]), alpha: keys([0, 1], [0.46, 0.36], [0.74, 0]) };
  const poolClose = flat
    ? { size: flatEnd }
    : { size: keys([0, 1], [0.7, 0.84]), alpha: keys([0, 1], [0.44, 0.34], [0.7, 0]) };
  // Ribbons emit zero-width triangles unless alpha drops to 0 once thinned out, so pair flat size cutoff with alpha 0.
  const seamClose = flat
    ? { size: flatEnd, alpha: (e: number): number => (flatEnd(e) > 0 ? 1 : 0) }
    : poolClose;

  // Hot highlight helper: over a light backdrop or when a part is recoloured on its own, use the part's colour role.
  const hotFor = (part: string, fallback: Role): Role =>
    fx.recoloured(part, true) || onLight ? fallback : 'core';

  // ---- 1. Wardrobe-gap shadow veil (`gapVeil`): nestled along the narrow vertical gap on the left.
  // Its true lower contour sits at uv.y = -0.65 (-0.52 - 0.13 corner radius), locked flush to `floorY`.
  const gapX = -0.4 * W;
  const floorY = -0.66 * H;
  const veilW = (0.9 + 0.16 * veilDensity) * k;
  const veilH = H * 1.15;
  const veilLeftX = gapX - (0.39 + 0.055 * veilDensity) * veilW;
  const veilPos: readonly [number, number] = [gapX, floorY + 0.65 * veilH];
  const veilParams = {
    density: veilDensity,
    drift,
    softness: edgeSoftness,
    breath: breathDepth,
    solid: flat ? 1 : 0,
    phase: basePhase,
  };
  const openGrow = (u: number): number => 0.4 + 0.6 * ease.outCubic(u);
  const openAlpha = (u: number): number => (u < 1 ? (flat ? 1 : 0.22 + 0.78 * ease.out(u)) : 0);

  fx.shape(wardrobeVeil, {
    name: 'gapVeil',
    loop: false,
    dur: OPEN,
    pos: (u) => [gapX, floorY + 0.65 * veilH * openGrow(u)],
    size: [(u) => veilW * openGrow(u), (u) => veilH * openGrow(u)],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: openAlpha,
    glow: soft ? 0.34 : 0,
    p: { ...veilParams, drift: 0 },
  });
  fx.shape(wardrobeVeil, {
    name: 'gapVeil',
    at: OPEN,
    pos: veilPos,
    size: [veilW, veilH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: 1,
    glow: soft ? 0.34 : 0,
    p: veilParams,
    close: veilClose,
  });

  // ---- 2. Low skirting-board haze pool (`skirtingPool`): flush along `floorY` and tucked cleanly into `veilLeftX`
  // so both shapes read as one continuous corner veil spilling a finger's width along the skirting board.
  const poolW = W * 1.28;
  const poolH = (0.54 + 0.12 * veilDensity) * k;
  const poolCenterX = veilLeftX + 0.65 * poolW;
  const poolCenterY = floorY + 0.43 * poolH;
  const poolPos: readonly [number, number] = [poolCenterX, poolCenterY];
  const poolParams = {
    density: veilDensity,
    drift,
    softness: edgeSoftness,
    breath: breathDepth,
    solid: flat ? 1 : 0,
    phase: (basePhase + 0.31) % 1,
  };

  fx.shape(skirtingPool, {
    name: 'skirtingPool',
    loop: false,
    dur: OPEN,
    pos: (u) => [veilLeftX + 0.65 * poolW * openGrow(u), floorY + 0.43 * poolH * openGrow(u)],
    size: [(u) => poolW * openGrow(u), (u) => poolH * openGrow(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: openAlpha,
    glow: soft ? 0.3 : 0,
    p: { ...poolParams, drift: 0 },
  });
  fx.shape(skirtingPool, {
    name: 'skirtingPool',
    at: OPEN,
    pos: poolPos,
    size: [poolW, poolH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: 1,
    glow: soft ? 0.3 : 0,
    p: poolParams,
    close: poolClose,
  });

  // ---- 3. Quiet light-edge seams (`driftSeam`): soft curving mist highlights kissing the outer wardrobe lip and
  // the tapered upper skirting border where the veil meets the room's ordinary night light.
  const seamBaseW = (flat ? 0.07 : 0.1) * (0.75 + 0.28 * edgeSoftness) * k;
  const seamColor: Role | readonly Role[] = flat ? 'accent' : ['secondary', 'accent', hotFor('driftSeam', 'accent')];
  const seamAlpha = flat ? 1 : (u: number) => 0.36 + 0.16 * breathe(u);
  const seamWidth = (u: number): number => seamBaseW * (0.85 + 0.2 * breathDepth * breathe(u));
  const seamOpenWidth = (u: number): number => (u < 1 ? seamBaseW * 0.85 * ease.out(u) : 0);

  // Curved vertical mist rim hugging the billowing right side of the wardrobe gap.
  const vertPath = (standing: boolean) => (s: number, u: number): [number, number] => {
    const ph = standing ? u * TAU * drift + basePhase * TAU : basePhase * TAU;
    const baseFlare = (1 - s) ** 2;
    const topRound = Math.max(0, (s - 0.55) / 0.45);
    const xLip = gapX + veilW * (0.1 + 0.095 * veilDensity + 0.22 * baseFlare - 0.14 * topRound + 0.09);
    const sway = (0.04 + 0.024 * edgeSoftness) * Math.sin(s * Math.PI * 2.5 + ph);
    const y = lerp(floorY + 0.16 * H, floorY + 1.15 * veilH, s);
    return [xLip + sway, y];
  };
  fx.ribbon({
    name: 'driftSeam',
    loop: false,
    dur: OPEN,
    path: vertPath(false),
    width: seamOpenWidth,
    taper: (s) => Math.sin(s * Math.PI),
    color: seamColor,
    alpha: flat ? 1 : (u) => (u < 1 ? 0.36 * ease.out(u) : 0),
    glow: soft ? 0.4 : 0,
    segments: 20,
  });
  fx.ribbon({
    name: 'driftSeam',
    at: OPEN,
    path: vertPath(true),
    width: seamWidth,
    taper: (s) => Math.sin(s * Math.PI),
    color: seamColor,
    alpha: seamAlpha,
    glow: soft ? 0.4 : 0,
    segments: 20,
    close: seamClose,
  });

  // Low horizontal mist edge grazing the tapered upper lip of the skirting-board haze.
  const skirtPath = (standing: boolean) => (s: number, u: number): [number, number] => {
    const ph = standing ? u * TAU * drift + basePhase * TAU : basePhase * TAU;
    const x = lerp(gapX + 0.02 * W, poolCenterX + 0.62 * poolW, s);
    const wedgeY = (1 - s) ** 0.85 * poolH * 0.36;
    const ripple = (0.02 + 0.018 * edgeSoftness) * Math.sin(s * Math.PI * 3 - ph);
    return [x, floorY + 0.24 * poolH + wedgeY + ripple];
  };
  fx.ribbon({
    name: 'driftSeam',
    loop: false,
    dur: OPEN,
    path: skirtPath(false),
    width: (u) => seamOpenWidth(u) * 0.88,
    taper: (s) => Math.sin(s * Math.PI),
    color: seamColor,
    alpha: flat ? 1 : (u) => (u < 1 ? 0.34 * ease.out(u) : 0),
    glow: soft ? 0.36 : 0,
    segments: 20,
  });
  fx.ribbon({
    name: 'driftSeam',
    at: OPEN,
    path: skirtPath(true),
    width: (u) => seamWidth(u) * 0.88,
    taper: (s) => Math.sin(s * Math.PI),
    color: seamColor,
    alpha: seamAlpha,
    glow: soft ? 0.36 : 0,
    segments: 20,
    close: seamClose,
  });

  // ---- 4. Low haze wisps (`hazeWisps`): quiet mist puffs curling lazily along the skirting board from the gap
  // and settling softly under real gravity (so `gravity: 0` floats them upward instead of settling low).
  // Longest life is 1.0 s (exact divisor of PERIOD = 2 s) so the stream loops seamlessly.
  if (wisps >= 1) {
    const wispScale = ((pixel ? 0.44 : soft ? 0.98 : 0.62) / Math.sqrt(chunk)) * (0.75 + 0.24 * edgeSoftness) * Math.sqrt(k);
    const wispSizeOver = flat
      ? keys([0, 0.44], [0.22, 1], [0.72, 0.88], [0.8, 0.64], [0.805, 0])
      : keys([0, 0.32], [0.22, 1], [0.75, 1.08], [1, 0.38]);
    const wispAlpha = flat ? fade(0, 0) : fade(0.22, 0.38);
    const wispClose = { size: keys([0, 1], [0.35, 0]) };
    const wispColor: Role | readonly Role[] = flat ? 'secondary' : ['primary', 'secondary', 'secondary'];

    // Opening whisper of haze spreading along the skirting line.
    fx.sprites({
      name: 'hazeWisps',
      loop: false,
      sprite: 'puff',
      count: Math.max(2, Math.round(wisps * 0.4)) * n,
      emit: 0.22,
      life: [0.55, 0.85],
      from: { shape: 'line', from: [gapX, floorY + 0.16], to: [poolCenterX + 0.45 * poolW, floorY + 0.1] },
      dir: Math.PI * 0.32,
      spread: 1.1,
      speed: calm ? [0.18, 0.42] : [0.32, 0.72],
      drag: 1.5,
      gravity: 1.0,
      size: [0.18 * wispScale, 0.3 * wispScale],
      sizeOver: wispSizeOver,
      rot: pixel ? 0 : [0, TAU],
      spin: calm || pixel ? 0 : [-0.35, 0.35],
      color: wispColor,
      alpha: flat ? 1 : 0.6 * Math.min(1.25, 0.65 + 0.35 * veilDensity),
      alphaOver: wispAlpha,
      glow: soft ? 0.26 : 0,
    });

    // Standing continuous low mist stream hugging the skirting board.
    fx.sprites({
      name: 'hazeWisps',
      sprite: 'puff',
      rate: wisps * n,
      life: [0.65, 1],
      from: { shape: 'line', from: [gapX, floorY + 0.18], to: [poolCenterX + 0.52 * poolW, floorY + 0.1] },
      dir: Math.PI * 0.34,
      spread: 1.35,
      speed: calm ? [0.16, 0.38] : [0.32, 0.72],
      drag: 1.4,
      gravity: 1.05,
      size: [0.18 * wispScale, 0.32 * wispScale],
      sizeOver: wispSizeOver,
      rot: pixel ? 0 : [0, TAU],
      spin: calm || pixel ? 0 : [-0.4, 0.4],
      wobble: calm ? undefined : { amp: 0.035, freq: 0.75 },
      color: wispColor,
      alpha: flat ? 1 : 0.56 * Math.min(1.25, 0.65 + 0.35 * veilDensity),
      alphaOver: wispAlpha,
      glow: soft ? 0.26 : 0,
      close: wispClose,
    });
  }

  // ---- 5. Quiet bedroom dust motes (`dustMotes`): tiny suspended motes floating gently in the room's ordinary
  // night air beside the wardrobe gap, plus a calm upward dawn dispersal when stopped.
  if (motes >= 1) {
    const moteHot = hotFor('dustMotes', 'accent');
    const moteColor: Role | readonly Role[] = flat ? 'accent' : [moteHot, 'accent', 'accent'];
    const moteSize: readonly [number, number] = pixel ? [0.045, 0.068] : flat ? [0.048, 0.078] : [0.068, 0.115];
    const moteSizeOver = flat
      ? keys([0, 0.5], [0.2, 1], [0.74, 0.88], [0.82, 0.64], [0.825, 0])
      : keys([0, 0.25], [0.2, 1], [0.8, 0.85], [1, 0.2]);
    const moteAlpha = flat ? fade(0, 0) : fade(0.18, 0.35);
    const moteClose = { size: keys([0, 1], [0.35, 0]) };

    fx.sprites({
      name: 'dustMotes',
      sprite: 'mote',
      rate: motes * n,
      life: [0.6, 1],
      from: { shape: 'box', w: 1.3 * W, h: 1.2 * H, at: [gapX + 0.66 * W, floorY + 0.72 * H] },
      dir: Math.PI * 0.5,
      spread: 2.2,
      speed: calm ? [0.12, 0.28] : [0.24, 0.55],
      drag: 1.1,
      gravity: 0.8,
      size: moteSize,
      sizeOver: moteSizeOver,
      alphaOver: moteAlpha,
      wobble: calm ? undefined : { amp: 0.055, freq: 0.7 },
      color: moteColor,
      glow: soft ? 0.88 : 0,
      close: moteClose,
    });

    // Calm dawn dispersal: tiny glimmers lift softly upward and vanish cleanly inside the release window.
    fx.sprites({
      name: 'dustMotes',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(3, Math.round(motes * 0.55)) * n,
      emit: 0.14,
      life: [0.22, 0.34],
      from: { shape: 'box', w: 1.15 * W, h: 0.85 * H, at: [gapX + 0.52 * W, floorY + 0.55 * H] },
      dir: Math.PI / 2,
      spread: 0.8,
      speed: calm ? [0.4, 0.9] : [0.8, 1.7],
      drag: 1.2,
      gravity: -1.4,
      size: moteSize,
      sizeOver: flat ? keys([0, 0.65], [0.25, 1], [0.76, 0.64], [0.765, 0]) : keys([0, 0.4], [0.2, 1], [1, 0]),
      alphaOver: flat ? fade(0, 0) : fade(0.1, 0.4),
      color: moteColor,
      glow: soft ? 0.92 : 0,
    });
  }

  // ---- 6. Quiet corner ambient light & hushed bedroom night sounds.
  fx.light({
    name: 'light',
    loop: false,
    dur: OPEN,
    pos: [gapX + 0.35 * W, floorY + 0.45 * H],
    color: 'primary',
    intensity: (u) => (u < 1 ? 0.55 * ease.out(u) : 0),
    radius: 2.6 * k,
  });
  fx.light({
    name: 'light',
    at: OPEN,
    pos: [gapX + 0.35 * W, floorY + 0.45 * H],
    color: 'primary',
    intensity: (u) => 0.55 + 0.25 * breathDepth * breathe(u),
    radius: 2.6 * k,
    close: { alpha: keys([0, 1], [0.7, 0]) },
  });

  fx.sound('portal', { loop: true, volume: 0.28, pitch: 0.58 });
  fx.sound('whoosh', { when: 'stop', volume: 0.35, pitch: 0.72 });
}

export default defineEffect({
  id: 'shadow.sleep-paralysis-shadow-veil',
  title: 'Sleep Paralysis Shadow Veil',
  category: 'shadow',
  kind: 'shadow',
  objects: [],
  use: 'A quiet, dim shadow veil pools in the narrow gap beside a wardrobe and spreads low along the skirting board while the room stays still. Place at the floor corner where the furniture meets the wall, and stop it when light clears the room.',
  find: {
    en: [
      'sleep paralysis',
      'shadow veil',
      'wardrobe gap',
      'bedroom shadow',
      'skirting board haze',
      'stillness mist',
      'night haze',
      'quiet shadow',
      'corner veil',
      'dark mist',
    ],
    zh: ['睡眠麻痹暗影纱', '衣柜缝隙暗影', '卧室暗雾', '寂静阴影', '踢脚线薄雾', '夜幕薄纱'],
  },
  events: ['debuff.sleep', 'weather.fog', 'ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  extent: 2.2,
  center: [0.05, 0],
  // At gapHeight 2.3, skirtingSpread 2.3, veilDensity 1.8 and edgeSoftness 2, all quads stay inside 3.9 units of center.
  extentMax: 3.9,
  elemental: true,
  params: {
    veilDensity: {
      default: 1,
      min: 0.35,
      max: 1.8,
      about: 'How thickly the shadow veil pools inside the wardrobe gap and along the skirting board.',
    },
    driftSpeed: {
      default: 1,
      min: 0,
      max: 3,
      about: 'Gentle drift cycles the veil completes every 2 s loop; 0 holds the shadow completely still. Rounded to a whole number so the loop has no jump.',
    },
    edgeSoftness: {
      default: 1,
      min: 0.3,
      max: 2,
      about: 'How softly the outer edge of the shadow veil blurs and ripples into the room\'s ordinary light.',
    },
    gapHeight: {
      default: 1.45,
      min: 0.7,
      max: 2.3,
      about: 'Height of the shadow veil rising up the narrow wardrobe gap, in units.',
    },
    skirtingSpread: {
      default: 1.35,
      min: 0.65,
      max: 2.3,
      about: 'How far the low haze pool spreads along the skirting board beside the gap, in units.',
    },
    breathDepth: {
      default: 1,
      min: 0,
      max: 2.2,
      about: 'How deeply the veil swells and settles with each slow breath; 0 holds its shape steady.',
    },
    wisps: {
      default: 10,
      min: 0,
      max: 26,
      about: 'Low haze wisps curling quietly out of the gap per second; 0 for none.',
    },
    motes: {
      default: 10,
      min: 0,
      max: 26,
      about: 'Quiet dust motes suspended in the night air beside the shadow veil per second; 0 for none.',
    },
  },
  variants: {
    wardrobeDusk: {
      about: 'A cool slate-indigo bedroom shadow: muted grey-violet haze hugging a tight wardrobe gap in slow stillness.',
      colors: ['#7b84a8', '#48506e', '#c2cae3'],
      speed: 0.8,
      params: { veilDensity: 1.25, edgeSoftness: 1.5, breathDepth: 0.7, wisps: 7, motes: 6 },
    },
    moonlitGap: {
      about: 'Silver moonlight grazing the wardrobe edge: a tall, crisp-edged veil surrounded by abundant drifting dust motes.',
      colors: ['#6c9eff', '#3a5799', '#e2f0ff'],
      params: { gapHeight: 2.0, edgeSoftness: 0.6, driftSpeed: 2, motes: 22, wisps: 6 },
    },
    nightlightEdge: {
      about: 'Warm amber nightlight meeting the corner shade: a low, compact skirting pool with no haze wisps.',
      colors: ['#ffb066', '#6e4963', '#ffe5a8'],
      params: { gapHeight: 0.9, skirtingSpread: 1.8, veilDensity: 0.8, wisps: 0, motes: 16 },
      parts: { hazeWisps: { off: true } },
    },
    moonlitWallMist: {
      about: 'Silver moonlight rims a soft blue veil of mist that curls along the foot of the wall.',
      colors: ['#a6c9f5', '#416db0', '#ecf5ff'],
      speed: 0.68,
      glow: 0.65,
      params: {
        gapHeight: 1.8, skirtingSpread: 1.85, veilDensity: 1.2, edgeSoftness: 1.9,
        breathDepth: 0.55, wisps: 15, motes: 0,
      },
    },
    heavyStillness: {
      about: 'Deep, unmoving night stillness: a wide, dense shadow pool spreading far along the skirting board with zero drift.',
      colors: ['#8c66cc', '#3b2c63', '#b8a8e6'],
      speed: 0.7,
      params: { veilDensity: 1.7, skirtingSpread: 2.1, driftSpeed: 0, breathDepth: 1.8, wisps: 18 },
    },
  },
  source: 'sleep-paralysis-shadow-veil/wardrobe-gap-veil',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
