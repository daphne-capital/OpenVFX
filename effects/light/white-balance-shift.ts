import { bump, defineEffect, ease, fade, keys, lerp, pulse, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { lampWashCone, tableHearthPool } from '../../shapes/light-white-balance-shift.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param =
  | 'amberGain'
  | 'washSpread'
  | 'hearthGlow'
  | 'lampHeight'
  | 'dimDepth'
  | 'shiftSpeed'
  | 'tableRings'
  | 'motes';

/** Two-second breath: exact whole frames at both 15 fps (toon) and 12 fps (pixel) so loops never stutter. */
const PERIOD = 2;
/** Opening warm-up duration in seconds; standing looping layers take over seamlessly here. */
const OPEN = 0.35;
/** Calm cool-down release after stop(). */
const RELEASE = 0.55;

/** Flat-theme shrink curve over release (0 at stop, 1 at end), cutting cleanly so no tiny ink crumbs linger. */
function flatClose(finish = 0.65): (e: number) => number {
  return (e) => {
    const k = Math.max(0, 1 - ease.in(Math.min(1, e / finish)));
    return k < 0.4 ? 0 : k;
  };
}

/** Shared builder for full and reduced motion (`calm`: holds cycles still, removes wobble, keeps gentle light). */
function make(fx: Fx<Param>, calm: boolean): void {
  const { amberGain, washSpread, hearthGlow, lampHeight, dimDepth, motes } = fx.p;
  const cycles = calm ? 0 : Math.round(fx.p.shiftSpeed);
  const rings = Math.round(fx.p.tableRings);
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const onLight = fx.look.backdrop === 'light';
  const basePhase = fx.rand.next();

  const H = lampHeight * k;
  const W = washSpread * k;
  const breathe = pulse(1);
  const flatEnd = flatClose(0.65);

  const shapeClose = flat
    ? { size: flatEnd }
    : { size: keys([0, 1], [0.74, 0.84]), alpha: keys([0, 1], [0.45, 0.36], [0.74, 0]) };
  const ribbonClose = flat
    ? { size: flatEnd, alpha: (e: number): number => (flatEnd(e) > 0 ? 1 : 0) }
    : { size: keys([0, 1], [0.7, 0.78]), alpha: keys([0, 1], [0.4, 0.32], [0.7, 0]) };

  // Over a light backdrop or when a single part is recoloured on its own, avoid near-white/ink-dark `core`.
  const hotFor = (part: string, fallback: Role): Role =>
    fx.recoloured(part, true) || onLight ? fallback : 'core';

  const tableY = -0.52 * H;
  const coneW = W * 1.18;
  const coneH = H * 1.04;
  const coneY = tableY + 0.56 * coneH;
  // Tuck the glowing tungsten filament cleanly inside the apex of the light cone (uv.y ≈ +0.42).
  const lampY = coneY + 0.42 * coneH;
  const openGrow = (u: number): number => 0.35 + 0.65 * ease.outCubic(u);
  const openAlpha = (u: number): number => (u < 1 ? (flat ? 1 : 0.22 + 0.78 * ease.out(u)) : 0);

  // ---- 1. Table-top hearth pool (`tablePool`): generous oval honey wash clinging to the wooden table & white
  // plates, spilling well beyond the lamp cone to warm the surrounding space.
  const poolW = W * 1.48;
  const poolH = W * 0.62;
  const poolPos: readonly [number, number] = [0, tableY];
  const poolParams = {
    gain: amberGain,
    rings,
    glow: hearthGlow,
    dim: dimDepth,
    cycles,
    solid: flat ? 1 : 0,
    phase: (basePhase + 0.25) % 1,
  };
  fx.shape(tableHearthPool, {
    name: 'tablePool',
    loop: false,
    dur: OPEN,
    space: 'ground',
    pos: poolPos,
    size: [(u) => poolW * openGrow(u), (u) => poolH * openGrow(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: openAlpha,
    glow: soft ? 0.58 : 0,
    p: { ...poolParams, cycles: 0 },
  });
  fx.shape(tableHearthPool, {
    name: 'tablePool',
    at: OPEN,
    space: 'ground',
    pos: poolPos,
    size: [poolW, poolH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: 1,
    glow: soft ? 0.58 : 0,
    p: poolParams,
    close: shapeClose,
  });

  // ---- 2. Hanging tungsten lamp wash cone (`lampWash`): thick warm wash pouring down from the low lamp and
  // flaring outward onto the table as the bulb softly dims each cycle.
  const conePos: readonly [number, number] = [0, coneY];
  const coneParams = {
    gain: amberGain,
    spread: washSpread / 1.3,
    glow: hearthGlow,
    dim: dimDepth,
    cycles,
    solid: flat ? 1 : 0,
    phase: basePhase,
  };
  fx.shape(lampWashCone, {
    name: 'lampWash',
    loop: false,
    dur: OPEN,
    pos: conePos,
    size: [(u) => coneW * openGrow(u), (u) => coneH * openGrow(u)],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: openAlpha,
    glow: soft ? 0.64 : 0,
    p: { ...coneParams, cycles: 0 },
  });
  fx.shape(lampWashCone, {
    name: 'lampWash',
    at: OPEN,
    pos: conePos,
    size: [coneW, coneH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: 1,
    glow: soft ? 0.64 : 0,
    p: coneParams,
    close: shapeClose,
  });

  // ---- 3. Tungsten lamp filament & hearth halo (`filament`): nestled inside the apex of the cone, dimming gently
  // while the outer honey wash spreads wider across the room.
  const filHot = hotFor('filament', 'accent');
  const bulbR = (0.17 + 0.08 * hearthGlow) * k;
  const bulbSize = (u: number): number => bulbR * (1 - 0.16 * Math.min(dimDepth, 1.5) * breathe(u));

  // Opening warm-up filament + spreading halo ring.
  fx.shape(disc, {
    name: 'filament',
    loop: false,
    dur: OPEN,
    pos: [0, lampY],
    size: (u) => bulbR * (0.32 + 0.68 * ease.outBack(u)),
    color: 'accent',
    color2: filHot,
    alpha: openAlpha,
    glow: soft ? 0.95 : 0,
    p: { radius: 0.72, bloom: soft ? 0.9 : 0 },
  });
  if (flat) {
    fx.shape(solidRing, {
      name: 'filament',
      loop: false,
      dur: 0.34,
      pos: [0, lampY],
      size: (0.45 + 0.2 * hearthGlow) * k,
      color: 'accent',
      color2: filHot,
      glow: 0,
      p: { radius: ramp(0.25, 0.9, ease.outCubic), width: ramp(0.18, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'filament',
      loop: false,
      dur: 0.36,
      pos: [0, lampY],
      size: (0.55 + 0.25 * hearthGlow) * k,
      color: 'accent',
      color2: filHot,
      alpha: keys([0, 0], [0.2, 0.75], [1, 0]),
      glow: 0.85,
      p: { radius: ramp(0.22, 0.92, ease.outCubic), width: ramp(0.14, 0.03, ease.out) },
    });
  }

  // Standing tungsten bulb & soft hearth glow halo.
  if (soft) {
    fx.shape(glow, {
      name: 'filament',
      at: OPEN,
      pos: [0, lampY - 0.04 * H],
      size: (0.62 + 0.38 * hearthGlow) * k,
      color: 'primary',
      color2: filHot,
      alpha: (u) => (0.44 + 0.16 * Math.min(hearthGlow, 1.6)) * (1 - 0.18 * Math.min(dimDepth, 1.5) * breathe(u)),
      glow: 0.95,
      p: { power: 1.7 },
      close: shapeClose,
    });
  }
  fx.shape(disc, {
    name: 'filament',
    at: OPEN,
    pos: [0, lampY],
    size: bulbSize,
    color: 'accent',
    color2: filHot,
    alpha: 1,
    glow: soft ? 0.95 : 0,
    p: { radius: 0.72, bloom: soft ? 0.9 : 0 },
    close: shapeClose,
  });

  // ---- 4. Wall-warming wash arcs (`wallRibbons`): soft wide light curtains fanning gracefully outward from the lamp
  // cone toward the left and right walls, expanding visibly as the lamp dims.
  const ribW = (flat ? 0.085 : 0.19) * (0.74 + 0.26 * amberGain) * k;
  const ribColor: Role | readonly Role[] = flat ? 'accent' : ['accent', 'primary', 'secondary'];
  const ribAlpha = flat ? 1 : (u: number) => 0.28 + 0.18 * Math.min(amberGain, 1.6) * (0.55 + 0.45 * breathe(u));
  const ribWidth = (u: number): number => ribW * (0.82 + 0.24 * dimDepth * breathe(u));
  const ribOpenWidth = (u: number): number => (u < 1 ? ribW * 0.82 * ease.out(u) : 0);

  for (const side of [-1, 1] as const) {
    const wallPath = (standing: boolean) => (s: number, u: number): [number, number] => {
      const ph = standing ? u * 6.2831853 * cycles + basePhase * 6.2831853 : basePhase * 6.2831853;
      const br = standing ? breathe(u) : 0;
      const reach = (0.26 + 0.72 * Math.pow(s, 0.78)) * W * (1 + 0.13 * dimDepth * br);
      const sway = (calm ? 0 : 0.03) * Math.sin(s * Math.PI * 2.2 - ph) * s;
      const y = lerp(lampY - 0.06 * H, tableY + 0.06 * H, Math.pow(s, 0.95));
      return [side * (reach + sway), y];
    };
    fx.ribbon({
      name: 'wallRibbons',
      loop: false,
      dur: OPEN,
      path: wallPath(false),
      width: ribOpenWidth,
      taper: (s) => Math.sin(s * Math.PI),
      color: ribColor,
      alpha: flat ? 1 : (u) => (u < 1 ? 0.28 * ease.out(u) : 0),
      glow: soft ? 0.52 : 0,
      segments: 20,
    });
    fx.ribbon({
      name: 'wallRibbons',
      at: OPEN,
      path: wallPath(true),
      width: ribWidth,
      taper: (s) => Math.sin(s * Math.PI),
      color: ribColor,
      alpha: ribAlpha,
      glow: soft ? 0.52 : 0,
      segments: 20,
      close: ribbonClose,
    });
  }

  // ---- 5. Warm rising kitchen motes (`kitchenMotes`): golden dust motes drifting upward on the lamp's warm air
  // (negative buoyant gravity, so `gravity: 0` stops their rise -> passes forces-kept). Longest life = 1 s divides PERIOD.
  if (motes >= 1) {
    const moteHot = hotFor('kitchenMotes', 'accent');
    const moteColor: Role | readonly Role[] = flat ? 'accent' : [moteHot, 'accent', 'primary'];
    const moteSize: readonly [number, number] = pixel ? [0.045, 0.072] : flat ? [0.052, 0.085] : [0.07, 0.12];
    const moteSizeOver = flat
      ? keys([0, 0.45], [0.2, 1], [0.74, 0.88], [0.82, 0.62], [0.825, 0])
      : keys([0, 0.25], [0.2, 1], [0.78, 0.85], [1, 0.2]);
    const moteAlpha = flat ? fade(0, 0) : fade(0.16, 0.34);
    const moteClose = { size: keys([0, 1], [0.35, 0]) };

    // Opening warm-up lift of dust motes.
    fx.sprites({
      name: 'kitchenMotes',
      loop: false,
      sprite: 'mote',
      count: Math.max(2, Math.round(motes * 0.45)) * n,
      emit: 0.2,
      life: [0.55, 0.85],
      from: { shape: 'box', w: 1.5 * W, h: 0.55 * H, at: [0, tableY + 0.28 * H] },
      dir: Math.PI / 2,
      spread: 0.9,
      speed: calm ? [0.25, 0.55] : [0.45, 0.95],
      drag: 1.0,
      gravity: -1.1,
      size: moteSize,
      sizeOver: bump(0.28),
      alphaOver: moteAlpha,
      color: moteColor,
      glow: soft ? 0.92 : 0,
    });

    // Standing gentle warm updraft stream through the tungsten cone and across the table pool.
    fx.sprites({
      name: 'kitchenMotes',
      sprite: 'mote',
      rate: motes * n,
      life: [0.6, 1],
      from: { shape: 'box', w: 1.65 * W, h: 0.95 * H, at: [0, tableY + 0.46 * H] },
      dir: Math.PI / 2,
      spread: 0.85,
      speed: calm ? [0.2, 0.45] : [0.38, 0.85],
      drag: 0.9,
      gravity: -1.05,
      size: moteSize,
      sizeOver: moteSizeOver,
      alphaOver: moteAlpha,
      wobble: calm ? undefined : { amp: 0.06, freq: 0.85 },
      color: moteColor,
      glow: soft ? 0.92 : 0,
      close: moteClose,
    });

    // Gentle cool-down dispersal when the lamp switches off, finishing cleanly alongside the shrinking lamp wash.
    fx.sprites({
      name: 'kitchenMotes',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(3, Math.round(motes * 0.5)) * n,
      emit: 0.09,
      life: [0.16, 0.24],
      from: { shape: 'box', w: 1.35 * W, h: 0.7 * H, at: [0, 0] },
      dir: Math.PI / 2,
      spread: 1.1,
      speed: calm ? [0.4, 0.85] : [0.8, 1.6],
      drag: 1.2,
      gravity: -1.3,
      size: moteSize,
      sizeOver: flat ? keys([0, 0.65], [0.25, 1], [0.74, 0.66], [0.745, 0]) : keys([0, 0.4], [0.2, 1], [1, 0]),
      alphaOver: flat ? fade(0, 0) : fade(0.1, 0.4),
      color: moteColor,
      glow: soft ? 0.9 : 0,
    });
  }

  // ---- 6. Dynamic room light & quiet warm filament hum.
  const lightRadius = (2.2 + 1.1 * hearthGlow) * Math.max(0.8, W / 1.3);
  fx.light({
    name: 'hearthLight',
    loop: false,
    dur: OPEN,
    pos: [0, lampY * 0.35],
    color: 'primary',
    intensity: (u) => (u < 1 ? (0.85 + 0.35 * amberGain) * ease.out(u) : 0),
    radius: lightRadius,
  });
  fx.light({
    name: 'hearthLight',
    at: OPEN,
    pos: [0, lampY * 0.35],
    color: 'primary',
    intensity: (u) => (0.85 + 0.35 * amberGain) * (0.9 + 0.2 * dimDepth * breathe(u)),
    radius: lightRadius,
    close: { alpha: keys([0, 1], [0.7, 0]) },
  });

  fx.sound('charge', { loop: true, volume: 0.24, pitch: 0.54 });
  fx.sound('whoosh', { when: 'stop', volume: 0.32, pitch: 0.76 });
}

export default defineEffect({
  id: 'light.white-balance-shift',
  title: 'White Balance Shift',
  category: 'light',
  kind: 'wash',
  objects: [],
  use: 'A low hanging tungsten lamp fills a room with a rich colour-temperature wash that clings to the table and spreads outward to warm the walls as the bulb dims. Place over a table or hearth, and stop it when the lamp switches off.',
  find: {
    en: [
      'white balance shift',
      'tungsten lamp',
      'amber wash',
      'hearth glow',
      'colour temperature',
      'warm light',
      'honey light',
      'lamp cone',
      'table light',
      'daylight shift',
    ],
    zh: ['白平衡偏移', '钨丝灯暖光', '琥珀光晕', '色温变化', '壁炉暖光', '餐桌灯光'],
  },
  events: ['ambient.fireflies', 'ambient.dust', 'fire.burn'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  extent: 2.3,
  center: [0, 0.02],
  // At washSpread 2.1, lampHeight 2.0, hearthGlow 1.85, all quads and rising motes stay inside 3.9 units of center.
  extentMax: 3.9,
  elemental: true,
  params: {
    amberGain: {
      default: 1,
      min: 0.35,
      max: 1.85,
      about: 'Richness and depth of the colour-temperature wash clinging to the table and spreading across the walls.',
    },
    washSpread: {
      default: 1.3,
      min: 0.65,
      max: 2.1,
      about: 'How wide the warm lamp wash spreads across the table and surrounding walls, in units.',
    },
    hearthGlow: {
      default: 1,
      min: 0.35,
      max: 1.85,
      about: 'Warmth and size of the low tungsten lamp filament halo and hearth bloom.',
    },
    lampHeight: {
      default: 1.25,
      min: 0.7,
      max: 2.0,
      about: 'Height of the hanging tungsten lamp above the table pool, in units.',
    },
    dimDepth: {
      default: 1,
      min: 0,
      max: 2,
      about: 'How deeply the tungsten filament dims while the wash spreads wider across the room each cycle; 0 holds steady.',
    },
    shiftSpeed: {
      default: 1,
      min: 0,
      max: 3,
      about: 'Warming colour-wash cycles per 2 s loop; 0 holds the wash still. Rounded to a whole number so the loop has no jump.',
    },
    tableRings: {
      default: 3,
      min: 1,
      max: 6,
      about: 'Concentric temperature-wash bands rippling across the table pool; rounded to a whole number.',
    },
    motes: {
      default: 12,
      min: 0,
      max: 30,
      about: 'Warm dust motes drifting up through the tungsten light cone per second; 0 for none.',
    },
  },
  variants: {
    tungstenHoney: {
      about: 'A thick farmhouse tungsten wash: rich amber-honey light clinging to the table with a lush hearth bloom.',
      colors: ['#ffad33', '#d95d1e', '#ffe699'],
      speed: 0.85,
      params: { amberGain: 1.55, hearthGlow: 1.5, washSpread: 1.65, dimDepth: 1.4 },
    },
    coolDaylight: {
      about: 'A crisp cool-blue daylight balance shift: clean sky-cyan wash with sharp rings and brisk dust motes.',
      colors: ['#5ec8ff', '#2d62d6', '#e3f7ff'],
      params: { amberGain: 0.85, hearthGlow: 0.8, shiftSpeed: 2, tableRings: 5, motes: 20 },
    },
    safelightRuby: {
      about: 'A darkroom ruby safelight balance: deep crimson-amber bench glow that breathes softly with no wall ribbons.',
      colors: ['#ff4747', '#9e1938', '#ffb366'],
      speed: 0.75,
      params: { amberGain: 1.4, washSpread: 1.1, lampHeight: 0.95, motes: 6 },
      parts: { wallRibbons: { off: true } },
    },
    warmToCool: {
      about: 'A warm amber flare opens into a cool blue halo around a point of light.',
      colors: ['#007bff', '#2655e6', '#ff7008', '#6cdaff'],
      speed: 0.48,
      scale: 1.45,
      glow: 1.35,
      params: { hearthGlow: 1.85, lampHeight: 0.7, dimDepth: 1.8, motes: 0 },
      parts: { wallRibbons: { off: true }, tablePool: { off: true }, lampWash: { off: true } },
    },
    waveringFloorPool: {
      about: 'A pool of warm amber lamplight widens and contracts in a soft oval on the floor.',
      colors: ['#fff0be', '#9f501c', '#eea04d'],
      speed: 0.82,
      glow: 1.15,
      params: {
        amberGain: 1.5, hearthGlow: 1.7, washSpread: 1.65, lampHeight: 0.7,
        dimDepth: 1.7, shiftSpeed: 2, tableRings: 1, motes: 0,
      },
      parts: { lampWash: { off: true }, filament: { size: 0.55 }, wallRibbons: { off: true } },
    },
    shrinkingWarmPool: {
      about: 'A round pool of golden light holds steady, then shrinks and fades when stopped.',
      colors: ['#ffb64d', '#cd611f', '#934218', '#ffb85c'],
      speed: 0.64,
      scale: 1.5,
      params: { hearthGlow: 1.85, lampHeight: 0.7, dimDepth: 0, shiftSpeed: 0, motes: 0 },
      parts: { lampWash: { off: true }, tablePool: { off: true }, wallRibbons: { off: true } },
    },
    candleToMoon: {
      about: 'A twilight transition balance: wide pale lavender-gold wash spreading lazily from a high lamp with dense floating motes.',
      colors: ['#c9a6ff', '#5362b8', '#ffe3a3'],
      params: { lampHeight: 1.8, washSpread: 1.9, dimDepth: 1.7, motes: 24 },
    },
  },
  source: 'white-balance-shift/tungsten-hearth-amber-wash',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
