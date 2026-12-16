import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'travel' | 'popSize' | 'reach' | 'curve' | 'tail' | 'originSize' | 'motes';

const UP = Math.PI / 2;
// Margin multiplier on ring quads so soft bloom fades to zero before the quad edge.
const ROOM = 1.2;

/** Normal and reduced-motion versions share one builder so both tell the same collection story. */
function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const k = Math.sqrt(fx.intensity);
  const travel = fx.p.travel;
  const popS = fx.p.popSize * (0.86 + 0.14 * k);
  const origS = fx.p.originSize * (0.88 + 0.12 * k);
  const reach = fx.p.reach;
  const bowAmp = calm ? 0 : fx.p.curve;
  const tailScale = fx.p.tail;
  const arcSign = fx.rand.next() < 0.5 ? 1 : -1;
  const arcJitter = 0.86 + 0.28 * fx.rand.next();
  const tStart = 0.055;
  const tArrive = tStart + travel;
  // Remaining time after arrival so every phase finishes cleanly before duration even at max travel.
  const endRoom = Math.max(0.14, fx.duration - tArrive - 0.025);

  // Live destination: follows handle.aim / PlayOptions.target when given, else default +x reach.
  const dest = (): Vec2 => fx.target ?? [reach, 0];

  // Quick curved zip from where the item lay (0, 0) to the player (dest).
  const bez = (t: number): Vec2 => {
    const to = dest();
    const dx = to[0];
    const dy = to[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const bow = arcSign * bowAmp * arcJitter * len * 0.82;
    const cx = dx * 0.45 + nx * bow;
    const cy = dy * 0.45 + ny * bow;
    const inv = 1 - t;
    return [
      2 * inv * t * cx + t * t * dx,
      2 * inv * t * cy + t * t * dy,
    ];
  };
  const zipEase = (u: number): number => (calm ? u : 0.22 * u + 0.78 * ease.in(u));

  // ---- 1. Soft glow where the item lay, visibly gathering and shrinking into the small bright dot.
  const originDur = 0.105;
  if (soft) {
    fx.shape(glow, {
      name: 'origin', at: 0, dur: originDur,
      size: (u) => 0.92 * origS * ramp(1, 0.2, ease.in)(u),
      color: 'secondary', color2: 'primary', glow: 1,
      alpha: keys([0, 0.78], [0.55, 0.7], [1, 0]),
      p: { radius: 0.92, power: 1.9 },
    });
  }
  fx.shape(disc, {
    name: 'origin', at: 0, dur: originDur,
    size: (u) => (flat ? 0.58 * Math.sqrt(chunk) : 0.44) * origS * keys([0, 1], [0.55, 0.62], [0.92, 0.18], [1, 0])(u),
    color: 'primary', color2: 'core', glow: soft ? 0.85 : 0.1,
    alpha: flat ? keys([0, 1], [0.92, 1], [0.96, 0]) : keys([0, 0.78], [0.65, 0.92], [1, 0]),
    // Negative hole keeps d strictly < -0.2 at r = 0 so toon ink never puts a speck in the centre.
    p: { radius: 0.74, hole: -0.25, bloom: 0.85 },
  });

  // ---- 2. Short curved comet tail trailing behind the zipping dot along the arc.
  const tailFrac = Math.min(0.88, 0.44 + 0.24 * tailScale);
  const tailWidth = (flat ? 0.22 : 0.21) * Math.min(1.55, 0.55 + 0.45 * tailScale) * Math.sqrt(chunk);
  const tailDur = travel + 0.035;
  const arriveU = travel / tailDur;
  fx.ribbon({
    name: 'tail', at: tStart, dur: tailDur, segments: 20,
    path: (s) => bez(s),
    head: (u) => zipEase(Math.min(1, u / arriveU)),
    tail: (u) => {
      const h = zipEase(Math.min(1, u / arriveU));
      const catchUp = u > arriveU ? (u - arriveU) / (1 - arriveU) : 0;
      return Math.min(1, Math.max(0, h - tailFrac * (1 - catchUp * 0.96)));
    },
    width: (u) => tailWidth * keys([0, 0.6], [0.22, 1], [0.84, 0.85], [0.97, 0], [1, 0])(u),
    taper: (s) => Math.pow(s, 0.6),
    color: ['secondary', 'secondary', 'primary'],
    alpha: flat ? keys([0, 1], [0.95, 1], [0.98, 0]) : keys([0, 0.9], [0.82, 0.94], [1, 0]),
    glow: 0.85,
  });

  // ---- 3. Small bright dot zipping along the curve to the player.
  const dotSize = (flat ? 0.21 * Math.sqrt(chunk) : 0.185) * (0.85 + 0.15 * origS);
  fx.shape(disc, {
    name: 'orb', at: tStart, dur: travel,
    pos: (u) => bez(zipEase(u)),
    size: (u) => dotSize * keys([0, 0.82], [0.2, 1.06], [0.85, 0.96], [1, 0.72])(u),
    color: 'primary', color2: 'core', glow: soft ? 1 : 0.15,
    alpha: flat ? 1 : keys([0, 0.92], [0.15, 1], [0.95, 1], [1, 0]),
    p: { radius: 0.72, hole: -0.25, bloom: 0.9 },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'orb', at: tStart, dur: travel,
      pos: (u) => bez(zipEase(u)),
      size: dotSize * 2.6,
      color: 'primary', color2: 'core', glow: 1,
      alpha: keys([0, 0.68], [0.2, 0.82], [0.9, 0.74], [1, 0]),
      p: { radius: 0.92, power: 2.1 },
    });
  }

  // ---- 4. Small crisp pop of light at the player when the dot lands (long enough to land cleanly on 12 fps pixel).
  const popDur = Math.min(0.145, endRoom * 0.76);
  if (soft) {
    fx.shape(glow, {
      name: 'pop', at: tArrive - 0.01, dur: popDur,
      pos: dest,
      size: (u) => 0.82 * popS * ramp(0.45, 1.12, ease.outCubic)(u),
      color: 'primary', color2: 'core', glow: 1,
      alpha: keys([0, 0.95], [0.24, 0.85], [0.9, 0], [1, 0]),
      p: { radius: 0.92, power: 1.9 },
    });
  }
  fx.shape(disc, {
    name: 'pop', at: tArrive - 0.005, dur: popDur,
    pos: dest,
    size: (u) => (flat ? 0.54 * Math.sqrt(chunk) : 0.4) * popS * keys([0, 0.82], [0.24, 1], [0.7, 0.56], [0.92, 0], [1, 0])(u),
    color: 'primary', color2: 'core', glow: soft ? 1 : 0.15,
    alpha: flat ? keys([0, 1], [0.9, 1], [0.93, 0]) : fall(0.18, ease.out),
    p: { radius: 0.76, hole: -0.25, bloom: 0.85 },
  });

  // ---- 5. Thin ring that opens and fades cleanly at the player by ~0.4 s.
  const ringDur = Math.min(0.19, endRoom);
  const ringHalf = 0.8 * popS * ROOM;
  if (flat || pix) {
    const band = (pix ? 0.21 : 0.16) * Math.sqrt(chunk);
    fx.shape(solidRing, {
      name: 'ring', at: tArrive, dur: ringDur,
      pos: dest,
      size: ringHalf, color: 'secondary', color2: 'core', glow: soft ? 0.65 : 0,
      p: {
        radius: ramp(0.22 / ROOM, 0.86 / ROOM, ease.outCubic),
        width: keys([0, band * 0.9 / ROOM], [0.2, band / ROOM], [0.62, band * 0.72 / ROOM], [0.8, 0], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'ring', at: tArrive, dur: ringDur,
      pos: dest,
      size: ringHalf, color: 'secondary', color2: 'core', glow: 0.85,
      alpha: keys([0, 0.92], [0.32, 0.76], [0.95, 0], [1, 0]),
      p: {
        radius: ramp(0.22 / ROOM, 0.86 / ROOM, ease.outCubic),
        width: ramp(0.13 / ROOM, 0.032 / ROOM, ease.out),
        bloom: 0.8,
      },
    });
  }

  // ---- 6. One or two small motes drifting upward from the player on real buoyancy (negative gravity).
  const to0 = dest();
  const moteMaxLife = Math.min(0.18, Math.max(0.08, endRoom - 0.035));
  fx.sprites({
    name: 'motes', sprite: 'mote', at: tArrive, emit: 0.035, count: fx.p.motes * fx.intensity,
    life: [moteMaxLife * 0.7, moteMaxLife],
    from: { shape: 'box', w: 0.36 * popS, h: 0.22 * popS, at: [to0[0], to0[1] + 0.14 * popS] },
    dir: UP, spread: 0.55,
    speed: [1.35 * popS, 2.25 * popS],
    gravity: -3.6,
    drag: 0.95,
    size: [0.085, 0.14],
    sizeOver: keys([0, 0.3], [0.18, 1], [0.68, 0.78], [0.94, 0], [1, 0]),
    alphaOver: fade(0.06, 0.28),
    color: ['core', 'secondary', 'primary'],
    glow: 0.95,
  });

  // ---- 7. Small quick light flash at the player on collection.
  fx.light({
    name: 'light', pos: to0, color: 'primary', at: tArrive, dur: ringDur,
    intensity: keys([0, 0.95], [0.25, 0.75], [0.94, 0], [1, 0]),
    radius: 1.5 + 0.6 * popS,
  });

  // Quick, light, repeatable audio cues.
  fx.sound('whoosh', { at: tStart, volume: 0.22, pitch: 1.65 });
  fx.sound('pop', { at: tArrive, volume: 0.48, pitch: 1.25 });
}

export default defineEffect({
  id: 'pickup.item',
  title: 'Item pickup',
  category: 'pickup',
  kind: 'trail',
  objects: [],
  use: 'An ordinary item, ammo box or crafting material is collected: play where the item lay with target set to the player.',
  find: {
    en: ['item pickup', 'collect item', 'loot vacuum', 'ammo pickup', 'material collect', 'quick pickup', 'absorb drop'],
    zh: ['物品拾取', '道具收集', '拾取道具', '材料拾取', '弹药拾取'],
  },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.44,
  extent: 1.75,
  center: [0.95, 0.1],
  extentMax: 3.7,
  elemental: true,
  params: {
    travel: { default: 0.15, min: 0.08, max: 0.22, about: 'Seconds the bright dot takes to zip from where the item lay to the player.' },
    popSize: { default: 1, min: 0.5, max: 1.8, about: 'Size of the pop of light and thin ring when the item lands on the player.' },
    reach: { default: 1.7, min: 0.8, max: 3, about: 'Distance to the player along +x when the game passes no target, in units.' },
    curve: { default: 0.55, min: 0, max: 1, about: 'How far the zipping path bows into an arc; 0 flies straight to the player.' },
    tail: { default: 1, min: 0.2, max: 2, about: 'Length and width of the short tail trailing behind the zipping dot.' },
    originSize: { default: 1, min: 0.4, max: 1.8, about: 'Size of the soft glow where the item lay before it shrinks into the dot.' },
    motes: { default: 2, min: 0, max: 10, about: 'Number of small motes that drift upward after the pop at the player (0 for none).' },
  },
  variants: {
    ammo: {
      about: 'A crisp tactical ammo grab: snappy straight-line amber zip, tight compact pop and no drifting motes.',
      colors: ['#ff9c38', '#cc4b14', '#fff0b3'],
      params: { curve: 0.05, travel: 0.1, popSize: 0.85, tail: 0.7, motes: 0 },
    },
    material: {
      about: 'A gentle crafting-material gather: emerald-mint light curving high with a full tail and six drifting motes.',
      colors: ['#4ef2a1', '#189e68', '#e6fff2'],
      params: { curve: 0.88, travel: 0.2, tail: 1.5, motes: 6, popSize: 1.15 },
    },
    rare: {
      about: 'A vivid violet rare-drop collect: broad origin glow, big landing ring and a burst of diamond motes.',
      colors: ['#c05cff', '#6219d6', '#ffd6ff'],
      shapes: { mote: 'diamond' },
      params: { originSize: 1.45, popSize: 1.55, tail: 1.6, motes: 8 },
    },
    whisper: {
      about: 'A tiny, quiet rapid-vacuum pickup for dense drop streams: fast, compact, with minimal glow and quieter sound.',
      colors: ['#5c92d6', '#2e5594', '#dceeff'],
      blend: 'normal',
      speed: 1.35,
      volume: 0.45,
      params: { originSize: 0.72, popSize: 0.75, travel: 0.1, tail: 0.75, motes: 1 },
      parts: { origin: { opacity: 0.85 } },
    },
    energy: {
      about: 'A bright cyan energy cell absorbed along a high sweeping arc with a bold tail and brisk pop.',
      colors: ['#38e8ff', '#1668ff', '#e8fdff'],
      pitch: 1.2,
      params: { curve: 0.75, tail: 1.85, popSize: 1.25, motes: 4 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
