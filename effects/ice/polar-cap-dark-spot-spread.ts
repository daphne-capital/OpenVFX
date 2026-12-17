import { bump, defineEffect, ease, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { polarCapPatch, polarRidgeLine } from '../../shapes/ice-polar-cap-dark-spot-spread.ts';

type Param =
  | 'liftRate'
  | 'grainCount'
  | 'windPull'
  | 'spotSpread'
  | 'spotCount'
  | 'streamCount'
  | 'sheenRim'
  | 'mistDensity';

function buildPolarSpread(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const soft = fx.look.edge > 0.2;
  const solid = fx.look.solid > 0;
  const chunk = fx.look.chunk;

  const lift = fx.p.liftRate * (calm ? 0.72 : 1);
  const wind = fx.p.windPull * (calm ? 0.78 : 1);
  const spread = fx.p.spotSpread;
  const spots = Math.round(fx.p.spotCount);
  const streams = Math.round(fx.p.streamCount);
  const rim = fx.p.sheenRim;
  const seedTilt = (fx.rand.next() - 0.5) * 0.08;

  // 1. The polar ice cap on the ground: fractured frost shelf spreading downwind while distinct elongated dark
  // mineral spots nucleate, branch and catch glossy meltwater rims. Erodes cleanly via `close` with zero ghosting.
  const capW = 2.48 * spread * k;
  const capH = 1.66 * spread * k;
  fx.shape(polarCapPatch, {
    name: 'iceCap',
    space: 'ground',
    at: 0.04,
    dur: 2.04,
    pos: [0.54 * k, -0.46 * k],
    rot: seedTilt * 0.3,
    size: [capW, capH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: solid ? 1 : keys([0, 0], [0.08, 0.96], [0.76, 0.94], [0.95, 0], [1, 0]),
    glow: soft ? 0.32 : 0,
    p: {
      spread: (u) => ease.outCubic(Math.min(1, u / 0.66)),
      spots,
      rim,
      close: keys([0, 0.18], [0.09, 1], [0.74, 1], [0.94, 0], [1, 0]),
      bloom: soft ? 0.85 : 0,
    },
  });

  // 2. The jagged bare windward polar ridge where fine dark mineral grains scour loose and lift into the wind.
  const ridgeScaleH = (0.62 + 0.16 * lift) * k;
  fx.shape(polarRidgeLine, {
    name: 'ridgeCrest',
    at: 0,
    dur: 1.76,
    pos: [-1.52 * k, -0.34 * k],
    rot: 0.05 + seedTilt,
    size: [1.28 * k, ridgeScaleH],
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    alpha: solid ? 1 : keys([0, 0.18], [0.08, 0.98], [0.72, 0.94], [0.94, 0], [1, 0]),
    glow: soft ? 0.28 : 0,
    p: {
      height: keys([0, 0.22], [0.1, 1], [0.72, 0.96], [0.94, 0], [1, 0]),
      crest: keys([0, 0.5], [0.22, 1.15], [0.7, 0.85], [0.94, 0], [1, 0]),
      jagged: 0.65 + 0.2 * fx.rand.next(),
      bloom: soft ? 0.72 : 0,
    },
  });

  // 3. Wind-borne dust streams: sweeping ribbons lifting smoothly off the ridge peaks and levelling out across
  // the pale cap as they thin downwind. Tail closes cleanly to head so flat themes leave no ghost.
  const streamColors: readonly (readonly Role[])[] = [
    ['secondary', 'primary', 'accent'],
    ['primary', 'accent', 'core'],
    ['secondary', 'accent', 'primary'],
  ];
  for (let i = 0; i < streams; i += 1) {
    const frac = streams > 1 ? i / (streams - 1) : 0.5;
    const lane = frac - 0.5;
    const jitterA = (fx.rand.next() - 0.5) * 0.24;
    const jitterB = (fx.rand.next() - 0.5) * 0.18;
    const startX = (-2.08 + frac * 0.96) * k;
    const startY = (-0.34 + (1 - Math.abs(lane * 1.4)) * 0.34) * k;
    const reachX = (2.65 + 0.55 * (1 - Math.abs(lane)) + jitterA) * wind * k;
    const archH = (0.85 + 0.48 * (0.35 + frac) + jitterB) * lift * k;
    const waveAmp = (calm ? 0.035 : 0.11) * (0.7 + 0.5 * fx.rand.next()) * k;
    const waveFreq = 2.6 + i * 0.55;
    const phase = fx.rand.angle();
    const baseW = (0.14 + 0.055 * (1 - Math.abs(lane))) * k * (solid ? Math.min(1.2, chunk * 0.76) : 1);
    const palette = streamColors[i % streamColors.length]!;

    fx.ribbon({
      name: 'dustStreams',
      at: 0.01 + i * 0.06,
      dur: 1.54,
      segments: 24,
      path: (s, u) => {
        // Steady forward x progression so the wind stream levels out horizontally instead of hooking downward.
        const drift = u * 0.32 * wind * k;
        const x = startX + reachX * (0.78 * s + 0.22 * ease.out(s)) + drift * s;
        const rise = Math.pow(Math.sin(s * Math.PI * 0.72), 0.85) * (1 - 0.32 * s) * archH;
        const ripple = Math.sin(s * waveFreq * Math.PI - u * 5.0 + phase) * waveAmp * Math.sin(s * Math.PI);
        const y = startY + rise + ripple;
        return [x, y];
      },
      head: (u) => ease.outCubic(Math.min(1, u / 0.54)),
      tail: (u) => (u < 0.2 ? 0 : ease.inOut(Math.min(1, (u - 0.2) / 0.7))),
      width: (u) => baseW * keys([0, 0.25], [0.14, 1], [0.68, 0.76], [0.92, 0], [1, 0])(u),
      taper: (s) => Math.sin(s * Math.PI) * (1.22 - 0.55 * s),
      color: palette,
      alpha: solid ? 1 : keys([0, 0], [0.1, 0.88], [0.7, 0.72], [0.92, 0], [1, 0]),
      glow: soft ? 0.58 : 0,
    });
  }

  // 4. Fine dark mineral grains lifting off the ridge crest in wind-bent arcs and settling across the polar cap.
  // Real downward gravity bends the rising arcs back onto the ice; gravity: 0 lets them sail straight.
  const launchDir = Math.atan2(0.82 * lift, 1.02 * wind);
  const launchSpeed = (Math.hypot(0.86 * wind, 0.58 * lift) / Math.hypot(0.86, 0.58)) * k;
  fx.sprites({
    name: 'dustGrains',
    sprite: 'shard',
    at: 0.02,
    emit: calm ? 0.84 : 0.74,
    count: Math.round(fx.p.grainCount * n),
    life: [0.62, 1.16],
    from: { shape: 'line', from: [-2.12 * k, -0.34 * k], to: [-1.05 * k, 0.08 * k] },
    dir: launchDir,
    spread: calm ? 0.28 : 0.46,
    speed: [3.2 * launchSpeed, 5.4 * launchSpeed],
    drag: 1.55,
    gravity: (calm ? 2.0 : 3.05) * k,
    size: [0.068 * k, 0.12 * k],
    aspect: [1.5, 2.5],
    rot: 'velocity',
    sizeOver: keys([0, 0.28], [0.14, 1], [0.76, 0.82], [1, 0]),
    alphaOver: solid ? 1 : keys([0, 0], [0.12, 0.96], [0.75, 0.86], [1, 0]),
    color: ['secondary', 'primary', 'accent'],
    glow: soft ? 0.48 : 0,
    wobble: calm ? undefined : { amp: 0.065, freq: 3.1 },
  });

  // 5. Wind-blown spindrift mist skimming downwind across the spreading cap; 0 mistDensity leaves it out.
  if (fx.p.mistDensity >= 1) {
    const puffScale = k / Math.sqrt(chunk);
    fx.sprites({
      name: 'frostMist',
      sprite: 'puff',
      at: 0.12,
      emit: 0.68,
      count: Math.round(fx.p.mistDensity * n),
      life: [0.62, 1.02],
      from: { shape: 'line', from: [-1.15 * k, -0.1 * k], to: [0.55 * k, 0.22 * k] },
      dir: Math.atan2(0.22 * lift, 1.0 * wind),
      spread: 0.46,
      speed: [1.55 * wind * k, 2.9 * wind * k],
      drag: 1.55,
      gravity: -0.5 * lift * k,
      size: [0.22 * puffScale, 0.36 * puffScale],
      sizeOver: ramp(0.45, 1.2, ease.outCubic),
      rot: [0, 6.283],
      spin: calm ? [-0.3, 0.3] : [-0.85, 0.85],
      color: ['primary', 'accent', 'secondary'],
      alpha: solid ? 0.85 : 0.52,
      alphaOver: bump(0.32),
      glow: soft ? 0.26 : 0,
      wobble: calm ? undefined : { amp: 0.075, freq: 1.9 },
    });
  }

  // 6. Crystalline meltwater-sheen glints catching light along the expanding dark spot edges.
  const glintCount = Math.max(6, Math.round((8 + 10 * rim) * n));
  const glintScale = (0.72 + 0.32 * rim) * k;
  fx.sprites({
    name: 'sheenGlints',
    sprite: 'flare',
    at: 0.3,
    emit: 0.9,
    count: glintCount,
    life: [0.28, 0.52],
    from: { shape: 'disc', r: 1.65 * spread * k, at: [0.54 * k, -0.42 * k] },
    dir: Math.PI * 0.5,
    spread: 1.5,
    speed: [0.25 * k, 0.82 * k],
    drag: 2.1,
    gravity: -0.45 * k,
    size: [0.07 * glintScale, 0.13 * glintScale],
    sizeOver: bump(0.35),
    alphaOver: solid ? 1 : bump(0.35),
    color: ['core', 'accent', 'primary'],
    glow: soft ? 0.92 : 0,
  });

  // 7. Ambient polar sheen light lifting over the spreading cap.
  fx.light({
    name: 'capLight',
    at: 0.04,
    dur: 1.88,
    pos: [0.35 * k, -0.15 * k],
    color: 'accent',
    radius: 5.2 * spread * k,
    intensity: (u) => (calm ? 0.9 : 1.35) * bump(0.42)(u),
  });

  if (!calm) fx.feel({ at: 0.05, shake: 0.09 });
  fx.sound('whoosh', { at: 0, pitch: 0.86, volume: 0.72 });
  fx.sound('sweep', { at: 0.24, pitch: 1.04, volume: 0.56 });
  fx.sound('sparkle', { at: 0.52, pitch: 0.92, volume: 0.42 });
}

export default defineEffect({
  id: 'ice.polar-cap-dark-spot-spread',
  title: 'Polar cap dark spot spread',
  category: 'ice',
  kind: 'creep',
  objects: ['iceCap', 'ridgeCrest'],
  use: 'Dark mineral dust lifts off a bare polar ridge in wind-borne streams and seeds expanding dark patches with bright meltwater rims across an icy cap. Place it where the ridge meets the ice field.',
  find: {
    en: [
      'polar cap dark spot spread',
      'ridge dust lift',
      'polar dust',
      'dark spot spread',
      'ice dust',
      'glacier soot',
      'meltwater rim',
      'wind dust',
      'polar wind',
      'frost spread',
    ],
    zh: ['极冠暗斑扩散', '冰原扬尘', '极地尘流', '冰面暗斑', '融水冰缘', '寒风扬尘'],
  },
  events: ['spell.cast', 'charge.release'],
  timing: 'once',
  duration: 2.2,
  extent: 3.2,
  extentMax: 4.8,
  elemental: true,
  source: 'polar-cap-dark-spot-spread/ombrine-ridge-dust-lift',
  params: {
    liftRate: {
      default: 1,
      min: 0.4,
      max: 2,
      about: 'How sharply dark dust grains and wind streams lift upward off the bare ridge before drifting across the cap.',
    },
    grainCount: {
      default: 40,
      min: 10,
      max: 76,
      about: 'How many dark mineral grains lift off the ridge and arc down onto the polar ice cap.',
    },
    windPull: {
      default: 1,
      min: 0.45,
      max: 1.8,
      about: 'How strongly the polar wind pulls dust streams, grains and spindrift horizontally across the cap.',
    },
    spotSpread: {
      default: 1,
      min: 0.5,
      max: 1.65,
      about: 'How wide the polar cap plate and its spreading dark mineral spots grow.',
    },
    spotCount: {
      default: 5,
      min: 2,
      max: 8,
      about: 'How many dark mineral spots nucleate downwind and merge across the polar ice cap.',
    },
    streamCount: {
      default: 4,
      min: 2,
      max: 7,
      about: 'How many wind-borne dust stream ribbons lift off the ridge and sweep over the cap.',
    },
    sheenRim: {
      default: 1,
      min: 0.35,
      max: 1.8,
      about: 'Width and gleam of the meltwater sheen rimming each dark spot and its crystalline glints.',
    },
    mistDensity: {
      default: 12,
      min: 0,
      max: 28,
      about: 'How many wind-blown spindrift puffs billow off the ridge across the cap; 0 for none.',
    },
  },
  variants: {
    katabatic: {
      about: 'A fierce katabatic gale whipping tall dust plumes and dense streams far across the polar cap.',
      params: { liftRate: 1.75, windPull: 1.6, grainCount: 64, streamCount: 6, mistDensity: 22 },
      speed: 1.2,
    },
    charcoalThaw: {
      about: 'Warm sunlit charcoal patches with golden meltwater sheen rims spreading wide in calm air.',
      colors: ['#9ce4ff', '#6a4c7a', '#ffcf5c', '#fff6dc'],
      params: { spotSpread: 1.45, spotCount: 8, sheenRim: 1.65, liftRate: 0.6, windPull: 0.65 },
      speed: 0.85,
    },
    cryoBloom: {
      about: 'Deep glacial cyan and violet frost patches with crisp icy dust and no spindrift mist.',
      colors: ['#6cf2ff', '#2a56c6', '#c8a6ff', '#e8fdff'],
      params: { spotCount: 6, sheenRim: 1.45, grainCount: 48 },
      parts: { frostMist: { off: true } },
    },
    dryingStain: {
      about: 'A warm brown stain spreads and fades with dark pigment collecting in uneven rims.',
      colors: ['#e2c4a5', '#d8ab82', '#47200f', '#fff1dd'],
      params: { spotCount: 6, spotSpread: 1.3, sheenRim: 1.35, mistDensity: 0 },
      speed: 0.6,
      glow: 0,
      parts: {
        ridgeCrest: { off: true },
        dustStreams: { off: true },
        dustGrains: { off: true },
        sheenGlints: { off: true },
        capLight: { off: true },
      },
    },
    ridgeMist: {
      about: 'Dark slate mist drifts slowly along a jagged ridge and thins into the air beyond it.',
      colors: ['#30394b', '#171c2a', '#46546b', '#78869d'],
      params: { liftRate: 0.55, windPull: 0.85, mistDensity: 26 },
      speed: 0.5,
      glow: 0,
      parts: {
        iceCap: { stretch: [1.08, 0.13], offset: [-0.58, -0.33], speed: 1.18 },
        ridgeCrest: { offset: [3.45, 0.23], stretch: [2.3, 1] },
        dustStreams: { off: true },
        dustGrains: { off: true },
        frostMist: { size: 2.5, stretch: [1.38, 1], offset: [-0.35, -0.06] },
        sheenGlints: { off: true },
        capLight: { off: true },
      },
    },
    glitteringRimThaw: {
      about: 'Glittering ice melts away from a narrow blue rim, leaving a wet edge behind.',
      colors: ['#398bb6', '#7bdfff', '#d5faff', '#ffffff'],
      params: { spotCount: 2, spotSpread: 1, sheenRim: 1.8, mistDensity: 0, liftRate: 0.55 },
      speed: 0.8,
      glow: 0.78,
      parts: {
        iceCap: { stretch: [1, 0.14], offset: [-0.54, -0.2] },
        ridgeCrest: { stretch: [1.85, 1.2], offset: [2.81, 0.2], speed: 1.1 },
        dustStreams: { off: true },
        dustGrains: { off: true },
        sheenGlints: { stretch: [1.1, 0.21], offset: [-0.59, -0.13], size: 3.8, speed: 1.08 },
        capLight: { off: true },
      },
    },
    scrapedIce: {
      about: 'Dark wet patches spread across scraped ice as fine white shavings skim the surface.',
      colors: ['#b9d9e5', '#122b3e', '#f4fdff', '#ffffff'],
      params: {
        spotCount: 6,
        spotSpread: 1.18,
        sheenRim: 1.06,
        mistDensity: 0,
        liftRate: 0.43,
        windPull: 1.12,
        streamCount: 6,
        grainCount: 42,
      },
      glow: 0,
      speed: 0.76,
      parts: {
        iceCap: { stretch: [1.12, 0.76], offset: [-0.54, 0.46] },
        ridgeCrest: { off: true },
        dustStreams: {
          stretch: [1, 0.86],
          offset: [-0.12, -0.09],
          size: 0.68,
          speed: 0.88,
          colors: ['#537e97', '#ffffff', '#f4ffff'],
        },
        dustGrains: { stretch: [1.04, 0.62], size: 2.1, colors: ['#e2f5ff', '#ffffff', '#afd1de'] },
        sheenGlints: { offset: [-0.54, 0.35], stretch: [1.1, 0.44], size: 1.4 },
        capLight: { off: true },
      },
    },
    quietDrift: {
      about: 'A sparse, slow-motion whisper of wind-borne grains drifting across a pair of small dark spots.',
      scale: 0.78,
      speed: 0.75,
      params: { grainCount: 16, streamCount: 2, spotCount: 3, spotSpread: 0.72, liftRate: 0.65, mistDensity: 6 },
    },
  },
  build(fx) {
    buildPolarSpread(fx, false);
  },
  reduced(fx) {
    buildPolarSpread(fx, true);
  },
});
