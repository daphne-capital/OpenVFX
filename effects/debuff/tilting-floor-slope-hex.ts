import { bump, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { plushArmchair, slopedParlourRug, stretchedChairShadow } from '../../shapes/debuff-tilting-floor-slope-hex.ts';

type Param =
  | 'slideSpeed'
  | 'tiltAngle'
  | 'chairScale'
  | 'rugScale'
  | 'shadowStretch'
  | 'dustRate'
  | 'trinketRate'
  | 'hexGlints';

/** One slow tipsy slide cycle: 5/3 s aligns cleanly with 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 5 / 3;
/** Opening slant-in duration in seconds. */
const GROW = 0.28;
/** Release duration in seconds after stop(). */
const RELEASE = 0.55;

/** Clean release shrink curve: gentle tipsy righting wobble then crisp draw-in to nothing (zero flat-theme ghosts). */
function closeIn(e: number): number {
  if (e < 0.14) return 1 + 0.05 * ease.out(e / 0.14);
  return 1.05 * (1 - ease.in(Math.min(1, (e - 0.14) / 0.46)));
}

/** Shared builder for full and reduced motion (`calm`: softens slide sway and tumbling speed while keeping the slant). */
function buildHex(fx: Fx<Param>, calm: boolean): void {
  const { tiltAngle, chairScale, rugScale, shadowStretch, dustRate, trinketRate, hexGlints } = fx.p;
  const cycles = Math.round(fx.p.slideSpeed);
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const onLight = fx.look.backdrop === 'light';

  const hotFor = (part: string, fallback: Role): Role =>
    fx.recoloured(part, true) || onLight ? fallback : 'core';

  const slope = -tiltAngle;
  const cosS = Math.cos(slope);
  const sinS = Math.sin(slope);

  const rugW = 1.08 * rugScale * k;
  const rugH = 0.52 * rugScale * k;
  const rugY = -0.24 * k;

  const chairW = 0.52 * chairScale * k;
  const chairH = 0.56 * chairScale * k;
  const arcAmp = (calm ? 0.12 : 0.26) * rugScale * k;

  // Seamless looping curved slide across the slanted parlour rug (0 at u=0 and u=1!).
  const chairPos = (u: number): readonly [number, number] => {
    const phase = u * TAU * cycles;
    const along = Math.sin(phase) * arcAmp;
    const curve = -0.07 * (1 - Math.cos(phase)) * rugScale * k;
    return [
      along * cosS - curve * sinS,
      0.1 * k + along * sinS + curve * cosS,
    ];
  };
  const chairRot = (u: number): number => {
    const wob = calm ? 0 : Math.sin(u * TAU * cycles * 2) * 0.055;
    return slope + wob;
  };

  const flatClose = flat
    ? { size: (e: number) => (closeIn(e) < 0.28 ? 0 : closeIn(e)), alpha: (e: number) => (closeIn(e) < 0.28 ? 0 : 1) }
    : { size: closeIn };
  const shrinkOut = { size: keys([0, 1], [0.36, 0]) };

  // ---- 1. Slanted parlour rug & cursed floorboard slope (`slopedFloor`): tilted ornate rug with scrolling
  // downhill slope-hex chevrons showing the steepened floor slant.
  const rugP = { cycles, tilt: tiltAngle, solid: flat ? 1 : 0 };
  fx.shape(slopedParlourRug, {
    name: 'slopedFloor',
    loop: false,
    dur: GROW,
    pos: [0, rugY],
    rot: (u) => slope * ease.outCubic(u),
    size: [(u) => rugW * (0.35 + 0.65 * ease.outCubic(u)), (u) => rugH * (0.35 + 0.65 * ease.outCubic(u))],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: (u) => (u < 1 ? (flat ? 1 : 0.92 * ease.out(u)) : 0),
    glow: soft ? 0.34 : 0,
    p: rugP,
  });
  fx.shape(slopedParlourRug, {
    name: 'slopedFloor',
    at: GROW,
    pos: [0, rugY],
    rot: slope,
    size: [rugW, rugH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? 1 : 0.92,
    glow: soft ? 0.34 : 0,
    p: rugP,
    close: flatClose,
  });

  // ---- 2. Elongated crooked wall shadow (`wallShadow`): stretches diagonally uphill/along the slanted wall
  // behind the armchair, growing longer as `tiltAngle` and `shadowStretch` increase.
  const shadW = chairW * (1.06 + 0.32 * shadowStretch);
  const shadH = chairH * (1.0 + 0.26 * shadowStretch);
  const shadOffX = -(0.14 + 0.16 * shadowStretch) * chairScale * k;
  const shadOffY = (0.08 + 0.1 * shadowStretch) * chairScale * k;
  const shadP = { stretch: shadowStretch, tilt: tiltAngle, solid: flat ? 1 : 0 };

  fx.shape(stretchedChairShadow, {
    name: 'wallShadow',
    loop: false,
    dur: GROW,
    pos: (u) => [shadOffX * ease.outCubic(u), 0.1 * k + shadOffY * ease.outCubic(u)],
    rot: (u) => slope * 0.72 * ease.outCubic(u),
    size: [(u) => shadW * (0.3 + 0.7 * ease.outCubic(u)), (u) => shadH * (0.3 + 0.7 * ease.outCubic(u))],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: (u) => (u < 1 ? (flat ? 1 : 0.76 * ease.out(u)) : 0),
    glow: 0,
    p: shadP,
  });
  fx.shape(stretchedChairShadow, {
    name: 'wallShadow',
    at: GROW,
    pos: (u) => {
      const [cx, cy] = chairPos(u);
      return [cx + shadOffX, cy + shadOffY];
    },
    rot: (u) => chairRot(u) * 0.72,
    size: [shadW, shadH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? 1 : 0.76,
    glow: 0,
    p: shadP,
    close: flatClose,
  });

  // ---- 3. Curved chair-leg dust trails (`legTrails`): twin delicate curved streaks trailing behind the creeping
  // armchair legs across the slanted parlour rug.
  const trailW = (flat ? 0.085 : 0.1) * chairScale * k;
  for (const legSide of [-1, 1] as const) {
    const legOffX = legSide * chairW * 0.42;
    const legOffY = -chairH * 0.56;
    fx.ribbon({
      name: 'legTrails',
      at: GROW,
      path: (s, u) => {
        const lagU = u - (1 - s) * 0.16;
        const [cx, cy] = chairPos(lagU);
        const rx = legOffX * cosS - legOffY * sinS;
        const ry = legOffX * sinS + legOffY * cosS;
        return [cx + rx, cy + ry];
      },
      width: trailW,
      taper: (s) => Math.sin(Math.min(1, s) * Math.PI) ** 0.7,
      color: flat ? 'accent' : ['accent', 'primary'],
      alpha: flat ? 1 : 0.62,
      glow: soft ? 0.52 : 0,
      segments: 12,
      close: { size: keys([0, 1], [0.35, 0]), alpha: keys([0, 1], [0.35, 0]) },
    });
  }

  // ---- 4. Tipsy creeping plush armchair (`tipsyChair`): tufted winged velvet armchair sliding in a slow curve
  // across the slanted rug, tilting and rocking slightly with the cursed floor.
  const chairP = { cycles, solid: flat ? 1 : 0 };
  fx.shape(plushArmchair, {
    name: 'tipsyChair',
    loop: false,
    dur: GROW,
    pos: [0, 0.1 * k],
    rot: (u) => slope * ease.outBack(u),
    size: [(u) => chairW * (0.28 + 0.72 * ease.outBack(u)), (u) => chairH * (0.28 + 0.72 * ease.outBack(u))],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: (u) => (u < 1 ? (flat ? 1 : 0.98 * ease.out(u)) : 0),
    glow: soft ? 0.3 : 0,
    p: chairP,
  });
  fx.shape(plushArmchair, {
    name: 'tipsyChair',
    at: GROW,
    pos: chairPos,
    rot: chairRot,
    size: [chairW, chairH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: flat ? 1 : 0.98,
    glow: soft ? 0.3 : 0,
    p: chairP,
    close: flatClose,
  });

  // ---- 5. Faint creeping rug dust puffs (`rugDust`): soft puffs kicked up behind the sliding wooden legs as
  // the armchair creeps across the rug.
  if (dustRate >= 0.5) {
    const themePuff = pixel ? 0.54 : soft ? 1.42 : 0.78;
    const pScale = (0.85 * chairScale / Math.sqrt(chunk)) * themePuff * Math.sqrt(k);
    const puffOver = flat
      ? keys([0, 0.35], [0.22, 1.04], [0.68, 0.86], [0.76, 0.45], [0.78, 0])
      : keys([0, 0.3], [0.22, 1.15], [0.7, 1.04], [1, 0.25]);
    const puffAlpha = flat ? fade(0, 0) : keys([0, 0], [0.16, 0.78], [0.64, 0.68], [1, 0]);

    fx.sprites({
      name: 'rugDust',
      sprite: 'puff',
      rate: dustRate * n,
      life: [0.55, 0.88],
      from: { shape: 'box', w: rugW * 1.12, h: 0.26 * rugScale * k, at: [-0.08 * k, rugY + 0.1 * k] },
      dir: slope + Math.PI,
      spread: 0.95,
      speed: calm ? [0.24, 0.54] : [0.46, 1.02],
      drag: 1.9,
      gravity: calm ? -0.35 : -0.75,
      wobble: calm ? undefined : { amp: 0.05, freq: 1.7 },
      size: [0.17 * pScale, 0.28 * pScale],
      sizeOver: puffOver,
      rot: pixel ? 0 : [0, TAU],
      spin: calm || pixel ? 0 : [-1.0, 1.0],
      alpha: flat ? 1 : 0.82,
      alphaOver: puffAlpha,
      color: flat ? 'secondary' : ['primary', 'secondary', 'secondary'],
      glow: soft ? 0.32 : 0,
      close: shrinkOut,
    });
  }

  // ---- 6. Sliding loose parlour trinkets & grit (`slopeTrinkets`): tiny tumbling buttons, marbles and dust flecks
  // rolling downhill along the tilted floor under real downward gravity (so `gravity: 0` floats them -> forces-kept).
  const trinketHot = hotFor('slopeTrinkets', 'accent');
  const trinketSize: readonly [number, number] = pixel ? [0.048, 0.074] : flat ? [0.054, 0.086] : [0.064, 0.102];
  const trinketOver = flat
    ? keys([0, 0.45], [0.2, 1], [0.72, 0.74], [0.76, 0])
    : bump(0.24);

  fx.sprites({
    name: 'slopeTrinkets',
    sprite: 'shard',
    rate: trinketRate * n,
    life: [0.48, 0.76],
    from: { shape: 'box', w: rugW * 1.15, h: 0.45 * rugScale * k, at: [-0.28 * k, 0.16 * k] },
    dir: slope,
    spread: 0.42,
    speed: calm ? [0.45, 0.95] : [0.85, 1.75],
    drag: 0.9,
    gravity: calm ? 2.1 : 4.2,
    rot: pixel ? 0 : [0, TAU],
    spin: calm || pixel ? 0 : [-6.0, 6.0],
    size: trinketSize,
    sizeOver: trinketOver,
    alphaOver: flat ? fade(0, 0) : fade(0.12, 0.3),
    color: flat ? 'accent' : [trinketHot, 'accent', 'primary'],
    glow: soft ? 0.76 : 0,
    close: shrinkOut,
  });

  // ---- 7. Dizzy hex-slope sparkles (`hexMotes`): slanted curse glints drifting downhill across the crooked parlour.
  if (hexGlints >= 0.5) {
    const hexHot = hotFor('hexMotes', 'accent');
    const hexSize: readonly [number, number] = pixel ? [0.048, 0.072] : flat ? [0.056, 0.088] : [0.068, 0.112];
    const hexOver = flat
      ? keys([0, 0.38], [0.24, 1], [0.72, 0.68], [0.76, 0])
      : bump(0.26);

    fx.sprites({
      name: 'hexMotes',
      sprite: 'flare',
      rate: hexGlints * n,
      life: [0.48, 0.78],
      from: { shape: 'box', w: rugW * 1.4, h: 0.85 * rugScale * k, at: [0, 0.1 * k] },
      dir: slope,
      spread: 0.55,
      speed: calm ? [0.3, 0.65] : [0.55, 1.2],
      drag: 1.5,
      gravity: calm ? 1.0 : 2.1,
      rot: pixel ? 0 : [0, TAU],
      spin: calm || pixel ? 0 : [-2.5, 2.5],
      size: hexSize,
      sizeOver: hexOver,
      alphaOver: flat ? fade(0, 0) : fade(0.14, 0.35),
      color: flat ? 'accent' : [hexHot, 'accent', 'primary'],
      glow: soft ? 0.88 : 0,
      close: shrinkOut,
    });
  }

  // ---- 8. Crooked parlour slope light & creaking floor audio cues.
  fx.light({
    name: 'parlourLight',
    at: GROW,
    pos: [0, 0.12 * k],
    color: 'primary',
    intensity: (u) => {
      const sway = 0.5 - 0.5 * Math.cos(u * TAU * cycles);
      return (calm ? 0.42 : 0.56) + (calm ? 0.18 : 0.38) * sway;
    },
    radius: (2.2 + 0.7 * rugScale) * k,
  });

  fx.sound('sweep', { at: 0, pitch: 0.76, volume: 0.42 });

  // ---- 9. Clean stop/release floor-level snap (`when: 'stop'`): a brief puff of settling dust & trinket scatter
  // as the cursed floor levels out and closes cleanly before RELEASE finishes.
  const stopShrink = keys([0, 1], [0.65, 0.85], [1, 0]);
  fx.sprites({
    name: 'slopeTrinkets',
    when: 'stop',
    sprite: 'shard',
    count: Math.max(5, Math.round(trinketRate * 0.35)) * n,
    emit: 0.08,
    life: [0.2, 0.28],
    from: { shape: 'box', w: rugW * 1.1, h: 0.22 * k, at: [0, rugY + 0.16 * k] },
    dir: Math.PI * 0.5,
    spread: 1.4,
    speed: calm ? [0.4, 0.9] : [0.8, 1.7],
    drag: 2.0,
    gravity: 4.5,
    size: trinketSize,
    sizeOver: stopShrink,
    alphaOver: flat ? fade(0, 0) : fade(0.05, 0.35),
    color: flat ? 'accent' : [trinketHot, 'accent', 'primary'],
    glow: soft ? 0.76 : 0,
  });
  fx.sound('pop', { when: 'stop', at: 0.02, pitch: 0.92, volume: 0.44 });
}

export default defineEffect({
  id: 'debuff.tilting-floor-slope-hex',
  title: 'Tilting Floor Slope Hex',
  category: 'debuff',
  kind: 'jolt',
  objects: ['slopedFloor', 'tipsyChair'],
  use: 'A cursed parlour floor slants steeply while a plush armchair creeps in a slow curve across the rug, leaving faint dust trails and stretching its shadow along the wall. Place under the cursed target and stop when the hex lifts.',
  find: {
    en: [
      'tilting floor',
      'slope hex',
      'tipsy armchair',
      'crooked room',
      'sliding furniture',
      'gravity tilt',
      'slanted parlour',
      'floor curse',
      'dizzy slope',
      'stretched shadow',
    ],
    zh: ['倾斜地板诅咒', '斜坡魔咒', '歪斜客厅', '滑行扶手椅', '拉长影子', '失衡诅咒'],
  },
  events: ['debuff.confuse', 'debuff.slow', 'debuff.curse'],
  timing: 'sustained',
  duration: PERIOD,
  attack: GROW,
  release: RELEASE,
  extent: 1.65,
  center: [0.02, 0.0],
  // At max rugScale 1.55, chairScale 1.45, shadowStretch 1.85, tiltAngle 0.62, all layers stay comfortably inside 2.65.
  extentMax: 2.65,
  elemental: true,
  params: {
    slideSpeed: {
      default: 1,
      min: 1,
      max: 3,
      about: 'Curved slide cycles the plush armchair creeps across the rug per loop period; rounded to a whole number so the loop stays seamless.',
    },
    tiltAngle: {
      default: 0.32,
      min: 0.08,
      max: 0.62,
      about: 'Slant angle of the cursed parlour floorboards, rug and leaning armchair, in radians.',
    },
    chairScale: {
      default: 1,
      min: 0.62,
      max: 1.45,
      about: 'Overall size of the creeping plush parlour armchair and its stretched wall shadow.',
    },
    rugScale: {
      default: 1.1,
      min: 0.7,
      max: 1.55,
      about: 'Width and depth of the slanted parlour rug and downhill hex slope chevrons, in units.',
    },
    shadowStretch: {
      default: 1,
      min: 0.45,
      max: 1.85,
      about: 'How far the crooked armchair shadow elongates along the slanted wall as the slope steepens.',
    },
    dustRate: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Faint rug dust puffs stirred behind the creeping chair legs per second; 0 for none.',
    },
    trinketRate: {
      default: 14,
      min: 2,
      max: 34,
      about: 'Small loose parlour beads and dust flecks tumbling down the tilted floor per second.',
    },
    hexGlints: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Dizzy hex-slope sparkles drifting diagonally down the crooked floor per second; 0 for none.',
    },
  },
  variants: {
    crimsonParlour: {
      about: 'A steeply slanted Victorian parlour: velvet crimson armchair, gilded rug chevrons and long dramatic shadows.',
      colors: ['#d93b5b', '#4d1f3a', '#ffd470'],
      params: { tiltAngle: 0.48, shadowStretch: 1.55, dustRate: 20, trinketRate: 22 },
    },
    emeraldGravityHex: {
      about: 'An eerie arcane slant-curse: glowing jade slope arrows, rapid double-arc slide and bright dizzy hex stars.',
      colors: ['#34e095', '#1d474f', '#d4ff70'],
      speed: 1.2,
      params: { slideSpeed: 2, tiltAngle: 0.42, hexGlints: 22, dustRate: 0 },
      parts: { rugDust: { off: true } },
    },
    galleonCabin: {
      about: 'A rolling ship-cabin pitch in midnight indigo: slow heavy sway, oversized chair and tumbling loose trinkets.',
      colors: ['#5a9eff', '#263459', '#9ef0ff'],
      speed: 0.8,
      params: { tiltAngle: 0.56, chairScale: 1.3, rugScale: 1.35, trinketRate: 30, hexGlints: 0 },
      parts: { hexMotes: { off: true } },
    },
    subtleCreak: {
      about: 'A barely crooked floorboards hex: gentle tilt, compact rug and faint quiet dust creeping slowly across.',
      colors: ['#c4925e', '#4d3926', '#ffe4b5'],
      params: { tiltAngle: 0.14, chairScale: 0.78, rugScale: 0.82, shadowStretch: 0.6, dustRate: 8, trinketRate: 6 },
    },
    stretchingShadowTilt: {
      about: 'A lone elongated shadow slowly tilting and stretching across the surface with no furniture or hex clutter.',
      colors: ['#6b5e8a', '#241e36', '#c2b6de'],
      speed: 0.45,
      glow: 0.35,
      params: { tiltAngle: 0.56, chairScale: 1.4, rugScale: 0.85, shadowStretch: 1.85, dustRate: 0, trinketRate: 2, hexGlints: 0 },
      parts: {
        slopedFloor: { off: true },
        tipsyChair: { off: true },
        legTrails: { off: true },
        rugDust: { off: true },
        slopeTrinkets: { off: true },
        hexMotes: { off: true },
        parlourLight: { off: true },
        wallShadow: { offset: [0.58, -0.36], stretch: [1.46, 0.72] },
      },
    },
    drowsyRoomTilt: {
      about: 'A sleepy bedtime room perspective gently tilting in twilight lavender and warm moonlight without curse sparkles.',
      colors: ['#8a7ec4', '#2e2747', '#f2dcb6'],
      speed: 0.48,
      glow: 0.5,
      params: { tiltAngle: 0.24, chairScale: 1.12, rugScale: 1.38, shadowStretch: 1.25, dustRate: 14, trinketRate: 2, hexGlints: 0 },
      parts: {
        slopedFloor: { colors: ['#6c639c', '#2b2542', '#b5abd4'] },
        legTrails: { off: true },
        slopeTrinkets: { off: true },
        hexMotes: { off: true },
      },
    },
  },
  source: 'tilting-floor-slope-hex/tipsy-armchair-slow-arc',
  build(fx) {
    buildHex(fx, false);
  },
  reduced(fx) {
    buildHex(fx, true);
  },
});
