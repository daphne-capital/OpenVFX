import { bump, defineEffect, ease, fade, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { kilnHearth, kilnLimbGlow } from '../../shapes/light-knee-strike-floor-crater.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'glowGain'
  | 'liftHeight'
  | 'ribbonWidth'
  | 'flowSpeed'
  | 'hearthRadius'
  | 'kneeReach'
  | 'emberRate'
  | 'cinderRate';

// 2 s period: 30 frames at 15 fps (toon) and 24 frames at 12 fps (pixel), so stepped themes loop cleanly.
const PERIOD = 2;
// Windup opening: the rear leg bends, thigh warms first, then the glow runs down the shin and settles into the foot.
const OPEN = 0.42;
// Release after stop(): the held knee heat snaps downward into the foot and floor hearth.
const RELEASE = 0.52;
const UP = Math.PI / 2;
const DOWN = -Math.PI / 2;

/** Piecewise smooth point along the bent leg (hip -> knee -> ankle -> toe) for s in 0..1. */
function legPoint(hip: Vec2, knee: Vec2, ankle: Vec2, toe: Vec2, s: number): Vec2 {
  const t = Math.max(0, Math.min(1, s));
  if (t < 0.78) {
    const u = t / 0.78;
    const m = 1 - u;
    const cx = knee[0] * 1.15 - 0.075 * (hip[0] + ankle[0]);
    const cy = knee[1] * 1.15 - 0.075 * (hip[1] + ankle[1]);
    return [
      m * m * hip[0] + 2 * m * u * cx + u * u * ankle[0],
      m * m * hip[1] + 2 * m * u * cy + u * u * ankle[1],
    ];
  }
  const u = (t - 0.78) / 0.22;
  return [ankle[0] + (toe[0] - ankle[0]) * u, ankle[1] + (toe[1] - ankle[1]) * u];
}

/** Crisp close curve for standing shapes: brief surge then decisive snap to 0 well before release ends. */
function closeSnap(e: number): number {
  if (e < 0.1) return 1 + 0.06 * ease.out(e / 0.1);
  return 1.06 * (1 - ease.in(Math.min(1, (e - 0.1) / 0.26)));
}

/** Shared builder for full and reduced-motion (`calm = true`) builds so they never drift apart. */
function make(fx: Fx<Params>, calm: boolean): void {
  const gain = fx.p.glowGain;
  const lift = fx.p.liftHeight;
  const reach = fx.p.kneeReach;
  const ribW = fx.p.ribbonWidth;
  const speed = fx.p.flowSpeed;
  const hearthR = fx.p.hearthRadius;
  const n = fx.intensity;
  const k = Math.sqrt(n);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Whole cycles per 2 s period so loops join with zero jump in any theme.
  const cycles = calm ? 0 : Math.max(1, Math.round(speed * 2));
  const hearthTurn = calm ? 0 : Math.max(1, Math.round(speed));

  // Fighter rear-leg stance coordinates in effect units (origin [0, 0] is the floor under the foot).
  const hip: Vec2 = [-0.56 * reach, 0.92 * lift];
  const knee: Vec2 = [0.46 * reach, 1.38 * lift];
  const ankle: Vec2 = [-0.08 * reach, 0.26];
  const toe: Vec2 = [0.28 * reach, 0.1];

  // Limb quad bounds centred on the bent-leg silhouette, sized with margin for soft bloom.
  const qCenter: Vec2 = [-0.02 * reach, 0.74 * lift];
  const qHalfW = Math.max(0.78, 0.76 * reach + 0.34 + 0.12 * gain);
  const qHalfH = Math.max(0.84, 0.78 * lift + 0.32 + 0.1 * gain);

  // Convert world leg points into normalized quad uv (-1..1).
  const toUv = (pt: Vec2): Vec2 => [(pt[0] - qCenter[0]) / qHalfW, (pt[1] - qCenter[1]) / qHalfH];
  const hipUv = toUv(hip);
  const kneeUv = toUv(knee);
  const ankleUv = toUv(ankle);
  const toeUv = toUv(toe);

  const limbThick = (0.12 + 0.042 * gain) * (flat ? 1.12 : 1);
  const limbBase = {
    hipX: hipUv[0],
    hipY: hipUv[1],
    kneeX: kneeUv[0],
    kneeY: kneeUv[1],
    ankleX: ankleUv[0],
    ankleY: ankleUv[1],
    toeX: toeUv[0],
    toeY: toeUv[1],
    thick: limbThick,
    gain,
    calm: calm ? 1 : 0,
  };

  // Fast shrink-out for particles, ribbons and standing shapes so flat/pixel themes leave zero stray specks at stop.
  const shrinkFast = { size: keys([0, 1], [0.28, 0]) };
  // Ribbons keep full alpha while narrowing to zero width on flat themes, then cut alpha to 0 once closed.
  const closeRibbon = { size: keys([0, 1], [0.28, 0]), alpha: keys([0, 1], [0.26, 1], [0.28, 0]) };
  const closeLimb = flat
    ? { size: (e: number) => (closeSnap(e) < 0.4 ? 0 : closeSnap(e)) }
    : { size: closeSnap };
  const closeHearth = flat
    ? {
        size: (e: number) => (closeSnap(e) < 0.4 ? 0 : closeSnap(e)),
        p: { width: (e: number) => 1 / Math.max(closeSnap(e), 0.4) },
      }
    : { size: closeSnap };

  const breathe = pulse(1);
  const hearthQuad = 1.18 * hearthR;
  const hearthWidth = Math.max(0.088 * chunk * (0.75 + 0.25 * gain), pix ? 0.11 / hearthQuad : 0);

  // ---- 1. Ground kilnstone hearth (`hearth`): cracked heated stone slabs warming beneath the foot.
  fx.shape(kilnHearth, {
    name: 'hearth',
    loop: false,
    dur: OPEN,
    space: 'ground',
    size: (u) => hearthQuad * (0.3 + 0.7 * ease.outCubic(u)),
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    glow: 0.78,
    alpha: flat ? 1 : fade(0.16, 0),
    p: { radius: 0.76, width: hearthWidth, seams: 5, gain, turn: 0, heat: ramp(0.25, 0.8, ease.out) },
  });
  fx.shape(kilnHearth, {
    name: 'hearth',
    at: OPEN,
    space: 'ground',
    size: hearthQuad,
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    glow: 0.78,
    p: {
      radius: (u) => 0.76 + (calm ? 0.01 : 0.028) * breathe(u),
      width: hearthWidth,
      seams: 5,
      gain,
      turn: hearthTurn,
      heat: (u) => (calm ? 0.8 : 0.62 + 0.38 * Math.sin(u * TAU * cycles) ** 2),
    },
    close: closeHearth,
  });

  // ---- 2. Sculpted kilnstone bent-leg glow (`limbGlow`): thigh warms first, then runs down shin into foot.
  fx.shape(kilnLimbGlow, {
    name: 'limbGlow',
    loop: false,
    dur: OPEN,
    pos: qCenter,
    size: [qHalfW, qHalfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: 0.88,
    p: {
      ...limbBase,
      cycles: 0,
      heatShift: ramp(0.05, 0.95, ease.outCubic),
      open: ramp(0.18, 1.0, ease.outCubic),
    },
  });
  fx.shape(kilnLimbGlow, {
    name: 'limbGlow',
    at: OPEN,
    pos: qCenter,
    size: [qHalfW, qHalfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: 0.88,
    p: {
      ...limbBase,
      cycles,
      heatShift: 0,
      open: 1.0,
    },
    close: closeLimb,
  });
  if (soft) {
    fx.shape(glow, {
      name: 'limbGlow',
      at: OPEN,
      pos: [knee[0] * 0.48, knee[1] * 0.58],
      size: [0.9 * reach + 0.36 * gain, 0.85 * lift + 0.36 * gain],
      color: 'secondary',
      color2: 'primary',
      glow: 1,
      alpha: (u) => Math.min(0.45, (0.2 + 0.12 * gain) * (0.85 + 0.15 * breathe(u))),
      p: { power: 1.85 },
      close: { size: closeSnap, alpha: keys([0, 1], [0.42, 0]) },
    });
  }
  fx.light({
    name: 'limbGlow',
    loop: false,
    dur: OPEN,
    pos: knee,
    color: 'primary',
    intensity: ramp(0.32, 1.1 * gain, ease.outCubic),
    radius: 2.3 * lift + 1.1,
  });
  fx.light({
    name: 'limbGlow',
    at: OPEN,
    pos: [knee[0] * 0.45, knee[1] * 0.6],
    color: 'primary',
    intensity: (u) => (0.82 + 0.25 * Math.cos(u * TAU * Math.max(1, cycles))) * gain,
    radius: 2.4 * lift + 1.2,
    close: { alpha: keys([0, 1], [0.16, 1.25], [0.55, 0]) },
  });

  // ---- 3. Flowing kiln-heat light ribbons (`flowRibbons`): sweep from thigh over raised knee into foot.
  const ribWCore = (0.115 + 0.032 * gain) * ribW * (flat ? 1.12 : 1);
  const ribWAccent = (0.095 + 0.028 * gain) * ribW * (flat ? 1.12 : 1);
  const sweepWobble = calm ? 0.02 : 0.085 * Math.min(1.4, 0.72 + 0.34 * speed);

  // Opening windup ribbon tracing thigh -> knee -> shin -> foot in sync with the kiln reveal.
  fx.ribbon({
    name: 'flowRibbons',
    loop: false,
    dur: OPEN,
    segments: 26,
    path: (s, u) => {
      const p = legPoint(hip, knee, ankle, toe, s);
      const arch = Math.sin(s * Math.PI) * 0.15 * reach;
      return [p[0] + arch * (0.4 + 0.6 * u), p[1] + Math.sin(s * Math.PI) * 0.1 * lift];
    },
    tail: ramp(0, 0.22, ease.in),
    head: ramp(0.14, 1, ease.outCubic),
    width: (u) => ribWCore * (0.72 + 0.38 * Math.sin(u * Math.PI)),
    taper: (s) => 0.3 + 0.7 * Math.sin(s * Math.PI),
    color: ['core', 'primary', 'secondary'],
    glow: 0.95,
  });

  // Standing dorsal thermal stream: rises over the front of the thigh/knee and channels down the shin into the foot.
  fx.ribbon({
    name: 'flowRibbons',
    at: OPEN,
    segments: 28,
    path: (s, u) => {
      const p = legPoint(hip, knee, ankle, toe, s);
      const wave = Math.sin(s * Math.PI * 2 - u * TAU * Math.max(1, cycles)) * sweepWobble;
      const offset = Math.sin(s * Math.PI) * 0.14 * reach;
      return [p[0] + offset + wave * 0.72, p[1] + Math.sin(s * Math.PI) * 0.06 * lift + wave * 0.52];
    },
    tail: (u) => (calm ? 0.04 : 0.04 + 0.16 * Math.sin(u * TAU * cycles) ** 2),
    head: (u) => (calm ? 0.96 : 0.82 + 0.18 * Math.cos(u * TAU * cycles) ** 2),
    width: (u) => ribWCore * (calm ? 0.95 : 0.82 + 0.28 * Math.sin(u * TAU * cycles) ** 2),
    taper: (s) => 0.28 + 0.72 * Math.sin(s * Math.PI),
    color: ['primary', 'secondary', 'core'],
    glow: 0.95,
    close: closeRibbon,
  });

  // Standing inner-tuck accent ribbon: weaves along the underside of the bent leg and settles into the foot/hearth.
  fx.ribbon({
    name: 'flowRibbons',
    at: OPEN,
    segments: 28,
    path: (s, u) => {
      const p = legPoint(hip, knee, ankle, toe, s);
      const wrap = Math.cos(s * Math.PI * 2 - u * TAU * Math.max(1, cycles)) * sweepWobble * 1.1;
      const flank = -Math.sin(s * Math.PI) * (0.17 * reach + 0.04 * gain);
      return [p[0] + flank + wrap, p[1] - Math.sin(s * Math.PI) * 0.06 * lift + wrap * 0.48];
    },
    tail: (u) => (calm ? 0.06 : 0.06 + 0.18 * Math.cos(u * TAU * cycles) ** 2),
    head: (u) => (calm ? 0.95 : 0.8 + 0.2 * Math.sin(u * TAU * cycles) ** 2),
    width: (u) => ribWAccent * (calm ? 0.92 : 0.78 + 0.3 * Math.cos(u * TAU * cycles) ** 2),
    taper: (s) => 0.25 + 0.75 * Math.sin(s * Math.PI),
    color: ['accent', 'secondary', 'accent'],
    glow: 0.9,
    close: closeRibbon,
  });

  // ---- 4. Knee crest & foot settle pulse (`kneePulse`): marks heat climbing to knee and settling to foot.
  const pulseSize = (0.36 + 0.14 * gain) * Math.min(1.35, 0.76 + 0.24 * lift);
  if (flat) {
    fx.shape(solidRing, {
      name: 'kneePulse',
      at: OPEN,
      pos: knee,
      size: pulseSize,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0,
      p: {
        radius: (u) => (calm ? 0.62 : 0.34 + 0.46 * ease.out(Math.min(1, ((u * cycles) % 1) / 0.75))),
        width: (u) =>
          calm
            ? 0.16 * chunk
            : Math.max(0.08, 0.22 * chunk * (1 - Math.min(1, ((u * cycles) % 1) / 0.8))),
      },
      close: { size: keys([0, 1], [0.26, 0]) },
    });
    fx.shape(solidRing, {
      name: 'kneePulse',
      at: OPEN,
      pos: [toe[0] * 0.35, 0.08],
      space: 'ground',
      size: pulseSize * 1.18,
      color: 'secondary',
      color2: 'accent',
      color3: 'primary',
      glow: 0,
      p: {
        radius: (u) => (calm ? 0.58 : 0.32 + 0.52 * ease.out(Math.min(1, ((u * cycles + 0.5) % 1) / 0.78))),
        width: (u) =>
          calm
            ? 0.15 * chunk
            : Math.max(0.08, 0.2 * chunk * (1 - Math.min(1, ((u * cycles + 0.5) % 1) / 0.82))),
      },
      close: { size: keys([0, 1], [0.26, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'kneePulse',
      at: OPEN,
      pos: knee,
      size: pulseSize * 1.25,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0.95,
      alpha: (u) => (calm ? 0.74 : 0.9 * bump(0.25)((u * cycles) % 1)),
      p: {
        radius: (u) => (calm ? 0.55 : 0.24 + 0.54 * ease.out((u * cycles) % 1)),
        width: (u) => (calm ? 0.14 : 0.18 - 0.11 * ((u * cycles) % 1)),
        bloom: 0.95 * gain,
      },
      close: { size: closeSnap, alpha: keys([0, 1], [0.38, 0]) },
    });
    fx.shape(ring, {
      name: 'kneePulse',
      at: OPEN,
      pos: [toe[0] * 0.35, 0.08],
      space: 'ground',
      size: pulseSize * 1.35,
      color: 'secondary',
      color2: 'accent',
      color3: 'primary',
      glow: 0.88,
      alpha: (u) => (calm ? 0.68 : 0.84 * bump(0.3)((u * cycles + 0.5) % 1)),
      p: {
        radius: (u) => (calm ? 0.56 : 0.26 + 0.54 * ease.out((u * cycles + 0.5) % 1)),
        width: (u) => (calm ? 0.13 : 0.16 - 0.1 * ((u * cycles + 0.5) % 1)),
        bloom: 0.85 * gain,
      },
      close: { size: closeSnap, alpha: keys([0, 1], [0.38, 0]) },
    });
  }

  // ---- 5. Buoyant rising kiln embers (`embers`): lift gently off the heated thigh and knee (`gravity < 0`).
  const emberSize = pix ? keys([0, 0.4], [0.15, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.25], [0.16, 1], [1, 0.2]);
  const emberAlpha = pix ? undefined : fade(0.1, 0.35);
  fx.sprites({
    name: 'embers',
    at: OPEN * 0.35,
    sprite: 'mote',
    rate: fx.p.emberRate * n,
    life: [0.5, 1],
    from: { shape: 'line', from: hip, to: knee },
    dir: UP,
    spread: 0.55,
    speed: calm ? [0.14, 0.3] : [0.32, 0.66],
    gravity: calm ? -0.4 : -0.88 * (0.75 + 0.25 * gain),
    drag: 0.5,
    size: [0.055, 0.095],
    sizeOver: emberSize,
    alphaOver: emberAlpha,
    wobble: calm ? undefined : { amp: 0.08, freq: 1.6 },
    color: ['core', 'accent', 'primary'],
    glow: 1,
    close: shrinkFast,
  });

  // ---- 6. Falling kilnstone cinders (`cinders`): flake downward from knee/shin toward the floor (`gravity > 0`).
  const cinderSize = pix ? keys([0, 0.5], [0.15, 1], [0.75, 0.85], [1, 0]) : keys([0, 0.35], [0.14, 1], [1, 0.25]);
  const cinderAlpha = pix ? undefined : fade(0.08, 0.3);
  fx.sprites({
    name: 'cinders',
    at: OPEN * 0.5,
    sprite: 'spark',
    rate: fx.p.cinderRate * n,
    life: [0.4, 0.666],
    from: { shape: 'line', from: knee, to: ankle },
    dir: DOWN,
    spread: 1.1,
    speed: calm ? [0.2, 0.42] : [0.42, 0.9],
    gravity: 3.4,
    drag: 0.35,
    size: [0.05, 0.075],
    aspect: [1.8, 3.2],
    rot: 'velocity',
    sizeOver: cinderSize,
    alphaOver: cinderAlpha,
    color: ['core', 'primary', 'secondary'],
    glow: 0.95,
    close: shrinkFast,
  });

  // ---- Ending (`when: 'stop'`): held knee power drops straight into the foot and floor hearth, finishing cleanly.
  fx.ribbon({
    name: 'flowRibbons',
    when: 'stop',
    dur: RELEASE * 0.44,
    segments: 16,
    path: (s) => [knee[0] * (1 - s) + toe[0] * 0.35 * s, knee[1] * (1 - s) + 0.08 * s],
    tail: ramp(0, 0.96, ease.inCubic),
    head: ramp(0.3, 1, ease.outExpo),
    width: (u) => ribWCore * 1.55 * (1 - ease.in(u)),
    taper: (s) => 0.35 + 0.65 * s,
    color: ['core', 'accent', 'primary'],
    glow: 1,
  });

  if (flat) {
    fx.shape(solidRing, {
      name: 'hearth',
      when: 'stop',
      at: 0.04,
      dur: RELEASE * 0.48,
      space: 'ground',
      size: hearthQuad * 1.12,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0,
      p: {
        radius: ramp(0.26, 0.9, ease.outCubic),
        width: keys([0, 0.18 * chunk], [0.7, 0.1 * chunk], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'hearth',
      when: 'stop',
      at: 0.04,
      dur: RELEASE * 0.48,
      space: 'ground',
      size: hearthQuad * 1.15,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 1,
      alpha: keys([0, 0], [0.16, 0.98], [0.75, 0.28], [1, 0]),
      p: {
        radius: ramp(0.26, 0.88, ease.outCubic),
        width: ramp(0.15, 0.03, ease.out),
        bloom: 1.15 * gain,
      },
    });
  }

  if (!calm && fx.p.cinderRate > 0) {
    fx.sprites({
      name: 'cinders',
      when: 'stop',
      at: 0.04,
      sprite: 'spark',
      count: Math.max(4, Math.round(fx.p.cinderRate * 0.6 * k)),
      emit: 0.06,
      life: [0.16, 0.24],
      from: { shape: 'ring', r: 0.24 * hearthR, at: [0, 0.14] },
      dir: UP,
      spread: 2.1,
      speed: [1.3, 2.3],
      gravity: 5.2,
      drag: 1.2,
      size: [0.055, 0.08],
      aspect: [2.0, 3.4],
      rot: 'velocity',
      sizeOver: keys([0, 1], [0.65, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0),
      color: ['core', 'primary', 'secondary'],
      glow: 1,
    });
  }

  if (!calm && fx.p.emberRate > 0) {
    fx.sprites({
      name: 'embers',
      when: 'stop',
      at: 0.04,
      sprite: 'mote',
      count: Math.max(3, Math.round(fx.p.emberRate * 0.4 * k)),
      emit: 0.06,
      life: [0.16, 0.24],
      from: { shape: 'disc', r: 0.35 * hearthR, at: [0, 0.2] },
      dir: UP,
      spread: 1.1,
      speed: [0.85, 1.55],
      gravity: -1.35,
      drag: 1.5,
      size: [0.055, 0.09],
      sizeOver: keys([0, 1], [0.68, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0),
      color: ['core', 'accent', 'primary'],
      glow: 1,
    });
  }

  // ---- Feel & timed sounds.
  fx.feel({ at: 0.08, zoom: 0.02 });
  fx.feel({ when: 'stop', at: 0.05, shake: 0.16, hitstop: 24 });

  fx.sound('rise', { volume: 0.65, pitch: 0.92 });
  fx.sound('charge', { at: OPEN * 0.6, loop: true, volume: 0.5, pitch: 0.88 });
  fx.sound('whoosh', { when: 'stop', volume: 0.72, pitch: 0.85 });
  fx.sound('heavy', { when: 'stop', at: 0.06, volume: 0.55, pitch: 0.95 });
}

export default defineEffect({
  id: 'light.knee-strike-floor-crater',
  title: 'Knee Strike Floor Crater',
  category: 'light',
  source: 'knee-strike-floor-crater/kilnstone-knee-lift-glow',
  use: 'A fighter bends the rear leg into a high knee lift as warm kilnstone light climbs the thigh, runs down the shin and settles into the foot before a floor-cracking drop.',
  find: {
    en: [
      'knee strike',
      'knee lift',
      'kilnstone glow',
      'leg charge',
      'martial windup',
      'floor crater',
      'amber limb glow',
      'shin charge',
      'stance charge',
    ],
    zh: ['膝击', '提膝蓄力', '窑石微光', '腿部聚能', '武术蓄力', '震地前摇'],
  },
  events: ['charge.gather', 'buff.attack'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 1.95,
  center: [0, 0.74],
  extentMax: 3.0,
  elemental: true,
  params: {
    glowGain: {
      default: 1,
      min: 0.45,
      max: 1.8,
      about: 'Kiln heat strength: scales the glowing limb thickness, thermal core brightness and bloom.',
    },
    liftHeight: {
      default: 1,
      min: 0.72,
      max: 1.55,
      about: 'How high the bent knee lifts above the floor in units, stretching the thigh-to-shin arch.',
    },
    ribbonWidth: {
      default: 1,
      min: 0.4,
      max: 1.9,
      about: 'Width of the light ribbons sweeping from the thigh over the raised knee down into the foot.',
    },
    flowSpeed: {
      default: 1,
      min: 0.5,
      max: 2.2,
      about: 'Pace of the thermal waves and ribbons running down the shin into the foot per 2 s cycle.',
    },
    hearthRadius: {
      default: 1,
      min: 0.55,
      max: 1.6,
      about: 'Radius of the kilnstone hearth ring glowing on the ground beneath the settling foot.',
    },
    kneeReach: {
      default: 0.95,
      min: 0.6,
      max: 1.35,
      about: 'Forward bend width of the raised knee, from a tight upright tuck to a wide martial stance.',
    },
    emberRate: {
      default: 12,
      min: 0,
      max: 32,
      about: 'Buoyant kiln embers rising from the heated thigh and knee per second; 0 for none.',
    },
    cinderRate: {
      default: 10,
      min: 0,
      max: 28,
      about: 'Falling kilnstone cinders flaking off the knee and shin per second; 0 for none.',
    },
  },
  variants: {
    amberKiln: {
      about: 'Warm dusk-fired kilnstone glow in deep amber, ember gold and terracotta with rich rising embers.',
      colors: ['#ff8c24', '#b8320a', '#ffd966'],
      params: { glowGain: 1.35, emberRate: 24, cinderRate: 16, hearthRadius: 1.2 },
    },
    jadeStance: {
      about: 'Focused jade-fire martial windup with a high knee lift, tight tuck, bold ribbons and no falling cinders.',
      colors: ['#22e58b', '#0a6e54', '#c9ff70'],
      params: { liftHeight: 1.4, kneeReach: 0.65, flowSpeed: 2, ribbonWidth: 1.45, cinderRate: 0 },
      parts: { cinders: { off: true } },
    },
    obsidianCrater: {
      about: 'Heavy violet-slate crouch over a broad hearth ring, running slow and shedding dense falling cinders.',
      colors: ['#8f3dff', '#2c0b59', '#ff5ea8'],
      speed: 0.75,
      params: { liftHeight: 0.76, kneeReach: 1.3, hearthRadius: 1.45, emberRate: 0, cinderRate: 24 },
      parts: { embers: { off: true } },
    },
    duskWhisper: {
      about: 'Subtle low-profile warmup with slender ribbons, soft kiln heat and no ground hearth ring.',
      colors: ['#f5a442', '#7a3318', '#ffe4b5'],
      params: { glowGain: 0.6, ribbonWidth: 0.55, emberRate: 6, cinderRate: 4 },
      parts: { hearth: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
