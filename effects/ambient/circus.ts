import { clamp01, defineEffect, fade, keys } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { burst, disc, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

const UP = Math.PI / 2;
/** One pass of the flyer. 2 s is a whole number of frames at 12 fps (pixel) and 15 fps (toon), so stepped themes loop exactly. */
const PERIOD = 2;
// Seconds the ending takes after stop().
const RELEASE = 0.5;
// How far below the lowest point of the arc the sawdust lies, in units.
const FLOOR = -1;
// Pieces the arc is cut into for the chalk dust shed behind the flyer.
const PIECES = 7;
// How much slower the flyer is at the top of the swing than at its ends (0 steady, 1 hanging still at the top).
const HANG = 0.6;

/** The flyer's place along the arc, 0..1, after `t` of its crossing (0..1): quick through the low ends, slow at the top. */
function swingAt(t: number): number {
  return t + (HANG * Math.sin(2 * Math.PI * t)) / (2 * Math.PI);
}

/** The share of its crossing the flyer has taken when it is at place `s` of the arc: swingAt turned inside out. */
function timeAt(s: number): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 20; i += 1) {
    const mid = (lo + hi) / 2;
    if (swingAt(mid) < s) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export default defineEffect({
  id: 'ambient.circus',
  title: 'Chalk parabola',
  category: 'ambient',
  kind: 'trail',
  objects: [],
  use: 'A trapeze flyer swings out above the ring and leaves a chalk trail bending into a clean arc that flares at the top of the swing. Play it over the ring or a stage and leave it running as set dressing.',
  find: {
    en: ['circus', 'trapeze', 'chalk trail', 'parabola', 'arc trail', 'acrobat', 'swinging bar', 'big top', 'flyer', 'sawdust', 'swing arc'],
    zh: ['马戏团', '空中飞人', '粉笔轨迹', '抛物线', '秋千', '杂技', '弧线拖尾'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 3.3,
  center: [0, 0.7],
  extentMax: 5.6,
  params: {
    span: { default: 2.6, min: 1.4, max: 4.2, about: 'Half the distance the flyer crosses, in units: the arc runs from one end to the other.' },
    height: { default: 1.8, min: 0.8, max: 3.2, about: 'How high the arc rises above its ends at the top of the swing, in units.' },
    tilt: { default: 0, min: -1, max: 1, about: 'How much higher the far end of the arc is than the near one, in units: negative makes the flyer climb in from the right side, 0 an even arc.' },
    pace: { default: 1, min: 0.7, max: 1.7, about: 'How fast the flyer crosses: 0.7 a slow drift taking most of the loop, 1.7 a quick dart.' },
    linger: { default: 0.38, min: 0.05, max: 0.45, about: 'How long the chalk stays after the flyer has gone by, as a share of the loop: small leaves a short bright streak, large a long drawn arc. A slow crossing leaves less.' },
    chalk: { default: 0.22, min: 0.06, max: 0.34, about: 'Width of the chalk trail at its middle, in units.' },
    flare: { default: 1, min: 0.5, max: 1.8, about: 'Size of the flash and ring at the top of the swing, as a share of the usual size.' },
    dust: { default: 24, min: 0, max: 60, about: 'Chalk motes shaken loose along the trail by each pass; 0 for none.' },
    sawdust: { default: 14, min: 0, max: 40, about: 'Sawdust flecks kicked up from the floor under the arc each second; 0 for none.' },
  },
  variants: {
    grand: {
      about: 'A grand big-top swing: a wide high arc, a thick chalk line that hangs long in the air.',
      params: { span: 4, height: 2.8, pace: 0.8, chalk: 0.24, linger: 0.42, flare: 1.5 },
    },
    quick: {
      about: 'A quick dart across the ring: a fast, thin streak that is gone almost at once.',
      speed: 1.2, params: { pace: 1.7, linger: 0.12, chalk: 0.15, dust: 18, flare: 0.8, sawdust: 6 },
    },
    ember: {
      about: 'A fire-act arc: a hot orange trail shedding plenty of glowing motes over a dusty floor.',
      colors: ['#ff8a2a', '#ff3d2e', '#ffe08a'], params: { dust: 56, sawdust: 30, chalk: 0.2, flare: 1.3 },
    },
    moonlit: {
      about: 'A moonlit practice swing: a cool pale arc with no sawdust kicked up.',
      colors: ['#9fb8ff', '#6f7fff', '#eef3ff'], params: { height: 2.4, linger: 0.4, dust: 36 }, parts: { sawdust: { off: true } },
    },
    skim: {
      about: 'A low skimming swing that stays near the floor and hurls up a cloud of sawdust.',
      params: { height: 0.9, tilt: 0.5, pace: 1.3, sawdust: 40, dust: 14 },
    },
    flourDust: {
      about: 'A soft fading arc of pale flour dust drifting gently without a bright flyer or apex flash.',
      colors: ['#f6f0e4', '#d8cec0', '#fffdf8'],
      glow: 0.35,
      intensity: 1.4,
      speed: 0.85,
      gravity: 0.3,
      params: { span: 2.8, height: 1.55, pace: 0.85, linger: 0.44, chalk: 0.34, dust: 60, sawdust: 0 },
      parts: {
        chalk: { size: 1.8, brightness: 0.85 },
        flyer: { off: true },
        apex: { off: true },
        sawdust: { off: true },
        light: { off: true },
      },
    },
    faintArc: {
      about: 'A faint luminous arc that sweeps cleanly behind a moving bar, without flyer, apex flare or dust.',
      colors: ['#70c4ff', '#2e80d4', '#e4f5ff'],
      opacity: 0.72,
      glow: 1.2,
      params: { span: 3.6, height: 1.45, pace: 0.85, linger: 0.44, chalk: 0.32, dust: 0, sawdust: 0 },
      parts: {
        flyer: { off: true },
        apex: { off: true },
        chalk: { off: true },
        sawdust: { off: true },
      },
    },
    sparklerTrail: {
      about: 'A glowing golden-white sparkler light trail arcing through the air and shedding bright sparks.',
      colors: ['#ff9d1c', '#d9480f', '#ffda6b'],
      glow: 1.45,
      intensity: 1.9,
      params: { span: 3.5, height: 2.2, tilt: 0.2, pace: 0.9, linger: 0.44, chalk: 0.24, flare: 0.5, dust: 60, sawdust: 0 },
      parts: {
        trail: { brightness: 1.2 },
        flyer: { size: 0.95, brightness: 1.25 },
        chalk: { size: 1.45, brightness: 1.3 },
        apex: { off: true },
        sawdust: { off: true },
      },
    },
  },
  source: 'circus/chalk-parabola',
  build(fx) {
    const { span, height, tilt, pace, chalk } = fx.p;
    const n = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;

    // The arc: a parabola from the left end to the right one, tipped by `tilt`. The place of the top, as a share of
    // the way along it, moves toward the higher end when it is tipped.
    const top = Math.min(0.85, Math.max(0.15, 0.5 + tilt / (4 * height)));
    const path = (s: number): [number, number] => [span * (2 * s - 1), height * 4 * s * (1 - s) + tilt * (2 * s - 1)];
    const apex = path(top);

    // Times, as shares of the loop. The flyer crosses in `cross`, the chalk's tail follows `lag` later and is gone by
    // the end of its own crossing, at most 0.95 of the loop, so the next pass finds an empty arc.
    const cross = Math.min(0.82, 0.5 / pace);
    const lag = Math.max(0, Math.min(fx.p.linger, 0.95 - cross));
    const headAt = (u: number): number => swingAt(clamp01(u / cross));
    const tailAt = (u: number): number => swingAt(clamp01((u - lag) / cross));
    const uTop = timeAt(top) * cross;
    // The chalk and the flyer are painted by role, so a game's colours reach all of it. Unrecoloured, the trail runs from
    // the deep tone through the main colour to the hot head.
    const chalkPaint: readonly Role[] = ['secondary', 'primary', 'core'];
    // Sawdust is the warm third colour; the dust is the chalk's own.
    const sawPaint: Role = 'accent';
    const shrinkOut = { size: keys([0, 1], [0.35, 0]) };
    // A little brighter at the top of the swing: the width and the light swell and settle either side of it.
    const nearTop = (u: number): number => Math.max(0, 1 - Math.abs(u - uTop) / (0.1 + 0.06 * cross));

    // ---- the chalk trail: a band laid along the arc, drawn out by the flyer and wiped from behind it
    fx.ribbon({
      name: 'trail', dur: PERIOD, segments: 48, path: (s) => path(s),
      head: headAt, tail: tailAt,
      width: (u) => chalk * (0.85 + 0.65 * nearTop(u)) * (u > cross + lag ? 0 : 1),
      taper: (s) => 0.3 + 0.7 * s ** 0.6,
      color: chalkPaint, alpha: (u) => (0.72 + 0.28 * nearTop(u)) * clamp01((1 - u) / 0.08), glow: 0.9,
      close: { size: keys([0, 1], [0.6, 0.5], [1, 0]), alpha: keys([0, 1], [0.8, 0]) },
    });

    // ---- the flyer, riding the arc: shapes, so the game's wind does not blow it off its path
    const place = (u: number): [number, number] => path(headAt(u));
    const flying = (u: number): number => clamp01(u / 0.04) * clamp01((cross - u) / 0.03);
    const headSize = (0.2 * chunk ** 0.5) * (0.8 + 0.2 * chalk / 0.22);
    if (soft) {
      fx.shape(glow, {
        name: 'flyer', dur: PERIOD, pos: place, size: (u) => 0.75 * flying(u), color: 'primary', color2: 'core', glow: 1,
        alpha: (u) => 0.55 + 0.25 * nearTop(u), p: { power: 1.8 },
        close: { size: keys([0, 1], [1, 0]), alpha: fade(0, 0.6) },
      });
    }
    fx.shape(disc, {
      name: 'flyer', dur: PERIOD, pos: place, size: (u) => headSize * 1.2 * flying(u), color: 'core', color2: 'core', glow: 0.8,
      p: { radius: 0.8, hole: -1, bloom: 0 },
      close: { size: keys([0, 1], [1, 0]) },
    });

    // ---- the flash at the top: a ring and a small star bloom as the flyer reaches it, then settle
    const flash = fx.p.flare;
    const burstSize = (u: number): number => {
      const t = (u - uTop) / 0.16;
      return t < 0 || t > 1 ? 0 : flash * (0.35 + 0.65 * Math.sin(Math.PI * t) ** 0.6) * (1 - 0.35 * t);
    };
    const ringSize = (u: number): number => {
      const t = (u - uTop) / 0.3;
      return t < 0 || t > 1 ? 0 : flash * (0.25 + (1 - (1 - t) ** 3));
    };
    fx.shape(burst, {
      name: 'apex', dur: PERIOD, pos: apex, size: (u) => burstSize(u) * (soft ? 1 : 0.85) * Math.sqrt(chunk), rot: fx.rand.angle(),
      color: 'core', color2: 'accent', glow: 0.9,
      p: { spikes: 4, sharp: 2.2, inner: 0.12, jitter: 0.1, radius: 0.9 },
      close: { size: keys([0, 1], [0.4, 0]) },
    });
    if (flat) {
      // Flat themes have no see-through paint: the ring is a solid band that thins away as it grows.
      fx.shape(solidRing, {
        name: 'apex', dur: PERIOD, pos: apex, size: (u) => ringSize(u), color: 'primary', color2: 'accent', glow: 0,
        p: { radius: 0.7, width: (u) => 0.12 * chunk * (1 - clamp01((u - uTop) / 0.3)) },
        close: { size: keys([0, 1], [0.4, 0]) },
      });
    } else {
      fx.shape(ring, {
        name: 'apex', dur: PERIOD, pos: apex, size: (u) => ringSize(u), color: 'primary', color2: 'accent', glow: 0.8,
        alpha: (u) => {
          const t = (u - uTop) / 0.3;
          return t < 0 || t > 1 ? 0 : 1 - t * t;
        },
        p: { radius: 0.7, width: (u) => 0.1 * (1 - clamp01((u - uTop) / 0.3) * 0.75), bloom: 0.3 },
        close: { size: keys([0, 1], [0.4, 0]) },
      });
    }

    // ---- chalk dust shaken off the trail as the flyer goes by: a few motes per piece of the arc, born as the head passes
    for (let k = 0; k < PIECES; k += 1) {
      const s = (k + 0.7) / (PIECES + 0.4);
      const [x, y] = path(s);
      fx.sprites({
        name: 'chalk', sprite: 'mote', at: timeAt(s) * cross * PERIOD, count: (fx.p.dust / PIECES) * n, emit: 0.06, life: [0.45, 0.9],
        from: { shape: 'disc', r: 0.1, at: [x, y] }, spread: 6.3, speed: [0.15, 0.55], gravity: 0.7, drag: 1.2,
        size: [0.04, 0.085], sizeOver: pix ? keys([0, 1], [0.7, 0.8], [1, 0]) : keys([0, 0.6], [0.12, 1], [1, 0.2]), alphaOver: pix ? undefined : fade(0.08, 0.5),
        color: ['core', 'primary', 'secondary'], glow: 0.8, close: shrinkOut,
      });
    }

    // ---- sawdust over the floor, a loose spray kicked up under the arc and drifting down again
    fx.sprites({
      name: 'sawdust', sprite: 'mote', rate: fx.p.sawdust * n, life: [0.6, 1],
      from: { shape: 'box', w: 2 * span * 0.95, h: 0.15, at: [0, FLOOR] }, dir: UP, spread: 0.9, speed: [0.9, 2], gravity: 3, drag: 0.4,
      size: [0.05, 0.1], sizeOver: pix ? keys([0, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.8], [0.1, 1], [1, 0.3]), alphaOver: pix ? undefined : fade(0.06, 0.4),
      color: sawPaint, glow: soft ? 0.3 : 0, close: shrinkOut,
    });

    // ---- a light that follows the flare and the pass
    fx.light({
      name: 'light', dur: PERIOD, pos: apex, color: 'primary', intensity: (u) => 0.25 + 0.9 * nearTop(u) * (u < cross + 0.1 ? 1 : 0), radius: 3 + 0.5 * span,
    });

    fx.sound('sweep', { volume: 0.3 });
    fx.sound('sparkle', { at: uTop * PERIOD, volume: 0.35 });
  },
});
