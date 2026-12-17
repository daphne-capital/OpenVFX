import { clamp01, defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { driftingCrackMist, frostCrackCrust, frostCrackSeam } from '../../shapes/frost-crack-mist.ts';

type Param =
  | 'crackLength'
  | 'crackGap'
  | 'crust'
  | 'mistHeight'
  | 'mistDrift'
  | 'mistCount'
  | 'flakes'
  | 'flakeSize';

const DURATION = 2.6;
const UP = Math.PI / 2;

function buildCrackMist(fx: Fx<Param>, calm: boolean): void {
  const { crackLength, crackGap, crust, mistHeight, mistDrift, mistCount, flakes, flakeSize } = fx.p;
  const n = fx.intensity;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const own = (part: string): boolean => fx.recoloured(part, true);

  const crackW = crackLength * 1.12;
  const crackH = 1.15 + 0.56 * crust;
  const crackAspect = crackW / crackH;
  const gapUv = (crackGap * k) / crackH;

  // Fast jagged split from centre outward, steady hold while mist drifts, clean close before end.
  const crackOpen = (u: number): number => {
    if (u >= 0.96) return 0;
    const openIn = ease.outCubic(clamp01(u / 0.15));
    const closeOut = 1 - ease.inCubic(clamp01((u - 0.76) / 0.19));
    return openIn * closeOut;
  };
  const crustSize: readonly [(u: number) => number, (u: number) => number] = [
    (u) => (u >= 0.97 ? 0 : crackW),
    (u) => (u >= 0.97 ? 0 : crackH),
  ];
  const seamSize: readonly [(u: number) => number, (u: number) => number] = [
    (u) => (u >= 0.97 ? 0 : crackW),
    (u) => (u >= 0.97 ? 0 : crackH),
  ];

  // 1. Fractured frosted rock/ice crust plates bordering the jagged crack.
  fx.shape(frostCrackCrust, {
    name: 'crust',
    space: 'ground',
    at: 0,
    dur: 2.38,
    size: crustSize,
    color: own('crust') ? 'primary' : 'secondary',
    color2: own('crust') ? 'secondary' : 'primary',
    color3: 'accent',
    glow: 0,
    alpha: flat ? 1 : keys([0, 0], [0.08, 1], [0.78, 0.96], [0.96, 0], [1, 0]),
    p: {
      open: crackOpen,
      gap: gapUv,
      crust,
      aspect: crackAspect,
    },
  });

  // 2. Open jagged fissure interior revealing the cold luminescence or bright under-layer.
  fx.shape(frostCrackSeam, {
    name: 'seam',
    space: 'ground',
    at: 0,
    dur: 2.36,
    size: seamSize,
    color: own('seam') ? 'primary' : 'accent',
    color2: 'secondary',
    color3: own('seam') ? 'accent' : 'core',
    glow: soft ? 0.65 : 0,
    alpha: flat ? 1 : keys([0, 0], [0.06, 1], [0.76, 0.95], [0.96, 0], [1, 0]),
    p: {
      open: crackOpen,
      gap: gapUv,
      aspect: crackAspect,
      pulse: (u) => (calm ? 0.35 : 0.4 + 0.55 * ease.outCubic(1 - clamp01(u / 0.28))),
    },
  });

  fx.light({
    name: 'seam',
    at: 0.02,
    dur: 2.15,
    pos: [0, 0.15],
    color: own('seam') ? 'primary' : 'accent',
    intensity: keys([0, 0], [0.12, 0.72], [0.75, 0.48], [1, 0]),
    radius: crackLength * 1.45,
  });

  // 3. Hero drifting cold frost mist curling out of the crack and sliding sideways along it.
  const mistW = crackLength * 1.2;
  const mistH = mistHeight * 1.38;
  const mistPos: Vec2 = [0.22 * mistDrift, mistH * 0.62];
  const mistSize: readonly [(u: number) => number, (u: number) => number] = [
    (u) => (u >= 0.97 ? 0 : mistW),
    (u) => (u >= 0.97 ? 0 : mistH),
  ];

  fx.shape(driftingCrackMist, {
    name: 'mist',
    at: 0.12,
    dur: 2.3,
    pos: mistPos,
    size: mistSize,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.32 : 0,
    alpha: flat ? 1 : keys([0, 0], [0.14, 0.9], [0.72, 0.82], [0.96, 0], [1, 0]),
    p: {
      drift: (u) => u * (calm ? 0.18 : 1.25) * mistDrift,
      open: keys([0, 0], [0.16, 1], [0.72, 1], [0.96, 0], [1, 0]),
      density: keys([0, 0], [0.2, 1], [0.68, 0.9], [0.95, 0], [1, 0]),
      aspect: mistW / mistH,
      baseY: -0.62,
    },
  });

  // 4. Billowing cold frost mist puffs emerging along the crack and drifting sideways with gentle buoyancy.
  const lineHalf = crackLength * 0.74;
  const driftSpeed = (calm ? 0.2 : 1) * mistDrift;
  fx.sprites({
    name: 'puffs',
    sprite: 'puff',
    at: 0.14,
    emit: 1.28,
    count: mistCount * n,
    life: [0.68, 1.1],
    from: { shape: 'line', from: [-lineHalf, 0], to: [lineHalf, 0] },
    dir: 0.4,
    spread: 0.64,
    speed: [0.65 * driftSpeed, 1.48 * driftSpeed],
    gravity: (calm ? -0.35 : -1.05) * mistHeight,
    drag: 0.98,
    size: [0.21 * k, 0.41 * k],
    sizeOver: keys([0, 0.24], [0.28, 1], [0.72, 0.88], [1, 0]),
    alphaOver: flat ? undefined : keys([0, 0], [0.22, 0.56], [0.68, 0.4], [1, 0]),
    rot: [0, TAU],
    spin: calm ? [-0.25, 0.25] : [-1.4, 1.4],
    color: ['accent', 'primary', 'secondary'],
    glow: soft ? 0.24 : 0,
  });

  // 5. Crisp angular frost flakes and ice chips peeling off the cracking edges and fluttering under gravity.
  const flakeColor: Role[] = own('flakes') ? ['primary', 'accent', 'secondary'] : ['core', 'primary', 'accent'];
  fx.sprites({
    name: 'flakes',
    sprite: 'shard',
    at: 0.04,
    emit: 0.78,
    count: flakes * n,
    life: [0.58, 1.05],
    from: { shape: 'line', from: [-crackLength * 0.78, 0], to: [crackLength * 0.78, 0] },
    dir: UP,
    spread: 1.15,
    speed: calm ? [0.6, 1.2] : [2.1, 3.9],
    gravity: 3.6,
    drag: 1.15,
    size: [0.115 * flakeSize * k, 0.22 * flakeSize * k],
    aspect: [1.2, 2.05],
    sizeOver: keys([0, 0.68], [0.16, 1], [0.76, 0.88], [1, 0]),
    rot: [0, TAU],
    spin: calm ? [-1.2, 1.2] : [-7.5, 7.5],
    color: flakeColor,
    glow: soft ? 0.54 : 0,
  });

  // 6. Sharp icy crystal glints catching light along the frosted fracture rim.
  const glintColor: Role[] = own('glints') ? ['primary', 'accent'] : ['core', 'accent', 'primary'];
  fx.sprites({
    name: 'glints',
    sprite: 'flare',
    at: 0.16,
    emit: 1.45,
    count: Math.round((9 + flakes * 0.45) * n),
    life: [0.3, 0.56],
    from: { shape: 'line', from: [-crackLength * 0.81, 0], to: [crackLength * 0.81, 0] },
    dir: UP,
    spread: 1.2,
    speed: [0.06, 0.22],
    gravity: -0.15,
    size: [0.09 * flakeSize * k, 0.17 * flakeSize * k],
    sizeOver: keys([0, 0], [0.35, 1], [0.75, 0.6], [1, 0]),
    rot: [0, TAU],
    color: glintColor,
    glow: soft ? 0.92 : 0,
  });

  if (!calm) {
    fx.feel({ shake: 0.18 * fx.intensity, at: 0.02 });
  }
  fx.sound('hit', { at: 0.02, volume: 0.45, pitch: 0.78 });
  fx.sound('rise', { at: 0.16, volume: 0.34, pitch: 0.88 });
  fx.sound('sparkle', { at: 0.26, volume: 0.4, pitch: 1.15 });
}

export default defineEffect({
  id: 'ice.frost-crack-mist',
  title: 'Frost crack mist',
  category: 'ice',
  kind: 'vapour',
  objects: [],
  elemental: true,
  use: 'Place along a frozen floor, ice shelf or cracked stone where cold frost mist drifts out of a splitting fracture.',
  find: {
    en: [
      'drifting frost mist in crack',
      'frost crack mist',
      'cold mist from ice fissure',
      'cracking frost flakes on rock',
      'cracking frost revealing bright dye',
      'frozen crevice vapour',
    ],
    zh: ['裂缝中飘散的寒霜雾气', '冰裂寒雾', '岩石霜片开裂', '霜裂露出亮色染料'],
  },
  events: ['break.stone', 'break.glass', 'spell.cast'],
  timing: 'once',
  duration: DURATION,
  extent: 2.8,
  extentMax: 4.4,
  center: [0.3, 0.55],
  params: {
    crackLength: { default: 1.9, min: 1.1, max: 2.6, about: 'Half-length of the jagged frost crack across the surface, in units.' },
    crackGap: { default: 0.22, min: 0.1, max: 0.44, about: 'How wide the fracture opens to expose the glowing crevice beneath.' },
    crust: { default: 0.48, min: 0.2, max: 1.0, about: 'Breadth and slab texture of the frosted rock crust bordering the crack.' },
    mistHeight: { default: 1.05, min: 0.55, max: 1.65, about: 'How far the drifting frost mist rises and swells above the fissure.' },
    mistDrift: { default: 1.1, min: 0.35, max: 2.0, about: 'How fast and far the cold frost mist drifts sideways along the crack.' },
    mistCount: { default: 22, min: 6, max: 46, about: 'Number of billowing frost mist puffs drifting out of the split.' },
    flakes: { default: 18, min: 6, max: 42, about: 'Number of frost flakes and ice chips breaking off the cracking edges.' },
    flakeSize: { default: 1.0, min: 0.6, max: 1.75, about: 'Size scale of the cracking frost flakes and rime chips.' },
  },
  variants: {
    rockFlakes: {
      about: 'Crisp frost flakes crack and tumble off fractured dark rock with minimal mist.',
      colors: ['#d4eeff', '#566270', '#84c9ff', '#ffffff'],
      params: {
        crackLength: 2.0,
        crackGap: 0.24,
        crust: 0.98,
        mistHeight: 0.58,
        mistDrift: 0.45,
        mistCount: 6,
        flakes: 40,
        flakeSize: 1.65,
      },
      parts: { mist: { off: true } },
    },
    brightDye: {
      about: 'A pale frosted crust cracks wide open and sheds flakes to reveal vivid bright dye underneath.',
      colors: ['#d8f3ff', '#4c7ea8', '#ff2498', '#fff25c'],
      params: {
        crackLength: 2.15,
        crackGap: 0.42,
        crust: 0.92,
        mistHeight: 0.65,
        mistDrift: 0.55,
        mistCount: 8,
        flakes: 30,
        flakeSize: 1.35,
      },
      parts: { mist: { off: true }, puffs: { opacity: 0.42 } },
    },
    glacierDrift: {
      about: 'Heavy arctic mist billows high and drifts slowly across a long deep glacier fissure.',
      colors: ['#7be0ff', '#1b4785', '#ccf8ff', '#ffffff'],
      params: {
        crackLength: 2.5,
        crackGap: 0.26,
        crust: 0.32,
        mistHeight: 1.55,
        mistDrift: 1.85,
        mistCount: 42,
        flakes: 10,
        flakeSize: 0.8,
      },
      speed: 0.78,
    },
    toxicSeep: {
      about: 'Acidic green vapour seeps rapidly from a narrow dark fracture with sputtering shards.',
      colors: ['#7eff59', '#244d32', '#dcff47', '#f5ffd4'],
      params: {
        crackLength: 1.65,
        crackGap: 0.16,
        crust: 0.42,
        mistHeight: 1.25,
        mistDrift: 1.5,
        mistCount: 30,
        flakes: 22,
        flakeSize: 0.85,
      },
      speed: 1.15,
    },
  },
  build: (fx) => buildCrackMist(fx, false),
  reduced: (fx) => buildCrackMist(fx, true),
});
