import { bump, clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { cottonTapeRoll, dressingLampPool, woodBenchTop } from '../../shapes/ambient-hand-wrap-tape-spiral.ts';

type Param =
  | 'unwindSpeed'
  | 'rollDiameter'
  | 'tapeSheen'
  | 'tailLength'
  | 'curlAmp'
  | 'bandWidth'
  | 'lampBeam'
  | 'lint';

const OPEN = 0.24;

/**
 * Hand wrap tape spiral: a fresh cotton wrapping-cloth roll rests on a wooden dressing-room bench under a
 * single overhead lamp, turning steadily as its loose cloth band streams out in a pale curl that catches
 * the light. `calm` keeps the serene lit bench and gentle unspooling curl with calmer fibre drift.
 */
function handWrapSpool(fx: Fx<Param>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);

  // Whole integer turns per 2 s period so the sustained loop closes seamlessly on every setting.
  const turns = Math.round(fx.p.unwindSpeed);
  const activeTurns = calm ? (turns === 0 ? 0 : Math.sign(turns)) : turns;
  const rollR = (fx.p.rollDiameter * 0.5) * k;
  const rollQuad = rollR / 0.76;
  const sheen = fx.p.tapeSheen;
  const tailLen = fx.p.tailLength * k;
  const curlAmp = fx.p.curlAmp * k;
  const bandW = fx.p.bandWidth * k;
  const lampBeam = fx.p.lampBeam;

  // Spatial layout: wooden bench along the lower third, cloth roll resting cleanly on top of the bench at left-centre,
  // loose pale cloth band peeling off the top of the roll and curling out to the right.
  const benchY = -0.78 * k;
  const benchHalfH = 0.26 * k;
  const benchTopY = benchY + benchHalfH * 0.76;
  const rollX = -0.62 * k;
  const rollY = benchTopY + rollR * 0.94;

  // Seeded starting roll angle & gentle wave phase so every seed varies while closing cleanly over 2 s.
  const startAngle = fx.rand.range(0, TAU);
  const phase = fx.rand.range(0, TAU);
  // Clockwise turning unspools the top cloth tail rightward (+x).
  const rollAngle = (u: number): number => startAngle + activeTurns * TAU * u;
  const waveCycles = activeTurns === 0 ? 1 : Math.abs(activeTurns);
  const waveDir = activeTurns < 0 ? -1 : 1;

  // Clean release closing curves (e: 0 at stop -> 1 at end of release = 0.6 s).
  const shapeClose = flat
    ? {
      size: keys([0, 1], [0.12, 1.02], [0.58, 0.42], [0.6, 0], [1, 0]),
      p: { close: keys([0, 1], [0.58, 0.94], [0.6, 0], [1, 0]) },
    }
    : {
      size: keys([0, 1], [0.25, 1.02], [0.85, 0.92], [1, 0.88]),
      alpha: keys([0, 1], [0.18, 0.96], [0.82, 0], [1, 0]),
    };

  const tailClose = flat
    ? { size: keys([0, 1], [0.36, 0.36], [0.38, 0], [1, 0]), alpha: keys([0, 1], [0.37, 1], [0.38, 0], [1, 0]) }
    : { size: keys([0, 1], [0.55, 0], [1, 0]), alpha: keys([0, 1], [0.6, 0], [1, 0]) };

  // ---- 1. Overhead single pendant lamp & warm downward light beam.
  const lampW = (1.35 + 0.35 * lampBeam) * k;
  const lampH = 1.48 * k;
  const lampPos: readonly [number, number] = [0.08 * k, 0.36 * k];
  if (flat) {
    fx.shape(dressingLampPool, {
      name: 'lamp',
      loop: false,
      dur: OPEN,
      pos: lampPos,
      size: [(u) => lampW * (0.4 + 0.6 * ease.outCubic(u)), (u) => lampH * (0.4 + 0.6 * ease.outCubic(u))],
      color: 'accent',
      color2: 'primary',
      color3: 'secondary',
      glow: 0,
      close: shapeClose,
      p: { spread: lampBeam, sheen, close: 1 },
    });
  }
  fx.shape(dressingLampPool, {
    name: 'lamp',
    at: flat ? OPEN : 0,
    pos: lampPos,
    size: [lampW, lampH],
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    glow: soft ? 0.72 : 0,
    close: shapeClose,
    p: { spread: lampBeam, sheen, close: 1 },
  });

  // ---- 2. Wooden dressing-room bench plank beneath the cloth spool.
  const benchW = (1.58 + 0.25 * tailLen / Math.max(k, 0.5)) * k;
  const benchQuadH = benchHalfH / 0.26;
  const benchShadowX = clamp01((rollX / Math.max(benchW, 0.5)) * 0.5 + 0.5) * 1.6 - 0.8;
  if (flat) {
    fx.shape(woodBenchTop, {
      name: 'bench',
      loop: false,
      dur: OPEN,
      pos: [0.08 * k, benchY],
      size: [(u) => benchW * (0.45 + 0.55 * ease.outCubic(u)), (u) => benchQuadH * (0.45 + 0.55 * ease.outCubic(u))],
      color: 'secondary',
      color2: 'primary',
      color3: 'accent',
      glow: 0,
      close: shapeClose,
      p: { lampSpread: lampBeam, shadowX: benchShadowX, close: 1 },
    });
  }
  fx.shape(woodBenchTop, {
    name: 'bench',
    at: flat ? OPEN : 0,
    pos: [0.08 * k, benchY],
    size: [benchW, benchQuadH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.25 : 0,
    close: shapeClose,
    p: { lampSpread: lampBeam, shadowX: benchShadowX, close: 1 },
  });

  // ---- 3. Loose pale wrapping-cloth tail peeling cleanly off the top of the turning roll in a lit curl.
  const tailPath = (s: number, u: number, liftY: number): readonly [number, number] => {
    const startX = rollX + rollR * 0.14;
    const startY = rollY + rollR * 0.88;
    const endX = startX + tailLen;
    // Smooth tangent peel from top of roll -> graceful dip across the lit bench -> soft upward spiral curl at tail tip!
    const curlT = Math.max(0, s - 0.62) / 0.38;
    const hookX = -Math.sin(curlT * Math.PI * 0.95) * curlAmp * 0.38 * curlT;
    const x = lerp(startX, endX, s) + hookX;
    const baseArc = lerp(startY, benchTopY + rollR * 0.38, ease.inOut(Math.min(1, s * 1.25)));
    const tipCurl = curlT * curlT * curlAmp * 1.55;
    const wave = Math.sin(s * TAU * 1.15 - waveDir * u * TAU * waveCycles + phase) * curlAmp * (calm ? 0.35 : 0.72) * Math.sin(s * Math.PI);
    return [x, baseArc + tipCurl + wave + liftY];
  };

  // In flat themes, draw the loose cloth band uncurling cleanly over OPEN (0.24 s) so there is zero pop at OPEN.
  if (flat) {
    fx.ribbon({
      name: 'tail',
      loop: false,
      dur: OPEN,
      segments: 20,
      path: (s) => tailPath(s, 0, 0),
      head: ramp(0.2, 1, ease.outCubic),
      width: bandW,
      taper: (s) => 0.88 - 0.22 * s * s + 0.14 * Math.sin(s * Math.PI),
      color: ['primary', 'accent', 'primary'],
      alpha: 1,
      glow: 0,
      close: tailClose,
    });
  }

  // Main pale woven cotton cloth band.
  fx.ribbon({
    name: 'tail',
    at: flat ? OPEN : 0,
    segments: 22,
    path: (s, u) => tailPath(s, u, 0),
    width: bandW,
    taper: (s) => 0.88 - 0.22 * s * s + 0.14 * Math.sin(s * Math.PI),
    color: ['primary', 'accent', 'primary'],
    alpha: flat ? 1 : 0.94,
    glow: soft ? 0.42 + 0.22 * clamp01(sheen) : 0,
    close: tailClose,
  });

  // Bright lamplight sheen thread hugging the upper lit edge of the curling cloth band.
  fx.ribbon({
    name: 'tail',
    at: flat ? OPEN : 0,
    segments: 22,
    path: (s, u) => tailPath(s, u, bandW * 0.15),
    width: bandW * (0.22 + 0.14 * clamp01(sheen)),
    taper: (s) => Math.sin(s * Math.PI) * (0.7 + 0.3 * s),
    color: ['accent', 'core', 'accent'],
    alpha: flat ? 1 : clamp01(0.55 + 0.35 * sheen),
    glow: soft ? 0.88 : 0,
    close: tailClose,
  });

  // ---- 4. Hero turning roll of wound cotton wrapping cloth resting on the bench.
  if (flat) {
    fx.shape(cottonTapeRoll, {
      name: 'roll',
      loop: false,
      dur: OPEN,
      pos: [rollX, rollY],
      size: (u) => rollQuad * (0.38 + 0.62 * ease.outBack(u)),
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: 0,
      close: shapeClose,
      p: { angle: startAngle, sheen, close: 1 },
    });
  }
  fx.shape(cottonTapeRoll, {
    name: 'roll',
    at: flat ? OPEN : 0,
    pos: [rollX, rollY],
    size: rollQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.35 + 0.22 * clamp01(sheen) : 0,
    close: shapeClose,
    p: { angle: rollAngle, sheen, close: 1 },
  });

  // ---- 5. Subtle opening & tie-off spindle glint ring around the cloth roll.
  if (flat) {
    fx.shape(solidRing, {
      name: 'spindleGlow',
      loop: false,
      dur: 0.28,
      pos: [rollX, rollY],
      size: rollQuad * 1.16,
      color: 'accent',
      color2: 'primary',
      glow: 0,
      p: { radius: ramp(0.45, 0.78, ease.outCubic), width: keys([0, 0.14], [0.72, 0.05], [0.86, 0], [1, 0]) },
    });
    fx.shape(solidRing, {
      name: 'spindleGlow',
      when: 'stop',
      dur: 0.28,
      pos: [rollX, rollY],
      size: rollQuad * 1.18,
      color: 'accent',
      color2: 'primary',
      glow: 0,
      p: { radius: ramp(0.62, 0.84, ease.outCubic), width: keys([0, 0.14], [0.68, 0.05], [0.86, 0], [1, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'spindleGlow',
      loop: false,
      dur: 0.32,
      pos: [rollX, rollY],
      size: rollQuad * 1.16,
      color: 'accent',
      color2: 'primary',
      alpha: fall(0.32, ease.out),
      glow: 0.85,
      p: { radius: ramp(0.42, 0.8, ease.outCubic), width: ramp(0.14, 0.025, ease.out) },
    });
    fx.shape(ring, {
      name: 'spindleGlow',
      when: 'stop',
      dur: 0.32,
      pos: [rollX, rollY],
      size: rollQuad * 1.18,
      color: 'accent',
      color2: 'primary',
      alpha: fall(0.28, ease.out),
      glow: 0.85,
      p: { radius: ramp(0.62, 0.86, ease.outCubic), width: ramp(0.12, 0.02, ease.out) },
    });
  }

  // ---- 6. Fine cotton fibres & lamplight dust specks (real gravity; max life 0.5 divides 2 s period).
  const nLint = fx.p.lint * fx.intensity;
  if (nLint >= 1) {
    const z = pixel ? 0.66 : 1;
    // Warm dressing-room dust motes drifting lazily upward in the overhead lamp cone.
    fx.sprites({
      name: 'lint',
      sprite: 'flare',
      at: flat ? OPEN : 0,
      rate: nLint * 0.55,
      life: [0.35, 0.5],
      from: { shape: 'line', from: [rollX, rollY + rollR * 0.6], to: [rollX + tailLen * 0.9, benchTopY + rollR * 0.8] },
      dir: Math.PI / 2,
      spread: 1.8,
      speed: calm ? [0.12, 0.32] : [0.22, 0.55],
      drag: 2.2,
      gravity: -0.95,
      wobble: { amp: calm ? 0.03 : 0.08, freq: 2.0 },
      size: [0.085 * z, 0.14 * z],
      sizeOver: flat ? keys([0, 0.25], [0.3, 1], [0.72, 0.48], [0.721, 0]) : bump(0.32),
      rot: pixel ? 0 : [0, 1.57],
      spin: calm || pixel ? 0 : [-1.8, 1.8],
      color: ['core', 'accent', 'primary'],
      alpha: flat ? 1 : 0.88,
      alphaOver: flat ? 1 : fade(0.12, 0.42),
      glow: soft ? 0.88 : 0,
      close: { size: keys([0, 1], [0.42, 0]) },
    });

    // Tiny cotton lint specks settling gently downward off the peeling cloth edge (real falling gravity).
    fx.sprites({
      name: 'lint',
      sprite: 'mote',
      at: flat ? OPEN : 0,
      rate: nLint * 0.5,
      life: [0.35, 0.5],
      from: { shape: 'line', from: [rollX + rollR * 0.2, rollY + rollR * 0.7], to: [rollX + tailLen * 0.75, benchTopY + rollR * 0.45] },
      dir: -Math.PI / 2,
      spread: 1.5,
      speed: calm ? [0.1, 0.28] : [0.18, 0.48],
      drag: 2.4,
      gravity: 2.1,
      size: [0.05 * z, 0.08 * z],
      sizeOver: flat ? keys([0, 0.3], [0.28, 1], [0.72, 0.48], [0.721, 0]) : bump(0.32),
      color: ['primary', 'secondary'],
      alpha: flat ? 1 : 0.85,
      alphaOver: flat ? 1 : fade(0.1, 0.42),
      glow: soft ? 0.55 : 0,
      close: { size: keys([0, 1], [0.42, 0]) },
    });

    // Quick tie-off cotton puff when stopped.
    fx.sprites({
      name: 'lint',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(3, Math.round(nLint * 0.55)),
      life: [0.22, 0.36],
      from: { shape: 'ring', r: rollR * 0.95, at: [rollX, rollY] },
      speed: [0.35, 1.05],
      drag: 3.0,
      gravity: 2.2,
      size: [0.055 * z, 0.09 * z],
      sizeOver: flat ? keys([0, 0.35], [0.28, 1], [0.72, 0.46], [0.721, 0]) : fall(0.3),
      color: ['core', 'accent', 'primary'],
      alpha: flat ? 1 : 0.88,
      alphaOver: flat ? 1 : fade(0.06, 0.45),
      glow: soft ? 0.85 : 0,
    });
  }

  // Cozy single overhead dressing-room light.
  fx.light({
    name: 'lamp',
    pos: [0.06 * k, 0.85 * k],
    color: 'accent',
    intensity: 1.15 * (0.45 + 0.55 * clamp01(sheen)),
    radius: 3.4 * k,
    close: { alpha: keys([0, 1], [0.7, 0]) },
  });

  // Tactile pre-bout audio: soft cloth draw on start, faint fibre rustle, crisp tie-off snap on stop.
  fx.sound('whoosh', { pitch: 0.86, volume: 0.34 });
  fx.sound('sparkle', { at: 0.2, pitch: 1.05, volume: 0.28 });
  fx.sound('pop', { when: 'stop', pitch: 1.32, volume: 0.42 });
  if (!calm) {
    fx.feel({ zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'ambient.hand-wrap-tape-spiral',
  title: 'Hand Wrap Tape Spiral',
  category: 'ambient',
  kind: 'strips',
  objects: ['lamp', 'bench', 'roll'],
  source: 'hand-wrap-tape-spiral/cotton-tape-roll-spool-unwind',
  use: 'A fresh roll of cotton wrapping cloth turns slowly on a wooden bench under a single lamp as its loose band streams out in a lit curl; ideal for pre-bout preparation, locker-room rest ambience, or crafting stations.',
  find: {
    en: ['hand wrap', 'tape roll', 'cloth spool', 'bandage unwind', 'cotton tape', 'boxing wrap', 'ribbon unwind', 'bench lamp'],
    zh: ['缠手带', '绷带卷', '布卷展开', '拳击护手带', '工作台灯光', '布带螺旋'],
  },
  events: ['charge.gather', 'buff.defense', 'ambient.dust'],
  timing: 'sustained',
  duration: 2,
  release: 0.6,
  attack: 0.22,
  extent: 2.1,
  extentMax: 3.4,
  elemental: true,
  params: {
    unwindSpeed: {
      default: 1,
      min: -2,
      max: 3,
      about: 'Full turns the cloth roll makes every 2 s: positive unspools the tail outward, negative rewinds it, 0 holds still. Rounded to a whole number.',
    },
    rollDiameter: { default: 0.96, min: 0.6, max: 1.38, about: 'Diameter of the fresh cotton wrapping-cloth roll in units.' },
    tapeSheen: { default: 0.72, min: 0.1, max: 1.3, about: 'How brightly the overhead lamp catches the crown of the roll and the curling cloth tail.' },
    tailLength: { default: 1.65, min: 0.95, max: 2.45, about: 'How far the loose cloth band streams out to the right of the roll, in units.' },
    curlAmp: { default: 0.24, min: 0.06, max: 0.48, about: 'Height of the curling wave along the streaming cloth band, in units.' },
    bandWidth: { default: 0.22, min: 0.12, max: 0.36, about: 'Width of the loose wrapping-cloth band, in units.' },
    lampBeam: { default: 0.85, min: 0.3, max: 1.45, about: 'Spread and intensity of the single overhead dressing-room lamp cone.' },
    lint: { default: 10, min: 0, max: 24, about: 'How many fine cotton fibres and warm dust specks drift per second; 0 for none.' },
  },
  variants: {
    amberGym: {
      about: 'Warm tungsten dressing-room lamp over a cream cotton wrap and oak bench, for classic pre-bout preparation.',
      colors: ['#f0dec4', '#6b472d', '#ffbe55', '#fff8eb'],
      params: { tapeSheen: 1.05, lampBeam: 1.15, lint: 14, curlAmp: 0.3 },
    },
    crimsonWrap: {
      about: 'Bold crimson fighter hand-wrap unspooling briskly under a tight spotlight with crisp golden sheen.',
      colors: ['#e84a5f', '#522238', '#ffd166', '#fff2f4'],
      params: { unwindSpeed: 2, bandWidth: 0.28, tailLength: 2.05, tapeSheen: 1.2 },
    },
    coolClinic: {
      about: 'Crisp pale-blue gauze tape turning gently under a clean overhead lamp with minimal floating lint.',
      colors: ['#c9eeff', '#3a5d7c', '#7ef2ff', '#ffffff'],
      params: { rollDiameter: 0.84, lampBeam: 0.7, lint: 3, curlAmp: 0.14 },
    },
    quietSpool: {
      about: 'A large, slow-turning cotton roll with no overhead lamp cone, for clean item or crafting overlays.',
      colors: ['#e8dcc8', '#5e5044', '#ffd996', '#ffffff'],
      params: { rollDiameter: 1.25, tailLength: 1.4, lint: 0 },
      parts: { lamp: { off: true } },
    },
    fadedBandage: {
      about: 'A washed-out, sun-bleached bandage strip with a thin pale outline, turning slowly with no lamp and almost no lint.',
      colors: ['#d9cfc0', '#8a7f72', '#cbbfae', '#f3ede3'],
      params: { tapeSheen: 0.25, bandWidth: 0.3, curlAmp: 0.12, lint: 2, lampBeam: 0.4 },
      parts: { lamp: { off: true } },
    },
  },
  build(fx) {
    handWrapSpool(fx, false);
  },
  reduced(fx) {
    handWrapSpool(fx, true);
  },
});
