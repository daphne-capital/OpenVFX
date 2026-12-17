import { bump, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { teacup } from '../../shapes/ambient-teacup.ts';

const UP = Math.PI / 2;
/** Seconds the whole thing takes. The steam at its slowest still clears before the end. */
const LENGTH = 2.8;
/** Where the cup's opening sits, as a share of the cup's half-size above its middle. */
const RIM = 0.22;

export default defineEffect({
  id: 'ambient.incomprehensible',
  title: 'Ultraviolet teacup',
  category: 'ambient',
  kind: 'glow',
  objects: ['cup'],
  use: 'An everyday object turns out to be lit by a colour that should not exist: a cup, a lamp or a doorknob in a strange-world scene. Play it on the object when the player first notices the wrongness.',
  find: {
    en: ['ultraviolet teacup', 'impossible colour', 'impossible color', 'uncanny glow', 'strange object', 'eerie steam', 'unseeable colour', 'beyond the spectrum', 'glazed cup lights up'],
    zh: ['紫外线茶杯', '不可能的颜色', '诡异光芒', '怪异物体', '诡异蒸汽', '光谱之外'],
  },
  events: ['pickup.item', 'ui.ready'],
  timing: 'once',
  duration: LENGTH,
  extent: 2.5,
  center: [0, 0.6],
  extentMax: 5.2,
  source: 'incomprehensible/ultraviolet-teacup',
  params: {
    cupSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the cup and saucer.' },
    bloom: { default: 1, min: 0.35, max: 1, about: 'How far the wash spreads down the glaze: 1 reaches the saucer, 0.35 stops near the rim.' },
    depth: { default: 0.6, min: 0.1, max: 1, about: 'How deep the wash goes at its darkest.' },
    rimGlow: { default: 1, min: 0.3, max: 2.5, about: 'How strongly the lip of the cup and its halo glow.' },
    steamAmount: { default: 16, min: 4, max: 36, about: 'Puffs of steam curling up from the cup.' },
    steamSpeed: { default: 1, min: 0.75, max: 2, about: 'How fast the steam climbs; the same height in less time.' },
    steamHeight: { default: 1, min: 0.6, max: 2, about: 'How high the steam climbs above the cup.' },
    curl: { default: 1, min: 0.3, max: 2.5, about: 'How much the steam curls and sways as it rises.' },
    sparkles: { default: 10, min: 2, max: 30, about: 'Specks of colour lifting off the glaze.' },
  },
  variants: {
    ultraviolet: {
      about: 'The impossible violet itself: a pale glaze washing through a deep purple.',
      colors: ['#9a3dff', '#4a12b8', '#d6a3ff', '#f6ecff'],
    },
    infrared: {
      about: 'The opposite end of the spectrum: a dull, deep red wash with heavy steam and fewer sparks.',
      colors: ['#ff2a3a', '#7a0618', '#ff8a5c', '#fff0e8'], params: { steamAmount: 30, sparkles: 3, depth: 0.9 },
    },
    mini: {
      about: 'A tiny cup on a shelf: a small, quick bloom with a thin wisp of steam.',
      scale: 0.7, params: { steamAmount: 7, sparkles: 4, steamHeight: 0.8 },
    },
    still: {
      about: 'No steam: only the glaze blooming and a slow rise of specks, for a cold, silent object.',
      parts: { steam: { off: true } }, params: { sparkles: 22, rimGlow: 1.8 }, speed: 0.8,
    },
    boil: {
      about: 'A cup about to boil over: thick, fast, curling steam from a barely tinted glaze.',
      params: { steamAmount: 34, steamSpeed: 1.8, steamHeight: 1.6, curl: 2, bloom: 0.5, depth: 0.3 },
    },
    softRim: {
      about: 'A porcelain cup with only its rim glowing softly in warm light, without steam or sparks.',
      colors: ['#ffdca8', '#d99a5b', '#fff0d4', '#fffcf5'],
      parts: { steam: { off: true }, sparkles: { off: true } },
      params: { bloom: 0.35, depth: 0.15, rimGlow: 1.5 },
      speed: 0.8,
    },
  },
  build(fx) {
    const n = fx.intensity;
    const S = 1.0 * fx.p.cupSize;
    const rimY = RIM * S;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const hi = fx.p.rimGlow;
    const sp = fx.p.steamSpeed;
    const ht = fx.p.steamHeight;

    // The table: light spilling out over the surface the cup stands on.
    if (flat) {
      fx.shape(solidRing, {
        name: 'table', at: 0.5, dur: 1.6, space: 'ground', pos: [0, -0.36 * S], size: [1.3 * S, 0.5 * S],
        color: 'accent', color2: 'primary', color3: 'secondary', glow: 0,
        p: { radius: ramp(0.3, 0.9, ease.outCubic), width: keys([0, 0.12 * chunk], [0.7, 0.07 * chunk], [1, 0]) },
      });
    } else {
      fx.shape(glow, {
        name: 'table', at: 0.3, dur: 2.2, space: 'ground', pos: [0, -0.36 * S], size: [1.7 * S, 1.7 * S], color: 'accent', color2: 'secondary', glow: 1,
        alpha: keys([0, 0], [0.3, 0.5], [0.7, 0.45], [1, 0]), p: { power: 1.4 },
      });
    }

    // A pool of light round the cup that swells as the wash blooms.
    if (soft) {
      fx.shape(glow, {
        name: 'glow', at: 0.15, dur: 2.4, pos: [0, 0.1 * S], size: (u) => (1.4 + 0.4 * u) * S, color: 'secondary', color2: 'accent', glow: 1,
        alpha: (u) => 0.55 * Math.min(1, hi * 0.8) * keys([0, 0], [0.3, 1], [0.7, 0.85], [1, 0])(u), p: { power: 1.7 },
      });
    }

    // The cup itself: white glaze that the wash blooms through.
    fx.shape(teacup, {
      name: 'cup', dur: LENGTH, size: 1.4 * 1.2 * S, color: 'primary', color2: 'core', color3: 'secondary', glow: 0.7,
      alpha: soft ? keys([0, 0], [0.05, 1], [0.78, 1], [0.95, 0]) : keys([0, 1], [0.8, 1], [0.94, 0]),
      p: {
        wash: keys([0, 0], [0.1, 0], [0.5, 1], [1, 1]),
        reach: fx.p.bloom, deep: fx.p.depth, shine: 0.6, halo: 0.5 * hi,
      },
    });

    // The lip of the cup lights and lets go a ring of light.
    if (flat) {
      fx.shape(solidRing, {
        name: 'rim', at: 0.35, dur: 1.2, pos: [0, rimY], size: [0.8 * S, 0.3 * S], color: 'core', color2: 'accent', color3: 'primary', glow: 0,
        p: { radius: ramp(0.55, 0.95, ease.outCubic), width: keys([0, 0.2 * chunk], [0.8, 0.12 * chunk], [1, 0]) },
      });
    } else {
      fx.shape(ring, {
        name: 'rim', at: 0.35, dur: 1.3, pos: [0, rimY], size: [0.95 * S, 0.4 * S], color: 'core', color2: 'accent', glow: 1,
        alpha: (u) => Math.min(1, 0.5 * hi) * keys([0, 0], [0.2, 1], [1, 0])(u), p: { radius: ramp(0.5, 0.8, ease.outCubic), width: ramp(0.18, 0.05), bloom: 0.6 },
      });
    }

    // The steam, white at the cup and turning the cup's colour as it drifts up.
    const steamSize = flat ? keys([0, 0.5], [0.3, 1], [0.7, 1.1], [1, 0]) : keys([0, 0.45], [0.35, 1], [1, 1.5]);
    fx.sprites({
      name: 'steam', sprite: 'puff', at: 0.25, count: fx.p.steamAmount * n, emit: 0.8 / sp, life: [0.8 / sp, 1.1 / sp],
      from: { shape: 'box', w: 0.7 * S, h: 0.04 * S, at: [0, rimY] }, dir: UP, spread: 0.3,
      speed: [0.6 * sp * ht, 0.9 * sp * ht], gravity: -0.5 * sp * sp * ht, drag: 0.2,
      size: [0.12, 0.2], sizeOver: steamSize, alphaOver: soft ? fade(0.15, 0.6) : undefined, alpha: soft ? 0.9 : 1,
      wobble: { amp: 0.18 * fx.p.curl, freq: 1.4 * sp }, color: ['core', 'accent', 'primary', 'secondary'], glow: 0.6,
    });

    // Specks of the colour lifting off the glaze and winking out.
    fx.sprites({
      name: 'sparkles', sprite: 'mote', at: 0.5, count: fx.p.sparkles * n, emit: 1.2, life: [0.5, 0.9],
      from: { shape: 'box', w: 0.9 * S, h: 0.5 * S, at: [0, 0.05 * S] }, dir: UP, spread: 0.9, speed: [0.3, 0.9], gravity: -0.4, drag: 0.5,
      size: [0.05, 0.09], sizeOver: bump(0.3), alphaOver: pix ? undefined : fade(0.1, 0.4), color: ['core', 'secondary', 'accent', 'primary'], glow: 1,
    });

    fx.light({ name: 'glow', at: 0.15, dur: 2.2, pos: [0, 0.2], color: 'primary', intensity: keys([0, 0], [0.3, 0.9], [0.75, 0.7], [1, 0]), radius: 3 + 1.5 * S });
    fx.sound('rise', { volume: 0.5 });
    fx.sound('sparkle', { at: 0.6, volume: 0.5 });
  },
});
