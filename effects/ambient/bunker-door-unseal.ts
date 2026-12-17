import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { gasketSeal } from '../../shapes/ambient-bunker-door-unseal.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { haze, ripple } from '../../shapes/warp.ts';

type Param =
  | 'ringRadius'
  | 'mistDensity'
  | 'hissLength'
  | 'jetForce'
  | 'clamps'
  | 'gasketWidth'
  | 'vaporLift'
  | 'condensation';

const UP = Math.PI / 2;
const DURATION = 1.8;
// Margin around the gasket quad so the annular mist halo and protruding clamp lugs never clip at the quad edge.
const ROOM = 1.42;

/**
 * Shared builder for normal and reduced-motion plays.
 * In calm (reduced motion), the air-bending warps, camera shake and sharp radial jet burst ease down into
 * a steady, gentle expansion of the gasket ring and calm mist puffs, keeping all sounds and clear visual feedback.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const R = fx.p.ringRadius * k;
  const hissLen = fx.p.hissLength * DURATION;
  const force = fx.p.jetForce;
  const lift = fx.p.vaporLift;
  const clamps = Math.round(fx.p.clamps);
  const gWidth = fx.p.gasketWidth;
  const phase = fx.rand.next();

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Keep mist puffs airy in soft themes and crisply separated in flat/pixel themes so the hollow circular
  // bunker hatch silhouette stays clearly readable instead of merging into a solid disc.
  const mistPuffScale = (0.68 + 0.32 * fx.p.ringRadius) * (flat ? 0.56 / Math.sqrt(chunk) : 1.06);
  const vaporPuffScale = (0.68 + 0.32 * fx.p.ringRadius) * (flat ? 0.5 / Math.sqrt(chunk) : 0.98);

  // ---- 1. Gasket ring: the circular rubber seal & steel latch clamps parting as pressure lets go.
  // Widens along the steel hatch frame, then thins cleanly to zero so flat themes leave zero ghosts.
  const gasketDur = hissLen * 0.66;
  const baseRingW = Math.max(0.088 * gWidth * (flat ? Math.sqrt(chunk) : 1), pix ? 0.11 / (R * ROOM) : 0);
  fx.shape(gasketSeal, {
    name: 'gasket',
    dur: gasketDur,
    size: R * ROOM,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 0.78 : 0.1,
    alpha: flat ? 1 : keys([0, 0.72], [0.08, 1], [0.68, 0.88], [1, 0]),
    p: {
      radius: ramp(0.58, calm ? 0.7 : 0.76, ease.outCubic),
      width: flat
        ? keys([0, baseRingW * 0.74], [0.12, baseRingW * 1.15], [0.68, baseRingW * 0.65], [0.95, 0], [1, 0])
        : keys([0, baseRingW * 0.68], [0.12, baseRingW * 1.12], [1, baseRingW * 0.24]),
      clamps,
      lug: 0.082 * Math.sqrt(gWidth),
      turbulence: calm ? 0.16 : 0.48 * force,
      bloom: soft ? 1.05 : 0,
      phase,
    },
  });

  fx.light({
    name: 'gasket',
    dur: gasketDur,
    color: 'primary',
    radius: R * 3.8,
    intensity: keys([0, 0.45], [0.12, calm ? 0.9 : 1.45], [1, 0]),
  });

  // ---- 2. Pressure wave: initial shock ring expanding off the breaking gasket + glass-like ripple air warp.
  const waveDur = hissLen * (calm ? 0.46 : 0.36);
  const waveReach = R * (1.34 + 0.34 * force);
  if (flat) {
    fx.shape(solidRing, {
      name: 'pressureWave',
      at: 0.02,
      dur: waveDur,
      size: waveReach,
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: {
        radius: ramp(0.45, 0.94, ease.outCubic),
        width: keys([0, 0.12 * chunk], [0.22, 0.095 * chunk], [0.92, 0], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'pressureWave',
      at: 0.02,
      dur: waveDur,
      size: waveReach * 1.15,
      color: 'accent',
      color2: 'core',
      glow: 0.88,
      alpha: keys([0, 0], [0.1, calm ? 0.68 : 0.95], [1, 0]),
      p: {
        radius: ramp(0.42 / 1.15, 0.94 / 1.15, ease.outCubic),
        width: ramp(0.145 / 1.15, 0.032 / 1.15, ease.out),
        bloom: 0.9,
      },
    });
  }

  if (!calm) {
    fx.post(ripple, {
      name: 'pressureWave',
      anchored: true,
      at: 0.02,
      dur: hissLen * 0.5,
      alpha: fall(0.25, ease.out),
      fallback: 'none',
      p: {
        radius: ramp(R * 0.72, waveReach * 1.12, ease.outCubic),
        width: ramp(0.28 * R, 0.52 * R),
        strength: 0.14 * force * Math.min(1.4, R),
      },
    });
  }

  // ---- 3. Hiss jets: crisp radial pressurized air streaks shooting outward between the clamps.
  const jetCount = (calm ? 12 : 22) * (0.65 + 0.35 * force) * n;
  const jetEmit = hissLen * 0.24;
  const jetLifeMax = Math.min(hissLen * 0.5, DURATION - jetEmit - 0.05);
  fx.sprites({
    name: 'hissJets',
    sprite: 'spark',
    at: 0.01,
    count: jetCount,
    emit: jetEmit,
    life: [jetLifeMax * 0.55, jetLifeMax],
    from: { shape: 'ring', r: R * 0.88 },
    speed: calm ? [1.2 * force, 2.4 * force] : [3.4 * force, 6.2 * force],
    drag: calm ? 3.4 : 5.0,
    gravity: -0.85 * lift,
    size: [0.06, 0.1],
    aspect: calm ? [2.0, 3.0] : [2.8, 4.8],
    sizeOver: pix
      ? keys([0, 0.55], [0.14, 1], [0.7, 0.85], [1, 0])
      : keys([0, 0.45], [0.14, 1], [0.72, 0.75], [1, 0.1]),
    alphaOver: pix ? undefined : fade(0.06, 0.42),
    color: ['core', 'accent', 'accent', 'primary'],
    glow: soft ? 0.92 : 0.3,
  });

  // ---- 4. Mist ring: fine puffs erupting from the rubber gasket, widening along the frame and thinning out.
  const mistEmit = hissLen * 0.3;
  const mistLifeMax = Math.min(hissLen * 0.76, DURATION - mistEmit - 0.05);
  const mistSizeOver = pix
    ? keys([0, 0.42], [0.18, 1], [0.7, 0.95], [1, 0])
    : flat
      ? keys([0, 0.42], [0.22, 1.06], [0.72, 0.92], [1, 0])
      : ramp(0.48, 1.38, ease.outCubic);
  const mistAlphaOver = pix
    ? undefined
    : flat
      ? keys([0, 1], [0.8, 1], [1, 0])
      : keys([0, 0], [0.12, 0.94], [0.56, 0.78], [1, 0]);

  fx.sprites({
    name: 'mistRing',
    sprite: 'puff',
    at: 0.03,
    count: fx.p.mistDensity * n,
    emit: mistEmit,
    life: [mistLifeMax * 0.62, mistLifeMax],
    from: { shape: 'ring', r: R * 0.96 },
    speed: calm ? [0.65 * force, 1.35 * force] : [1.55 * force, 2.85 * force],
    drag: calm ? 2.1 : 2.55,
    gravity: -0.95 * lift,
    wobble: { amp: calm ? 0.03 : 0.09, freq: 1.45 },
    size: [0.34 * mistPuffScale, 0.56 * mistPuffScale],
    sizeOver: mistSizeOver,
    rot: [0, 6.28],
    spin: calm ? [-0.25, 0.25] : [-0.8, 0.8],
    color: ['core', 'primary', 'primary', 'secondary'],
    alpha: flat ? 1 : 0.9,
    alphaOver: mistAlphaOver,
    glow: soft ? 0.52 : 0.05,
  });

  // ---- 5. Vapor drift: rising secondary plume lifting above the hatch frame and bending the air above it.
  const vaporAt = hissLen * 0.12;
  const vaporEmit = hissLen * 0.34;
  const vaporLifeMax = Math.min(hissLen * 0.64, DURATION - vaporAt - vaporEmit - 0.04);
  const vaporCount = Math.max(8, Math.round(fx.p.mistDensity * 0.62)) * n;

  fx.sprites({
    name: 'vaporDrift',
    sprite: 'puff',
    at: vaporAt,
    count: vaporCount,
    emit: vaporEmit,
    life: [vaporLifeMax * 0.65, vaporLifeMax],
    from: { shape: 'ring', r: R * 0.95 },
    dir: UP,
    spread: 1.05,
    speed: [0.5 * lift, 1.2 * lift],
    drag: 1.55,
    gravity: -1.65 * lift,
    wobble: { amp: calm ? 0.04 : 0.12, freq: 1.2 },
    size: [0.32 * vaporPuffScale, 0.52 * vaporPuffScale],
    sizeOver: pix
      ? keys([0, 0.35], [0.2, 1], [0.7, 0.9], [1, 0])
      : flat
        ? keys([0, 0.38], [0.22, 1.04], [0.72, 0.88], [1, 0])
        : ramp(0.55, 1.4, ease.outCubic),
    rot: [0, 6.28],
    spin: [-0.55, 0.55],
    color: ['secondary', 'secondary', 'primary'],
    alpha: flat ? 1 : 0.82,
    alphaOver: pix
      ? undefined
      : flat
        ? keys([0, 1], [0.78, 1], [1, 0])
        : keys([0, 0], [0.16, 0.88], [0.58, 0.68], [1, 0]),
    glow: soft ? 0.3 : 0,
  });

  // Air-bending thermal/pressure shimmer hovering above the widening mist ring.
  if (!calm) {
    fx.post(haze, {
      name: 'vaporDrift',
      anchored: true,
      at: hissLen * 0.08,
      dur: Math.min(hissLen * 0.9, DURATION - hissLen * 0.08 - 0.04),
      alpha: keys([0, 0], [0.16, 1], [0.68, 0.72], [1, 0]),
      fallback: 'none',
      p: {
        width: R * 1.45,
        height: R * 1.25 * (0.7 + 0.3 * lift),
        lift: R * 0.55 * lift,
        amount: 0.052 * (0.6 + 0.4 * force),
        grain: 0.4,
        rise: 1.4 * lift,
      },
    });
  }

  // ---- 6. Condensation: fine droplets and loosened grit shaken from the gasket, falling under real gravity.
  if (fx.p.condensation >= 1) {
    const condEmit = hissLen * 0.18;
    const condLifeMax = Math.min(hissLen * 0.58, DURATION - condEmit - 0.05);
    fx.sprites({
      name: 'condensation',
      sprite: 'mote',
      at: 0.04,
      count: fx.p.condensation * n,
      emit: condEmit,
      life: [condLifeMax * 0.58, condLifeMax],
      from: { shape: 'ring', r: R * 0.96 },
      speed: calm ? [0.55 * force, 1.35 * force] : [1.3 * force, 2.85 * force],
      drag: 1.85,
      gravity: 3.6,
      size: [0.06, 0.105],
      sizeOver: pix
        ? keys([0, 0.5], [0.15, 1], [0.72, 0.85], [1, 0])
        : keys([0, 0.42], [0.16, 1], [0.78, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0.35),
      color: ['accent', 'secondary', 'core'],
      glow: soft ? 0.78 : 0.15,
    });
  }

  // ---- Feel and sound: mechanical latch break followed by pressurized air hiss.
  fx.feel(calm ? { hitstop: 30 } : { shake: 0.22, zoom: 0.015 });
  fx.sound('pop', { volume: 0.62, pitch: 0.78 });
  fx.sound('whoosh', { at: 0.04, volume: 0.82, pitch: 1.25 });
  fx.sound('sweep', { at: 0.24, volume: 0.42, pitch: 1.08 });
}

export default defineEffect({
  id: 'ambient.bunker-door-unseal',
  title: 'Bunker Door Unseal',
  category: 'ambient',
  kind: 'vapour',
  objects: ['gasket'],
  use: 'A sealed steel bunker hatch breaks its rubber gasket under pressure: fine mist puffs out in a widening ring, bends the air above the frame, and thins away. Play it centred on the hatch.',
  find: {
    en: ['bunker door unseal', 'gasket hiss', 'hatch unseal', 'pressure release', 'steam ring', 'airlock seal', 'vault door', 'mist ring'],
    zh: ['地堡门解封', '密封圈泄压', '舱门气密', '蒸汽环', '泄压白雾', '避难所舱门'],
  },
  events: ['chest.open', 'level.start', 'charge.release'],
  timing: 'once',
  duration: DURATION,
  extent: 3.0,
  center: [0, 0.2],
  // With ringRadius 1.8, jetForce 1.85, vaporLift 1.8 and hissLength 1.0, rising vapor and radial jets reach ~5.05 units.
  extentMax: 5.2,
  elemental: true,
  needs: ['scene-image'],
  source: 'bunker-door-unseal/bunker-gasket-hiss-ring',
  params: {
    ringRadius: {
      default: 1.05,
      min: 0.55,
      max: 1.8,
      about: 'Radius of the circular bunker hatch gasket ring in units; 1.05 fits a standard doorway hatch.',
    },
    mistDensity: {
      default: 24,
      min: 8,
      max: 44,
      about: 'Number of fine mist puffs erupting around the rubber gasket: 8 is a sparse wisp, 44 a thick cloud.',
    },
    hissLength: {
      default: 0.88,
      min: 0.5,
      max: 1.0,
      about: 'Share of the 1.8 s duration the gasket hiss and mist linger before thinning to nothing.',
    },
    jetForce: {
      default: 1.0,
      min: 0.45,
      max: 1.85,
      about: 'Pressure behind the radial hiss jets, expanding shock ring and air refraction.',
    },
    clamps: {
      default: 8,
      min: 4,
      max: 16,
      about: 'Number of steel latch clamp lugs spaced around the hatch gasket ring; rounded to a whole number.',
    },
    gasketWidth: {
      default: 1.0,
      min: 0.55,
      max: 1.8,
      about: 'Thickness of the illuminated rubber gasket collar: 0.55 is a hairline crack, 1.8 a heavy industrial seal.',
    },
    vaporLift: {
      default: 1.0,
      min: 0.4,
      max: 1.8,
      about: 'How strongly the released mist and rising vapour plume billow upward above the hatch frame.',
    },
    condensation: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Number of fine condensation droplets shaken loose from the rubber gasket; 0 for none.',
    },
  },
  variants: {
    cryoVault: {
      about: 'A frozen cold-storage hatch breaking its frost seal: icy cyan mist, dense falling droplets and a slow lingering hiss.',
      colors: ['#7be9ff', '#2c78c8', '#d4fbff', '#ffffff'],
      speed: 0.8,
      params: { mistDensity: 34, hissLength: 1.0, condensation: 28, vaporLift: 0.55, jetForce: 0.75 },
    },
    toxicLeak: {
      about: 'A corroded shelter hatch venting acidic green fumes: thick billowing vapour rising high with no condensation drops.',
      colors: ['#8dff3a', '#357a20', '#e5ff59', '#f2ffd9'],
      params: { mistDensity: 32, vaporLift: 1.5, gasketWidth: 1.45, condensation: 0 },
      parts: { condensation: { off: true } },
    },
    blowoff: {
      about: 'A violent high-pressure bulkhead blowout: blazing amber warning jets, wide shockwave, twelve clamps and a hard jolt.',
      colors: ['#ff9d2e', '#b53a14', '#ffe169', '#fff8e0'],
      shake: 2.0,
      speed: 1.25,
      params: { ringRadius: 1.4, jetForce: 1.75, clamps: 12, hissLength: 0.78, mistDensity: 28 },
    },
    dryHatch: {
      about: 'A dusty dry-air shelter hatch cracking open: compact terracotta grit ring with a brief hiss and no rising vapour plume.',
      colors: ['#d9a574', '#855838', '#f5d29c', '#fff4e3'],
      scale: 0.8,
      params: { hissLength: 0.56, mistDensity: 14, jetForce: 0.7, clamps: 6, condensation: 22 },
      parts: { vaporDrift: { off: true } },
    },
    steamRing: {
      about: 'A soft white puff of steam forming a compact ring and rising upward before thinning away.',
      colors: ['#edf3f8', '#b8c6d4', '#ffffff', '#ffffff'],
      glow: 0.35,
      shake: 0,
      params: { ringRadius: 0.75, mistDensity: 32, hissLength: 0.95, jetForce: 0.45, vaporLift: 1.8, condensation: 0 },
      parts: {
        gasket: { off: true },
        pressureWave: { off: true },
        hissJets: { off: true },
        condensation: { off: true },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
