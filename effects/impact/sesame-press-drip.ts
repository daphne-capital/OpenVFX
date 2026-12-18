import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import {
  ashPressWedge,
  sesamePressCake,
  woodenPressMallet,
} from '../../shapes/impact-sesame-press-drip.ts';

type Params =
  | 'knockForce'
  | 'rippleSpread'
  | 'pressRadius'
  | 'rippleCount'
  | 'wedgeSize'
  | 'swingSpeed'
  | 'oilDrips'
  | 'chips';

const DURATION = 1.45;

/** Builds both normal and reduced-motion (calm) versions from one shared choreography. */
function make(fx: Fx<Params>, calm: boolean): void {
  const force = fx.p.knockForce;
  const spread = fx.p.rippleSpread;
  const pressR = fx.p.pressRadius;
  const rings = Math.round(fx.p.rippleCount);
  const wedgeS = fx.p.wedgeSize;
  const swingSpd = fx.p.swingSpeed;
  const dripCount = Math.round(fx.p.oilDrips);
  const chipCount = Math.round(fx.p.chips);
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Part-specific recolour helper: swap hot core to primary when a part is recoloured on its own.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // Choreography timestamps in seconds, scaled by swingSpeed while finishing cleanly before DURATION.
  const tKnock = Math.min(0.34, 0.21 / Math.pow(swingSpd, 0.7));
  const tMalletEnd = Math.min(0.84, tKnock + 0.38 / Math.pow(swingSpd, 0.45));
  const tRippleEnd = Math.min(1.18, tKnock + 0.88 / Math.pow(swingSpd, 0.25));
  const tEnd = Math.min(1.26, Math.max(tRippleEnd + 0.12, 1.08));

  // Subtle per-play angle variation so each strike feels organically hand-swung.
  const wedgeLean = fx.rand.range(-0.08, 0.08);
  const rippleSeedAngle = fx.rand.range(0, TAU);

  // ---- 1. Banded wooden sesame press rim & textured seed mash cake (space: 'ground')
  const rimQuadW = pressR * 1.42 * k;
  const rimQuadH = pressR * 1.10 * k;
  const openU = Math.min(0.14, tKnock * 0.5 / tEnd);
  const closeU = 0.84;
  const scalePress = (full: number) => (u: number): number => {
    if (u < openU) return full * (0.2 + 0.8 * ease.outBack(u / Math.max(1e-4, openU)));
    if (u > closeU) return full * Math.max(0, 1 - ease.in((u - closeU) / Math.max(1e-4, 1 - closeU)));
    return full;
  };
  const knockU = tKnock / tEnd;
  const rippleEndU = tRippleEnd / tEnd;
  const pressRipple = (u: number): number => {
    if (u <= knockU) return 0;
    return Math.min(1, ease.out((u - knockU) / Math.max(1e-4, rippleEndU - knockU)));
  };

  fx.shape(sesamePressCake, {
    name: 'pressRim', space: 'ground', dur: tEnd, pos: [0, 0],
    size: [scalePress(rimQuadW), scalePress(rimQuadH)],
    color: 'secondary', color2: 'primary', color3: 'accent',
    glow: soft ? 0.55 : 0.08,
    p: {
      ripple: pressRipple,
      spread,
      rings,
      force,
      glow: soft ? 0.7 : 0,
    },
  });

  // ---- 2. Short ash hardwood wedge set into the seed cake seam, driven downward on impact
  const wedgeW = 0.56 * wedgeS * k;
  const wedgeH = 0.72 * wedgeS * k;
  const driveDepth = (0.16 + 0.18 * force) * wedgeS * k;
  const wedgeRestY = 0.48 * wedgeS * k;
  const wedgePos = (u: number): Vec2 => {
    if (u < knockU) return [0, wedgeRestY];
    const f = Math.min(1, (u - knockU) / 0.14);
    const driven = wedgeRestY - driveDepth * ease.outCubic(f);
    return [0, driven];
  };
  const wedgeFlash = (u: number): number => {
    if (u < knockU) return 0;
    const f = (u - knockU) / 0.22;
    return f >= 1 ? 0 : Math.sin(f * Math.PI) * Math.min(1.2, 0.7 + 0.4 * force);
  };

  fx.shape(ashPressWedge, {
    name: 'wedge', dur: tEnd, pos: wedgePos,
    size: [scalePress(wedgeW), scalePress(wedgeH)],
    rot: calm ? 0 : wedgeLean,
    color: 'primary', color2: 'secondary', color3: hot('wedge'),
    glow: soft ? 0.65 : 0.1,
    p: { flash: wedgeFlash, glow: soft ? 0.72 : 0 },
  });

  // ---- 3. Wooden workshop mallet swinging down once onto the ash wedge crown
  const malletW = 0.88 * Math.sqrt(wedgeS) * k;
  const malletH = 0.72 * Math.sqrt(wedgeS) * k;
  const strikeFrac = Math.min(0.62, tKnock / Math.max(1e-4, tMalletEnd));
  // Pivot point right above the ash wedge crown where the mallet barrel head lands.
  const hitY = wedgeRestY + wedgeH * 0.66;
  const malletPos = (u: number): Vec2 => {
    const restX = 0.34 * malletW;
    if (u < strikeFrac) {
      const f = u / Math.max(1e-4, strikeFrac);
      // Cocks back slightly then drops swiftly onto the wedge crown.
      const lift = calm ? (1 - f) * 0.35 : Math.sin(f * Math.PI) * 0.22 + (1 - ease.inCubic(f)) * 0.42;
      return [restX + lift * 0.45, hitY + lift * 0.75];
    }
    const r = (u - strikeFrac) / Math.max(1e-4, 1 - strikeFrac);
    const recoil = ease.outCubic(r) * 0.38;
    const drivenY = hitY - driveDepth * (1 - r * 0.45);
    return [restX + recoil * 0.35, drivenY + recoil * 0.55];
  };
  const malletRot = (u: number): number => {
    if (calm) return 0;
    if (u < strikeFrac) {
      const f = u / Math.max(1e-4, strikeFrac);
      return 0.55 * (1 - ease.inCubic(f)) + 0.16 * Math.sin(f * Math.PI);
    }
    const r = (u - strikeFrac) / Math.max(1e-4, 1 - strikeFrac);
    return -0.08 * (1 - r) + 0.34 * ease.out(r);
  };
  const malletScale = (full: number) => (u: number): number => {
    if (u < 0.14) return full * (0.25 + 0.75 * ease.out(u / 0.14));
    if (u > 0.74) return full * Math.max(0, 1 - ease.in((u - 0.74) / 0.26));
    return full;
  };
  const malletFlash = (u: number): number => {
    const d = Math.abs(u - strikeFrac);
    return d > 0.18 ? 0 : (1 - d / 0.18) * Math.min(1.2, 0.7 + 0.35 * force);
  };

  fx.shape(woodenPressMallet, {
    name: 'mallet', dur: tMalletEnd, pos: malletPos,
    size: [malletScale(malletW), malletScale(malletH)],
    rot: malletRot,
    color: 'secondary', color2: 'primary', color3: hot('mallet'),
    glow: soft ? 0.55 : 0.08,
    p: { flash: malletFlash, glow: soft ? 0.65 : 0 },
  });

  // ---- 4. Expanding concentric mash-surface ripple arc ribbons that die cleanly at the wooden rim
  const ribAt = tKnock;
  const ribDur = Math.max(0.32, tRippleEnd - tKnock);
  const ribW = (0.048 + 0.036 * force) * (flat ? Math.min(chunk, 1.35) : 1) * k;
  // Clamp expanding ripple arcs inside the wooden press rim so they always die away cleanly at the rim.
  const maxRx = Math.min(rimQuadW * 0.49, pressR * 0.68 * spread * k);
  const maxRy = Math.min(rimQuadH * 0.49, pressR * 0.53 * spread * k);

  for (let arcIdx = 0; arcIdx < 2; arcIdx += 1) {
    const aStart = rippleSeedAngle + arcIdx * Math.PI;
    const aSpan = Math.PI * 0.92;
    const delay = arcIdx * 0.04;
    const dur = Math.max(0.24, ribDur - delay);
    fx.ribbon({
      name: 'ripples', space: 'ground', at: ribAt + delay, dur,
      path: (s, u): Vec2 => {
        const expand = 0.20 + 0.80 * ease.outCubic(u);
        const a = aStart + s * aSpan;
        return [Math.cos(a) * maxRx * expand, Math.sin(a) * maxRy * expand];
      },
      width: keys([0, ribW * 0.5], [0.22, ribW], [0.76, ribW * 0.45], [0.95, ribW * 0.08], [1, 0]),
      taper: (s) => 0.35 + 0.65 * Math.sin(s * Math.PI),
      color: own('ripples') ? ['primary', 'secondary', 'primary'] : ['accent', 'core', 'accent'],
      alpha: flat ? 1 : keys([0, 0.92], [0.78, 0.85], [1, 0]),
      glow: soft ? 0.95 : 0.25,
      segments: 20,
    });
  }

  // ---- 5. Golden sesame oil drips squeezed out around the wedge seam & rim under real gravity
  if (dripCount > 0) {
    const dripAt = tKnock + 0.02;
    const dripEmit = Math.max(0.14, Math.min(0.36, tRippleEnd - dripAt - 0.28));
    const dripMaxLife = Math.max(0.20, Math.min(0.42, tEnd - dripAt - dripEmit));
    const dripMinLife = Math.max(0.13, dripMaxLife * 0.56);
    const dripBase = (0.062 + 0.026 * force) * k * (flat ? 1.08 : 1.05);

    fx.sprites({
      name: 'oilDrips', sprite: 'mote',
      at: dripAt, emit: dripEmit, count: dripCount * n,
      life: [dripMinLife, dripMaxLife],
      from: { shape: 'line', from: [-pressR * 0.52 * k, 0.16], to: [pressR * 0.52 * k, 0.16] },
      dir: Math.PI / 2, spread: 1.9,
      speed: [0.65 * Math.sqrt(force), 1.75 * Math.sqrt(force)],
      gravity: 7.4,
      drag: 0.7,
      size: [dripBase * 0.72, dripBase * 1.28],
      aspect: pix ? [1, 1.2] : [1.15, 1.5],
      rot: 'velocity',
      sizeOver: pix ? keys([0, 0.5], [0.16, 1], [0.76, 0.85], [1, 0]) : keys([0, 0.4], [0.16, 1], [0.75, 0.78], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0.26),
      color: ['core', 'primary', 'accent'],
      glow: soft ? 0.88 : 0.18,
    });
  }

  // ---- 6. Ash wood chips & sesame husks kicked off the wedge crown by the mallet strike under gravity
  if (chipCount > 0) {
    const chipAt = tKnock;
    const chipMaxLife = Math.max(0.22, Math.min(0.44, tEnd - chipAt - 0.12));
    const chipMinLife = Math.max(0.14, chipMaxLife * 0.55);
    const chipBase = (0.056 + 0.024 * force) * k * (flat ? 1.08 : 1);

    fx.sprites({
      name: 'chips', sprite: 'shard',
      at: chipAt, emit: 0.04, count: chipCount * n,
      life: [chipMinLife, chipMaxLife],
      from: { shape: 'disc', r: 0.14 * wedgeS * k, at: [0, wedgeRestY + wedgeH * 0.42] },
      dir: Math.PI / 2, spread: 2.1,
      speed: [1.1 * Math.sqrt(force), 2.8 * Math.sqrt(force)],
      gravity: 6.8,
      drag: 1.3,
      size: [chipBase * 0.72, chipBase * 1.28],
      aspect: pix ? [1, 1.25] : [1.2, 1.8],
      rot: [0, TAU],
      spin: calm ? [-1, 1] : [-6, 6],
      sizeOver: pix ? keys([0, 0.5], [0.16, 1], [0.75, 0.82], [1, 0]) : keys([0, 0.4], [0.16, 1], [0.75, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0.26),
      color: ['primary', 'accent', 'secondary'],
      glow: soft ? 0.65 : 0.12,
    });
  }

  // ---- Impact lamp flash, wooden mallet thud feel, and timed workshop sounds
  fx.light({
    name: 'light', at: tKnock, dur: Math.max(0.3, tEnd - tKnock), pos: [0, wedgeRestY * 0.5],
    color: 'primary',
    intensity: keys([0, 1.15 * force], [0.35, 0.55], [1, 0]),
    radius: pressR * 2.1 + 0.8,
  });

  if (!calm) {
    fx.feel({ at: tKnock, shake: Math.min(0.28, 0.10 * force), hitstop: Math.round(22 * Math.min(1.5, force)), zoom: 0.018 });
  }
  fx.sound('whoosh', { at: 0.03, pitch: 1.1 * Math.pow(swingSpd, 0.2), volume: 0.4 });
  fx.sound('heavy', { at: tKnock, pitch: 1.18, volume: Math.min(0.85, 0.52 + 0.2 * force) });
  fx.sound('pop', { at: Math.min(tEnd - 0.14, tKnock + 0.14), pitch: 0.92, volume: 0.48 });
}

export default defineEffect({
  id: 'impact.sesame-press-drip',
  title: 'Sesame Press Drip',
  category: 'impact',
  kind: 'rings',
  objects: ['pressRim', 'wedge', 'mallet'],
  use: 'A wooden mallet strikes an ash wedge set into a stacked sesame seed cake, sending ripples outward across the mash surface to the wooden rim and squeezing out oil drips. Play it at the impact spot.',
  find: {
    en: ['sesame press', 'oil press', 'ash wedge', 'wooden mallet', 'mash ripple', 'wedge knock', 'seed cake', 'oil drip'],
    zh: ['芝麻榨油', '木楔敲击', '榨油机', '木槌敲打', '油渣涟漪', '芝麻饼', '初榨油滴'],
  },
  events: ['hit.heavy', 'break.wood'],
  timing: 'once',
  duration: DURATION,
  center: [0, 0.25],
  extent: 2.15,
  extentMax: 3.35,
  elemental: true,
  source: 'sesame-press-drip/ash-wedge-first-knock',
  params: {
    knockForce: {
      default: 1, min: 0.45, max: 1.8,
      about: 'Strength of the wooden mallet blow: drives the ash wedge deeper, boosts ripple energy and camera knock.',
    },
    rippleSpread: {
      default: 1, min: 0.55, max: 1.4,
      about: 'How far outward the concentric ripples travel across the sesame mash surface toward the wooden rim.',
    },
    pressRadius: {
      default: 1.35, min: 0.85, max: 1.9,
      about: 'Radius in units of the banded wooden press rim and sesame seed cake.',
    },
    rippleCount: {
      default: 3, min: 1, max: 5,
      about: 'Number of concentric ripple crests running across the mash surface; rounded to a whole number.',
    },
    wedgeSize: {
      default: 1, min: 0.65, max: 1.45,
      about: 'Size of the tapered hardwood ash wedge set into the central seam.',
    },
    swingSpeed: {
      default: 1, min: 0.6, max: 1.7,
      about: 'How quickly the wooden mallet swings down to strike the ash wedge.',
    },
    oilDrips: {
      default: 14, min: 0, max: 34,
      about: 'Glossy sesame oil beads squeezed out around the seam and rim under gravity; 0 for none.',
    },
    chips: {
      default: 12, min: 0, max: 30,
      about: 'Ash wood chips and dry sesame husks kicked off the wedge crown by the blow; 0 for none.',
    },
  },
  variants: {
    roastedGold: {
      about: 'Rich toasted-sesame amber oil and warm hardwood blow sending five tight golden ripples and dense drips.',
      colors: ['#ffb627', '#6e3210', '#ffe694'],
      params: { knockForce: 1.45, rippleCount: 5, oilDrips: 28 },
    },
    firstPress: {
      about: 'Gentle cold-press tap in pale sage and ivory with wide slow ripples and no flying wood chips.',
      colors: ['#a3e675', '#2a5943', '#eefcc5'],
      speed: 0.85,
      params: { knockForce: 0.6, rippleSpread: 1.32, chips: 0 },
      parts: { chips: { off: true } },
    },
    heavyMallet: {
      about: 'Heavy crimson-and-copper workshop slam driving a broad wedge deep into a wide press cake.',
      colors: ['#ff5733', '#611924', '#ffd166'],
      params: { knockForce: 1.75, pressRadius: 1.75, wedgeSize: 1.35, chips: 26 },
    },
    mashOnly: {
      about: 'Pure sapphire-cyan shock ripples radiating across the press rim with the wooden mallet hidden.',
      colors: ['#45c4ff', '#1c3b6e', '#c4f5ff'],
      params: { rippleCount: 5, rippleSpread: 1.35 },
      parts: { mallet: { off: true } },
    },
    benchTap: {
      about: 'Compact miniature bench tap: smaller press rim, brisk knock and light drips.',
      scale: 0.65,
      speed: 1.3,
      params: { pressRadius: 1, wedgeSize: 0.8, oilDrips: 6, chips: 4 },
    },
    wallKnock: {
      about: 'A sharp knock on a wall sends a single split ring outward from the point of impact.',
      colors: ['#936448', '#ce9b63', '#e7c399'],
      speed: 1.25,
      params: { knockForce: 1.6, pressRadius: 1.85, swingSpeed: 1.65, oilDrips: 0, chips: 0 },
      parts: {
        pressRim: { off: true }, wedge: { off: true }, mallet: { off: true },
        ripples: { colors: ['#936448', '#ce9b63', '#e7c399'], size: 1.5 },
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
