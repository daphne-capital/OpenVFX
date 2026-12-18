import { bump, clamp01, defineEffect, ease, fade, keys, pulse, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { heldNodeRing, standingWaveColumn, tonewellVessel } from '../../shapes/energy-standing-wave-node-rings.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param = 'humLevel' | 'columnGlow' | 'tubeLength' | 'tubeWidth' | 'nodeCount' | 'ringRadius' | 'motes' | 'sparks';

const UP = Math.PI / 2;
/** One resonant cycle: 5/3 s is an exact integer frame count in both 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 5 / 3;
/** Seconds the glass tonewell and standing wave take to fill and lock in on play. */
const OPEN = 0.36;
/** Seconds the tonewell and held node rings take to release cleanly after stop(). */
const RELEASE = 0.62;
const GONE = 0.76;

/** Smooth resonant swell-then-collapse curve shared by the vessel, column and held rings on stop(). */
function closeScale(flat: boolean): (e: number) => number {
  return (e: number): number => {
    if (e < 0.14) return 1 + 0.06 * ease.out(e / 0.14);
    const s = 1.06 * (1 - ease.in(clamp01((e - 0.14) / (GONE - 0.14))));
    if (flat && s < 0.28) return 0;
    return Math.max(0, s);
  };
}

/** Both normal and reduced-motion versions share one builder so every part and parameter stays aligned. */
function make(fx: Fx<Param>, calm: boolean): void {
  const L = fx.p.tubeLength;
  const W = fx.p.tubeWidth;
  const hum = fx.p.humLevel;
  const colGlow = fx.p.columnGlow;
  const nodes = Math.round(fx.p.nodeCount);
  const bellies = nodes + 1;
  const ringR = fx.p.ringRadius;
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const vesselY = L * 0.52;
  const vesselQuadW = W * 1.12;
  const vesselQuadH = L * 0.63;
  const colQuadW = W * 0.94;
  const colQuadH = L * 0.58;
  // Exact bore vertical bounds in world space (matching standingWaveColumn's s in [0, 1] -> uv.y in [-0.62, +0.70]).
  const boreBot = vesselY - 0.62 * colQuadH;
  const boreTop = vesselY + 0.70 * colQuadH;
  const boreH = boreTop - boreBot;

  const breathe = pulse(1);
  const shut = closeScale(flat);
  const closeOpts = flat ? { size: shut } : { size: shut, alpha: keys([0, 1], [0.5, 1], [GONE, 0]) };
  const introAlpha = keys([0, 0.42], [0.24, 1], [1, 1]);
  const shrinkOut = { size: keys([0, 1], [0.4, 0]) };
  const motePaint = fx.look.backdrop === 'light' ? 'primary' : (['core', 'primary', 'primary'] as const);
  const sparkPaint = fx.look.backdrop === 'light' ? 'accent' : (['core', 'accent', 'accent'] as const);
  const ringThick = Math.max(0.088 * chunk * (0.78 + 0.22 * hum), pix ? 0.14 / Math.max(ringR, 0.5) : 0);

  // ---- Foreshortened ground resonance ring hugging the base of the stone plinth.
  const baseRx = Math.max(W * 1.48, ringR * 0.96);
  const baseRy = baseRx * 0.33;
  const basePos: [number, number] = [0, 0.12];
  if (flat) {
    fx.shape(solidRing, {
      name: 'baseGlow', loop: false, dur: OPEN, pos: basePos, size: [baseRx, baseRy],
      color: 'accent', color2: 'primary', glow: 0,
      p: { radius: ramp(0.32, 0.82, ease.outCubic), width: ramp(0.11 * chunk, 0.085 * chunk) },
      alpha: (u) => (u < 1 ? 1 : 0),
    });
    fx.shape(solidRing, {
      name: 'baseGlow', at: OPEN, pos: basePos, size: [baseRx, baseRy],
      color: 'accent', color2: 'primary', glow: 0,
      p: {
        radius: (u) => 0.82 + 0.06 * hum * breathe(u),
        width: (u) => (0.085 + 0.025 * hum * breathe(u)) * chunk,
      },
      close: closeOpts,
    });
  } else {
    fx.shape(ring, {
      name: 'baseGlow', loop: false, dur: OPEN, pos: basePos, size: [baseRx * 1.2, baseRy * 1.2],
      color: 'accent', color2: 'primary', glow: 0.78, alpha: (u) => (u < 1 ? 0.78 * introAlpha(u) : 0),
      p: { radius: ramp(0.28 / 1.2, 0.8 / 1.2, ease.outCubic), width: 0.11 / 1.2 },
    });
    fx.shape(ring, {
      name: 'baseGlow', at: OPEN, pos: basePos, size: [baseRx * 1.2, baseRy * 1.2],
      color: 'accent', color2: 'primary', glow: 0.8,
      alpha: (u) => clamp01((0.58 + 0.26 * hum * breathe(u)) * (0.65 + 0.35 * colGlow)),
      p: {
        radius: (u) => (0.8 + 0.06 * hum * breathe(u)) / 1.2,
        width: (u) => (0.105 + 0.03 * hum * breathe(u)) / 1.2,
      },
      close: closeOpts,
    });
  }

  // ---- Back halves of the held harmonic node rings (drawn BEHIND the glass tonewell for true 3D wrap).
  const ringHalfW = Math.max(ringR, W * 0.72);
  const ringHalfH = ringHalfW * 0.36;
  const emitNodeRings = (half: -1 | 1): void => {
    for (let i = 1; i <= nodes; i += 1) {
      const frac = i / bellies;
      const nodeY = boreBot + frac * boreH;
      const phaseOff = (i - 1) / Math.max(nodes, 1);
      const dirSign = i % 2 === 0 ? -1 : 1;
      const staggerAt = OPEN * (0.14 + 0.42 * frac);
      const introDur = Math.max(0.08, OPEN - staggerAt);

      fx.shape(heldNodeRing, {
        name: 'nodeRings', loop: false, at: staggerAt, dur: introDur,
        pos: [0, nodeY],
        size: [
          (u) => ringHalfW * (0.3 + 0.7 * ease.outBack(u)),
          (u) => ringHalfH * (0.3 + 0.7 * ease.outBack(u)),
        ],
        color: 'accent', color2: 'core', color3: 'primary', glow: soft ? 0.82 : 0.06,
        alpha: (u) => (u < 1 ? (flat ? 1 : ease.out(u)) : 0),
        p: {
          phase: (u) => phaseOff + dirSign * (u - 1) * (introDur / PERIOD),
          hum,
          thickness: ringThick,
          tilt: 2.9,
          calm: calm ? 1 : 0,
          half,
        },
      });
      fx.shape(heldNodeRing, {
        name: 'nodeRings', at: OPEN,
        pos: [0, nodeY],
        size: [ringHalfW, ringHalfH],
        color: 'accent', color2: 'core', color3: 'primary', glow: soft ? 0.84 : 0.06,
        p: {
          phase: (u) => phaseOff + dirSign * u,
          hum,
          thickness: ringThick,
          tilt: 2.9,
          calm: calm ? 1 : 0,
          half,
        },
        close: closeOpts,
      });
    }
  };
  emitNodeRings(-1);

  // ---- Standing-wave air column filling the glass bore from end to end with pulsing antinode bellies.
  fx.shape(standingWaveColumn, {
    name: 'column', loop: false, dur: OPEN, pos: [0, vesselY], size: [colQuadW, colQuadH],
    color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.65 : 0.08,
    alpha: (u) => (u < 1 ? (flat ? 1 : introAlpha(u)) : 0),
    p: {
      bellies,
      phase: (u) => (u - 1) * (OPEN / PERIOD),
      hum,
      glowAmt: colGlow,
      fill: ramp(0.14, 1, ease.outCubic),
      calm: calm ? 1 : 0,
    },
  });
  fx.shape(standingWaveColumn, {
    name: 'column', at: OPEN, pos: [0, vesselY], size: [colQuadW, colQuadH],
    color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.68 : 0.08,
    p: {
      bellies,
      phase: (u) => u,
      hum,
      glowAmt: colGlow,
      fill: 1,
      calm: calm ? 1 : 0,
    },
    close: closeOpts,
  });

  // ---- Slender sealed glass tonewell vessel standing on its stepped stone plinth with brass collars.
  fx.shape(tonewellVessel, {
    name: 'vessel', loop: false, dur: OPEN,
    pos: (u) => [0, vesselY * (0.28 + 0.72 * ease.outBack(u))],
    size: [
      (u) => vesselQuadW * (0.7 + 0.3 * (0.28 + 0.72 * ease.outBack(u))),
      (u) => vesselQuadH * (0.28 + 0.72 * ease.outBack(u)),
    ],
    color: 'primary', color2: 'secondary', color3: 'accent', glow: soft ? 0.16 : 0.02,
    alpha: (u) => (u < 1 ? (flat ? 1 : introAlpha(u)) : 0),
    p: { hum, aspect: L / Math.max(W, 0.2) },
  });
  fx.shape(tonewellVessel, {
    name: 'vessel', at: OPEN, pos: [0, vesselY], size: [vesselQuadW, vesselQuadH],
    color: 'primary', color2: 'secondary', color3: 'accent', glow: soft ? 0.16 : 0.02,
    p: { hum, aspect: L / Math.max(W, 0.2) },
    close: closeOpts,
  });

  // ---- Front halves of the held harmonic node rings (wrapping across the front of the glass tube).
  emitNodeRings(1);

  // ---- Resonant dust motes drifting upward through the humming bore under real buoyant (negative) gravity.
  if (fx.p.motes > 0) {
    const moteSpeed = 0.42 * (0.65 + 0.35 * L / 2.2);
    fx.sprites({
      name: 'motes', sprite: 'mote', rate: fx.p.motes * n, life: [0.55, 0.82],
      from: { shape: 'box', w: W * 0.9, h: boreH * 0.82, at: [0, boreBot + boreH * 0.45] },
      dir: UP, spread: 0.35, speed: [moteSpeed, moteSpeed * 1.65], gravity: -1.35 * (0.6 + 0.4 * hum), drag: 0.75,
      size: [0.055, 0.1],
      sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.75, 0.85], [1, 0]) : keys([0, 0.25], [0.2, 1], [0.8, 0.85], [1, 0.2]),
      alphaOver: pix ? undefined : fade(0.14, 0.34),
      wobble: calm ? undefined : { amp: 0.08 * hum, freq: 1.8 },
      color: motePaint, glow: 0.95, close: shrinkOut,
    });
  }

  // ---- Fine harmonic chime sparks lifting from the pulsing bellies & crown lip, then cooling under gravity.
  if (fx.p.sparks > 0) {
    fx.sprites({
      name: 'sparks', sprite: 'spark', rate: fx.p.sparks * n, life: [0.42, 0.72],
      from: { shape: 'box', w: ringR * 1.15, h: boreH * 0.78, at: [0, boreBot + boreH * 0.52] },
      dir: UP, spread: 1.5, speed: [0.55 * (0.7 + 0.3 * hum), 1.25 * (0.7 + 0.3 * hum)],
      gravity: 2.6, drag: 1.25,
      size: [0.04, 0.072], aspect: pix ? [1, 1.3] : [1.5, 2.5], rot: pix ? 0 : 'velocity',
      sizeOver: pix ? keys([0, 0.5], [0.22, 1], [0.78, 0.75], [1, 0]) : bump(0.28),
      alphaOver: pix ? undefined : fade(0.1, 0.42),
      color: sparkPaint, glow: 0.92, close: shrinkOut,
    });
    // Crisp final harmonic chime burst on stop, finishing well inside RELEASE.
    fx.sprites({
      name: 'sparks', when: 'stop', sprite: 'flare', count: Math.max(4, Math.round(fx.p.sparks * 0.45 * n)), emit: 0.09,
      life: [0.22, 0.34], from: { shape: 'box', w: ringR * 1.1, h: boreH * 0.7, at: [0, boreBot + boreH * 0.5] },
      dir: UP, spread: 1.9, speed: [0.75, 1.6], gravity: 2.2, drag: 1.8,
      size: [0.065, 0.115], sizeOver: keys([0, 0.6], [0.25, 1], [0.75, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.08, 0.38),
      color: sparkPaint, glow: 1,
    });
  }

  // ---- Harmonic light radiating steadily from the humming tonewell column.
  fx.light({
    name: 'light', loop: false, dur: OPEN, pos: [0, vesselY], color: 'primary',
    intensity: (u) => (u < 1 ? 0.75 * colGlow * ease.out(u) : 0),
    radius: 2.4 * ringR + 1.2,
  });
  fx.light({
    name: 'light', at: OPEN, pos: [0, vesselY], color: 'primary',
    intensity: (u) => (0.65 + 0.32 * hum * breathe(u)) * colGlow,
    radius: 2.4 * ringR + 1.2,
    close: { alpha: keys([0, 1], [0.15, 1.25], [GONE, 0]) },
  });

  // ---- Resonant chant hum while held + clear glass chime release on stop().
  fx.sound('portal', { loop: true, volume: 0.38 * clamp01(0.5 + 0.4 * hum), pitch: 1.18 });
  fx.sound('sparkle', { when: 'stop', volume: 0.44, pitch: 1.22 });
  if (!calm) {
    fx.feel({ at: OPEN * 0.7, shake: 0.025 * clamp01(hum * 0.75), zoom: 0.008 });
  }
}

export default defineEffect({
  id: 'energy.standing-wave-node-rings',
  title: 'Standing Wave Node Rings',
  category: 'energy',
  kind: 'glow',
  objects: ['vessel'],
  use: 'A slender glass tonewell on a stone plinth hums with a sung standing wave: luminous antinode bellies pulse inside the bore while glowing harmonic rings stay locked at each still plane until the chant stops.',
  find: {
    en: ['standing wave', 'node rings', 'tonewell', 'harmonic pillar', 'sound magic', 'resonance tube', 'chant column', 'acoustic halo', 'glass resonator'],
    zh: ['驻波节点环', '驻波', '共鸣柱', '声波魔法', '音井', '光环柱'],
  },
  events: ['charge.gather', 'absorb'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 1.85,
  center: [0, 1.15],
  // At tubeLength 3.3, tubeWidth 0.92, ringRadius 1.55 and humLevel 2, the vessel, wide node rings and rising motes stay inside 3.9 units.
  extentMax: 3.9,
  elemental: true,
  source: 'standing-wave-node-rings/tonewell-glass-hum-fill',
  params: {
    humLevel: { default: 1, min: 0.35, max: 2, about: 'Strength of the resonant chant driving antinode belly swell, tremor and base pulse.' },
    columnGlow: { default: 1, min: 0.4, max: 2, about: 'Brightness and fullness of the luminous standing-wave air column inside the tonewell.' },
    tubeLength: { default: 2.2, min: 1.35, max: 3.3, about: 'Height of the glass tonewell from its stone plinth to the flared crown lip, in units.' },
    tubeWidth: { default: 0.56, min: 0.34, max: 0.92, about: 'Width of the cylindrical glass tonewell bore and stepped stone plinth, in units.' },
    nodeCount: { default: 3, min: 2, max: 5, about: 'Number of still node planes and held harmonic rings locked along the tonewell; rounded to a whole number.' },
    ringRadius: { default: 0.95, min: 0.58, max: 1.55, about: 'Outer reach of the held harmonic rings hovering around the glass tube, in units.' },
    motes: { default: 14, min: 0, max: 34, about: 'Luminous resonant dust motes drifting upward through the humming bore per second; 0 for none.' },
    sparks: { default: 10, min: 0, max: 28, about: 'Fine harmonic chime sparks lifting from the pulsing bellies and crown lip per second; 0 for none.' },
  },
  variants: {
    plasticInterference: {
      about: 'Five glossy plastic rings vibrate out of phase, crossing in a tight interference pattern.',
      colors: ['#4252cc', '#892397', '#ff588f'], speed: 1.85, glow: 0,
      params: { tubeLength: 1.35, nodeCount: 5, ringRadius: 1.52, humLevel: 2, motes: 0, sparks: 0 },
      parts: {
        vessel: { off: true }, baseGlow: { off: true }, light: { off: true }, column: { off: true },
        nodeRings: { size: 1.32, stretch: [1, 1.5] },
      },
    },
    cathedralChoir: {
      about: 'A towering cathedral tonewell: tall resonant glass pipe with five glowing harmonic rings, warm golden-amber bellies and abundant rising dust.',
      colors: ['#ffd466', '#8a4a1c', '#7ae8ff'],
      params: { tubeLength: 3.1, nodeCount: 5, humLevel: 1.55, columnGlow: 1.5, motes: 26 },
    },
    ashColdCore: {
      about: 'A chilled ash-glass vigil well: slender frosted column with deep icy blue-violet hum, tight silver node rings and no chime sparks.',
      colors: ['#74d8ff', '#2c3d75', '#d6f8ff'], speed: 0.75,
      params: { tubeWidth: 0.4, nodeCount: 2, ringRadius: 0.68, humLevel: 0.6, sparks: 0 },
    },
    overdrivenBrass: {
      about: 'An overdriven bronze-bell resonance: wide throbbing crimson-gold column with wide halos and fierce spark scatter.',
      colors: ['#ff7a38', '#6b1d28', '#ffe45e'], speed: 1.35,
      params: { tubeWidth: 0.85, humLevel: 1.9, columnGlow: 1.75, ringRadius: 1.42, sparks: 26 },
    },
    stillLantern: {
      about: 'A quiet shrine lantern tonewell: compact short tube holding three crisp jade-emerald node rings with zero loose particles.',
      colors: ['#4ee8a8', '#1d574a', '#c9ffe5'],
      params: { tubeLength: 1.5, nodeCount: 3, humLevel: 0.75, motes: 0, sparks: 0 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
