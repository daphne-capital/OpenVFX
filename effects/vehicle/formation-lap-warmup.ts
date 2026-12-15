import { defineEffect, ease, fade, keys, lerp, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { raceTyre, tarmacStrip } from '../../shapes/vehicle-formation-lap-warmup.ts';

type Params =
  | 'hazeDensity'
  | 'wheelSpin'
  | 'driftSpeed'
  | 'wheelSize'
  | 'smokeReach'
  | 'brakeGlow'
  | 'flecks'
  | 'hazeLift';

// Two seconds: 30 frames at 15 fps (toon) and 24 frames at 12 fps (pixel), so stepped themes loop cleanly.
const PERIOD = 2;
// Smooth spin-up from rest into warming haze.
const OPEN = 0.42;
// Smooth spin-down and haze clearing after stop().
const RELEASE = 0.6;
// Extra quad padding for soft rings so halos never clip quad borders.
const ROOM = 1.32;

const CLOSE_WHEEL_SOFT = keys([0, 1], [0.14, 1.04], [0.74, 0]);
const CLOSE_ALPHA_SOFT = keys([0, 1], [0.18, 0.94], [0.72, 0]);
const CLOSE_WHEEL_FLAT = keys([0, 1], [0.12, 1.04], [0.46, 0.5], [0.56, 0]);
const CLOSE_BAND_FLAT = keys([0, 1], [0.12, 1.04], [0.44, 0.52], [0.54, 0]);
const CLOSE_PARTICLES = keys([0, 1], [0.35, 0]);

/** Shared builder for full and reduced-motion versions (`calm` slows the spin and steadies the tyre haze). */
function make(fx: Fx<Params>, calm: boolean): void {
  const density = fx.p.hazeDensity;
  const turns = calm ? 0 : Math.max(1, Math.min(4, Math.round(fx.p.wheelSpin)));
  const drift = fx.p.driftSpeed;
  const R = fx.p.wheelSize;
  const reach = fx.p.smokeReach;
  const brake = fx.p.brakeGlow;
  const lift = fx.p.hazeLift;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const onDark = fx.look.backdrop !== 'light';
  const chunk = fx.look.chunk;

  const seedPhase = fx.rand.next() * TAU;

  // Position the rear wheel slightly right of centre so the rolling tyre haze billows cleanly backward (-x).
  // `size` is half-extent (quad spans [-size, +size]), so visual tyre radius is wheelQuad * 0.72.
  const wheelQuad = R * 1.18;
  const tyreR = wheelQuad * 0.72;
  const wheelX = R * 0.54;
  const wheelY = 0.14;
  const tyreBottom = wheelY - tyreR;
  const wheelPos: Vec2 = [wheelX, wheelY];
  const contactX = wheelX - tyreR * 0.18;
  const contactY = tyreBottom + 0.06;

  // Gentle warming throb synchronized with PERIOD so the loop wraps cleanly.
  const throb = pulse(Math.max(1, Math.min(2, turns || 1)));
  const warmVal = (u: number): number => brake * (0.78 + 0.22 * (calm ? 0.5 : throb(u)));

  // Flat themes keep alpha 1 while shrinking/thinning and cut to 0 cleanly where size hits 0 (zero ghosts!).
  const closeWheel = flat
    ? { size: CLOSE_WHEEL_FLAT, alpha: (e: number): number => (e < 0.56 ? 1 : 0) }
    : { size: CLOSE_WHEEL_SOFT, alpha: CLOSE_ALPHA_SOFT };
  const closeBand = flat
    ? { size: CLOSE_BAND_FLAT, alpha: (e: number): number => (e < 0.54 ? 1 : 0) }
    : { size: CLOSE_WHEEL_SOFT, alpha: CLOSE_ALPHA_SOFT };

  // Balanced theme-role painting: primary (alloy spokes, scrubbed track & main haze ribbon), secondary (slick tyre
  // carcass, tarmac base & cooling smoke), accent (compound sidewall stripe, brake glow, warmth ring & billowing smoke).
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hazeColors0: readonly Role[] = own('rollHaze') ? ['primary', 'secondary'] : ['primary', 'accent', 'core'];
  const hazeColors1: readonly Role[] = own('rollHaze') ? ['secondary', 'primary'] : ['secondary', 'accent', 'core'];
  const hazeColors2: readonly Role[] = own('rollHaze') ? ['primary', 'secondary'] : ['secondary', 'primary', 'accent'];
  const smokeColors: readonly Role[] = own('tyreSmoke')
    ? ['primary', 'secondary']
    : onDark
      ? ['core', 'accent', 'secondary']
      : ['accent', 'secondary', 'primary'];
  const fleckColors: readonly Role[] = own('rubberFlecks')
    ? ['primary', 'secondary']
    : onDark
      ? ['core', 'primary', 'accent']
      : ['primary', 'accent', 'secondary'];

  // C1-continuous spin-up from dead rest into standing warm-up rotation (clockwise throws haze & rubber toward -x).
  const openScale = (u: number): number => 0.48 + 0.52 * ease.outBack(Math.min(1, u / 0.65));
  const openWheelPos = (u: number): Vec2 => [wheelX, tyreBottom + tyreR * openScale(u)];
  const openSpin = (u: number): number =>
    seedPhase - turns * (OPEN / PERIOD) * TAU * (u - 1 + 0.5 * (1 - u) ** 2);
  const standSpin = (u: number): number => seedPhase - turns * TAU * u;

  // ---- 1. Warmed asphalt tarmac contact strip planted directly under the spinning rear tyre.
  const tarmacFrontX = wheelX + tyreR * 0.55;
  const tarmacBackX = wheelX - reach * 0.96;
  const tarmacVisHalfW = (tarmacFrontX - tarmacBackX) * 0.5;
  const tarmacW = tarmacVisHalfW / 0.79;
  const tarmacH = Math.max(0.2, R * 0.24);
  const tarmacX = tarmacFrontX - tarmacVisHalfW;
  const tarmacY = tyreBottom - tarmacH * 0.22;
  const hotX = Math.max(-0.56, Math.min(0.56, (wheelX - tarmacX) / tarmacW));

  fx.shape(tarmacStrip, {
    name: 'tarmacPatch',
    loop: false,
    dur: OPEN,
    pos: [tarmacX, tarmacY],
    size: [(u) => tarmacW * openScale(u), (u) => tarmacH * openScale(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.26 : 0,
    alpha: 1,
    p: { w: 0.74, h: 0.24, hotX, warm: (u) => brake * 0.78 * ease.out(u) },
  });
  fx.shape(tarmacStrip, {
    name: 'tarmacPatch',
    at: OPEN,
    pos: [tarmacX, tarmacY],
    size: [tarmacW, tarmacH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.28 : 0,
    alpha: 1,
    p: { w: 0.74, h: 0.24, hotX, warm: warmVal },
    close: closeWheel,
  });

  // ---- 2. Subtle warming heat pulse ring hugging close to the heated tyre & brake disc.
  const ringSize = wheelQuad * (1.0 + 0.1 * brake);
  const localU = (u: number): number => (u * Math.max(1, Math.min(2, turns || 1))) % 1;
  if (flat) {
    const flatPeakW = Math.max(0.13 * chunk, pix ? 0.24 / ringSize : 0.135);
    const flatCutW = pix ? 0.15 / ringSize : 0.095;
    fx.shape(solidRing, {
      name: 'warmthRing',
      at: OPEN,
      pos: wheelPos,
      size: ringSize,
      color: 'accent',
      color2: 'secondary',
      glow: 0,
      alpha: 1,
      p: {
        radius: (u) => 0.68 + 0.22 * ease.outCubic(localU(u)),
        width: (u) => {
          const lu = localU(u);
          if (lu > 0.68) return 0;
          const raw = lu < 0.12 ? flatPeakW * (lu / 0.12) : flatPeakW * (1 - (lu - 0.12) / 0.56);
          return raw < flatCutW ? 0 : raw;
        },
      },
      close: closeWheel,
    });
  } else {
    fx.shape(ring, {
      name: 'warmthRing',
      at: OPEN,
      pos: wheelPos,
      size: ringSize * ROOM,
      color: 'accent',
      color2: 'primary',
      glow: 0.75,
      alpha: (u) => keys([0, 0], [0.15, Math.min(0.75, 0.34 + 0.22 * brake)], [0.88, 0])(localU(u)),
      p: {
        radius: (u) => (0.68 + 0.24 * ease.outCubic(localU(u))) / ROOM,
        width: (u) => ramp(0.085 / ROOM, 0.024 / ROOM, ease.out)(localU(u)),
        bloom: 0.6,
      },
      close: closeWheel,
    });
  }

  // ---- 3a. Background haze ribbons: upper tyre shoulder roll & low scrubbed-tarmac wake.
  const hazeW = Math.max(0.14, (0.16 + 0.12 * density) * (pix ? 1.18 : flat ? 1.05 : 1.14));
  const waveCycles = calm ? 0 : Math.max(1, Math.min(3, Math.round(drift * 1.5)));
  const hazeTaper = (q: number): number =>
    Math.sin(Math.PI * q) ** 0.55 * (0.42 + 0.58 * Math.sin(Math.PI * Math.min(1, q * 0.85)));

  // Upper shoulder haze curling back off the top-rear arch of the tyre wall
  fx.ribbon({
    name: 'rollHaze',
    at: OPEN * 0.55,
    path: (s, u) => {
      const startX = wheelX - tyreR * 0.52;
      const startY = wheelY + tyreR * 0.64;
      const backDist = reach * 0.94 * (0.74 + 0.26 * drift);
      const x = startX - s * backDist;
      const curlLift = tyreR * 0.52 * lift * s ** 0.78;
      const billow = Math.sin(s * TAU * 1.35 - (calm ? 0 : u * TAU * waveCycles) + seedPhase) * (0.09 + 0.08 * density) * s;
      return [x, startY + curlLift + billow];
    },
    width: (u) => hazeW * 0.95 * (0.9 + 0.16 * (calm ? 0.5 : throb(u))),
    taper: hazeTaper,
    color: hazeColors0,
    alpha: soft ? Math.min(0.78, 0.38 + 0.24 * density) : 1,
    glow: soft ? 0.58 : 0.06,
    segments: 30,
    close: closeBand,
  });

  // Ground-hugging wake ribbon streaming back off the hot contact patch
  fx.ribbon({
    name: 'rollHaze',
    at: OPEN * 0.6,
    path: (s, u) => {
      const startX = contactX - tyreR * 0.24;
      const startY = tyreBottom + 0.08;
      const backDist = reach * 1.02 * (0.74 + 0.26 * drift);
      const x = startX - s * backDist;
      const curlLift = tyreR * 0.62 * lift * s ** 1.15;
      const billow =
        Math.sin(s * TAU * 1.5 - (calm ? 0 : u * TAU * waveCycles) + seedPhase + 2.1) * (0.08 + 0.07 * density) * s;
      return [x, startY + curlLift + billow];
    },
    width: (u) => hazeW * 1.08 * (0.9 + 0.16 * (calm ? 0.5 : throb(u))),
    taper: hazeTaper,
    color: hazeColors2,
    alpha: soft ? Math.min(0.76, 0.36 + 0.24 * density) : 1,
    glow: soft ? 0.54 : 0.06,
    segments: 30,
    close: closeBand,
  });

  // ---- 4. Spinning motorsport rear tyre & 5-spoke alloy wheel (opening spin-up -> standing warm-up).
  if (soft) {
    fx.shape(glow, {
      name: 'tyreWheel',
      loop: false,
      dur: OPEN,
      pos: openWheelPos,
      size: (u) => wheelQuad * (1.06 + 0.16 * brake) * openScale(u),
      color: 'accent',
      color2: 'primary',
      glow: 1,
      alpha: (u) => Math.min(0.38, (0.14 + 0.14 * brake) * ease.out(u)),
      p: { power: 2.0 },
    });
    fx.shape(glow, {
      name: 'tyreWheel',
      at: OPEN,
      pos: wheelPos,
      size: (u) => wheelQuad * (1.06 + 0.16 * brake) * (0.96 + 0.08 * throb(u)),
      color: 'accent',
      color2: 'primary',
      glow: 1,
      alpha: (u) => Math.min(0.4, 0.14 + 0.14 * warmVal(u)),
      p: { power: 2.0 },
      close: closeWheel,
    });
  }
  fx.shape(raceTyre, {
    name: 'tyreWheel',
    loop: false,
    dur: OPEN,
    pos: openWheelPos,
    size: (u) => wheelQuad * openScale(u),
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.22 : 0,
    alpha: 1,
    p: { radius: 0.72, spin: openSpin, brake: (u) => brake * 0.78 * ease.out(u) },
  });
  fx.shape(raceTyre, {
    name: 'tyreWheel',
    at: OPEN,
    pos: wheelPos,
    size: wheelQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.26 : 0,
    alpha: 1,
    p: { radius: 0.72, spin: standSpin, brake: warmVal },
    close: closeWheel,
  });

  // ---- 3b. Foreground haze ribbon curling right over the rear tyre wall as the warm haze thickens.
  fx.ribbon({
    name: 'rollHaze',
    at: OPEN * 0.65,
    path: (s, u) => {
      // Begins overlapping the rear-lower tyre sidewall, curls upward across the rear curve and rolls back into the wake
      const wrapArc = Math.sin(Math.min(1, s * 2.4) * Math.PI * 0.5);
      const startX = wheelX - tyreR * 0.74;
      const startY = wheelY - tyreR * 0.42;
      const backDist = reach * 0.9 * (0.74 + 0.26 * drift);
      const x = startX - s * backDist;
      const wallClimb = tyreR * 0.46 * wrapArc + tyreR * 0.52 * lift * s ** 0.9;
      const billow =
        Math.sin(s * TAU * 1.45 - (calm ? 0 : u * TAU * waveCycles) + seedPhase + 4.2) * (0.1 + 0.08 * density) * s;
      return [x, startY + wallClimb + billow];
    },
    width: (u) => hazeW * 1.12 * (0.9 + 0.16 * (calm ? 0.5 : throb(u))),
    taper: hazeTaper,
    color: hazeColors1,
    alpha: soft ? Math.min(0.76, 0.36 + 0.24 * density) : 1,
    glow: soft ? 0.55 : 0.06,
    segments: 30,
    close: closeBand,
  });

  // ---- 5. Billowing grey-white tyre haze puffs rolling back and lifting over the tyre wall (max life divides PERIOD=2).
  const puffRate = Math.max(5, Math.round(16 * density * fx.intensity));
  const moteRate = Math.max(3, Math.round(10 * density * fx.intensity));
  const smokeSizeCurve = pix
    ? keys([0, 0.45], [0.22, 1], [0.76, 0.85], [1, 0])
    : keys([0, 0.4], [0.25, 1], [1, 1.38]);
  const smokeAlphaCurve = pix ? undefined : fade(0.1, 0.44);

  fx.sprites({
    name: 'tyreSmoke',
    at: OPEN * 0.35,
    sprite: 'puff',
    rate: puffRate,
    life: [0.6, 1.0],
    from: { shape: 'box', w: tyreR * 0.62, h: tyreR * 0.46, at: [wheelX - tyreR * 0.82, wheelY - tyreR * 0.42] },
    dir: Math.PI * 0.84,
    spread: 0.62,
    speed: [0.85 * drift, 2.05 * drift],
    // Real upward thermal buoyancy so Styling.gravity = 0 flattens the rising smoke plume!
    gravity: -1.65 * lift,
    drag: 1.5,
    wobble: { amp: calm ? 0.06 : 0.18, freq: 1.7 },
    size: pix ? [0.15, 0.24] : flat ? [0.22, 0.36] : [0.26, 0.46],
    sizeOver: smokeSizeCurve,
    alpha: soft ? Math.min(0.84, 0.48 + 0.22 * density) : 1,
    alphaOver: smokeAlphaCurve,
    color: smokeColors,
    glow: soft ? 0.52 : 0,
    close: { size: CLOSE_PARTICLES },
  });

  fx.sprites({
    name: 'tyreSmoke',
    at: OPEN * 0.45,
    sprite: 'mote',
    rate: moteRate,
    life: [0.5, 1.0],
    from: { shape: 'box', w: tyreR * 0.95, h: tyreR * 0.78, at: [wheelX - tyreR * 1.05, wheelY + tyreR * 0.08] },
    dir: Math.PI * 0.8,
    spread: 0.92,
    speed: [0.6 * drift, 1.65 * drift],
    gravity: -1.8 * lift,
    drag: 1.48,
    wobble: { amp: calm ? 0.05 : 0.16, freq: 2.0 },
    size: [0.06, 0.1],
    sizeOver: keys([0, 0.4], [0.18, 1], [0.76, 0.85], [1, 0]),
    alphaOver: pix ? undefined : fade(0.1, 0.35),
    color: smokeColors,
    glow: soft ? 0.8 : 0.08,
    close: { size: CLOSE_PARTICLES },
  });

  // Final thinning wisps as the wheel comes to rest on stop()
  fx.sprites({
    name: 'tyreSmoke',
    when: 'stop',
    sprite: 'puff',
    count: Math.max(4, Math.round(7 * density * k)),
    emit: 0.1,
    life: [0.18, 0.28],
    from: { shape: 'box', w: tyreR * 0.62, h: tyreR * 0.42, at: [wheelX - tyreR * 0.82, wheelY - tyreR * 0.32] },
    dir: Math.PI * 0.78,
    spread: 0.85,
    speed: [0.58 * drift, 1.35 * drift],
    gravity: -1.5 * lift,
    drag: 1.85,
    size: pix ? [0.14, 0.2] : flat ? [0.18, 0.3] : [0.22, 0.38],
    sizeOver: keys([0, 1], [0.68, 0.85], [1, 0]),
    alpha: soft ? 0.58 : 1,
    alphaOver: pix ? undefined : fade(0.05, 0.3),
    color: smokeColors,
    glow: soft ? 0.45 : 0,
  });

  // ---- 6. Hot rubber flecks & grip sparks kicking backward off the spinning rear tread (real downward gravity!).
  const fleckRate = fx.p.flecks * fx.intensity;
  if (fleckRate > 0) {
    fx.sprites({
      name: 'rubberFlecks',
      at: OPEN * 0.3,
      sprite: 'spark',
      rate: fleckRate,
      life: [0.3, 0.5],
      from: { shape: 'box', w: tyreR * 0.35, h: 0.12, at: [contactX - tyreR * 0.2, contactY] },
      dir: Math.PI * 0.84,
      spread: 0.52,
      speed: [1.6 * drift, 3.5 * drift],
      gravity: 4.6,
      drag: 1.6,
      size: pix ? [0.06, 0.09] : [0.06, 0.095],
      aspect: pix ? 1 : flat ? [1.25, 1.75] : [1.8, 3.0],
      sizeOver: keys([0, 0.55], [0.16, 1], [0.74, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.04, 0.32),
      color: fleckColors,
      glow: soft ? 0.95 : 0.12,
      close: { size: CLOSE_PARTICLES },
    });
  }

  // ---- 7. Warm pit-lane light centred on the warming rear wheel.
  fx.light({
    name: 'light',
    at: OPEN * 0.2,
    pos: wheelPos,
    color: 'accent',
    intensity: (u) => (0.35 + 0.4 * brake) * (0.82 + 0.24 * throb(u)),
    radius: R * 2.5 + 1.2,
    close: { alpha: keys([0, 1], [0.7, 0]) },
  });

  // ---- Tactile engine rumble feel & timed tyre-haze warm-up sounds.
  fx.feel({ shake: 0.03, zoom: 0.012 });
  fx.sound('whoosh', { at: 0.04, volume: 0.34, pitch: 0.88 });
  fx.sound('charge', { loop: true, volume: 0.34, pitch: 0.66 });
  fx.sound('whoosh', { when: 'stop', volume: 0.3, pitch: 0.72 });
}

export default defineEffect({
  id: 'vehicle.formation-lap-warmup',
  title: 'Formation Lap Warm-Up',
  category: 'vehicle',
  use: 'A warming race car rear wheel spins over tarmac, throwing up curling tyre haze, billowing smoke and rubber flecks before thinning out cleanly on stop.',
  find: {
    en: ['formation lap', 'tyre warmup', 'tire smoke', 'burnout', 'wheel spin', 'racing slick', 'tyre haze', 'grid warmup'],
    zh: ['暖胎圈', '轮胎预热', '轮胎烟雾', '烧胎', '赛车暖胎', '胎烟'],
  },
  events: ['slide', 'charge.gather'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.08,
  extent: 2.5,
  center: [-0.35, 0.2],
  // At wheelSize 1.55, smokeReach 3.0, driftSpeed 1.8, hazeLift 1.8 and hazeDensity 2.2, drifting smoke reaches ~4.5 units.
  extentMax: 4.8,
  elemental: true,
  source: 'formation-lap-warmup/tarn-ridge-tyre-haze',
  params: {
    hazeDensity: {
      default: 1.0, min: 0.25, max: 2.2,
      about: 'Thickness and volume of the rolling tyre smoke clouds and curling haze ribbons.',
    },
    wheelSpin: {
      default: 2, min: 1, max: 4,
      about: 'Full revolutions the rear wheel turns per 2 s period; rounded to a whole number so spokes never jump.',
    },
    driftSpeed: {
      default: 1.0, min: 0.4, max: 1.8,
      about: 'How briskly the thrown tyre haze and smoke roll backward off the tyre wall.',
    },
    wheelSize: {
      default: 1.0, min: 0.6, max: 1.55,
      about: 'Radius of the rear racing slick tyre and alloy wheel in units.',
    },
    smokeReach: {
      default: 1.9, min: 1.0, max: 3.0,
      about: 'How far rearward the rolling haze ribbons curl back behind the tyre, in units.',
    },
    brakeGlow: {
      default: 0.85, min: 0.15, max: 1.8,
      about: 'Warmth of the brake rotor visible behind the spokes and the heat pulse ring around the wheel.',
    },
    flecks: {
      default: 14, min: 0, max: 34,
      about: 'Hot rubber flecks and grip sparks kicked rearward off the spinning tread per second; 0 for none.',
    },
    hazeLift: {
      default: 1.0, min: 0.35, max: 1.8,
      about: 'Upward thermal buoyancy lifting the tyre haze up and over the tyre wall.',
    },
  },
  variants: {
    tarnRidge: {
      about: 'A cool dawn formation-lap warm-up: slow-turning red-striped slick throwing pale silver-grey haze.',
      colors: ['#d6e4f0', '#586d82', '#ff4d4d'],
      speed: 0.8,
      params: { wheelSpin: 1, hazeDensity: 1.15, driftSpeed: 0.75, brakeGlow: 0.7, flecks: 8 },
    },
    burnout: {
      about: 'A fierce grid-slot burnout: rapid wheel spin, hot amber rotor, thick rolling smoke and heavy rubber flecks.',
      colors: ['#ffb347', '#663820', '#fff0b8'],
      params: { wheelSpin: 4, hazeDensity: 2.0, driftSpeed: 1.6, brakeGlow: 1.7, flecks: 30, smokeReach: 2.7 },
    },
    wetGrid: {
      about: 'A rain-soaked wet-tyre warm-up throwing cool cyan-blue spray mist rearward with zero hot flecks.',
      colors: ['#54d2ff', '#1e5b8c', '#c7f5ff'],
      params: { flecks: 0, hazeDensity: 1.5, driftSpeed: 1.4, wheelSpin: 3, brakeGlow: 0.35 },
    },
    pitBlanket: {
      about: 'A quiet pit-box pre-warm: compact slow-turning wheel with glowing warm brakes and no outer heat ring.',
      colors: ['#ff7a45', '#4a243d', '#ffd466'],
      speed: 0.7,
      params: { wheelSize: 0.8, wheelSpin: 1, hazeDensity: 0.6, smokeReach: 1.2, brakeGlow: 1.5 },
      parts: { warmthRing: { off: true } },
    },
    neonDrift: {
      about: 'A midnight street-circuit drift warm-up with vibrant magenta-and-cyan haze curling high off a fast wheel.',
      colors: ['#ff3da8', '#4a1fb8', '#4cf2ff'],
      params: { wheelSpin: 3, hazeLift: 1.7, smokeReach: 2.6, hazeDensity: 1.7, flecks: 24 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
