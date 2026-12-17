import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { drapedCloth, weatheredStone } from '../../shapes/earth-cloth-off-stone.ts';

type Param =
  | 'stoneWidth'
  | 'clothSize'
  | 'slipSpeed'
  | 'slideDir'
  | 'flutter'
  | 'curlRadius'
  | 'dustCount'
  | 'gritCount';

const DURATION = 1.8;
const DOWN = -Math.PI / 2;

/** Shared builder for normal and reduced-motion plays. `calm` keeps the stone unveil, sliding drape, sifting dust and audio without flutter oscillation. */
function make(fx: Fx<Param>, calm: boolean): void {
  const stoneW = fx.p.stoneWidth;
  const clothSz = fx.p.clothSize;
  const slipSpd = fx.p.slipSpeed;
  const slideDir = fx.p.slideDir;
  const flutterAmt = calm ? fx.p.flutter * 0.25 : fx.p.flutter;
  const curlAmt = fx.p.curlRadius;
  const dustAmt = fx.p.dustCount;
  const gritAmt = fx.p.gritCount;

  const n = fx.intensity;
  const k = Math.sqrt(n);
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const gravScale = fx.look.gravity;
  const wind = fx.look.wind;
  const windDrift = Math.tanh(wind / 24) * 0.55;
  const gameFloor = fx.look.floor;
  const puffScale = 1 / Math.sqrt(fx.look.chunk);

  const seed = fx.rand.next();
  const dirSign = slideDir >= 0 ? 1 : -1;
  const slipMag = Math.max(0.3, Math.abs(slideDir));

  // Sculpted stone monolith stands on the ground plane around y = -0.78; cloth slips off its crown and pools right beside the base.
  const stoneX = -dirSign * 0.24 * slipMag;
  const stoneY = 0.26;
  const stoneHalfW = 1.04 * stoneW;
  const stoneHalfH = 1.08;
  const stoneTopY = stoneY + stoneHalfH * 0.78;
  const stoneBaseY = stoneY - stoneHalfH * 0.88;

  // Cloth timing: draped snugly over stone crown (0..0.08), tugs & peels off shoulder (0.08..slipEnd), pools beside base, clears cleanly before 0.89.
  const slipDurU = Math.max(0.32, Math.min(0.62, 0.48 / Math.sqrt(slipSpd)));
  const tSlipStart = 0.08;
  const slipProg = (u: number): number => ease.inOut(Math.max(0, Math.min(1, (u - tSlipStart) / slipDurU)));
  const poolProg = (u: number): number => {
    const p = slipProg(u);
    return ease.outCubic(Math.max(0, Math.min(1, (p - 0.62) / 0.38)));
  };

  // Synchronized clean shrink-out envelope so stone and pooled cloth finish together with zero ghost in toon, pixel or neon.
  const bodyScale = (u: number): number => {
    if (u < 0.05) return 0.76 + 0.24 * ease.outCubic(u / 0.05);
    if (u < 0.76) return 1;
    const s = 1 - ease.in(Math.min(1, (u - 0.76) / 0.12));
    return flat && s < 0.18 ? 0 : s;
  };
  const bodyAlpha = flat ? keys([0, 1], [0.87, 1], [0.88, 0]) : keys([0, 0.3], [0.05, 1], [0.76, 1], [0.89, 0]);

  const clothFallY = (p: number): number => {
    const gFactor = gravScale >= 0 ? 0.32 + 0.68 * Math.min(2, gravScale) : Math.max(-0.8, gravScale);
    // Lands on the same ground plane as stoneBaseY so the crumpled heap rests beside the stone's foot.
    const startY = stoneY + 0.24;
    const landY = stoneBaseY + 0.66 * clothSz;
    const dropDist = Math.max(0.42, startY - landY);
    const rawY = startY - dropDist * (0.86 * p * p + 0.14 * p) * gFactor;
    return gameFloor ? Math.max(gameFloor.y + 0.24 * clothSz, rawY) : rawY;
  };
  const clothPos = (u: number): Vec2 => {
    const p = slipProg(u);
    const sway = calm ? 0 : Math.sin(u * 10 + seed * TAU) * 0.055 * flutterAmt * Math.sin(p * Math.PI);
    const x = stoneX + dirSign * (0.04 + (0.62 * stoneW + 0.72 * slipMag) * ease.outCubic(p)) + windDrift * p * p + sway;
    const y = clothFallY(p);
    return [x, y];
  };
  const clothRot = (u: number): number => {
    const p = slipProg(u);
    const mid = Math.sin(p * Math.PI);
    const sway = calm ? 0 : Math.sin(u * 11 + seed * 4.2) * 0.065 * flutterAmt * mid;
    return -dirSign * (0.48 * slipMag * mid + 0.05 * p) + sway;
  };

  const dustColors: readonly Role[] = fx.look.backdrop === 'light'
    ? ['primary', 'secondary', 'accent']
    : ['core', 'primary', 'secondary'];
  const gritColors: readonly Role[] = ['accent', 'primary', 'secondary'];
  const hemColors: readonly Role[] = ['core', 'accent', 'primary'];

  // ---- 1. Object part: weathered carved stone monolith (predominantly secondary rock with primary facets & accent veins) ----
  fx.shape(weatheredStone, {
    name: 'stone',
    dur: DURATION,
    pos: [stoneX, stoneY],
    size: [
      (u) => stoneHalfW * 1.15 * bodyScale(u),
      (u) => stoneHalfH * 1.12 * bodyScale(u),
    ],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: flat ? 0 : 0.14,
    alpha: bodyAlpha,
    p: {
      width: 0.78,
      height: 0.82,
      bevel: 0.42,
      reveal: slipProg,
      seed,
    },
  });

  // ---- 2. Cascading pale dust-curtain ribbons streaming down from both stone shoulders & center ledge ----
  const veilOffsets = [-0.66, -0.18, 0.28, 0.68] as const;
  for (let i = 0; i < veilOffsets.length; i += 1) {
    const ox = stoneX + veilOffsets[i]! * stoneHalfW;
    const at = 0.03 + i * 0.055;
    const dur = DURATION * 0.72;
    const dropSpan = 1.68 + 0.22 * (i % 2);
    const lanePhase = seed * TAU + i * 1.85;
    fx.ribbon({
      name: 'dustVeil',
      at,
      dur,
      segments: 18,
      path: (s, u): Vec2 => {
        const gMul = gravScale >= 0 ? 0.3 + 0.7 * Math.min(2, gravScale) : Math.max(-0.6, gravScale);
        const yTop = stoneTopY - 0.14 - u * 0.24 * gMul;
        const rawY = yTop - s * dropSpan * (0.42 + 0.58 * ease.outCubic(u)) * gMul;
        const y = Math.max(stoneBaseY - 0.18, rawY);
        const clampedY = gameFloor ? Math.max(gameFloor.y + 0.06, y) : y;
        const drift = (calm ? 0 : Math.sin(s * 5.0 + u * 6.0 + lanePhase) * 0.075 * (0.45 + 0.55 * flutterAmt))
          + (windDrift * 0.7 + dirSign * 0.12 * slipMag) * s * (0.35 + 0.65 * u);
        return [ox + drift, clampedY];
      },
      head: (u) => ease.outCubic(Math.min(1, u / 0.38)),
      tail: (u) => (u < 0.42 ? 0 : ease.in(Math.min(1, (u - 0.42) / 0.48))),
      width: (u) => {
        const env = u < 0.14 ? ease.out(u / 0.14) : u < 0.66 ? 1 : Math.max(0, 1 - (u - 0.66) / 0.24);
        return (0.082 + 0.0016 * dustAmt) * (flat ? 1.25 : 1) * env;
      },
      taper: (s) => 0.28 + 0.72 * Math.sin(s * Math.PI),
      color: dustColors,
      alpha: flat ? 1 : keys([0, 0.2], [0.15, 0.78], [0.64, 0.64], [0.9, 0]),
      glow: flat ? 0 : 0.28,
    });
  }

  // ---- 3. Billowing draped cloth shroud peeling over the stone shoulder & folding into a heap beside the base ----
  fx.shape(drapedCloth, {
    name: 'cloth',
    dur: DURATION,
    pos: clothPos,
    rot: clothRot,
    size: [
      (u) => 1.33 * clothSz * bodyScale(u),
      (u) => 1.31 * clothSz * bodyScale(u),
    ],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: flat ? 0 : 0.28,
    alpha: bodyAlpha,
    p: {
      slip: slipProg,
      pool: poolProg,
      flutter: flutterAmt,
      curl: curlAmt,
      dir: dirSign,
      phase: (u) => seed + (calm ? 0 : u * 1.6 * slipSpd),
    },
  });

  // ---- 4. Trailing fabric whip-hem ribbons streaming from the falling cloth's trailing edge & corner ----
  const hemAt = tSlipStart * DURATION;
  const hemDur = DURATION * 0.7;
  for (let i = 0; i < 2; i += 1) {
    const cornerY = i === 0 ? 0.34 : -0.34;
    const cornerX = i === 0 ? -dirSign * 0.56 : dirSign * 0.52;
    fx.ribbon({
      name: 'clothHem',
      at: hemAt + i * 0.04,
      dur: hemDur - i * 0.04,
      segments: 20,
      path: (s, u): Vec2 => {
        const lag = (1 - s) * 0.14;
        const gU = Math.max(0.05, Math.min(0.92, (hemAt + u * hemDur) / DURATION - lag));
        const [cx, cy] = clothPos(gU);
        const rot = clothRot(gU);
        const sc = bodyScale(gU);
        const p = slipProg(gU);
        const lx = cornerX * clothSz * sc;
        const ly = cornerY * clothSz * sc;
        const cosR = Math.cos(rot);
        const sinR = Math.sin(rot);
        const wx = cx + lx * cosR - ly * sinR;
        const wy = cy + lx * sinR + ly * cosR;
        const ripple = (calm ? 0 : Math.sin(s * 7.0 - u * 11 + i * 2.1 + seed * TAU) * 0.095 * flutterAmt) * (1 - s) * Math.sin(p * Math.PI);
        const y = gameFloor ? Math.max(gameFloor.y + 0.06, wy + ripple * 0.5) : wy + ripple * 0.5;
        return [wx + ripple, y];
      },
      head: (u) => ease.out(Math.min(1, u / 0.22)),
      tail: (u) => (u < 0.66 ? 0 : ease.in(Math.min(1, (u - 0.66) / 0.26))),
      width: (u) => {
        const env = u < 0.14 ? ease.out(u / 0.14) : u < 0.66 ? 1 : Math.max(0, 1 - (u - 0.66) / 0.24);
        return (0.075 + 0.03 * curlAmt) * clothSz * (flat ? 1.2 : 1) * env;
      },
      taper: (s) => 0.2 + 0.8 * Math.sin(s * Math.PI),
      color: hemColors,
      alpha: flat ? 1 : keys([0, 0.2], [0.14, 0.9], [0.66, 0.78], [0.92, 0]),
      glow: flat ? 0 : 0.45,
    });
  }

  // ---- 5. Powdery pale stone dust puffs & fine sifting motes cascading off the stone shoulders under real gravity ----
  const dustPuffSize = flat
    ? keys([0, 0.42], [0.22, 1], [0.7, 0.8], [1, 0])
    : keys([0, 0.35], [0.24, 1.18], [0.72, 1.06], [1, 0.28]);
  fx.sprites({
    name: 'stoneDust',
    sprite: 'puff',
    at: 0.04,
    count: Math.max(4, dustAmt * 0.62 * k),
    emit: 0.76,
    life: [0.46, 0.74],
    from: { shape: 'box', w: stoneHalfW * 1.78, h: 0.74, at: [stoneX, stoneTopY - 0.22] },
    dir: DOWN + dirSign * 0.16 * slipMag,
    spread: 1.08,
    speed: calm ? [0.26, 0.7] : [0.48, 1.22],
    gravity: 2.35,
    drag: 1.55,
    size: [0.16 * puffScale, 0.28 * puffScale],
    sizeOver: dustPuffSize,
    rot: [0, TAU],
    spin: calm ? [-0.5, 0.5] : [-1.4, 1.4],
    wobble: calm ? undefined : { amp: 0.05, freq: 1.8 },
    alpha: flat ? 1 : 0.78,
    alphaOver: flat ? undefined : fade(0.12, 0.38),
    color: dustColors,
    glow: flat ? 0 : 0.24,
  });

  const moteSize = pix
    ? keys([0, 0.55], [0.2, 1], [0.7, 0.74], [1, 0])
    : keys([0, 0.35], [0.18, 1], [0.72, 0.7], [1, 0]);
  fx.sprites({
    name: 'stoneDust',
    sprite: 'mote',
    at: 0.02,
    count: Math.max(5, dustAmt * 0.82 * n),
    emit: 0.82,
    life: [0.42, 0.7],
    from: { shape: 'box', w: stoneHalfW * 1.88, h: 0.96, at: [stoneX, stoneY + 0.24] },
    dir: DOWN + dirSign * 0.15 * slipMag,
    spread: 1.12,
    speed: calm ? [0.24, 0.64] : [0.42, 1.12],
    gravity: 2.9,
    drag: 1.22,
    size: [0.062, 0.11],
    sizeOver: moteSize,
    alpha: flat ? 1 : 0.88,
    alphaOver: flat ? undefined : fade(0.1, 0.34),
    color: ['accent', 'core', 'primary'],
    glow: flat ? 0 : 0.48,
  });

  // ---- 6. Falling stone grit specks and lint flakes dropping from the upper ledge ----
  if (gritAmt > 0.5) {
    fx.sprites({
      name: 'grit',
      sprite: 'shard',
      at: 0.06,
      count: gritAmt * n,
      emit: 0.66,
      life: [0.36, 0.64],
      from: { shape: 'box', w: stoneHalfW * 1.62, h: 0.5, at: [stoneX + dirSign * 0.08 * slipMag, stoneTopY - 0.1] },
      dir: DOWN + dirSign * 0.22 * slipMag,
      spread: 1.0,
      speed: calm ? [0.38, 0.95] : [0.68, 1.55],
      gravity: 5.5,
      drag: 0.64,
      size: [0.06, 0.115],
      aspect: [0.85, 1.45],
      rot: [0, TAU],
      spin: calm ? [-2, 2] : [-7, 7],
      sizeOver: keys([0, 0.68], [0.14, 1], [0.74, 0.85], [1, 0]),
      alphaOver: flat ? undefined : fade(0.06, 0.3),
      color: gritColors,
      glow: flat ? 0 : 0.38,
    });
  }

  // ---- 7. Subtle unveil rim light over the freshly exposed stone face (lit hosts only) ----
  fx.light({
    name: 'light',
    at: 0.12,
    dur: DURATION * 0.7,
    pos: [stoneX, stoneY + 0.18],
    color: 'primary',
    intensity: keys([0, 0], [0.28, 0.95 * k], [0.72, 0.65 * k], [1, 0]),
    radius: 2.3 * Math.max(stoneW, clothSz),
  });

  // ---- Soft cloth slide whoosh, fabric sweep and gentle dust settle ----
  if (!calm) {
    fx.feel({ at: 0.16, zoom: 0.018 });
  }
  fx.sound('whoosh', { at: 0.14, pitch: 0.76 * Math.sqrt(slipSpd), volume: 0.52 });
  fx.sound('sweep', { at: 0.34, pitch: 0.9, volume: 0.42 });
  fx.sound('hit', { at: 0.9, pitch: 0.66, volume: 0.26 });
}

export default defineEffect({
  id: 'earth.cloth-off-stone',
  title: 'Cloth off stone',
  category: 'earth',
  use: 'Slide a draped cloth shroud off a weathered stone block while pale stone dust and fine grit sift downward, for monument reveals, unsealed statues or disturbed ruins. Place at the base of the stone.',
  find: {
    en: [
      'cloth falling off stone',
      'stone unveil',
      'cloth slipping off rock',
      'drape falling off statue',
      'falling pale dust from stone',
      'dust sifting from stone',
      'shroud reveal',
      'weathered stone dust',
    ],
    zh: ['布从石头滑落', '揭开石像布幕', '石碑垂布滑落', '石头飘落淡尘', '石块扬尘', '古石揭幕'],
  },
  events: ['spawn', 'chest.open', 'level.start'],
  timing: 'once',
  duration: DURATION,
  extent: 2.4,
  center: [0.15, 0.05],
  extentMax: 3.9,
  elemental: true,
  kind: 'peel',
  objects: ['stone', 'cloth', 'clothHem'],
  params: {
    stoneWidth: {
      default: 1,
      min: 0.65,
      max: 1.45,
      about: 'Width scale of the weathered stone block that the cloth and dust fall from.',
    },
    clothSize: {
      default: 1,
      min: 0.65,
      max: 1.4,
      about: 'Size scale of the draped cloth sheet sliding off the stone.',
    },
    slipSpeed: {
      default: 1,
      min: 0.6,
      max: 1.65,
      about: 'How swiftly the cloth peels over the stone edge and falls downward.',
    },
    slideDir: {
      default: 0.55,
      min: -1,
      max: 1,
      about: 'Sideways pull of the falling cloth: negative slides left, positive slides right.',
    },
    flutter: {
      default: 0.65,
      min: 0.12,
      max: 1.3,
      about: 'Billowing wave motion of the falling cloth folds, hem ribbons and dust veil.',
    },
    curlRadius: {
      default: 0.45,
      min: 0.12,
      max: 0.85,
      about: 'How deeply the peeling top edge of the cloth curls back as it slides down.',
    },
    dustCount: {
      default: 26,
      min: 6,
      max: 56,
      about: 'Amount of fine powdery stone dust puffs and sifting motes cascading off the stone.',
    },
    gritCount: {
      default: 16,
      min: 0,
      max: 38,
      about: 'Small falling stone grit specks and lint flakes dropping from the ledge; 0 for none.',
    },
  },
  variants: {
    paleDust: {
      about: 'Pale chalky stone dust and fine grit sifting continuously down from an intact weathered stone with no cloth drape.',
      colors: ['#ece6d8', '#8d877c', '#fbf8f0', '#fffdf8'],
      params: { dustCount: 54, gritCount: 34, stoneWidth: 1.2, flutter: 0.9 },
      parts: { cloth: { off: true }, clothHem: { off: true }, dustVeil: { size: 1.5 } },
      speed: 0.85,
    },
    royalShroud: {
      about: 'A grand crimson-and-gold ceremonial shroud sweeping wide off a broad stone monument in slow motion.',
      colors: ['#c92a42', '#4c4957', '#f5c542'],
      params: { clothSize: 1.32, stoneWidth: 1.25, flutter: 1.05, curlRadius: 0.72, slideDir: 0.88, dustCount: 16 },
      speed: 0.8,
    },
    templeLinen: {
      about: 'A weathered ivory linen cloth slipping swiftly off the left side of a narrow stone pillar with lively sandstone dust.',
      colors: ['#e6d5b8', '#756657', '#d9a45b'],
      params: { clothSize: 0.85, stoneWidth: 0.75, slipSpeed: 1.5, slideDir: -0.9, curlRadius: 0.24, dustCount: 42, gritCount: 28 },
      speed: 1.15,
    },
    mossyTarp: {
      about: 'A heavy forest-green canvas sliding gently off mossy granite with curled folds and no loose grit.',
      colors: ['#3d8c5a', '#48544c', '#a8d96c'],
      params: { clothSize: 1.18, slipSpeed: 0.72, slideDir: -0.55, flutter: 0.32, curlRadius: 0.78, gritCount: 0 },
      parts: { grit: { off: true } },
    },
    cloakSpecks: {
      about: 'Crisp grey specks and fine sleet grit sliding downward off a dark billowing cloak with no stone block.',
      colors: ['#646e7d', '#313743', '#c8d0da', '#e6ebf0'],
      params: { clothSize: 1.36, stoneWidth: 0.8, slipSpeed: 0.64, slideDir: 0.12, flutter: 0.55, curlRadius: 0.34, dustCount: 46, gritCount: 38 },
      parts: {
        stone: { off: true },
        dustVeil: { off: true },
        cloth: { colors: ['#5c6574', '#2c323d', '#8e98a6'] },
        clothHem: { colors: ['#9aa3b0', '#697280', '#404754'], alpha: 0.75 },
        stoneDust: { colors: ['#ced5de', '#9aa3b0', '#6c7582'], size: 0.65, offset: [0.42, -0.2] },
        grit: { colors: ['#dfe4eb', '#a7b0bc', '#757e8a'], size: 1.35, offset: [0.42, -0.2] },
      },
      glow: 0.35,
    },
    glowFadeCloth: {
      about: 'A vibrant magenta-and-gold colored glow and luminous motes drifting and fading off a billowing cloth with no stone.',
      colors: ['#e63992', '#56236e', '#ffbe3b', '#fff2b2'],
      params: { clothSize: 1.36, stoneWidth: 0.76, slipSpeed: 0.6, slideDir: 0.12, flutter: 0.85, curlRadius: 0.5, dustCount: 48, gritCount: 0 },
      parts: {
        stone: { off: true },
        grit: { off: true },
        cloth: { colors: ['#d6388c', '#532469', '#f7b02e'], glow: 1.4 },
        clothHem: { colors: ['#fff2b2', '#ffa630', '#ff409e'], glow: 1.7 },
        dustVeil: { colors: ['#ffc440', '#ff429f', '#9436ff'], glow: 1.85, size: 1.6, alpha: 0.72, offset: [0.42, -0.18] },
        stoneDust: { colors: ['#ffd95c', '#ff54a8', '#a352eb'], glow: 1.85, size: 1.25, offset: [0.42, -0.18] },
      },
      glow: 1.55,
      speed: 0.85,
    },
    goldStatueDust: {
      about: 'Shimmering gold dust and fine gilded flecks sifting down off a carved stone statue with no cloth shroud.',
      colors: ['#ffd700', '#5a534a', '#e8a820', '#fff2a6'],
      params: { stoneWidth: 0.84, flutter: 0.72, slipSpeed: 0.85, dustCount: 56, gritCount: 36 },
      parts: {
        cloth: { off: true },
        clothHem: { off: true },
        stone: { colors: ['#9c9385', '#4c463f', '#e6b835'] },
        dustVeil: { colors: ['#ffd700', '#d48f15', '#fff2a6'], size: 1.45, alpha: 0.68, glow: 1.1 },
        stoneDust: { colors: ['#ffd700', '#de9b1a', '#fff4b8'], size: 1.25, glow: 1.35 },
        grit: { colors: ['#ffd700', '#cc8712', '#fff6c4'], size: 1.05, glow: 1.2 },
      },
      glow: 1.1,
      speed: 0.88,
    },
    shakingStoneDust: {
      about: 'Wide billowing masonry dust clouds and heavy tumbling stone grit sifting down from shaken stone with no rock prop, cloth, or ribbons.',
      colors: ['#c2b299', '#6e6253', '#dfd3be', '#f0e7d6'],
      params: { stoneWidth: 1.45, slideDir: 0.06, flutter: 1.3, dustCount: 56, gritCount: 38 },
      parts: {
        stone: { off: true },
        cloth: { off: true },
        clothHem: { off: true },
        dustVeil: { off: true },
        stoneDust: { colors: ['#d6c7ae', '#a3937e', '#6e6253'], size: 1.55, alpha: 0.88, glow: 0.15 },
        grit: { colors: ['#998a76', '#5e5346', '#cbbca4'], size: 1.7, offset: [0, -0.32], glow: 0.2 },
      },
      density: 1.8,
      scale: 1.12,
      glow: 0.15,
      speed: 1.05,
      intensity: 1.25,
    },
    wornLinenEdge: {
      about: 'A pale linen fold slips sideways, trailing loose threads and shedding lint from its worn edge.',
      colors: ['#dcdad3', '#938e84', '#f6f5f2', '#fffefa'],
      params: { clothSize: 1.32, stoneWidth: 0.75, slipSpeed: 0.72, slideDir: 0.22, flutter: 0.95, curlRadius: 0.62, gritCount: 18 },
      parts: {
        stone: { off: true },
        dustVeil: { off: true },
        stoneDust: { colors: ['#edeae1', '#bcb6a9', '#f8f6ec'], size: 0.75, offset: [0.32, -0.78] },
        clothHem: { colors: ['#fff8e4', '#c4af8c', '#ede0bc'], size: 0.78, offset: [0, -0.34] },
        grit: { colors: ['#f8f6eb', '#afa99e', '#d6d2c7'], size: 0.58, offset: [0.32, -0.88] },
      },
      glow: 0.15,
      speed: 0.78,
    },
    fadingStoneLines: {
      about: 'Four pale lines trace down the face of a slate block and fade away.',
      colors: ['#696f76', '#393f48', '#a2a9ac', '#f8f6e9'],
      params: { stoneWidth: 1.18, slideDir: 0.08, flutter: 0.12, dustCount: 14, gritCount: 0 },
      parts: {
        cloth: { off: true },
        clothHem: { off: true },
        stoneDust: { colors: ['#e8e5d9', '#adafae', '#d6d9da'], size: 0.82 },
        grit: { off: true },
        stone: { size: 1.38, offset: [0, -0.16] },
        dustVeil: { colors: ['#fffae7', '#e9e7d9', '#f8f5e7'], size: 0.68, offset: [0, 0.08] },
      },
      glow: 0.2,
      speed: 0.82,
    },
    clawChalkDust: {
      about: 'Fine pale chalk dust, powdery ivory motes, and tiny chalk flecks falling gently from claw tips with no stone block, cloth, or veil ribbons.',
      colors: ['#e8e3d8', '#8f887d', '#fbf9f2', '#ffffff'],
      params: { stoneWidth: 0.78, slideDir: 0.2, flutter: 0.45, dustCount: 54, gritCount: 16 },
      parts: {
        stone: { off: true },
        cloth: { off: true },
        clothHem: { off: true },
        dustVeil: { off: true },
        stoneDust: { colors: ['#f7f4ec', '#9e978b', '#dcd6c9'], size: 1.08, alpha: 0.92, glow: 0.32 },
        grit: { colors: ['#fcfaf5', '#a39c90', '#e0dad0'], size: 0.78, alpha: 0.88, glow: 0.25 },
      },
      density: 1.75,
      scale: 0.92,
      speed: 0.82,
      intensity: 1.1,
      glow: 0.32,
    },
    fineDustDrift: {
      about: 'Fine pale dust drifts off a broad edge and slowly settles out of sight.',
      colors: ['#e8e4da', '#948e84', '#c8c1b4', '#fffcf3'],
      params: { stoneWidth: 1.22, slideDir: 1, dustCount: 56, gritCount: 0 },
      parts: {
        stone: { off: true },
        cloth: { off: true },
        clothHem: { off: true },
        dustVeil: { off: true },
        light: { off: true },
        stoneDust: { size: 0.63, offset: [0.28, -0.24] },
      },
      density: 2,
      speed: 0.62,
      glow: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
