import { bump, clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { gachaCapsule, revealRays } from '../../shapes/reward-gacha-capsule-reveal.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'spinCount'
  | 'rollDistance'
  | 'settleBounce'
  | 'capsuleSize'
  | 'flashSize'
  | 'confettiCount'
  | 'rayCount'
  | 'streamers';

/** Total reveal duration in seconds; every layer finishes cleanly before this. */
const DURATION = 1.25;
/** Moment the rolling capsule settles with seam up (s). */
const SETTLE = 0.44;
/** Moment the capsule pops open into the celebratory reveal flash (s). */
const POP = 0.56;
/** Capsule radius fraction inside gachaCapsule's quad. */
const CAP_R = 0.48;
/** Quad margin for soft-theme ring shapes so halos never clip the quad edge. */
const RING_ROOM = 1.42;

/**
 * Shared builder for normal and reduced-motion plays.
 * In `calm` (reduced motion) mode, rolling spin, bounce hops, ribbon whip and camera shake are toned down
 * while keeping the glossy capsule reveal, seam catch-of-light, pop-open rays, confetti and sounds.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const { rollDistance, settleBounce, capsuleSize, flashSize, confettiCount } = fx.p;
  const spinCount = Math.max(1, Math.round(fx.p.spinCount));
  const rayCount = Math.max(5, Math.round(fx.p.rayCount));
  const streamerCount = Math.round(fx.p.streamers);
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // Capsule rolling trajectory across the glossy tray from [-rollDistance, 0] to [0, 0] by SETTLE.
  const capDur = 0.96;
  const settleU = SETTLE / capDur;
  const popU = POP / capDur;
  const startX = calm ? -rollDistance * 0.25 : -rollDistance;
  const bounceAmp = calm ? settleBounce * 0.2 : settleBounce;

  const capPos = (u: number): readonly [number, number] => {
    if (u >= settleU) return [0, 0];
    const t = u / settleU;
    const x = lerp(startX, 0, ease.outCubic(t));
    // Two decreasing bouncy hops as the capsule tumbles to a stop on the glossy tray.
    const hop1 = t < 0.62 ? Math.sin((t / 0.62) * Math.PI) * bounceAmp : 0;
    const hop2 = t >= 0.62 ? Math.sin(((t - 0.62) / 0.38) * Math.PI) * bounceAmp * 0.38 : 0;
    return [x, hop1 + hop2];
  };

  // Rotation turns smoothly through `spinCount` full revolutions and lands cleanly at 0 (seam horizontal!).
  const totalRot = calm ? 0 : spinCount * TAU;
  const capRot = (u: number): number => {
    if (u < settleU) return totalRot * (1 - ease.outCubic(u / settleU));
    // Subtle playful anticipation wiggle right before the pop.
    if (u < popU && !calm) {
      const w = (u - settleU) / (popU - settleU);
      return 0.12 * Math.sin(w * Math.PI * 3) * (1 - w * 0.5);
    }
    return 0;
  };

  // ---- 1. Glossy tray landing ring & roll-skid sheen beneath the capsule.
  const trayY = -capsuleSize * 0.82;
  const trayR = (capsuleSize * 1.15 + rollDistance * 0.14) * k;
  if (flat) {
    fx.shape(solidRing, {
      name: 'tray',
      at: 0.04,
      dur: 0.88,
      space: 'ground',
      pos: (u) => [lerp(startX * 0.55, 0, ease.outCubic(Math.min(1, u / 0.45))), trayY],
      size: [trayR, trayR * 0.55],
      color: own('tray') ? 'primary' : 'secondary',
      color2: hot('tray'),
      glow: 0,
      p: {
        radius: keys([0, 0.55], [0.5, 0.78], [0.65, 0.9], [1, 0.95]),
        width: keys([0, 0.11 * chunk], [0.55, 0.1 * chunk], [0.92, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'tray',
      at: 0.04,
      dur: 0.9,
      space: 'ground',
      pos: (u) => [lerp(startX * 0.55, 0, ease.outCubic(Math.min(1, u / 0.45))), trayY],
      size: [trayR * RING_ROOM, trayR * 0.55 * RING_ROOM],
      color: own('tray') ? 'primary' : 'secondary',
      color2: hot('tray'),
      alpha: keys([0, 0.15], [0.22, 0.62], [0.62, 0.72], [0.95, 0]),
      glow: 0.55,
      p: {
        radius: keys([0, 0.55 / RING_ROOM], [0.5, 0.78 / RING_ROOM], [0.65, 0.9 / RING_ROOM], [1, 0.95 / RING_ROOM]),
        width: ramp(0.11 / RING_ROOM, 0.03 / RING_ROOM, ease.out),
        bloom: 0.65,
      },
    });
  }

  // ---- 2. Celebratory rotating reveal sunbeams & lighting behind the popping capsule.
  const raysDur = 0.48;
  const raysQuad = (flashSize / 0.82) * k;
  fx.shape(revealRays, {
    name: 'rays',
    at: POP - 0.02,
    dur: raysDur,
    pos: [0, 0.04],
    size: [raysQuad, raysQuad],
    color: own('rays') ? 'primary' : 'accent',
    color2: hot('rays'),
    color3: own('rays') ? 'secondary' : 'primary',
    alpha: flat ? 1 : keys([0, 0.3], [0.14, 0.95], [0.65, 0.72], [1, 0]),
    glow: soft ? 0.94 : 0.2,
    p: {
      radius: keys([0, 0.18], [0.22, 0.84], [0.64, 0.72], [0.92, 0]),
      rays: rayCount,
      core: keys([0, 0.16], [0.16, 0.3], [0.48, 0.08], [0.7, 0]),
      width: keys([0, 0.35], [0.18, 0.84], [0.58, 0.5], [0.88, 0]),
      turn: calm ? 0 : ramp(0, 0.18),
    },
  });

  fx.light({
    name: 'rays',
    at: POP - 0.03,
    dur: raysDur,
    pos: [0, 0.05],
    color: 'accent',
    intensity: (u) => (1.5 + 0.55 * (flashSize / 1.55)) * bump(0.2)(u),
    radius: flashSize * 2.2 * k,
  });

  // ---- 3. Glossy two-tone gacha capsule rolling, catching light along its curve, then popping open!
  const capQuad = (capsuleSize / CAP_R) * k;
  fx.shape(gachaCapsule, {
    name: 'capsule',
    at: 0,
    dur: capDur,
    pos: capPos,
    size: [capQuad, capQuad],
    rot: capRot,
    color: 'primary',
    color2: hot('capsule'),
    color3: 'secondary',
    alpha: flat ? 1 : keys([0, 0.92], [0.1, 1.0], [0.78, 0.95], [1, 0]),
    glow: soft ? 0.48 : 0.08,
    p: {
      radius: CAP_R,
      split: keys([0, 0], [popU - 0.02, 0], [popU + 0.18, 0.62], [1, 0.68]),
      // Bright curved catch-of-light sweeping across the settled shell right before pop.
      glint: keys([0, -0.5], [settleU - 0.06, -0.35], [popU + 0.04, 1.35], [1, 1.45]),
      seamGlow: keys([0, 0], [settleU, 0.14], [popU - 0.03, 0.85], [popU + 0.06, 1.35], [popU + 0.24, 0.2], [1, 0]),
      scale: keys([0, 0.92], [0.08, 1.0], [popU - 0.03, 1.06], [popU + 0.14, 0.96], [0.95, 0]),
    },
  });

  // ---- 4. Celebratory reveal shockwave ring racing swiftly past the starburst when the capsule splits open.
  const ringR = flashSize * 1.05 * k;
  const ringDur = 0.28;
  if (flat) {
    fx.shape(solidRing, {
      name: 'ring',
      at: POP,
      dur: ringDur,
      pos: [0, 0.04],
      size: ringR,
      color: own('ring') ? 'primary' : 'accent',
      color2: hot('ring'),
      glow: 0,
      p: {
        radius: ramp(0.16, 0.9, ease.outCubic),
        width: keys([0, 0.16 * chunk], [0.45, 0.1 * chunk], [0.92, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'ring',
      at: POP,
      dur: ringDur,
      pos: [0, 0.04],
      size: ringR * RING_ROOM,
      color: own('ring') ? 'primary' : 'accent',
      color2: hot('ring'),
      alpha: keys([0, 0.3], [0.14, 0.9], [0.82, 0.22], [1, 0]),
      glow: 0.92,
      p: {
        radius: ramp(0.14 / RING_ROOM, 0.9 / RING_ROOM, ease.outCubic),
        width: ramp(0.14 / RING_ROOM, 0.024 / RING_ROOM, ease.out),
        bloom: 0.8,
      },
    });
  }

  // ---- 5. Festive curling streamers unfurling outward from the popped capsule.
  if (streamerCount >= 1) {
    const ribbonW = (0.08 + 0.025 * (flashSize / 1.55)) * (flat ? Math.sqrt(chunk) : 1) * k;
    const ribbonLen = flashSize * 1.12 * k;
    const roles: readonly (Role | readonly Role[])[] = [
      soft ? ['accent', hot('streamers'), 'primary'] : 'accent',
      soft ? ['primary', hot('streamers'), 'secondary'] : 'primary',
      soft ? ['secondary', 'accent', hot('streamers')] : 'secondary',
    ];
    for (let i = 0; i < streamerCount; i += 1) {
      const baseAng = lerp(0.32, Math.PI - 0.32, streamerCount === 1 ? 0.5 : i / (streamerCount - 1)) + fx.rand.range(-0.14, 0.14);
      const curlSign = i % 2 === 0 ? 1 : -1;
      const cosA = Math.cos(baseAng);
      const sinA = Math.sin(baseAng);
      const col: Role | readonly Role[] = own('streamers') ? ['primary', 'secondary'] : (roles[i % roles.length] ?? 'accent');

      fx.ribbon({
        name: 'streamers',
        at: POP + 0.01,
        dur: 0.54,
        path: (s, u) => {
          const dist = s * ribbonLen * (0.65 + 0.35 * ease.outCubic(u));
          const wave = (calm ? 0.06 : 0.22) * s * Math.sin(s * 7.5 - u * 5.5) * curlSign;
          const drop = -0.35 * s * s * u;
          return [cosA * dist - sinA * wave, sinA * dist + cosA * wave + drop];
        },
        head: ramp(0, 1, ease.outCubic),
        tail: keys([0, 0], [0.28, 0], [0.94, 1]),
        width: keys([0, ribbonW * 0.6], [0.16, ribbonW], [0.68, ribbonW * 0.72], [0.92, 0]),
        taper: (s) => 0.35 + 0.65 * Math.sin(s * Math.PI),
        color: col,
        alpha: flat ? 1 : fall(0.68),
        glow: soft ? 0.72 : 0.1,
        segments: 18,
      });
    }
  }

  // ---- 6. Celebratory confetti shards, fast reveal sparks & buoyant twinkling star flares.
  const pieceSizeOver = pix
    ? keys([0, 0.45], [0.14, 1], [0.74, 0.8], [1, 0])
    : keys([0, 0.3], [0.14, 1], [0.78, 0.7], [1, 0]);
  const confettiAlpha = pix ? undefined : fade(0.06, 0.34);
  const burstReach = 0.65 + 0.35 * (flashSize / 1.55);

  // Tumbling festive confetti shards arcing high and fluttering down (real gravity -> floor bounce).
  fx.sprites({
    name: 'confetti',
    sprite: 'shard',
    at: POP,
    emit: 0.06,
    count: Math.max(4, Math.round(confettiCount * 0.44)) * fx.intensity,
    life: [0.42, 0.62],
    from: { shape: 'disc', r: capsuleSize * 0.3, at: [0, 0.06] },
    dir: Math.PI * 0.5,
    spread: 2.6,
    speed: [3.1 * burstReach, 6.0 * burstReach],
    gravity: 7.4,
    drag: 2.6,
    spin: calm ? 0 : [-10, 10],
    wobble: calm ? undefined : { amp: 0.18, freq: 3.8 },
    size: [0.072 * k, 0.132 * k],
    aspect: [1.2, 1.9],
    sizeOver: pieceSizeOver,
    alphaOver: confettiAlpha,
    color: own('confetti') ? ['primary', 'secondary'] : ['accent', 'primary', 'secondary'],
    glow: soft ? 0.58 : 0.1,
  });

  // Fast celebratory radial sparks shooting out on the exact pop frame.
  fx.sprites({
    name: 'confetti',
    sprite: 'spark',
    at: POP,
    emit: 0.03,
    count: Math.max(4, Math.round(confettiCount * 0.3)) * fx.intensity,
    life: [0.26, 0.46],
    from: { shape: 'ring', r: capsuleSize * 0.38, at: [0, 0.05] },
    spread: TAU,
    speed: [3.2 * burstReach, 6.2 * burstReach],
    gravity: 4.8,
    drag: 3.3,
    size: [0.055 * k, 0.095 * k],
    aspect: pix ? [1.3, 1.8] : soft ? [2.8, 4.8] : [1.8, 2.8],
    sizeOver: pieceSizeOver,
    alphaOver: confettiAlpha,
    color: own('confetti') ? ['primary', 'secondary'] : [hot('confetti'), 'accent', 'primary'],
    glow: soft ? 0.92 : 0.2,
  });

  // Buoyant twinkling star glints floating gently upward after the reveal.
  fx.sprites({
    name: 'confetti',
    sprite: 'flare',
    at: POP + 0.04,
    emit: 0.18,
    count: Math.max(3, Math.round(confettiCount * 0.26)) * fx.intensity,
    life: [0.34, 0.5],
    from: { shape: 'box', w: flashSize * 1.25, h: flashSize * 0.85, at: [0, 0.24] },
    dir: Math.PI * 0.5,
    spread: 1.2,
    speed: [0.5, 1.45],
    gravity: -2.4,
    drag: 2.1,
    wobble: calm ? undefined : { amp: 0.15, freq: 2.8 },
    size: [0.085 * k * (soft ? 1.35 : 1), 0.165 * k * (soft ? 1.35 : 1)],
    sizeOver: keys([0, 0.25], [0.24, 1], [0.68, 0.8], [1, 0]),
    alphaOver: confettiAlpha,
    color: own('confetti') ? ['secondary', 'primary'] : [hot('confetti'), 'accent', 'accent'],
    glow: soft ? 0.95 : 0.25,
  });

  // ---- Signal, camera feel & celebratory audio.
  fx.signal('reveal', POP);
  if (!calm) {
    fx.feel({ at: POP, shake: clamp01(0.12 + 0.08 * (flashSize / 1.55)), zoom: 0.035, hitstop: 30 });
  }
  fx.sound('pop', { at: 0.18, pitch: 0.9, volume: 0.45 });
  fx.sound('rise', { at: SETTLE - 0.04, pitch: 1.15, volume: 0.45 });
  fx.sound('coin', { at: POP, pitch: 1.05, volume: 0.85 });
  fx.sound('sparkle', { at: POP + 0.04, pitch: 1.2, volume: 0.65 });
}

export default defineEffect({
  id: 'reward.gacha-capsule-reveal',
  title: 'Gacha Capsule Reveal',
  category: 'reward',
  use: 'A two-part prize capsule tumbles across a glossy tray, catches a bright curved glint along its seam, and pops open in a celebratory reveal flash with rays, ribbons and confetti; listen for the "reveal" signal to show the prize.',
  find: {
    en: [
      'gacha capsule reveal',
      'capsule pop',
      'loot capsule',
      'prize reveal',
      'gacha roll',
      'reward burst',
      'mystery ball',
      'treasure open',
      'jackpot reveal',
      'celebration confetti',
    ],
    zh: ['扭蛋揭示', '扭蛋开箱', '抽奖特效', '胶囊弹出', '奖励闪光', '礼花彩带'],
  },
  events: ['chest.open', 'reward.big', 'pickup.item'],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  center: [-0.2, 0.1],
  extentMax: 4.1,
  elemental: true,
  source: 'gacha-capsule-reveal/hemisphere-capsule-tumble-roll',
  params: {
    spinCount: {
      default: 2,
      min: 1,
      max: 5,
      about: 'Number of full turns the two-part capsule tumbles before settling with its seam horizontal; rounded to a whole number.',
    },
    rollDistance: {
      default: 1.25,
      min: 0.35,
      max: 2.1,
      about: 'Distance in units the capsule rolls across the glossy tray before stopping at the centre.',
    },
    settleBounce: {
      default: 0.42,
      min: 0.1,
      max: 0.9,
      about: 'Height of the playful hops and settle bounce as the capsule rolls to a stop, in units.',
    },
    capsuleSize: {
      default: 0.66,
      min: 0.42,
      max: 1.0,
      about: 'Radius of the two-tone gacha capsule shell in units.',
    },
    flashSize: {
      default: 1.55,
      min: 0.85,
      max: 2.4,
      about: 'Reach of the celebratory reveal sunbeams, shockwave ring and streamer unfurl on pop, in units.',
    },
    confettiCount: {
      default: 36,
      min: 8,
      max: 72,
      about: 'Total count of tumbling confetti shards, radial pop sparks and buoyant twinkling star glints.',
    },
    rayCount: {
      default: 10,
      min: 5,
      max: 16,
      about: 'Number of alternating celebratory light beams radiating from the popped capsule; rounded to a whole number.',
    },
    streamers: {
      default: 4,
      min: 0,
      max: 6,
      about: 'Number of curling festive ribbons unfurling out of the opened capsule; 0 for none. Rounded to a whole number.',
    },
  },
  variants: {
    commonDrop: {
      about: 'A crisp everyday bronze-and-ivory drop: quick single turn, gentle bounce, modest flash and no curling ribbons.',
      colors: ['#d49a6a', '#6e5849', '#ffe3b3', '#ffffff'],
      speed: 1.2,
      params: { spinCount: 1, rollDistance: 0.9, settleBounce: 0.25, flashSize: 1.15, confettiCount: 16, streamers: 0 },
    },
    rareGold: {
      about: 'A dazzling golden rare prize: energetic multi-turn tumble, wide golden sunbeams, dense star glitter and six ribbons.',
      colors: ['#ffd23f', '#c96a12', '#fff07a', '#ffffff'],
      params: { spinCount: 3, settleBounce: 0.65, flashSize: 2.15, confettiCount: 60, rayCount: 14, streamers: 6 },
      shake: 1.6,
    },
    mythicPrism: {
      about: 'A dramatic magenta-cyan mythic jackpot: long sweeping roll, high bounce, towering radiant rays and full confetti shower.',
      colors: ['#ff3ec8', '#4c26d9', '#3cf5ff', '#ffffff'],
      params: { spinCount: 4, rollDistance: 1.9, settleBounce: 0.78, capsuleSize: 0.88, flashSize: 2.35, confettiCount: 68, rayCount: 16, streamers: 6 },
      shake: 2.0,
      sounds: { coin: 'sparkle' },
    },
    quickPop: {
      about: 'A rapid shop-menu reveal: short hop straight to the pop with crisp confetti and no ground tray ring.',
      speed: 1.45,
      params: { spinCount: 1, rollDistance: 0.45, settleBounce: 0.2, flashSize: 1.35, confettiCount: 24, streamers: 2 },
      parts: { tray: { off: true } },
    },
    emeraldCurio: {
      about: 'A forest-jade heirloom capsule: slow graceful roll with warm amber sheen and buoyant floating star flares.',
      colors: ['#2be084', '#136e4b', '#ffbe42', '#f2fff7'],
      speed: 0.85,
      gravity: 0.55,
      params: { spinCount: 2, settleBounce: 0.5, flashSize: 1.85, confettiCount: 44, rayCount: 8, streamers: 4 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
