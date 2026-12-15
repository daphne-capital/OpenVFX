import { defineEffect, ease, fade, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { glueFeltPad, glueNozzleTip, gluePuddle } from '../../shapes/ambient-hot-glue-gun-strings.ts';

type Params = 'threadLength' | 'squeezeSpeed' | 'sag' | 'thickness' | 'wisps' | 'sheen' | 'droplets' | 'puddle';

const DURATION = 1.5;
// Diagonal craft-table axis from upper-left nozzle to lower-right felt pad.
const AXIS_X = 0.76;
const AXIS_Y = -0.65;
const NOZZLE_ANGLE = Math.atan2(AXIS_Y, AXIS_X);
const PERP_X = -AXIS_Y;
const PERP_Y = AXIS_X;

/** Builds both normal and calm (reduced-motion) versions from one shared choreography. */
function make(fx: Fx<Params>, calm: boolean): void {
  const L = fx.p.threadLength;
  const spd = fx.p.squeezeSpeed;
  const sagAmt = fx.p.sag;
  const thick = fx.p.thickness;
  const wispCount = Math.round(fx.p.wisps);
  const sheen = fx.p.sheen;
  const dropCount = Math.round(fx.p.droplets);
  const puddleR = fx.p.puddle;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Part-specific recolour helper: when a game recolours a part on its own, paint its bright highlights with
  // primary rather than core (which one-colour recolour pulls near white/black).
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // Anchor points: upper-left nozzle tip and lower-right felt pad landing spot, balanced round the origin.
  const tipX = -0.5 * L * AXIS_X;
  const tipY = -0.5 * L * AXIS_Y;
  const padX = 0.5 * L * AXIS_X;
  const padY = 0.5 * L * AXIS_Y;

  // Key choreography moments in seconds, scaled by squeezeSpeed while ending cohesively before DURATION.
  const tLand = 0.05 + 0.36 / Math.pow(spd, 0.72);
  const tThreadEnd = Math.min(1.26, tLand + 0.68 / Math.pow(spd, 0.48));
  const tEnd = Math.min(1.34, tThreadEnd + 0.20 / Math.pow(spd, 0.35));

  // Per-play organic tilt and flutter seeds so every play draws a fresh string curve.
  const seedTilt = fx.rand.range(-0.14, 0.14);
  const swayPhase = fx.rand.range(0, TAU);

  /** Point along the stretching molten glue thread (s = 0 at nozzle tip, s = 1 at felt pad) at normalised time u. */
  const threadPoint = (s: number, u: number, extraSag: number, sideOffset: number, freq: number, phase: number): Vec2 => {
    const bx = lerp(tipX, padX, s);
    const by = lerp(tipY, padY, s);
    const arch = Math.sin(s * Math.PI);
    // Sag deepens as the molten thread lengthens and stretches under gravity; gentler in reduced motion.
    const sagGrow = calm ? 0.55 + 0.25 * ease.out(u) : 0.25 + 0.75 * ease.out(Math.min(1, u * 1.35));
    const droop = (sagAmt * 0.48 * L + extraSag) * arch * sagGrow;
    // Gentle craft-room air flutter on the mid-span; held still in reduced motion.
    const flutter = calm ? 0 : Math.sin(u * TAU * freq + phase + s * 3.0) * (0.05 * L) * arch * (0.35 + 0.65 * sagAmt);
    const bow = (sideOffset + seedTilt * 0.18 * L) * arch;
    return [
      bx + PERP_X * (bow + flutter * 0.65),
      by - droop + PERP_Y * (bow + flutter * 0.65),
    ];
  };

  // ---- 1. Felt pad & glossy molten glue puddle at the lower-right landing spot
  // Quads carry extra margin around the shape radius so soft halos never touch the quad border.
  const padOpen = Math.min(0.18, tLand * 0.5);
  const padSize = Math.max(0.38, puddleR * 1.38 * k);
  const padCloseU = Math.max(0.78, (tEnd - 0.18) / tEnd);
  const padScale = (u: number): number => {
    const openU = padOpen / tEnd;
    if (u < openU) return padSize * (0.08 + 0.92 * ease.outCubic(u / Math.max(1e-4, openU)));
    if (u > padCloseU) return padSize * Math.max(0, 1 - ease.in((u - padCloseU) / Math.max(1e-4, 1 - padCloseU)));
    return padSize;
  };
  fx.shape(glueFeltPad, {
    name: 'pad', space: 'ground', dur: tEnd, pos: [padX, padY], size: padScale,
    color: 'secondary', color2: 'accent', color3: 'primary',
    glow: soft ? 0.42 : 0,
    p: { radius: 0.74, stitches: 12, width: flat ? 0.095 * Math.min(chunk, 1.35) : 0.08, warm: 0.35 },
  });

  // Molten glue puddle blooms on the felt pad right as the thread lands, gleams, cools, and contracts cleanly away.
  const puddleDur = Math.max(0.24, tEnd - tLand);
  const puddleMax = puddleR * 1.12 * k;
  const puddleScale = (u: number): number => {
    if (u < 0.22) return puddleMax * (0.12 + 0.88 * ease.outBack(u / 0.22));
    if (u > 0.78) return puddleMax * Math.max(0, 1 - ease.in((u - 0.78) / 0.22));
    return puddleMax * (1 + 0.04 * Math.sin(((u - 0.22) / 0.56) * Math.PI));
  };
  fx.shape(gluePuddle, {
    name: 'pad', space: 'ground', at: tLand, dur: puddleDur, pos: [padX, padY], size: puddleScale,
    color: 'primary', color2: 'secondary', color3: hot('pad'),
    glow: soft ? 0.85 : 0.2,
    p: {
      radius: 0.68,
      sheen: (u) => sheen * (0.78 + 0.42 * Math.sin(Math.min(1, u * 1.35) * Math.PI)),
      setRing: ramp(0, 1, ease.out),
      glow: soft ? 0.85 : 0,
    },
  });

  // ---- 2. Brass glue gun nozzle tip with swelling molten meniscus at upper-left
  const nozzleHalf = (0.48 + 0.60 * thick) * k * (pix ? 1.12 : 1);
  // Position the nozzle quad behind the orifice tip so the molten meniscus joins s = 0 seamlessly.
  const nozzleCenter: Vec2 = [tipX - AXIS_X * nozzleHalf * 0.32, tipY - AXIS_Y * nozzleHalf * 0.32];
  const nozzleDur = Math.min(tEnd, tThreadEnd + 0.12);
  const nozzleScale = (u: number): number => {
    if (u < 0.10) return nozzleHalf * (0.18 + 0.82 * ease.outBack(u / 0.10));
    if (u > 0.84) return nozzleHalf * Math.max(0, 1 - ease.in((u - 0.84) / 0.16));
    return nozzleHalf;
  };
  // The molten bead swells during the trigger squeeze, then slims as the thread stretches out.
  const landFracNozzle = Math.min(0.66, tLand / Math.max(1e-4, nozzleDur));
  const beadBulge = keys(
    [0, 0.35],
    [landFracNozzle * 0.45, 1.12],
    [landFracNozzle, 0.82],
    [0.78, 0.38],
    [1, 0.08],
  );
  fx.shape(glueNozzleTip, {
    name: 'nozzle', dur: nozzleDur, pos: nozzleCenter, size: nozzleScale, rot: NOZZLE_ANGLE,
    color: 'secondary', color2: 'primary', color3: hot('nozzle'),
    glow: soft ? 0.78 : 0.12,
    p: { bulge: beadBulge, sheen, glow: soft ? 0.85 : 0 },
  });

  // ---- 3. Main stretching molten glue thread (body + lamp-light sheen + sliding tinsel glint pulse)
  const threadStart = 0.03;
  const threadDur = Math.max(0.32, tThreadEnd - threadStart);
  const landU = Math.min(0.60, (tLand - threadStart) / threadDur);
  // Viscous squeeze extrusion: eases out of the nozzle with smooth momentum, visibly mid-air before landing.
  const threadHead = (u: number): number => (u >= landU ? 1 : ease.inOut(u / Math.max(1e-4, landU)));
  // After landing, the thread stretches thin under gravity and finally pinches cleanly off toward the pad.
  const pinchStart = Math.min(0.84, landU + (1 - landU) * (calm ? 0.65 : 0.56));
  const threadTail = (u: number): number => (u <= pinchStart ? 0 : ease.in((u - pinchStart) / Math.max(1e-4, 1 - pinchStart)));

  // Hourglass necking taper: thicker meniscus at nozzle (s=0) and landing drop (s=1), pinched waist in the middle.
  const threadTaper = (s: number): number => {
    const mid = 2 * s - 1;
    return 0.36 + 0.64 * (mid * mid);
  };

  // Bold extrusion width that visibly thins as the thread stretches, hitting 0 cleanly at the end (zero flat ghost).
  const baseW = thick * (flat ? Math.min(chunk * 1.15, 1.55) : 1.32) * k;
  const bodyWidth = keys(
    [0, baseW * 1.18],
    [landU, baseW * 1.0],
    [pinchStart, baseW * 0.54],
    [0.93, baseW * 0.14],
    [1, 0],
  );
  const threadPath = (s: number, u: number): Vec2 => threadPoint(s, u, 0, 0, 1.15, swayPhase);

  fx.ribbon({
    name: 'thread', at: threadStart, dur: threadDur,
    path: threadPath, head: threadHead, tail: threadTail,
    width: bodyWidth, taper: threadTaper,
    color: soft ? ['secondary', 'primary', 'primary'] : ['primary', 'secondary', 'primary'],
    alpha: flat ? 1 : keys([0, 0.96], [0.88, 0.92], [1, 0]),
    glow: soft ? 0.72 : 0.15,
    segments: 28,
  });

  // Tinsel lamp-light highlight ribbon riding along the sunlit upper edge of the molten thread.
  const sheenWidth = (u: number): number => {
    const w = bodyWidth(u);
    const glintPulse = 0.58 + 0.52 * Math.sin(Math.min(1, u * 1.2) * Math.PI);
    return w * (0.34 + 0.24 * sheen) * glintPulse;
  };
  const sheenPath = (s: number, u: number): Vec2 => {
    const [x, y] = threadPoint(s, u, 0, 0, 1.15, swayPhase);
    const offset = 0.24 * bodyWidth(u) * threadTaper(s);
    return [x + PERP_X * offset, y + PERP_Y * offset];
  };
  fx.ribbon({
    name: 'thread', at: threadStart, dur: threadDur * 0.97,
    path: sheenPath, head: threadHead, tail: threadTail,
    width: sheenWidth, taper: (s) => 0.45 + 0.55 * Math.sin(s * Math.PI),
    color: own('thread') ? ['primary', 'secondary', 'primary'] : ['accent', 'core', 'accent'],
    alpha: flat ? 1 : keys([0, 0.92], [0.85, 0.88], [1, 0]),
    glow: soft ? 1 : 0.28,
    segments: 26,
  });

  // Travelling lamp-light tinsel sweep racing down the stretched thread right after landing (skipped in reduced motion).
  if (!calm) {
    const sweepAt = tLand * 0.85;
    const sweepDur = Math.max(0.20, (tThreadEnd - sweepAt) * 0.65);
    const sweepHead = (u: number): number => Math.min(1, ease.out(u) * 1.22);
    const sweepTail = (u: number): number => Math.max(0, ease.in(u) * 1.15 - 0.15);
    fx.ribbon({
      name: 'thread', at: sweepAt, dur: sweepDur,
      path: (s, u) => {
        const uMain = Math.min(1, (sweepAt + u * sweepDur - threadStart) / threadDur);
        const [x, y] = threadPoint(s, uMain, 0, 0, 1.15, swayPhase);
        const offset = 0.26 * bodyWidth(uMain) * threadTaper(s);
        return [x + PERP_X * offset, y + PERP_Y * offset];
      },
      head: sweepHead, tail: sweepTail,
      width: (u) => baseW * (0.28 + 0.34 * sheen) * Math.sin(u * Math.PI),
      taper: (s) => 0.5 + 0.5 * Math.sin(s * Math.PI),
      color: own('thread') ? ['primary', 'secondary'] : ['core', 'accent', 'core'],
      alpha: flat ? 1 : keys([0, 0.95], [0.8, 0.9], [1, 0]),
      glow: soft ? 1 : 0.3,
      segments: 20,
    });
  }

  // ---- 4. Fine secondary "angel hair" glue wisps peeling beside the main strand
  for (let i = 0; i < wispCount; i += 1) {
    const frac = wispCount > 1 ? (i / (wispCount - 1)) * 2 - 1 : 0.65;
    const jitterSide = fx.rand.range(-0.14, 0.14);
    const sideOffset = (frac * 0.28 + jitterSide) * L;
    const extraSag = fx.rand.range(-0.06, 0.26) * L * (0.4 + 0.6 * sagAmt);
    const wPhase = fx.rand.range(0, TAU);
    const wFreq = fx.rand.range(1.0, 1.8);
    const delay = threadStart + 0.05 + fx.rand.range(0, Math.min(0.14, threadDur * 0.2));
    const dur = Math.max(0.28, Math.min(tEnd - delay - 0.05, threadDur * fx.rand.range(0.80, 0.98)));
    const wLandU = Math.min(0.54, Math.max(0.22, (tLand - delay + fx.rand.range(0.02, 0.10)) / dur));
    const snapU = Math.min(0.86, wLandU + fx.rand.range(0.26, 0.42));
    const wMax = Math.max(pix ? 0.055 : 0.042, thick * fx.rand.range(0.34, 0.54) * (flat ? Math.min(chunk, 1.35) : 1.15) * k);

    const wHead = (u: number): number => (u >= wLandU ? 1 : ease.inOut(u / Math.max(1e-4, wLandU)));
    const wTail = (u: number): number => (u <= snapU ? 0 : ease.in((u - snapU) / Math.max(1e-4, 1 - snapU)));
    const wWidth = keys([0, wMax * 0.88], [wLandU, wMax], [snapU, wMax * 0.58], [0.94, wMax * 0.15], [1, 0]);

    const endOffX = PERP_X * (frac * puddleR * 0.48);
    const endOffY = PERP_Y * (frac * puddleR * 0.48);

    fx.ribbon({
      name: 'wisps', at: delay, dur,
      path: (s, u) => {
        const [x, y] = threadPoint(s, u, extraSag, sideOffset, wFreq, wPhase);
        return [x + endOffX * s * s, y + endOffY * s * s];
      },
      head: wHead, tail: wTail,
      width: wWidth,
      taper: (s) => 0.48 + 0.52 * (1 - Math.sin(s * Math.PI) * 0.5),
      color: own('wisps') ? ['primary', 'secondary', 'primary'] : ['accent', 'core', 'accent'],
      alpha: flat ? 1 : keys([0, 0.90], [0.85, 0.85], [1, 0]),
      glow: soft ? 0.92 : 0.22,
      segments: 20,
    });
  }

  // ---- 5. Lamp-light glints twinkling along the thinning thread and wisps
  const glintCount = Math.max(3, Math.round((calm ? 4 : 11) * (0.55 + 0.45 * sheen) * n));
  const glintAt = threadStart + Math.min(0.16, (tLand - threadStart) * 0.45);
  const glintEmit = Math.max(0.14, tThreadEnd - glintAt - 0.24);
  const glintLifeMax = Math.max(0.14, Math.min(0.32, tEnd - glintAt - glintEmit));
  const glintLifeMin = Math.max(0.10, glintLifeMax * 0.58);
  const glintSize = (0.075 + 0.06 * sheen) * (soft ? 1.3 : 1.0) * k;
  const midSagY = -sagAmt * 0.40 * L;

  fx.sprites({
    name: 'glints', sprite: 'flare',
    at: glintAt, emit: glintEmit, count: glintCount,
    life: [glintLifeMin, glintLifeMax],
    from: { shape: 'line', from: [tipX * 0.82, tipY * 0.82], to: [padX * 0.82, padY * 0.82 + midSagY * 0.35] },
    dir: Math.PI / 2, spread: 1.4,
    speed: calm ? [0.06, 0.16] : [0.22, 0.65],
    // Gentle warm-air buoyancy rising off the molten glue; responds cleanly to game gravity & wind.
    gravity: -0.9,
    drag: 2.2,
    size: [glintSize * 0.78, glintSize * 1.4],
    sizeOver: pix ? keys([0, 0.35], [0.25, 1], [0.7, 0.8], [1, 0]) : keys([0, 0.2], [0.25, 1], [0.72, 0.75], [1, 0]),
    alphaOver: pix ? undefined : fade(0.12, 0.32),
    rot: [-0.4, 0.4],
    spin: calm ? 0 : [-1.8, 1.8],
    color: own('glints') ? ['primary', 'secondary'] : ['core', 'accent', 'primary'],
    glow: soft ? 1 : 0.35,
  });

  // ---- 6. Molten glue beads dripping off the nozzle and sagging thread under real gravity
  if (dropCount > 0) {
    const dropAt = threadStart + 0.05;
    const dropEmit = Math.max(0.12, Math.min(0.50, tThreadEnd - dropAt - 0.30));
    const dropMaxLife = Math.max(0.18, Math.min(0.42, tEnd - dropAt - dropEmit));
    const dropMinLife = Math.max(0.13, dropMaxLife * 0.56);
    const dropBase = (0.068 + 0.18 * thick) * k * (flat ? 1.05 : 1.12);
    // Spawn along the underside of the nozzle orifice and upper sagging thread so beads visibly drip downward.
    const dropFrom: Vec2 = [tipX + 0.04, tipY - 0.06];
    const dropTo: Vec2 = [lerp(tipX, padX, 0.48), lerp(tipY, padY, 0.48) - sagAmt * 0.24 * L];

    fx.sprites({
      name: 'droplets', sprite: 'mote',
      at: dropAt, emit: dropEmit, count: dropCount * n,
      life: [dropMinLife, dropMaxLife],
      from: { shape: 'line', from: dropFrom, to: dropTo },
      dir: -Math.PI / 2, spread: 0.65,
      speed: [0.3, 0.95],
      gravity: 7.4,
      drag: 0.35,
      size: [dropBase * 0.72, dropBase * 1.25],
      aspect: pix ? [1, 1.2] : [1.12, 1.42],
      rot: 'velocity',
      sizeOver: pix ? keys([0, 0.5], [0.16, 1], [0.78, 0.85], [1, 0]) : keys([0, 0.4], [0.16, 1], [0.75, 0.75], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0.25),
      color: ['primary', 'secondary', 'accent'],
      glow: soft ? 0.78 : 0.15,
    });
  }

  // ---- Lighting, tactile feel, and timed craft-table sounds
  fx.light({
    name: 'light', dur: tEnd, pos: [0, 0.15],
    color: 'primary',
    intensity: keys([0, 0.35], [tLand / tEnd, 1.05 * sheen], [0.84, 0.45], [1, 0]),
    radius: L * 1.8,
  });

  if (!calm) {
    fx.feel({ at: tLand, shake: 0.06, zoom: 0.015 });
  }
  fx.sound('whoosh', { at: 0.02, pitch: 1.35 * Math.pow(spd, 0.25), volume: 0.45 });
  fx.sound('pop', { at: tLand, pitch: 0.95, volume: 0.65 });
  fx.sound('sparkle', { at: Math.min(tEnd - 0.12, tLand + 0.12), pitch: 1.25, volume: 0.45 });
}

export default defineEffect({
  id: 'ambient.hot-glue-gun-strings',
  title: 'Hot Glue Gun Strings',
  category: 'ambient',
  use: 'A craft glue gun squeezes out a clear thread of molten glue that stretches, thins, catches the lamp light and lands in a glossy bead on a felt pad. Play it at the craft spot.',
  find: {
    en: ['hot glue', 'glue gun', 'glue strings', 'molten glue', 'craft table', 'tinsel thread', 'sticky strand', 'glue drip', 'felt pad'],
    zh: ['热熔胶', '胶枪', '胶丝', '拉丝', '手工胶', '热熔胶枪', '拉胶丝'],
  },
  events: ['item.drop', 'land'],
  timing: 'once',
  duration: DURATION,
  extent: 1.95,
  extentMax: 3.1,
  elemental: true,
  source: 'hot-glue-gun-strings/trigger-squeeze-tinsel-thread',
  params: {
    threadLength: {
      default: 2.2, min: 1.1, max: 3.4,
      about: 'Distance in units between the glue gun nozzle tip and the felt pad landing spot.',
    },
    squeezeSpeed: {
      default: 1, min: 0.55, max: 1.8,
      about: 'How quickly the trigger squeeze extrudes and lands the molten glue thread: 0.55 oozes slowly, 1.8 shoots across.',
    },
    sag: {
      default: 0.45, min: 0.08, max: 0.95,
      about: 'How deeply the molten glue thread droops under its own weight as it stretches.',
    },
    thickness: {
      default: 0.14, min: 0.06, max: 0.26,
      about: 'Width in units of the molten glue thread leaving the nozzle before it thins at its waist.',
    },
    wisps: {
      default: 3, min: 0, max: 6,
      about: 'Number of fine hair-like glue strings pulling alongside the main thread; 0 for none. Rounded to a whole number.',
    },
    sheen: {
      default: 1, min: 0.3, max: 2,
      about: 'Strength and size of the lamp-light specular sheen and glints catching along the thread.',
    },
    droplets: {
      default: 10, min: 0, max: 28,
      about: 'Tiny molten glue beads dripping off the nozzle and upper thread under gravity; 0 for none.',
    },
    puddle: {
      default: 0.52, min: 0.22, max: 0.85,
      about: 'Radius in units of the glossy glue bead and felt pad at the landing point.',
    },
  },
  variants: {
    amberCraft: {
      about: 'Warm honey-amber craft glue under a desk lamp: slower ooze, deeper sag and brighter lamp sheen.',
      colors: ['#ffb833', '#c86414', '#fff099'],
      speed: 0.85,
      params: { sheen: 1.6, sag: 0.65, thickness: 0.18 },
    },
    cobweb: {
      about: 'A delicate web of ultra-fine tinsel glue threads shimmering under the lamp, with no heavy drips.',
      colors: ['#4cc3ff', '#2c4c7a', '#b8f0ff'],
      params: { thickness: 0.08, wisps: 6, sheen: 1.7, sag: 0.25 },
      parts: { droplets: { off: true } },
    },
    hotResin: {
      about: 'Fast-squeezed crimson craft resin: thick strand, broad glossy puddle and a heavy shower of drips.',
      colors: ['#ff3b6b', '#8f1239', '#ffc266'],
      params: { squeezeSpeed: 1.5, thickness: 0.23, puddle: 0.82, droplets: 22, wisps: 1 },
    },
    toxicSlime: {
      about: 'Thick neon-green ooze stretching and dripping slowly onto the pad, with the nozzle hidden.',
      colors: ['#7dff2b', '#1b7a2e', '#d8ff6b'],
      params: { sag: 0.9, squeezeSpeed: 0.65, droplets: 20, puddle: 0.78 },
      parts: { nozzle: { off: true } },
      sounds: { sparkle: 'pop' },
    },
    miniTack: {
      about: 'A quick miniature tack dab: short, brisk thread, tiny bead and no stray wisps.',
      scale: 0.65,
      speed: 1.35,
      params: { threadLength: 1.35, puddle: 0.32, wisps: 0, droplets: 4 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
