import { defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { hourglassFrame, hourglassSand } from '../../shapes/hourglass.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'size' | 'height' | 'tipPeriod' | 'bob' | 'sandMotes' | 'sluggish' | 'frameWeight' | 'ringPulse';

const DOWN = -Math.PI / 2;
/** Two seconds: a whole number of frames in toon (30 at 15 fps) and pixel (24 at 12 fps), matching the 2 s tip. */
const PERIOD = 2;
/** Seconds the solid grow-in opening takes on flat themes before handing off to the standing loop. */
const OPEN = 0.24;
/** Seconds the ending fade/shrink takes after stop(). */
const RELEASE = 0.55;
const ROOM = 1.24;

/** Deliberately sluggish double ease-in-out curve for the lazy 180-degree hourglass flip. */
function lazyEase(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return ease.inOut(ease.inOut(c));
}

/** Solid shrink-out curve for flat themes so toon and pixel never show translucent grey ghosts or checkerboards. */
function closeIn(e: number): number {
  if (e < 0.14) return 1 + 0.06 * ease.out(e / 0.14);
  return 1.06 * (1 - ease.in(Math.min(1, (e - 0.14) / 0.6)));
}

/** Shared builder for normal and reduced-motion (`calm`) versions so both stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.size;
  const H = fx.p.height;
  const sl = fx.p.sluggish;
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Number of 180-degree flips per 2 s period (rounded to whole so every loop boundary matches seamlessly).
  const flips = calm ? 0 : Math.max(1, Math.round(PERIOD / fx.p.tipPeriod));
  const quad = S * 1.24;
  const weight = fx.p.frameWeight * (pixel ? chunk * 0.92 : Math.sqrt(chunk));

  /** Position inside the current flip sub-cycle [0..1). */
  const sub = (u: number): number => (flips > 0 ? (u * flips) % 1 : u);

  /** Hourglass rotation 0 -> PI: holds upright while sand drains (0..0.56), then tips lazily (0.56..0.96). */
  const angleAt = (u: number): number => {
    if (calm) return 0;
    const c = sub(u);
    if (c < 0.56) return 0;
    if (c > 0.96) return Math.PI;
    return Math.PI * lazyEase((c - 0.56) / 0.4);
  };

  /** Sand drain progress 0 -> 1 while upright (0..0.58), holding at 1 as the full bottom bulb rotates to the top. */
  const drainAt = (u: number): number => {
    if (calm) return 0.5 - 0.35 * Math.cos(u * TAU);
    const c = sub(u);
    if (c >= 0.58) return 1;
    return ease.inOut(c / 0.58);
  };

  /** Thin pouring stream through the waist: active while upright and draining, pauses during the lazy flip. */
  const streamAt = (u: number): number => {
    if (calm) return 0.7;
    const c = sub(u);
    if (c < 0.04) return c / 0.04;
    if (c < 0.52) return 1;
    if (c < 0.6) return 1 - (c - 0.52) / 0.08;
    return 0;
  };

  /** Lazy vertical float around [0, H] (zero at u = 0 and u = 1 so loop boundaries stay seamless). */
  const posAt = (u: number): readonly [number, number] => [0, H + (calm ? 0 : fx.p.bob * Math.sin(u * TAU))];

  // Endings on stop(): soft themes fade gently; flat themes stay solid and shrink shut cleanly.
  const closeSoft = { alpha: keys([0, 1], [0.76, 0]), size: ramp(1, 0.84, ease.in) };
  const closeBody = flat ? { size: closeIn } : closeSoft;

  const frameParams = { angle: angleAt, weight, solid: flat ? 1 : 0, bloom: soft ? 1 : 0 };
  const sandParams = { angle: angleAt, drain: drainAt, stream: streamAt, solid: flat ? 1 : 0, bloom: soft ? 1 : 0 };

  // ---- 1. Subtle sluggish aura halo behind the hourglass (soft themes only, part: 'glow')
  if (soft) {
    fx.shape(glow, {
      name: 'glow', pos: posAt, size: S * 1.48, color: 'secondary', color2: 'primary', glow: 0.85,
      alpha: (u) => 0.24 + 0.14 * (0.5 - 0.5 * Math.cos(u * TAU * Math.max(1, flips))),
      p: { power: 1.8 }, close: { alpha: keys([0, 1], [0.75, 0]) },
    });
  }

  // ---- 2. Subtle sluggish time-ripple ring drifting outward right as the hourglass settles upright (part: 'ring')
  if (fx.p.ringPulse > 0.02) {
    const rScale = 0.72 + 0.48 * fx.p.ringPulse;
    const ringQuad = S * 1.2 * rScale * ROOM;
    const ringWindow = (u: number): number => {
      const c = calm ? u : sub(u);
      return c > 0.08 && c < 0.52 ? (c - 0.08) / 0.44 : -1;
    };
    if (flat) {
      fx.shape(solidRing, {
        name: 'ring', at: OPEN, pos: posAt, size: ringQuad, color: 'accent', color2: 'core', glow: 0,
        p: {
          radius: (u) => {
            const w = ringWindow(u);
            return w < 0 ? 0.1 : (0.38 + 0.52 * ease.outCubic(w)) / ROOM;
          },
          width: (u) => {
            const w = ringWindow(u);
            if (w < 0) return 0;
            return 0.048 * Math.sqrt(chunk) * Math.min(1.3, fx.p.ringPulse) * Math.sin(w * Math.PI);
          },
        },
        close: { size: keys([0, 1], [0.35, 0]) },
      });
    } else {
      fx.shape(ring, {
        name: 'ring', at: OPEN, pos: posAt, size: ringQuad, color: 'accent', color2: 'core', glow: 0.72,
        alpha: (u) => {
          const w = ringWindow(u);
          if (w < 0) return 0;
          return Math.min(0.55, 0.3 * fx.p.ringPulse) * Math.sin(w * Math.PI);
        },
        p: {
          radius: (u) => {
            const w = ringWindow(u);
            return w < 0 ? 0.2 : (0.36 + 0.54 * ease.outCubic(w)) / ROOM;
          },
          width: (u) => {
            const w = ringWindow(u);
            return w < 0 ? 0.01 : (0.07 - 0.045 * w) / ROOM;
          },
          bloom: 0.68,
        },
        close: closeSoft,
      });
    }
  }

  // ---- 3. Opening grow-in on flat themes so the hourglass never fades in half-dithered during attack
  if (flat) {
    const grow = (u: number): number => 0.25 + 0.75 * ease.outBack(u);
    fx.shape(hourglassSand, {
      name: 'sand', loop: false, dur: OPEN, pos: [0, H], size: (u) => quad * grow(u),
      color: 'accent', color2: 'core', color3: 'secondary', glow: 0.2,
      p: { angle: 0, drain: 0, stream: 1, solid: 1, bloom: 0 }, close: closeBody,
    });
    fx.shape(hourglassFrame, {
      name: 'frame', loop: false, dur: OPEN, pos: [0, H], size: (u) => quad * grow(u),
      color: 'primary', color2: 'core', color3: 'secondary', glow: 0.2,
      p: { angle: 0, weight, solid: 1, bloom: 0 }, close: closeBody,
    });
  }

  // ---- 4. Standing hourglass: glowing sand inside + tipping frame & glass vessel (parts: 'sand', 'frame')
  fx.shape(hourglassSand, {
    name: 'sand', at: flat ? OPEN : 0, pos: posAt, size: quad,
    color: 'accent', color2: 'core', color3: 'secondary', glow: soft ? 0.78 : 0.2,
    p: sandParams, close: closeBody,
  });
  fx.shape(hourglassFrame, {
    name: 'frame', at: flat ? OPEN : 0, pos: posAt, size: quad,
    color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.65 : 0.15,
    p: frameParams, close: closeBody,
  });

  // ---- 5. Sluggish trickle of fine sand motes falling lazily through the waist and below (part: 'trickle')
  // Real positive gravity (scaled down by `sluggish`) so Styling.gravity and Styling.wind act naturally.
  // Flat themes enlarge small marks by `chunk`, so sand grains scale down there to stay delicate grains, not coins.
  // Max life 1.0 s divides PERIOD = 2.0 s cleanly so the loop is seamless.
  const moteShrink = { size: keys([0, 1], [0.4, 0]) };
  const grainScale = flat ? 0.55 : 1;
  const grav = 1.85 / sl;
  fx.sprites({
    name: 'trickle', sprite: 'mote', rate: fx.p.sandMotes * n, life: [0.58, 1],
    from: { shape: 'box', w: S * 0.12, h: S * 0.1, at: [0, H - S * 0.04] },
    dir: DOWN, spread: 0.34, speed: [0.16 / sl, 0.42 / sl], gravity: grav, drag: 1.1 * sl,
    size: [0.05 * grainScale, 0.08 * grainScale], sizeOver: keys([0, 0.2], [0.16, 1], [0.76, 0.85], [1, 0]),
    alphaOver: fade(0.1, 0.28), wobble: calm ? undefined : { amp: 0.045, freq: 1.15 },
    color: ['core', 'accent', 'accent'], glow: 0.95, close: moteShrink,
  });

  // On stop(), a last sluggish trickle of fine sand motes falls cleanly away well before the release ends.
  const stopMotes = Math.round(fx.p.sandMotes * 0.9 * k);
  if (stopMotes > 0) {
    fx.sprites({
      name: 'trickle', when: 'stop', sprite: 'mote', count: stopMotes, emit: 0.16, life: [0.22, 0.34],
      from: { shape: 'box', w: S * 0.22, h: S * 0.14, at: [0, H - S * 0.06] },
      dir: DOWN, spread: 0.48, speed: [0.45 / sl, 0.95 / sl], gravity: 2.3 / sl, drag: 1.0 * sl,
      size: [0.052 * grainScale, 0.082 * grainScale], sizeOver: keys([0, 1], [0.65, 0.9], [1, 0]), alphaOver: fade(0.05, 0.25),
      color: ['core', 'accent'], glow: 0.95,
    });
  }

  // ---- 6. Overhead point light (part: 'light')
  fx.light({
    name: 'light', pos: [0, H], color: 'primary',
    intensity: (u) => 0.42 + 0.2 * (0.5 - 0.5 * Math.cos(u * TAU * Math.max(1, flips))),
    radius: S * 3.2,
    close: { alpha: keys([0, 1], [0.78, 0]) },
  });

  // ---- Sluggish soundscape
  fx.sound('sweep', { volume: 0.35, pitch: 0.65 });
  fx.sound('charge', { loop: true, volume: 0.18, pitch: 0.58 });
  fx.sound('whoosh', { when: 'stop', volume: 0.36, pitch: 0.85 });
}

export default defineEffect({
  id: 'status.slow-icon',
  title: 'Slow icon',
  category: 'status',
  use: 'A character is slowed: float a lazily tipping hourglass with trickling sand motes above their head, and stop it when the slow wears off.',
  find: {
    en: ['slow icon', 'slowed', 'hourglass', 'slow status', 'debuff slow', 'sluggish', 'time slow', 'overhead icon'],
    zh: ['减速图标', '减速', '沙漏', '迟缓', '头顶状态', '减速状态'],
  },
  events: ['debuff.slow'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.09,
  extent: 1.3,
  // The status icon hovers above the character's origin, so framing centres on its default height.
  center: [0, 1.25],
  // At height 2.4, size 1.3 and ringPulse 1.8 together, the outer ring reaches ~3.95 units from center [0, 1.25].
  extentMax: 4.1,
  elemental: true,
  params: {
    size: { default: 0.68, min: 0.38, max: 1.3, about: 'Half-size of the floating hourglass icon in units; 0.68 reads clearly over a character.' },
    height: { default: 1.25, min: 0.4, max: 2.4, about: 'Height above the character origin where the hourglass floats, in units.' },
    tipPeriod: { default: 2, min: 0.65, max: 2, about: 'Seconds between sluggish hourglass flips: 2 flips once every 2 s, 1 every second.' },
    bob: { default: 0.08, min: 0, max: 0.28, about: 'Amplitude of the slow vertical bob in units; 0 holds the icon steady.' },
    sandMotes: { default: 10, min: 0, max: 28, about: 'Sand motes trickling lazily downward per second; 0 for none.' },
    sluggish: { default: 1, min: 0.4, max: 2, about: 'How heavily the sand motes drag downward: 0.4 falls briskly, 2 drifts syrupy slow.' },
    frameWeight: { default: 1, min: 0.55, max: 1.8, about: 'Thickness of the hourglass caps, side posts and glass rim.' },
    ringPulse: { default: 1, min: 0, max: 1.8, about: 'Size and visibility of the sluggish time-ripple ring around the hourglass; 0 hides it.' },
  },
  variants: {
    chrono: {
      about: 'A violet time-warp hourglass with bold ripples, thick glowing frame and dense floating time-dust.',
      colors: ['#a866ff', '#4b1cb8', '#f0dcff'],
      params: { frameWeight: 1.4, ringPulse: 1.6, sandMotes: 22, bob: 0.16 },
    },
    chill: {
      about: 'A frost-slowed icy cyan hourglass tipping slowly with heavy diamond frost grains and low bob.',
      colors: ['#6be8ff', '#1c63c9', '#eefcff'],
      shapes: { mote: 'diamond' },
      speed: 0.75,
      params: { sluggish: 1.8, bob: 0.04, sandMotes: 14 },
    },
    quicksand: {
      about: 'An earthy amber snare hourglass pouring thick streams of golden sand with no outer ripple ring.',
      colors: ['#e09f3e', '#7a4510', '#ffd54a'],
      parts: { ring: { off: true } },
      params: { sandMotes: 26, sluggish: 1.4, size: 0.85 },
    },
    urgent: {
      about: 'A crimson double-speed slow curse tipping every second with briskly falling red sparks.',
      colors: ['#ff4d5e', '#8c0f24', '#ffd6db'],
      pitch: 1.2,
      params: { tipPeriod: 1, sluggish: 0.5, sandMotes: 18, frameWeight: 1.25 },
    },
    compact: {
      about: 'A tiny, quiet overhead status sign with minimal motes and no glow or ring, for crowded scenes.',
      parts: { glow: { off: true }, ring: { off: true } },
      volume: 0.4,
      params: { size: 0.45, height: 1, sandMotes: 4, bob: 0.04 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
