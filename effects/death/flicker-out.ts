import { defineEffect, ease, fade, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { flickerOutline } from '../../shapes/flicker-out.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'blinks' | 'size' | 'build' | 'rim' | 'scanlines' | 'echo' | 'puff' | 'ring';

const DURATION = 1.28;
/** Room factor around basic `ring` so soft glow never clips its quad edge. */
const RING_ROOM = 1.25;

interface BlinkWindow {
  start: number;
  end: number;
  strength: number;
}

/** Build a WCAG-safe (< 3 Hz) blink schedule of `count` blinks, each weaker than the last. */
function scheduleBlinks(count: number): readonly BlinkWindow[] {
  const n = Math.max(1, Math.min(4, Math.round(count)));
  // Minimum 0.335 s between blink starts keeps flash rate strictly under 3 times per second even at max blinks = 4.
  const step = n === 4 ? 0.335 : n === 3 ? 0.34 : n === 2 ? 0.42 : 0.64;
  const duty = n === 4 ? 0.44 : n === 3 ? 0.54 : n === 2 ? 0.58 : 0.90;
  const out: BlinkWindow[] = [];
  for (let i = 0; i < n; i += 1) {
    const start = i * step;
    const len = step * duty * lerp(1.0, 0.76, n <= 1 ? 0 : i / (n - 1));
    const strength = lerp(1.0, 0.42, n <= 1 ? 0 : i / (n - 1));
    out.push({ start, end: start + len, strength });
  }
  return out;
}

/** Shared builder for the normal and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.size;
  const build = fx.p.build;
  const rim = fx.p.rim;
  const scan = fx.p.scanlines;
  const echoAmt = fx.p.echo;
  const puffCount = fx.p.puff;
  const ringR = fx.p.ring * S;
  const k = fx.intensity;
  const flat = fx.look.solid > 0;
  const solid = flat ? 1 : 0;

  const blinks = scheduleBlinks(fx.p.blinks);
  const last = blinks[blinks.length - 1] ?? { start: 0, end: 0.3, strength: 1 };
  // Final puff & foot ring trigger right on the last blink (or as a single blink pops) and finish cleanly before DURATION.
  const vanishAt = blinks.length === 1 ? last.end - 0.10 : last.start + 0.04;
  const outlineEnd = Math.min(DURATION - 0.14, last.end + 0.02);

  // Quad dimensions: padded interior coordinates (1.36) keep the standing silhouette (feet at y = 0, head at y = 1.62*S)
  // completely inside the quad with zero border clipping.
  const halfH = 1.15 * S;
  const halfW = 1.15 * S * Math.max(1.0, build * 0.95);
  // Feet at p.y = -0.72 -> uv.y = -0.72 / 1.36 = -0.529 -> posY = 0.529 * halfH puts feet cleanly on y = 0.
  const bodyY = 0.53 * halfH;

  // Evaluate blink strength & blink phase at normalized outline time u in 0..1.
  const blinkStrength = (u: number): number => {
    const t = u * outlineEnd;
    if (calm) {
      // Reduced motion: smooth steady decline with zero on/off luminance alternation.
      return 1 - ease.in(Math.min(1, t / Math.max(0.1, outlineEnd)));
    }
    for (let i = 0; i < blinks.length; i += 1) {
      const b = blinks[i];
      if (b && t >= b.start && t <= b.end) {
        const localU = (t - b.start) / Math.max(1e-4, b.end - b.start);
        // A single long blink visibly contracts and thins slightly before popping so it reads as alive, not frozen.
        const singleTaper = blinks.length === 1 ? lerp(1.0, 0.78, ease.in(localU)) : 1.0;
        if (flat) return b.strength * singleTaper;
        // Crisp retro snap ON at each blink start, with a brief soft release at the end of the pulse.
        const fallEnv = Math.min(1, (1 - localU) / 0.16);
        return b.strength * singleTaper * fallEnv;
      }
    }
    return 0;
  };

  const blinkPhase = (u: number): number => {
    const t = u * outlineEnd;
    if (calm) return 0.25 * u;
    let idx = 0;
    for (let i = 0; i < blinks.length; i += 1) {
      const b = blinks[i];
      if (b && t >= b.start) idx = i;
    }
    return idx * 0.63 + (blinks.length === 1 ? 0.85 : 0.12) * u;
  };

  // Flat themes shrink particles cleanly to zero without entering semi-transparent ghost/checker bands.
  const spriteAlpha = flat ? undefined : fade(0.06, 0.34);
  const spriteShrink = flat
    ? keys([0, 0.55], [0.14, 1], [0.72, 0.88], [1, 0])
    : keys([0, 0.35], [0.15, 1], [0.72, 0.78], [1, 0.15]);

  // ---- 1. Retro double-image scan-echo / outer energy halo behind the body (part: aura)
  if (echoAmt > 0.02) {
    fx.shape(flickerOutline, {
      name: 'aura',
      dur: outlineEnd,
      pos: [0, bodyY],
      size: [halfW * (0.94 + 0.14 * echoAmt), halfH * (0.96 + 0.08 * echoAmt)],
      color: 'accent',
      color2: 'primary',
      color3: 'secondary',
      glow: flat ? 0 : 0.85,
      p: {
        mode: 1,
        strength: (u) => blinkStrength(u) * Math.min(1, 0.55 + 0.45 * echoAmt),
        wide: build * (0.96 + 0.10 * echoAmt),
        rim: rim * (0.75 + 0.35 * echoAmt),
        scan: calm ? scan * 0.25 : scan,
        phase: blinkPhase,
        solid,
      },
    });
  }

  // ---- 2. The flickering standing body silhouette outline (part: outline)
  fx.shape(flickerOutline, {
    name: 'outline',
    dur: outlineEnd,
    pos: [0, bodyY],
    size: [halfW, halfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: flat ? 0 : 0.8,
    p: {
      mode: 0,
      strength: blinkStrength,
      wide: build,
      rim,
      scan: calm ? scan * 0.2 : scan,
      phase: blinkPhase,
      solid,
    },
  });

  // ---- 3. Subtle retro flicker sparkles popping off on each blink + vanish (part: sparks)
  const sparkG = calm ? 3.5 : 6.8;
  for (let i = 0; i < blinks.length; i += 1) {
    const b = blinks[i];
    if (b) {
      const isLast = i === blinks.length - 1;
      const cnt = Math.max(2, Math.round((isLast ? 7 : 3) * k));
      const emitW = 0.04;
      const sparkAt = blinks.length === 1 ? vanishAt : b.start + 0.01;
      const maxLife = Math.min(0.30, Math.max(0.14, DURATION - 0.10 - emitW - sparkAt));
      fx.sprites({
        name: 'sparks',
        sprite: isLast ? 'spark' : 'mote',
        at: sparkAt,
        count: cnt,
        emit: emitW,
        life: [maxLife * 0.65, maxLife],
        from: { shape: 'box', w: 0.65 * S * build, h: 1.15 * S, at: [0, 0.72 * S] },
        dir: Math.PI / 2,
        spread: Math.PI * 1.4,
        speed: calm ? [0.7 * S, 1.5 * S] : [1.2 * S, 2.8 * S],
        gravity: sparkG,
        drag: 2.8,
        size: [0.055 * S, 0.095 * S],
        aspect: isLast ? [1.8, 3.0] : 1,
        rot: isLast ? 'velocity' : 0,
        sizeOver: spriteShrink,
        alphaOver: spriteAlpha,
        color: isLast ? ['core', 'primary'] : 'accent',
        glow: flat ? 0 : 0.9,
      });
    }
  }

  // ---- 4. Expanding ring at the feet on the last blink (part: ring)
  const ringDur = Math.min(blinks.length === 1 ? 0.56 : 0.40, Math.max(0.20, DURATION - 0.08 - vanishAt));
  if (ringR > 0.02) {
    if (flat) {
      fx.shape(solidRing, {
        name: 'ring',
        space: 'ground',
        at: vanishAt,
        dur: ringDur,
        pos: [0, 0],
        size: ringR * 1.06,
        color: 'accent',
        color2: 'primary',
        glow: 0,
        p: {
          radius: ramp(0.18, 0.90, ease.outCubic),
          width: keys([0, 0.22], [0.32, 0.14], [0.84, 0], [1, 0]),
        },
      });
    } else {
      fx.shape(ring, {
        name: 'ring',
        space: 'ground',
        at: vanishAt,
        dur: ringDur,
        pos: [0, 0],
        size: ringR * RING_ROOM,
        color: 'accent',
        color2: 'primary',
        alpha: fall(0.22, ease.out),
        glow: 0.9,
        p: {
          radius: ramp(0.16 / RING_ROOM, 0.90 / RING_ROOM, ease.outCubic),
          width: ramp(0.18 / RING_ROOM, 0.03 / RING_ROOM, ease.out),
          bloom: 0.85,
        },
      });
    }
  }

  // ---- 5. Small retro vanish puff & rising wisps on the last blink (part: puff)
  const puffMaxLife = Math.min(blinks.length === 1 ? 0.54 : 0.38, Math.max(0.16, DURATION - 0.12 - vanishAt));
  if (puffCount >= 1) {
    const nPuff = puffCount * k;
    // Soft small vanish clouds expanding at body centre and rising gently by buoyancy.
    fx.sprites({
      name: 'puff',
      sprite: 'puff',
      at: vanishAt,
      count: Math.max(2, nPuff * 0.62),
      emit: 0.05,
      life: [puffMaxLife * 0.65, puffMaxLife],
      from: { shape: 'disc', r: 0.28 * S * build, at: [0, 0.65 * S] },
      dir: Math.PI / 2,
      spread: Math.PI * 1.4,
      speed: calm ? [0.5 * S, 1.1 * S] : [0.85 * S, 1.85 * S],
      gravity: -2.0 * S,
      drag: 3.4,
      size: [0.18 * S, 0.30 * S],
      sizeOver: flat
        ? keys([0, 0.55], [0.22, 1.05], [0.72, 0.88], [1, 0])
        : keys([0, 0.45], [0.25, 1.18], [1, 0.5]),
      rot: [0, 6.28],
      spin: [-1.2, 1.2],
      alphaOver: spriteAlpha,
      color: ['core', 'primary', 'secondary'],
      glow: flat ? 0 : 0.45,
    });

    // Tiny wisps lifting off the vanish puff.
    fx.sprites({
      name: 'puff',
      sprite: 'mote',
      at: vanishAt + 0.02,
      count: Math.max(2, nPuff * 0.42),
      emit: 0.06,
      life: [puffMaxLife * 0.60, puffMaxLife * 0.95],
      from: { shape: 'box', w: 0.65 * S * build, h: 0.55 * S, at: [0, 0.68 * S] },
      dir: Math.PI / 2,
      spread: 1.3,
      speed: [0.7 * S, 1.5 * S],
      gravity: -2.6 * S,
      drag: 2.0,
      size: [0.065 * S, 0.11 * S],
      sizeOver: spriteShrink,
      alphaOver: spriteAlpha,
      color: 'accent',
      glow: flat ? 0 : 0.8,
    });
  }

  // ---- 6. Light synced to the blinks and final vanish pop (part: light)
  const lightEnd = Math.min(DURATION - 0.08, vanishAt + ringDur);
  fx.light({
    name: 'light',
    dur: lightEnd,
    pos: [0, 0.7 * S],
    color: 'primary',
    intensity: (u) => {
      const t = u * lightEnd;
      const bVal = t <= outlineEnd ? blinkStrength(t / Math.max(0.05, outlineEnd)) * 1.15 : 0;
      const vU = (t - vanishAt) / Math.max(0.1, ringDur);
      const vVal = vU >= 0 && vU <= 1 ? 1.5 * (1 - ease.out(vU)) : 0;
      return Math.max(bVal, vVal);
    },
    radius: Math.max(2.6, 3.2 * S),
  });

  // ---- 7. Retro blink audio cues, final pop, camera feel and vanish signal
  for (let i = 0; i < blinks.length; i += 1) {
    const b = blinks[i];
    if (b) {
      const pitch = lerp(1.28, 0.86, blinks.length <= 1 ? 0 : i / (blinks.length - 1));
      fx.sound('zap', { at: b.start + 0.01, pitch, volume: 0.36 * b.strength });
    }
  }
  fx.sound('pop', { at: vanishAt, pitch: 0.95, volume: 0.85 });
  fx.sound('whoosh', { at: vanishAt + 0.02, pitch: 1.25, volume: 0.42 });
  if (!calm) {
    fx.feel({ at: vanishAt, shake: 0.16, zoom: 0.02 });
  }
  fx.signal('vanish', vanishAt);
}

export default defineEffect({
  id: 'death.flicker-out',
  title: 'Flicker out',
  category: 'death',
  kind: 'rim',
  objects: [],
  use: 'An old-school arcade vanish: a defeated character or enemy silhouette blinks on and off weaker each time before popping into a small puff and a ring at the feet. Play it at their feet.',
  find: {
    en: ['flicker out', 'blink out', 'retro death', 'sprite vanish', 'arcade death', 'disappear', 'defeat vanish', 'blink'],
    zh: ['闪烁消失', '复古死亡', '像素消失', '闪退', '击败消失', '消散'],
  },
  events: ['death.enemy', 'player.death'],
  timing: 'once',
  duration: DURATION,
  extent: 2.2,
  // Silhouette stands on the feet at (0, 0) and rises to ~1.65 units, with the vanish puff lifting slightly higher.
  center: [0, 0.65],
  // At max size (2), ring (1.9), build (1.4), echo (1.6) and puff (26) together.
  extentMax: 5.5,
  elemental: true,
  params: {
    blinks: { default: 3, min: 1, max: 4, about: 'Number of on-off flickers before vanishing; rounded to a whole number and always paced under three times a second.' },
    size: { default: 1.0, min: 0.5, max: 2.0, about: 'Overall scale of the body silhouette, puff and foot ring, in units; 1 suits a standard character.' },
    build: { default: 1.0, min: 0.7, max: 1.4, about: 'Width of the standing silhouette relative to its height: 0.7 is slender, 1.4 is broad-shouldered.' },
    rim: { default: 0.12, min: 0.05, max: 0.22, about: 'Thickness of the glowing silhouette outline.' },
    scanlines: { default: 0.45, min: 0, max: 1, about: 'Retro horizontal scanline breaks slicing across the blinking silhouette and echo; 0 for a clean unbroken outline.' },
    echo: { default: 1.0, min: 0, max: 1.6, about: 'Strength and spread of the retro double-image aura behind the blinking body; 0 for none.' },
    puff: { default: 10, min: 0, max: 26, about: 'Small clouds and rising wisps blooming on the final vanish blink; 0 for none.' },
    ring: { default: 1.15, min: 0, max: 1.9, about: 'Radius of the expanding ring at the feet on the last blink, in units at size 1; 0 for none.' },
  },
  variants: {
    arcade: {
      about: 'A sharp 8-bit arcade defeat: electric cyan-and-gold scanline flicker with wide double-image echo and four crisp blinks.',
      colors: ['#3cf0ff', '#1b4bff', '#ffe04a'],
      params: { blinks: 4, scanlines: 0.95, echo: 1.5, rim: 0.14 },
    },
    ghost: {
      about: 'A soft spectral fade: pale lavender silhouette with smooth unbroken glow, a generous wispy puff and no foot ring.',
      colors: ['#c4a8ff', '#5c3aff', '#8ff4ff'],
      speed: 0.8,
      params: { blinks: 2, scanlines: 0, puff: 22, ring: 0 },
      parts: { ring: { off: true } },
    },
    boss: {
      about: 'A heavy boss defeat: towering crimson outline with thick rim, broad build, wide foot ring and dense vanish puff.',
      colors: ['#ff4b2b', '#8f0f1e', '#ffd447'],
      shake: 1.6,
      volume: 1.25,
      params: { size: 1.65, build: 1.35, rim: 0.19, puff: 22, ring: 1.9 },
    },
    holo: {
      about: 'A glitching hologram powering down: vivid green scanlines on a slender silhouette with strong echo and minimal puff.',
      colors: ['#4dff88', '#0e7a48', '#d9ff66'],
      speed: 1.35,
      params: { build: 0.8, scanlines: 1.0, echo: 1.4, puff: 4 },
    },
    quick: {
      about: 'A brisk one-blink pop for small enemies: compact silhouette that flashes once and vanishes in a tidy puff.',
      speed: 1.35,
      params: { blinks: 1, size: 0.78, rim: 0.15, echo: 0.65, puff: 12, ring: 0.95 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
