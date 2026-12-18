import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { fogCloakDrape, pewterClasp } from '../../shapes/smoke-fog-cloak-unbind.ts';

type Params =
  | 'claspTension'
  | 'wispCount'
  | 'releaseSpeed'
  | 'cloakSpan'
  | 'wispCurl'
  | 'claspSize'
  | 'breathGlow'
  | 'vapourPuffs';

const UP = Math.PI / 2;
const DOWN = -Math.PI / 2;
const DURATION = 1.25;

/** Shared builder for both normal and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const tension = fx.p.claspTension;
  const speed = fx.p.releaseSpeed;
  const span = fx.p.cloakSpan;
  const curl = fx.p.wispCurl;
  const claspSc = fx.p.claspSize;
  const breath = fx.p.breathGlow;
  const k = Math.sqrt(fx.intensity);
  const chunk = fx.look.chunk;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Higher clasp tension holds a brief poised beat before snapping open faster; releaseSpeed governs unwind rate.
  const snapAt = Math.min(0.24, Math.max(0.06, (0.09 + 0.065 * tension) / Math.sqrt(speed)));
  const unbindDur = Math.max(0.32, Math.min(0.76, 0.56 / speed));
  const claspY = 0.41 * span;

  const unbindCurve = (u: number): number => {
    const start = snapAt / DURATION;
    if (calm) return 0.38 + 0.52 * ease.out(u);
    if (u <= start) return 0.05 * (u / Math.max(start, 0.01));
    return Math.min(1, 0.05 + 0.95 * ease.outCubic((u - start) / unbindDur));
  };

  const flatThin = (u: number): number => {
    if (!flat) return 1;
    if (u >= 0.86) return 0;
    if (u <= 0.68) return 1;
    return 1 - ease.in((u - 0.68) / 0.18);
  };
  const flatQuad = (u: number): number => (flat && u >= 0.88 ? 0 : 1);

  // ---- 1. Parting layered mist-cloth cloak mantle (`cloakDrape`) ----
  const drapeW = span * 1.16;
  const drapeH = span * 1.06;
  fx.shape(fogCloakDrape, {
    name: 'cloakDrape', dur: DURATION * 0.92,
    size: [(u) => drapeW * flatQuad(u), (u) => drapeH * flatQuad(u)],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: soft ? 0.55 : 0,
    alpha: flat ? 1 : keys([0, 0.52], [0.1, 0.96], [0.7, 0.84], [0.96, 0], [1, 0]),
    p: {
      unbind: unbindCurve,
      curl,
      thin: flatThin,
      scale: 1,
    },
  });

  // ---- 2. Cold breath release flash & elliptical collar-snap wave (`claspFlash`) ----
  const flashSize = span * (0.54 + 0.22 * tension);
  if (soft) {
    fx.shape(glow, {
      name: 'claspFlash', at: snapAt * 0.85, dur: DURATION * 0.54, pos: [0, claspY],
      size: [flashSize * 0.96, flashSize * 0.68], color: 'primary', color2: 'core', glow: 0.95,
      alpha: (u) => Math.min(0.95, (0.48 + 0.36 * breath) * keys([0, 0], [0.18, 0.94], [1, 0])(u)),
      p: { power: 1.65 },
    });
    fx.shape(ring, {
      name: 'claspFlash', at: snapAt, dur: DURATION * 0.38, pos: [0, claspY],
      size: [flashSize * 1.02, flashSize * 0.54], color: 'primary', color2: 'core', glow: 0.9,
      alpha: (u) => Math.min(0.92, (0.55 + 0.3 * breath) * keys([0, 0], [0.14, 0.9], [0.72, 0.3], [1, 0])(u)),
      p: { radius: ramp(0.18, 0.88, ease.outCubic), width: ramp(0.12, 0.02, ease.out), bloom: 0.85 },
    });
  } else {
    fx.shape(solidRing, {
      name: 'claspFlash', at: snapAt, dur: DURATION * 0.34, pos: [0, claspY],
      size: [(u) => flashSize * 0.92 * (u >= 0.88 ? 0 : 1), (u) => flashSize * 0.48 * (u >= 0.88 ? 0 : 1)],
      color: 'primary', color2: 'core', glow: 0,
      p: {
        radius: ramp(0.2, 0.86, ease.outCubic),
        width: keys([0, 0], [0.12, Math.max(0.11 * Math.sqrt(chunk) * (0.75 + 0.25 * breath), pix ? 0.145 : 0)], [0.6, 0.08], [0.86, 0], [1, 0]),
      },
    });
  }
  fx.light({
    name: 'claspFlash', at: snapAt * 0.7, dur: DURATION * 0.72, pos: [0, claspY],
    color: 'primary', radius: span * 2.4,
    intensity: (u) => (0.55 + 0.65 * breath) * keys([0, 0.2], [0.22, 1.15], [0.76, 0.42], [1, 0])(u),
  });

  // ---- 3. Soft vapour breath puffs lifting off the loosened shoulders (`vapourPuffs`) ----
  // Drawn behind the pewter clasp so the ornate halves read crisply as they snap open; buoyant negative gravity lifts mist.
  const puffCount = Math.round(fx.p.vapourPuffs * k);
  const puffSizeOver = pix
    ? keys([0, 0.65], [0.22, 1], [0.7, 0.82], [0.82, 0], [1, 0])
    : flat
      ? keys([0, 0.55], [0.22, 1], [0.72, 0.78], [0.84, 0], [1, 0])
      : keys([0, 0.4], [0.24, 1], [0.78, 1.15], [1, 0.25]);
  fx.sprites({
    name: 'vapourPuffs', at: snapAt * 0.9, sprite: 'puff', count: puffCount, emit: 0.26,
    life: [0.38, 0.64],
    from: { shape: 'line', from: [-span * 0.62, -span * 0.04], to: [span * 0.62, -span * 0.04] },
    dir: UP, spread: calm ? 0.65 : 1.45,
    speed: calm ? [0.22, 0.48] : [0.42, 0.95], gravity: -1.15, drag: 1.25,
    size: pix ? [0.13, 0.20] : [0.14, 0.24],
    sizeOver: puffSizeOver, alphaOver: flat ? undefined : fade(0.12, 0.42),
    wobble: calm ? undefined : { amp: 0.1 * curl, freq: 1.7 },
    color: ['secondary', 'primary', 'core'], glow: soft ? 0.52 : 0,
  });

  // ---- 4. Curling vapour ribbons unwinding off the loosened shoulders & sleeves (`wispRibbons`) ----
  const ribWBase = Math.max(0.095 * (0.72 + 0.28 * curl) * (flat ? Math.sqrt(chunk) : 1), pix ? 0.13 : 0);
  const ribSpecs: readonly { side: number; yOff: number; sweep: number; amp: number; delay: number }[] = [
    { side: -1, yOff: 0.26, sweep: 1.18, amp: 0.28, delay: 0.0 },
    { side: 1, yOff: 0.26, sweep: 1.18, amp: 0.28, delay: 0.0 },
    { side: -1, yOff: -0.20, sweep: 1.08, amp: 0.32, delay: 0.05 },
    { side: 1, yOff: -0.20, sweep: 1.08, amp: 0.32, delay: 0.05 },
  ];
  for (let i = 0; i < ribSpecs.length; i += 1) {
    const r = ribSpecs[i]!;
    const rDur = DURATION * Math.max(0.58, Math.min(0.80, 0.72 / Math.sqrt(speed)));
    fx.ribbon({
      name: 'wispRibbons', at: snapAt + r.delay, dur: rDur, segments: 18,
      path: (s) => {
        const wavePhase = s * Math.PI * (1.35 + 0.65 * curl);
        const x = r.side * span * (0.22 + r.sweep * 0.92 * s + Math.sin(wavePhase) * 0.10 * curl * s);
        const y = r.yOff * span + (0.36 * s - 0.10 * s * s) * span + Math.sin(wavePhase - 0.55) * r.amp * span * (0.55 + 0.35 * curl) * (0.4 + 0.6 * s);
        return [x, y];
      },
      head: (u) => (calm ? 0.88 : ease.outCubic(Math.min(1, u / 0.52))),
      tail: (u) => (calm ? 0.12 : ease.in(Math.max(0, (u - 0.24) / 0.66))),
      width: (u) => {
        if (flat) return ribWBase * keys([0, 0], [0.14, 1], [0.68, 0.74], [0.85, 0], [1, 0])(u);
        return ribWBase * keys([0, 0], [0.14, 1.08], [0.76, 0.38], [1, 0])(u);
      },
      taper: (s) => Math.sin(s * Math.PI) ** 0.55,
      color: i < 2 ? ['accent', 'core'] : ['primary', 'core'],
      alpha: flat ? keys([0, 1], [0.85, 1], [0.87, 0]) : keys([0, 0.94], [0.76, 0.66], [1, 0]),
      glow: soft ? 0.86 : 0,
    });
  }

  // ---- 5. Ornate twin-leaf pewter clasp snapping open cleanly at the collar (`clasp`) ----
  const claspW = span * 0.56 * claspSc;
  const claspH = span * 0.38 * claspSc;
  fx.shape(pewterClasp, {
    name: 'clasp', dur: DURATION * 0.78, pos: [0, claspY],
    size: [(u) => claspW * flatQuad(u), (u) => claspH * flatQuad(u)],
    color: 'accent', color2: 'primary', color3: 'core', glow: soft ? 0.78 : 0,
    alpha: flat ? 1 : keys([0, 0.82], [0.14, 1], [0.68, 0.88], [0.95, 0], [1, 0]),
    p: {
      open: (u) => {
        const s = snapAt / (DURATION * 0.78);
        if (calm) return 0.25 + 0.65 * ease.out(u);
        if (u <= s) return 0;
        return Math.min(1, ease.outCubic((u - s) / Math.max(0.26, 0.5 / (speed * (0.7 + 0.3 * tension)))));
      },
      thin: flatThin,
      scale: 1,
    },
  });

  // ---- 6. Curling loose cloak wisps & mist shreds sliding down the sleeves (`cloakWisps`) ----
  // Real downward gravity lets loosened sleeve droplets and fabric wisps slide and settle naturally.
  const wispTotal = Math.round(fx.p.wispCount * k);
  const wispSizeOver = pix
    ? keys([0, 0.75], [0.2, 1], [0.72, 0.8], [0.82, 0], [1, 0])
    : flat
      ? keys([0, 0.65], [0.2, 1], [0.74, 0.74], [0.84, 0], [1, 0])
      : fall(0.45);
  fx.sprites({
    name: 'cloakWisps', at: snapAt + 0.03, sprite: 'mote', count: wispTotal, emit: 0.28,
    life: [0.36, 0.62],
    from: { shape: 'box', w: span * 1.15, h: span * 0.65 },
    dir: DOWN, spread: calm ? 0.55 : 1.4,
    speed: calm ? [0.22, 0.52] : [0.45, 1.05], gravity: 2.1, drag: 1.15,
    size: [0.065, 0.115], sizeOver: wispSizeOver, alphaOver: flat ? undefined : fade(0.1, 0.36),
    wobble: calm ? undefined : { amp: 0.12 * curl, freq: 2.1 },
    color: ['core', 'accent'], glow: soft ? 0.88 : 0,
  });

  // ---- Audio and release feel ----
  fx.sound('coin', { at: snapAt, pitch: 0.72 + 0.16 * tension, volume: 0.72 });
  fx.sound('whoosh', { at: snapAt + 0.04, pitch: 0.82, volume: 0.62 });
  fx.sound('sparkle', { at: snapAt + 0.1, pitch: 1.08, volume: 0.45 });

  if (!calm) {
    fx.feel({ at: snapAt, shake: Math.min(0.18, 0.07 * tension), zoom: 0.015 });
  }
}

export default defineEffect({
  id: 'smoke.fog-cloak-unbind',
  title: 'Fog Cloak Unbind',
  category: 'smoke',
  kind: 'vapour',
  objects: ['cloakDrape', 'clasp'],
  use: 'A twin-leaf pewter shoulder clasp snaps open, releasing a layered mist-cloth cloak that parts across the shoulders and unravels into curling vapour ribbons and wisps.',
  find: {
    en: ['fog cloak', 'cloak unbind', 'pewter clasp', 'mist mantle', 'vapour wisps', 'shed cloak', 'fog unravel', 'shroud release'],
    zh: ['雾袍解扣', '锡扣弹开', '迷雾披风', '烟雾缕', '解开斗篷'],
  },
  events: ['teleport.out', 'debuff.clear', 'charge.release'],
  timing: 'once',
  duration: DURATION,
  extent: 1.95,
  // At max cloakSpan (2.1) and wispCurl (1.8), curling ribbons reach ~3.1 units and settling wisps stay within 3.35 units.
  extentMax: 3.35,
  elemental: true,
  source: 'fog-cloak-unbind/skerrow-pewter-clasp-release',
  params: {
    claspTension: {
      default: 1, min: 0.4, max: 1.8,
      about: 'How tightly the pewter clasp holds before snapping open, scaling the release burst and brief pre-snap beat.',
    },
    wispCount: {
      default: 18, min: 0, max: 40,
      about: 'Curling vapour wisps and mist motes breaking off the loosened cloak sleeves; 0 for none.',
    },
    releaseSpeed: {
      default: 1, min: 0.55, max: 1.75,
      about: 'How rapidly the fog cloak unbinds, parts across the shoulders and unwinds into curling mist.',
    },
    cloakSpan: {
      default: 1.35, min: 0.85, max: 2.1,
      about: 'Overall shoulder width and drape reach of the unbinding fog cloak in units.',
    },
    wispCurl: {
      default: 1, min: 0.35, max: 1.8,
      about: 'Tightness and sweeping arc of the curling vapour ribbons unwinding off the cloak edges.',
    },
    claspSize: {
      default: 1, min: 0.6, max: 1.7,
      about: 'Scale of the ornate twin-leaf pewter clasp at the shoulder collar.',
    },
    breathGlow: {
      default: 1, min: 0.3, max: 1.9,
      about: 'Brightness of the cold unbinding shimmer and vapour breath released as the clasp gives way.',
    },
    vapourPuffs: {
      default: 14, min: 0, max: 32,
      about: 'Soft clouds of rising cloak mist lifting off the shoulders during unbind; 0 for none.',
    },
  },
  variants: {
    fenSilver: {
      about: 'Cold moorland twilight: pale silver pewter clasp, slate-blue mist cloak, crisp cyan shimmer and curling wisps.',
      colors: ['#7dd3fc', '#334155', '#e2e8f0'],
      params: { claspTension: 1.3, wispCount: 28, wispCurl: 1.35 },
    },
    heathDusk: {
      about: 'Autumn heather dusk: deep violet cloak folds parting over warm amber-gold inner glow at an unhurried pace.',
      colors: ['#fbbf24', '#4c1d95', '#f5d0fe'],
      params: { releaseSpeed: 0.72, breathGlow: 1.5, vapourPuffs: 24 },
      speed: 0.85,
    },
    galeSnap: {
      about: 'Sudden wind-ripped unbind: high clasp tension snapping wide in a swift compact burst with tightly curled ribbons.',
      params: { claspTension: 1.7, releaseSpeed: 1.65, cloakSpan: 1.05, wispCurl: 1.6 },
      speed: 1.25,
    },
    royalMantle: {
      about: 'Grand sweeping fog mantle: broad ceremonial shoulder drape with an oversized ornate clasp and heavy vapour clouds.',
      params: { cloakSpan: 1.95, claspSize: 1.55, breathGlow: 1.65, vapourPuffs: 26, wispCount: 28 },
    },
    shadowStretch: {
      about: 'Four dark shadows stretch out to either side and dissolve into a bank of rising grey fog.',
      colors: ['#242536', '#101322', '#393746', '#646779'],
      speed: 0.63, glow: 0,
      params: { claspTension: 0.4, releaseSpeed: 0.68, cloakSpan: 1.52, wispCurl: 0.35, wispCount: 0, vapourPuffs: 32 },
      parts: {
        clasp: { off: true }, claspFlash: { off: true }, cloakDrape: { off: true },
        wispRibbons: { blend: 'multiply', size: 5.4, stretch: [0.9, 0.36], speed: 1.18 },
        vapourPuffs: { colors: ['#849099', '#626e7b', '#9aa4a9', '#b2b9bb'], size: 3.8, stretch: [1.68, 1], delay: 0.14 },
      },
    },
    smokeRelease: {
      about: 'Thin grey smoke curls outward after release and fades into rising wisps.',
      colors: ['#89949c', '#66717c', '#a4afb5', '#c5cdd0'],
      glow: 0, speed: 0.74,
      params: { claspTension: 0.4, releaseSpeed: 1.22, cloakSpan: 0.9, wispCurl: 1.45, wispCount: 0, vapourPuffs: 17 },
      parts: {
        clasp: { off: true }, claspFlash: { off: true }, cloakDrape: { off: true },
        wispRibbons: { colors: ['#606d75', '#464e55', '#778188', '#9ca7ad'], size: 0.85, stretch: [0.83, 1] },
        vapourPuffs: { size: 1.85, stretch: [0.95, 1.65], speed: 0.85 },
      },
    },
    silkVeil: {
      about: 'Whisper-light clasp release: slender parted mantle and curling ribbons with no billowing mist puffs or stray motes.',
      params: { vapourPuffs: 0, wispCount: 0, wispCurl: 1.45, claspTension: 1.2 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
