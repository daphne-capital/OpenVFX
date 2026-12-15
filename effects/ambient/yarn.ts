import { defineEffect, keys } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { stitchChain } from '../../shapes/ambient-stitches.ts';

/** One stitch a period at the slowest. 1 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 1;
const RELEASE = 0.6;
/** Length of the needle from its tip to its blunt end, in units. */
const NEEDLE = 3.6;

export default defineEffect({
  id: 'ambient.yarn',
  title: 'Knitting needle and yarn',
  category: 'ambient',
  use: 'Someone is knitting or a crafting scene needs life: a needle draws yarn through a loop again and again and the stitches slide down the chain; play it on the work, stop it when the knitting ends.',
  find: {
    en: ['knitting', 'yarn', 'needle', 'stitch', 'crochet', 'wool', 'knit', 'craft', 'sewing', 'weaving'],
    zh: ['编织', '织毛线', '毛线', '针线', '手工', '针织', '毛衣'],
  },
  events: [],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 3.6,
  center: [0, 0.3],
  // The longest chain at the largest stitches, with the needle and the ball above it.
  extentMax: 6.4,
  params: {
    loopSize: { default: 1, min: 0.6, max: 1.3, about: 'Size of each loop and stitch.' },
    needleSpeed: { default: 1, min: 1, max: 3, about: 'Stitches the needle makes every second: 1 slow and steady, 3 quick. Rounded to a whole number.' },
    tension: { default: 1, min: 0.4, max: 1.6, about: 'How taut the yarn is: slack yarn sags in a wide loop and tightens slowly; taut yarn pulls straight and snaps into a V.' },
    rows: { default: 5, min: 3, max: 7, about: 'How many stitches hang in the chain. Rounded to a whole number.' },
    thickness: { default: 1, min: 0.6, max: 1.7, about: 'Thickness of the yarn: 0.6 fine thread, 1.7 chunky wool.' },
    fuzz: { default: 1, min: 0, max: 3, about: 'How many loose fibres drift off the yarn as it tightens; 0 for none.' },
    tilt: { default: 0.35, min: 0, max: 0.8, about: 'How steeply the needle leans, in radians: 0 lies flat, 0.8 reaches high.' },
    ball: { default: 1, min: 0.5, max: 1.6, about: 'Size of the ball of yarn the strand comes from.' },
  },
  variants: {
    chunky: {
      about: 'Thick wool in big, slow loops: a few fat stitches and a big ball.',
      params: { loopSize: 1.3, thickness: 1.7, needleSpeed: 1, rows: 4, ball: 1.5, fuzz: 2 },
    },
    quick: {
      about: 'A fast, practised knitter: small tight stitches at three a beat.',
      params: { needleSpeed: 3, loopSize: 0.7, tension: 1.5, rows: 7, thickness: 0.8, fuzz: 0.5 },
    },
    berry: {
      about: 'Berry-red wool with a pink loop: a cosy, hand-knitted look.',
      colors: ['#d63b5a', '#8a1c3a', '#ff9bb3', '#f5e6ea'], params: { fuzz: 1.8 },
    },
    moss: {
      about: 'Green wool on a pale needle: slack, loose stitches that tighten slowly.',
      colors: ['#5fae5a', '#2f6e3c', '#c8e87a', '#f0f5e0'], params: { tension: 0.5, thickness: 1.3 },
    },
    still: {
      about: 'Calm, bare stitches: no fibres, no ball, a gentle needle.',
      params: { fuzz: 0, tilt: 0.15 }, parts: { ball: { off: true } },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const k = Math.round(fx.p.needleSpeed);
    const size = fx.p.loopSize;
    const rows = Math.round(fx.p.rows);
    const yarn = fx.p.thickness;
    const tension = fx.p.tension;
    const tilt = fx.p.tilt;
    const chunk = fx.look.chunk;
    const flat = fx.look.solid > 0;
    const pitch = 0.68 * size;
    const wid = 0.52 * size;
    const th = 0.1 * yarn * Math.sqrt(size) * (1 + 0.25 * (chunk - 1));
    // Where the chain starts, in the quad's own units: the quad is centred on the middle of the chain.
    const top = ((rows - 1) * pitch) / 2;
    const halfH = (((rows + 1) * pitch) / 2) * 1.3;
    // The needle's tip rests at the top of the chain, in the loop being formed.
    const cy = 0.5 - (rows * pitch) / 2;
    const tip: readonly [number, number] = [0, cy + top - 0.1 * pitch];
    const ax = Math.cos(tilt);
    const ay = Math.sin(tilt);
    const tail: readonly [number, number] = [tip[0] + NEEDLE * ax, tip[1] + NEEDLE * ay];
    const ballAt: readonly [number, number] = [-2.2 * Math.max(1, size * 0.8), tip[1] + 1.2 + 0.4 * fx.p.ball];
    const ballR = 0.45 * fx.p.ball;
    const rise = 0.45 / Math.sqrt(k);
    const away = keys([0, 1], [1, 0]);
    // Ribbons and the chain end by thinning and fading together, so nothing is left at the end in any style.
    const ending = { size: away, alpha: keys([0, 1], [0.5, 1], [1, 0]) };

    // ---- the ball of yarn the strand comes from
    fx.shape(disc, {
      name: 'ball', pos: ballAt, size: ballR * 1.4, color: 'primary', color2: 'accent', glow: 0.6, p: { radius: 0.7, bloom: 0.3 },
      close: { size: away },
    });
    fx.shape(ring, {
      name: 'ball', pos: ballAt, size: ballR * 1.4, rot: 0.6, color: 'secondary', color2: 'primary', glow: 0.4, p: { radius: 0.4, width: 0.14, bloom: 0.3 },
      close: { size: away },
    });

    // ---- the strand running from the ball to the loop on the needle, sagging when slack
    const sag = (1.7 - tension) * 0.55;
    fx.ribbon({
      name: 'strand', width: 2.4 * th, head: 1, tail: 0, color: 'primary', glow: 0.4, segments: 24,
      path: (s, u) => {
        const x = ballAt[0] + (tip[0] + 0.05 - ballAt[0]) * s;
        const y = ballAt[1] + (tip[1] + 0.05 - ballAt[1]) * s - sag * Math.sin(Math.PI * s) - 0.05 * Math.sin(6.2831853 * (u * k + s * 1.5)) * Math.sin(Math.PI * s);
        return [x, y];
      },
      taper: () => 1, close: ending,
    });

    // ---- the chain of stitches: new loops tighten into Vs as they slide down
    fx.shape(stitchChain, {
      name: 'stitches', pos: [0, cy], size: [(wid + 0.5 * pitch) * 1.4, halfH], color: 'primary', color2: 'secondary', color3: 'accent',
      p: { top, pitch, rows, scroll: (u) => u * k, tension, wid, yarn: th, twist: 1 },
      // The stitches shrink away on their own (the shape's `fade`): shrinking the quad would crop them.
      close: { p: { fade: keys([0, 1], [0.7, 0]) }, alpha: keys([0, 1], [0.75, 1], [1, 0]) },
    });

    // ---- the needle: it dips into the loop and draws the strand through, k times a period
    fx.ribbon({
      name: 'needle', width: 0.2 * Math.max(1, chunk * 0.9), head: 1, tail: 0, color: ['secondary', 'core', 'core'], glow: 0.5, segments: 16,
      path: (s, u) => {
        const dip = rise * Math.sin(6.2831853 * u * k);
        const e: readonly [number, number] = [tip[0] - ax * dip, tip[1] - ay * dip];
        return [tail[0] + (e[0] - tail[0]) * s, tail[1] + (e[1] - tail[1]) * s];
      },
      taper: (s) => Math.min(1, s * 12) * Math.min(1, (1 - s) * 7 + 0.55),
      close: ending,
    });

    // ---- loose fibres lifting off the yarn as the stitch tightens. A stream repeats every longest life: half a period.
    if (fx.p.fuzz > 0) {
      fx.sprites({
        name: 'fuzz', sprite: 'mote', rate: 5 * fx.p.fuzz * n, life: [0.35, PERIOD / 2], from: { shape: 'box', w: 0.9 * wid * 2, h: pitch * 1.6, at: [0, tip[1] - pitch] },
        dir: Math.PI / 2, spread: 1.6, speed: [0.1, 0.4], gravity: -0.3, drag: 0.5, size: [0.05, 0.085], sizeOver: keys([0, 0.3], [0.2, 1], [0.7, 0.8], [1, 0]),
        alpha: flat ? 1 : 0.65, color: ['accent', 'primary'], glow: 0.4, close: { size: keys([0, 1], [0.4, 0]) },
      });
    }

    fx.sound('sweep', { volume: 0.12, loop: true });
  },
});
