import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { bodyOutline, downArrow } from '../../shapes/debuff.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'arrowSize'
  | 'dropHeight'
  | 'squash'
  | 'arrowWeight'
  | 'drips'
  | 'sinkSpeed'
  | 'outlineSize'
  | 'ringSize';

const DOWN = -Math.PI / 2;
// Padding around the floor ring's quad so soft-theme halos never clip against the quad border.
const ROOM = 1.22;
// Impact moment in seconds: the heavy arrow slams onto the character here.
const IMPACT = 0.19;
// Arrow layer length in seconds: collapses cleanly before the 0.8 s effect ends, even in 12 fps pixel art.
const ARROW_DUR = 0.66;
// Normalised impact time inside the arrow layer.
const HIT_U = IMPACT / ARROW_DUR;
// Where the character's torso centre sits above their feet (origin 0, 0).
const BODY_Y = 0.72;

/** Both full and reduced-motion versions share one builder; `calm` softens the drop, squash and impact specks. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const arrowSize = fx.p.arrowSize * k;
  const drop = calm ? fx.p.dropHeight * 0.22 : fx.p.dropHeight;
  const squashAmt = calm ? Math.min(0.25, fx.p.squash * 0.25) : fx.p.squash;
  const weight = fx.p.arrowWeight;
  const ringR = fx.p.ringSize * k;
  const outlineH = fx.p.outlineSize * k;
  const sink = fx.p.sinkSpeed * (calm ? 0.5 : 1);
  // Subtle per-play tilt so repeated triggers never look rubber-stamped.
  const tilt = (fx.rand.next() - 0.5) * (calm ? 0.02 : 0.07);
  // Drip palette: starts in the debuff colour as it detaches, then turns dark as each heavy mote sinks to the floor.
  const shade = (part: string): Role => fx.recoloured(part) ? 'secondary' : 'dark';
  const dripColors: readonly Role[] = ['bad', shade('drips'), shade('drips')];

  // ---- 1. Dull floor ring: spreads slowly around the feet after impact, staying cleanly outside the body contour.
  if (flat) {
    const ringW = fx.look.theme.pixel > 0 ? 0.19 : 0.14;
    fx.shape(solidRing, {
      name: 'ring',
      space: 'ground',
      at: IMPACT + 0.04,
      dur: 0.48,
      pos: [0, 0],
      size: ringR * ROOM,
      color: fx.recoloured('ring') ? 'secondary' : 'bad',
      color2: fx.recoloured('ring') ? 'accent' : 'dark',
      glow: 0,
      p: {
        radius: ramp(0.32 / ROOM, 0.88 / ROOM, ease.outCubic),
        // Hold a crisp, unbroken line then snap cleanly to 0 before the end so toon/pixel never show dashed fragments.
        width: keys([0, ringW / ROOM], [0.22, ringW * 0.95 / ROOM], [0.82, ringW * 0.65 / ROOM], [0.9, 0], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'ring',
      space: 'ground',
      at: IMPACT + 0.04,
      dur: 0.52,
      pos: [0, 0],
      size: ringR * ROOM,
      color: fx.recoloured('ring') ? 'secondary' : 'bad',
      color2: fx.recoloured('ring') ? 'accent' : 'dark',
      glow: 0.24,
      alpha: keys([0, 0], [0.14, 0.86], [0.68, 0.56], [1, 0]),
      p: {
        radius: ramp(0.32 / ROOM, 0.88 / ROOM, ease.outCubic),
        width: ramp(0.15 / ROOM, 0.045 / ROOM, ease.out),
        bloom: 0.32,
      },
    });
  }

  // ---- 2. Darkening body outline: clamps around the body for ~0.2 s on impact, clearly darker than the arrow.
  const outlineDur = 0.28;
  const outlineW = (fx.look.theme.pixel > 0 ? 0.2 : 0.15) * Math.sqrt(fx.look.chunk);
  fx.shape(bodyOutline, {
    name: 'outline',
    at: IMPACT - 0.01,
    dur: outlineDur,
    pos: (u) => [0, BODY_Y - 0.08 * ease.outCubic(u)],
    size: (u) => {
      const clampScale = 1.08 - 0.12 * ease.outCubic(Math.min(1, u / 0.35));
      return outlineH * clampScale;
    },
    color: fx.recoloured('outline') ? 'accent' : 'bad',
    color2: 'secondary',
    color3: fx.recoloured('outline') ? 'primary' : 'dark',
    glow: 0,
    alpha: soft ? keys([0, 0], [0.14, 0.92], [0.74, 0.82], [1, 0]) : 1,
    p: {
      rx: 0.58,
      ry: 0.78,
      width: keys([0, 0.06], [0.14, outlineW], [0.76, outlineW * 0.85], [0.88, 0], [1, 0]),
      dim: 0.68,
    },
  });

  // ---- 3. Sinking dark motes: drip off the body and fall all the way down onto the floor ring under real gravity.
  if (fx.p.drips > 0) {
    fx.sprites({
      name: 'drips',
      at: IMPACT - 0.01,
      sprite: 'mote',
      count: fx.p.drips * fx.intensity,
      emit: 0.13,
      life: [0.32, 0.42],
      from: { shape: 'box', w: 1.15 * outlineH, h: 0.55 * outlineH, at: [0, BODY_Y - 0.04] },
      dir: DOWN,
      spread: 0.45,
      speed: [0.45, 1.05],
      gravity: sink,
      drag: 0.15,
      size: [0.09, 0.145],
      aspect: [1.0, 1.18],
      sizeOver: keys([0, 0.35], [0.14, 1], [0.72, 0.78], [0.94, 0], [1, 0]),
      alphaOver: fade(0.06, 0.3),
      color: dripColors,
      glow: 0.08,
    });
  }

  // ---- 4. Low-energy impact specks pressed sideways and downward off the shoulders at the thud.
  const thudCount = calm ? 3 : 8;
  fx.sprites({
    name: 'thud',
    at: IMPACT,
    sprite: 'shard',
    count: thudCount * fx.intensity,
    emit: 0.02,
    life: [0.18, 0.3],
    from: { shape: 'line', from: [-0.52 * arrowSize, BODY_Y + 0.12], to: [0.52 * arrowSize, BODY_Y + 0.12] },
    dir: DOWN,
    spread: 2.5,
    speed: calm ? [0.6, 1.2] : [1.3, 2.6],
    gravity: sink * 0.75,
    drag: 3.0,
    size: [0.065, 0.1],
    aspect: [1.25, 1.8],
    rot: 'velocity',
    sizeOver: keys([0, 1], [0.6, 0.7], [0.95, 0], [1, 0]),
    alphaOver: fade(0.04, 0.35),
    color: ['bad', 'secondary', shade('thud')],
    glow: 0.15,
  });

  // ---- 5. The single heavy downward arrow: drops smoothly, hits with a heavy squash, presses down, collapses cleanly.
  const landY = BODY_Y + 0.12;
  const pressY = BODY_Y - 0.18;
  const arrowPos = (u: number): readonly [number, number] => {
    if (u < HIT_U) {
      const f = u / HIT_U;
      return [0, landY + drop * (1 - ease.in(f))];
    }
    const post = (u - HIT_U) / (1 - HIT_U);
    if (post < 0.22) {
      return [0, landY - 0.16 * ease.outCubic(post / 0.22)];
    }
    const settle = (post - 0.22) / 0.78;
    return [0, landY - 0.16 + (pressY - (landY - 0.16)) * ease.inOut(settle)];
  };

  // Non-uniform squash and stretch: stretch on fall, heavy wide squash on impact, sluggish partial recovery, collapse.
  const arrowScaleX = (u: number): number => {
    if (u < HIT_U) {
      const f = u / HIT_U;
      const appear = 0.65 + 0.35 * ease.outCubic(Math.min(1, f / 0.3));
      return arrowSize * appear * (1 - 0.12 * squashAmt * ease.in(f));
    }
    const post = (u - HIT_U) / (1 - HIT_U);
    if (post < 0.18) {
      const s = ease.outCubic(post / 0.18);
      return arrowSize * (1 + 0.36 * squashAmt * s);
    }
    if (post < 0.68) {
      const r = ease.out((post - 0.18) / 0.5);
      return arrowSize * (1 + 0.36 * squashAmt * (1 - 0.7 * r));
    }
    const out = ease.in((post - 0.68) / 0.32);
    return arrowSize * (1 + 0.11 * squashAmt) * (1 - out);
  };

  const arrowScaleY = (u: number): number => {
    if (u < HIT_U) {
      const f = u / HIT_U;
      const appear = 0.65 + 0.35 * ease.outCubic(Math.min(1, f / 0.3));
      return arrowSize * appear * (1 + 0.14 * squashAmt * ease.in(f));
    }
    const post = (u - HIT_U) / (1 - HIT_U);
    if (post < 0.18) {
      const s = ease.outCubic(post / 0.18);
      return arrowSize * Math.max(0.42, 1 - 0.38 * squashAmt * s);
    }
    if (post < 0.68) {
      const r = ease.out((post - 0.18) / 0.5);
      const low = Math.max(0.42, 1 - 0.38 * squashAmt);
      return arrowSize * (low + (0.88 - low) * r);
    }
    const out = ease.in((post - 0.68) / 0.32);
    return arrowSize * 0.88 * (1 - out);
  };

  fx.shape(downArrow, {
    name: 'arrow',
    dur: ARROW_DUR,
    pos: arrowPos,
    size: [arrowScaleX, arrowScaleY],
    rot: tilt,
    color: 'bad',
    color2: 'secondary',
    color3: fx.recoloured('arrow') ? 'accent' : 'dark',
    glow: 0.22,
    alpha: soft ? keys([0, 0.35], [0.1, 1], [0.8, 0.95], [1, 0]) : 1,
    p: {
      weight,
      bloom: 0.38,
      press: keys([0, 0], [HIT_U, 0], [HIT_U + 0.12, 1], [1, 0.88]),
    },
  });

  // ---- 6. Subdued impact light, camera feel and heavy thud audio.
  fx.light({
    name: 'light',
    at: IMPACT - 0.01,
    dur: 0.34,
    pos: [0, BODY_Y],
    color: 'bad',
    intensity: keys([0, 0], [0.12, 0.65], [1, 0]),
    radius: 2.2 * k,
  });

  fx.feel({ at: IMPACT, shake: 0.18, hitstop: 35, zoom: 0.025 });
  fx.sound('whoosh', { at: 0, volume: 0.35, pitch: 0.72 });
  fx.sound('heavy', { at: IMPACT, volume: 0.75, pitch: 0.75 });
}

export default defineEffect({
  id: 'debuff.stat-down',
  title: 'Stat down',
  category: 'debuff',
  use: 'A debuff lands and lowers a character\'s stats. Play it at their feet; a heavy downward arrow drops onto them, darkens their outline, and drips dark motes onto a dull floor ring.',
  find: {
    en: ['stat down', 'debuff', 'weaken', 'lower stats', 'down arrow', 'penalty', 'status drop', 'nerf'],
    zh: ['属性下降', '减益', '削弱', '负面状态', '降攻', '降防', '向下箭头'],
  },
  events: [],
  timing: 'once',
  duration: 0.8,
  extent: 2.0,
  center: [0, 0.68],
  // At max ringSize (1.95) the floor ring reaches 3.06 below center; at max dropHeight (1.7) + arrowSize (1.25) the arrow reaches ~3.2 above center.
  extentMax: 3.4,
  params: {
    arrowSize: { default: 0.82, min: 0.4, max: 1.25, about: 'Half-size of the heavy downward arrow in units.' },
    dropHeight: { default: 0.95, min: 0.35, max: 1.7, about: 'How far above the character the arrow starts dropping, in units.' },
    squash: { default: 1, min: 0.2, max: 1.8, about: 'How heavily the arrow flattens and widens on impact: 0.2 is stiff, 1.8 is a deep squash.' },
    arrowWeight: { default: 1, min: 0.6, max: 1.45, about: 'Chunkiness of the arrow shaft and head: 0.6 is slim, 1.45 is a broad slab.' },
    drips: { default: 12, min: 0, max: 28, about: 'How many dark motes drip off the body and sink to the floor, 0 for none.' },
    sinkSpeed: { default: 8.5, min: 2.5, max: 12, about: 'Downward gravitational pull on the dripping motes, in units per second squared.' },
    outlineSize: { default: 0.92, min: 0.5, max: 1.45, about: 'Half-height of the darkening outline around the body, in units.' },
    ringSize: { default: 1.05, min: 0.5, max: 1.95, about: 'Radius the dull floor ring spreads to at the character\'s feet, in units.' },
  },
  variants: {
    curse: {
      about: 'A heavy violet curse: a broad, weighty slab arrow with thick dark drips and a wider floor ring.',
      colors: ['#8b45ff', '#3a1470', '#c9a6ff'],
      params: { arrowSize: 1.02, arrowWeight: 1.35, drips: 20, ringSize: 1.45 },
      parts: { drips: { colors: ['#8b45ff', '#240b47'] } },
      speed: 0.85,
    },
    weakness: {
      about: 'A light stat drop: a smaller, slimmer amber arrow with a short drop and no floor ring.',
      colors: ['#d4882a', '#6e3d0a', '#ffd27d'],
      params: { arrowSize: 0.55, arrowWeight: 0.7, dropHeight: 0.55, drips: 6, outlineSize: 0.68 },
      parts: { ring: { off: true }, drips: { colors: ['#d4882a', '#4a2b0d'] } },
    },
    crushing: {
      about: 'A massive stat break: an oversized arrow slamming from high above with deep squash, heavy shake and a wide dull ring.',
      params: { arrowSize: 1.2, dropHeight: 1.6, squash: 1.7, drips: 24, sinkSpeed: 11, ringSize: 1.75 },
      shake: 2.2,
      hitstop: 1.8,
    },
    frostbite: {
      about: 'A chilling slow debuff: a pale ice-blue arrow with slow-drifting diamond drips and no impact sparks.',
      colors: ['#5cb8ff', '#1e4e8c', '#c8ecff'],
      shapes: { mote: 'diamond' },
      params: { sinkSpeed: 3, drips: 16, squash: 0.45 },
      parts: { thud: { off: true }, drips: { colors: ['#5cb8ff', '#143866'] } },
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
