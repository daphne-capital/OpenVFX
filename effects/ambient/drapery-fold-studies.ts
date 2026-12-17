import { defineEffect, ease, fade, fall, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import {
  draperyBeam,
  draperyLamp,
  draperyLinen,
  draperyStand,
} from '../../shapes/ambient-drapery-fold-studies.ts';

type Params =
  | 'size'
  | 'lampAngle'
  | 'ridgeHeight'
  | 'shadowDepth'
  | 'foldCount'
  | 'beamReach'
  | 'flicker'
  | 'motes';

// Exact whole number of frames in both toon (30 at 15 fps) and pixel (24 at 12 fps) for seamless loops.
const PERIOD = 2;
// Smooth settle past attack so flat themes never draw half-faded standing layers.
const OPEN = 0.28;
// Clean release when stopped.
const RELEASE = 0.55;

/** Solid scale-down close over release: brief settle then shrinks cleanly to 0 before the end. */
function shutScale(endAt: number): (e: number) => number {
  return (e) => {
    if (e < 0.14) return 1 + 0.04 * ease.out(e / 0.14);
    if (e >= endAt) return 0;
    return 1.04 * (1 - ease.in((e - 0.14) / (endAt - 0.14)));
  };
}

function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.size * 1.12;
  const folds = Math.round(fx.p.foldCount);
  const lampAngle = fx.p.lampAngle;
  const ridge = fx.p.ridgeHeight;
  const shadowDepth = fx.p.shadowDepth;
  const beam = fx.p.beamReach;
  const flicker = Math.round(fx.p.flicker);
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const solid = flat ? 1 : 0;
  const calmFlag = calm ? 1 : 0;

  // Per-play seeded variation so different seeds shift wood grain, linen weave and flame phase.
  const phase = fx.rand.next();
  const grainPhase = fx.rand.next();

  // Lamp height on the left moves from low (-0.54*S) up to high (+0.38*S) with lampAngle.
  const angleT = Math.max(0, Math.min(1, (lampAngle - 0.1) / 0.8));
  const lampYLocal = -0.54 + 0.92 * angleT;
  const lampPos = [-1.02 * S, lampYLocal * S] as const;

  const anchorX = 0.08 * S;
  const anchorY = 0.0;
  const introGrow = (u: number): number => 0.22 + 0.78 * ease.outBack(u);
  const growPos = (pos: readonly [number, number]): ((u: number) => readonly [number, number]) => (u) => {
    const g = introGrow(u);
    return [anchorX + (pos[0] - anchorX) * g, anchorY + (pos[1] - anchorY) * g];
  };
  const introAlpha = flat ? 1 : fade(0.14, 0);

  const closeBody = flat
    ? { size: shutScale(0.76) }
    : { size: shutScale(0.76), alpha: keys([0, 1], [0.5, 1], [0.78, 0]) };
  const closeLamp = flat
    ? { size: shutScale(0.68) }
    : { size: shutScale(0.68), alpha: keys([0, 1], [0.44, 1], [0.7, 0]) };
  const closeBeam = flat
    ? { size: shutScale(0.42) }
    : { size: shutScale(0.42), alpha: keys([0, 1], [0.25, 1], [0.44, 0]) };

  const framePos = [0.22 * S, 0.02 * S] as const;

  // ---- 1. Wooden studio drapery rail, right upright post & brass pins (`stand`)
  const standW = 1.26 * S;
  const standH = 1.06 * S;
  const standP = { folds, lampY: lampYLocal, phase: grainPhase, solid };

  fx.shape(draperyStand, {
    name: 'stand',
    loop: false,
    dur: OPEN,
    pos: growPos(framePos),
    size: [(u) => standW * introGrow(u), (u) => standH * introGrow(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: 0.14,
    alpha: introAlpha,
    p: standP,
    close: closeBody,
  });
  fx.shape(draperyStand, {
    name: 'stand',
    at: OPEN,
    pos: framePos,
    size: [standW, standH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: 0.14,
    p: standP,
    close: closeBody,
  });

  // ---- 2. Directional raking light fan (`rakingBeam`): in flat themes drawn just behind the drape so crisp
  // solid light rays shine cleanly from the lamp to the near fold edge; in soft themes drawn after the drape.
  const beamPos = [0.16 * S, 0.02 * S] as const;
  const beamW = 1.34 * S;
  const beamH = 0.96 * S;
  const beamCore: Role = fx.recoloured('rakingBeam', true) ? 'primary' : 'core';
  const beamP = { lampY: lampYLocal - 0.02, beam, flicker, calm: calmFlag, solid };
  const addBeam = (): void => {
    fx.shape(draperyBeam, {
      name: 'rakingBeam',
      at: OPEN,
      pos: beamPos,
      size: [beamW, beamH],
      color: 'accent',
      color2: beamCore,
      color3: 'primary',
      glow: flat ? 0.15 : 0.85,
      p: beamP,
      close: closeBeam,
    });
  };
  if (flat) addBeam();

  // ---- 3. Hanging pleated linen drape with analytic raking light & trough shadows (`drape`)
  const drapeW = 1.02 * S;
  const drapeH = 0.96 * S;
  const drapeP = { folds, ridge, lampAngle, shadowDepth, flicker, beam, phase, calm: calmFlag, solid };

  fx.shape(draperyLinen, {
    name: 'drape',
    loop: false,
    dur: OPEN,
    pos: growPos(framePos),
    size: [(u) => drapeW * introGrow(u), (u) => drapeH * introGrow(u)],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.24,
    alpha: introAlpha,
    p: { ...drapeP, calm: 1 },
    close: closeBody,
  });
  fx.shape(draperyLinen, {
    name: 'drape',
    at: OPEN,
    pos: framePos,
    size: [drapeW, drapeH],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.24,
    p: drapeP,
    close: closeBody,
  });

  // ---- 4. Grazing ridge highlight ribbons tracing exact illuminated fold crests (`ridgeLines`)
  // Placed cleanly on 3 primary ridge crests matching draperyLinen's exact organic fold bend.
  const ridgeClose = {
    size: keys([0, 1], [0.4, 0]),
    alpha: keys([0, 1], [0.35, 1], [0.42, 0]),
  };
  const ridgeCount = Math.min(3, folds);
  const lowBoost = 1 - angleT;
  const ridgeCore: Role = fx.recoloured('ridgeLines', true) ? 'primary' : 'core';

  for (let i = 0; i < ridgeCount; i += 1) {
    const foldIdx = Math.floor(((i + 0.5) * folds) / ridgeCount);
    const xBase = ((foldIdx + 0.5) / folds) * 2 - 1;
    const ridgeW = (0.048 + 0.026 * ridge * (0.6 + 0.4 * lowBoost)) * S * (flat ? 1.25 : 1.0);
    fx.ribbon({
      name: 'ridgeLines',
      at: OPEN * 0.7,
      path: (s, u) => {
        const yLocal = 0.70 - s * 1.38;
        const v = Math.max(0, Math.min(1, (0.74 - yLocal) / 1.48));
        const halfW = (0.76 + 0.068 * v) * S;
        const bendPhase =
          0.26 * Math.sin(v * Math.PI + phase * TAU) * (0.45 + 0.55 * (1 - Math.abs(xBase))) +
          0.16 * Math.sin(v * 5.2 + xBase * 2.1 + phase * 4.3) * v;
        const xRel = xBase - bendPhase / (folds * Math.PI);
        const sway = calm ? 0 : 0.022 * S * Math.sin(u * TAU + yLocal * 2.4 + phase * TAU) * v;
        const x = 0.22 * S + xRel * halfW - 0.02 * S + sway;
        return [x, yLocal * S];
      },
      width: (u) => {
        const flickMod = calm ? 1 : 0.85 + 0.25 * Math.sin(u * flicker * TAU + i * 0.9 + phase * TAU);
        return ridgeW * flickMod;
      },
      taper: (s) => Math.sin(s * Math.PI) * 0.85 + 0.15,
      color: ['accent', 'accent', ridgeCore],
      alpha: 0.92,
      glow: 0.72,
      segments: 18,
      close: ridgeClose,
    });
  }

  if (!flat) addBeam();

  // Dynamic studio lamp light pulsing gently with the tallow flame.
  fx.light({
    name: 'rakingBeam',
    at: OPEN * 0.5,
    pos: [-0.96 * S, (lampYLocal + 0.14) * S],
    color: 'accent',
    intensity: (u) => {
      const wave = calm ? 1 : 0.82 + 0.24 * Math.sin(u * flicker * TAU + phase * TAU);
      return (0.7 + 0.55 * beam) * wave;
    },
    radius: (2.2 + 1.1 * beam) * S,
    close: { alpha: keys([0, 1], [0.46, 0]) },
  });

  // ---- 5. Low studio tallow lamp saucer, handle & breathing teardrop flame (`lamp`)
  const lampW = 0.44 * S;
  const lampH = 0.50 * S;
  const lampP = { flicker, beam, phase, calm: calmFlag, solid };

  fx.shape(draperyLamp, {
    name: 'lamp',
    loop: false,
    dur: OPEN,
    pos: growPos(lampPos),
    size: [(u) => lampW * introGrow(u), (u) => lampH * introGrow(u)],
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: 0.65,
    alpha: introAlpha,
    p: { ...lampP, calm: 1 },
    close: closeLamp,
  });
  fx.shape(draperyLamp, {
    name: 'lamp',
    at: OPEN,
    pos: lampPos,
    size: [lampW, lampH],
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: 0.65,
    p: lampP,
    close: closeLamp,
  });

  // ---- 6. Studio dust motes rising in the warm lamp air & fine linen dust drifting down (`motes`)
  // Max life 1.0 s divides PERIOD = 2 s cleanly so loops are seamless.
  const moteRate = fx.p.motes * fx.intensity;
  const moteClose = { size: keys([0, 1], [0.35, 0]) };
  const moteSizeOver = pix ? keys([0, 0.35], [0.18, 1], [0.72, 0.8], [1, 0]) : fall(0.35);
  const moteAlphaOver = pix ? undefined : fade(0.14, 0.36);

  if (fx.p.motes > 0) {
    // Warm buoyant motes rising in the tallow lamp plume (real negative gravity).
    fx.sprites({
      name: 'motes',
      at: OPEN * 0.5,
      sprite: 'mote',
      rate: (calm ? 0.45 : 0.62) * moteRate,
      life: [0.55, 1.0],
      from: { shape: 'box', w: 1.15 * S, h: 0.55 * S, at: [-0.45 * S, (lampYLocal + 0.12) * S] },
      dir: Math.PI * 0.32,
      spread: 0.65,
      speed: calm ? [0.18 * S, 0.36 * S] : [0.32 * S, 0.68 * S],
      gravity: -1.85 * S,
      drag: 0.9,
      size: [0.052 * S, 0.088 * S],
      sizeOver: moteSizeOver,
      alphaOver: moteAlphaOver,
      wobble: calm ? undefined : { amp: 0.06 * S, freq: 1.2 },
      color: ['core', 'accent', 'primary'],
      glow: 0.95,
      close: moteClose,
    });

    // Fine studio linen dust drifting gently downward past the folds (real positive gravity for floor bounce).
    fx.sprites({
      name: 'motes',
      at: OPEN * 0.6,
      sprite: 'spark',
      rate: (calm ? 0.25 : 0.38) * moteRate,
      life: [0.5, 1.0],
      from: { shape: 'box', w: 1.25 * S, h: 0.85 * S, at: [0.22 * S, 0.12 * S] },
      dir: -0.2,
      spread: 0.85,
      speed: calm ? [0.15 * S, 0.3 * S] : [0.25 * S, 0.55 * S],
      gravity: 2.35 * S,
      drag: 1.1,
      size: [0.048 * S, 0.078 * S],
      aspect: pix ? [1, 1.4] : [1.3, 2.0],
      sizeOver: moteSizeOver,
      alphaOver: moteAlphaOver,
      color: ['primary', 'accent', 'core'],
      glow: 0.75,
      close: moteClose,
    });

    // Soft dust lift on settle and gentle puff when the lamp snuffs out.
    fx.sprites({
      name: 'motes',
      loop: false,
      at: 0.08,
      sprite: 'mote',
      count: Math.max(3, Math.round(fx.p.motes * 0.35 * k)),
      life: [0.35, 0.65],
      from: { shape: 'disc', r: 0.22 * S, at: [-0.94 * S, (lampYLocal + 0.16) * S] },
      dir: Math.PI * 0.38,
      spread: 0.9,
      speed: calm ? [0.3 * S, 0.6 * S] : [0.55 * S, 1.15 * S],
      gravity: -1.6 * S,
      drag: 1.4,
      size: [0.052 * S, 0.085 * S],
      sizeOver: moteSizeOver,
      alphaOver: moteAlphaOver,
      color: ['core', 'accent'],
      glow: 0.9,
    });

    fx.sprites({
      name: 'motes',
      when: 'stop',
      at: 0.01,
      sprite: 'mote',
      count: Math.max(4, Math.round(fx.p.motes * 0.45 * k)),
      life: [0.16, 0.28],
      from: { shape: 'disc', r: 0.18 * S, at: [-0.96 * S, (lampYLocal + 0.18) * S] },
      dir: Math.PI * 0.5,
      spread: 0.85,
      speed: calm ? [0.4 * S, 0.8 * S] : [0.8 * S, 1.5 * S],
      gravity: -1.9 * S,
      drag: 1.6,
      size: [0.055 * S, 0.088 * S],
      sizeOver: keys([0, 1], [0.65, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0.4),
      color: ['core', 'accent', 'primary'],
      glow: 0.95,
    });
  }

  // ---- Audio & subtle studio camera feel
  fx.sound('whoosh', { at: 0.04, pitch: 0.85, volume: 0.35 });
  fx.sound('sparkle', { loop: true, pitch: 0.65 + 0.1 * flicker, volume: 0.24 });
  fx.sound('pop', { when: 'stop', pitch: 0.78, volume: 0.45 });

  if (!calm) {
    fx.feel({ at: 0.06, zoom: 0.008 });
    fx.feel({ when: 'stop', shake: 0.025 });
  }
}

export default defineEffect({
  id: 'ambient.drapery-fold-studies',
  title: 'Drapery Fold Studies',
  category: 'ambient',
  kind: 'lightcast',
  objects: ['stand', 'drape', 'lamp'],
  source: 'drapery-fold-studies/raking-lamp-linen-ridge',
  use: 'Place in an artist studio, workshop alcove or study corner: a low tallow lamp casts raking light across a hanging pleated linen drape, throwing crisp dark shadows into every fold trough until stopped.',
  find: {
    en: [
      'drapery fold studies',
      'raking lamp',
      'linen drape',
      'tallow lamp',
      'cloth folds',
      'chiaroscuro',
      'studio drape',
      'fold shadow',
      'pleated linen',
    ],
    zh: ['衣褶写生', '侧光油灯', '亚麻挂布', '明暗褶皱', '画室垂布', '光影褶痕'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.22,
  extent: 2.05,
  // At size 1.5 (S = 1.68) and motes 28, buoyant/falling motes and stand reach up to ~3.2 units.
  extentMax: 3.35,
  params: {
    size: {
      default: 1.0,
      min: 0.65,
      max: 1.5,
      about: 'Overall scale of the drapery stand and tallow lamp study in units; 1.0 fits a studio prop.',
    },
    lampAngle: {
      default: 0.32,
      min: 0.1,
      max: 0.9,
      about: 'Elevation of the tallow lamp beside the cloth: 0.1 sets it low for sharp raking shadows, 0.9 lifts it high for softer folds.',
    },
    ridgeHeight: {
      default: 1.0,
      min: 0.35,
      max: 1.85,
      about: 'Depth and protrusion of the hanging linen ridges; higher ridges cast longer shadows and bolder scalloped hems.',
    },
    shadowDepth: {
      default: 1.0,
      min: 0.3,
      max: 1.8,
      about: 'Darkness and crispness of the shadow thrown by each ridge into the trough beside it.',
    },
    foldCount: {
      default: 5,
      min: 3,
      max: 8,
      about: 'Number of hanging linen folds draped across the wooden rail; rounded to a whole number.',
    },
    beamReach: {
      default: 1.0,
      min: 0.35,
      max: 1.75,
      about: 'Brightness and reach of the raking light fan grazing from the tallow lamp across the folds.',
    },
    flicker: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Gentle tallow flame breathing cycles per 2 s loop; rounded to a whole number.',
    },
    motes: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Studio dust motes drifting through the warm raking lamp light per second; 0 for none.',
    },
  },
  variants: {
    chiaroscuro: {
      about: 'Dramatic low-lamp studio study with deep amber-umber shadows, razor-sharp ridge highlights and slow flickering tallow light.',
      colors: ['#f2d8a7', '#6e3f23', '#ff9d2e'],
      params: { lampAngle: 0.12, ridgeHeight: 1.65, shadowDepth: 1.7, foldCount: 4, beamReach: 1.4 },
    },
    moonlitLinen: {
      about: 'Cool silver-blue light raking high across seven fine linen pleats with drifting motes and calm pacing.',
      colors: ['#cfe8ff', '#31496e', '#7de2ff'],
      params: { lampAngle: 0.78, foldCount: 7, ridgeHeight: 0.85, shadowDepth: 1.25, beamReach: 1.15, motes: 18 },
      speed: 0.75,
    },
    velvetStudy: {
      about: 'Rich crimson-plum studio drape with three broad heavy folds, warm gold raking rays and lively floating dust.',
      colors: ['#d94b78', '#42183a', '#ffd166'],
      params: { foldCount: 3, ridgeHeight: 1.5, shadowDepth: 1.5, lampAngle: 0.28, beamReach: 1.5, motes: 24, flicker: 3 },
    },
    cleanSketch: {
      about: 'A crisp daylight-toned drapery reference with no floating dust or light beam, highlighting only the rail, folds and lamp.',
      colors: ['#e8e2d0', '#5c6b73', '#f4a261'],
      params: { lampAngle: 0.45, foldCount: 6, shadowDepth: 1.1, motes: 0 },
      parts: { motes: { off: true }, rakingBeam: { off: true } },
      volume: 0.5,
      shake: 0,
    },
    swellingPleats: {
      about: 'Full billowing fabric pleats with deep rounded ridges and soft shadowed troughs, free of studio stand, lamp or dust.',
      colors: ['#e6d5c1', '#8f725c', '#fff3de'],
      params: {
        size: 1.25,
        foldCount: 5,
        ridgeHeight: 1.75,
        shadowDepth: 0.72,
        lampAngle: 0.62,
        beamReach: 0.9,
        flicker: 2,
        motes: 0,
      },
      parts: {
        stand: { off: true },
        lamp: { off: true },
        rakingBeam: { off: true },
        motes: { off: true },
      },
      glow: 0.35,
      speed: 1.35,
      shake: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
