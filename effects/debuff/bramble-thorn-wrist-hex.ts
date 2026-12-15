import { defineEffect, ease, fade, keys, pulse } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { brambleCuff, wristSigil } from '../../shapes/debuff-bramble-thorn-wrist-hex.ts';

type Param =
  | 'coilTurns'
  | 'spiralSpeed'
  | 'thornSpacing'
  | 'cuffSize'
  | 'vineWidth'
  | 'breathPulse'
  | 'dewGlints'
  | 'leafShed';

/** One seamless breathing spiral loop (5/3 s is an exact whole number of frames at both 12 fps pixel and 15 fps toon). */
const PERIOD = 5 / 3;
/** Seconds the hex cuff takes to shrink cleanly away after stop(). */
const RELEASE = 0.5;

/** Clean scale-down close curve over release e in 0..1 so flat themes leave zero grey ghosts. */
function closeIn(e: number): number {
  const s = 1 - ease.in(Math.min(1, e / 0.78));
  return s < 0.08 ? 0 : s;
}

/** Build the spiraling thorned bramble wrist cuff, rotating hex collar, creeping tendrils, climbing sap ripple, glints and leaves. */
function buildBrambleWristHex(fx: Fx<Param>, calm: boolean): void {
  const turns = Math.max(2, Math.round(fx.p.coilTurns));
  const speedInt = Math.max(1, Math.round(fx.p.spiralSpeed));
  const thorns = Math.max(3, Math.round(fx.p.thornSpacing));
  const cuffS = fx.p.cuffSize;
  const vineW = fx.p.vineWidth;
  const breath = calm ? fx.p.breathPulse * 0.35 : fx.p.breathPulse;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Per-part recolour helper so single-part recolours clearly show the requested colour.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const quadW = 1.24 * cuffS * k;
  const quadH = 1.48 * cuffS * k;
  const cy = 0.06 * k;

  const phaseAt = (u: number): number => u * speedInt;
  const closeRibbonSize = (e: number): number => {
    const s = 1 - ease.in(Math.min(1, e / 0.65));
    return s < 0.08 ? 0 : s;
  };
  const closeRibbonAlpha = flat ? keys([0, 1], [0.6, 1], [0.65, 0]) : keys([0, 1], [0.65, 0]);
  const shrinkOut = { size: keys([0, 1], [0.42, 0]) };

  // ---- 1. Foreshortened rotating thorned hex collar ring snugly hugging the wrist base.
  fx.shape(wristSigil, {
    name: 'wristSigil',
    at: 0,
    pos: [0, cy - 0.55 * quadH],
    size: [0.92 * cuffS * k, 0.34 * cuffS * k],
    color: own('wristSigil') ? 'primary' : 'accent',
    color2: 'secondary',
    color3: hot('wristSigil'),
    alpha: 1,
    glow: 0.68,
    p: {
      spin: (u) => u * speedInt * Math.PI * 2,
      spikes: thorns,
      bloom: soft ? 0.68 : 0,
    },
    close: flat ? { size: closeIn } : { size: closeIn, alpha: keys([0, 1], [0.8, 0]) },
  });

  // ---- 2. Main 3D-layered spiraling bramble vine cuff with continuous front/back coils and curved outer thorns.
  fx.shape(brambleCuff, {
    name: 'vineCuff',
    at: 0,
    pos: [0, cy],
    size: [quadW, quadH],
    color: 'primary',
    color2: 'secondary',
    color3: own('vineCuff') ? 'primary' : 'accent',
    alpha: 1,
    glow: 0.54,
    p: {
      phase: phaseAt,
      turns,
      thorns,
      thick: vineW,
      breath,
      bloom: soft ? 0.68 : 0,
    },
    close: flat ? { size: closeIn } : { size: closeIn, alpha: keys([0, 1], [0.8, 0]) },
  });

  // ---- 3. Twin creeping outer bramble tendrils coiling gracefully around the outside of the wrist cuff.
  const tendrilW = (flat ? 0.068 : 0.054) * (0.65 + 5.2 * vineW) * cuffS * k;
  const tendrilTaper = (s: number): number => Math.sin(Math.min(1, Math.max(0, s)) * Math.PI) ** 0.52;
  const tendrilSpecs: readonly { phaseOff: number; radMul: number; paint: readonly Role[] }[] = [
    { phaseOff: 0, radMul: 0.44, paint: ['accent', 'primary', hot('tendrilRibbons')] },
    { phaseOff: 0.5, radMul: 0.5, paint: ['secondary', 'accent', hot('tendrilRibbons')] },
  ];

  tendrilSpecs.forEach((spec) => {
    const paint: readonly Role[] = own('tendrilRibbons') ? ['primary', 'secondary', 'primary'] : spec.paint;
    const tendrilPath = (s: number, u: number): Vec2 => {
      const ang = (s * turns * 0.72 + spec.phaseOff - u * speedInt) * Math.PI * 2;
      const breathR = 1 + 0.14 * breath * Math.sin(u * speedInt * Math.PI * 2 + s * 4);
      const rad = spec.radMul * breathR * quadW;
      const x = Math.sin(ang) * rad;
      const y = cy + (-0.5 + 1.02 * s) * quadH + 0.06 * Math.cos(ang) * quadH;
      return [x, y];
    };
    fx.ribbon({
      name: 'tendrilRibbons',
      at: 0,
      path: tendrilPath,
      head: 1,
      tail: 0,
      width: tendrilW,
      taper: tendrilTaper,
      color: paint,
      alpha: flat ? 1 : 0.88,
      glow: 0.76,
      segments: 40,
      close: { size: closeRibbonSize, alpha: closeRibbonAlpha },
    });
  });

  // ---- 4. Luminous hex sap ripple climbing up the spiral vine stem once per cycle.
  const pulseW = (flat ? 0.075 : 0.062) * (0.65 + 0.35 * breath) * cuffS * k;
  const pulsePaint: readonly Role[] = own('sapPulse') ? ['primary', 'secondary', 'primary'] : [hot('sapPulse'), 'accent', 'primary'];
  const localPulseU = (u: number): number => (u * speedInt) % 1;
  fx.ribbon({
    name: 'sapPulse',
    at: 0,
    path: (s, u) => {
      const ang = (s * turns - u * speedInt) * Math.PI * 2;
      const rad = (0.34 + 0.08 * s + 0.05 * breath) * quadW;
      const x = Math.sin(ang) * rad;
      const y = cy + (-0.52 + 1.06 * s) * quadH + 0.05 * Math.cos(ang) * quadH;
      return [x, y];
    },
    head: (u) => ease.outCubic(Math.min(1, localPulseU(u) / 0.78)),
    tail: (u) => ease.in(Math.max(0, (localPulseU(u) - 0.18) / 0.78)),
    width: (u) => {
      const env = Math.sin(Math.min(1, localPulseU(u) / 0.94) * Math.PI);
      return env < 0.06 ? 0 : pulseW * env;
    },
    taper: tendrilTaper,
    color: pulsePaint,
    alpha: flat ? 1 : (u) => Math.sin(Math.min(1, localPulseU(u) / 0.94) * Math.PI),
    glow: 0.92,
    segments: 40,
    close: { size: closeRibbonSize, alpha: closeRibbonAlpha },
  });

  // ---- 5. Dew-light hex sparkles lifting off the breathing bramble thorns (buoyant negative gravity).
  fx.sprites({
    name: 'thornSparks',
    sprite: 'spark',
    rate: fx.p.dewGlints * n,
    life: [0.42, 0.82],
    from: { shape: 'box', w: 0.95 * quadW, h: 1.05 * quadH, at: [0, cy] },
    dir: Math.PI * 0.5,
    spread: 2.2,
    speed: calm ? [0.3, 0.65] : [0.55, 1.25],
    gravity: -1.35,
    drag: 2.0,
    size: pix ? [0.044, 0.08] : [0.052, 0.098],
    aspect: pix ? [1, 1.2] : [1.8, 3.2],
    sizeOver: keys([0, 0.45], [0.2, 1], [0.72, 0.68], [1, 0]),
    alphaOver: pix ? undefined : fade(0.08, 0.3),
    color: own('thornSparks') ? ['primary', 'secondary'] : [hot('thornSparks'), 'accent', 'primary'],
    glow: 0.9,
    close: shrinkOut,
  });

  // ---- 6. Tiny bramble leaves & petals fluttering downward off the tightening coils (real positive gravity).
  if (fx.p.leafShed >= 0.5) {
    fx.sprites({
      name: 'petalFlakes',
      sprite: 'petal',
      rate: fx.p.leafShed * n,
      life: [0.46, 0.88],
      from: { shape: 'box', w: 0.95 * quadW, h: 0.92 * quadH, at: [0, cy + 0.08 * quadH] },
      dir: -Math.PI * 0.5,
      spread: 1.35,
      speed: calm ? [0.24, 0.55] : [0.42, 0.95],
      gravity: 2.85,
      drag: 1.95,
      size: pix ? [0.054, 0.092] : [0.068, 0.125],
      rot: [0, Math.PI * 2],
      spin: calm ? [-1.5, 1.5] : [-4.8, 4.8],
      sizeOver: keys([0, 0.45], [0.18, 1], [0.76, 0.82], [1, 0]),
      alphaOver: pix ? undefined : fade(0.08, 0.28),
      wobble: { amp: calm ? 0.05 : 0.2, freq: 2.2 },
      color: own('petalFlakes') ? ['primary', 'secondary'] : ['secondary', 'primary'],
      glow: 0.46,
      close: shrinkOut,
    });
  }

  // ---- 7. Breathing wrist-hex light pool and soft coiled-vine hum audio.
  const hexBreath = pulse(speedInt);
  fx.light({
    name: 'light',
    at: 0,
    pos: [0, cy],
    color: 'accent',
    intensity: (u) => 0.42 + 0.48 * breath * hexBreath(u),
    radius: (1.55 + quadH * 1.15) * k,
  });

  fx.sound('sparkle', { at: 0.08, pitch: 0.84 + 0.12 * speedInt, volume: 0.42, loop: true });
}

export default defineEffect({
  id: 'debuff.bramble-thorn-wrist-hex',
  title: 'Bramble Thorn Wrist Hex',
  category: 'debuff',
  source: 'bramble-thorn-wrist-hex/thornwrist-spiral-wind',
  use: 'A thorned bramble vine spirals upward around a wrist in breathing helical coils with curved outer thorns, creeping tendrils, hex sap ripples and fluttering leaves.',
  find: {
    en: ['bramble hex', 'thorn wrist', 'vine coil', 'thorn curse', 'spiral vine', 'wrist bind', 'briar debuff', 'cursed vine'],
    zh: ['荆棘缠腕诅咒', '藤蔓缠绕', '荆棘诅咒', '螺旋藤蔓', '毒刺束缚', '蔷薇咒印'],
  },
  events: ['debuff.curse', 'debuff.slow', 'debuff.bleed'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 2.05,
  // At max params (cuffSize 1.75, coilTurns 5, breathPulse 1.85), spiraling bramble cuff, creeping tendrils and
  // fluttering petals stay within 3.2 units of center [0, 0.02].
  extentMax: 3.2,
  center: [0, 0.02],
  elemental: true,
  params: {
    coilTurns: { default: 3, min: 2, max: 5, about: 'Number of helical bramble vine turns spiraling up the wrist; rounded to a whole number.' },
    spiralSpeed: { default: 1, min: 1, max: 3, about: 'Full upward spiral turns and breathing hex ripples per loop cycle; rounded to a whole number so the loop has no jump.' },
    thornSpacing: { default: 6, min: 3, max: 11, about: 'Number of sharp curved bramble thorns spaced along each side of the spiral cuff; rounded to a whole number.' },
    cuffSize: { default: 1.25, min: 0.72, max: 1.75, about: 'Overall height and radius scale of the coiled bramble wrist cuff, in units.' },
    vineWidth: { default: 0.062, min: 0.036, max: 0.096, about: 'Thickness of the winding bramble vine stems across the wrist cuff.' },
    breathPulse: { default: 1, min: 0.2, max: 1.85, about: 'Depth of the rhythmic squeeze-and-breath ripple pulsing through the coils.' },
    dewGlints: { default: 16, min: 4, max: 38, about: 'Glowing dew-light hex sparkles lifting off the vine thorns per second.' },
    leafShed: { default: 12, min: 0, max: 30, about: 'Tiny bramble leaves and petals fluttering down off the tightening coils per second; 0 for none.' },
  },
  variants: {
    briarRose: {
      about: 'An enchanted garden briar hex: emerald vines, deep plum shadow coils, rose-magenta thorns and abundant fluttering petals.',
      colors: ['#3bd176', '#4a234e', '#ff4d94', '#ffe8f4'],
      params: { coilTurns: 4, thornSpacing: 9, leafShed: 26, dewGlints: 28 },
    },
    nightshadeBind: {
      about: 'A venomous midnight bind: acid-lime stems, dark indigo rear coils, electric violet thorns spiraling rapidly with deep squeeze.',
      colors: ['#a6ff33', '#2d2459', '#c45cff', '#f6ebff'],
      params: { spiralSpeed: 2, vineWidth: 0.082, breathPulse: 1.65, cuffSize: 1.48 },
    },
    frostBramble: {
      about: 'A winter hoarfrost thorn cuff: pale ice-silver stems, slate shadow coils and dense barbed cyan thorns with zero petals.',
      colors: ['#b3e8ff', '#31475e', '#61d9ff', '#f5fcff'],
      speed: 1.25,
      params: { coilTurns: 5, thornSpacing: 10, leafShed: 0 },
    },
    bareSpiral: {
      about: 'A tight minimalist golden-amber wrist bind with outer creeping tendrils and the base sigil ring switched off.',
      colors: ['#f0b248', '#5c3c1e', '#ff6e42', '#fff7e0'],
      speed: 0.8,
      params: { coilTurns: 2, vineWidth: 0.088 },
      parts: { tendrilRibbons: { off: true }, wristSigil: { off: true } },
    },
  },
  build(fx) {
    buildBrambleWristHex(fx, false);
  },
  reduced(fx) {
    buildBrambleWristHex(fx, true);
  },
});
