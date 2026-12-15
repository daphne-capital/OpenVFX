import { bump, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Curve } from '../../core/index.ts';
import { bananaPeel, sneaker } from '../../shapes/ambient-slapstick.ts';

const TAU = Math.PI * 2;
/** The whole gag, in seconds: the drop, the curl, the slide and the vanish. */
const D = 2.2;
// When the skin lands and when the shoe comes in.
const LAND = 0.26;
const ENTER = 0.5;
// The vanish at the end, as a share of the whole: both objects shrink away over the last stretch, solid.
const GONE = D - 0.4;
const GONE_END = D - 0.06;
// Pieces the floor shine is cut into, so each sparkles only after the shoe has passed it.
const PIECES = 4;

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
/** A curve of the layer's own time u turned into one of the gag's seconds, for a layer that starts at `at` and lasts `dur`. */
const seconds = (at: number, dur: number, f: (t: number) => number): Curve => (u) => f(at + u * dur);
/** 1 until the vanish, then 0: the shrink that ends every standing part. */
const vanish = (t: number): number => 1 - ease.in(clamp01((t - GONE) / (GONE_END - GONE)));

export default defineEffect({
  id: 'ambient.slapstick',
  title: 'Banana peel slide',
  category: 'ambient',
  use: 'A comic slip gag: a banana skin lands and curls open, a shoe skids across it and stops. Play it on the floor where a character steps, as a cartoon pratfall.',
  find: {
    en: ['banana peel', 'slip', 'slapstick', 'slide', 'skid', 'pratfall', 'comedy', 'slippery floor', 'cartoon gag'],
    zh: ['香蕉皮', '滑倒', '滑稽', '打滑', '搞笑', '喜剧', '滑行'],
  },
  events: ['land', 'footstep'],
  timing: 'once',
  duration: D,
  extent: 2.7,
  center: [-0.1, 0.8],
  // The longest slide, the biggest shoe and skin: the shoe starts 0.55 of the slide behind the skin and ends 0.45 past it.
  extentMax: 5.1,
  params: {
    curl: { default: 1, min: 0.2, max: 2, about: 'How far the skin\'s flaps curl as they open: 0.2 almost straight, 2 a tight flourish.' },
    slide: { default: 3, min: 1.5, max: 6, about: 'How far the shoe glides, in units, from where it comes in to where it stops.' },
    spins: { default: 2, min: 0, max: 4, about: 'Whole turns the skin spins as the shoe passes; 0 for none. Rounded to a whole number.' },
    flaps: { default: 3, min: 2, max: 6, about: 'Flaps the skin opens into. Rounded to a whole number.' },
    peelSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the banana skin, as a share of the usual size.' },
    shoeSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the shoe, as a share of the usual size.' },
    glide: { default: 0.85, min: 0.6, max: 1.05, about: 'Seconds the shoe takes to slide to its stop: short is a quick skid, long a lazy glide.' },
    flourish: { default: 14, min: 4, max: 40, about: 'Yellow sparks thrown as the skin curls open.' },
    glints: { default: 10, min: 0, max: 24, about: 'Shine sparkles along the polished floor behind the shoe; 0 for none.' },
    puffs: { default: 8, min: 0, max: 18, about: 'Dust puffs where the shoe stops and where the skin lands; 0 for none.' },
  },
  variants: {
    mini: {
      about: 'A tiny gag: a small skin and shoe on a short, quick slide.',
      scale: 0.7, params: { slide: 2.2, glide: 0.7, flourish: 8, puffs: 4 },
    },
    greased: {
      about: 'A long, lazy skid on a greased floor: a far glide, a wide curl, a skin spinning four times.',
      params: { slide: 5.5, glide: 1.05, spins: 4, curl: 1.7, glints: 22 }, speed: 0.9,
    },
    rotten: {
      about: 'A rotten green skin curling tightly, with a dull, sickly shine and little dust.',
      colors: ['#9bc53d', '#5b7a1e', '#d7e07a'], params: { curl: 1.8, flaps: 5, spins: 1, glints: 3, puffs: 3 },
      parts: { glints: { opacity: 0.6 } },
    },
    quick: {
      about: 'A fast cartoon cut: a short flourish, a hard fast skid and a single quick spin.',
      speed: 1.6, params: { glide: 0.6, spins: 1, slide: 3, flourish: 24 }, parts: { streak: { off: true } },
    },
  },
  source: 'slapstick/banana-peel-slide',
  build(fx) {
    const n = fx.intensity;
    const pix = fx.look.theme.pixel > 0;
    const S = fx.p.slide;
    const g = fx.p.glide;
    const W = 1.2 * fx.p.peelSize;
    const sw = 0.8 * fx.p.shoeSize;
    const spins = Math.round(fx.p.spins);
    // Where the shoe starts and where it stops, along the floor.
    const xs = -0.55 * S;
    const xe = 0.5 * S;
    const tStop = ENTER + g;
    /** How far along the slide the shoe has got at time t: 0 before it comes in, 1 at its stop. Quick, then slowing to a soft stop. */
    const glided = (t: number): number => ease.out(clamp01((t - ENTER) / g));
    const shoeX = (t: number): number => xs + (xe - xs) * glided(t);
    // The skin spins from the moment the shoe's toe reaches it.
    const tHit = ENTER + g * (1 - Math.sqrt(1 - (0 - xs) / (xe - xs)));
    const SPIN = 0.95;
    const spinning = (t: number): number => ease.outCubic(clamp01((t - tHit) / SPIN));
    const peelX = (t: number): number => 0.1 * S * spinning(t);
    const peelY = 0.6 * W * 0.9;
    // The skin drops, squashes on the floor, then springs open.
    const fall = (t: number): number => (t < LAND ? 1 - ease.in(t / LAND) : 0);
    const peelRise = (t: number): number => (t < LAND ? 1.7 * fall(t) : 0.18 * W * bump(0.4)(clamp01((t - LAND) / 0.3)) ** 2);
    const squash = (t: number): number => (t < LAND ? 1 : 1 - 0.28 * bump(0.3)(clamp01((t - LAND) / 0.2)));
    const opening = (t: number): number => ease.outBack(clamp01((t - (LAND + 0.04)) / 0.42));

    // ---- the skin on the floor: it drops, curls open in a flourish and is spun about by the shoe
    fx.shape(bananaPeel, {
      name: 'peel',
      pos: (u) => [peelX(u * D), peelY + peelRise(u * D)],
      size: [
        seconds(0, D, (t) => W * keys([0, 0], [0.05, 1])(t) * vanish(t) * (2 - squash(t))),
        seconds(0, D, (t) => 0.6 * W * keys([0, 0], [0.05, 1])(t) * vanish(t) * squash(t)),
      ],
      color: 'gold', color2: 'secondary', color3: 'accent', glow: 0.5,
      p: {
        open: seconds(0, D, opening), curl: fx.p.curl, flaps: fx.p.flaps,
        turn: seconds(0, D, (t) => TAU * spins * spinning(t)),
      },
    });

    // ---- a bright streak along the floor, laid by the shoe and drawn in behind it
    const head: Curve = seconds(ENTER, D - ENTER, glided);
    const tail: Curve = seconds(ENTER, D - ENTER, (t) => Math.max(0, glided(t) - 0.34 * (1 - ease.in(clamp01((t - tStop) / 0.5)))));
    fx.ribbon({
      name: 'streak', at: ENTER, dur: D - ENTER, path: (s) => [xs + (xe - xs) * s, 0.06],
      head, tail, width: seconds(ENTER, D - ENTER, (t) => 0.12 * vanish(t)),
      color: ['accent', 'core'], alpha: 0.9, glow: 0.8, segments: 20,
    });

    // ---- the shoe: it skids in toe-up over the skin, then levels out and rocks to a soft stop
    const shoeAt = ENTER - 0.02;
    const shoeDur = D - shoeAt;
    const rise = (t: number): number => 0.07 * sw * Math.sin(Math.PI * clamp01((t - ENTER) / (g * 0.4)));
    fx.shape(sneaker, {
      name: 'shoe', at: shoeAt, dur: shoeDur,
      pos: (u) => [shoeX(shoeAt + u * shoeDur), 0.54 * sw * 0.62 + 0.04 + rise(shoeAt + u * shoeDur)],
      size: [
        seconds(shoeAt, shoeDur, (t) => sw * ease.outBack(clamp01((t - shoeAt) / 0.12)) * vanish(t)),
        seconds(shoeAt, shoeDur, (t) => sw * 0.62 * ease.outBack(clamp01((t - shoeAt) / 0.12)) * vanish(t)),
      ],
      rot: seconds(shoeAt, shoeDur, (t) => {
        const w = clamp01((t - ENTER) / g);
        return 0.3 * (1 - ease.out(w)) + 0.05 * Math.sin(clamp01((t - tStop) / 0.35) * Math.PI * 3) * (1 - clamp01((t - tStop) / 0.35));
      }),
      color: 'secondary', color2: 'core', color3: 'accent', glow: 0.25, p: { bloom: 0.25 },
    });

    // ---- the flourish: yellow sparks flung out as the skin curls open
    fx.sprites({
      name: 'flourish', sprite: 'spark', at: LAND + 0.04, count: fx.p.flourish * n, emit: 0.1, life: [0.35, 0.6],
      from: { shape: 'ring', r: 0.2 * W, at: [0, peelY + 0.1] }, speed: [2.2, 4.8], gravity: 5, drag: 1.6,
      size: [0.06, 0.1], aspect: [1.5, 3], sizeOver: pix ? keys([0, 1], [0.8, 0.9], [1, 0]) : keys([0, 1], [0.7, 0.8], [1, 0]),
      color: ['core', 'gold', 'accent'], glow: 0.8,
    });

    // ---- shine on the polished floor: sparkles that appear behind the shoe once it has passed
    for (let i = 0; i < PIECES; i += 1) {
      const f0 = i / PIECES;
      const f1 = (i + 1) / PIECES;
      // The time the shoe reaches this piece's near end, from glided(t) = f0.
      const reach = (f: number): number => ENTER + g * (1 - Math.sqrt(1 - f));
      fx.sprites({
        name: 'glints', sprite: 'flare', at: reach(f0 * 0.9), count: (fx.p.glints * n) / PIECES, emit: Math.max(0.05, reach(f1 * 0.9) - reach(f0 * 0.9)),
        life: [0.3, 0.55], from: { shape: 'line', from: [xs + (xe - xs) * f0 * 0.9, 0.1], to: [xs + (xe - xs) * f1 * 0.9, 0.1] },
        dir: Math.PI / 2, spread: 0.6, speed: [0.3, 1], drag: 1.5, size: [0.05, 0.1], sizeOver: bump(0.3), rot: [-0.3, 0.3],
        color: ['core', 'accent'], glow: 1,
      });
    }

    // ---- dust: a small puff where the skin lands and a bigger one where the shoe stops
    const dust = {
      sprite: 'puff' as const, life: [0.4, 0.7] as [number, number], dir: Math.PI / 2, spread: 1.7, speed: [0.5, 1.8] as [number, number], gravity: -0.4, drag: 2.2,
      size: [0.14, 0.26] as [number, number], sizeOver: keys([0, 0.4], [0.3, 1], [1, 0]), alphaOver: pix ? undefined : fade(0.1, 0.55),
      color: ['core', 'secondary'] as const, glow: 0.3,
    };
    fx.sprites({
      ...dust, name: 'puffs', at: LAND, count: Math.ceil(fx.p.puffs * 0.4) * n, emit: 0.05, from: { shape: 'line', from: [-0.5 * W, 0.08], to: [0.5 * W, 0.08] },
    });
    fx.sprites({
      ...dust, name: 'puffs', at: tStop - 0.03, count: fx.p.puffs * n, emit: 0.12, from: { shape: 'box', w: 0.7 * sw, h: 0.1, at: [xe - 0.4 * sw, 0.12] },
      size: [0.16, 0.3], life: [0.5, 0.9],
    });

    fx.light({ name: 'light', at: LAND, dur: 0.6, pos: [0, 0.5], color: 'gold', intensity: keys([0, 0], [0.2, 0.9], [1, 0]), radius: 2.5 });
    fx.feel({ at: LAND, shake: 0.04 });
    fx.sound('pop', { at: LAND, volume: 0.7 });
    fx.sound('whoosh', { at: ENTER, volume: 0.8, pitch: 1.1 });
    fx.sound('sweep', { at: tHit, volume: 0.5, pitch: 1.2 });
  },
});
