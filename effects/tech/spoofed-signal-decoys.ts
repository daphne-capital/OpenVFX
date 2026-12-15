import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { carrierHatch, decoyPing, lureDrone } from '../../shapes/tech-spoofed-signal-decoys.ts';

type Param =
  | 'droneCount'
  | 'ejectSpeed'
  | 'tailGlow'
  | 'wingSpan'
  | 'fanSpread'
  | 'pingRadius'
  | 'sparkCount'
  | 'ventPuffs';

const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x);

function eject(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const count = Math.round(fx.p.droneCount);
  const speed = fx.p.ejectSpeed;
  const tail = fx.p.tailGlow;
  const span = fx.p.wingSpan;
  const spread = fx.p.fanSpread;
  const ping = fx.p.pingRadius;
  const seed = fx.rand.next();

  const hatchX = -1.32;
  const launchDur = 1.38;

  // 1. Armoured carrier hatch on the left swings wide open, holds while the row launches, then swings shut and clears.
  fx.shape(carrierHatch, {
    name: 'carrierHatch',
    at: 0,
    dur: 1.16,
    pos: [hatchX, 0],
    size: 0.86 * k,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: keys([0, 0], [0.05, 1], [0.88, 1], [0.98, 0]),
    glow: 0.35,
    p: {
      open: keys([0, 0], [0.16, 1], [0.7, 1], [0.88, 0], [1, 0]),
      scale: keys([0, 0.72], [0.1, 1], [0.84, 1], [0.97, 0], [1, 0]),
      bloom: 0.65,
    },
  });

  // 2. Dual forward-facing directional decoy telemetry arcs sweeping ahead as the drone wings unfold.
  const pingAt = 0.32 / Math.pow(speed, 0.22);
  fx.shape(decoyPing, {
    name: 'signalRings',
    at: pingAt,
    dur: 0.84,
    pos: [0.05, 0],
    size: 1.85 * ping * k,
    color: 'accent',
    color2: 'secondary',
    color3: 'primary',
    alpha: 1,
    glow: 0.5,
    p: {
      radius: ramp(0.32, 1.18, ease.outCubic),
      width: keys([0, 0.024], [0.18, 0.064], [0.68, 0.034], [0.95, 0], [1, 0]),
      halfAngle: clamp(0.75 + 0.28 * spread, 0.65, 1.32),
      segments: 5,
      bloom: 0.58,
    },
  });

  // 3 & 4. Row of lure drones tumbling out of the hatch + glowing light streaks trailing each drone.
  // Both ride the exact same deterministic path so wind/lift never separate a drone from its light trail.
  const reachX = 2.8 * Math.pow(speed, 0.52) * k;
  const spreadY = 1.42 * spread * k;
  const droneSize = 0.56 * span * k;
  const trailWidth = 0.115 * tail * k;
  const trailLag = clamp(0.24 + 0.14 * tail, 0.22, 0.46);

  for (let i = 0; i < count; i += 1) {
    const frac = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
    const stagger = i * clamp(0.045 / Math.pow(speed, 0.28), 0.026, 0.058);
    const dur = clamp(launchDur - 0.1 - stagger, 0.86, 1.24);
    const laneArc = 0.1 * Math.sin(seed * 6.28 + i * 2.1);
    // Swept echelon stagger in x so inner and outer drones separate cleanly in open space as wings unfold.
    const xReach = reachX * (0.76 + 0.26 * (1 - Math.abs(frac)) + 0.05 * Math.cos(seed * 9.0 + i));
    const yTarget = frac * spreadY + laneArc;

    const dronePos = (u: number): Vec2 => {
      const t = clamp01(u);
      const sx = ease.outCubic(t);
      const fanOut = ease.outCubic(clamp01((t - 0.04) / 0.72));
      const tumble = calm ? 0 : 0.1 * Math.sin(t * 14.0 + i * 1.9) * Math.pow(1 - t, 2.2);
      const x = hatchX + 0.22 + xReach * sx;
      const y = yTarget * fanOut + tumble;
      return [x, y];
    };

    // Thin bright amber/accent light streak trailing straight behind the drone along its exact path.
    fx.ribbon({
      name: 'tailStreaks',
      at: 0.08 + stagger,
      dur,
      segments: 20,
      path: (s, u) => {
        const uSample = clamp01(u - trailLag * (1 - s));
        return dronePos(uSample);
      },
      head: (u) => ease.out(clamp01(u / 0.1)),
      tail: (u) => ease.in(clamp01((u - 0.7) / 0.26)),
      width: (u) => trailWidth * keys([0, 0.45], [0.14, 1], [0.68, 0.84], [0.95, 0], [1, 0])(u),
      taper: (s) => 0.2 + 0.8 * Math.pow(clamp01(s), 0.8),
      color: i % 2 === 0 ? ['secondary', 'primary', 'accent'] : ['secondary', 'accent', 'primary'],
      alpha: 1,
      glow: clamp(0.48 + 0.3 * tail, 0.45, 0.95),
    });

    // The lure drone itself: tumbles on exit, unfolds bold bright wing outlines once clear, then shrinks cleanly away.
    const tumbleDir = i % 2 === 0 ? 1 : -1;
    const heading = Math.atan2(yTarget * 0.48, xReach);
    fx.shape(lureDrone, {
      name: 'lureDrones',
      at: 0.08 + stagger,
      dur,
      pos: dronePos,
      size: (u) => droneSize * keys([0, 0.36], [0.1, 0.78], [0.34, 1.0], [0.76, 1.0], [0.97, 0], [1, 0])(u),
      rot: (u) => {
        const spinKick = calm ? 0 : tumbleDir * 2.6 * Math.pow(1 - clamp01(u / 0.3), 2.0);
        return heading * ease.smooth(clamp01((u - 0.14) / 0.28)) + spinKick;
      },
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      alpha: keys([0, 0], [0.06, 1], [0.8, 1], [0.97, 0]),
      glow: 0.62,
      p: {
        unfold: (u) => ease.outBack(clamp01((u - 0.2) / 0.24)),
        stroke: clamp(0.095 + 0.02 * tail, 0.075, 0.14),
        bloom: clamp(0.6 + 0.22 * tail, 0.55, 0.95),
      },
    });
  }

  // 5. Brief pressurised carrier bay venting puffs right at the opening hatch mouth.
  if (fx.p.ventPuffs >= 1) {
    const puffScale = 1 / Math.sqrt(fx.look.chunk);
    fx.sprites({
      name: 'ventPuffs',
      sprite: 'puff',
      at: 0.05,
      emit: 0.22,
      count: fx.p.ventPuffs * n,
      life: [0.28, 0.52],
      from: { shape: 'line', from: [hatchX + 0.22, -0.34], to: [hatchX + 0.22, 0.34] },
      dir: 0,
      spread: 1.05,
      speed: [0.85 * speed, 1.9 * speed],
      drag: 3.4,
      gravity: -0.65,
      size: [0.16 * puffScale, 0.28 * puffScale],
      sizeOver: bump(0.24),
      rot: [0, 6.28],
      spin: calm ? [-0.3, 0.3] : [-1.1, 1.1],
      color: ['secondary', 'primary', 'accent'],
      alphaOver: fade(0.1, 0.42),
      glow: 0.22,
    });
  }

  // 6. Hot ejection thruster and chaff sparks kicked out of the launch bay, falling under gravity.
  if (fx.p.sparkCount >= 1) {
    const vScale = Math.pow(speed, 0.52);
    fx.sprites({
      name: 'ejectSparks',
      sprite: 'spark',
      at: 0.07,
      emit: 0.28,
      count: fx.p.sparkCount * n,
      life: [0.3, 0.58],
      from: { shape: 'line', from: [hatchX + 0.2, -0.28], to: [hatchX + 0.2, 0.28] },
      dir: 0.08,
      spread: 1.05 * clamp(spread, 0.6, 1.4),
      speed: [2.4 * vScale, 5.0 * vScale],
      drag: 1.9,
      gravity: 5.5,
      size: [0.06, 0.11],
      aspect: [2.0, 3.8],
      rot: 'velocity',
      sizeOver: keys([0, 0.5], [0.15, 1], [0.76, 0.65], [1, 0]),
      color: ['accent', 'primary', 'secondary'],
      alphaOver: fall(0.5),
      glow: 0.85,
    });
  }

  // 7. Crisp shimmering decoy chaff motes drifting softly off the unfolding drone wings.
  fx.sprites({
    name: 'chaffMotes',
    sprite: 'mote',
    at: 0.32,
    emit: 0.36,
    count: (6 + count * 2) * n,
    life: [0.38, 0.64],
    from: { shape: 'box', w: 1.3 * Math.pow(speed, 0.5), h: 1.3 * spread, at: [hatchX + 1.5 * Math.pow(speed, 0.5), 0] },
    dir: 0,
    spread: 1.6,
    speed: [0.3, 0.95],
    drag: 2.3,
    gravity: 1.5,
    wobble: calm ? undefined : { amp: 0.1, freq: 2.5 },
    size: [0.055, 0.098],
    sizeOver: bump(0.28),
    color: ['primary', 'accent', 'secondary'],
    alphaOver: fade(0.14, 0.38),
    glow: 0.65,
  });

  // 8. Bay launch flash light, subtle mechanical kick and sci-fi launch sounds.
  fx.light({
    name: 'light',
    pos: [hatchX + 0.3, 0],
    at: 0.02,
    dur: 0.85,
    color: 'accent',
    radius: 3.4 * k,
    intensity: keys([0, 0], [0.12, 1.35], [0.58, 0.72], [1, 0]),
  });
  if (!calm) {
    fx.feel({ at: 0.08, shake: 0.1 });
  }
  fx.sound('whoosh', { at: 0.02, volume: 0.62, pitch: 0.92 });
  fx.sound('shoot', { at: 0.1, volume: 0.55, pitch: 1.15 + 0.14 * speed });
  fx.sound('sparkle', { at: pingAt, volume: 0.48, pitch: 1.18 });
}

export default defineEffect({
  id: 'tech.spoofed-signal-decoys',
  title: 'Spoofed signal decoys',
  category: 'tech',
  source: 'spoofed-signal-decoys/pellomar-lure-drone-eject',
  use: 'An armoured carrier hatch swings open and ejects a row of tumbling lure drones trailing thin streaks of light; once clear they unfold into bright wing outlines and broadcast decoy radar pings before drifting apart. Point along +x.',
  find: {
    en: ['spoofed signal', 'decoy', 'lure drone', 'countermeasure', 'carrier hatch', 'chaff', 'wing outline', 'sci-fi decoy', 'radar spoof'],
    zh: ['诱饵无人机', '信号欺骗', '干扰诱饵', '舱门弹射', '全息翼廓', '雷达干扰', '科幻诱饵'],
  },
  events: ['projectile.fire', 'hit.miss'],
  timing: 'once',
  duration: 1.4,
  extent: 2.4,
  extentMax: 4.5,
  elemental: true,
  params: {
    droneCount: {
      default: 4,
      min: 2,
      max: 5,
      about: 'How many lure drones tumble out of the carrier hatch in a row (rounded to a whole number).',
    },
    ejectSpeed: {
      default: 1.0,
      min: 0.5,
      max: 1.75,
      about: 'How fast and far the drones launch out from the carrier hatch before unfolding and drifting apart.',
    },
    tailGlow: {
      default: 1.0,
      min: 0.35,
      max: 1.9,
      about: 'Width, length and luminance of the trailing light streaks behind each ejected lure drone.',
    },
    wingSpan: {
      default: 1.0,
      min: 0.55,
      max: 1.7,
      about: 'Size of the bright unfolded holographic wing outlines once the drones clear the hatch.',
    },
    fanSpread: {
      default: 1.0,
      min: 0.4,
      max: 1.75,
      about: 'How widely the row of drones fans and drifts apart across the dark after launch.',
    },
    pingRadius: {
      default: 1.0,
      min: 0.45,
      max: 1.7,
      about: 'Reach of the directional decoy radar arcs sweeping outward as the drone wings unfold.',
    },
    sparkCount: {
      default: 18,
      min: 0,
      max: 42,
      about: 'How many hot thruster and chaff sparks scatter from the hatch ejection; 0 for none.',
    },
    ventPuffs: {
      default: 12,
      min: 0,
      max: 28,
      about: 'How many pressurised bay gas puffs vent from the opening carrier hatch; 0 for none.',
    },
  },
  variants: {
    amberLure: {
      about: 'Signature warm amber decoy launch: slate-grey carrier hatch releasing glowing gold-amber lure drones and bright trailing streaks.',
      colors: ['#ffb338', '#687482', '#ffe985', '#fff8d6'],
      params: { droneCount: 4, tailGlow: 1.35, wingSpan: 1.15 },
    },
    ghostSwarm: {
      about: 'A wide cyan-violet holographic swarm: five fast drones fanning wide with broad unfolded wings and wide radar ping arcs.',
      colors: ['#4cf2ff', '#5d47b8', '#b8fff9', '#ffffff'],
      params: { droneCount: 5, ejectSpeed: 1.45, fanSpread: 1.55, wingSpan: 1.4, pingRadius: 1.45, sparkCount: 30 },
    },
    stealthDrop: {
      about: 'A quiet, cold-ejected stealth release: two slow crimson-slate decoys drifting out with razor-thin streaks and no bay sparks or gas.',
      colors: ['#ff4d6d', '#4c5266', '#ff9eb5', '#ffe6ec'],
      speed: 0.82,
      params: { droneCount: 2, ejectSpeed: 0.65, tailGlow: 0.45, sparkCount: 0, ventPuffs: 0 },
      parts: { ejectSparks: { off: true }, ventPuffs: { off: true } },
    },
    flareSalvo: {
      about: 'A bright emerald-gold countermeasure salvo: five drones with dense sparks, thick blazing trails and heavy bay venting.',
      colors: ['#5eff9e', '#3a6e63', '#fff06b', '#ffffff'],
      params: { droneCount: 5, ejectSpeed: 1.3, tailGlow: 1.75, sparkCount: 38, ventPuffs: 24 },
      shake: 1.6,
    },
  },
  build(fx) {
    eject(fx, false);
  },
  reduced(fx) {
    eject(fx, true);
  },
});
