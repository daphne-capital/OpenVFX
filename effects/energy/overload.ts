import { clamp01, defineEffect, ease, fade, fall, hash01, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { burst, glow, ring, screenTint } from '../../shapes/basic.ts';
import { overloadCore, warningRing } from '../../shapes/overload.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'radius' | 'warningRing' | 'heat' | 'segments' | 'arcs' | 'arcReach' | 'sparks' | 'tremble' | 'releaseRing';

// Two seconds: a whole number of drawings in both stepped themes (30 at 15 fps toon, 24 at 12 fps pixel).
const PERIOD = 2;
// Seconds the release burst takes after stop().
const RELEASE = 0.55;
// Flat themes grow open solid over OPEN, then hand straight off to the standing loop so attack never ghosts.
const OPEN = 0.16;
// Fraction of the quad half-size each shape occupies, leaving room outside for glow and pulse swell.
const CORE_R = 0.56;
const RING_R = 0.7;

/** Shared builder for normal and reduced motion (`calm` stops trembling, rotation and wild arc jumping). */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const k = Math.sqrt(fx.intensity);
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Deterministic per-play offsets so repeated plays look organic while staying seekable and seamless.
  const corePhase = fx.rand.next();
  const ringPhase = fx.rand.next();
  const tremPhaseX = fx.rand.angle();
  const tremPhaseY = fx.rand.angle();
  const flashRot = fx.rand.angle();
  const arcSeed = Math.floor(fx.rand.next() * 100000);
  const arcCount = Math.round(fx.p.arcs);
  const arcAngles = Array.from({ length: arcCount }, (_, i) => (i / Math.max(1, arcCount)) * TAU + fx.rand.range(-0.32, 0.32));

  // Live 'heat' input 0..1 from handle.set('heat', v), falling back to the standing heat parameter.
  const heatOf = (): number => clamp01(fx.input('heat', fx.p.heat));
  // Whole pulse cycles per 2 s period (1 at cool heat up to 4 at critical heat: 0.5..2 Hz, seamless and flash-safe).
  const pulseCycles = (h: number): number => (calm ? 1 : Math.max(1, Math.round(1 + 3 * h)));
  const pulseOf = (u: number, h: number): number => 0.5 - 0.5 * Math.cos(TAU * pulseCycles(h) * u);
  // Core swells from 0.62*R at heat 0 to ~1.04*R at heat 1, pulsing with internal pressure.
  const coreRad = (u: number, h: number): number => R * (0.62 + 0.36 * h + (0.04 + 0.04 * h) * pulseOf(u, h));

  // Above 0.9 heat the core trembles rapidly; integer harmonics keep u=0 and u=1 identical for a seamless loop.
  const tremblePos = (u: number): Vec2 => {
    const h = heatOf();
    if (calm || h <= 0.9 || fx.p.tremble <= 0) return [0, 0];
    const crit = (h - 0.9) / 0.1;
    const amp = R * 0.046 * fx.p.tremble * (0.4 + 0.6 * crit);
    return [
      amp * (Math.sin(TAU * 13 * u + tremPhaseX) * 0.62 + Math.cos(TAU * 19 * u + tremPhaseY) * 0.38),
      amp * (Math.cos(TAU * 11 * u + tremPhaseY) * 0.62 + Math.sin(TAU * 17 * u + tremPhaseX) * 0.38),
    ];
  };

  // ---- Core: swells, brightens, shifts toward hot core with heat, trembles above 0.9, spikes then snaps shut on stop.
  const coreClose = {
    size: keys([0, 1], [0.1, 1.18], [0.28, 0]),
    p: { tone: keys([0, 1], [0.08, 0], [0.26, 0]) },
  };
  if (flat) {
    fx.shape(overloadCore, {
      name: 'core', loop: false, dur: OPEN, pos: [0, 0],
      size: (u) => (coreRad(0, heatOf()) * (0.3 + 0.7 * ease.outBack(u))) / CORE_R,
      color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
      p: { radius: CORE_R, heat: () => heatOf(), pulse: 0, spin: 0, phase: corePhase, solid: 1, tone: 1 },
      close: coreClose,
    });
  }
  fx.shape(overloadCore, {
    name: 'core', at: flat ? OPEN : 0, pos: tremblePos,
    size: (u) => coreRad(u, heatOf()) / CORE_R,
    color: 'primary', color2: 'secondary', color3: 'core', glow: flat ? 0 : 0.9,
    p: {
      radius: CORE_R, heat: () => heatOf(), pulse: (u) => pulseOf(u, heatOf()),
      spin: calm ? 0 : 1, phase: corePhase, solid: flat ? 1 : 0, tone: 1,
    },
    close: coreClose,
  });

  // ---- Warning ring: segmented hazard collar pulsing faster as heat climbs; 0 leaves it out.
  if (fx.p.warningRing > 0) {
    const segs = Math.round(fx.p.segments);
    const ringBase = R * fx.p.warningRing;
    const ringQuad = (u: number): number => {
      const h = heatOf();
      return (ringBase * (1 + (0.04 + 0.06 * h) * pulseOf(u, h))) / RING_R;
    };
    // Sleeker high-tech gauge band in soft themes; thicker solid segments in flat/pixel themes.
    const baseW = flat ? 0.066 * Math.sqrt(chunk) : 0.052;
    const pulseW = flat ? 0.028 * Math.sqrt(chunk) : 0.024;
    const ringWidth = (u: number): number => baseW + pulseW * pulseOf(u, heatOf());
    const ringClose = {
      size: keys([0, 1], [0.1, 1.12], [0.28, 0]),
      p: { width: keys([0, 1], [0.09, 1.25], [0.26, 0]) },
    };
    if (flat) {
      fx.shape(warningRing, {
        name: 'warningRing', loop: false, dur: OPEN,
        size: (u) => (ringBase * (0.38 + 0.62 * ease.outBack(u))) / RING_R,
        color: 'accent', color2: 'secondary', color3: 'primary', glow: 0,
        p: { radius: RING_R, width: baseW, segments: segs, gap: 0.25, pulse: 0, turn: 0, phase: ringPhase, solid: 1 },
        close: ringClose,
      });
    }
    fx.shape(warningRing, {
      name: 'warningRing', at: flat ? OPEN : 0, size: ringQuad,
      color: 'accent', color2: 'secondary', color3: 'primary', glow: flat ? 0 : 0.82,
      p: {
        radius: RING_R, width: ringWidth, segments: segs, gap: 0.25,
        pulse: (u) => pulseOf(u, heatOf()), turn: calm ? 0 : 1, phase: ringPhase, solid: flat ? 1 : 0,
      },
      close: ringClose,
    });
  }

  // ---- Arcs: bold crackling plasma ribbons jumping around the core more frequently as heat rises.
  // Staggered across each burst window via golden-ratio slot offsets so arcs never all go silent together;
  // kept at alpha 1 and switched on/off via width so flat themes draw solid bolts with zero grey streaks.
  const arcBaseW = R * (flat ? 0.135 : 0.125) * Math.sqrt(chunk);
  for (let idx = 0; idx < arcCount; idx += 1) {
    const slotPhase = (idx * 0.6180339887 + 0.17) % 1;
    const baseAng = arcAngles[idx] ?? 0;
    const burstsOf = (h: number): number => (calm ? 1 : Math.max(1, Math.round(1 + 3 * h)));
    const arcPhase = (u: number, h: number): { bIdx: number; wu: number; duty: number } => {
      const bCount = burstsOf(h);
      const scaled = u * bCount + slotPhase;
      const bIdx = Math.floor(scaled) % bCount;
      const duty = calm ? 0.84 : 0.36 + 0.44 * h;
      return { bIdx, wu: scaled - Math.floor(scaled), duty };
    };
    fx.ribbon({
      name: 'arcs', at: flat ? OPEN : 0, segments: 10, alpha: 1, glow: flat ? 0 : 0.95,
      color: idx % 2 === 0 ? ['core', 'accent', 'primary'] : ['core', 'primary', 'secondary'],
      width: (u) => {
        const h = heatOf();
        const { wu, duty } = arcPhase(u, h);
        if (wu <= 0.04 || wu >= duty) return 0;
        const env = Math.sin((Math.PI * (wu - 0.04)) / (duty - 0.04));
        return arcBaseW * (0.65 + 0.45 * h) * env ** 0.5;
      },
      taper: (s) => 0.4 + 0.6 * Math.sin(Math.PI * s) ** 0.55,
      path: (s, u) => {
        const h = heatOf();
        const { bIdx } = arcPhase(u, h);
        const shift = (hash01(arcSeed, idx, bIdx, 11) - 0.5) * (calm ? 0.25 : 1.55);
        const span = 0.78 + 0.58 * hash01(arcSeed, idx, bIdx, 23);
        const a0 = baseAng + shift - span * 0.5;
        const a1 = baseAng + shift + span * 0.5;
        const cr = coreRad(u, h);
        const env = Math.sin(Math.PI * s);
        const arch = cr * (0.82 + (fx.p.arcReach - 0.82) * env);
        // Piecewise jagged kinks along the polyline so arcs read as sharp electric discharges.
        const segIdx = Math.min(9, Math.floor(s * 10));
        const frac = s * 10 - segIdx;
        const j0 = (hash01(arcSeed, idx * 31 + bIdx, segIdx, 41) - 0.5) * 2;
        const j1 = (hash01(arcSeed, idx * 31 + bIdx, segIdx + 1, 41) - 0.5) * 2;
        const kink = j0 + (j1 - j0) * frac;
        const jagAmp = (calm ? 0.05 : 0.22 + 0.14 * h) * cr * env;
        const jag = jagAmp * kink;
        const ang = a0 + (a1 - a0) * s + (jag / Math.max(cr, 0.2)) * 0.35;
        const rr = arch + jag;
        const [ox, oy] = tremblePos(u);
        return [ox + Math.cos(ang) * rr, oy + Math.sin(ang) * rr];
      },
      close: { size: keys([0, 1], [0.22, 0]), alpha: keys([0, 1], [0.22, 1], [0.24, 0]) },
    });
  }

  // ---- Sparks: shed visibly past the warning ring above 0.9 heat (real gravity) and thrown out on stop.
  if (fx.p.sparks > 0) {
    fx.sprites({
      name: 'sparks', sprite: 'spark', rate: fx.p.sparks * fx.intensity, life: [0.32, 0.5],
      from: { shape: 'ring', r: R * 1.02 }, speed: [3.6, 5.8], drag: 1.8, gravity: 7.5,
      size: [0.075, 0.12], aspect: [2.4, 4.0],
      sizeOver: pix ? keys([0, 0.82], [0.15, 1], [0.75, 0.72], [1, 0]) : fall(0.32),
      alphaOver: pix ? undefined : fade(0.05, 0.3),
      color: ['core', 'primary', 'secondary'], glow: flat ? 0 : 1,
      close: { size: keys([0, 1], [0.26, 0]) },
      each(p) {
        const h = heatOf();
        if (h <= 0.9) {
          p.size = 0;
          p.alpha = 0;
        } else {
          const crit = (h - 0.9) / 0.1;
          if (p.r[0] > 0.6 + 0.4 * crit) {
            p.size = 0;
            p.alpha = 0;
          }
        }
      },
    });
    fx.sprites({
      name: 'sparks', when: 'stop', at: 0.02, sprite: 'spark', count: Math.round(fx.p.sparks * 1.35) * k, emit: 0.04,
      life: [0.24, 0.42], from: { shape: 'ring', r: R * 0.78 }, speed: [4.0, 6.6], drag: 3.2, gravity: 7.5,
      size: [0.075, 0.12], aspect: [2.5, 4.4],
      sizeOver: pix ? keys([0, 0.85], [0.15, 1], [0.7, 0.68], [1, 0]) : fall(0.3),
      alphaOver: pix ? undefined : fade(0.05, 0.35),
      color: ['core', 'accent', 'secondary'], glow: flat ? 0 : 1,
    });
  }

  // ---- Opening ignition flash + release flash on stop.
  if (flat) {
    fx.shape(burst, {
      name: 'flash', loop: false, dur: 0.14,
      size: keys([0, R * 0.46 * k], [0.32, R * 0.92 * k], [0.85, 0], [1, 0]), rot: flashRot,
      color: 'accent', color2: 'core', alpha: 1, glow: 0,
      p: { radius: 0.85, spikes: 8, sharp: 2.0, inner: 0.36, jitter: 0.4 },
    });
    fx.shape(burst, {
      name: 'flash', when: 'stop', dur: 0.2,
      size: keys([0, R * 0.52 * k], [0.24, R * 1.44 * k], [0.85, 0], [1, 0]), rot: flashRot,
      color: 'accent', color2: 'core', alpha: 1, glow: 0,
      p: { radius: 0.88, spikes: 10, sharp: 2.0, inner: keys([0, 0.42], [0.3, 0.28], [1, 0.16]), jitter: 0.45 },
    });
  } else {
    fx.shape(glow, {
      name: 'flash', loop: false, dur: 0.16,
      size: ramp(R * 0.65 * k, R * 1.15 * k, ease.out),
      color: 'primary', color2: 'core', glow: 1,
      alpha: ramp(0.75, 0, ease.out), p: { radius: 0.88, power: 1.8 },
    });
    fx.shape(glow, {
      name: 'flash', when: 'stop', dur: 0.2, size: R * 1.5 * k,
      color: 'primary', color2: 'core', glow: 1,
      alpha: keys([0, 0.92], [0.22, 0.96], [1, 0]), p: { radius: 0.9, power: 1.8 },
    });
    fx.shape(burst, {
      name: 'flash', when: 'stop', dur: 0.22,
      size: ramp(R * 0.58 * k, R * 1.48 * k, ease.outExpo), rot: flashRot,
      color: 'accent', color2: 'core', glow: 1, alpha: fall(0.25, ease.out),
      p: { radius: 0.88, spikes: 10, sharp: 2.0, inner: ramp(0.42, 0.14), jitter: 0.45 },
    });
  }
  if (!calm && fx.look.backdrop !== 'light') {
    fx.post(screenTint, {
      name: 'flash', when: 'stop', dur: 0.08, flash: true, color: 'core',
      alpha: keys([0, 0.28], [0.3, 0.14], [1, 0]),
    });
  }

  const shockQuad = R * fx.p.releaseRing * 1.15 * k;
  if (flat) {
    fx.shape(solidRing, {
      name: 'shockwave', when: 'stop', dur: 0.36, size: shockQuad,
      color: 'secondary', color2: 'core', glow: 0,
      p: { radius: ramp(0.22, 0.86, ease.outCubic), width: ramp(0.2, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'shockwave', when: 'stop', dur: 0.36, size: shockQuad,
      color: 'primary', color2: 'core', glow: 1, alpha: keys([0, 0.95], [0.48, 0.82], [1, 0]),
      p: { radius: ramp(0.22, 0.84, ease.outCubic), width: ramp(0.18, 0.038, ease.out), bloom: 0.85 },
    });
  }

  // ---- Dynamic lighting, sound and camera feel.
  fx.light({
    name: 'light', color: 'primary',
    intensity: (u) => (0.55 + 0.95 * heatOf()) * (0.78 + 0.22 * pulseOf(u, heatOf())),
    radius: R * 3.8,
    close: { alpha: keys([0, 1], [0.12, 1.5], [0.34, 0]) },
  });
  fx.light({
    name: 'light', when: 'stop', dur: 0.34, color: 'core',
    intensity: ramp(2.4, 0, ease.outCubic), radius: R * 4.5,
  });

  fx.sound('charge', { loop: true, volume: 0.72, pitch: 0.85 + 0.45 * fx.p.heat });
  fx.sound('explosion', { when: 'stop', volume: 0.85, pitch: 1.15 });
  fx.sound('zap', { when: 'stop', at: 0.02, volume: 0.58 });
  if (!calm) {
    fx.feel({ shake: 0.06, zoom: 0.015 });
    fx.feel({ when: 'stop', shake: 0.28, zoom: 0.04, hitstop: 40 });
  }
}

export default defineEffect({
  id: 'energy.overload',
  title: 'Overload',
  category: 'energy',
  use: 'A weapon core or reactor is pushed past its safe limit; drive the live heat input from 0 to 1 and call stop() when it discharges.',
  find: {
    en: ['overload', 'overheat', 'reactor meltdown', 'critical core', 'danger meter', 'weapon overheat', 'unstable core', 'energy surge'],
    zh: ['过载', '过热', '反应堆熔毁', '临界核心', '危险警示', '武器过热', '能量过载'],
  },
  events: [],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.1,
  extent: 2.9,
  // At radius 2.0 with warningRing 2.0 or releaseRing 2.6, the outer quad reaches ~6.1 units.
  extentMax: 6.2,
  elemental: true,
  params: {
    radius: { default: 1, min: 0.5, max: 2, about: 'Base radius of the overloading core in units; 1 suits a character or weapon core.' },
    warningRing: { default: 1.55, min: 1.25, max: 2.05, about: 'Radius of the pulsing warning ring as a multiple of the core radius; 1.25 hugs the core, 2.05 leaves wide room.' },
    heat: { default: 0.94, min: 0.05, max: 1, about: 'Standing heat level from 0 to 1 when the game does not drive the live heat input; above 0.9 the core trembles and sheds sparks.' },
    segments: { default: 6, min: 3, max: 12, about: 'Number of hazard segments around the warning ring; rounded to a whole number.' },
    arcs: { default: 4, min: 0, max: 6, about: 'Crackling energy arcs jumping around the core; 0 for none. Rounded to a whole number.' },
    arcReach: { default: 1.48, min: 1.05, max: 1.95, about: 'How far jumping arcs bow outward from the core, as a multiple of the core radius.' },
    sparks: { default: 22, min: 0, max: 40, about: 'Critical sparks shed per second above 0.9 heat and thrown out on release; 0 for none.' },
    tremble: { default: 1, min: 0, max: 2.2, about: 'How strongly the core trembles above 0.9 heat; 0 holds the core steady.' },
    releaseRing: { default: 2.1, min: 1.3, max: 2.6, about: 'Reach of the shockwave ring when the overload releases on stop, as a multiple of the core radius.' },
  },
  variants: {
    meltdown: {
      about: 'A runaway reactor meltdown: white-hot red-orange core, dense twelve-segment hazard ring, violent trembling and heavy sparks.',
      colors: ['#ff3b1f', '#8f0a00', '#ffe04a'],
      params: { heat: 1, segments: 12, arcs: 6, sparks: 32, tremble: 2 },
      shake: 1.8, pitch: 1.2,
    },
    plasma: {
      about: 'An overcharged plasma cell: electric cyan-violet core with long crackling arcs and a wide release shockwave.',
      colors: ['#32e8ff', '#5b1cff', '#ff52e5'],
      params: { arcReach: 1.9, arcs: 6, segments: 4, releaseRing: 2.5 },
    },
    mini: {
      about: 'A compact weapon core: half the size with four warning segments and lighter sparks, for a sidearm or turret.',
      params: { radius: 0.55, segments: 4, sparks: 8, arcs: 2 },
      volume: 0.7, shake: 0.5,
    },
    volatile: {
      about: 'An unstable toxic core with no containment ring, throwing wild jagged arcs and heavy sparks.',
      colors: ['#a8ff2e', '#1b6e00', '#fff066'],
      params: { arcs: 6, sparks: 28, tremble: 1.8 },
      parts: { warningRing: { off: true } },
    },
    dormant: {
      about: 'A low-heat warning state: a cool, slowly pulsing core with steady rings and no critical spark shower.',
      speed: 0.75,
      params: { heat: 0.25, arcs: 2, tremble: 0 },
      parts: { flash: { opacity: 0.65 } },
    },
  },
  source: 'energy-weapons/overload-swell-before-release',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
