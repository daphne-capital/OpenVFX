import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { bombBeacon, bombCasing } from '../../shapes/time-bomb.ts';

type Param = 'fuseTime' | 'blastSize' | 'bombSize' | 'blinkRate' | 'ringReach' | 'fuseSparks' | 'debris';

// Holds the longest fuseTime (2.65 s) plus the compact detonation (0.62 s) with a clean empty margin at the end.
const DURATION = 3.32;
// Rings use a quad slightly larger than their peak radius so soft-theme bloom never clips on the quad border.
const RING_ROOM = 1.22;

/**
 * Deterministic quickening blink timestamps inside [0, blinkEnd].
 * Starts slow and accelerates, while strictly capping cadence below 3 blinks/sec (minimum gap 0.35 s).
 */
function scheduleBlinks(blinkEnd: number, rate: number, calm: boolean): number[] {
  const times: number[] = [];
  if (calm) {
    const step = Math.max(0.75, 0.84 / rate);
    for (let t = 0.06; t < blinkEnd - 0.18 && times.length < 4; t += step) times.push(t);
    return times;
  }
  const minGap = Math.max(0.35, 0.36 / rate);
  const maxGap = Math.max(minGap + 0.14, 0.68 / rate);
  let t = 0.04;
  while (t < blinkEnd - 0.14 && times.length < 9) {
    times.push(t);
    const p = Math.min(1, t / Math.max(0.35, blinkEnd));
    const gap = maxGap + (minGap - maxGap) * ease.out(p);
    t += gap;
  }
  return times;
}

/** 0..1 blink envelope for any age `t` during [0, blinkEnd], leaving a crisp off beat between blinks. */
function blinkPulseAt(t: number, blinks: readonly number[], blinkEnd: number, calm: boolean): number {
  let best = 0;
  for (let i = 0; i < blinks.length; i += 1) {
    const t0 = blinks[i] ?? 0;
    const next = blinks[i + 1] ?? blinkEnd;
    const gap = Math.max(0.22, next - t0);
    const onDur = calm ? Math.min(0.46, gap * 0.64) : Math.min(0.24, gap * 0.56);
    if (t >= t0 && t <= t0 + onDur) {
      const b = (t - t0) / onDur;
      const v = calm ? bump(0.45)(b) : keys([0, 0.35], [0.16, 1], [0.70, 0.94], [1, 0])(b);
      if (v > best) best = v;
    }
  }
  return best;
}

/** Shared builder for full and reduced-motion (`calm`) plays. */
function make(fx: Fx<Param>, calm: boolean): void {
  const fuse = fx.p.fuseTime;
  const swellDur = Math.min(0.3, fuse * 0.24);
  const blinkEnd = Math.max(0.35, fuse - swellDur);
  const blastDur = Math.min(0.72, fx.duration - fuse - 0.03);

  const k = Math.sqrt(fx.intensity);
  const R = fx.p.blastSize * k;
  const B = fx.p.bombSize * Math.sqrt(0.5 + 0.5 * fx.intensity);
  const ringR = fx.p.ringReach * k;
  const n = fx.intensity;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const P = R / Math.sqrt(fx.look.chunk);

  const blinks = scheduleBlinks(blinkEnd, fx.p.blinkRate, calm);

  // Short curved fuse cord rising out of the bomb collar to the sizzling spark tip.
  const collarTop: Vec2 = [0.02 * B, 0.58 * B];
  const fuseMid: Vec2 = [0.22 * B, 0.90 * B];
  const fuseTip: Vec2 = [0.48 * B, 0.74 * B];

  // ---- 1. Ground warning rings sent out on each blink.
  const warnRingW = flat ? 0.16 : 0.125;
  for (let i = 0; i < blinks.length; i += 1) {
    const t0 = blinks[i] ?? 0;
    const progress = blinks.length > 1 ? i / (blinks.length - 1) : 1;
    const dur = Math.min(0.46, Math.max(0.24, fuse - t0));
    const reach = ringR * (0.74 + 0.26 * progress);
    if (flat) {
      fx.shape(solidRing, {
        name: 'warningRings', space: 'ground', at: t0, dur, size: reach * RING_ROOM,
        color: 'bad', color2: 'accent', glow: 0, alpha: 1,
        p: {
          radius: ramp((B * 0.58) / (reach * RING_ROOM), 0.98 / RING_ROOM, ease.outCubic),
          width: keys([0, (warnRingW * 1.08) / RING_ROOM], [0.68, (warnRingW * 0.68) / RING_ROOM], [0.92, (warnRingW * 0.28) / RING_ROOM], [1, 0]),
        },
      });
    } else {
      fx.shape(ring, {
        name: 'warningRings', space: 'ground', at: t0, dur, size: reach * RING_ROOM,
        color: 'bad', color2: 'accent', glow: 0.9, alpha: keys([0, 0.9], [0.48, 0.68], [1, 0]),
        p: {
          radius: ramp((B * 0.58) / (reach * RING_ROOM), 0.95 / RING_ROOM, ease.outCubic),
          width: ramp(warnRingW / RING_ROOM, 0.02 / RING_ROOM, ease.out),
          bloom: 0.78,
        },
      });
    }
    fx.sound('pop', { at: t0, pitch: 1.0 + 0.65 * progress, volume: 0.34 + 0.22 * progress });
  }

  // ---- 2. Bomb casing: sits at origin during countdown, heating and swelling subtly in the final 0.3 s.
  const heatAt = (u: number): number => {
    const t = u * fuse;
    if (t >= blinkEnd) return 0.35 + 0.65 * ease.in((t - blinkEnd) / swellDur);
    return 0.25 * blinkPulseAt(t, blinks, blinkEnd, calm);
  };
  const swellAt = (u: number): number => {
    const t = u * fuse;
    if (t < blinkEnd) return 0.08 * blinkPulseAt(t, blinks, blinkEnd, calm);
    const s = (t - blinkEnd) / swellDur;
    const tremor = calm ? 0 : 0.12 * Math.sin(s * 24);
    return ease.inOut(s) + tremor;
  };
  fx.shape(bombCasing, {
    name: 'casing', at: 0, dur: fuse, size: B * 1.48,
    color: 'secondary', color2: 'accent', color3: 'primary',
    alpha: 1, glow: flat ? 0 : 0.3,
    p: { radius: 0.58, heat: heatAt, swell: swellAt, bloom: flat ? 0 : 1 },
  });

  // ---- 3. Blinking warning beacon on the bomb face: blinks in `bad` role, then swells & stays on in the last 0.3 s.
  const beaconRadius = (u: number): number => {
    const t = u * fuse;
    if (t >= blinkEnd) {
      const s = (t - blinkEnd) / swellDur;
      return 0.42 + 0.24 * ease.outCubic(s);
    }
    const p = blinkPulseAt(t, blinks, blinkEnd, calm);
    return (flat ? 0.15 : 0.16) + 0.30 * p;
  };
  const beaconHot = (u: number): number => {
    const t = u * fuse;
    if (t >= blinkEnd) return 0.55 + 0.45 * ((t - blinkEnd) / swellDur);
    return 0.08 + 0.84 * blinkPulseAt(t, blinks, blinkEnd, calm);
  };
  const beaconBezel = (u: number): number => {
    const t = u * fuse;
    if (t >= blinkEnd) return 0.065;
    const p = blinkPulseAt(t, blinks, blinkEnd, calm);
    return p > 0.25 ? 0.055 * p : 0;
  };
  fx.shape(bombBeacon, {
    name: 'beacon', at: 0, dur: fuse, size: B * 1.38,
    color: 'bad', color2: 'core', color3: 'accent',
    alpha: 1, glow: flat ? 0 : 0.9,
    p: { radius: beaconRadius, hot: beaconHot, bezel: beaconBezel, bloom: flat ? 0 : 1 },
  });

  // Soft-theme swell halo behind the beacon in the last 0.3 s.
  if (soft) {
    fx.shape(glow, {
      name: 'beacon', at: blinkEnd, dur: swellDur,
      size: ramp(B * 0.95, B * 1.85, ease.inOut),
      color: 'bad', color2: 'core', glow: 1,
      alpha: ramp(0.14, 0.78, ease.in), p: { radius: 0.95, power: 1.9 },
    });
  }

  // ---- 4. Short burning fuse cord, sizzling tip ember, and spitting sparks.
  fx.ribbon({
    name: 'fuse', at: 0, dur: fuse,
    path: (s, u) => {
      const w = 1 - s;
      const sway = calm ? 0 : 0.025 * B * Math.sin(u * 28 + s * 4) * s;
      const x = w * w * collarTop[0] + 2 * w * s * fuseMid[0] + s * s * fuseTip[0] + sway;
      const y = w * w * collarTop[1] + 2 * w * s * fuseMid[1] + s * s * fuseTip[1];
      return [x, y];
    },
    head: 1, tail: 0,
    width: (u) => B * (0.15 + (u > blinkEnd / fuse ? 0.05 * ((u - blinkEnd / fuse) / (swellDur / fuse)) : 0)),
    taper: (s) => 0.78 + 0.32 * Math.sin(s * Math.PI),
    color: ['secondary', 'primary', 'core'],
    alpha: 1, glow: flat ? 0 : 0.65, segments: 8,
  });

  if (fx.p.fuseSparks >= 0.5) {
    const sparkRate = fx.p.fuseSparks * n;
    // Bright sizzling spark ember right at the fuse tip.
    fx.sprites({
      name: 'fuse', sprite: 'flare', at: 0, dur: Math.max(0.15, fuse - 0.03),
      rate: Math.max(6, sparkRate * 0.7), life: [0.07, 0.13],
      from: { shape: 'point', at: fuseTip },
      speed: [0.05, 0.3], drag: 4,
      size: [0.09, 0.14], rot: [0, 6.28],
      sizeOver: flat ? keys([0, 0.7], [0.35, 1], [1, 0]) : bump(0.3),
      alphaOver: flat ? undefined : fade(0.1, 0.4),
      color: ['core', 'primary', 'accent'],
      glow: flat ? 0 : 1,
    });
    // Spitting sparks arcing out from the short fuse under real gravity & wind.
    fx.sprites({
      name: 'fuse', sprite: 'spark', at: 0, dur: Math.max(0.15, fuse - 0.03),
      rate: sparkRate, life: [0.20, 0.36],
      from: { shape: 'point', at: fuseTip },
      dir: 0.92, spread: calm ? 0.9 : 1.75,
      speed: calm ? [1.2, 2.2] : [2.0, 4.1],
      drag: 1.9, gravity: calm ? 3.5 : 6.8,
      size: [0.06, 0.105], aspect: [2.2, 3.8],
      sizeOver: flat ? keys([0, 0.6], [0.15, 1], [0.72, 0.85], [1, 0]) : keys([0, 0.55], [0.15, 1], [1, 0.2]),
      alphaOver: flat ? undefined : fade(0.05, 0.38),
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0 : 1,
    });
  }

  // Rising whine sound during the final 0.3 s swell.
  fx.sound('rise', { at: blinkEnd, pitch: 1.25, volume: 0.65 });

  // ---- 5. Detonation: quick, compact blast, shockwave ring, and shrapnel debris.
  fx.signal('detonate', fuse);

  // Punchy starburst at detonation (omitted in calm reduced motion).
  if (!calm) {
    fx.shape(burst, {
      name: 'blast', at: fuse, dur: Math.min(0.22, blastDur * 0.34),
      size: flat
        ? keys([0, 0.35 * R], [0.22, 1.25 * R], [0.64, 0.92 * R], [1, 0])
        : ramp(0.55 * R, 1.32 * R, ease.outExpo),
      rot: fx.rand.angle(), color: 'primary', color2: 'core',
      alpha: flat ? 1 : fall(0.38), glow: flat ? 0 : 0.95,
      p: { radius: 0.88, spikes: 9, sharp: 1.5, inner: ramp(0.45, 0.16), jitter: 0.42 },
    });
  }

  if (soft) {
    fx.shape(glow, {
      name: 'blast', at: fuse, dur: Math.min(0.40, blastDur * 0.60),
      size: ramp(0.85 * R, 1.55 * R, ease.outCubic),
      color: 'secondary', color2: 'primary',
      alpha: keys([0, 0], [calm ? 0.22 : 0.08, 0.84 * fx.look.edge], [1, 0]),
      glow: 1, p: { radius: 0.92, power: 1.65 },
    });
    if (!calm) {
      fx.shape(glow, {
        name: 'blast', at: fuse, dur: Math.min(0.14, blastDur * 0.24),
        size: ramp(0.45 * R, 0.92 * R, ease.outExpo),
        color: 'primary', color2: 'core',
        alpha: fall(0.25, ease.out), glow: 1, p: { radius: 0.92, power: 2.0 },
      });
    }
  }

  // Compact fireball puffs: hot buoyant billow cooling from core -> primary -> secondary -> dark.
  const puffLifeMax = Math.min(0.50, blastDur * 0.74);
  fx.sprites({
    name: 'blast', sprite: 'puff', at: fuse,
    count: Math.round(14 * n), emit: calm ? 0.08 : 0.035,
    life: [puffLifeMax * 0.62, puffLifeMax],
    from: { shape: 'disc', r: 0.24 * R },
    speed: calm ? [0.8 * R, 1.8 * R] : [1.3 * R, 3.0 * R],
    drag: 5.2, gravity: -1.4 * R,
    size: [0.40 * P, 0.62 * P],
    sizeOver: flat
      ? keys([0, 0.48], [0.22, 1.15], [0.74, 0.92], [1, 0])
      : ramp(0.42, 1.18, ease.outExpo),
    rot: [0, 6.28],
    color: ['core', 'primary', 'secondary', 'dark'],
    alphaOver: flat ? undefined : keys([0, 1], [0.62, 0.88], [1, 0]),
    glow: flat ? 0 : 0.9,
  });

  // Compact ground shockwave ring: primary outer + accent inner.
  const waveReach = 1.44 * R;
  const waveDur = Math.min(0.44, blastDur * 0.68);
  if (flat) {
    fx.shape(solidRing, {
      name: 'shockwave', space: 'ground', at: fuse + 0.01, dur: waveDur, size: waveReach * RING_ROOM,
      color: 'primary', color2: 'accent', glow: 0, alpha: 1,
      p: {
        radius: ramp(0.14 / RING_ROOM, 0.96 / RING_ROOM, ease.outCubic),
        width: keys([0, 0.25 / RING_ROOM], [0.65, 0.16 / RING_ROOM], [0.92, 0.06 / RING_ROOM], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'shockwave', space: 'ground', at: fuse + 0.01, dur: waveDur, size: waveReach * RING_ROOM,
      color: 'primary', color2: 'core', glow: 0.95,
      alpha: calm ? keys([0, 0], [0.2, 0.68], [1, 0]) : fall(0.26, ease.out),
      p: { radius: ramp(0.14 / RING_ROOM, 0.94 / RING_ROOM, ease.outCubic), width: ramp(0.22 / RING_ROOM, 0.022 / RING_ROOM, ease.out), bloom: 0.82 },
    });
    fx.shape(ring, {
      name: 'shockwave', space: 'ground', at: fuse + 0.04, dur: waveDur * 0.80, size: waveReach * 0.82 * RING_ROOM,
      color: 'accent', color2: 'secondary', glow: 0.88,
      alpha: calm ? keys([0, 0], [0.22, 0.58], [1, 0]) : fall(0.24, ease.out),
      p: { radius: ramp(0.12 / RING_ROOM, 0.92 / RING_ROOM, ease.outCubic), width: ramp(0.14 / RING_ROOM, 0.018 / RING_ROOM, ease.out), bloom: 0.72 },
    });
  }

  // Radial shrapnel debris sparks with real gravity & wind.
  if (fx.p.debris >= 1) {
    const debLifeMax = Math.min(0.54, blastDur * 0.80);
    fx.sprites({
      name: 'debris', sprite: 'spark', at: fuse + 0.01,
      count: fx.p.debris * n, emit: calm ? 0.06 : 0.025,
      life: [debLifeMax * 0.58, debLifeMax],
      from: { shape: 'ring', r: 0.20 * R },
      speed: calm ? [1.5 * R, 2.8 * R] : [2.7 * R, 5.2 * R],
      drag: calm ? 3.2 : 4.8, gravity: calm ? 3.2 * R : 6.2 * R,
      size: [0.065, 0.105], aspect: calm ? [1.8, 2.8] : [2.4, 4.2],
      sizeOver: flat ? keys([0, 0.85], [0.15, 1], [0.78, 0.85], [1, 0]) : fall(0.38),
      alphaOver: flat ? undefined : fall(0.48),
      color: ['core', 'accent', 'secondary'],
      glow: flat ? 0 : 1,
    });
  }

  // ---- 6. Dynamic lights: pulsing warning light, rising swell light, and detonation flash light.
  fx.light({
    name: 'light', at: 0, dur: fuse, color: 'bad', radius: 2.8 * B + 0.8,
    intensity: (u) => {
      const t = u * fuse;
      if (t >= blinkEnd) return 0.7 + 1.3 * ease.in((t - blinkEnd) / swellDur);
      return 0.15 + 1.05 * blinkPulseAt(t, blinks, blinkEnd, calm);
    },
  });
  fx.light({
    name: 'light', at: fuse, dur: Math.min(0.42, blastDur * 0.65), color: 'primary', radius: 4.5 * R,
    intensity: calm ? keys([0, 0], [0.2, 1.3], [1, 0]) : keys([0, 2.4], [0.18, 1.4], [1, 0]),
  });

  // ---- 7. Detonation feel & sound.
  fx.feel(calm ? { at: fuse, hitstop: 40 } : { at: fuse, shake: 0.42, hitstop: 45, zoom: 0.04 });
  fx.sound('explosion', { at: fuse, pitch: 1.1, volume: 0.9 });
}

export default defineEffect({
  id: 'explosion.time-bomb',
  title: 'Bomb countdown',
  category: 'explosion',
  use: 'A ticking bomb or planted charge counts down with quickening warning blinks, ground rings and fuse sparks before detonating in a compact blast; play it at the bomb.',
  find: {
    en: ['time bomb', 'bomb countdown', 'ticking bomb', 'planted charge', 'c4', 'fuse', 'blinking bomb', 'detonator', 'timed explosive'],
    zh: ['定时炸弹', '炸弹倒计时', '引信', '爆破计时', '定时爆弹', '闪烁警告'],
  },
  events: ['explode.small', 'explode.large'],
  timing: 'once',
  duration: DURATION,
  extent: 2.4,
  // With blastSize 1.9 and ringReach 2.3 together, shockwave quad reaches ~3.34 units and debris ~3.2.
  extentMax: 3.6,
  elemental: true,
  params: {
    fuseTime: { default: 2.5, min: 1.0, max: 2.65, about: 'Seconds the bomb counts down before detonating, including the final swell.' },
    blastSize: { default: 1.32, min: 0.6, max: 1.9, about: 'Size of the compact detonation fireball and shockwave ring in units.' },
    bombSize: { default: 0.58, min: 0.34, max: 0.86, about: 'Radius of the bomb casing and blinking beacon light in units.' },
    blinkRate: { default: 1, min: 0.6, max: 1.35, about: 'Pace of the quickening warning blinks, always kept below three per second.' },
    ringReach: { default: 1.55, min: 0.75, max: 2.3, about: 'Radius each warning blink ring spreads to along the ground, in units.' },
    fuseSparks: { default: 15, min: 0, max: 32, about: 'Sparks spitting from the short fuse per second during countdown; 0 for none.' },
    debris: { default: 18, min: 0, max: 36, about: 'Hot shrapnel sparks thrown out when the bomb detonates; 0 for none.' },
  },
  variants: {
    c4: {
      about: 'An electronic charge: rapid crimson-cyan pulses, wide warning rings and no burning fuse.',
      colors: ['#ff2e63', '#2e4cff', '#3cf0ff'],
      params: { blinkRate: 1.3, fuseSparks: 0, ringReach: 1.9 },
      parts: { fuse: { off: true } },
    },
    shortFuse: {
      about: 'An urgent short-fuse bomb: detonates quickly after a second with heavy sparks and a punchy blast.',
      params: { fuseTime: 1.15, fuseSparks: 28, blastSize: 1.5, debris: 28 },
    },
    plasma: {
      about: 'An unstable plasma mine: glowing violet-cyan pulses with wide ground rings and no shrapnel.',
      colors: ['#ff3fd8', '#682eff', '#3ff0ff'],
      params: { bombSize: 0.68, ringReach: 2.0, debris: 0, fuseSparks: 20 },
    },
    mini: {
      about: 'A tiny sticky bomb: compact casing, tight warning rings and a sharp little pop.',
      params: { bombSize: 0.36, blastSize: 0.7, ringReach: 0.85, fuseSparks: 8, debris: 10 },
    },
    heavy: {
      about: 'A demolition charge: oversized casing, slow ominous ticks and a huge shrapnel detonation.',
      colors: ['#ff4a1c', '#6e2816', '#ffd23f'],
      params: { bombSize: 0.82, blastSize: 1.85, blinkRate: 0.7, debris: 34 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
