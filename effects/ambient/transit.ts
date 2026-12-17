import { bump, defineEffect, ease, keys } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { tileWall } from '../../shapes/ambient-tiles.ts';

/** Seconds from the first tile lighting to the last one gone. */
const DURATION = 3.4;
/** The share of the play the light takes to cross the wall, slowing as the train stops. */
const CROSS = 0.45;

/** Where the front of the light is across the wall, 0 at the left edge and 1 at the right, at a share u of the play. `age` is how long it keeps running after the train stops, so the last tiles still dull. */
function front(u: number, age: number): number {
  if (u < CROSS) return -0.05 + 1.12 * ease.out(u / CROSS);
  return 1.07 + (u - CROSS) * age;
}

export default defineEffect({
  id: 'ambient.transit',
  title: 'Platform tile glow',
  category: 'ambient',
  kind: 'lamprow',
  objects: ['wall'],
  use: 'A train pulls into a station, a lit carriage slides past or a lamp row switches on along a tiled wall: play it over the wall, centred on it, and the tiles light one after another, then dull away.',
  find: {
    en: ['train light', 'platform', 'tiled wall', 'subway', 'metro', 'station', 'tile glaze', 'carriage lamps', 'tunnel light', 'commute'],
    zh: ['地铁', '站台', '瓷砖墙', '列车灯光', '车站', '隧道灯光', '通勤'],
  },
  events: [],
  timing: 'once',
  duration: DURATION,
  extent: 3.8,
  // The widest and tallest wall.
  extentMax: 5.6,
  params: {
    width: { default: 3.5, min: 2.5, max: 5, about: 'Half the width of the tiled wall, in units.' },
    height: { default: 2.2, min: 1.5, max: 3.2, about: 'Half the height of the tiled wall, in units.' },
    tiles: { default: 9, min: 5, max: 13, about: 'Tiles across the wall. Rounded to a whole number.' },
    rows: { default: 5, min: 3, max: 7, about: 'Rows of tiles up the wall. Rounded to a whole number.' },
    lamps: { default: 5, min: 1, max: 10, about: 'Carriage lamps that switch on along the top of the wall as the train stops. Rounded to a whole number.' },
    glaze: { default: 1, min: 0, max: 2, about: 'Strength of the glaze: the sheen sliding over each tile and the glints; 0 for matte tiles with no sheen or glints.' },
    flicker: { default: 1, min: 0, max: 3, about: 'How fast the lamps and the light on the tiles flicker; 0 holds them steady.' },
    linger: { default: 1, min: 0.5, max: 2, about: 'How long each tile stays lit before its glaze dulls: 0.5 a quick ripple, 2 a long glow.' },
    gap: { default: 0.14, min: 0.05, max: 0.3, about: 'Width of the grout between tiles, as a share of a tile.' },
    dust: { default: 1, min: 0, max: 3, about: 'How many motes of dust drift up through the light once the doors open; 0 for none.' },
  },
  variants: {
    tunnel: {
      about: 'A cold, greenish tunnel: fluorescent light on dingy tiles, flickering fast.',
      colors: ['#c6ff9a', '#3e5a4a', '#8fd6a6', '#effff0'], params: { flicker: 2.6, glaze: 0.6, gap: 0.2, dust: 2 },
    },
    arrival: {
      about: 'A long warm arrival: big tiles that glow slowly and lamps that hold steady.',
      params: { tiles: 6, rows: 3, linger: 1.9, flicker: 0, lamps: 8 },
    },
    gleam: {
      about: 'Polished white tiles under a hard bright light: a strong sheen and plenty of glints.',
      colors: ['#fff6e0', '#7d8aa0', '#ffffff', '#ffffff'], params: { glaze: 2, linger: 0.7, tiles: 12, rows: 7, gap: 0.08 },
    },
    night: {
      about: 'A late, near-empty platform: one dim lamp, a short ripple and a few motes.',
      colors: ['#ffb45c', '#2a2f4a', '#ff8a3c', '#ffe2b0'], params: { lamps: 1, linger: 0.6, glaze: 0.4, flicker: 2 }, brightness: 0.8,
    },
    mini: {
      about: 'A small patch of wall, for a corner of the screen.',
      params: { width: 2.6, height: 1.6, tiles: 6, rows: 3, lamps: 3 },
    },
    fluorescent: {
      about: 'Cool flickering fluorescent strip lamps reflecting sharply across glossy ceramic tiles.',
      colors: ['#dffef5', '#4a646b', '#a4f2e6', '#ffffff'],
      params: { width: 4, tiles: 11, rows: 6, lamps: 4, glaze: 2, flicker: 3, linger: 1.7, gap: 0.09, dust: 0 },
      glow: 1.25,
    },
  },
  build(fx) {
    const W = fx.p.width;
    const H = fx.p.height;
    const n = fx.intensity;
    const cols = Math.round(fx.p.tiles);
    const rows = Math.round(fx.p.rows);
    const lamps = Math.round(fx.p.lamps);
    const life = fx.p.linger;
    const hold = 0.3 * life;
    const tail = 0.4 * life;
    // How fast the front keeps running after the train stops, so that the first tile to light has dulled by the end and the
    // last has too.
    const age = (hold + tail + 0.18) / (1 - CROSS);
    const soft = fx.look.edge > 0.2;
    const chunk = fx.look.chunk;
    const flick = fx.p.flicker;
    // Over a light backdrop a theme turns `core` to ink: the sheen and the lamps' hot centres take the main colour there.
    const bright = fx.look.backdrop !== 'light';
    const hot: Role = bright ? 'core' : 'gold';

    // Time, in seconds, the front reaches a place across the wall (0 left edge, 1 right edge).
    const reach = (x: number): number => {
      for (let i = 0; i <= 1000; i++) {
        if (front(i / 1000, age) >= x) return (i / 1000) * DURATION;
      }
      return DURATION;
    };

    // ---- the wall: each tile lights as the front reaches it and dulls behind it
    fx.shape(tileWall, {
      name: 'wall', size: [W / 0.94, H / 0.94], color: 'secondary', color2: 'gold', color3: 'accent',
      alpha: keys([0, 1], [0.9, 1], [1, 0]), p: { cols, rows, wave: (u) => front(u, age), hold, tail, gap: fx.p.gap, glaze: fx.p.glaze },
    });

    // ---- a wash of warm light that rides the front (soft styles only: a flat style has no see-through light)
    if (soft) {
      fx.shape(glow, {
        name: 'wash', size: [0.5 * W, 1.05 * H], pos: (u) => [(Math.min(front(u, age), 1) * 2 - 1) * W * 0.5, 0],
        color: 'gold', color2: hot, glow: 1, alpha: keys([0, 0], [0.08, 0.35], [0.55, 0.35], [0.8, 0]), p: { power: 1.6 },
      });
    }

    // ---- the lamps: a row along the top that switches on as the front passes and holds until the doors open
    for (let i = 0; i < lamps; i++) {
      const x = -W + ((i + 0.5) * 2 * W) / lamps;
      const t0 = reach((x + W) / (2 * W));
      const run = DURATION - t0;
      const rate = 7 * flick;
      // Grows in as the light reaches it, holds and shrinks away as the doors open: by size, not alpha, so flat styles show no ghost.
      const env = keys([0, 0.5], [0.1, 1], [0.65, 1], [0.9, 0.45]);
      const fadeOut = keys([0, 1], [0.8, 1], [0.97, 0]);
      const lampW = Math.min(0.45, (W / lamps) * 0.4) * chunk;
      fx.shape(disc, {
        name: 'lamps', at: t0, dur: run, pos: [x, 0.82 * H], size: [(u) => lampW * env(u), (u) => 0.16 * chunk * env(u)],
        color: 'gold', color2: hot, glow: 1,
        alpha: (u) => fadeOut(u) * (0.88 + 0.12 * Math.sin(6.2831853 * rate * u * run + i * 1.7)),
        p: { radius: 0.6, bloom: 0.8 },
      });
    }

    // ---- glints of glaze on the tiles, a few at a time, in the places the front has just passed
    const bands = 4;
    for (let b = 0; b < bands; b++) {
      const lo = b / bands;
      const t0 = reach(lo + 0.05);
      fx.sprites({
        name: 'glints', at: t0, sprite: 'flare', count: 6 * fx.p.glaze * n, emit: 0.5, life: [0.25, 0.45],
        from: { shape: 'box', w: W / bands, h: 0.9 * H, at: [-W + (2 * W * (lo + 0.5 / bands)), 0] },
        size: [0.07 * chunk, 0.12 * chunk], sizeOver: bump(0.3), rot: [-0.3, 0.3], color: [hot, 'primary'], glow: 1,
      });
    }

    // ---- dust drifting up through the light once the doors open, as the platform fills
    fx.sprites({
      name: 'dust', at: 0.5 * DURATION, sprite: 'mote', count: 12 * fx.p.dust * n, emit: 0.35 * DURATION, life: [0.9, 1.4],
      from: { shape: 'box', w: 1.7 * W, h: 0.4 * H, at: [0, -0.7 * H] }, dir: Math.PI / 2, spread: 0.6, speed: [0.2, 0.6], gravity: -0.3,
      size: [0.05, 0.09], sizeOver: keys([0, 0.3], [0.2, 1], [0.7, 0.8], [1, 0]), alpha: soft ? 0.5 : 1, color: ['accent', 'secondary'], glow: 0.8,
    });

    fx.light({ name: 'lamps', at: 0.1, dur: 0.8 * DURATION, pos: [0, 0.5 * H], color: 'gold', intensity: keys([0, 0], [0.2, 0.9], [0.7, 0.7], [1, 0]), radius: 2.5 + W });

    fx.sound('whoosh', { volume: 0.4 });
    fx.sound('sparkle', { at: 0.5 * DURATION, volume: 0.25 });
  },
});
