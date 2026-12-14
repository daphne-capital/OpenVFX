import { clamp01, defineEffect, ease, fade, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { omenShadow, thrownStone } from '../../shapes/omen-shadow.ts';

type Params = 'arc' | 'flight' | 'reach' | 'size' | 'trail' | 'ripple' | 'motes' | 'omen';

// Holds max flight (1.35 s) + sink/ripple/shrink ending (0.42 s) cleanly inside 1.85 s with a 12-fps safety margin.
const DURATION = 1.85;

/** Shared builder for the normal and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const arc = fx.p.arc;
  const flight = fx.p.flight;
  const reach = fx.p.reach;
  const size = fx.p.size;
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const seed = fx.rand.next();

  // With a target the throw goes from the origin to the target; without one it spans `reach` centred on x = 0.
  const startX = fx.target ? 0 : -reach * 0.5;
  const startY = 0.12;
  const landX = fx.target ? fx.target[0] : reach * 0.5;
  const landY = fx.target ? fx.target[1] : 0;

  // Parabolic arc from throw point to the waiting shadow at [landX, landY].
  const arcPos = (t01: number): Vec2 => {
    const f = clamp01(t01);
    const x = lerp(startX, landX, f);
    const y = lerp(startY, landY, f) + 4 * arc * f * (1 - f);
    return [x, y];
  };

  // Sink, single floor ripple, and shadow shrink windows after arrival at `flight`.
  const sinkDur = 0.16;
  const endRemain = Math.max(0.38, Math.min(0.56, DURATION - 0.08 - flight));
  const shadowDur = flight + endRemain;
  const uLand = flight / shadowDur;
  const uSinkEnd = Math.min(0.95, (flight + sinkDur) / shadowDur);

  // ---- 1. The waiting floor shadow: appears at once at the landing spot, never moves under the flying object,
  // ripples subtly as the object sinks into it, then shrinks smoothly away to nothing.
  const shadowQuad = size * 2.55;
  const shadowRadius = (u: number): number => {
    const uOpen = 0.05 / shadowDur;
    if (u < uOpen) return 0.55 * ease.outCubic(u / uOpen);
    if (u < uLand) {
      // Unmoving omen waiting on the floor, tightening almost imperceptibly in the final beat before arrival.
      const waitT = (u - uOpen) / Math.max(1e-4, uLand - uOpen);
      return 0.55 * (1 - 0.03 * ease.in(waitT));
    }
    const postT = clamp01((u - uLand) / Math.max(1e-4, 1 - uLand));
    // Swells slightly as it drinks the stone, then shrinks cleanly to zero (bounded strictly inside quad).
    if (postT < 0.24) return 0.55 * (0.97 + 0.14 * ease.out(postT / 0.24));
    return 0.55 * 1.11 * (1 - ease.inOut((postT - 0.24) / 0.76));
  };
  const shadowSink = (u: number): number => {
    if (u <= uLand || u >= uSinkEnd + 0.14) return 0;
    const t = clamp01((u - uLand) / Math.max(0.05, uSinkEnd + 0.14 - uLand));
    return Math.sin(t * Math.PI);
  };
  fx.shape(omenShadow, {
    name: 'shadow',
    space: 'ground',
    at: 0,
    dur: shadowDur,
    pos: [landX, landY],
    size: shadowQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: flat ? 1 : (u: number): number => (u < 0.03 ? ease.out(u / 0.03) : u > 0.88 ? 1 - ease.in((u - 0.88) / 0.12) : 1),
    glow: flat ? 0 : 0.48,
    p: {
      radius: shadowRadius,
      omen: fx.p.omen,
      sink: shadowSink,
      seed,
    },
  });

  // ---- 2. Single floor ripple when the object sinks into its waiting shadow (no splash, one clean ring).
  const ripDur = Math.max(0.32, endRemain * 0.9);
  const ripQuad = size * (1.55 + 1.1 * fx.p.ripple);
  if (flat) {
    fx.shape(solidRing, {
      name: 'ripple',
      space: 'ground',
      at: flight,
      dur: ripDur,
      pos: [landX, landY],
      size: ripQuad,
      color: 'accent',
      color2: 'primary',
      glow: 0,
      p: {
        radius: ramp(0.24, 0.9, ease.outCubic),
        width: keys([0, 0.16], [0.5, 0.095], [0.9, 0], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'ripple',
      space: 'ground',
      at: flight,
      dur: ripDur,
      pos: [landX, landY],
      size: ripQuad,
      color: 'accent',
      color2: 'primary',
      alpha: keys([0, 0], [0.12, 0.95], [0.74, 0.34], [1, 0]),
      glow: 0.88,
      p: {
        radius: ramp(0.24, 0.92, ease.outCubic),
        width: ramp(0.12, 0.024, ease.out),
        bloom: 0.78,
      },
    });
  }

  // ---- 3. Faint arc trail tracing the object's parabolic path, closing cleanly into the shadow on arrival.
  if (fx.p.trail > 0) {
    const trailDur = flight + sinkDur * 0.85;
    const uArrive = flight / trailDur;
    const span = clamp01(0.28 + 0.2 * fx.p.trail);
    const trailW = size * (0.26 + 0.22 * fx.p.trail) * (calm ? 0.8 : 1);
    fx.ribbon({
      name: 'trail',
      dur: trailDur,
      segments: 24,
      path: (s) => arcPos(s),
      head: (u) => clamp01(u / uArrive),
      tail: (u) => {
        if (u <= uArrive) return Math.max(0, u / uArrive - span);
        const closeT = clamp01((u - uArrive) / Math.max(1e-4, 1 - uArrive));
        return lerp(Math.max(0, 1 - span), 1, ease.out(closeT));
      },
      width: (u) => {
        if (u <= uArrive) return trailW * (u < 0.06 ? ease.out(u / 0.06) : 1);
        const closeT = clamp01((u - uArrive) / Math.max(1e-4, 1 - uArrive));
        return trailW * (1 - ease.in(closeT));
      },
      taper: (s) => ease.out(clamp01(s)),
      color: ['secondary', 'secondary', 'primary', 'accent'],
      alpha: flat ? 1 : 0.74,
      glow: flat ? 0 : 0.72,
    });
  }

  // ---- 4. Subtle gravity-drifting motes shed softly below the flight arc (never at landing: no splash).
  if (fx.p.motes > 0) {
    const totalMotes = fx.p.motes * k * (calm ? 0.35 : 1);
    const stations = [0.16, 0.42, 0.68] as const;
    const perStation = totalMotes / stations.length;
    const dx = landX - startX;
    const dy = landY - startY;
    const mScale = 1 / Math.sqrt(fx.look.chunk);
    for (let i = 0; i < stations.length; i += 1) {
      const f = stations[i]!;
      const [mx, my] = arcPos(f);
      // Slight downward-trailing release beneath the arc so dust flecks drift cleanly away from the ribbon.
      const vyTan = dy + 4 * arc * (1 - 2 * f);
      const tanDir = Math.atan2(vyTan, dx) - 0.35;
      const startAt = Math.max(0.02, flight * f - 0.02);
      const maxLife = Math.max(0.18, Math.min(0.42, DURATION - 0.12 - startAt));
      fx.sprites({
        name: 'motes',
        sprite: 'mote',
        at: startAt,
        count: perStation,
        emit: Math.max(0.06, flight * 0.2),
        life: [Math.min(0.2, maxLife * 0.6), maxLife],
        from: { shape: 'disc', r: size * 0.35, at: [mx, my - size * 0.15] },
        dir: tanDir,
        spread: calm ? 0.55 : 1.25,
        speed: calm ? [0.25, 0.55] : [0.45, 1.05],
        gravity: 2.6,
        drag: 1.5,
        size: [0.052 * mScale, 0.088 * mScale],
        sizeOver: keys([0, 0.4], [0.18, 1], [0.75, 0.75], [1, 0]),
        alphaOver: pix ? 1 : fade(0.08, 0.35),
        color: ['accent', 'primary', 'secondary'],
        glow: flat ? 0 : 0.75,
      });
    }
  }

  // ---- 5. The thrown stone/object itself: flies the parabolic arc, then sinks silently into its shadow.
  const stoneDur = flight + sinkDur;
  const uStoneLand = flight / stoneDur;
  const spinStart = seed * TAU;
  const spinAmount = calm ? 0.6 : 2.2 * TAU * (seed < 0.5 ? 1 : -1);
  fx.shape(thrownStone, {
    name: 'stone',
    space: 'view',
    at: 0,
    dur: stoneDur,
    pos: (u) => arcPos(Math.min(1, u / uStoneLand)),
    size: size * 1.72,
    color: 'core',
    color2: 'primary',
    color3: 'secondary',
    alpha: flat ? 1 : (u: number): number => (u < 0.03 ? ease.out(u / 0.03) : 1),
    glow: flat ? 0 : 0.68,
    p: {
      radius: 0.6,
      spin: (u) => spinStart + spinAmount * Math.min(1, u / uStoneLand),
      sink: (u) => (u <= uStoneLand ? 0 : ease.inOut(clamp01((u - uStoneLand) / Math.max(1e-4, 1 - uStoneLand)))),
      seed,
    },
  });

  // ---- 6. Quiet omen light anchored at the waiting shadow, swelling softly once on arrival and fading away.
  fx.light({
    name: 'light',
    at: 0,
    dur: shadowDur,
    pos: [landX, landY + 0.22],
    color: 'accent',
    radius: size * 5.2 + 0.9,
    intensity: (u) => {
      if (u < 0.05) return 0.55 * ease.out(u / 0.05);
      if (u < uLand) return 0.55;
      const postT = clamp01((u - uLand) / Math.max(1e-4, 1 - uLand));
      return (0.55 + 0.6 * Math.sin(clamp01(postT / 0.35) * Math.PI)) * (1 - ease.inOut(postT));
    },
  });

  // Quiet throw sound at launch; total silence and zero shake on arrival as the object sinks into its shadow.
  if (!calm) {
    fx.feel({ at: 0.02, shake: 0.04 });
  }
  fx.sound('whoosh', { at: 0.02, volume: 0.45, pitch: 1.08 });
  fx.signal('hit', flight);
}

export default defineEffect({
  id: 'signature.shadow-lands-first',
  title: 'Shadow lands first',
  category: 'signature',
  use: 'A thrown stone or relic whose sharp floor shadow arrives at the landing spot the instant it is thrown; the object arcs silently into the waiting shadow, ripples once and vanishes. Play at the thrower with a target, or along +x.',
  find: {
    en: ['shadow lands first', 'omen', 'thrown stone', 'shadow projectile', 'lob', 'waiting shadow', 'uncanny throw', 'eclipse shot'],
    zh: ['影先落地', '先落之影', '预兆投影', '诡异投掷', '抛物线影子'],
  },
  events: ['projectile.fire'],
  timing: 'once',
  duration: DURATION,
  extent: 2.75,
  center: [0, 0.68],
  // At reach 5.4, size 0.62, ripple 2: landX 2.7 + ripQuad 2.33 = 5.03; at arc 3.1: apex 3.1 + 1.0 - 0.68 = 3.42.
  extentMax: 5.2,
  elemental: true,
  source: 'projectiles/stone-that-lands-first',
  params: {
    arc: {
      default: 1.75, min: 0.5, max: 3.1,
      about: 'Peak height of the thrown object\'s parabolic arc above the floor, in units.',
    },
    flight: {
      default: 1.15, min: 0.45, max: 1.35,
      about: 'Seconds the object takes to fly its arc before sinking into the waiting shadow.',
    },
    reach: {
      default: 3.3, min: 1.8, max: 5.4,
      about: 'Horizontal throw distance along +x in units when the game passes no target.',
    },
    size: {
      default: 0.4, min: 0.2, max: 0.62,
      about: 'Radius of the thrown stone and its waiting floor shadow, in units.',
    },
    trail: {
      default: 1, min: 0, max: 1.8,
      about: 'Width and length of the faint arc trail following the object; 0 for none.',
    },
    ripple: {
      default: 1, min: 0.4, max: 2,
      about: 'How wide the single floor ripple spreads when the shadow swallows the object.',
    },
    motes: {
      default: 12, min: 0, max: 32,
      about: 'Drifting wake motes shed gently along the flight arc; 0 for none.',
    },
    omen: {
      default: 1, min: 0.2, max: 1.8,
      about: 'Strength of the waiting floor shadow\'s sharp omen rim: 0.2 subtle edge, 1.8 vivid ring.',
    },
  },
  variants: {
    eclipse: {
      about: 'A heavy lunar omen: deep violet shadow with a vivid magenta edge waiting beneath a tall, slow lob.',
      colors: ['#a855f7', '#3b1578', '#ff4fd8'],
      params: { arc: 2.55, flight: 1.3, size: 0.48, omen: 1.5 },
    },
    pebble: {
      about: 'A small tossed stone: quick, low arc with a trim shadow and no drifting motes.',
      params: { size: 0.31, reach: 2.8, arc: 0.85, flight: 0.65, trail: 0.75, motes: 0 },
    },
    cursed: {
      about: 'A cursed emerald relic: eerie green omen shadow with a broad closing ripple and dense wake motes.',
      colors: ['#4dff79', '#145c32', '#d8ff66'],
      params: { size: 0.46, ripple: 1.75, motes: 28, omen: 1.4 },
    },
    meteor: {
      about: 'A lofty amber cinder: high, glowing arc with a bright trail and warm golden omen light.',
      colors: ['#ff9d2e', '#8c2808', '#ffe97a'],
      glow: 1.3,
      params: { arc: 2.95, flight: 1.25, trail: 1.65, motes: 26 },
    },
    silent: {
      about: 'Pure stark silhouette: no trail and no motes, leaving only the flying stone and its waiting shadow.',
      parts: { trail: { off: true }, motes: { off: true } },
      params: { size: 0.44, omen: 1.35 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
