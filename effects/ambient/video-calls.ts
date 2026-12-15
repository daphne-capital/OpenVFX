import { clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { callTile } from '../../shapes/ambient-tile.ts';

type Params = 'tileCount' | 'stage' | 'gutter' | 'slideSpeed' | 'roundness' | 'person' | 'joinGlow' | 'pings';

/** Seconds the whole play lasts. */
const LENGTH = 2.2;
/** The share of a tile's quad that its rounded rectangle fills: the rest is room for its glow. */
const INNER = 0.9;
/** Padding of the stage panel round the tiles, in units. */
const PAD = 0.12;

interface Rect { x: number; y: number; w: number; h: number }

/**
 * The grid for `n` tiles on a stage `hw` by `hh` (half-sizes): rows of `ceil(sqrt n)` tiles, the first row shorter and
 * its tiles wider, so a tile that joins goes into the bottom row and the rows above it stay as they are, each inset by half the gutter on every side. w and h are half-sizes.
 */
function layout(n: number, hw: number, hh: number, gutter: number): Rect[] {
  const cols = Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / cols);
  const out: Rect[] = [];
  for (let r = 0; r < rows; r++) {
    const count = r === 0 ? n - cols * (rows - 1) : cols;
    for (let c = 0; c < count; c++) {
      const cw = (2 * hw) / count;
      const ch = (2 * hh) / rows;
      out.push({ x: -hw + (c + 0.5) * cw, y: hh - (r + 0.5) * ch, w: Math.max(0.05, cw / 2 - gutter / 2), h: Math.max(0.05, ch / 2 - gutter / 2) });
    }
  }
  return out;
}

/** Both versions share one builder; `calm` is the reduced-motion one: the same slide, softer, with no sparks or ring. */
function make(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const n = Math.round(p.tileCount);
  const hw = p.stage;
  const hh = p.stage * 0.57;
  const speed = p.slideSpeed * (calm ? 0.75 : 1);
  const before = layout(n, hw, hh, p.gutter);
  const after = layout(n + 1, hw, hh, p.gutter);
  const slot = after[n] as Rect;
  // Seconds: the tiles start to slide at 0.15, the new tile opens as they settle.
  const t0 = 0.15;
  const slide = 0.7 / speed;
  const opens = t0 + 0.4 / speed;
  const openFor = 0.5 / speed;
  const out = keys([0, 1], [(LENGTH - 0.45) / LENGTH, 1], [1, 0]);
  const arrive = keys([0, 0], [(calm ? 0.4 : 0.12) / LENGTH, 1]);
  const shell = (u: number): number => Math.min(out(u), arrive(u));
  const eased = (u: number, from: number, len: number): number => ease.smooth(clamp01((u * LENGTH - from) / len));
  const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
  const common = { dur: LENGTH, loop: false as const };
  const q = (v: number): number => v / INNER;

  // The stage the tiles sit on.
  fx.shape(callTile, {
    ...common, name: 'stage', size: [(u) => q(hw + PAD) * shell(u), (u) => q(hh + PAD) * shell(u)], color: 'primary', color2: 'secondary', color3: 'secondary',
    alpha: (u) => 0.45 * shell(u), glow: 0.3, p: { round: 0.08, rim: 0.012, person: 0, who: 0 },
  });
  // The tiles already in the call slide inward to their new places.
  before.forEach((a, i) => {
    const b = after[i] as Rect;
    const at = (u: number): number => eased(u, t0, slide);
    fx.shape(callTile, {
      ...common, name: 'tiles',
      pos: (u): Vec2 => [mix(a.x, b.x, at(u)) * shell(u), mix(a.y, b.y, at(u)) * shell(u)],
      size: [(u) => q(mix(a.w, b.w, at(u))) * shell(u), (u) => q(mix(a.h, b.h, at(u))) * shell(u)],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.7, alpha: shell,
      p: { round: p.roundness, rim: 0.07, person: p.person, who: i + 1 },
    });
  });
  // The new square opens in the corner of the last row.
  fx.shape(callTile, {
    ...common, name: 'newTile', pos: (u): Vec2 => [slot.x * shell(u), slot.y * shell(u)],
    size: [(u) => q(slot.w) * shell(u) * ease.outCubic(clamp01((u * LENGTH - opens) / openFor)), (u) => q(slot.h) * shell(u) * ease.outCubic(clamp01((u * LENGTH - opens) / openFor))],
    color: 'core', color2: 'secondary', color3: 'primary', glow: 1, alpha: shell,
    p: { round: p.roundness, rim: 0.09, person: p.person, who: n + 7 },
  });
  if (!calm) {
    // A ring of light that spreads from the new tile as it opens, and a few sparks.
    if (p.joinGlow > 0.05) {
      fx.shape(ring, {
        name: 'join', at: opens + 0.05, dur: 0.5, size: Math.max(slot.w, slot.h) * 2.2, pos: [slot.x, slot.y], color: 'core', color2: 'primary',
        alpha: fall(0.2, ease.out), glow: 1,
        p: { radius: ramp(0.3, 0.95, ease.outCubic), width: ramp(0.12, 0.02, ease.out), bloom: p.joinGlow },
      });
    }
    if (p.pings >= 1) {
      fx.sprites({
        name: 'join', at: opens + 0.1, sprite: 'spark', count: p.pings * Math.sqrt(fx.intensity), emit: 0.12, life: [0.3, 0.6],
        from: { shape: 'ring', r: Math.min(slot.w, slot.h) * 0.9, at: [slot.x, slot.y] }, speed: [1, 3], drag: 3, size: [0.05, 0.09], aspect: [2, 3.5],
        sizeOver: fall(0.3), color: ['core', 'accent', 'primary'], glow: 1,
      });
    }
  }
  fx.sound('pop', { at: opens, volume: 0.6 });
}

export default defineEffect({
  id: 'ambient.video-calls',
  title: 'Video call join',
  category: 'ambient',
  use: 'Someone joins a video call or a lobby: the tiles slide inward and a new square opens in the corner. Play it centred on the grid of faces or panels.',
  find: {
    en: ['video call', 'tile grid', 'participant joins', 'mosaic reflow', 'gallery view', 'lobby join', 'panel layout', 'user joined'],
    zh: ['视频通话', '加入会议', '平铺布局', '成员加入', '画面网格'],
  },
  events: ['ui.confirm', 'ui.ready'],
  timing: 'once',
  duration: LENGTH,
  extent: 3.2,
  extentMax: 4.2,
  params: {
    tileCount: { default: 4, min: 2, max: 8, about: 'Tiles already in the call before the new one joins, rounded to a whole number: 4 slide into a grid of five.' },
    stage: { default: 2.8, min: 1.6, max: 3.6, about: 'Half the width of the grid of tiles, in units; the grid is a little over half as high as it is wide.' },
    gutter: { default: 0.14, min: 0.04, max: 0.35, about: 'The gap between neighbouring tiles, in units.' },
    slideSpeed: { default: 1, min: 0.5, max: 2, about: 'How fast the tiles slide and the new tile opens: 0.5 a slow glide, 2 a quick snap.' },
    roundness: { default: 0.25, min: 0.05, max: 0.5, about: 'How round the tiles\' corners are: 0.05 nearly square, 0.5 a pill.' },
    person: { default: 1, min: 0, max: 1.4, about: 'Size of the head and shoulders in each tile; 0 for empty tiles.' },
    joinGlow: { default: 1, min: 0, max: 2, about: 'Strength of the ring of light round the new tile as it opens; 0 for none.' },
    pings: { default: 10, min: 0, max: 30, about: 'Sparks thrown off the new tile as it opens; 0 for none.' },
  },
  variants: {
    meeting: {
      about: 'A calm office call in cool blue: big tiles with square corners and a wide gap.',
      colors: ['#4aa3ff', '#1b3a66', '#bcd8ff', '#ffffff'], params: { roundness: 0.1, gutter: 0.25 },
    },
    party: {
      about: 'A lively game-night call: pill-shaped tiles, a quick snap and a burst of sparks.',
      colors: ['#ff5ec8', '#5b2a86', '#ffd84a', '#ffffff'], params: { roundness: 0.5, slideSpeed: 1.8, pings: 26, joinGlow: 1.6 },
    },
    crowd: {
      about: 'A big webinar: many small tiles close together, joined by one more.',
      params: { tileCount: 8, stage: 3.4, gutter: 0.06, person: 0.8 }, parts: { stage: { off: true } },
    },
    quiet: {
      about: 'A hushed join: a slow glide with no ring or sparks and empty tiles.',
      params: { slideSpeed: 0.6, joinGlow: 0, pings: 0, person: 0 }, parts: { join: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
