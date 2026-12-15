import { bump, clamp01, defineEffect, ease, fade, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { cropDusterPlane, wheatField } from '../../shapes/smoke-crop-duster-spray-arc.ts';

type Param =
  | 'plumeWidth'
  | 'passSpeed'
  | 'mistDensity'
  | 'passSpan'
  | 'dipDepth'
  | 'planeScale'
  | 'fieldHeight'
  | 'dropCount';

/**
 * A small crop duster plane drops low over a wheat field, trailing a fine spray plume behind
 * its belly that hangs over the stalks before thinning and settling onto the tops of the wheat.
 * `calm` is the reduced-motion version.
 */
function cropDusterSpray(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const plumeW = fx.p.plumeWidth;
  const speed = fx.p.passSpeed;
  const span = fx.p.passSpan * k;
  const dip = fx.p.dipDepth * k;
  const pScale = fx.p.planeScale * k;
  const fieldH = fx.p.fieldHeight * k;
  const dur = fx.duration;

  // Temper chunk enlargement on large mist puffs in flat themes and give soft themes a lush cloud.
  const puffChunk = (fx.look.edge > 0.2 ? 1.44 : 1.0) / Math.sqrt(fx.look.chunk);

  // Flight timing: the aircraft sweeps briskly across the field (controlled by passSpeed),
  // leaving the spray plume hanging and settling onto the wheat tops before clearing cleanly by 1.62 s.
  const passDur = Math.min(dur * 0.62, Math.max(0.56, 0.94 / speed));
  const fieldDur = dur * 0.87;
  const fieldY = -0.92 * k;
  const skimY = fieldY + fieldH * 0.95 + 0.34 * k;

  // Low-pass swoop flight trajectory along +x (p in 0..1 across passDur):
  // enters high on left, swoops low right over the wheat tops, and climbs cleanly away on right.
  const flightPos = (p: number): readonly [number, number] => {
    const t = clamp01(p);
    const x = -span * 0.96 + span * 1.92 * t;
    const u = t * 2 - 1;
    const y = skimY + dip * u * u * (t > 0.5 ? 1.18 : 0.95);
    return [x, y];
  };

  // Analytic tangent pitch angle so the crop duster noses down into the pass and pitches up on climb-out.
  const flightPitch = (p: number): number => {
    const t = clamp01(p);
    const u = t * 2 - 1;
    const dx = span * 1.92;
    const dy = dip * 4 * u * (t > 0.5 ? 1.18 : 0.95);
    return Math.atan2(dy, dx) * (calm ? 0.55 : 0.88);
  };

  const fieldEntry = (u: number): number => (u < 0.07 ? 0.86 + 0.14 * ease.outCubic(u / 0.07) : 1);
  const fieldAlpha = keys([0, 0], [0.06, 1], [0.83, 1], [0.95, 0], [1, 0]);

  // 1. Waving wheat field along the lower horizon, bending under the plane's prop wash
  // and brightening with a fine mist sheen as the spray settles onto the stalks.
  fx.shape(wheatField, {
    name: 'wheatField',
    at: 0,
    dur: fieldDur,
    pos: [0, fieldY],
    size: [(u) => span * 1.06 * 1.24 * fieldEntry(u), (u) => fieldH * 1.24 * fieldEntry(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: fieldAlpha,
    glow: 0.32,
    p: {
      washX: (u) => {
        const tSec = u * fieldDur;
        const p = clamp01(tSec / passDur);
        return -1.15 + 2.30 * p;
      },
      sway: (u) => (calm ? 0.25 : 0.85) * u,
      mist: (u) => {
        const tSec = u * fieldDur;
        const settleStart = passDur * 0.42;
        if (tSec < settleStart) return 0.12;
        return 0.12 + 0.92 * ease.outCubic(clamp01((tSec - settleStart) / (fieldDur * 0.52)));
      },
      bloom: 0.42,
    },
  });

  // 2. Belly spray plume ribbon streaming behind the plane's belly boom, hanging over the stalks
  // and sinking gently down toward the wheat tops before thinning away cleanly.
  const ribbonDur = Math.min(dur * 0.85, passDur + 0.72);
  fx.ribbon({
    name: 'sprayRibbon',
    at: 0.04,
    dur: ribbonDur,
    path: (s, u) => {
      const [px, py] = flightPos(s);
      const tSec = u * ribbonDur;
      const passAtS = s * passDur;
      const ageAfterPass = Math.max(0, tSec - passAtS);
      const sink = Math.min(0.52 * k, ageAfterPass * (calm ? 0.26 : 0.42) * k);
      const driftWave = Math.sin(s * 9.0 + u * 3.5) * 0.04 * k * (calm ? 0.3 : 1.0);
      return [px - 0.24 * pScale, py - 0.18 * pScale - sink + driftWave];
    },
    head: (u) => clamp01((u * ribbonDur + 0.02) / passDur),
    tail: (u) => ease.in(clamp01((u - 0.44) / 0.56)),
    width: (u) => (0.18 + 0.20 * plumeW) * k * keys([0, 0.35], [0.22, 1.0], [0.66, 0.86], [0.95, 0], [1, 0])(u),
    taper: (s) => Math.sin(clamp01(s) * Math.PI * 0.92 + 0.08),
    color: ['accent', 'core', 'primary'],
    alpha: keys([0, 0], [0.12, 0.95], [0.64, 0.82], [0.94, 0], [1, 0]),
    glow: 0.74,
    segments: 26,
  });

  // 3. Delicate upper wingtip vortex slipstream ribbon curling behind the plane as it pulls up.
  const vortexDur = Math.min(dur * 0.72, passDur + 0.42);
  fx.ribbon({
    name: 'vortexTrail',
    at: 0.06,
    dur: vortexDur,
    path: (s, u) => {
      const [px, py] = flightPos(s);
      const curl = Math.sin(s * 12.0 - u * (calm ? 3.0 : 8.5)) * 0.06 * k;
      return [px - 0.32 * pScale, py + 0.18 * pScale + curl];
    },
    head: (u) => clamp01((u * vortexDur + 0.04) / passDur),
    tail: (u) => ease.inOut(clamp01((u - 0.24) / 0.76)),
    width: (u) => (0.068 + 0.048 * plumeW) * k * bump(0.36)(u),
    taper: (s) => Math.sin(s * Math.PI),
    color: ['primary', 'core', 'accent'],
    alpha: keys([0, 0], [0.16, 0.88], [0.68, 0.62], [1, 0]),
    glow: 0.84,
    segments: 22,
  });

  fx.light({
    name: 'sprayRibbon',
    at: 0.08,
    dur: ribbonDur * 0.86,
    pos: [0, skimY],
    color: 'accent',
    intensity: keys([0, 0], [0.35, calm ? 0.75 : 1.25], [1, 0]),
    radius: 3.8 * k,
  });

  // 4. Hanging fine mist puffs emitted strictly in 4 sequential segments BEHIND the passing aircraft
  // so no mist ever spawns ahead of the plane, then settling gently onto the wheat tops under gravity.
  const segCount = 4;
  const maxEnd = dur * 0.86; // 1.59 s: cleanly gone well before pixel-art's 1.68 s frame
  for (let i = 0; i < segCount; i += 1) {
    const p0 = 0.08 + (i / segCount) * 0.80;
    const p1 = 0.08 + ((i + 1) / segCount) * 0.80;
    const [x0, y0] = flightPos(p0);
    const [x1, y1] = flightPos(p1);
    const segAt = p0 * passDur + 0.04;
    const segEmit = (p1 - p0) * passDur;
    const avail = Math.max(0.42, maxEnd - (segAt + segEmit));
    const puffLife = Math.min(0.92, avail);

    fx.sprites({
      name: 'sprayPlume',
      sprite: 'puff',
      at: segAt,
      emit: segEmit,
      count: (fx.p.mistDensity / segCount) * n,
      life: [puffLife * 0.68, puffLife],
      from: { shape: 'line', from: [x0 - 0.18 * pScale, y0 - 0.16 * pScale], to: [x1 - 0.18 * pScale, y1 - 0.16 * pScale] },
      dir: Math.PI,
      spread: calm ? 0.55 : 0.95,
      speed: calm ? [0.16 * k, 0.50 * k] : [0.28 * k, 0.88 * k],
      drag: 2.1,
      gravity: (calm ? 0.95 : 1.55) * k,
      size: [0.19 * plumeW * k * puffChunk, 0.34 * plumeW * k * puffChunk],
      sizeOver: keys([0, 0.32], [0.26, 1.08], [0.72, 0.92], [1, 0.04]),
      rot: [0, 6.28],
      spin: calm ? [-0.35, 0.35] : [-1.1, 1.1],
      wobble: { amp: calm ? 0.02 : 0.06, freq: 1.5 },
      color: ['core', 'accent', 'primary', 'secondary'],
      alpha: 0.94,
      alphaOver: fade(0.15, 0.34),
      glow: 0.58,
    });

    // 5. Fine shimmering spray droplets raining down behind the plane onto the wheat heads under real gravity.
    if (fx.p.dropCount >= 1) {
      const dropLife = Math.min(0.84, Math.max(0.38, maxEnd - (segAt + segEmit) - 0.04));
      fx.sprites({
        name: 'mistDrops',
        sprite: 'mote',
        at: segAt + 0.02,
        emit: segEmit,
        count: ((fx.p.dropCount * 0.62) / segCount) * n,
        life: [dropLife * 0.62, dropLife],
        from: { shape: 'line', from: [x0 - 0.16 * pScale, y0 - 0.18 * pScale], to: [x1 - 0.16 * pScale, y1 - 0.18 * pScale] },
        dir: -Math.PI / 2,
        spread: calm ? 0.75 : 1.25,
        speed: calm ? [0.15 * k, 0.48 * k] : [0.25 * k, 0.85 * k],
        drag: 1.6,
        gravity: (calm ? 1.65 : 2.65) * k,
        size: [0.058 * k, 0.098 * k],
        sizeOver: keys([0, 0.45], [0.24, 1], [0.76, 0.84], [1, 0]),
        color: ['core', 'accent', 'primary'],
        alphaOver: fall(0.52, ease.out),
        glow: 0.84,
      });

      fx.sprites({
        name: 'mistDrops',
        sprite: 'drop',
        at: segAt + 0.03,
        emit: segEmit,
        count: ((fx.p.dropCount * 0.38) / segCount) * n,
        life: [dropLife * 0.54, dropLife * 0.88],
        from: { shape: 'line', from: [x0 - 0.16 * pScale, y0 - 0.20 * pScale], to: [x1 - 0.16 * pScale, y1 - 0.20 * pScale] },
        dir: -Math.PI / 2,
        spread: calm ? 0.55 : 1.0,
        speed: calm ? [0.18 * k, 0.52 * k] : [0.30 * k, 0.90 * k],
        drag: 1.4,
        gravity: (calm ? 1.95 : 3.10) * k,
        size: [0.056 * k, 0.090 * k],
        rot: 'velocity',
        sizeOver: fall(0.45),
        color: ['accent', 'core', 'secondary'],
        alphaOver: fall(0.50),
        glow: 0.68,
      });
    }
  }

  // 6. Bold side-profile crop duster aircraft gliding smoothly along the low-pass dip arc
  // (drawn on top as an fx.shape so wind/lift never pushes the aircraft off its spray path).
  const planeW = 0.72 * pScale;
  const planeH = 0.44 * pScale;
  fx.shape(cropDusterPlane, {
    name: 'plane',
    at: 0,
    dur: passDur,
    pos: (u) => {
      const [px, py] = flightPos(u);
      return [px, py];
    },
    size: [planeW * 1.28, planeH * 1.28],
    rot: (u) => flightPitch(u),
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: keys([0, 0], [0.07, 1], [0.87, 1], [0.98, 0], [1, 0]),
    glow: 0.65,
    p: {
      prop: (u) => u,
      bloom: 0.56,
    },
  });

  // Low-pass engine buzz and spray-boom hiss audio cues.
  if (!calm) {
    fx.feel({ at: passDur * 0.42, shake: 0.06 });
  }
  fx.sound('whoosh', { at: 0.06, pitch: 0.78, volume: 0.60 });
  fx.sound('sweep', { at: passDur * 0.25, pitch: 1.25, volume: 0.48 });
  fx.sound('sparkle', { at: passDur * 0.82, pitch: 1.08, volume: 0.28 });
}

export default defineEffect({
  id: 'smoke.crop-duster-spray-arc',
  title: 'Crop Duster Spray Arc',
  category: 'smoke',
  source: 'crop-duster-spray-arc/wheatfield-low-pass-plume',
  use: 'Play for a low-pass flyover laying a hanging mist trail across fields, an aerial spray sweep, or a rural horizon pass.',
  find: {
    en: ['crop duster', 'spray arc', 'wheat field', 'low pass', 'mist plume', 'yellow plane', 'aerial spray'],
    zh: ['农用飞机', '低空喷洒', '麦田雾带', '喷雾弧线', '黄色小飞机', '播洒烟雾'],
  },
  events: ['dash', 'attack.shoot', 'spawn'],
  timing: 'once',
  duration: 1.85,
  extent: 2.6,
  extentMax: 3.85,
  center: [0, -0.10],
  elemental: true,
  params: {
    plumeWidth: {
      default: 1.0,
      min: 0.45,
      max: 1.75,
      about: 'Thickness of the white spray plume and hanging mist puffs trailed behind the plane.',
    },
    passSpeed: {
      default: 1.0,
      min: 0.6,
      max: 1.65,
      about: 'How briskly the crop duster sweeps across the wheat field from left to right.',
    },
    mistDensity: {
      default: 28,
      min: 8,
      max: 52,
      about: 'How many hanging spray-mist puffs fill the plume before settling onto the wheat tops.',
    },
    passSpan: {
      default: 2.15,
      min: 1.4,
      max: 2.85,
      about: 'Half-width of the low-pass flight run and wheat field across the frame in units.',
    },
    dipDepth: {
      default: 0.72,
      min: 0.25,
      max: 1.15,
      about: 'How deeply the crop duster swoops down toward the wheat stalks before pulling up.',
    },
    planeScale: {
      default: 1.0,
      min: 0.65,
      max: 1.45,
      about: 'Size of the side-profile crop duster aircraft.',
    },
    fieldHeight: {
      default: 0.54,
      min: 0.30,
      max: 0.78,
      about: 'Height of the swaying wheat field stalks along the bottom of the frame.',
    },
    dropCount: {
      default: 24,
      min: 0,
      max: 56,
      about: 'How many fine shimmering spray droplets settle down onto the wheat tops; 0 for none.',
    },
  },
  variants: {
    goldenHarvest: {
      about: 'Classic yellow crop duster over sunlit golden wheat, trailing a thick creamy-white mist plume.',
      colors: ['#ffd23f', '#a66b1e', '#f2f9ff', '#ffffff'],
      params: { plumeWidth: 1.25, mistDensity: 40, dipDepth: 0.86, dropCount: 36 },
    },
    dawnDew: {
      about: 'Early morning indigo-and-cyan pass: slow wide glide laying a delicate pale mist veil over tall stalks.',
      colors: ['#7ec8ff', '#2e5280', '#d4fff5', '#ffffff'],
      params: { passSpeed: 0.68, passSpan: 2.6, plumeWidth: 1.4, fieldHeight: 0.70, mistDensity: 36 },
    },
    sunsetDust: {
      about: 'Brisk late-afternoon amber pass: fast low swoop kicking up a warm coral-gold spray arc and dense droplets.',
      colors: ['#ff884d', '#8c3124', '#ffe299', '#fff7e6'],
      params: { passSpeed: 1.48, dipDepth: 1.05, planeScale: 1.3, dropCount: 48, plumeWidth: 0.85 },
    },
    highSkim: {
      about: 'A quick shallow skim with a compact plane, thin spray ribbon and no heavy falling droplets.',
      scale: 0.85,
      params: { dipDepth: 0.30, plumeWidth: 0.55, planeScale: 0.75, mistDensity: 12, dropCount: 0 },
      parts: { vortexTrail: { off: true } },
    },
  },
  build(fx) {
    cropDusterSpray(fx, false);
  },
  reduced(fx) {
    cropDusterSpray(fx, true);
  },
});
