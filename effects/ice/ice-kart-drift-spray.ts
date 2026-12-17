import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { biteFlash, studTrack } from '../../shapes/ice-ice-kart-drift-spray.ts';

type Params =
  | 'studCount'
  | 'frostRefillRate'
  | 'scratchLength'
  | 'trackLength'
  | 'tyreWidth'
  | 'driftCurve'
  | 'sprayRate'
  | 'biteSparks';

const BACK = Math.PI;
// Two seconds: exact whole number of frames in stepped themes (30 at 15 fps, 24 at 12 fps) and divisible by 1 s
// particle lives, so the sustained ice-kart drift loop repeats seamlessly.
const PERIOD = 2;
const OPEN = 0.22;
const RELEASE = 0.5;

/** Shared builder for full and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const studs = Math.round(fx.p.studCount);
  const refill = fx.p.frostRefillRate;
  const dashLen = fx.p.scratchLength;
  const len = fx.p.trackLength;
  const wid = fx.p.tyreWidth;
  const curve = fx.p.driftCurve;
  const sprayRate = fx.p.sprayRate;
  const sparkRate = fx.p.biteSparks;

  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const halfX = len * 0.58;
  const halfY = wid * 0.96 + Math.abs(curve) * len * 0.36;
  const trackPos: readonly [number, number] = [-len * 0.48, 0];
  const cycles = calm ? 2 : 6;

  const closeShrink = (e: number): number => 1 - ease.in(clamp01(e / 0.5));
  const closeTrack = flat
    ? { size: (e: number) => (closeShrink(e) < 0.28 ? 0 : closeShrink(e)) }
    : { size: closeShrink, alpha: keys([0, 1], [0.5, 0]) };
  const shrinkOut = { size: keys([0, 1], [0.3, 0]) };

  // ---- 1. Studded ice-glaze scratch track scrolling behind the rear tyre and refilling with frost ----
  const trackParams = { studs, refill, dashLen, curve, cycles };
  fx.shape(studTrack, {
    name: 'track', loop: false, dur: OPEN, space: 'ground', pos: trackPos, size: [halfX, halfY],
    color: 'secondary', color2: 'primary', color3: 'core', glow: soft ? 0.58 : 0.05,
    alpha: flat ? 1 : ramp(0.2, 0.96, ease.out),
    p: { ...trackParams, open: ramp(0.02, 1, ease.outCubic) },
  });
  fx.shape(studTrack, {
    name: 'track', at: OPEN, space: 'ground', pos: trackPos, size: [halfX, halfY],
    color: 'secondary', color2: 'primary', color3: 'core', glow: soft ? 0.58 : 0.05,
    p: { ...trackParams, open: 1 },
    close: {
      size: closeTrack.size,
      alpha: flat ? 1 : keys([0, 1], [0.5, 0]),
      p: { open: keys([0, 1], [0.46, 0]) },
    },
  });

  // ---- 2. Twin carved tyre-shoulder drift grooves trailing behind the wheel ----
  const grooveReach = len * clamp01(1.12 - 0.28 * (refill - 0.35));
  const ribW = (0.048 + 0.02 * dashLen) * Math.sqrt(wid) * Math.sqrt(chunk);
  for (let side = -1; side <= 1; side += 2) {
    const yOff = side * wid * 0.32;
    fx.ribbon({
      name: 'grooves', at: OPEN, space: 'ground',
      path: (s, u) => {
        const back = 1 - s;
        const x = -back * grooveReach;
        const chatter = calm ? 0 : Math.sin(u * TAU * 3 - back * 7 + side) * 0.045 * wid * back;
        const y = yOff + curve * back * back * len * 0.45 + chatter;
        return [x, y];
      },
      width: (u) => ribW * (0.76 + 0.3 * Math.sin(u * TAU * 2 + side)),
      taper: (s) => Math.pow(s, 1.3) * Math.sin(s * Math.PI * 0.94),
      color: ['secondary', 'primary', 'core'],
      alpha: flat ? 1 : 0.82,
      glow: soft ? 0.72 : 0.05,
      segments: 16,
      close: { size: keys([0, 1], [0.36, 0]), alpha: keys([0, 1], [0.36, 0]) },
    });
  }

  // ---- 3. Crisp frost-bite contact highlight under the rear tyre patch ----
  const biteSize: readonly [number, number] = [0.54 * Math.sqrt(wid), 0.48 * wid];
  fx.shape(biteFlash, {
    name: 'bite', loop: false, dur: OPEN, space: 'ground', pos: [0, 0],
    size: [(u) => biteSize[0] * ease.out(u), (u) => biteSize[1] * ease.out(u)],
    color: 'accent', color2: 'core', color3: 'primary', glow: soft ? 0.95 : 0.15,
    p: { pulse: ramp(0.2, 1), width: 0.5 },
  });
  fx.shape(biteFlash, {
    name: 'bite', at: OPEN, space: 'ground', pos: [0, 0], size: biteSize,
    color: 'accent', color2: 'core', color3: 'primary', glow: soft ? 0.95 : 0.15,
    p: {
      pulse: (u) => (calm ? 0.88 : 0.8 + 0.2 * Math.sin(u * TAU * studs)),
      width: 0.5,
    },
    close: { size: flat ? (e) => (closeShrink(e) < 0.28 ? 0 : closeShrink(e)) : closeShrink },
  });

  // ---- 4. Sharp frost-bite sparks flicking upward-and-back off the metal studs under real gravity ----
  const roosterAngle = BACK - 0.54 + curve * 0.22;
  if (sparkRate > 0) {
    // Opening stud bite kick.
    fx.sprites({
      name: 'sparks', loop: false, at: 0.02, sprite: 'spark', count: Math.max(3, sparkRate * 0.48) * k, emit: 0.12,
      life: [0.22, 0.36], from: { shape: 'box', w: 0.22, h: wid * 0.58, at: [-0.06, 0.04] },
      dir: roosterAngle, spread: 0.65, speed: [2.4, 4.4], gravity: 5.0, drag: 1.3,
      size: [0.065, 0.105], aspect: [2.3, 4.0], sizeOver: fall(0.35),
      alphaOver: pix ? undefined : fall(0.45), color: ['core', 'accent', 'primary'], glow: 1,
    });
    // Sustained stud-bite frost sparks kicking up into a bright arc behind the tyre and falling under gravity.
    fx.sprites({
      name: 'sparks', sprite: 'spark', rate: sparkRate * n, life: [0.32, 0.5],
      from: { shape: 'box', w: 0.24, h: wid * 0.62, at: [-0.08, 0.06] },
      dir: roosterAngle, spread: 0.68, speed: [2.2, 4.2], gravity: 5.0, drag: 1.2,
      size: [0.065, 0.105], aspect: [2.3, 4.0],
      sizeOver: pix ? keys([0, 0.45], [0.16, 1], [0.74, 0.72], [1, 0]) : fall(0.35),
      alphaOver: pix ? undefined : fade(0.06, 0.38),
      color: ['core', 'accent', 'primary'], glow: 1, close: shrinkOut,
    });
    // Crisp release scatter when the kart grips and exits the drift on stop().
    fx.sprites({
      name: 'sparks', when: 'stop', at: 0.02, sprite: 'spark', count: Math.max(4, sparkRate * 0.75) * k, emit: 0.04,
      life: [0.14, 0.24], from: { shape: 'box', w: 0.22, h: wid * 0.55, at: [-0.06, 0.05] },
      dir: roosterAngle, spread: 0.85, speed: [2.4, 4.4], gravity: 5.2, drag: 1.5,
      size: [0.068, 0.11], aspect: [2.3, 4.0], sizeOver: fall(0.35),
      alphaOver: pix ? undefined : fall(0.45), color: ['core', 'accent', 'primary'], glow: 1,
    });
  }

  // ---- 5. Crushed-ice rooster-tail spray fan & settling frost mist thrown behind the wheel ----
  if (sprayRate > 0) {
    // Glittering crushed ice chips arcing up behind the wheel and dropping back onto the rink under gravity.
    fx.sprites({
      name: 'spray', sprite: 'shard', rate: sprayRate * 0.55 * n, life: [0.36, 0.5],
      from: { shape: 'box', w: 0.28, h: wid * 0.65, at: [-0.14, 0.08] },
      dir: roosterAngle - 0.14, spread: 0.78, speed: [2.1, 3.9], gravity: 4.5, drag: 1.15,
      size: pix ? [0.072, 0.11] : [0.082, 0.135], aspect: pix ? [1, 1.35] : [1.2, 1.85],
      rot: pix ? 0 : [0, TAU], spin: calm || pix ? 0 : [-8, 8],
      sizeOver: pix ? keys([0, 0.5], [0.18, 1], [0.75, 0.72], [1, 0]) : fall(0.4),
      alphaOver: pix ? undefined : fade(0.08, 0.4),
      color: ['primary', 'accent', 'secondary'], glow: soft ? 0.65 : 0, close: shrinkOut,
    });
    // Settling frost mist puffs curling up off the rear tyre and drifting down over the tracks.
    const mistSize = (pix ? 0.14 : 0.21) * Math.sqrt(wid) / Math.sqrt(chunk);
    fx.sprites({
      name: 'spray', sprite: 'puff', rate: sprayRate * 0.45 * n, life: [0.45, 1],
      from: { shape: 'box', w: len * 0.4, h: wid * 0.5, at: [-len * 0.24, 0.12] },
      dir: BACK - 0.36, spread: 0.65, speed: [1.1, 2.2], gravity: 1.5, drag: 1.7,
      wobble: { amp: calm ? 0.03 : 0.14, freq: 2.0 },
      size: [mistSize * 0.78, mistSize * 1.35],
      sizeOver: pix ? keys([0, 0.4], [0.22, 1], [0.72, 0.85], [1, 0]) : bump(0.35),
      alpha: flat ? 0.94 : 0.58,
      alphaOver: pix ? undefined : fade(0.14, 0.45),
      rot: [0, TAU], spin: calm ? 0 : [-1.4, 1.4],
      color: ['secondary', 'primary', 'accent'], glow: soft ? 0.28 : 0, close: shrinkOut,
    });
  }

  // ---- 6. Cold glaze catchlight under the drifting wheel ----
  fx.light({
    name: 'light', loop: false, dur: OPEN, pos: [0, 0.18], color: 'accent',
    intensity: ramp(0.15, 0.8, ease.out), radius: len * 1.15,
  });
  fx.light({
    name: 'light', at: OPEN, pos: [0, 0.18], color: 'accent',
    intensity: (u) => 0.7 + 0.18 * Math.sin(u * TAU * 2), radius: len * 1.25,
    close: { alpha: keys([0, 1], [0.48, 0]) },
  });

  // ---- Crisp ice-scrape & drift-release sounds ----
  fx.sound('whoosh', { pitch: 1.5, volume: 0.35 });
  fx.sound('rain', { loop: true, pitch: 2.1, volume: 0.26 });
  fx.sound('sweep', { when: 'stop', pitch: 1.35, volume: 0.38 });
  if (!calm) {
    fx.feel({ shake: 0.03 });
  }
}

export default defineEffect({
  id: 'ice.ice-kart-drift-spray',
  title: 'Ice Kart Drift Spray',
  category: 'ice',
  kind: 'trace',
  objects: ['track'],
  source: 'ice-kart-drift-spray/ice-kart-stud-bite-grip',
  use: 'A studded rear kart tyre slides across ice, carving parallel dotted frost scratches that refill behind the wheel while throwing ice spray and frost sparks until stopped.',
  find: {
    en: ['ice drift', 'kart spray', 'studded tyre', 'ice scratch', 'frost drift', 'rooster tail', 'skid ice', 'racing ice'],
    zh: ['冰面漂移', '卡丁车冰花', '钉胎划痕', '冰屑飞溅', '滑行喷冰'],
  },
  events: ['slide'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.18,
  extent: 2.1,
  center: [-1.35, 0.25],
  extentMax: 3.6,
  elemental: true,
  params: {
    studCount: { default: 4, min: 2, max: 6, about: 'Rows of metal tyre studs biting parallel dotted tracks across the glaze; rounded to a whole number.' },
    frostRefillRate: { default: 1, min: 0.35, max: 2.2, about: 'How quickly the pale stud scratches fill back in behind the wheel; low leaves a long trail, high heals fast.' },
    scratchLength: { default: 1, min: 0.45, max: 1.8, about: 'Length of each individual stud bite dash along the dotted ice line.' },
    trackLength: { default: 2.8, min: 1.6, max: 3.8, about: 'Reach of the scraped glaze strip behind the rear tyre, in units.' },
    tyreWidth: { default: 1.1, min: 0.65, max: 1.6, about: 'Width of the rear kart tyre contact patch and parallel stud tracks, in units.' },
    driftCurve: { default: 0.26, min: -0.45, max: 0.45, about: 'Sideways curve of the sliding drift track behind the wheel; negative curves left, 0 slides straight.' },
    sprayRate: { default: 24, min: 0, max: 48, about: 'Crushed ice chips and settling frost mist thrown up behind the sliding wheel per second; 0 for none.' },
    biteSparks: { default: 16, min: 0, max: 32, about: 'Sharp frost-bite sparks flicking off the metal studs per second; 0 for none.' },
  },
  variants: {
    brakeScrape: {
      about: 'A brake shoe scrapes twin lines into pale ice and kicks dark steel sparks back through the frost.',
      colors: ['#8dd9f3', '#377ba6', '#edfcff'],
      glow: 0.18,
      params: { studCount: 2, scratchLength: 1.75, frostRefillRate: 0.58, trackLength: 3.2, tyreWidth: 0.78, driftCurve: 0, sprayRate: 20, biteSparks: 26 },
      parts: {
        sparks: { colors: ['#526781', '#263147', '#1a273b'], size: 1.1, brightness: 0.9 },
        bite: { size: 0.65 },
        light: { off: true },
      },
    },
    wetPaving: {
      about: 'A tyre skids across wet paving, leaving a dark curved tread mark with silvery streaks of reflected light.',
      colors: ['#586b76', '#172631', '#97b8c6'],
      glow: 0,
      speed: 0.65,
      params: { studCount: 5, scratchLength: 1.8, frostRefillRate: 0.35, trackLength: 3.6, tyreWidth: 0.82, driftCurve: 0.42, sprayRate: 0, biteSparks: 0 },
      parts: { bite: { off: true }, light: { off: true } },
      volume: 0.25,
    },
    glacier: {
      about: 'A crisp alpine ice-rink drift in glacial cyan, frost white and deep cobalt with heavy rooster-tail spray.',
      colors: ['#7ce8ff', '#1f5e9e', '#e8fbff'],
      params: { sprayRate: 36, frostRefillRate: 0.65, studCount: 5 },
    },
    hairpin: {
      about: 'A hard sideways corner drift carving a sharply bent six-stud track and tossing bright icy sparks.',
      params: { driftCurve: 0.42, studCount: 6, biteSparks: 28, sprayRate: 38, trackLength: 3.3 },
      speed: 1.25,
    },
    slush: {
      about: 'A wet melting-rink slide with wide tracks that fill back in quickly and heavy low-flying spray.',
      colors: ['#9ec5d6', '#3d586e', '#d6f0ff'],
      params: { frostRefillRate: 2.0, tyreWidth: 1.45, biteSparks: 4, sprayRate: 40 },
    },
    metalSparks: {
      about: 'Overheated racing studs biting bare black ice, throwing blazing amber-gold sparks with minimal frost.',
      colors: ['#ffae38', '#4a2b18', '#fff099'],
      params: { biteSparks: 30, sprayRate: 8, scratchLength: 1.6, frostRefillRate: 0.5 },
    },
    cleanTrack: {
      about: 'Quiet gliding tracks on fresh glaze with crisp three-row dotted stud lines and no flying ice spray.',
      params: { studCount: 3, scratchLength: 1.55, frostRefillRate: 0.55, trackLength: 3.0, tyreWidth: 1.25, sprayRate: 0, biteSparks: 10, driftCurve: 0 },
      parts: { spray: { off: true } },
      volume: 0.5,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
