import { clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle, Rgb, Role } from '../../core/index.ts';
import { poisonHaze, poisonPulse } from '../../shapes/poison.ts';

type Params =
  | 'bubbleRate'
  | 'hazeStrength'
  | 'bubbleSize'
  | 'rise'
  | 'radius'
  | 'drips'
  | 'dripSize'
  | 'pulseStrength';

const UP = Math.PI / 2;
const DOWN = -Math.PI / 2;
/** One poison tick every second: 15 frames at 15 fps (toon) and 12 frames at 12 fps (pixel), so stepped loops match cleanly. */
const PERIOD = 1;
/** Seconds the ending takes after stop(): haze lifts and a last few bubbles rise and pop. */
const RELEASE = 0.55;
/** Opening duration in flat themes (> attack 0.15 s) so standing haze grows in cleanly without an alpha-fade ghost. */
const OPEN = 0.18;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** How standing mist closes over the release: lifts slightly then shrinks cleanly to zero before the release ends. */
function liftClose(e: number): number {
  if (e < 0.18) return 1 + 0.06 * ease.out(e / 0.18);
  return 1.06 * (1 - ease.in(clamp01((e - 0.18) / 0.56)));
}

/** Shared builder for normal and reduced-motion (`calm`) versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const rise = fx.p.rise;
  const n = fx.intensity;
  const hazeStr = fx.p.hazeStrength;
  const bSize = fx.p.bubbleSize;
  const dSize = fx.p.dripSize;
  const pStr = fx.p.pulseStrength;
  const dripCount = Math.round(fx.p.drips);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const hasInk = fx.look.outline > 0.06;

  // Use 'core' as highlight when it is lighter than the body role; on light backgrounds where neon turns core deep blue,
  // stay in the role itself so bubbles and pulses remain vivid and never pick up a muddy tint.
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.primary) ? 'core' : 'primary';
  const badHot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.bad) ? 'core' : 'bad';

  // Lingering sprites shrink cleanly away early in the release so flat themes leave no stray blocks or faint specks.
  const shrinkOut = { size: keys([0, 1], [0.3, 0]) };
  // Crisp late shrink for stop-burst particles so they stay solid in pixel/toon and vanish cleanly before RELEASE ends.
  const stopShrink = keys([0, 0.55], [0.22, 1], [0.76, 0.9], [1, 0]);

  // ---- 1. Low-clinging sickly haze around the feet (space: 'ground' + delicate ground wisps)

  if (hazeStr > 0.005) {
    const hazeSize = R * (1.22 + 0.12 * Math.min(hazeStr, 1.6));
    const hazeParams = {
      radius: 0.78,
      inner: 0.4,
      strength: hazeStr,
      lift: 0,
      grow: 1,
      drift: calm ? 0 : 1,
    };
    const hazeClose = {
      size: liftClose,
      p: { lift: ramp(0, 1, ease.out) },
    };

    // In flat themes an opening copy grows in solidly over OPEN (> attack), handing off seamlessly to the standing haze
    // so frame 0 never shows a translucent beige ghost.
    if (flat) {
      fx.shape(poisonHaze, {
        name: 'haze',
        loop: false,
        dur: OPEN,
        space: 'ground',
        pos: [0, 0],
        size: hazeSize,
        color: 'primary',
        color2: 'secondary',
        color3: 'accent',
        glow: 0.1,
        alpha: 1,
        p: { ...hazeParams, grow: ramp(0.2, 1, ease.outCubic) },
        close: hazeClose,
      });
    }

    fx.shape(poisonHaze, {
      name: 'haze',
      at: flat ? OPEN : 0,
      space: 'ground',
      pos: [0, 0],
      size: hazeSize,
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: soft ? 0.48 : 0.1,
      alpha: 1,
      p: hazeParams,
      close: hazeClose,
    });

    // Subtle clinging wisps drifting low around the ankles. Longest life (1 s) equals PERIOD for seamless looping.
    const wispRate = (2.5 + 3.5 * hazeStr) * n;
    fx.sprites({
      name: 'haze',
      sprite: 'puff',
      rate: wispRate,
      life: [0.65, PERIOD],
      from: { shape: 'box', w: 1.55 * R, h: 0.2 * R, at: [0, 0.14] },
      dir: UP,
      spread: 1.2,
      speed: [0.05, 0.16],
      gravity: -0.18 * rise,
      drag: 1.6,
      size: [0.11 * (0.75 + 0.18 * hazeStr), 0.17 * (0.75 + 0.18 * hazeStr)],
      sizeOver: keys([0, 0.25], [0.25, 1], [0.78, 0.85], [1, 0]),
      alpha: soft ? clamp01(0.18 + 0.14 * hazeStr) : clamp01(0.55 + 0.15 * hazeStr),
      alphaOver: fade(0.16, 0.35),
      rot: [0, TAU],
      spin: calm ? 0 : [-0.6, 0.6],
      wobble: calm ? undefined : { amp: 0.07, freq: 1.3 },
      color: ['secondary', 'accent', 'secondary'],
      glow: soft ? 0.38 : 0.1,
      close: shrinkOut,
    });
  }

  // ---- 2. Every second, a pulse of the 'bad' role flickers over the body (damage-over-time tick)

  if (pStr > 0.005) {
    // Sharp onset right after the second mark, brief sickly shimmer over the body, clean dissolution by u = 0.44.
    const tickOpen = (u: number): number => {
      if (u < 0.04 || u > 0.44) return 0;
      const t = (u - 0.04) / 0.4;
      const peak = Math.min(1, 0.55 + 0.45 * pStr);
      if (t < 0.18) return ease.outCubic(t / 0.18) * peak;
      return (1 - ease.in((t - 0.18) / 0.82)) * peak;
    };
    const pulseW = R * (1.02 + 0.16 * pStr);
    const pulseH = (0.8 + 0.12 * pStr) * (0.78 + 0.22 * rise);
    fx.shape(poisonPulse, {
      name: 'pulse',
      pos: [0, 0.72],
      size: [pulseW, pulseH],
      color: 'bad',
      color2: badHot,
      color3: 'primary',
      glow: soft ? 0.72 : 0.15,
      alpha: calm ? 0.55 : 1,
      p: {
        open: calm ? (u) => 0.48 * tickOpen(u) : tickOpen,
        ripple: calm ? 0 : 1,
        band: 0.16 + 0.05 * Math.min(pStr, 1.5),
      },
      close: {
        size: keys([0, 1], [0.28, 0]),
        p: { open: keys([0, 1], [0.25, 0]) },
      },
    });
  }

  // ---- 3. Small bubbles in the main colour rise from the body and pop with tiny rings

  const bubbleRate = fx.p.bubbleRate * n;
  // Main rising bubbles: plump discs that take on the accent as they swell (with crisp ink outline in toon, luminous orb in neon, chunky
  // bubble in pixel), rising buoyantly on negative gravity and swelling slightly right before popping.
  fx.sprites({
    name: 'bubbles',
    sprite: 'disc',
    rate: bubbleRate * 0.68,
    life: [0.55, PERIOD],
    from: { shape: 'box', w: 1.22 * R, h: 0.72, at: [0, 0.54] },
    dir: UP,
    spread: 0.3,
    speed: [0.28 * rise, 0.52 * rise],
    gravity: -1.1 * rise,
    drag: 0.85,
    size: [0.074 * bSize, 0.132 * bSize],
    sizeOver: keys([0, 0.32], [0.16, 0.88], [0.84, 1.12], [1, 0]),
    alpha: soft ? 0.96 : 1,
    alphaOver: fade(0.08, 0.12),
    wobble: calm ? undefined : { amp: 0.08, freq: 2.2 },
    color: ['primary', 'accent', hot],
    glow: soft ? 0.75 : 0.15,
    close: shrinkOut,
  });

  // Smaller bright specular bubbles rising alongside for visual rhythm and depth.
  fx.sprites({
    name: 'bubbles',
    sprite: 'mote',
    rate: bubbleRate * 0.32,
    life: [0.42, 0.5],
    from: { shape: 'box', w: 1.08 * R, h: 0.62, at: [0, 0.48] },
    dir: UP,
    spread: 0.35,
    speed: [0.34 * rise, 0.62 * rise],
    gravity: -1.2 * rise,
    drag: 0.85,
    size: [0.052 * bSize, 0.078 * bSize],
    sizeOver: keys([0, 0.35], [0.18, 1], [0.85, 0.9], [1, 0]),
    alphaOver: fade(0.08, 0.15),
    wobble: calm ? undefined : { amp: 0.06, freq: 2.5 },
    color: [hot, 'primary', 'secondary'],
    glow: soft ? 0.88 : 0.15,
    close: shrinkOut,
  });

  // Tiny pop rings bursting open where the bubbles pop near the upper body / crown.
  // Life max 0.25 divides PERIOD = 1 cleanly. On inked flat themes where a thin ring is mostly ink, pair with tiny
  // bright pop glints so every pop still carries the main colour cleanly.
  fx.sprites({
    name: 'pops',
    sprite: 'ring',
    rate: bubbleRate * 0.65,
    life: [0.16, 0.25],
    from: { shape: 'box', w: 1.32 * R, h: 0.65 * rise, at: [0, 0.84 + 0.5 * rise] },
    dir: UP,
    spread: 0.65,
    speed: [0.06, 0.18],
    gravity: -0.25 * rise,
    drag: 2.4,
    size: [0.092 * bSize, 0.15 * bSize],
    sizeOver: ramp(0.45, 1.4, ease.outCubic),
    alpha: 0.95,
    alphaOver: fall(0.14, ease.out),
    color: [hot, 'primary'],
    glow: soft ? 0.92 : 0.2,
    close: shrinkOut,
  });
  if (hasInk) {
    fx.sprites({
      name: 'pops',
      sprite: 'flare',
      rate: bubbleRate * 0.26,
      life: [0.14, 0.2],
      from: { shape: 'box', w: 1.25 * R, h: 0.58 * rise, at: [0, 0.86 + 0.48 * rise] },
      dir: UP,
      spread: 0.5,
      speed: [0.04, 0.12],
      gravity: -0.2 * rise,
      size: [0.045 * bSize, 0.072 * bSize],
      sizeOver: keys([0, 0.4], [0.45, 1.15], [1, 0]),
      alphaOver: fall(0.1, ease.out),
      color: [hot, 'primary'],
      glow: 0.2,
      close: shrinkOut,
    });
  }

  // ---- 4. Every second, two or three viscous drips fall from the body to the floor

  // Clip droplets cleanly at the floor (y = 0) when falling under normal downward gravity; under gravity <= 0 let them
  // drift freely so Styling.gravity is never defeated.
  const floorClip = (p: Particle): void => {
    if (fx.look.gravity > 0 && p.y < 0.04) {
      const keep = clamp01((p.y + 0.02) / 0.06);
      p.alpha *= keep;
      if (keep <= 0.01) p.size = 0;
    }
  };

  if (dripCount > 0) {
    // Viscous teardrops detaching from the body and accelerating downward under real gravity.
    fx.sprites({
      name: 'drips',
      sprite: 'drop',
      at: 0.1,
      dur: PERIOD,
      count: dripCount * n,
      emit: 0.24,
      life: [0.46, 0.54],
      from: { shape: 'box', w: 1.12 * R, h: 0.34, at: [0, 0.78] },
      dir: DOWN,
      spread: 0.18,
      speed: [0.08, 0.25],
      gravity: 5.8,
      drag: 0.18,
      size: [0.072 * dSize, 0.104 * dSize],
      aspect: [1.55, 2.2],
      rot: 'velocity',
      sizeOver: keys([0, 0.35], [0.16, 1], [0.85, 0.94], [1, 0]),
      alphaOver: fade(0.06, 0.14),
      color: [hot, 'primary', 'secondary'],
      glow: soft ? 0.78 : 0.15,
      each: floorClip,
      close: shrinkOut,
    });

    // ---- 5. Small fading splotches left on the floor where the drips land

    fx.sprites({
      name: 'splotches',
      space: 'ground',
      flat: true,
      sprite: 'smoke',
      at: 0.42,
      dur: PERIOD,
      count: dripCount * n,
      emit: 0.26,
      life: [0.42, 0.52],
      from: { shape: 'box', w: 1.25 * R, h: 0.62 * R, at: [0, 0] },
      speed: 0,
      size: [0.145 * dSize, 0.22 * dSize],
      sizeOver: keys([0, 0.45], [0.14, 1.12], [0.7, 0.92], [1, 0]),
      alpha: soft ? 0.9 : 0.96,
      alphaOver: fade(0.05, 0.38),
      rot: [0, TAU],
      color: ['primary', 'secondary', 'secondary'],
      glow: soft ? 0.6 : 0.1,
      close: shrinkOut,
    });
  }

  // ---- 6. Light: subtle eerie sickly glow around the character, ticking with the bad pulse

  fx.light({
    name: 'light',
    pos: [0, 0.55],
    color: 'primary',
    intensity: (u) => {
      const tick = u >= 0.04 && u <= 0.44 ? Math.sin(((u - 0.04) / 0.4) * Math.PI) : 0;
      return 0.32 + 0.22 * hazeStr + 0.38 * pStr * tick;
    },
    radius: 2.2 * R + 0.8,
    close: { alpha: fall(0, ease.out) },
  });

  // ---- Opening onset (loop: false): immediate crisp bubble cluster so frame 0 reads clearly in every theme

  fx.sprites({
    name: 'bubbles',
    loop: false,
    sprite: 'disc',
    count: Math.max(5, Math.round(fx.p.bubbleRate * 0.48)) * n,
    emit: 0.06,
    life: [0.35, 0.48],
    from: { shape: 'box', w: 1.15 * R, h: 0.58, at: [0, 0.46] },
    dir: UP,
    spread: 0.45,
    speed: [0.4 * rise, 0.82 * rise],
    gravity: -1.1 * rise,
    drag: 1.1,
    size: [0.072 * bSize, 0.12 * bSize],
    sizeOver: keys([0, 0.55], [0.18, 1], [0.84, 1.08], [1, 0]),
    alphaOver: fade(0.04, 0.14),
    color: ['primary', hot],
    glow: soft ? 0.78 : 0.15,
  });

  // ---- Ending (when: 'stop'): the haze lifts off and a last few bubbles rise and pop cleanly before RELEASE ends

  if (hazeStr > 0.005) {
    fx.sprites({
      name: 'haze',
      when: 'stop',
      sprite: 'puff',
      count: Math.max(5, Math.round(6 * hazeStr)) * n,
      emit: 0.1,
      life: [0.22, 0.32],
      from: { shape: 'box', w: 1.48 * R, h: 0.22 * R, at: [0, 0.14] },
      dir: UP,
      spread: 0.4,
      speed: [1.1 * rise, 1.9 * rise],
      gravity: -1.8 * rise,
      drag: 1.25,
      size: [0.13 * (0.75 + 0.18 * hazeStr), 0.21 * (0.75 + 0.18 * hazeStr)],
      sizeOver: stopShrink,
      alpha: soft ? clamp01(0.32 + 0.16 * hazeStr) : 0.8,
      alphaOver: fade(0.04, 0),
      rot: [0, TAU],
      color: ['primary', 'secondary'],
      glow: soft ? 0.5 : 0.1,
    });
  }

  // Last few bubbles rising briskly and shrinking cleanly away well before RELEASE (0.55 s) ends.
  fx.sprites({
    name: 'bubbles',
    when: 'stop',
    sprite: 'disc',
    count: Math.max(5, Math.round(fx.p.bubbleRate * 0.48)) * n,
    emit: 0.1,
    life: [0.22, 0.32],
    from: { shape: 'box', w: 1.18 * R, h: 0.65, at: [0, 0.58] },
    dir: UP,
    spread: 0.32,
    speed: [0.95 * rise, 1.65 * rise],
    gravity: -1.8 * rise,
    drag: 0.8,
    size: [0.074 * bSize, 0.125 * bSize],
    sizeOver: stopShrink,
    alphaOver: fade(0.04, 0),
    color: ['primary', hot],
    glow: soft ? 0.82 : 0.15,
  });

  // Tiny pop rings as those last bubbles burst near the end of the lift (done by 0.42 s < 0.55 s).
  fx.sprites({
    name: 'pops',
    when: 'stop',
    at: 0.14,
    sprite: 'ring',
    count: Math.max(3, Math.round(fx.p.bubbleRate * 0.32)) * n,
    emit: 0.1,
    life: [0.12, 0.18],
    from: { shape: 'box', w: 1.22 * R, h: 0.45 * rise, at: [0, 1.0 + 0.52 * rise] },
    dir: UP,
    spread: 0.5,
    speed: [0.05, 0.15],
    gravity: -0.25 * rise,
    drag: 2,
    size: [0.09 * bSize, 0.14 * bSize],
    sizeOver: keys([0, 0.45], [0.6, 1.3], [1, 0]),
    alphaOver: fade(0.04, 0),
    color: [hot, 'primary'],
    glow: soft ? 0.92 : 0.2,
  });

  // ---- Sound & camera feel

  fx.sound('rise', { volume: 0.55, pitch: 0.78 });
  fx.sound('pop', { at: 0.12, volume: 0.35, pitch: 0.88 });
  fx.sound('whoosh', { when: 'stop', volume: 0.45, pitch: 1.2 });
  fx.sound('pop', { when: 'stop', at: 0.18, volume: 0.35, pitch: 1.12 });
  if (!calm) {
    fx.feel({ shake: 0.035 });
  }
}

export default defineEffect({
  id: 'debuff.poisoned',
  title: 'Poisoned',
  category: 'debuff',
  kind: 'bubbles', objects: [],
  use: 'A character is poisoned and taking damage over time. Play it at their feet and stop it when the poison wears off or is cured.',
  find: {
    en: ['poisoned', 'poison', 'toxic', 'venom', 'debuff', 'poison debuff', 'damage over time', 'acid', 'sickness', 'status effect'],
    zh: ['中毒', '毒素', '剧毒', '毒状态', '持续掉血', '减益', '酸毒'],
  },
  events: ['debuff.poison'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.15,
  extent: 1.85,
  center: [0, 0.6],
  extentMax: 3.1,
  params: {
    bubbleRate: { default: 12, min: 2, max: 32, about: 'Poison bubbles rising from the body each second.' },
    hazeStrength: { default: 1, min: 0, max: 2, about: 'Thickness and visibility of the sickly haze clinging low around the feet; 0 removes the haze.' },
    bubbleSize: { default: 1, min: 0.5, max: 2, about: 'Size of the rising bubbles and the tiny rings when they pop.' },
    rise: { default: 1, min: 0.5, max: 1.6, about: 'How high the bubbles and lifting haze climb above the character.' },
    radius: { default: 0.75, min: 0.45, max: 1.4, about: 'Width of the body area and floor haze in units; 0.75 suits a character one unit wide.' },
    drips: { default: 3, min: 0, max: 8, about: 'Viscous poison drips falling from the body to the floor each second; rounded to a whole number, 0 for no drips or splotches.' },
    dripSize: { default: 1, min: 0.5, max: 2, about: 'Size of the falling droplets and the fading splotches they leave on the floor.' },
    pulseStrength: { default: 1, min: 0, max: 2, about: 'Strength of the bad-colour damage flicker over the body each second; 0 holds the body steady.' },
  },
  variants: {
    toxic: {
      about: 'Classic acid-green poison: bright lime bubbles, thick low-clinging fog and heavier drips.',
      colors: ['#8dff3a', '#2b7a16', '#e6ff80'],
      params: { bubbleRate: 18, hazeStrength: 1.5, drips: 4, dripSize: 1.3 },
    },
    venom: {
      about: 'Fast-acting violet neurotoxin: rapid tiny bubbles, sharp body damage pulses and quick tempo.',
      colors: ['#c64dff', '#4b1178', '#ff66b2'],
      params: { bubbleRate: 24, bubbleSize: 0.75, pulseStrength: 1.7, drips: 2, rise: 1.25 },
      speed: 1.25,
    },
    mild: {
      about: 'A light lingering sickness: sparse slow bubbles, thin haze, a single drip and no body flicker.',
      params: { bubbleRate: 5, hazeStrength: 0.5, drips: 1, pulseStrength: 0, rise: 0.75 },
      parts: { pulse: { off: true } },
      volume: 0.6,
      shake: 0,
    },
    corrosive: {
      about: 'Heavy boiling acid burn: wide caustic spread, oversized boiling bubbles, big floor puddles and strong ticks.',
      colors: ['#d4ff1f', '#5a8c00', '#ff5733'],
      params: { radius: 1.2, bubbleRate: 26, bubbleSize: 1.6, hazeStrength: 1.6, drips: 6, dripSize: 1.6, pulseStrength: 1.6 },
      shake: 1.6,
      pitch: 0.85,
    },
    blight: {
      about: 'Creeping miasma and rot: thick low haze with heavy drips and strong pulses, without rising bubbles.',
      colors: ['#7c9a3d', '#2b3618', '#b8d959'],
      params: { hazeStrength: 1.9, drips: 5, dripSize: 1.4, pulseStrength: 1.5 },
      parts: { bubbles: { off: true }, pops: { off: true } },
      speed: 0.8,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
