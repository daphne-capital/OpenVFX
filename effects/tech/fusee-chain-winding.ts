import { bump, clamp01, defineEffect, ease, fade, fall, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { arborShaft, fuseeCone, taperGlint } from '../../shapes/tech-fusee-chain-winding.ts';

type Param =
  | 'taperAngle'
  | 'rimGlint'
  | 'coneHeight'
  | 'grooveCount'
  | 'turnRate'
  | 'bandWidth'
  | 'chainLength'
  | 'sparkRate';

/** One full turn period: 2 s divides cleanly into whole frames in both 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 2;
const ATTACK = 0.14;
const RELEASE = 0.52;

/**
 * Standing close curve over release e in 0..1: slight tension swell, then crisp collapse to zero
 * well before the release finishes (cut cleanly below 0.28 in flat themes so no sliver remains).
 */
function makeClose(flat: boolean, finishAt = 0.64): (e: number) => number {
  return (e: number): number => {
    const raw = e < 0.14 ? 1 + 0.05 * ease.out(e / 0.14) : 1.05 * (1 - ease.in(clamp01((e - 0.14) / Math.max(0.2, finishAt - 0.14))));
    if (flat && raw < 0.28) return 0;
    return Math.max(0, raw);
  };
}

/**
 * Fusee Chain Winding: a tall brass fusee cone turns steadily on its vertical arbor while a warm lamp
 * band narrows from its wide base to its small tip on every turn, pulling a taut chain off the flank.
 */
function fuseeWinding(fx: Fx<Param>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const n = fx.intensity;
  const k = Math.sqrt(n);

  const taper = fx.p.taperAngle;
  const glint = fx.p.rimGlint;
  const H = fx.p.coneHeight;
  const grooves = Math.round(fx.p.grooveCount);
  const turns = calm ? (fx.p.turnRate > 0 ? 1 : 0) : Math.round(fx.p.turnRate);
  const band = fx.p.bandWidth;
  const chainLen = fx.p.chainLength;
  const sparkRate = fx.p.sparkRate;

  const tNorm = clamp01((taper - 0.35) / 1.3);
  const rBotFrac = 0.56 + 0.26 * tNorm;
  const rTopFrac = 0.38 - 0.22 * tNorm;

  // Quad dimensions of the tall vertical fusee cone and arbor shaft.
  const coneW = 1.04 * H * k;
  const coneH = 1.32 * H * k;
  const baseY = -0.72 * coneH;
  const baseRadius = (rBotFrac + 0.08) * coneW;

  const closeSize = makeClose(flat, 0.64);
  const closeEarly = makeClose(flat, 0.44);
  const closeChain = { size: closeEarly, alpha: keys([0, 1], [0.42, 1], [0.45, 0]) };
  const shrinkSprites = { size: keys([0, 1], [0.34, 0]) };
  const growIn = (u: number): number => 0.28 + 0.72 * ease.outBack(u);

  const coneParams = {
    taper,
    grooves,
    turn: turns,
    band,
    glint: Math.max(0.25, glint),
  };

  // 1. Perspective elliptical ratchet bearing ring hugging the wide base of the fusee cone, pulsing once per turn.
  const breathe = pulse(Math.max(1, turns));
  const ringW = baseRadius * 1.46;
  const ringH = baseRadius * 0.54;
  if (flat) {
    fx.shape(solidRing, {
      name: 'baseRing',
      loop: false,
      dur: ATTACK,
      pos: [0, baseY + 0.02 * H],
      size: [(u) => ringW * growIn(u), (u) => ringH * growIn(u)],
      color: 'accent',
      color2: 'secondary',
      glow: 0,
      alpha: (u) => (u < 1 ? 1 : 0),
      p: { radius: 0.78, width: 0.12 * fx.look.chunk },
      close: { size: closeEarly },
    });
    fx.shape(solidRing, {
      name: 'baseRing',
      at: ATTACK,
      pos: [0, baseY + 0.02 * H],
      size: [ringW, ringH],
      color: 'accent',
      color2: 'secondary',
      glow: 0,
      p: {
        radius: (u) => 0.76 + 0.05 * breathe(u),
        width: (u) => (0.10 + 0.03 * breathe(u)) * fx.look.chunk,
      },
      close: { size: closeEarly },
    });
  } else {
    fx.shape(ring, {
      name: 'baseRing',
      at: 0,
      pos: [0, baseY + 0.02 * H],
      size: [ringW * 1.15, ringH * 1.15],
      color: 'accent',
      color2: 'secondary',
      glow: 0.75,
      alpha: (u) => 0.58 + 0.34 * breathe(u),
      p: {
        radius: (u) => 0.70 + 0.06 * breathe(u),
        width: (u) => 0.09 + 0.035 * breathe(u),
        bloom: 0.82,
      },
      close: { size: closeEarly },
    });
  }

  // Stop-work lock ring expanding briskly around the wide base when winding stops.
  if (flat) {
    fx.shape(solidRing, {
      name: 'baseRing',
      when: 'stop',
      dur: 0.28,
      pos: [0, baseY + 0.02 * H],
      size: [ringW * 1.15, ringH * 1.15],
      color: 'core',
      color2: 'accent',
      glow: 0,
      p: { radius: ramp(0.55, 0.92, ease.outCubic), width: ramp(0.14, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'baseRing',
      when: 'stop',
      dur: 0.30,
      pos: [0, baseY + 0.02 * H],
      size: [ringW * 1.24, ringH * 1.24],
      color: 'core',
      color2: 'accent',
      glow: 0.9,
      alpha: fall(0.25, ease.out),
      p: { radius: ramp(0.52, 0.94, ease.outCubic), width: ramp(0.13, 0.02), bloom: 0.9 },
    });
  }

  // 2. Vertical steel winding arbor running through the fusee cone, with square top cap and base collar.
  const arborW = coneW * 0.88;
  const arborH = coneH * 1.14;
  if (flat) {
    fx.shape(arborShaft, {
      name: 'arborShaft',
      loop: false,
      dur: ATTACK,
      size: [(u) => arborW * growIn(u), (u) => arborH * growIn(u)],
      color: 'secondary',
      color2: 'core',
      color3: 'accent',
      glow: 0,
      alpha: (u) => (u < 1 ? 1 : 0),
      p: { turn: 0, shaft: 0.11, cap: 0.16 },
      close: { size: closeSize },
    });
  }
  fx.shape(arborShaft, {
    name: 'arborShaft',
    at: flat ? ATTACK : 0,
    size: [arborW, arborH],
    color: 'secondary',
    color2: 'core',
    color3: 'accent',
    glow: flat ? 0 : 0.28,
    p: { turn: turns, shaft: 0.11, cap: 0.16 },
    close: { size: closeSize },
  });

  // 3. Tall tapered brass fusee cone with helical grooves and sliding, narrowing lamp band.
  if (flat) {
    fx.shape(fuseeCone, {
      name: 'fuseeCone',
      loop: false,
      dur: ATTACK,
      size: [(u) => coneW * growIn(u), (u) => coneH * growIn(u)],
      color: 'secondary',
      color2: 'primary',
      color3: 'core',
      glow: 0,
      alpha: (u) => (u < 1 ? 1 : 0),
      p: { ...coneParams, turn: 0 },
      close: { size: closeSize },
    });
  }
  fx.shape(fuseeCone, {
    name: 'fuseeCone',
    at: flat ? ATTACK : 0,
    size: [coneW, coneH],
    color: 'secondary',
    color2: 'primary',
    color3: 'core',
    glow: flat ? 0 : 0.35,
    p: coneParams,
    close: { size: closeSize },
  });

  // 4. Taut clockwork fusee chain leading off the turning flank toward +x with a travelling tension glint.
  if (chainLen > 0.01) {
    const startH = 0.34;
    const flankR = (rTopFrac + (rBotFrac - rTopFrac) * Math.pow(1 - startH, 1.32)) * coneW;
    const anchorY = (-0.72 + 1.44 * startH) * coneH;
    const reachX = flankR + 0.88 * chainLen * H * k;
    const endY = anchorY - 0.24 * chainLen * H;
    const chainPath = (s: number, u: number): Vec2 => {
      const x = flankR * 0.78 + (reachX - flankR * 0.78) * s;
      const sag = Math.sin(s * Math.PI) * (-0.045 * chainLen);
      const vib = calm ? 0 : Math.sin(u * TAU * Math.max(2, turns * 3) + s * 8) * 0.016 * Math.sin(s * Math.PI);
      const y = anchorY + (endY - anchorY) * s + sag + vib;
      return [x, y];
    };
    const chainWidth = (flat ? 0.13 : 0.115) * Math.sqrt(H) * (pixel ? 1.15 : 1);
    fx.ribbon({
      name: 'chainLead',
      at: flat ? ATTACK : 0,
      path: chainPath,
      width: (u) => chainWidth * (0.90 + 0.16 * breathe(u)),
      taper: (s) => 1 - 0.25 * s,
      color: ['secondary', 'primary', 'accent', 'core'],
      alpha: flat ? 1 : 0.95,
      glow: flat ? 0 : 0.58,
      segments: 16,
      close: closeChain,
    });
    // Bright tension pulse sliding cleanly along the taut chain once per turn.
    if (!calm) {
      fx.ribbon({
        name: 'chainLead',
        at: flat ? ATTACK : 0,
        path: chainPath,
        head: (u) => clamp01(((u * Math.max(1, turns)) % 1) * 1.15),
        tail: (u) => clamp01(((u * Math.max(1, turns)) % 1) * 1.15 - 0.28),
        width: (u) => chainWidth * 0.65 * bump(0.5)((u * Math.max(1, turns)) % 1),
        taper: (s) => Math.sin(s * Math.PI),
        color: ['accent', 'core'],
        alpha: flat ? 1 : 0.92,
        glow: flat ? 0 : 0.9,
        segments: 12,
        close: closeChain,
      });
    }
  }

  // 5. Narrowing curved specular rim-glint arc and four-point glint star climbing the tapered flank.
  if (glint > 0.01) {
    fx.shape(taperGlint, {
      name: 'rimGlint',
      at: flat ? ATTACK : 0,
      size: [coneW, coneH],
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: flat ? 0 : 0.88,
      p: { taper, turn: turns, band, glint },
      close: { size: closeEarly },
    });
  }

  // 6. Gleaming brass filings and lamp motes arcing off the turning cone under real gravity.
  if (sparkRate >= 1) {
    const sparkSize = pixel ? 0.055 : 0.062;
    const sparkSizeOver = flat
      ? keys([0, 0.35], [0.22, 1], [0.72, 0.72], [0.88, 0.45], [0.881, 0])
      : keys([0, 0.3], [0.2, 1], [0.72, 0.8], [1, 0]);

    // Continuous stream of fine brass filings & glints; longest life (0.5 s) divides PERIOD (2 s) cleanly.
    fx.sprites({
      name: 'brassSparks',
      sprite: 'spark',
      at: flat ? ATTACK : 0,
      rate: sparkRate * 0.55 * n,
      life: [0.32, 0.5],
      from: { shape: 'box', w: baseRadius * 1.15, h: coneH * 1.1, at: [0, 0] },
      dir: 0.35,
      spread: 2.2,
      speed: calm ? [0.4, 0.9] : [0.9, 2.0 * Math.sqrt(H)],
      drag: 2.6,
      gravity: 2.4,
      size: [sparkSize * 0.8, sparkSize * 1.25],
      aspect: pixel ? [1.2, 1.8] : [2.0, 3.4],
      sizeOver: sparkSizeOver,
      alphaOver: flat ? fade(0, 0) : fade(0.1, 0.35),
      color: ['core', 'primary', 'secondary'],
      glow: flat ? 0 : 0.95,
      close: shrinkSprites,
    });

    fx.sprites({
      name: 'brassSparks',
      sprite: 'mote',
      at: flat ? ATTACK : 0,
      rate: sparkRate * 0.45 * n,
      life: [0.4, 0.5],
      from: { shape: 'box', w: baseRadius * 1.25, h: coneH * 1.2, at: [0, 0.04 * H] },
      dir: Math.PI / 2,
      spread: 1.8,
      speed: calm ? [0.25, 0.6] : [0.45, 1.05 * Math.sqrt(H)],
      drag: 2.2,
      gravity: -0.9,
      size: [sparkSize * 0.85, sparkSize * 1.35],
      sizeOver: sparkSizeOver,
      alphaOver: flat ? fade(0, 0) : fade(0.12, 0.38),
      wobble: { amp: calm ? 0.03 : 0.07, freq: 2.0 },
      color: ['accent', 'core', 'primary'],
      glow: flat ? 0 : 0.92,
      close: shrinkSprites,
    });

    // Crisp stop-work lock click burst when the winding halts.
    fx.sprites({
      name: 'brassSparks',
      when: 'stop',
      sprite: 'spark',
      count: Math.max(4, sparkRate * 0.8 * k),
      emit: 0.06,
      life: [0.2, 0.34],
      from: { shape: 'ring', r: baseRadius * 0.82, at: [0, baseY + 0.06 * H] },
      speed: calm ? [0.7, 1.4] : [1.4, 2.8],
      drag: 3.4,
      gravity: 3.2,
      size: [sparkSize * 0.85, sparkSize * 1.3],
      aspect: pixel ? [1.2, 1.8] : [2.0, 3.2],
      sizeOver: fall(0.35),
      alphaOver: flat ? fade(0, 0) : fall(0.4),
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0 : 0.95,
    });
  }

  // Lamp pool light tracking the brass cone brightness.
  fx.light({
    name: 'baseRing',
    at: flat ? ATTACK : 0,
    pos: [0.12 * coneW, 0.08 * coneH],
    color: 'primary',
    radius: 3.0 * H,
    intensity: (u) => (calm ? 0.85 : 1.15) * (0.75 + 0.35 * breathe(u)),
    close: { alpha: keys([0, 1], [0.55, 0]) },
  });

  // Clockwork audio: crisp winding engagement click, sustained winding hum, stop-work lock click.
  fx.sound('pop', { at: 0.02, pitch: 1.32, volume: 0.55 });
  fx.sound('charge', { loop: true, pitch: 0.78, volume: 0.32 });
  fx.sound('pop', { when: 'stop', pitch: 0.84, volume: 0.68 });
  fx.sound('sparkle', { when: 'stop', pitch: 1.24, volume: 0.42 });
  if (!calm) {
    fx.feel({ at: 0.02, shake: 0.05, zoom: 0.012 });
    fx.feel({ when: 'stop', shake: 0.08, zoom: 0.015 });
  }
}

export default defineEffect({
  id: 'tech.fusee-chain-winding',
  title: 'Fusee Chain Winding',
  category: 'tech',
  kind: 'orbit',
  objects: ['arborShaft', 'fuseeCone'],
  source: 'fusee-chain-winding/fusee-cone-taper-sweep',
  use: 'A tall grooved brass fusee cone turns steadily on its arbor while a narrowing band of lamplight climbs its flank and winds a taut chain. Play it on a clockwork mechanism, dynamo or charging device and stop it when winding locks.',
  find: {
    en: ['fusee chain winding', 'clockwork', 'brass cone', 'winding spring', 'horology', 'gear train', 'arbor', 'steampunk', 'mechanical charge'],
    zh: ['宝塔轮上弦', '发条锥轮', '钟表机械', '黄铜锥体', '链条卷绕', '蓄力机械'],
  },
  events: ['charge.gather', 'buff.speed'],
  timing: 'sustained',
  duration: PERIOD,
  attack: ATTACK,
  release: RELEASE,
  extent: 1.9,
  // At coneHeight 1.7, taperAngle 1.65 and chainLength 1.75, the cone, chain and stop sparks reach about 4.35 units.
  extentMax: 4.35,
  center: [0.22, 0.04],
  elemental: true,
  params: {
    taperAngle: {
      default: 1,
      min: 0.35,
      max: 1.65,
      about: 'How sharply the brass fusee cone narrows from its wide base wheel to its small upper tip.',
    },
    rimGlint: {
      default: 1,
      min: 0,
      max: 2,
      about: 'Strength and size of the narrowing rim-glint band and specular star climbing the flank; 0 for none.',
    },
    coneHeight: {
      default: 1.15,
      min: 0.7,
      max: 1.7,
      about: 'Overall height and stature of the turning brass fusee cone and its vertical arbor, in units.',
    },
    grooveCount: {
      default: 8,
      min: 4,
      max: 14,
      about: 'How many helical chain grooves are carved along the sloping flank of the fusee cone; rounded to a whole number.',
    },
    turnRate: {
      default: 1,
      min: 0,
      max: 3,
      about: 'Full rotations the fusee cone and its climbing lamp band complete every 2 s; 0 holds them still. Rounded to a whole number.',
    },
    bandWidth: {
      default: 1,
      min: 0.45,
      max: 1.9,
      about: 'Vertical thickness of the bright band of lamplight sweeping up from the wide base to the narrow tip.',
    },
    chainLength: {
      default: 1,
      min: 0,
      max: 1.75,
      about: 'How far the taut fusee chain extends out from the turning cone flank; 0 for none.',
    },
    sparkRate: {
      default: 10,
      min: 0,
      max: 26,
      about: 'Fine brass filings and lamplight motes shed from the turning cone per second; 0 for none.',
    },
  },
  variants: {
    chronometer: {
      about: 'Warm burnished brass and golden lamplight on a finely grooved marine chronometer fusee with crisp rim glints.',
      colors: ['#f5c249', '#8a541a', '#ffe89e', '#fffdf2'],
      params: { grooveCount: 12, taperAngle: 1.15, rimGlint: 1.45, bandWidth: 1.15, sparkRate: 14 },
    },
    bluedSteel: {
      about: 'Cool tempered blue-steel arbor and silver-cyan cone turning briskly with bright metallic sparks.',
      colors: ['#56c8ff', '#274c9c', '#c9f0ff', '#f5fcff'],
      params: { turnRate: 2, taperAngle: 1.4, grooveCount: 10, rimGlint: 1.6, sparkRate: 20, bandWidth: 0.75 },
    },
    towerClock: {
      about: 'A tall, steep cathedral clock fusee turning slowly under a broad lantern band with a long heavy chain.',
      params: { coneHeight: 1.5, taperAngle: 1.35, grooveCount: 6, bandWidth: 1.65, chainLength: 1.55, sparkRate: 8 },
      speed: 0.75,
      pitch: 0.72,
    },
    pocketWatch: {
      about: 'A dainty miniature fusee with fine threading, quick turns and no loose sparks, for compact mechanisms.',
      scale: 0.72,
      speed: 1.3,
      params: { coneHeight: 0.85, grooveCount: 13, turnRate: 2, sparkRate: 0, chainLength: 0.75 },
      volume: 0.65,
    },
    antiqueCopper: {
      about: 'Deep patinated copper and rose-gold highlights with a gentle barrel taper and no base bearing ring.',
      colors: ['#e07b4f', '#6b2e1f', '#ffbe86', '#fff0e0'],
      params: { taperAngle: 0.55, bandWidth: 1.4, rimGlint: 1.25, grooveCount: 7 },
      parts: { baseRing: { off: true } },
    },
    candyCord: {
      about: 'A glossy raspberry candy cord winds around a turning drum in soft pink and cream coils.',
      colors: ['#ffcfcb', '#db0b40', '#ff4770', '#fff8e2'],
      params: { taperAngle: 0.35, grooveCount: 7, turnRate: 1, bandWidth: 0.6, rimGlint: 0.18, chainLength: 1.12, sparkRate: 0 },
      parts: { baseRing: { off: true }, chainLead: { size: 2 } },
      glow: 0.15,
    },
  },
  build(fx) {
    fuseeWinding(fx, false);
  },
  reduced(fx) {
    fuseeWinding(fx, true);
  },
});
