import { clamp01, defineEffect, ease, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { sandBed, shipHull } from '../../shapes/ambient-shipwrecks.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param = 'sinkSpeed' | 'silt' | 'climb' | 'hullSize' | 'tilt' | 'bury' | 'berm' | 'bubbles';

// The whole play in seconds: the hull comes down and settles, rests in its bed, then silt closes over it.
const DURATION = 3.7;
// How long the hull takes to materialise out of the murk at the start, and to come apart at the end.
const INTRO = 0.5;
const OUT_LEN = 0.7;
// How far above its resting place the hull starts, in units.
const DROP = 1.3;

/**
 * The whole settling. `calm` is the reduced-motion version: the hull is already level and simply rests into its bed
 * while a thin skin of silt rises, with no tilting fall.
 */
function settle(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const hs = fx.p.hullSize;
  // How long the hull takes to come to rest; the silt, the bed and the ending are timed from it.
  const rest = 2 / fx.p.sinkSpeed;
  const out = Math.min(2.7, Math.max(1.9, rest + 0.35));
  // The square the hull and its bed are drawn in: wide enough for the hull, tall enough for the hull's fall.
  const W = 2.5 * hs + 0.8;
  const top = DROP + 2.3 * hs + 0.2;
  const cy = (top - 1) / 2;
  const Hq = (top + 1) / 2;
  // Where the hull's centre comes to rest, in units above the sand: the keel buried by `bury` of the hull's depth.
  const restY = 0.5 * hs - fx.p.bury * 0.9 * hs;
  const tilt = calm ? 0 : fx.p.tilt;
  const t = (u: number): number => u * DURATION;
  const progress = (u: number): number => clamp01(t(u) / rest);
  // The hull comes down fast and slows into the sand.
  const height = (u: number): number => restY + (calm ? 0 : DROP * (1 - ease.outCubic(progress(u))));
  // Stern first: the bow lifts as the stern sinks, then comes slowly down until the keel lies flat.
  const lean = (u: number): number => {
    const p = progress(u);
    if (tilt === 0) return 0;
    return tilt * (p < 0.45 ? 0.55 + 0.45 * ease.smooth(p / 0.45) : 1 - ease.smooth((p - 0.45) / 0.55));
  };
  const gone = (u: number): number => {
    const s = t(u);
    const dissolve = ease.inOut(clamp01((s - out) / OUT_LEN));
    const arrive = 1 - ease.smooth(clamp01(s / INTRO));
    return Math.max(dissolve, calm ? 0 : arrive);
  };
  const endAlpha = keys([0, 1], [0.985, 1], [1, 0]);
  const size: [number, number] = [W, Hq];
  const contact = 0.3 * rest;

  // ---- the hull. The bed is drawn after it, so whatever is buried in the sand is hidden by the sand.
  fx.shape(shipHull, {
    name: 'hull', pos: [0, cy], size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.3, alpha: endAlpha,
    p: { hx: 0, hy: (u) => height(u) - cy, tilt: lean, hs, fade: gone },
  });
  // The bed of sand it comes down into, with a berm that heaps up along the hull as it settles. It dissolves with the hull.
  fx.shape(sandBed, {
    name: 'bed', pos: [0, cy], size, color: 'accent', color2: 'secondary', color3: 'core', glow: 0.2, alpha: endAlpha,
    p: {
      sand: -cy, width: 0.96 * W, bx: 1.45 * hs + 0.2, fade: gone,
      berm: (u) => fx.p.berm * ease.smooth(clamp01((t(u) - contact) / (rest - contact + 0.3))),
    },
  });

  // ---- a glow of the water the hull lights up, in soft themes
  if (soft) {
    fx.shape(glow, {
      name: 'glow', at: INTRO, dur: DURATION - INTRO, pos: [0, 0.6 * hs + 0.2], size: [1.8 * hs + 0.4, 1.1 * hs + 0.3], color: 'secondary', color2: 'primary', glow: 1,
      alpha: (u) => 0.22 * ease.smooth(clamp01(u / 0.2)) * (1 - ease.smooth(clamp01((t(u) + INTRO - out) / OUT_LEN))), p: { power: 1.7, radius: 0.85 },
    });
  }

  // ---- the silt: a ring that runs out along the sand where the stern lands, and a cloud that climbs the hull's sides
  const reachRing = 1.9 * hs + 0.6;
  if (flat) {
    fx.shape(solidRing, {
      name: 'silt', at: contact, dur: 0.9, space: 'ground', size: reachRing, color: 'accent', color2: 'secondary', color3: 'core', glow: 0,
      p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.09 * chunk, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'silt', at: contact, dur: 1.1, space: 'ground', size: reachRing * 1.2, color: 'accent', color2: 'secondary', color3: 'core', glow: 0.5,
      alpha: keys([0, 0], [0.15, 0.7], [1, 0]), p: { radius: ramp(0.15 / 1.2, 0.9 / 1.2, ease.outCubic), width: ramp(0.12 / 1.2, 0.03 / 1.2), bloom: 0.5 },
    });
  }
  const climb = fx.p.climb;
  const cloudSize: [number, number] = [0.22 * (0.7 + 0.5 * hs), 0.38 * (0.7 + 0.5 * hs)];
  const rise = (a: number, b: number): [number, number] => [a * climb, b * climb];
  // The first silt climbs the sides while the hull is settling.
  fx.sprites({
    name: 'silt', sprite: 'puff', at: contact, count: fx.p.silt * 0.7 * n * (calm ? 0.6 : 1), emit: Math.max(0.4, rest - contact), life: [0.8, 1.3],
    from: { shape: 'box', w: 2.3 * hs + 0.3, h: 0.1, at: [0, 0.05] }, dir: Math.PI / 2, spread: 1, speed: rise(0.4, 1.1), drag: 1.3, gravity: -0.3 * climb,
    size: cloudSize, sizeOver: keys([0, 0.4], [0.5, 1], [1, 0.9]), rot: [0, 6.28], spin: [-0.5, 0.5], wobble: { amp: 0.1, freq: 1.2 },
    color: ['accent', 'secondary'], alpha: 0.6, alphaOver: keys([0, 0], [0.15, 1], [0.6, 0.8], [1, 0]), glow: 0.15,
  });
  // The last silt closes over what is left as the hull comes apart.
  fx.sprites({
    name: 'silt', sprite: 'puff', at: out - 0.1, count: fx.p.silt * 0.5 * n * (calm ? 0.6 : 1), emit: 0.4, life: [0.45, 0.7],
    from: { shape: 'box', w: 1.9 * hs + 0.3, h: 0.5 * hs + 0.1, at: [0, 0.4 * hs] }, dir: Math.PI / 2, spread: 2, speed: rise(0.3, 0.9), drag: 1.5, gravity: -0.2 * climb,
    size: [cloudSize[0] * 1.2, cloudSize[1] * 1.2], sizeOver: keys([0, 0.5], [0.4, 1], [1, 0]), rot: [0, 6.28], spin: [-0.5, 0.5],
    color: ['secondary', 'accent'], alpha: 0.8, alphaOver: keys([0, 0], [0.2, 1], [0.6, 0.9], [1, 0]), glow: 0.15,
  });

  // ---- bubbles escaping the hull as it sinks
  if (fx.p.bubbles >= 1) {
    fx.sprites({
      name: 'bubbles', sprite: 'mote', at: INTRO, count: fx.p.bubbles * n, emit: Math.max(0.6, rest - INTRO), life: [0.7, 1.2],
      from: { shape: 'box', w: 1.6 * hs, h: 0.3 * hs, at: [0, 0.3 * hs] }, dir: Math.PI / 2, spread: 0.6, speed: [0.2, 0.7], drag: 0.8, gravity: -1.1,
      size: [0.05, 0.1], sizeOver: keys([0, 0.5], [0.15, 1], [0.8, 0.9], [1, 0]), wobble: { amp: 0.08, freq: 1.8 },
      color: ['core', 'core', 'accent'], glow: 1,
    });
  }

  fx.light({
    name: 'glow', at: INTRO, dur: DURATION - INTRO, pos: [0, 0.6 * hs + 0.4], color: 'secondary', radius: 3.4 * hs + 1,
    intensity: (u) => 0.55 * ease.smooth(clamp01(u / 0.2)) * (1 - ease.smooth(clamp01((t(u) + INTRO - out) / OUT_LEN))),
  });
  fx.sound('whoosh', { volume: 0.5 });
  fx.sound('heavy', { at: contact, volume: 0.6 });
  if (fx.p.bubbles >= 1) fx.sound('pop', { at: rest * 0.7, volume: 0.35 });
}

export default defineEffect({
  id: 'ambient.shipwrecks',
  title: 'Shipwrecks',
  category: 'ambient',
  kind: 'debris',
  objects: ['hull', 'bed'],
  use: 'A wreck comes to rest on the seabed: the hull settles stern first into the sand while a ring of silt climbs its sides. Play it where the wreck will lie.',
  find: {
    en: ['shipwreck', 'wreck', 'sunken ship', 'ship sinking', 'hull settles', 'seabed', 'silt cloud', 'sand settle', 'underwater ruin', 'sunk'],
    zh: ['沉船', '船骸', '海底沉船', '沉没', '泥沙', '海床', '淤泥'],
  },
  events: ['spawn'],
  timing: 'once',
  duration: DURATION,
  extent: 3,
  center: [0, 1.1],
  extentMax: 5.4,
  params: {
    sinkSpeed: { default: 1, min: 0.8, max: 2, about: 'How fast the hull comes down and settles: 2 drops it in half the time, 0.8 lets it drift down slowly.' },
    silt: { default: 18, min: 0, max: 44, about: 'How much silt the settling stirs up and climbs its sides; 0 for none.' },
    climb: { default: 1, min: 0.5, max: 2, about: 'How high the silt climbs up the hull, as a share of the usual height.' },
    hullSize: { default: 0.9, min: 0.6, max: 1.5, about: 'Size of the hull; 0.9 is a ship about three units long.' },
    tilt: { default: 0.32, min: 0, max: 0.6, about: 'How far the bow lifts, in radians, as the stern sinks first; 0 settles level.' },
    bury: { default: 0.3, min: 0.1, max: 0.85, about: 'How deep the keel sinks into the sand, as a share of the hull\'s depth.' },
    berm: { default: 0.8, min: 0, max: 1.5, about: 'How high the sand heaps along the ends of the hull; 0 leaves a flat bed.' },
    bubbles: { default: 10, min: 0, max: 30, about: 'Bubbles escaping the hull as it sinks; 0 for none.' },
  },
  variants: {
    deep: {
      about: 'A deep-sea wreck: a cold blue gloom, a slow descent and a thick bed of silt.',
      colors: ['#4aa8d8', '#1d4f86', '#8fe3ff', '#d8f8ff'], params: { sinkSpeed: 0.8, silt: 40, climb: 1.5, bury: 0.6 },
    },
    swamp: {
      about: 'A swamp wreck: murky green timbers sinking low into the mud, no bubbles of light.',
      colors: ['#7a9a3a', '#3f5a1e', '#c8c85a', '#eef0b0'], params: { bury: 0.75, silt: 34, berm: 1.4, bubbles: 22 },
    },
    skiff: {
      about: 'A little skiff: a small hull that drops fast and settles level with a light puff of silt.',
      scale: 0.7, params: { hullSize: 0.7, sinkSpeed: 1.6, tilt: 0.12, silt: 12, bubbles: 4 },
    },
    stormed: {
      about: 'A storm wreck: a big hull crashing down at a steep tilt in a heavy cloud of silt.',
      params: { hullSize: 1.2, tilt: 0.55, sinkSpeed: 1.5, silt: 44, climb: 1.6 }, shake: 0.5,
    },
    gilded: {
      about: 'A treasure wreck: golden timbers and glints in the water, with no silt cloud at the end.',
      colors: ['#e9b93a', '#8a5a14', '#fff0a0', '#ffffff'], params: { bubbles: 26, berm: 0.6 }, parts: { silt: { off: true } },
    },
    sandSwirl: {
      about: 'Swirling underwater sand clouds billowing in a current, with rising bubbles and no wreck.',
      colors: ['#389ab8', '#b48f52', '#ebd092', '#dff8ff'], density: 1.4, intensity: 1.2, wind: 2.2,
      params: { hullSize: 0.9, sinkSpeed: 1.5, silt: 44, climb: 2, bubbles: 14 },
      parts: { hull: { off: true }, bed: { off: true }, glow: { alpha: 0.75 }, silt: { size: 1.2 } },
    },
    sandFurrow: {
      about: 'An underwater sand furrow heaping up along the seabed with a low plume of silt and bubbles.',
      colors: ['#3d8c9e', '#8d7248', '#d4b982', '#e4f4f6'],
      params: { hullSize: 0.9, sinkSpeed: 1.7, berm: 1.5, silt: 18, climb: 0.55, bubbles: 9 },
      parts: { hull: { off: true }, glow: { alpha: 0.5 } },
    },
    siltPuff: {
      about: 'A small underwater silt cloud puffing gently off the seabed with a few tiny bubbles.',
      colors: ['#2a7a8e', '#58665a', '#a69a70', '#d0f2f8'], scale: 0.78, speed: 1.25, density: 1.4, intensity: 1.25,
      params: { hullSize: 0.6, sinkSpeed: 1.8, silt: 36, climb: 1.05, bubbles: 7 },
      parts: { hull: { off: true }, bed: { off: true }, glow: { alpha: 0.45 }, silt: { size: 1.3, blend: 'normal' } },
    },
    sandRise: {
      about: 'A rising underwater sand cloud billowing straight up from the seabed with bubbles and no wreck.',
      colors: ['#2b8cb0', '#d2ab68', '#f5e2b2', '#e8fbff'], density: 1.6, intensity: 1.4, gravity: 3.5,
      params: { hullSize: 0.75, sinkSpeed: 1.5, silt: 44, climb: 2, bubbles: 22 },
      parts: {
        hull: { off: true }, bed: { off: true },
        glow: { colors: ['#2ca4cc', '#125a7a'], alpha: 0.95 },
        silt: { size: 1.2, blend: 'normal' },
      },
    },
    moteCurrent: {
      about: 'Fine blue-green specks swirl upward and drift sideways in an underwater current.',
      colors: ['#105774', '#1195ad', '#0f82ac', '#3bdfcb'], wind: 3.6, gravity: 3, speed: 0.78, density: 1.9, intensity: 1.3, scale: 1.4,
      params: { hullSize: 1.1, sinkSpeed: 0.9, bubbles: 30, silt: 0 },
      parts: {
        hull: { off: true }, bed: { off: true }, silt: { off: true },
        glow: { size: 1.25, blend: 'normal' }, bubbles: { size: 1.25, blend: 'normal' },
      },
    },
    settlingMud: {
      about: 'A brown cloud of underwater mud billows out and settles back toward the seabed.',
      colors: ['#246179', '#69402a', '#b77b4d', '#c4e7eb'], gravity: -10, speed: 0.7, density: 1.8, intensity: 1.5, glow: 0.25,
      params: { hullSize: 0.75, sinkSpeed: 2, silt: 44, climb: 2, bubbles: 0 },
      parts: {
        hull: { off: true }, bed: { off: true }, glow: { colors: ['#287e8a', '#154965'], alpha: 0.95 },
        silt: { size: 1.75, blend: 'normal' },
      },
    },
    sandFan: {
      about: 'Puffs of pale sand fan out from the seabed as small bubbles rise through them.',
      colors: ['#1c7392', '#ac834e', '#f3d69c', '#c7f5ff'], gravity: 3.5, speed: 1.05, density: 1.65, intensity: 1.35,
      params: { hullSize: 0.6, sinkSpeed: 2, silt: 44, climb: 2, bubbles: 10 },
      parts: {
        hull: { off: true }, bed: { off: true }, glow: { colors: ['#259bb0', '#105677'], alpha: 0.65 },
        silt: { size: 1.05, blend: 'normal' }, bubbles: { size: 0.75 },
      },
    },
  },
  build(fx) {
    settle(fx, false);
  },
  reduced(fx) {
    settle(fx, true);
  },
  source: 'shipwrecks/keel-settles-slowly',
});
