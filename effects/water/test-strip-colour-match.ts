import { clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { burst, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { poolTintRing, poolWaterDisc, reagentStrip } from '../../shapes/water-test-strip-colour-match.ts';

const TAU = Math.PI * 2;
const HALF_PI = Math.PI * 0.5;

type Params =
  | 'tintSpread'
  | 'rippleWidth'
  | 'dipDepth'
  | 'stripLength'
  | 'stripWidth'
  | 'padCount'
  | 'droplets'
  | 'motes';

function compose(fx: Fx<Params>, calm: boolean): void {
  const { tintSpread, rippleWidth, dipDepth, stripLength, stripWidth, padCount, droplets, motes } = fx.p;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // Shared timeline over duration = 1.55 s so all layers settle and exit cleanly before 1.44 s.
  const endAt = fx.duration - 0.14;
  const tDip = 0.28;
  const tLift = 0.62;
  const tMatch = 0.88;

  // 3/4-perspective swimming pool framing.
  const poolY = -0.34;
  const poolRx = tintSpread * 1.12;
  const poolRy = poolRx * 0.54;
  const poolPos: Vec2 = [0, poolY];

  // 1. Blue swimming pool surface disc with gentle caustics and soft underwater illumination.
  const poolScale = flat
    ? keys([0, 0.72], [0.1, 1], [0.81, 1], [0.875, 0.48], [0.88, 0], [1, 0])
    : keys([0, 0.82], [0.12, 1], [0.84, 1], [1, 0.94]);
  const poolAlpha = flat ? fade(0.03, 0) : fade(0.08, 0.22);
  fx.shape(poolWaterDisc, {
    name: 'poolSurface',
    at: 0,
    dur: endAt,
    pos: poolPos,
    size: [(u) => poolRx * 1.08 * poolScale(u), (u) => poolRy * 1.08 * poolScale(u)],
    color: 'primary',
    color2: 'secondary',
    color3: hot('poolSurface'),
    alpha: poolAlpha,
    glow: soft ? 0.34 : 0,
    p: {
      radius: 0.86,
      rim: 0.042,
      shimmer: calm ? 0.2 : ramp(0, 1.1, ease.linear),
      fillAmt: soft ? 0.76 : 1,
    },
  });
  fx.light({
    name: 'poolSurface',
    at: tDip,
    dur: Math.max(0.3, endAt - tDip),
    pos: poolPos,
    color: 'accent',
    intensity: keys([0, 0], [0.22, 0.95 * fx.intensity], [0.7, 0.48 * fx.intensity], [1, 0]),
    radius: poolRx * 1.45,
  });

  // 2. Soft reagent tint ring rolling outward across the pool surface from the dipped strip edge.
  // Finishes neatly inside the pool before poolSurface closes so the ring never floats outside in flat themes.
  const ringEnd = flat ? endAt * 0.8 : endAt - 0.02;
  const ringDur = Math.max(0.45, ringEnd - tDip);
  const ringWCurve = flat
    ? keys([0, rippleWidth * 0.78], [0.2, rippleWidth], [0.72, rippleWidth * 0.88], [0.86, rippleWidth * 0.42], [0.87, 0], [1, 0])
    : keys([0, rippleWidth * 0.72], [0.22, rippleWidth], [0.74, rippleWidth * 0.86], [1, rippleWidth * 0.18]);
  const ringAlpha = flat ? keys([0, 1], [0.86, 1], [0.87, 0], [1, 0]) : fade(0.08, 0.34);
  fx.shape(poolTintRing, {
    name: 'tintRipple',
    at: tDip,
    dur: ringDur,
    pos: poolPos,
    size: [poolRx * 1.02, poolRy * 1.02],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: ringAlpha,
    glow: soft ? 0.62 : 0,
    p: {
      radius: ramp(0.14, 0.74, ease.outCubic),
      width: ringWCurve,
      crest: 0.04,
      softness: soft ? 0.64 : 0,
    },
  });

  // Crisp entry meniscus ripple right at the moment the paper strip touches the waterline.
  const entryDur = 0.42;
  fx.shape(flat ? solidRing : ring, {
    name: 'tintRipple',
    at: tDip - 0.01,
    dur: entryDur,
    pos: poolPos,
    size: [poolRx * 0.62, poolRy * 0.62],
    color: 'primary',
    color2: 'accent',
    alpha: flat ? 1 : fall(0.28),
    glow: soft ? 0.78 : 0,
    p: {
      radius: ramp(0.12, 0.84, ease.outCubic),
      width: flat ? ramp(0.18, 0) : ramp(0.16, 0.025),
    },
  });

  // 3. Pale paper test strip lowered into the pool, wicking water upward and settling to its clear reacted shade.
  const stripQuadW = stripWidth * 0.5 + 0.16;
  const stripQuadH = stripLength * 0.5 + 0.18;
  const hwUv = (stripWidth * 0.5) / stripQuadW;
  const hhUv = (stripLength * 0.5) / stripQuadH;

  const yStart = poolY + stripLength * 0.5 + (calm ? 0.22 : dipDepth * 0.62);
  const yDipped = poolY + stripLength * 0.5 - dipDepth * 0.52;
  const ySettled = poolY + stripLength * 0.5 + 0.18;

  const uDip = clamp01(tDip / endAt);
  const uLift = clamp01(tLift / endAt);
  const uSettle = clamp01((tMatch + 0.06) / endAt);

  const stripY = (u: number): number => {
    if (calm) {
      if (u <= uLift) return lerp(yStart, yDipped * 0.5 + ySettled * 0.5, ease.outCubic(clamp01(u / Math.max(0.01, uDip))));
      return ySettled;
    }
    if (u <= uDip) return lerp(yStart, yDipped, ease.inOut(u / Math.max(0.01, uDip)));
    if (u <= uLift) return yDipped + Math.sin(((u - uDip) / Math.max(0.01, uLift - uDip)) * Math.PI) * -0.04;
    if (u <= uSettle) return lerp(yDipped, ySettled, ease.outCubic((u - uLift) / Math.max(0.01, uSettle - uLift)));
    return ySettled;
  };
  const stripRot = (u: number): number => {
    if (calm) return -0.08;
    if (u <= uDip) return lerp(-0.16, -0.06, ease.out(u / Math.max(0.01, uDip)));
    if (u <= uLift) return -0.06;
    return lerp(-0.06, -0.11, ease.outCubic(clamp01((u - uLift) / Math.max(0.01, uSettle - uLift))));
  };
  // Synchronized flat exit with poolSurface so no stray strip sliver lingers after the pool closes.
  const stripScale = flat
    ? keys([0, 0.88], [0.08, 1], [0.81, 1], [0.875, 0.48], [0.88, 0], [1, 0])
    : keys([0, 0.92], [0.09, 1], [0.86, 1], [1, 0.94]);
  const stripAlpha = flat ? fade(0.03, 0) : fade(0.07, 0.2);

  // Smooth chemical reaction ramp starting at dip and finishing right as the strip settles into clear view.
  const reactCurve = (u: number): number => ease.outCubic(clamp01((u - uDip * 0.92) / Math.max(0.01, uSettle - uDip * 0.92)));
  const wetReach = lerp(-0.35, 0.45, clamp01((dipDepth - 0.3) / 0.85)) * hhUv;
  const wetCurve = (u: number): number =>
    u < uDip * 0.8
      ? -hhUv * 1.1
      : lerp(-hhUv * 0.95, wetReach, ease.outCubic(clamp01((u - uDip * 0.8) / Math.max(0.01, uLift - uDip * 0.6))));
  const gleamCurve = (u: number): number =>
    u < uLift ? -1.4 : lerp(-1.25, 1.35, ease.outCubic(clamp01((u - uLift) / Math.max(0.01, 0.88 - uLift))));
  // Clip the submerged lower tip cleanly at the pool waterline y = poolY so it visibly enters the water!
  const cutYCurve = (u: number): number => {
    const sy = stripY(u);
    const waterLocal = (poolY - sy) / Math.max(0.05, stripQuadH * Math.max(0.45, stripScale(u)));
    return Math.min(hhUv * 0.45, Math.max(-hhUv * 1.25, waterLocal));
  };

  fx.shape(reagentStrip, {
    name: 'testStrip',
    at: 0,
    dur: endAt,
    pos: (u) => [0, stripY(u)],
    size: [(u) => stripQuadW * stripScale(u), (u) => stripQuadH * stripScale(u)],
    rot: stripRot,
    color: 'primary',
    color2: 'accent',
    color3: hot('testStrip'),
    alpha: stripAlpha,
    glow: soft ? 0.42 : 0,
    p: {
      hw: hwUv,
      hh: hhUv,
      pads: padCount,
      react: reactCurve,
      wetLine: wetCurve,
      gleam: gleamCurve,
      cutY: cutYCurve,
    },
  });

  // 4. Water splash beads at dip & wet-tip droplets dripping off the raised strip under real downward gravity.
  const dropTotal = Math.round(droplets * fx.intensity * (calm ? 0.45 : 1));
  if (dropTotal > 0) {
    const splashCount = Math.max(1, Math.round(dropTotal * 0.65));
    const dripCount = Math.max(0, dropTotal - splashCount);
    const dropSizeCurve = flat
      ? keys([0, 0.72], [0.18, 1], [0.7, 0.52], [0.705, 0])
      : keys([0, 0.55], [0.16, 1], [0.74, 0.62], [1, 0]);
    const splashKick = 0.85 + dipDepth * 0.72;

    fx.sprites({
      name: 'waterDrops',
      sprite: 'spark',
      count: splashCount,
      at: tDip,
      emit: 0.08,
      life: [0.3, 0.52],
      from: { shape: 'line', from: [-stripWidth * 0.55, poolY], to: [stripWidth * 0.55, poolY] },
      dir: HALF_PI,
      spread: calm ? 0.9 : 1.75,
      speed: calm ? [0.6 * splashKick, 1.4 * splashKick] : [1.2 * splashKick, 2.55 * splashKick],
      gravity: 5.8,
      drag: 1.1,
      size: pixel ? [0.06, 0.09] : [0.065, 0.11],
      sizeOver: dropSizeCurve,
      aspect: pixel ? 1 : [1.1, 1.65],
      rot: 'velocity',
      color: [hot('waterDrops'), 'primary', 'secondary'],
      alphaOver: flat ? fade(0, 0) : fall(0.35),
      glow: soft ? 0.72 : 0,
    });

    if (dripCount > 0) {
      const dripMaxLife = Math.max(0.2, endAt - tLift - 0.12);
      fx.sprites({
        name: 'waterDrops',
        sprite: 'mote',
        count: dripCount,
        at: tLift + 0.04,
        emit: 0.24,
        life: [Math.min(0.24, dripMaxLife * 0.6), Math.min(0.42, dripMaxLife)],
        from: { shape: 'line', from: [-stripWidth * 0.3, poolY + 0.14], to: [stripWidth * 0.3, poolY + 0.14] },
        dir: -HALF_PI,
        spread: 0.65,
        speed: [0.25, 0.8],
        gravity: 6.4,
        drag: 0.8,
        size: pixel ? [0.055, 0.085] : [0.06, 0.1],
        sizeOver: dropSizeCurve,
        color: ['accent', 'primary'],
        alphaOver: flat ? fade(0, 0) : fall(0.4),
        glow: soft ? 0.65 : 0,
      });
    }
  }

  // 5. Buoyant fine reagent tint specks lifting gently off the soaked paper edge as colour blooms.
  const moteTotal = Math.round(motes * fx.intensity * (calm ? 0.45 : 1));
  if (moteTotal > 0) {
    const moteSizeCurve = flat
      ? keys([0, 0.68], [0.2, 1], [0.7, 0.52], [0.705, 0])
      : keys([0, 0.45], [0.22, 1], [0.72, 0.65], [1, 0]);
    const moteMaxLife = Math.max(0.24, endAt - tDip - 0.36);

    fx.sprites({
      name: 'reagentMotes',
      sprite: 'mote',
      count: moteTotal,
      at: tDip + 0.06,
      emit: 0.36,
      life: [Math.min(0.34, moteMaxLife * 0.65), Math.min(0.62, moteMaxLife)],
      from: { shape: 'disc', r: Math.min(0.55, tintSpread * 0.35), at: [0, poolY + 0.06] },
      dir: HALF_PI,
      spread: 1.5,
      speed: calm ? [0.25, 0.65] : [0.45, 1.2],
      gravity: -1.65,
      drag: 1.9,
      size: pixel ? [0.06, 0.09] : [0.065, 0.115],
      sizeOver: moteSizeCurve,
      rot: pixel ? 0 : [0, TAU],
      color: ['accent', 'primary'],
      alphaOver: flat ? fade(0, 0) : fade(0.1, 0.38),
      glow: soft ? 0.85 : 0,
    });
  }

  // 6. Crisp confirmation glint perched at the upper edge of the reacted pads so all pads stay unobstructed.
  const matchDur = Math.min(0.3, Math.max(0.22, endAt - tMatch));
  const glintPos: Vec2 = [stripWidth * 0.44, ySettled + stripLength * 0.04];
  const glintSize = 0.24 + stripWidth * 0.46;
  fx.shape(burst, {
    name: 'matchGlint',
    at: tMatch - 0.02,
    dur: matchDur,
    pos: glintPos,
    size: flat
      ? keys([0, glintSize * 0.25], [0.22, glintSize], [0.68, glintSize * 0.5], [0.7, 0])
      : ramp(glintSize * 0.22, glintSize * 1.0, ease.outCubic),
    rot: calm ? 0 : ramp(0, 0.35, ease.out),
    color: 'accent',
    color2: hot('matchGlint'),
    alpha: flat ? 1 : fade(0.08, 0.52),
    glow: soft ? 0.8 : 0,
    p: { radius: 0.88, spikes: 4, sharp: 2.3, inner: 0.18, jitter: 0.1 },
  });
  fx.shape(flat ? solidRing : ring, {
    name: 'matchGlint',
    at: tMatch,
    dur: matchDur * 0.85,
    pos: glintPos,
    size: glintSize * 1.1,
    color: 'accent',
    color2: hot('matchGlint'),
    alpha: flat ? 1 : fall(0.25),
    glow: soft ? 0.68 : 0,
    p: {
      radius: ramp(0.16, 0.84, ease.outCubic),
      width: flat ? ramp(0.2, 0) : ramp(0.16, 0.025),
    },
  });

  // Timed poolside audio and delicate tactile feel.
  fx.sound('whoosh', { at: 0.04, pitch: 1.35, volume: 0.32 });
  fx.sound('pop', { at: tDip, pitch: 1.15, volume: 0.55 });
  fx.sound('sweep', { at: tDip + 0.04, pitch: 0.94, volume: 0.45 });
  fx.sound('sparkle', { at: tMatch, pitch: 1.24, volume: 0.58 });

  if (!calm) {
    fx.feel({ at: tDip, shake: 0.035 });
    fx.feel({ at: tMatch, shake: 0.03, zoom: 0.014 });
  }
}

export default defineEffect({
  id: 'water.test-strip-colour-match',
  title: 'Test Strip Colour Match',
  category: 'water',
  kind: 'rings',
  objects: ['poolSurface', 'testStrip'],
  use: 'A pale paper test strip dips into clear pool water, sending a soft reagent tint ring rolling outward while its colour pads settle to a clear reading shade.',
  find: {
    en: ['test strip', 'pool dip', 'water test', 'colour match', 'reagent ring', 'tint ripple', 'pH strip', 'chlorine check'],
    zh: ['试纸比色', '泳池水测', '水波染色', '试纸浸水', '酸碱测试'],
  },
  events: ['water.splash', 'ui.confirm', 'ui.select'],
  timing: 'once',
  duration: 1.55,
  extent: 2.25,
  extentMax: 3.25,
  elemental: true,
  params: {
    tintSpread: {
      default: 1.55,
      min: 0.85,
      max: 2.35,
      about: 'How far the soft reagent tint ring rolls outward across the pool surface, in units.',
    },
    rippleWidth: {
      default: 0.22,
      min: 0.09,
      max: 0.42,
      about: 'Thickness of the rolling tint ring band as a fraction of the pool radius.',
    },
    dipDepth: {
      default: 0.68,
      min: 0.3,
      max: 1.15,
      about: 'How far down the paper strip lowers into the water during the dip, in units.',
    },
    stripLength: {
      default: 1.25,
      min: 1.0,
      max: 1.85,
      about: 'Length of the paper test strip in units.',
    },
    stripWidth: {
      default: 0.42,
      min: 0.3,
      max: 0.54,
      about: 'Width of the paper test strip and its reagent colour pads in units.',
    },
    padCount: {
      default: 3,
      min: 1,
      max: 4,
      about: 'Number of reagent colour pads printed along the dipped end of the test strip.',
    },
    droplets: {
      default: 14,
      min: 0,
      max: 34,
      about: 'Water splash beads and wet-tip drips shed off the dipped strip; 0 for none.',
    },
    motes: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Fine reagent tint specks drifting upward from the soaked paper edge; 0 for none.',
    },
  },
  variants: {
    poolLime: {
      about: 'A classic blue swimming-pool chlorine check settling into a crisp, clear lime shade.',
      colors: ['#38d9ff', '#1668e8', '#8cff4a'],
      params: { tintSpread: 1.7, rippleWidth: 0.24, padCount: 3 },
    },
    acidAmber: {
      about: 'A sharp acidic water reading: a wide, thick amber-orange tint ring with lively splash droplets and four reagent pads.',
      colors: ['#ffd15c', '#c94c24', '#ff6e3a'],
      params: { tintSpread: 2.0, rippleWidth: 0.36, droplets: 26, padCount: 4 },
    },
    alkaliViolet: {
      about: 'A slow, deep alkaline titration dip in indigo water with luminous violet diffusion and rich drifting specks.',
      colors: ['#8c7dff', '#2b249e', '#e066ff'],
      speed: 0.78,
      params: { tintSpread: 1.95, rippleWidth: 0.32, motes: 24, dipDepth: 0.95 },
    },
    quickDip: {
      about: 'A brisk, compact pocket-strip check with a single reagent pad and no floating motes, suited to fast UI cues.',
      scale: 0.78,
      speed: 1.45,
      params: { stripLength: 1.0, tintSpread: 1.1, padCount: 1, droplets: 8 },
      parts: { reagentMotes: { off: true } },
    },
    stillRing: {
      about: 'A calm poolside colour diffusion with a broad soft ring and no splash droplets.',
      colors: ['#5ef2d6', '#1a85a8', '#b8ff7a'],
      parts: { waterDrops: { off: true } },
      params: { rippleWidth: 0.34, tintSpread: 1.85, motes: 20 },
    },
    floatingColorRings: {
      about: 'Vivid multi-colour rings floating and expanding across clear blue water with no test strip.',
      colors: ['#45f0ff', '#ff3d9a', '#ffbe38'],
      speed: 0.92,
      parts: {
        testStrip: { off: true },
        matchGlint: { off: true },
        waterDrops: { off: true },
        reagentMotes: { off: true },
        poolSurface: { colors: '#124e9e', brightness: 0.72 },
      },
      params: { tintSpread: 1.9, rippleWidth: 0.24, droplets: 0, motes: 0 },
    },
    shiftingRipples: {
      about: 'A turquoise ripple flashes across blue water and fades to a rose rim as it spreads.',
      colors: ['#159ebd', '#103975', '#64dbff'],
      glow: 0.48,
      speed: 0.92,
      parts: {
        testStrip: { off: true },
        matchGlint: { off: true },
        reagentMotes: { off: true },
        poolSurface: { brightness: 0.68 },
        tintRipple: { colors: ['#02ffd0', '#00faff', '#f22063'] },
      },
      params: { tintSpread: 2.05, rippleWidth: 0.09, droplets: 5, dipDepth: 0.32, motes: 0 },
    },
    spreadingColorDisc: {
      about: 'A thin iridescent colour disc spreading smoothly across water with no test strip.',
      colors: ['#32e8c0', '#7e3ff2', '#ff64b0'],
      speed: 0.8,
      parts: {
        testStrip: { off: true },
        matchGlint: { off: true },
        waterDrops: { off: true },
        reagentMotes: { off: true },
        poolSurface: { colors: '#187d99', brightness: 0.88, stretch: [1.12, 0.7] },
        tintRipple: { size: 0.92, stretch: [1.12, 0.7] },
      },
      params: { tintSpread: 2.2, rippleWidth: 0.42, droplets: 0, motes: 0 },
    },
  },
  source: 'test-strip-colour-match/pool-strip-dip-ripple',
  build(fx) {
    compose(fx, false);
  },
  reduced(fx) {
    compose(fx, true);
  },
});
