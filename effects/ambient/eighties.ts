import { clamp01, defineEffect, ease, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { focusFrame, scanSweep, trackingStripes, trackingTear } from '../../shapes/ambient-tracking.ts';

type Param = 'tear' | 'bands' | 'stripeHeight' | 'slant' | 'swing' | 'lockTime' | 'scroll' | 'grain' | 'face';

/** One hunt for the sweet spot, from lost to locked and back to lost. 3 s is a whole number of drawings at 12 and 15 a second. */
const PERIOD = 3;
/** The time the picture takes to slip out of focus again at the end of the period. */
const DETUNE = 0.45;
/** The ending after stop(), in seconds. */
const RELEASE = 0.5;
/** The picture counts as locked below this distance from the sweet spot. */
const LOCKED = 0.04;
const EXTENT = 4;

/**
 * The tracking hunt. A knob is turned and the picture tears into slanted stripes; they shrink in number and height as
 * the hand closes on the sweet spot, overshoot, and at the sweet spot lock flat while a frame snaps onto the face at
 * the effect's place. After `lockTime` the picture slips again. The game can turn the knob itself:
 * `handle.set('knob', n)` sets the distance from the sweet spot live, 0 locked and 1 lost. `calm` is the reduced-motion
 * version: the same hunt as slow, gentle tearing with the stripes standing still and no sweep.
 */
function hunt(fx: Fx<Param>, calm: boolean): void {
  const { lockTime } = fx.p;
  const bands = Math.round(fx.p.bands);
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const lockAt = PERIOD - DETUNE - lockTime;
  /** Distance from the sweet spot over the period, 0 to 1, with the game's own knob in its place when it sets one. */
  const auto = (u: number): number => {
    const t = u * PERIOD;
    if (t >= lockAt + lockTime) return ease.in((t - lockAt - lockTime) / DETUNE);
    if (t >= lockAt) return 0;
    const s = t / lockAt;
    return (1 - s) ** 1.2 * (0.6 + 0.4 * Math.cos(s * 4.5 * Math.PI));
  };
  const knobbed = (): boolean => fx.input('knob', -1) >= 0;
  const away = (u: number): number => clamp01(knobbed() ? fx.input('knob', 0) : auto(u)) * fx.p.swing;
  const locked = (u: number): boolean => (knobbed() ? fx.input('knob', 1) : auto(u)) <= LOCKED;
  const scroll = calm ? 0 : fx.p.scroll;
  // The static changes twice a second, and not at all in the calm version: no strobing.
  const shared = { bands, height: fx.p.stripeHeight, slant: fx.p.slant, scroll, rate: calm ? 0 : 2 };

  // ---- the tear: the picture itself is pulled sideways in stripes, wherever the game hands its picture over, and a
  // bright line is drawn along the foot of each torn band so a host with no picture to bend still shows the tear.
  fx.post(trackingTear, {
    name: 'tear',
    fallback: 'none',
    p: { ...shared, d: away, tear: fx.p.tear * (calm ? 0.35 : 1) },
  });
  fx.post(trackingStripes, {
    name: 'tear', color: 'primary', color2: 'accent', color3: 'secondary',
    p: { ...shared, d: away, grain: 0, cell: 60 / chunk, lines: 1 },
    close: { alpha: (e) => 1 - ease.in(e), p: { d: (e) => 1 - ease.in(e) } },
  });

  // ---- the static: coloured speckle in the torn bands, slanted as the tear is. Not in the calm version, whose
  // stripes would otherwise change over a wide patch of screen.
  if (!calm) {
    fx.post(trackingStripes, {
      name: 'static', flash: true, color: 'primary', color2: 'accent', color3: 'secondary',
      p: { ...shared, d: away, grain: fx.p.grain, cell: 60 / chunk, lines: 0 },
      close: { alpha: (e) => 1 - ease.in(e), p: { d: (e) => 1 - ease.in(e) } },
    });
  }

  // ---- the lock: a frame snaps onto the face, a little large and then in, and a bright line sweeps down the screen.
  // Flat themes have it come and go by size, solid.
  const pop = (u: number): number => {
    if (knobbed()) return 0;
    const since = u * PERIOD - lockAt;
    return since < 0 || since > 0.2 ? 0 : 1 - ease.out(since / 0.2);
  };
  fx.shape(focusFrame, {
    name: 'focus',
    size: (u) => (locked(u) ? fx.p.face * (1 + 0.4 * pop(u)) / 0.78 : 0),
    color: 'core', color2: 'accent', glow: 1,
    p: { half: 0.78, arm: 0.3, thick: 0.11 * (flat ? chunk : 1 + 0.6 * fx.look.edge) * Math.sqrt(chunk), dot: 0.05 * chunk },
    close: { size: (e) => 1 - ease.in(e) },
  });
  if (!calm) {
    fx.post(scanSweep, {
      name: 'sweep', at: lockAt, dur: 0.3, color: 'core', color2: 'accent', flash: true,
      alpha: (u) => (knobbed() ? 0 : keys([0, 1], [0.7, 1], [1, 0])(u)),
      p: { pos: ramp(1.1, -1.1, ease.in), width: 0.035 * chunk },
    });
  }
  fx.sound('sweep', { volume: 0.35 });
  fx.sound('pop', { at: lockAt, volume: 0.6 });
}

export default defineEffect({
  id: 'ambient.eighties',
  title: 'Tracking hunt',
  category: 'ambient',
  use: 'A video tape losing and finding its tracking: the whole screen tears into slanted stripes, then locks flat and a frame snaps onto the face at the effect\'s place. Place it on the focus.',
  find: {
    en: ['vhs', 'tracking', 'tape glitch', 'retro tv', 'eighties', 'static', 'analog glitch', 'crt tracking', 'screen tear'],
    zh: ['录像带', '磁带跟踪', '复古电视', '八十年代', '雪花', '画面撕裂', '模拟故障'],
  },
  events: ['ui.target'],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  extent: EXTENT,
  needs: ['scene-image'],
  params: {
    tear: { default: 0.07, min: 0.02, max: 0.12, about: 'How far the torn stripes are pulled sideways, as a share of the screen height.' },
    bands: { default: 18, min: 8, max: 40, about: 'How many rows of stripes the screen is cut into; fewer and the tears are broad, more and they are fine. Rounded to a whole number.' },
    stripeHeight: { default: 0.45, min: 0.15, max: 0.9, about: 'How much of each row is torn: low is a thin line, high a wide band.' },
    slant: { default: 0.7, min: 0, max: 1.5, about: 'How slanted the stripes lean as they are pulled; 0 pulls them straight across.' },
    swing: { default: 1, min: 0.4, max: 1, about: 'How far from the sweet spot the knob swings: low only ever roughs the picture, 1 loses it.' },
    lockTime: { default: 0.9, min: 0.3, max: 1.5, about: 'Seconds the picture stays locked and the frame stays on the face before it slips again.' },
    scroll: { default: 0.4, min: 0, max: 1.5, about: 'How fast the rows of stripes roll up the screen, in rows a second; 0 holds them still.' },
    grain: { default: 0.6, min: 0.25, max: 0.95, about: 'How dense the coloured static is in a torn band.' },
    face: { default: 1.4, min: 0.8, max: 2.4, about: 'Half-size of the frame that snaps onto the face, in units.' },
  },
  variants: {
    tapeWorn: {
      about: 'A tired old tape: broad, wild stripes that never fully settle and lock only briefly.',
      params: { bands: 10, stripeHeight: 0.7, tear: 0.11, swing: 1, lockTime: 0.4, slant: 1.2 },
    },
    fine: {
      about: 'A light, fine tracking wobble: thin quick stripes and a long steady lock.',
      params: { bands: 36, stripeHeight: 0.2, tear: 0.03, grain: 0.35, lockTime: 1.4, scroll: 1 },
    },
    neonVhs: {
      about: 'Hot pink, cyan and yellow stripes with a bright frame, like a neon video box.',
      colors: ['#ff2d95', '#19e6ff', '#ffe94d'], params: { grain: 0.8 },
    },
    still: {
      about: 'Stripes that tear but hold their place instead of rolling, with a broad frame on the face.',
      params: { scroll: 0, face: 2, stripeHeight: 0.6 },
    },
  },
  source: 'eighties/tracking-knob-hunt',
  build(fx) {
    hunt(fx, false);
  },
  reduced(fx) {
    hunt(fx, true);
  },
});
