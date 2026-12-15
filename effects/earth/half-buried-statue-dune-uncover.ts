import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { duneFan, statueForearm } from '../../shapes/earth-half-buried-statue-dune-uncover.ts';

type Params =
  | 'slideSpeed'
  | 'grainCount'
  | 'armAngle'
  | 'statueScale'
  | 'fanSpread'
  | 'sheetWidth'
  | 'stonePolish'
  | 'dustVeil';

const DURATION = 1.72;

/** Rotates a local point around the emerging elbow/forearm pivot by `angle` radians. */
function rotPt(x: number, y: number, angle: number): Vec2 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [x * c - y * s, x * s + y * c];
}

/** Shared builder for full and reduced-motion versions (`calm` softens grain jitter and camera feel). */
function make(fx: Fx<Params>, calm: boolean): void {
  const slideSpeed = fx.p.slideSpeed;
  const angle = fx.p.armAngle;
  const sc = fx.p.statueScale;
  const fanSp = fx.p.fanSpread;
  const shW = fx.p.sheetWidth;
  const polish = fx.p.stonePolish;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const solidFlag = flat ? 1 : 0;

  // Anchor of the carved stone forearm emerging diagonally from the buried left sand bank.
  const armPivotX = -0.06 * sc;
  const armPivotY = 0.12 * sc;
  const duneY = -0.14 * sc;
  const fanBaseY = -0.44 * sc;

  // Helper so flat/pixel themes snap cleanly to 0 on exit with zero residual specks.
  const closeScale = (u: number, closeAt: number): number => {
    if (u <= closeAt) return 1;
    const p = Math.min(1, (u - closeAt) / Math.max(0.05, 1 - closeAt));
    const s = 1 - ease.inCubic(p);
    return flat && s < 0.24 ? 0 : s;
  };

  // Normalized sand-slide progress at world time `wt` (inversely paced by `slideSpeed`).
  const slideDur = Math.max(0.45, Math.min(1.18, 0.88 / slideSpeed));
  const slideAt = 0.1;
  const slideProg = (wt: number): number => {
    if (wt <= slideAt) return 0;
    return ease.inOut(Math.min(1, (wt - slideAt) / slideDur));
  };

  // ---- 1. Organic sloping desert dune ridge burying the elbow and fanning out below the hand
  fx.shape(duneFan, {
    name: 'duneFan',
    at: 0,
    dur: 1.54,
    pos: [0.02 * sc, duneY],
    size: [
      (u) => {
        const openS = 0.55 + 0.45 * ease.outCubic(Math.min(1, u / 0.14));
        const poolGrow = 0.84 + 0.2 * slideProg(u * 1.54);
        return 1.52 * sc * fanSp * openS * poolGrow * closeScale(u, 0.79);
      },
      (u) => {
        const openS = 0.55 + 0.45 * ease.outCubic(Math.min(1, u / 0.14));
        return 1.04 * sc * openS * closeScale(u, 0.79);
      },
    ],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.24 : 0,
    alpha: flat ? 1 : keys([0, 0], [0.1, 0.96], [0.79, 0.94], [1, 0]),
    p: {
      spread: (u) => fanSp * (0.55 + 0.65 * slideProg(u * 1.54)),
      flow: (u) => (calm ? 0.2 : slideProg(u * 1.54) * 2.2),
      solid: solidFlag,
    },
  });

  // ---- 2. Carved Velkhar stone statue forearm, wrist bracer and open hand emerging at `armAngle`
  fx.shape(statueForearm, {
    name: 'stoneArm',
    at: 0,
    dur: 1.52,
    pos: (u) => {
      // Subtle settling lift as heavy sand slips off the arm
      const lift = calm ? 0 : 0.03 * sc * slideProg(u * 1.52);
      return [armPivotX, armPivotY + lift];
    },
    rot: angle,
    size: (u) => {
      const openS = 0.45 + 0.55 * ease.outCubic(Math.min(1, u / 0.12));
      return 1.46 * sc * openS * closeScale(u, 0.78);
    },
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.34 : 0,
    alpha: flat ? 1 : keys([0, 0], [0.09, 1], [0.78, 0.98], [1, 0]),
    p: {
      uncover: (u) => slideProg(u * 1.52),
      polish,
      sheet: shW,
      solid: solidFlag,
    },
  });

  // ---- 3. Cascading sand sheet curtains pouring down the forearm curve into the base fan
  const streams: readonly [number, number, number][] = [
    [-0.32, 0.0, 0.95],  // elbow lip stream
    [0.08, 0.14, 1.15],  // mid-forearm cascade
    [0.44, 0.28, 0.9],   // wrist & palm trickle
  ];
  for (let i = 0; i < streams.length; i += 1) {
    const cfg = streams[i];
    if (!cfg) {
      throw new Error('Missing stream config');
    }
    const localX = cfg[0] * sc * 1.05;
    const delayFrac = cfg[1];
    const weight = cfg[2];

    const streamAt = slideAt + delayFrac * slideDur * 0.72;
    const streamDur = Math.max(0.46, Math.min(1.12, slideDur * 0.94 + 0.2));
    const [topDx, topDy] = rotPt(localX, 0.16 * sc, angle);
    const startX = armPivotX + topDx;
    const startY = armPivotY + topDy;
    const landX = startX + (0.28 + 0.24 * fanSp) * sc * Math.cos(angle * 0.5) + (i - 1) * 0.15 * fanSp * sc;
    const landY = fanBaseY + 0.06 * sc;

    fx.ribbon({
      name: 'sandSheet',
      at: streamAt,
      dur: streamDur,
      head: (u) => ease.outCubic(Math.min(1, u / 0.36)),
      tail: (u) => (u < 0.54 ? 0 : ease.inCubic((u - 0.54) / 0.46)),
      path: (s, u): Vec2 => {
        // Flows smoothly along the arm surface then curves downward under gravity into the fan
        const sx = startX + (landX - startX) * Math.pow(s, 0.92);
        const sag = Math.sin(s * Math.PI) * 0.13 * sc;
        const ripple = calm ? 0 : Math.sin(s * 9 - u * 12 + i * 1.7) * 0.02 * sc;
        const sy = startY + (landY - startY) * Math.pow(s, 1.45) + sag + ripple;
        return [sx, sy];
      },
      width: (u) => {
        const env = keys([0, 0], [0.18, 1], [0.64, 0.84], [0.92, 0], [1, 0])(u);
        if (flat && env < 0.24) return 0;
        return (0.048 + 0.042 * shW) * weight * sc * env;
      },
      taper: (s) => 0.42 + 0.68 * Math.sin(s * Math.PI * 0.85),
      color: i === 1 ? ['primary', 'core'] : ['accent', 'primary'],
      glow: soft ? 0.52 : 0,
      alpha: flat ? 1 : keys([0, 0], [0.16, 0.9], [0.7, 0.78], [1, 0]),
    });
  }

  // ---- 4. Loose sand grains & pebbles tumbling off the curved forearm under real gravity
  if (fx.p.grainCount > 0) {
    const count = Math.max(1, Math.round(fx.p.grainCount * fx.intensity));
    const [emitDx, emitDy] = rotPt(0.1 * sc, 0.14 * sc, angle);
    const grainSizeOver = pix
      ? keys([0, 0.45], [0.2, 1], [0.74, 0.6], [1, 0])
      : keys([0, 0.42], [0.18, 1], [0.78, 0.65], [1, 0.15]);
    fx.sprites({
      name: 'grains',
      sprite: 'spark',
      at: slideAt,
      emit: Math.min(0.74, slideDur * 0.85),
      count,
      life: [0.22, 0.42],
      from: {
        shape: 'box',
        w: 0.92 * sc,
        h: 0.24 * sc,
        at: [armPivotX + emitDx, armPivotY + emitDy + 0.04 * sc],
      },
      dir: angle - 0.34,
      spread: 0.95,
      speed: [0.95 * slideSpeed * sc, 2.3 * slideSpeed * sc],
      drag: 1.5,
      gravity: 5.4,
      size: [0.048 * (0.75 + 0.25 * sc), 0.092 * (0.75 + 0.25 * sc)],
      aspect: [1.5, 2.8],
      sizeOver: grainSizeOver,
      alphaOver: pix ? undefined : fade(0.08, 0.36),
      color: ['core', 'primary', 'accent'],
      glow: soft ? 0.75 : 0,
    });
  }

  // ---- 5. Fine desert dust veil billowing softly up from the settling sand fan
  // Buoyant negative gravity so sifted silt rises gently and responds to gravity: 0 & wind.
  if (fx.p.dustVeil > 0) {
    const dustCount = Math.max(1, Math.round(fx.p.dustVeil * fx.intensity));
    const dustSizeOver = pix
      ? keys([0, 0.35], [0.24, 1], [0.7, 0.6], [1, 0])
      : keys([0, 0.35], [0.24, 1], [0.84, 0.8], [1, 0.18]);
    fx.sprites({
      name: 'dust',
      sprite: 'puff',
      at: slideAt + 0.14,
      emit: Math.min(0.62, slideDur * 0.76),
      count: dustCount,
      life: [0.32, 0.5],
      from: {
        shape: 'box',
        w: 1.1 * sc * fanSp,
        h: 0.22 * sc,
        at: [0.22 * sc, fanBaseY + 0.1 * sc],
      },
      dir: 0.55,
      spread: 1.5,
      speed: [0.46 * sc, 1.25 * sc],
      drag: 2.3,
      gravity: -1.35,
      size: [0.15 * sc, 0.28 * sc],
      sizeOver: dustSizeOver,
      alpha: soft ? 0.56 : 0.88,
      alphaOver: pix ? undefined : fade(0.16, 0.48),
      color: ['secondary', 'primary', 'accent'],
      glow: soft ? 0.26 : 0,
    });
  }

  // ---- 6. Warm desert sunlight pool, subtle avalanche feel and timed sand-slide sounds
  fx.light({
    name: 'light',
    at: 0,
    dur: 1.56,
    pos: [0.06 * sc, 0.1 * sc],
    color: 'primary',
    intensity: keys([0, 0], [0.18, 0.82 * k], [0.58, 1.05 * k], [1, 0]),
    radius: 2.2 * sc + fanSp,
  });

  if (!calm) {
    fx.feel({ at: slideAt + 0.06, shake: 0.028, zoom: 0.014 });
  }

  fx.sound('whoosh', { at: slideAt, volume: 0.52, pitch: 0.78 + 0.2 * slideSpeed });
  fx.sound('hit', { at: slideAt + 0.05, volume: 0.34, pitch: 0.62 });
  fx.sound('rise', { at: Math.min(1.05, slideAt + slideDur * 0.65), volume: 0.36, pitch: 1.24 });
}

export default defineEffect({
  id: 'earth.half-buried-statue-dune-uncover',
  title: 'Dune Uncovers Buried Statue',
  category: 'earth',
  source: 'half-buried-statue-dune-uncover/velkhar-arm-sand-slide',
  use: 'Loose desert sand cascades off an exposed carved stone statue forearm and trickles into a wind-rippled dune fan below; play it for ancient ruin reveals, desert excavations or earth wake-ups.',
  find: {
    en: [
      'buried statue',
      'dune uncover',
      'sand slide',
      'desert relic',
      'stone forearm',
      'sand avalanche',
      'ancient ruin',
      'excavation',
    ],
    zh: ['半埋雕像', '沙丘滑落', '石像手臂', '沙漠遗迹', '流沙揭露', '沙尘滑坡'],
  },
  events: ['spawn', 'break.stone', 'chest.open'],
  timing: 'once',
  duration: DURATION,
  center: [0.06, -0.08],
  extent: 2.15,
  // At statueScale 1.5, fanSpread 1.75 and slideSpeed 1.9, the dune fan, pouring sand and grains stay inside 3.9.
  extentMax: 3.9,
  elemental: true,
  params: {
    slideSpeed: {
      default: 1,
      min: 0.45,
      max: 1.9,
      about: 'Pace at which the sand sheet peels off the elbow, runs down the carved forearm and trickles into the dune.',
    },
    grainCount: {
      default: 28,
      min: 0,
      max: 60,
      about: 'Loose sand grains and tiny pebbles tumbling down off the stone forearm and wrist; 0 for none.',
    },
    armAngle: {
      default: -0.28,
      min: -0.62,
      max: 0.12,
      about: 'Tilt angle of the emerging carved stone forearm in radians; more negative values pitch the wrist steeper downward.',
    },
    statueScale: {
      default: 1,
      min: 0.6,
      max: 1.5,
      about: 'Overall size of the exposed stone statue forearm, wrist cuff and buried dune base, in units.',
    },
    fanSpread: {
      default: 1,
      min: 0.5,
      max: 1.75,
      about: 'Horizontal width of the wind-rippled alluvial sand fan pooling at the foot of the dune.',
    },
    sheetWidth: {
      default: 1,
      min: 0.35,
      max: 1.85,
      about: 'Thickness of the pouring sand curtains cascading off the forearm curve and elbow lip.',
    },
    stonePolish: {
      default: 1,
      min: 0.25,
      max: 1.9,
      about: 'Wind-polished sheen and carved wrist-bracer relief contrast revealed on the uncovered stone.',
    },
    dustVeil: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Fine desert dust puffs billowing up from the base of the settling sand fan; 0 for none.',
    },
  },
  variants: {
    dawnAvalanche: {
      about: 'A golden-hour sandstone cascade: fast sunlit sand pouring off a steeply pitched forearm with heavy grain showers and a wide fan.',
      colors: ['#ffc966', '#6b4734', '#ff7b3b', '#fff5d6'],
      params: { slideSpeed: 1.45, armAngle: -0.52, grainCount: 52, fanSpread: 1.5, sheetWidth: 1.5 },
    },
    moonlitBasalt: {
      about: 'A cool twilight obsidian reveal: slow blue-silver sand drifting off a brightly polished basalt arm with pale dust haze.',
      colors: ['#8ed6ff', '#2b3954', '#c59bff', '#f0faff'],
      speed: 0.78,
      params: { slideSpeed: 0.65, stonePolish: 1.75, dustVeil: 28, grainCount: 16 },
    },
    dryScour: {
      about: 'A crisp desert gust clearing a shallow-angled jade-stone relic with thick pouring sand curtains and no lingering dust.',
      colors: ['#e8b86d', '#3e6e60', '#ff6384', '#fff8e3'],
      speed: 1.25,
      params: { armAngle: 0.04, sheetWidth: 1.7, dustVeil: 0, grainCount: 38 },
    },
    quietTrickle: {
      about: 'A compact gentle uncovering: smaller stone relic, slow narrow sand fan and soft silt haze with no tumbling grains.',
      params: { statueScale: 0.72, slideSpeed: 0.75, fanSpread: 0.65, grainCount: 0, dustVeil: 10 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
