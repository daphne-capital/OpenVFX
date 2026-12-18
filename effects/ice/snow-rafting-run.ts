import { clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { launchRamp, snowRaft } from '../../shapes/ice-snow-rafting-run.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'launchPush'
  | 'snowSprayCount'
  | 'spraySpread'
  | 'spraySpeed'
  | 'raftScale'
  | 'rampScale'
  | 'chuteDrop'
  | 'wakeWidth';

// 4/3 s = exact whole frames in stepped themes (20 at 15 fps toon, 16 at 12 fps pixel).
const DUR = 4 / 3;
const ROOM = 1.22;

/** Raft centre position over its normalised lifetime u in 0..1: poised behind the gate, then rockets forward along +x. */
function raftPos(u: number, push: number, drop: number, calm: boolean): Vec2 {
  const startX = -0.44;
  const startY = 0.22;
  if (u < 0.20) {
    const jitter = calm ? 0 : 0.025 * Math.sin((u / 0.20) * Math.PI * 3);
    return [startX + jitter, startY + Math.abs(jitter) * 0.5];
  }
  const t = clamp01((u - 0.20) / 0.74);
  const s = ease.outCubic(t);
  const x = startX + (push - startX) * s;
  const y = startY - drop * ease.out(t);
  return [x, y];
}

function make(fx: Fx<Params>, calm: boolean): void {
  const push = fx.p.launchPush;
  const sprayN = fx.p.snowSprayCount;
  const spraySpread = fx.p.spraySpread;
  const spraySpd = fx.p.spraySpeed;
  const raftR = fx.p.raftScale;
  const rampR = fx.p.rampScale;
  const drop = fx.p.chuteDrop;
  const wakeW = fx.p.wakeWidth;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // ---- 1. Wooden snow-chute launch ramp & dropping start gate at origin (`ramp`).
  const rampDur = 1.18;
  const rampEnv = (u: number): number => {
    if (u < 0.10) return 0.35 + 0.65 * ease.outBack(u / 0.10);
    if (u < 0.80) return 1;
    const c = 1 - ease.in(clamp01((u - 0.80) / 0.18));
    return flat && c < 0.22 ? 0 : c;
  };
  const gateDropCurve = (u: number): number => ease.outCubic(clamp01((u - 0.14) / 0.13));
  const rampQuad = rampR * 1.28 * 1.28 * k;
  fx.shape(launchRamp, {
    name: 'ramp',
    at: 0,
    dur: rampDur,
    pos: [-0.12, -0.06],
    size: (u) => rampQuad * rampEnv(u),
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    glow: 0.58,
    alpha: flat ? 1 : fade(0.06, 0.16),
    p: {
      drop: gateDropCurve,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Twin carved snow wake ribbons trailing strictly behind the launching raft's stern (`wake`).
  const raftDur = 1.20;
  const wakeAt = raftDur * 0.20;
  const wakeDur = 0.92;
  const wakeEnv = (u: number): number => {
    if (u < 0.78) return 1;
    const c = 1 - ease.in(clamp01((u - 0.78) / 0.20));
    return flat && c < 0.22 ? 0 : c;
  };
  const wakeAlpha = (u: number): number => (wakeEnv(u) > 0.005 ? 1 : 0);
  const trackW = Math.max(wakeW * k * (flat ? Math.max(1.1, chunk * 0.78) : 1), pix ? 0.11 : 0);
  const trackOffsets: readonly number[] = [-0.14 * raftR, 0.12 * raftR];
  for (const dy of trackOffsets) {
    fx.ribbon({
      name: 'wake',
      at: wakeAt,
      dur: wakeDur,
      path: (s) => {
        const [rx, ry] = raftPos(0.20 + s * 0.74, push, drop, calm);
        return [rx - 0.36 * raftR, ry - 0.18 * raftR + dy];
      },
      // Linear in u because raftPos already applies ease.outCubic along s, locking the wake head behind the stern.
      head: (u) => clamp01((u * wakeDur) / (raftDur * 0.74)),
      tail: (u) => ease.in(clamp01((u - 0.32) / 0.66)),
      width: (u) => trackW * wakeEnv(u),
      taper: (s) => 0.35 + 0.65 * Math.sin(s * Math.PI),
      color: ['secondary', 'primary', 'accent'],
      alpha: wakeAlpha,
      glow: 0.85,
      segments: 18,
    });
  }

  // ---- 3. Inflatable snow raft with raised crew paddles shooting forward off the ramp (`raft`).
  const raftEnv = (u: number): number => {
    if (u < 0.08) return 0.35 + 0.65 * ease.outBack(u / 0.08);
    if (u < 0.80) return 1;
    const c = 1 - ease.in(clamp01((u - 0.80) / 0.18));
    return flat && c < 0.22 ? 0 : c;
  };
  const raftQuad = raftR * 1.32 * k;
  const raftPitch = (u: number): number => {
    const t = clamp01((u - 0.22) / 0.72);
    return -0.28 * drop * Math.sin(t * Math.PI) - (u > 0.20 && u < 0.36 ? 0.08 : 0);
  };
  if (soft) {
    fx.shape(glow, {
      name: 'raft',
      at: 0.02,
      dur: 1.16,
      pos: (u) => raftPos(u, push, drop, calm),
      size: (u) => raftQuad * 1.15 * raftEnv(u),
      color: 'accent',
      color2: 'primary',
      glow: 0.85,
      alpha: (u) => 0.32 * fade(0.08, 0.22)(u),
      p: { power: 1.7 },
    });
  }
  fx.shape(snowRaft, {
    name: 'raft',
    at: 0,
    dur: raftDur,
    pos: (u) => raftPos(u, push, drop, calm),
    size: (u) => raftQuad * raftEnv(u),
    rot: raftPitch,
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    glow: 0.68,
    alpha: flat ? 1 : fade(0.06, 0.16),
    p: {
      stroke: (u) => ease.outCubic(clamp01((u - 0.22) / 0.28)),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 4. Brisk icy gate-drop snap ring right at the chute lip when the gate releases (`gateSnap`).
  const snapPos: Vec2 = [0.36, 0.02];
  const snapPeak = (0.78 + 0.35 * rampR) * k;
  if (flat) {
    fx.shape(solidRing, {
      name: 'gateSnap',
      at: 0.20,
      dur: 0.34,
      pos: snapPos,
      size: snapPeak,
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: {
        radius: ramp(0.22, 0.92, ease.outCubic),
        width: keys([0, 0.095 * chunk], [0.28, 0.08 * chunk], [0.88, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'gateSnap',
      at: 0.20,
      dur: 0.34,
      pos: snapPos,
      size: snapPeak * ROOM,
      color: 'accent',
      color2: 'core',
      glow: 0.9,
      alpha: keys([0, 0], [0.18, 0.85], [1, 0]),
      p: {
        radius: ramp(0.22 / ROOM, 0.92 / ROOM, ease.outCubic),
        width: ramp(0.11 / ROOM, 0.025 / ROOM, ease.out),
        bloom: 0.85,
      },
    });
  }

  // ---- 5. Loose snow fan kicked backward behind the raft stern on launch (`spray`, real downward gravity).
  if (sprayN > 0) {
    fx.sprites({
      name: 'spray',
      at: 0.20,
      sprite: 'puff',
      count: sprayN * fx.intensity,
      emit: 0.34,
      life: [0.30, 0.56],
      from: { shape: 'line', from: [-0.40, 0.06], to: [push * 0.42, 0.0] },
      dir: Math.PI * 0.72,
      spread: spraySpread,
      speed: [spraySpd * 0.48, spraySpd],
      gravity: 5.4,
      drag: 2.1,
      size: [0.13, 0.25],
      sizeOver: pix
        ? keys([0, 0.4], [0.22, 1], [0.72, 0.78], [1, 0])
        : keys([0, 0.3], [0.24, 1], [0.78, 0.82], [1, 0.18]),
      alphaOver: pix ? undefined : fade(0.10, 0.36),
      color: ['core', 'primary', 'secondary'],
      glow: 0.75,
    });
  }

  // ---- 6. Sunlit ice crystal shards arcing off the chute lip & stern (`shards`, always active, real gravity).
  fx.sprites({
    name: 'shards',
    at: 0.20,
    sprite: 'shard',
    count: (8 + 3.5 * push) * fx.intensity,
    emit: 0.34,
    life: [0.24, 0.48],
    from: { shape: 'line', from: [-0.26, 0.08], to: [push * 0.48, 0.02] },
    dir: Math.PI * 0.70,
    spread: Math.min(2.4, spraySpread * 1.15),
    speed: [spraySpd * 0.55, spraySpd * 1.15],
    gravity: 6.0,
    drag: 1.85,
    size: [0.068, 0.125],
    aspect: [1.5, 2.4],
    rot: 'velocity',
    sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.75, 0.7], [1, 0]) : fall(0.28),
    alphaOver: pix ? undefined : fade(0.08, 0.34),
    color: ['core', 'accent', 'primary'],
    glow: 0.95,
  });

  // ---- 7. Bright winter chute launch light (`light`).
  fx.light({
    name: 'light',
    at: 0.18,
    dur: 0.95,
    pos: [push * 0.35, 0.1],
    color: 'primary',
    intensity: (u) => 1.15 * keys([0, 0], [0.22, 1.1], [0.72, 0.8], [1, 0])(u),
    radius: push * 1.4 + 2.0,
  });

  fx.feel({ at: 0.22, shake: 0.13, zoom: 0.03 });
  fx.sound('pop', { at: 0.20, volume: 0.46, pitch: 0.92 });
  fx.sound('whoosh', { at: 0.24, volume: 0.56, pitch: 1.15 });
  fx.sound('sparkle', { at: 0.40, volume: 0.34, pitch: 1.25 });
}

export default defineEffect({
  id: 'ice.snow-rafting-run',
  title: 'Snow Rafting Run',
  category: 'ice',
  kind: 'trail',
  objects: ['ramp', 'raft'],
  source: 'snow-rafting-run/raft-chute-gate-drop',
  use: 'An inflatable raft poised on a wooden snow-chute launch ramp drops its gate and shoots forward along +x, carving twin snow tracks and kicking a fan of loose powder behind its stern. Play it at the launch point.',
  find: {
    en: [
      'snow rafting',
      'snow chute',
      'raft launch',
      'gate drop',
      'snow spray',
      'winter dash',
      'sled launch',
      'powder fan',
      'ice slide',
    ],
    zh: ['雪地漂流', '雪槽出发', '充气艇发射', '雪花飞溅', '冰槽滑行', '起跑门'],
  },
  events: ['dash', 'jump'],
  timing: 'once',
  duration: DUR,
  extent: 2.5,
  center: [0.65, 0.05],
  // At max params (launchPush 3.1, raftScale 1.15, spraySpeed 6.8, chuteDrop 0.95), the raft reaches ~4.6 on +x
  // (~3.95 from center [0.65, 0.05]) and backward snow spray reaches ~-2.6 on -x (~3.25 from center).
  extentMax: 4.5,
  elemental: true,
  params: {
    launchPush: {
      default: 2.35,
      min: 1.0,
      max: 3.1,
      about: 'How far forward along +x the inflatable raft shoots out of the chute gate, in units.',
    },
    snowSprayCount: {
      default: 26,
      min: 0,
      max: 52,
      about: 'Loose snow puffs kicked backward into a fan behind the stern on launch; 0 for none.',
    },
    spraySpread: {
      default: 1.2,
      min: 0.4,
      max: 2.1,
      about: 'Angular width of the loose snow spray fan thrown behind the stern, in radians.',
    },
    spraySpeed: {
      default: 4.8,
      min: 2.0,
      max: 6.8,
      about: 'Throw speed of the backward snow fan and ice crystal shards, in units per second.',
    },
    raftScale: {
      default: 0.86,
      min: 0.48,
      max: 1.15,
      about: 'Size of the inflatable snow raft and its raised crew paddles, in units.',
    },
    rampScale: {
      default: 0.98,
      min: 0.55,
      max: 1.35,
      about: 'Size of the wooden launch ramp and hinged drop gate at the chute lip, in units.',
    },
    chuteDrop: {
      default: 0.42,
      min: 0,
      max: 0.95,
      about: 'Downhill vertical drop as the raft slides into the snow chute; 0 runs level.',
    },
    wakeWidth: {
      default: 0.14,
      min: 0.06,
      max: 0.28,
      about: 'Width of the twin carved snow wake tracks trailing behind the raft, in units.',
    },
  },
  variants: {
    powderBlast: {
      about: 'A bright alpine powder launch: long surge, dense wide snow fan, fast spray and deep chute drop.',
      colors: ['#56d8ff', '#1b4f94', '#fff275'],
      params: { launchPush: 2.9, snowSprayCount: 44, spraySpread: 1.65, spraySpeed: 6.0, chuteDrop: 0.8 },
    },
    slalomSprint: {
      about: 'A rapid coral-red race start: brisk tempo, level straight dash, broad twin wake tracks and light spray.',
      colors: ['#ff5757', '#6b1c3a', '#6ef2ff'],
      speed: 1.35,
      params: { chuteDrop: 0, wakeWidth: 0.24, snowSprayCount: 16, launchPush: 2.5 },
    },
    glacialDrift: {
      about: 'A slow-motion indigo-mint glacier drop: larger raft, steep downhill chute and glittering shards with no powder puffs.',
      colors: ['#75f2cf', '#2b2478', '#ffd1f2'],
      speed: 0.72,
      params: { raftScale: 0.95, chuteDrop: 0.88, snowSprayCount: 0, wakeWidth: 0.2 },
    },
    openSlope: {
      about: 'A sunlit gold-orange mid-run raft surge with the wooden launch ramp and gate snap switched off.',
      colors: ['#ffb838', '#7a3b14', '#7ce8ff'],
      params: { launchPush: 2.4, snowSprayCount: 34, raftScale: 0.85 },
      parts: { ramp: { off: true }, gateSnap: { off: true } },
    },
    goldLightFan: {
      about: 'Golden light fans out through powder above a blue-white sweep of snow.',
      colors: ['#ffb415', '#d27906', '#ffe46c'],
      glow: 1.1,
      speed: 0.8,
      intensity: 1.5,
      params: {
        launchPush: 1.25, snowSprayCount: 32, spraySpread: 1.65, spraySpeed: 6.7,
        chuteDrop: 0, raftScale: 0.48, wakeWidth: 0.28,
      },
      parts: {
        ramp: { off: true },
        raft: { off: true },
        gateSnap: { off: true },
        wake: { colors: ['#e4faff', '#8ebde2', '#ffffff'], offset: [-0.18, -0.15], stretch: [1.4, 1] },
        spray: { size: 1.45, rotation: -0.48, brightness: 0.68 },
        shards: { size: 3.8, rotation: -0.48 },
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
