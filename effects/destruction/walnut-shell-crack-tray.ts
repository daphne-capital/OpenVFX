import { bump, clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { walnutMoundHeap, walnutSackMouth, walnutStoneTray } from '../../shapes/destruction-walnut-shell-crack-tray.ts';

type Params =
  | 'pourRate'
  | 'heapHeight'
  | 'trayWidth'
  | 'rollCount'
  | 'rollSpread'
  | 'nutSize'
  | 'sackHeight'
  | 'huskDust';

const UP = Math.PI / 2;
const DOWN = -Math.PI / 2;
const DURATION = 1.45;
const TRAY_Y = -0.35;

/** Shared builder for both normal and reduced-motion plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const pour = fx.p.pourRate;
  const heapH = fx.p.heapHeight;
  const trayW = fx.p.trayWidth;
  const rollSpread = fx.p.rollSpread;
  const nutS = fx.p.nutSize;
  const sackY = fx.p.sackHeight;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Pour finishes quicker at higher pourRate; mound builds in sync, rests on the stone, then clears BEFORE the tray closes.
  const pourDur = clamp01(0.62 / pour) * 0.85 + 0.18;
  const trayDur = 1.36;

  // ---- 1. Flat grey market stone tray (space: 'ground'): stays under the walnut pile until after the pile clears.
  const trayOpen = (u: number): number => {
    if (u < 0.08) return 0.45 + 0.55 * ease.outCubic(u / 0.08);
    if (u < 0.88) return 1;
    const s = 1 - ease.inCubic(clamp01((u - 0.88) / 0.12));
    return flat && s < 0.30 ? 0 : s;
  };
  fx.shape(walnutStoneTray, {
    name: 'stoneTray', dur: trayDur, space: 'ground', pos: [0, TRAY_Y],
    size: [trayW * 1.18, 0.74],
    color: 'secondary', color2: 'accent', color3: 'primary',
    glow: soft ? 0.14 : 0,
    alpha: flat ? 1 : keys([0, 0.3], [0.08, 1], [0.88, 1], [1, 0]),
    p: { open: trayOpen },
  });

  // ---- 2. Open burlap sack mouth hovering above the stone tray, tipping to pour the walnut stream.
  const sackDur = Math.min(1.02, pourDur + 0.20);
  const sackOpen = (u: number): number => {
    if (u < 0.15) return 0.38 + 0.62 * ease.outCubic(u / 0.15);
    if (u < 0.78) return 1;
    const s = 1 - ease.inCubic(clamp01((u - 0.78) / 0.22));
    return flat && s < 0.28 ? 0 : s;
  };
  fx.shape(walnutSackMouth, {
    name: 'sackMouth', dur: sackDur,
    pos: (u) => [-0.14 * (1 - 0.3 * u), sackY + (u > 0.78 ? 0.24 * ease.in((u - 0.78) / 0.22) : 0)],
    size: [0.68 * (0.85 + 0.15 * nutS), 0.68 * (0.85 + 0.15 * nutS)],
    color: 'accent', color2: 'core', color3: 'primary',
    glow: soft ? 0.24 : 0,
    alpha: flat ? 1 : keys([0, 0.3], [0.14, 1], [0.78, 1], [1, 0]),
    p: { open: sackOpen, tip: keys([0, 0.1], [0.22, 1], [0.75, 0.85], [1, 0]) },
  });

  // ---- 3. Growing bumpy mound of chunky walnuts sitting squarely on the stone tray (finishes cleanly before tray closes).
  const moundStart = 0.14;
  const moundDur = 1.14; // ends at 1.28 s while stoneTray stays open until 1.32 s
  const buildFrac = Math.min(0.60, pourDur / moundDur);
  const moundFill = (u: number): number => {
    if (u < buildFrac) return ease.outCubic(u / Math.max(0.05, buildFrac));
    if (u < 0.82) return 1;
    const s = 1 - ease.inCubic(clamp01((u - 0.82) / 0.18));
    return flat && s < 0.28 ? 0 : s;
  };
  const moundW = Math.min(trayW * 0.88, 1.25 * (0.78 + 0.22 * heapH));
  const moundH = 1.10 * (0.66 + 0.34 * heapH);
  fx.shape(walnutMoundHeap, {
    name: 'walnutHeap', at: moundStart, dur: moundDur,
    pos: [0, TRAY_Y + 0.58 * moundH], size: [moundW, moundH],
    color: 'primary', color2: 'core', color3: 'accent',
    glow: soft ? 0.28 : 0.08,
    alpha: flat ? 1 : keys([0, 0.5], [0.12, 1], [0.82, 1], [1, 0]),
    p: { fill: moundFill, height: clamp01((heapH - 0.2) / 1.55) * 0.85 + 0.50 },
  });

  // ---- 4. Stream of tumbling brown walnuts falling from the open sack mouth onto the heap under real downward gravity.
  const fallCount = Math.max(10, Math.round(20 * pour * k));
  const nutRadius = (soft ? 0.12 : pix ? 0.085 : 0.098) * nutS;
  fx.sprites({
    name: 'fallingNuts', at: 0.06, sprite: 'mote', count: fallCount, emit: pourDur * 0.84,
    life: [0.30, 0.44], from: { shape: 'box', w: 0.34, h: 0.12, at: [-0.05, sackY - 0.20] },
    dir: DOWN, spread: 0.42, speed: [calm ? 0.9 : 1.7, calm ? 1.5 : 2.8],
    gravity: calm ? 4.2 : 8.8, drag: 0.35,
    size: [nutRadius * 0.82, nutRadius * 1.18], aspect: pix ? [1.0, 1.25] : [1.15, 1.4],
    rot: pix ? 0 : [0, TAU], spin: calm || pix ? 0 : [-7, 7],
    sizeOver: flat ? keys([0, 0.7], [0.15, 1], [0.82, 0.85], [0.92, 0]) : keys([0, 0.6], [0.15, 1], [0.88, 0.85], [1, 0]),
    alphaOver: flat ? undefined : fade(0.05, 0.15),
    color: ['core', 'primary', 'primary'], glow: soft ? 0.45 : 0.08,
  });

  // ---- 5. Loose walnuts hopping off the pile flanks and rolling far across the stone tray, slowing under drag to rest.
  if (fx.p.rollCount >= 1) {
    const rollSpeed = (calm ? 1.9 : 3.9) * rollSpread * (0.75 + 0.25 * (trayW / 1.85));
    for (const dirAngle of [0.26, Math.PI - 0.26] as const) {
      fx.sprites({
        name: 'rollingNuts', at: 0.22, sprite: 'mote', count: Math.max(1, Math.round(fx.p.rollCount * 0.5 * k)),
        emit: Math.min(0.52, pourDur * 0.76), life: [0.50, 0.66],
        from: { shape: 'box', w: 0.55, h: 0.14, at: [0, TRAY_Y + 0.16] },
        dir: dirAngle, spread: 0.26, speed: [rollSpeed * 0.58, rollSpeed * 1.15],
        gravity: calm ? 1.0 : 2.1, drag: 2.25,
        size: [nutRadius * 0.88, nutRadius * 1.24], aspect: pix ? [1, 1.2] : [1.15, 1.38],
        rot: pix ? 0 : [0, TAU], spin: calm || pix ? 0 : [-8, 8],
        sizeOver: flat ? keys([0, 0.75], [0.14, 1], [0.76, 0.82], [0.86, 0]) : keys([0, 0.65], [0.14, 1], [0.82, 0.78], [1, 0]),
        alphaOver: flat ? undefined : fade(0.06, 0.28),
        color: ['accent', 'primary', 'secondary'], glow: soft ? 0.42 : 0.08,
      });
    }
  }

  // ---- 6. Fine dry husk dust puffs lifting gently from the rattling walnut pile (buoyant negative gravity).
  if (fx.p.huskDust >= 1) {
    const dustS = (soft ? 0.18 : 0.13) / Math.sqrt(fx.look.chunk);
    fx.sprites({
      name: 'huskDust', at: 0.16, sprite: 'puff', count: Math.round(fx.p.huskDust * k),
      emit: Math.min(0.56, pourDur * 0.76), life: [0.36, 0.50],
      from: { shape: 'box', w: moundW * 1.2, h: 0.22, at: [0, TRAY_Y + 0.16] },
      dir: UP, spread: 1.4, speed: [calm ? 0.35 : 0.65, calm ? 0.75 : 1.35],
      gravity: calm ? -0.45 : -1.05, drag: 1.5,
      size: [dustS * 0.75, dustS * 1.3],
      sizeOver: flat ? keys([0, 0.4], [0.22, 1], [0.72, 0.75], [0.82, 0]) : bump(0.32),
      rot: [0, TAU], spin: calm ? 0 : [-1.2, 1.2],
      alpha: flat ? 0.55 : 0.44, alphaOver: flat ? undefined : fade(0.12, 0.38),
      color: ['accent', 'secondary'], glow: 0.08,
    });
  }

  fx.light({
    name: 'walnutHeap', dur: trayDur, pos: [0, TRAY_Y + 0.4], color: 'primary',
    intensity: keys([0, 0.2], [0.22, 0.85], [0.80, 0.65], [1, 0]),
    radius: trayW * 1.8 + 1.0,
  });

  fx.sound('pop', { at: 0.12, volume: 0.48, pitch: 0.85 });
  fx.sound('hit', { at: 0.26, volume: 0.42, pitch: 1.15 });
  fx.sound('hit', { at: 0.44, volume: 0.34, pitch: 1.05 });
  if (!calm) {
    fx.feel({ at: 0.16, shake: 0.035 });
  }
}

export default defineEffect({
  id: 'destruction.walnut-shell-crack-tray',
  title: 'Walnut tray pour heap',
  category: 'destruction',
  kind: 'grains',
  objects: ['stoneTray', 'sackMouth'],
  source: 'walnut-shell-crack-tray/walnut-tray-pour-heap',
  use: 'An open burlap sack pours a rattling stream of walnuts onto a flat grey market stone: a bumpy mound builds up while loose nuts roll outward and slow to rest across the tray. Place on a stall table or ground.',
  find: {
    en: ['walnut pour', 'walnut tray', 'nut heap', 'sack pour', 'market stall', 'rolling nuts', 'stone tray', 'shell heap', 'burlap sack'],
    zh: ['核桃倾倒', '石盘核桃堆', '麻袋倒核桃', '滚落核桃', '集市石盘', '干果倾泻'],
  },
  events: ['item.drop', 'break.wood', 'pickup.item'],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  center: [0, 0.25],
  // At trayWidth 2.6 (slab quad 3.07), sackHeight 1.8 and rollSpread 1.65, all shapes and rolling nuts stay within 3.9 units.
  extentMax: 4.0,
  elemental: true,
  params: {
    pourRate: { default: 1.0, min: 0.5, max: 1.8, about: 'Speed and density of the walnut stream tumbling out of the open sack.' },
    heapHeight: { default: 1.0, min: 0.45, max: 1.75, about: 'Height and fullness of the bumpy walnut pile built on the stone tray.' },
    trayWidth: { default: 1.85, min: 1.1, max: 2.6, about: 'Half-width of the flat grey market stone tray in units.' },
    rollCount: { default: 16, min: 0, max: 34, about: 'Number of loose walnuts rolling outward from the heap across the tray; 0 for none.' },
    rollSpread: { default: 1.0, min: 0.5, max: 1.65, about: 'How far outward the rolling walnuts scatter across the stone before slowing to rest.' },
    nutSize: { default: 1.0, min: 0.6, max: 1.5, about: 'Size of the tumbling and rolling walnuts.' },
    sackHeight: { default: 1.25, min: 0.85, max: 1.8, about: 'Height in units above the stone tray where the burlap sack mouth opens.' },
    huskDust: { default: 10, min: 0, max: 24, about: 'Fine dry husk dust puffs rising from the rattling walnut heap; 0 for none.' },
  },
  variants: {
    harvestSack: {
      about: 'A generous autumn market pour: warm chestnut walnuts piling high on a cool slate slab with lively rolling nuts.',
      colors: ['#b56c35', '#545b66', '#e6b873'],
      params: { pourRate: 1.35, heapHeight: 1.35, rollCount: 24 },
    },
    roastedShell: {
      about: 'Dark roasted walnut shells tumbling swiftly over a warm sandstone slab with crisp amber husk dust.',
      colors: ['#8c451c', '#5e4b3c', '#f0a848'],
      params: { pourRate: 1.6, huskDust: 20, nutSize: 1.2 },
    },
    smallSample: {
      about: 'A modest tasting handful poured onto a compact stone tray with a low mound and few rolling nuts.',
      params: { trayWidth: 1.2, heapHeight: 0.55, rollCount: 6, pourRate: 0.75 },
      volume: 0.7,
    },
    wideStall: {
      about: 'A broad market-stall stone catching a vigorous pour whose walnuts roll far across the slab.',
      params: { trayWidth: 2.45, rollSpread: 1.5, rollCount: 30, heapHeight: 1.3 },
      volume: 1.15,
    },
    boardStoneSpill: {
      about: 'Loose slate pebbles spill from a pouch and scatter both ways across a broad wooden board.',
      colors: ['#8399b0', '#445162', '#c7d5df'],
      glow: 0,
      params: { pourRate: 0.8, trayWidth: 1.85, rollCount: 18, rollSpread: 1.15, nutSize: 1.5, sackHeight: 1.16, huskDust: 0 },
      parts: {
        walnutHeap: { off: true },
        fallingNuts: { size: 1.1 },
        rollingNuts: { size: 1.15 },
        stoneTray: { colors: ['#875137', '#c38f59', '#f3c88e'] },
        sackMouth: { colors: ['#503624', '#936442', '#b7895a'] },
      },
    },
    cleanTray: {
      about: 'A tidy walnut pour with no loose husk dust, showing only the burlap sack, tumbling stream and rolling nuts.',
      params: { huskDust: 0, rollCount: 18, pourRate: 1.1 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
