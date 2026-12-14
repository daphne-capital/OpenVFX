import { defineEffect, ease, fade, fall, keys, pulse } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { pickupColumn, pickupGlint } from '../../shapes/pickup-glow.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param = 'size' | 'twinkles' | 'columnHeight' | 'ringWidth' | 'breath' | 'glintSize' | 'motes';

const UP = Math.PI / 2;
// 2 s period: 30 drawings at 15 fps (toon) and 24 at 12 fps (pixel), so stepped themes loop without stuttering.
const PERIOD = 2;
const RELEASE = 0.4;
const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

// Clean solid shrink-shut on stop() well before release ends, so flat themes leave no hairline or pixel speck.
const closeRing = keys([0, 1], [0.62, 0]);
const closeColumn = keys([0, 1], [0.42, 0]);
const closeParticles = { size: keys([0, 1], [0.35, 0]) };

/**
 * Shared builder for normal and reduced-motion pickup markers.
 * `calm` slows breathing and holds the glint centered without sweeping while keeping
 * the floor ring, short column, twinkles and sound clear so items remain easy to spot.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const S = fx.p.size;
  const k = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0.3;
  const breath = fx.p.breath * (calm ? 0.45 : 1);
  const colH = fx.p.columnHeight * S;
  const ringW = fx.p.ringWidth;

  // Use 'core' as the hot highlight when it is lighter than 'gold'; on light neon backdrops 'core' turns deep ink,
  // so keep 'gold' as the luminous pickup hue there.
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.gold) ? 'core' : 'gold';
  const pickupGrad: readonly Role[] = [hot, 'gold', 'gold'];

  // Smooth 0 -> 1 -> 0 breath per 2 s period: exact match at u = 0 and u = 1 for a seamless loop.
  const breathe = pulse(1);

  // ---- 1. Small, soft ring of light on the floor (ground space), breathing in and out every 2 s ----
  // Give the ring quad generous margin scaled to `ringWidth` and `breath` so its soft glow never clips at the quad edge.
  const room = 1.32 + 0.24 * Math.max(0, ringW - 1) + 0.18 * Math.max(0, breath - 1);
  const baseRingR = 1.08 * S;
  const ringQuad = baseRingR * room;
  if (soft) {
    // Soft luminous pool nested inside the floor ring on glowing themes.
    fx.shape(glow, {
      name: 'ring',
      space: 'ground',
      size: (u) => baseRingR * (0.76 + 0.12 * breath * breathe(u)),
      color: 'gold',
      color2: hot,
      glow: 0.9,
      alpha: (u) => 0.24 + 0.16 * breath * breathe(u),
      p: { radius: 0.88, power: 1.85 },
      close: { size: closeRing, alpha: fall(0, ease.out) },
    });
  }

  if (flat) {
    fx.shape(solidRing, {
      name: 'ring',
      space: 'ground',
      size: ringQuad,
      color: 'gold',
      color2: hot,
      glow: 0.2,
      p: {
        radius: (u) => (0.62 + 0.1 * breath * breathe(u)) / room,
        width: (u) => ((0.1 + 0.025 * breath * breathe(u)) * ringW * Math.sqrt(fx.look.chunk)) / room,
      },
      close: { size: closeRing },
    });
  } else {
    fx.shape(ring, {
      name: 'ring',
      space: 'ground',
      size: ringQuad,
      color: 'gold',
      color2: hot,
      glow: 0.85,
      alpha: (u) => 0.65 + 0.3 * Math.min(1, breath * breathe(u)),
      p: {
        radius: (u) => (0.6 + 0.11 * breath * breathe(u)) / room,
        width: (u) => ((0.1 + 0.025 * breath * breathe(u)) * ringW) / room,
        bloom: 0.9,
      },
      close: { size: closeRing },
    });
  }

  // ---- 2. Faint short column of light rising above the ring and fading cleanly at its top ----
  fx.shape(pickupColumn, {
    name: 'column',
    pos: [0, colH * 0.56],
    size: [0.95 * S, colH * 0.66],
    color: 'gold',
    color2: hot,
    glow: soft ? 0.88 : 0.25,
    p: {
      width: (u) => 0.72 + 0.08 * breath * breathe(u),
      strength: (u) => (soft ? 0.58 + 0.24 * Math.min(1, breath * breathe(u)) : 0.9),
      phase: (u) => (calm ? 0 : u),
    },
    close: { size: closeColumn },
  });

  // ---- 3. Two or three tiny twinkles appearing around the item at varying heights and blinking out ----
  // Longest life 1.0 s divides the 2 s period evenly so the stream closes seamlessly with zero boundary seam.
  if (fx.p.twinkles > 0) {
    fx.sprites({
      name: 'twinkles',
      sprite: 'flare',
      rate: fx.p.twinkles * 1.15 * k,
      life: [0.65, 1.0],
      from: { shape: 'box', w: 1.45 * S, h: colH * 0.92, at: [0, colH * 0.56] },
      dir: UP,
      spread: 2.2,
      speed: [0.05 * S, 0.14 * S],
      drag: 1.8,
      // Gentle buoyancy responds cleanly to the game's gravity option.
      gravity: -0.35 * S,
      size: [0.13 * Math.sqrt(S), 0.22 * Math.sqrt(S)],
      sizeOver: keys([0, 0], [0.22, 1], [0.5, 0.72], [0.76, 0.96], [1, 0]),
      rot: 0,
      alphaOver: fade(0.16, 0.26),
      color: pickupGrad,
      glow: 0.95,
      close: closeParticles,
    });
  }

  // ---- 4. Gentle rising motes drifting slowly up through the short column ----
  if (fx.p.motes > 0) {
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: fx.p.motes * k,
      life: [0.7, 1.0],
      from: { shape: 'box', w: 1.05 * S, h: colH * 0.36, at: [0, colH * 0.26] },
      dir: UP,
      spread: 0.45,
      speed: [0.22 * S, 0.48 * S],
      drag: 0.8,
      gravity: -0.95 * S,
      size: [0.058 * Math.sqrt(S), 0.1 * Math.sqrt(S)],
      sizeOver: keys([0, 0.2], [0.18, 1], [0.78, 0.75], [1, 0.05]),
      alphaOver: fade(0.14, 0.3),
      wobble: { amp: 0.06 * S, freq: 1.4 },
      color: pickupGrad,
      glow: 0.95,
      close: closeParticles,
    });
  }

  // ---- 5. Highlight glint crossing the item once per 2 s loop ----
  // Stays strictly inside u in [0.54, 0.88] so it is 0 at u = 0 and u = 1 (seamless across loop boundaries).
  const glintScale = (u: number): number => {
    if (u <= 0.54 || u >= 0.88) return 0;
    const t = (u - 0.54) / 0.34;
    return t < 0.45 ? ease.out(t / 0.45) : 1 - ease.in((t - 0.45) / 0.55);
  };
  const glintSweep = (u: number): number => {
    if (calm) return 0;
    const t = Math.min(1, Math.max(0, (u - 0.54) / 0.34));
    return -1 + 2 * ease.inOut(t);
  };
  fx.shape(pickupGlint, {
    name: 'glint',
    pos: [0, Math.min(0.46 * S, colH * 0.48)],
    size: 0.72 * fx.p.glintSize * S,
    color: 'gold',
    color2: hot,
    glow: soft ? 1 : 0.4,
    p: {
      sweep: glintSweep,
      scale: glintScale,
      bloom: soft ? 1 : 0,
    },
    close: { size: closeColumn },
  });

  // ---- 6. Soft scene light & quiet audio ----
  fx.light({
    name: 'light',
    pos: [0, 0.42 * S],
    color: 'gold',
    intensity: (u) => 0.45 + 0.3 * Math.min(1, breath * breathe(u)),
    radius: 2.2 * S + 0.6,
    close: { alpha: fall(0, ease.out) },
  });

  // Gentle chime when the idle glow starts and a tiny pop when the item is collected (stopped).
  fx.sound('sparkle', { pitch: 1.42, volume: 0.22 });
  fx.sound('pop', { when: 'stop', pitch: 1.48, volume: 0.18 });
}

export default defineEffect({
  id: 'pickup.idle-glow',
  title: 'Pickup glow',
  category: 'pickup',
  use: 'Marks an item lying in the world so the player sees it can be picked up; place at the item base on the ground and stop it when collected.',
  find: {
    en: ['pickup glow', 'item glow', 'loot shimmer', 'ground pickup', 'collectible marker', 'item sparkle', 'idle shimmer'],
    zh: ['拾取光晕', '道具发光', '掉落物高亮', '可拾取提示', '物品微光'],
  },
  events: [],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.25,
  extent: 1.85,
  center: [0, 0.65],
  // At size 2.0, columnHeight 2.4, glintSize 1.8 and motes 14.
  extentMax: 5.8,
  params: {
    size: { default: 1.0, min: 0.5, max: 2.0, about: 'Overall size of the floor ring, light column and glint; 1 fits an item one unit wide.' },
    twinkles: { default: 3, min: 0, max: 10, about: 'Average number of tiny star twinkles blinking around the item at varying heights.' },
    columnHeight: { default: 1.6, min: 0.6, max: 2.4, about: 'Height of the faint glow column rising above the floor ring at size 1, in units.' },
    ringWidth: { default: 1.0, min: 0.45, max: 2.2, about: 'Thickness of the breathing ring on the floor, as a share of the usual width.' },
    breath: { default: 1.0, min: 0.1, max: 2.0, about: 'How deeply the floor ring and glow column breathe in and out each 2 s loop.' },
    glintSize: { default: 1.0, min: 0.4, max: 1.8, about: 'Size of the highlight glint that crosses the item once per loop.' },
    motes: { default: 4, min: 0, max: 14, about: 'Gentle light motes rising up the column per second.' },
  },
  variants: {
    rare: {
      about: 'A vivid violet rare-drop marker with a taller glow column, lively twinkles and extra rising motes.',
      colors: ['#b86bff', '#5b2dff', '#f0dcff'],
      params: { columnHeight: 2.2, twinkles: 6, motes: 10, glintSize: 1.35 },
    },
    health: {
      about: 'A calm emerald marker for a health pickup, with a broad breathing ring and gentle rising specks.',
      colors: ['#4cf082', '#179447', '#dcffe6'],
      params: { ringWidth: 1.5, breath: 1.5, twinkles: 2, motes: 6 },
    },
    quest: {
      about: 'A bright cyan objective or key-item glow with a bold floor ring, large glint and brisker pulse.',
      colors: ['#42e3ff', '#1a7aff', '#e8fbff'],
      params: { size: 1.25, ringWidth: 1.65, glintSize: 1.65, twinkles: 5 },
      speed: 1.2,
    },
    subtle: {
      about: 'A quiet, compact marker for common coins or ammo when many lie on screen, with no rising column.',
      scale: 0.7,
      params: { twinkles: 2, motes: 0, glintSize: 0.75, breath: 0.6 },
      parts: { column: { off: true } },
    },
    cursed: {
      about: 'A slow, eerie crimson marker for a trapped or cursed item, with heavy breathing and sinking embers.',
      colors: ['#ff3d6e', '#7a1038', '#ffd1df'],
      speed: 0.75,
      gravity: -1,
      params: { breath: 1.8, columnHeight: 1.8, twinkles: 4, motes: 8 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
