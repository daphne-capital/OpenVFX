import { defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { doorGap, doorWedge } from '../../shapes/ambient-door.ts';

type Params = 'sliver' | 'spread' | 'reach' | 'height' | 'dust' | 'dustGlow' | 'tiles' | 'flicker';

// Two seconds: a whole number of drawings in the stepped themes, so the loop never stutters.
const PERIOD = 2;
// Seconds the door takes to swing to its sliver and the light to run out across the floor.
const OPEN = 0.5;
// Seconds the door takes to close again after stop().
const RELEASE = 0.7;
// The wedge's length inside its quad, in quad half-sizes (the shape draws 1.8 of them from its left edge).
const LEN = 1.8;
// A gap's slab inside its quad: half-width and half-height, as shares of the quad half-size.
const GAP_W = 0.5;
const GAP_H = 0.9;

/** Both versions share one builder; `calm` is the reduced-motion one: the light holds steady, the dust is thinner. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.reach;
  const H = fx.p.height;
  const s = fx.p.sliver;
  const soft = fx.look.edge > 0.2;
  const tanS = Math.tan((fx.p.spread * Math.PI) / 180);
  const Q = R / LEN;
  const w0 = (0.5 * s) / Q;
  const tiles = fx.p.tiles;
  const flicker = calm ? 0 : fx.p.flicker;
  const wedgeAt: [number, number] = [0.9 * Q, 0];
  const gapAt: [number, number] = [0, H / 2];
  const gapSize: [number, number] = [s / (2 * GAP_W), H / (2 * GAP_H)];
  const wave = (u: number): number => 1 + 0.07 * flicker * Math.sin(u * TAU * 3);
  const wedge = { w0, tan: tanS, tiles };
  const gap = { width: GAP_W, height: GAP_H };

  // ---- Opening: the gap swings to its sliver and the light runs out across the floor to its full reach.
  fx.shape(doorGap, {
    name: 'gap', loop: false, dur: OPEN, pos: gapAt, size: gapSize, color: 'core', color2: 'secondary', glow: 0.2,
    p: { ...gap, open: ramp(0, 1, ease.outCubic) },
  });
  fx.shape(doorWedge, {
    name: 'wedge', loop: false, dur: OPEN, pos: wedgeAt, size: Q, space: 'ground', color: 'primary', color2: 'core', color3: 'accent', glow: 0.6,
    p: { ...wedge, grow: ramp(0.02, 1, ease.outCubic), flick: 1 },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'doorglow', loop: false, dur: OPEN, pos: [0.15, 0.3 * H], size: ramp(0.2, 1, ease.outCubic), color: 'primary', color2: 'core', glow: 1, alpha: 0.55,
      p: { radius: 1 },
    });
  }

  // ---- Standing: the sliver of dark, the wedge flickering a little, dust turned gold where the light falls.
  fx.shape(doorGap, {
    name: 'gap', at: OPEN, pos: gapAt, size: gapSize, color: 'core', color2: 'secondary', glow: 0.2,
    p: { ...gap, open: 1 }, close: { size: keys([0, 1], [0.85, 1], [1, 0]), p: { open: ramp(1, 0, ease.in) } },
  });
  fx.shape(doorWedge, {
    name: 'wedge', at: OPEN, pos: wedgeAt, size: Q, space: 'ground', color: 'primary', color2: 'core', color3: 'accent', glow: 0.6,
    p: { ...wedge, grow: 1, flick: wave },
    close: { size: keys([0, 1], [0.85, 1], [1, 0]), p: { grow: ramp(1, 0.02, ease.in) } },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'doorglow', at: OPEN, pos: [0.15, 0.3 * H], size: 1, color: 'primary', color2: 'core', glow: 1, alpha: 0.55,
      p: { radius: 1 }, close: { size: keys([0, 1], [0.8, 0.8], [1, 0]) },
    });
  }
  const bandW = 0.8 * R;
  const bandH = 2 * (0.5 * s + 0.3 * R * tanS) * 0.8;
  const dustCount = (calm ? 0.5 : 1) * fx.p.dust * fx.intensity;
  fx.sprites({
    name: 'dust', at: OPEN, sprite: 'mote', rate: dustCount, life: [0.6, 1], from: { shape: 'box', w: bandW, h: bandH, at: [0.5 * R, 0.5 * s] },
    speed: [0.05, 0.25], gravity: -0.3, drag: 1, size: [0.05, 0.09].map((v) => v * fx.p.dustGlow) as [number, number],
    sizeOver: keys([0, 0.2], [0.2, 1], [1, 0.3]), alphaOver: fade(0.15, 0.3), color: ['gold', 'core', 'accent'], glow: 1,
    close: { size: keys([0, 1], [0.35, 0]) },
  });
  fx.sprites({
    name: 'glints', at: OPEN, sprite: 'flare', rate: 0.3 * dustCount * fx.p.dustGlow, life: [0.3, 0.5],
    from: { shape: 'box', w: bandW, h: bandH, at: [0.5 * R, 0.5 * s] }, speed: 0,
    size: [0.1, 0.17].map((v) => v * fx.p.dustGlow) as [number, number], sizeOver: keys([0, 0], [0.3, 1], [1, 0]), color: ['core', 'gold'], glow: 1,
    close: { size: keys([0, 1], [0.35, 0]) },
  });
  fx.light({
    name: 'light', pos: [0.35 * R, 0], color: 'primary', intensity: (u) => 0.9 * wave(u), radius: R,
    close: { alpha: keys([0, 1], [0.85, 0.6], [1, 0]) },
  });

  fx.sound('sweep', { volume: 0.5 });
  fx.sound('whoosh', { when: 'stop', volume: 0.4 });
}

export default defineEffect({
  id: 'ambient.portals',
  title: 'Door left ajar',
  category: 'ambient',
  use: 'A door stands open a crack and a thin wedge of light spreads across the floor with gold dust turning in it; start it where the door stands, then stop it when the door shuts. Points along +x.',
  find: {
    en: ['door ajar', 'light through a door', 'light wedge', 'doorway light', 'open door', 'light spill', 'crack of light', 'hallway light', 'god rays floor'],
    zh: ['门缝光', '半开的门', '光楔', '门缝', '走廊灯光', '尘埃光束'],
  },
  events: ['spawn.portal'],
  source: 'portals/door-left-ajar',
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  extent: 2.2,
  center: [1.5, 0.8],
  extentMax: 4.2,
  params: {
    sliver: { default: 0.3, min: 0.1, max: 0.5, about: 'Width of the opening, in units: 0.1 a hair, 0.5 a door open a hand wide.' },
    spread: { default: 22, min: 8, max: 25, about: 'How wide the wedge fans out across the floor, in degrees either side.' },
    reach: { default: 3, min: 1.5, max: 5, about: 'How far the light runs across the floor, in units.' },
    height: { default: 2.2, min: 1.2, max: 3.2, about: 'Height of the door gap, in units.' },
    dust: { default: 14, min: 0, max: 40, about: 'Specks of dust turning in the light per second; 0 for none.' },
    dustGlow: { default: 1, min: 0.5, max: 2, about: 'Size of the dust and how many of it flare up bright; 2 is twice as big and twice as glinting.' },
    tiles: { default: 4, min: 0, max: 8, about: 'Floor tile joints seen through the light; 0 for a bare floor.' },
    flicker: { default: 1, min: 0, max: 2, about: 'How much the light flickers; 0 holds it steady.' },
  },
  variants: {
    candle: {
      about: 'A warm candle-lit hallway: amber light, a broad wedge and plenty of drifting dust.',
      colors: ['#ffb347', '#a8431a', '#ffe9a8'], params: { spread: 25, dust: 26, flicker: 1.8 },
    },
    moonlit: {
      about: 'A cold, steady blue sliver of moonlight: narrow, long, with a few slow specks.',
      colors: ['#7aa8ff', '#1f2f6e', '#d6e4ff'], params: { sliver: 0.12, spread: 10, reach: 4.5, dust: 6, flicker: 0 }, speed: 0.7,
    },
    flung: {
      about: 'A door thrown wide: a broad, short fan of light with a wide gap and heaps of dust.',
      params: { sliver: 0.5, spread: 25, reach: 2, dust: 36, dustGlow: 1.5, tiles: 6 },
    },
    bare: {
      about: 'Just the light: no gap, no dust, no tile joints, a clean wedge for a stage or a menu.',
      params: { tiles: 0, dust: 0 }, parts: { gap: { off: true } },
    },
    eerie: {
      about: 'A green glow from a room that should be empty: a thin wedge that shivers, with few bright motes.',
      colors: ['#7dff9a', '#0c3b22', '#e2ffe9'], params: { sliver: 0.14, flicker: 2, dust: 5, dustGlow: 2 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
