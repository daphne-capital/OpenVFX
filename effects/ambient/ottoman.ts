import { defineEffect, ease, keys } from '../../core/index.ts';
import { glazeSheen, tileFrame, tulipGlaze } from '../../shapes/ambient-tulip.ts';

/** The whole play, in seconds: the tile pops in, the lamp opens the tulip, it settles to its outline and the tile closes. */
const DURATION = 2.7;
/** When the lamp starts across the tile. */
const START = 0.32;
/** The lamp's travel in the tulip's own coordinates: from off the left edge to off the right. */
const FROM = -1.4;
const TO = 1.4;
/** How long the tile takes to pop in, and to shrink away at the end. */
const POP = 0.28;
const LEAVE = 0.3;
/** Where the petals sit, in the shape's coordinates: the foot of the flower and the length of a petal. */
const BASE_Y = -0.4;
const LENGTH = 0.95;

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

export default defineEffect({
  id: 'ambient.ottoman',
  title: 'Cobalt tulip bloom',
  category: 'ambient',
  use: 'A painted wall tile with a tulip whose petals open and flash as a lamp sweeps over it; play it on a collectible, shrine, menu tile or checkpoint.',
  find: {
    en: ['tulip', 'tile', 'ceramic tile', 'glaze', 'ottoman', 'iznik', 'flower bloom', 'petals opening', 'checkpoint', 'blossom', 'lamp sweep'],
    zh: ['郁金香', '瓷砖', '釉面', '奥斯曼', '花朵绽放', '花瓣', '检查点', '灯光扫过'],
  },
  events: ['checkpoint', 'ui.confirm', 'pickup.item'],
  source: 'ottoman/cobalt-tulip-bloom',
  timing: 'once',
  duration: DURATION,
  extent: 1.55,
  extentMax: 1.9,
  params: {
    bloom: { default: 1.2, min: 0.6, max: 1.6, about: 'Seconds the lamp takes to cross the tile and open the whole flower; low is a quick unfurl.' },
    petals: { default: 5, min: 3, max: 7, about: 'Petals on the tulip. Rounded to a whole number.' },
    gloss: { default: 1, min: 0.4, max: 1.6, about: 'How hard the glaze catches the lamp: the flash on each petal and the lamp stripe on the tile.' },
    spread: { default: 0.85, min: 0.4, max: 1.15, about: 'How far the open petals fan out, in radians from upright; low is a tight cup.' },
    line: { default: 1, min: 0.5, max: 2, about: 'Width of the painted outline, as a share of the usual width.' },
    tilt: { default: 0.45, min: -0.8, max: 0.8, about: 'Slant of the lamp, in radians: which way it rakes across the glaze and the order the petals open.' },
    tile: { default: 1, min: 0.6, max: 1.2, about: 'Size of the tile the tulip sits on, as a share of the usual size.' },
    size: { default: 1, min: 0.7, max: 1.3, about: 'Size of the tulip on its tile, as a share of the usual size.' },
    glints: { default: 10, min: 2, max: 24, about: 'Sparks of light thrown off the petals as the lamp passes, in all.' },
  },
  variants: {
    iznik: {
      about: 'Classic Iznik colours: a deep cobalt outline with a tulip-red flower and a white-gold lamp.',
      colors: ['#1c4fd8', '#0b2a8a', '#e4321f', '#fff2c8'], params: { petals: 5 },
    },
    turquoise: {
      about: 'A turquoise-glazed tile with a six-petalled flower and a cool lamp.',
      colors: ['#12a9a0', '#0b5f7a', '#ff7a45', '#e6fffb'], params: { petals: 6, spread: 1, tilt: -0.5 },
    },
    mini: {
      about: 'A small, quick tile for a list or a counter: three petals, few glints, a fast lamp.',
      params: { petals: 3, bloom: 0.7, glints: 4, tile: 0.7, size: 0.9, line: 1.3 }, scale: 0.8,
    },
    slow: {
      about: 'A slow, glossy reveal: a seven-petalled flower, a long lamp sweep and many glints.',
      params: { petals: 7, bloom: 1.6, gloss: 1.5, glints: 20, spread: 1.1 }, colors: ['#c8962a', '#7a4b12', '#d6402a', '#fff0b8'],
    },
    bare: {
      about: 'Just the flower: no tile and no lamp stripe, only the tulip and its sparks.',
      parts: { tile: { off: true }, sheen: { off: true } }, params: { size: 1.25 },
    },
  },
  build(fx) {
    const B = fx.p.bloom;
    const n = Math.round(fx.p.petals);
    const spread = fx.p.spread;
    const tilt = fx.p.tilt;
    const H = fx.p.size;
    const TILE = 1.25 * fx.p.tile;
    const flat = fx.look.solid > 0;
    const chunk = Math.min(1.6, fx.look.chunk);
    // The tulip is a little above the middle of the tile, so its stem and leaves sit inside the frame too.
    const lift = 0.2 * H;
    const at = (t: number): number => t / DURATION;
    const dirX = Math.cos(tilt);
    const dirY = Math.sin(tilt);
    const lampAt = (u: number): number => FROM + (TO - FROM) * clamp01((u * DURATION - START) / B);

    // Popping in and out is a solid grow and shrink, never a fade: flat themes have no see-through paint.
    const pop = (u: number): number => {
      const t = u * DURATION;
      const grow = t < POP ? ease.outBack(Math.max(0, t) / POP) : 1;
      const end = DURATION - 0.06;
      const shrink = t > end - LEAVE ? Math.max(0, 1 - ease.in((t - (end - LEAVE)) / LEAVE)) : 1;
      return grow * shrink;
    };

    // The fill leaves the petals once the lamp has passed, so the flower settles back to its painted outline. A flat
    // theme cannot show half a fill, so it is a clean step there.
    const settle = START + B + 0.35;
    const body = (u: number): number => {
      const k = clamp01((u * DURATION - settle) / 0.4);
      return flat ? (k < 0.5 ? 1 : 0) : 1 - ease.inOut(k);
    };

    const outline = 0.05 * fx.p.line * Math.max(1, 0.8 * chunk);
    const tileWidth = 0.07 * Math.max(1, 0.8 * chunk) * Math.sqrt(fx.p.line);

    // The tile: a glazed square with its border, an inner line and a diamond in each corner.
    fx.shape(tileFrame, {
      name: 'tile', size: (u) => TILE * pop(u), color: 'secondary', color2: 'accent', glow: 0.8,
      p: { half: 0.92, corner: 0.16, width: tileWidth, field: flat ? 0 : 0.1 },
    });

    // The lamp's raking stripe on the glaze, in the tile's own coordinates (the tulip's lamp, scaled to the tile).
    fx.shape(glazeSheen, {
      name: 'sheen', at: at(START - 0.04), dur: B + 0.2, size: TILE, color: 'core',
      p: {
        half: 0.92, corner: 0.16, angle: tilt,
        pos: (u) => (FROM + (TO - FROM) * clamp01(u * (B + 0.2) / B - 0.04 / B)) * H / TILE,
        width: (flat ? 0.1 : 0.12) * fx.p.gloss * chunk,
      },
    });

    // The tulip. Its lamp position opens each petal as the light reaches it and flashes it where the glaze pools.
    fx.shape(tulipGlaze, {
      name: 'tulip', pos: [0, lift], size: (u) => H * pop(u), color: 'primary', color2: 'accent', color3: 'core',
      p: {
        petals: n, spread, line: outline, lamp: lampAt, angle: tilt, gloss: fx.p.gloss, body, length: LENGTH, wide: 0.26,
      },
    });

    // The raking lamp itself, for hosts that have lighting.
    fx.light({
      name: 'lamp', at: at(START), dur: B + 0.1, color: 'core',
      pos: [0, lift],
      intensity: keys([0, 0], [0.15, 0.9 * fx.p.gloss], [0.85, 0.9 * fx.p.gloss], [1, 0]), radius: 3 * TILE,
    });

    // Where each petal flashes: sparks leave it at the moment the lamp's stripe is over it.
    const per = Math.max(1, Math.round(fx.p.glints / n));
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;
      const a = t * spread;
      const sx = -Math.sin(a);
      const sy = Math.cos(a);
      const anchorS = (0.6 * LENGTH * sx) * dirX + (BASE_Y + 0.6 * LENGTH * sy) * dirY;
      const k = clamp01((anchorS - FROM) / (TO - FROM));
      fx.sprites({
        name: 'glints', at: START + k * B, dur: 0.7, sprite: i % 2 === 0 ? 'spark' : 'mote', count: per * fx.intensity, emit: 0.06, life: [0.3, 0.6],
        from: { shape: 'disc', r: 0.1 * H, at: [0.78 * LENGTH * sx * H, lift + (BASE_Y + 0.78 * LENGTH * sy) * H] },
        dir: a + Math.PI / 2, spread: 1.6, speed: [0.6, 1.6], drag: 2.2, size: [0.05, 0.1], sizeOver: keys([0, 0.4], [0.2, 1], [1, 0]),
        color: ['core', 'accent', 'secondary', 'primary'], glow: 1,
      });
    }

    fx.sound('sweep', { at: START, volume: 0.7 });
    fx.sound('sparkle', { at: START + 0.5 * B });
  },
});
