import { bump, clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { casterWheel } from '../../shapes/ambient-trolley-bag-caster-spin.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param = 'spinRamp' | 'swivelTick' | 'wheelCount' | 'wheelSize' | 'wheelSpan' | 'trailLength' | 'dust' | 'grit';

const DURATION = 1.25;

/** Gently mutes pavement dust puffs without defeating a game's recolour. */
const dusty = (p: Particle, amt: number): void => {
  const l = 0.2126 * p.rgb[0] + 0.7152 * p.rgb[1] + 0.0722 * p.rgb[2];
  const k = 1 - 0.16 * amt;
  p.rgb[0] = (p.rgb[0] + (l - p.rgb[0]) * 0.26 * amt) * k;
  p.rgb[1] = (p.rgb[1] + (l - p.rgb[1]) * 0.26 * amt) * k;
  p.rgb[2] = (p.rgb[2] + (l - p.rgb[2]) * 0.26 * amt) * k;
};

/** Shared builder for normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Param>, calm: boolean): void {
  const spinRamp = fx.p.spinRamp;
  const swivelTick = fx.p.swivelTick;
  const count = Math.round(fx.p.wheelCount);
  const wheelSize = fx.p.wheelSize;
  const span = fx.p.wheelSpan;
  const trailLen = fx.p.trailLength;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const sizeK = Math.min(1.18, 0.84 + 0.16 * k);
  const seed = fx.rand.next();

  // Key beat: casters whip round and lock facing +x with a ratchet tick around tickAt.
  const tickAt = Math.max(0.16, 0.28 / Math.pow(spinRamp, 0.32));
  const casterHalf = 0.76 * wheelSize * sizeK;
  const rollSlide = (0.68 + 0.32 * spinRamp) * (calm ? 0.55 : 1);

  // Compute each caster's vertical slot and resting swivel angle before the handle tugs forward.
  const casterY = (idx: number): number => {
    if (count === 1) return 0;
    return ((idx / (count - 1)) * 2 - 1) * (span * 0.5);
  };
  const casterStartX = (idx: number): number => -0.22 - (idx % 2 === 1 && count > 2 ? 0.28 : 0);
  const casterPosAt = (idx: number, t: number): Vec2 => {
    const travel = ease.inOut(clamp01((t - 0.08) / (DURATION - 0.24)));
    const x = casterStartX(idx) + rollSlide * travel;
    const y = casterY(idx);
    return [x, y];
  };

  // ---- 1. Swivel spiral arcs (0..tickAt+0.04, tracing each trailing wheel's actual flip into -x trail alignment)
  const swivelDur = tickAt + 0.04;
  for (let i = 0; i < count; i += 1) {
    const startAng = (i % 2 === 0 ? 1 : -1) * (1.75 + 0.45 * ((seed * 3.7 + i * 0.61) % 1));
    const cy = casterY(i);
    const sx = casterStartX(i);
    const arcR = casterHalf * (0.58 + 0.16 * swivelTick);
    fx.ribbon({
      name: 'swivelArcs', at: 0, dur: swivelDur, segments: 16,
      path: (s, u): Vec2 => {
        // Wheel trails behind kingpin at angle PI when facing +x, so spiral swings from PI + startAng into PI.
        const ang = Math.PI + lerp(startAng, 0, s);
        const r = arcR * (1.18 - 0.28 * s);
        const cx = sx + rollSlide * 0.08 * u;
        return [cx + Math.cos(ang) * r, cy + Math.sin(ang) * r];
      },
      head: (u) => ease.outCubic(clamp01(u / 0.72)),
      tail: (u) => ease.in(clamp01((u - 0.25) / 0.75)),
      width: (u) => {
        const w = (flat ? 0.13 : 0.105) * wheelSize * (0.7 + 0.3 * swivelTick) * (1 - ease.in(clamp01((u - 0.65) / 0.35)));
        return flat && w < 0.032 ? 0 : w;
      },
      taper: (s) => 0.35 + 0.65 * Math.sin(s * Math.PI),
      color: ['core', 'accent', 'primary'],
      alpha: flat ? 1 : keys([0, 0.95], [0.7, 0.9], [1, 0]),
      glow: 0.85,
    });
  }

  // ---- 2. Rippled pavement tread streaks streaming behind each rolling caster (starts after swivelArcs ends)
  const treadStart = swivelDur + 0.02;
  const treadDur = Math.max(0.45, DURATION - 0.14 - treadStart);
  for (let i = 0; i < count; i += 1) {
    fx.ribbon({
      name: 'treadTrails', at: treadStart, dur: treadDur, segments: 18,
      path: (s, u): Vec2 => {
        const t = treadStart + u * treadDur;
        const pos = casterPosAt(i, t);
        const backLen = trailLen * ease.outCubic(clamp01(u / 0.35));
        const x = pos[0] - casterHalf * 0.42 - backLen * (1 - s);
        const ripple = calm ? 0 : 0.036 * wheelSize * Math.sin(s * 16 - u * 26 * spinRamp + i * 1.9) * (1 - s);
        return [x, pos[1] + ripple];
      },
      head: (u) => clamp01(u / 0.12),
      tail: (u) => ease.in(clamp01((u - 0.56) / 0.44)),
      width: (u) => {
        const w = (flat ? 0.14 : 0.115) * wheelSize * (1 - ease.in(clamp01((u - 0.72) / 0.28)));
        return flat && w < 0.034 ? 0 : w;
      },
      taper: (s) => 0.25 + 0.75 * s,
      color: ['secondary', 'primary', 'core'],
      alpha: flat ? 1 : keys([0, 0.9], [0.72, 0.85], [1, 0]),
      glow: 0.68,
    });
  }

  // ---- 3. Ratchet tick rings popping when the casters snap into travel alignment (up to 2 outer pivot rings)
  const tickRingIdxs = count === 1 ? [0] : [0, count - 1];
  for (const idx of tickRingIdxs) {
    const tickPos = casterPosAt(idx, tickAt);
    const rSize = casterHalf * (0.78 + 0.36 * swivelTick);
    if (flat) {
      fx.shape(solidRing, {
        name: 'ratchetTicks', at: tickAt, dur: 0.24, pos: [tickPos[0] + casterHalf * 0.2, tickPos[1]], size: rSize,
        color: 'accent', color2: 'core', glow: 0,
        p: { radius: ramp(0.22, 0.9, ease.outCubic), width: ramp(0.18, 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'ratchetTicks', at: tickAt, dur: 0.26, pos: [tickPos[0] + casterHalf * 0.2, tickPos[1]], size: rSize,
        color: 'accent', color2: 'core', glow: 0.9,
        alpha: calm ? keys([0, 0], [0.22, 0.58], [1, 0]) : fall(0.22, ease.out),
        p: { radius: ramp(0.2, 0.92, ease.outCubic), width: ramp(0.16, 0.03, ease.out) },
      });
    }
  }

  // ---- 4. Hero swivel caster wheels (`casterWheel`) flipping into +x and spinning up
  const wheelDur = DURATION - 0.15;
  for (let i = 0; i < count; i += 1) {
    const startAng = (i % 2 === 0 ? 1 : -1) * (1.75 + 0.45 * ((seed * 3.7 + i * 0.61) % 1));
    const wheelPhase = seed * TAU + i * 1.13;
    fx.shape(casterWheel, {
      name: 'casters', at: 0, dur: wheelDur,
      pos: (u) => casterPosAt(i, u * wheelDur),
      size: (u) => {
        const pop = calm ? ease.outCubic(clamp01(u / 0.12)) : ease.outBack(clamp01(u / 0.12));
        const close = 1 - ease.in(clamp01((u - 0.76) / 0.24));
        const s = casterHalf * (0.45 + 0.55 * pop) * close;
        return flat && s < 0.22 ? 0 : s;
      },
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.35,
      alpha: flat ? 1 : keys([0, 0.96], [0.74, 0.94], [1, 0]),
      p: {
        swivel: (u) => {
          const t = u * wheelDur;
          const flip = clamp01(t / tickAt);
          const settle = calm ? ease.inOut(flip) : ease.inOut(flip) * 0.85 + ease.outBack(flip) * 0.15;
          return startAng * (1 - settle);
        },
        spin: (u) => {
          // Starts at rest, then ramps smoothly up into fast rolling rotation.
          const turns = calm ? 1.2 : 3.2 * spinRamp;
          return wheelPhase - turns * TAU * ease.in(u);
        },
        tickFlash: (u) => {
          const t = u * wheelDur;
          const dt = Math.abs(t - tickAt);
          return swivelTick * Math.exp(-Math.pow(dt / 0.08, 2));
        },
      },
    });
  }

  // ---- 5. Pavement dust puffs kicked backward behind the spinning treads (real buoyancy gravity)
  if (fx.p.dust >= 1) {
    const puffScale = 1 / Math.sqrt(fx.look.chunk);
    const dustSize = (0.13 + 0.055 * wheelSize) * puffScale;
    fx.sprites({
      name: 'pavementDust', sprite: 'puff', at: tickAt * 0.8, count: fx.p.dust * n, emit: 0.32,
      life: [0.3, 0.54],
      from: { shape: 'box', w: 0.28, h: Math.max(0.28, span * 1.05), at: [-0.62, 0] },
      dir: Math.PI, spread: 0.55,
      speed: calm ? [0.8 * spinRamp, 1.5 * spinRamp] : [1.5 * spinRamp, 3.0 * spinRamp],
      drag: 2.3, gravity: -1.4,
      size: [dustSize * 0.65, dustSize * 1.18],
      sizeOver: pix ? keys([0, 0.4], [0.22, 1], [0.74, 0.75], [1, 0]) : keys([0, 0.4], [0.26, 1.05], [0.8, 1.18], [1, 0.15]),
      rot: [0, TAU], spin: [-1.5, 1.5], wobble: { amp: 0.05, freq: 1.8 },
      color: ['secondary', 'primary'], alpha: flat ? 0.95 : 0.72,
      alphaOver: pix ? undefined : fade(0.14, 0.46), glow: 0.14,
      each: (p) => dusty(p, 0.38 + 0.3 * p.u),
    });
  }

  // ---- 6. Loose pavement grit & bearing glints kicked off the treads (real downward gravity)
  if (fx.p.grit >= 1) {
    fx.sprites({
      name: 'gritSparks', sprite: 'spark', at: tickAt, count: fx.p.grit * n, emit: 0.24,
      life: [0.22, 0.46],
      from: { shape: 'box', w: 0.28, h: Math.max(0.24, span * 1.0), at: [-0.2, 0] },
      dir: Math.PI - 0.32, spread: 0.95,
      speed: calm ? [1.2 * spinRamp, 2.4 * spinRamp] : [2.2 * spinRamp, 4.8 * spinRamp],
      drag: 2.2, gravity: 5.8,
      size: [0.05, 0.088], aspect: [2.0, 3.8],
      sizeOver: pix ? keys([0, 0.55], [0.2, 1], [0.76, 0.65], [1, 0]) : fall(0.32),
      alphaOver: pix ? undefined : fall(0.45),
      color: ['core', 'accent', 'primary'], glow: 0.9,
    });
  }

  // ---- 7. Light, signal, subtle mechanical tick feel, and audio cues
  fx.light({
    name: 'light', dur: 0.5, pos: [-0.1, 0], color: 'accent',
    intensity: keys([0, 0.5], [clamp01(tickAt / 0.5), 1.45 * Math.min(1.4, swivelTick)], [1, 0]),
    radius: 2.4 + span,
  });
  fx.signal('tick', tickAt);
  fx.feel(calm ? { at: tickAt, hitstop: 12 } : { at: tickAt, shake: 0.08 * Math.min(1.5, swivelTick) });
  fx.sound('whoosh', { at: 0.02, volume: 0.6, pitch: 1.25 });
  fx.sound('pop', { at: tickAt, volume: 0.72, pitch: 1.55 });
}

export default defineEffect({
  id: 'ambient.trolley-bag-caster-spin',
  title: 'Trolley Bag Caster Spin',
  category: 'ambient',
  source: 'trolley-bag-caster-spin/trolley-bag-caster-spin-up',
  use: 'Swivel casters under a rolling bag whip round into the direction of travel (+x) with a soft ratchet tick and accelerate from rest; place at the bag base.',
  find: {
    en: ['caster spin', 'trolley bag', 'suitcase wheels', 'swivel wheel', 'luggage caster', 'ratchet tick', 'wheel spin up', 'rolling bag'],
    zh: ['行李箱滚轮', '万向轮旋转', '拉杆箱滑轮', '滚轮加速', '棘轮轻响', '推车脚轮'],
  },
  events: ['footstep', 'dash'],
  timing: 'once',
  duration: DURATION,
  extent: 2.05,
  center: [-0.25, 0],
  // At wheelSize 1.55, wheelSpan 1.55, trailLength 2.3, spinRamp 2 and swivelTick 1.85 the trails, casters and grit reach ~3.3 units from center.
  extentMax: 3.8,
  elemental: true,
  params: {
    spinRamp: {
      default: 1, min: 0.45, max: 2,
      about: 'How fast the swivel casters accelerate from rest, pull forward along +x and spin up their spokes.',
    },
    swivelTick: {
      default: 1, min: 0.35, max: 1.85,
      about: 'Strength and radius of the curved swivel-flip spiral, ratchet tick ring and hub lock glint.',
    },
    wheelCount: {
      default: 2, min: 1, max: 4,
      about: 'Number of swivel casters across the bag base (1 single dolly, 2 pair, up to 4 full trolley); rounded to a whole number.',
    },
    wheelSize: {
      default: 1, min: 0.6, max: 1.55,
      about: 'Size of each swivel caster housing, rubber tread and spinning bearing hub.',
    },
    wheelSpan: {
      default: 1.18, min: 0.55, max: 1.8,
      about: 'Vertical spread across the bag base between the outer swivel casters, in units.',
    },
    trailLength: {
      default: 1.35, min: 0.6, max: 2.3,
      about: 'Length of the rippled pavement tread streaks trailing behind the spinning casters, in units.',
    },
    dust: {
      default: 12, min: 0, max: 30,
      about: 'Number of small pavement dust puffs kicked up behind the rolling casters; 0 for none.',
    },
    grit: {
      default: 10, min: 0, max: 26,
      about: 'Number of loose pavement grit chips and bearing glints kicked off the treads; 0 for none.',
    },
  },
  variants: {
    concourseDash: {
      about: 'A brisk terminal sprint: four sleek cobalt-cyan casters accelerating hard with long tread streaks and no dust.',
      colors: ['#33b5ff', '#1b47b8', '#a8f9ff', '#ffffff'],
      speed: 1.25,
      params: { wheelCount: 4, spinRamp: 1.65, trailLength: 1.9, dust: 0, grit: 18 },
      parts: { pavementDust: { off: true } },
    },
    cobbleRattle: {
      about: 'A rough cobblestone haul: heavy amber-bronze caster pair with bold ratchet ticks, dense dust and lively grit spray.',
      colors: ['#ff9f2e', '#8c3b14', '#ffe875', '#fff8e6'],
      shake: 1.6,
      params: { wheelSize: 1.35, swivelTick: 1.55, dust: 26, grit: 24 },
    },
    lobbyGlide: {
      about: 'A quiet marble hotel-lobby glide: smooth emerald-jade casters with a gentle slow ramp, wide span and no grit.',
      colors: ['#38d996', '#0e6b58', '#d9ff70', '#f5fffa'],
      speed: 0.8,
      params: { spinRamp: 0.65, swivelTick: 0.6, wheelSpan: 1.2, grit: 0, dust: 6 },
      parts: { gritSparks: { off: true } },
    },
    singleDolly: {
      about: 'A compact hand-truck single heavy caster in crimson and gold: one oversized wheel snapping briskly into line.',
      colors: ['#ff4769', '#8a143c', '#ffd447', '#fff2f5'],
      params: { wheelCount: 1, wheelSize: 1.45, spinRamp: 1.35, swivelTick: 1.4, trailLength: 1.7 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
