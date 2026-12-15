import { defineEffect, ease, keys, pulse, ramp } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { pitMouse, pitRim } from '../../shapes/nature-pit.ts';
import { solidRing } from '../../shapes/solid.ts';

/** One breath of the hold, in seconds: a whole number of drawings at 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 3;
// Seconds the ending takes after stop().
const RELEASE = 0.6;
// The window's quad is this many radii wide, the rim's quad (it holds the rings of falling sharpness) this many.
const WINDOW_Q = 1.25;
const RIM_Q = 1.9;
// The tiny mouse's quad is this many drawing units wide, which leaves room for its glow.
const TARGET_Q = 3.4;
const TAU = Math.PI * 2;

const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);

export default defineEffect({
  id: 'nature.birds-of-prey',
  title: 'Birds of prey',
  category: 'nature',
  use: 'A raptor, a scope or a scanning character picks out a distant target. Play it at the middle of the scene and stop it when the target is lost.',
  find: {
    en: ['bird of prey', 'raptor vision', 'eagle eye', 'eagle eye zoom', 'central pit', 'fovea', 'sharp focus', 'zoom in on target', 'hawk vision', 'scan and zoom', 'spot target'],
    zh: ['猛禽视觉', '鹰眼', '鹰眼变焦', '中央凹', '锁定目标', '聚焦放大', '猛禽'],
  },
  events: ['ui.target'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  extent: 2.6,
  extentMax: 5.4,
  params: {
    zoom: { default: 2.6, min: 1.5, max: 4, about: 'How many times larger the sharp disc shows its target than the soft field does.' },
    pitWidth: { default: 0.8, min: 0.5, max: 1.6, about: 'Radius of the sharp disc, in units.' },
    falloff: { default: 1.2, min: 0.3, max: 3, about: 'How quickly sharpness runs out away from the disc: low keeps the rings long and strong, high shortens and thins them fast.' },
    rings: { default: 3, min: 0, max: 3, about: 'Rings of falling sharpness round the disc; 0 for none. Rounded to a whole number.' },
    reach: { default: 2, min: 1.2, max: 4, about: 'Distance the disc glides to reach the target, in units.' },
    glide: { default: 1.3, min: 0.8, max: 2.4, about: 'Seconds the disc takes to glide to the target and enlarge it.' },
    mouseSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the mouse, as a share of the usual size.' },
    haze: { default: 1, min: 0, max: 2, about: 'How much soft haze fills the blurred field outside the disc; 0 for none.' },
    ticks: { default: 4, min: 0, max: 8, about: 'Reticle ticks inside the rim of the disc; 0 for none. Rounded to a whole number.' },
  },
  variants: {
    eagle: {
      about: 'A mountain eagle: a wide disc and a deep zoom, with a long unhurried glide.',
      params: { zoom: 3.6, pitWidth: 1.2, reach: 3, glide: 1.9 },
    },
    falcon: {
      about: 'A falcon\'s stoop: a quick, long dive of the disc with a hard zoom and only one ring.',
      colors: ['#ffb347', '#e8553a', '#fff2cf'], params: { glide: 0.8, reach: 3.4, zoom: 3.2, rings: 1, falloff: 2.2 },
    },
    owl: {
      about: 'A night hunt: a pale gold disc in deep blue haze, with the haze thick and no reticle.',
      colors: ['#ffd36b', '#4b4fd6', '#fff6cf'], params: { haze: 2, ticks: 0, pitWidth: 1, falloff: 0.5 },
    },
    scope: {
      about: 'A rifle scope: a tight disc with eight reticle ticks, no rings and no haze.',
      colors: ['#7dff8a', '#1f9d4a', '#d8ffdc'], params: { ticks: 8, rings: 0, haze: 0, pitWidth: 0.6, zoom: 3.4 },
    },
    mini: {
      about: 'A small, quick glance: a small disc, a short glide and a gentle zoom.',
      scale: 0.7, params: { reach: 1.3, glide: 0.9, zoom: 1.9, rings: 2 },
    },
  },
  source: 'birds-of-prey/central-pit-zoom',
  build(fx) {
    const n = fx.intensity;
    const R = fx.p.pitWidth;
    const Z = fx.p.zoom;
    const L = fx.p.reach;
    const GLIDE = fx.p.glide;
    const rings = Math.round(fx.p.rings);
    const ticks = Math.round(fx.p.ticks);
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    // World size of one drawing unit of the mouse: about four of them make its length.
    const unit = 0.12 * fx.p.mouseSize;

    // The scan runs from S to the target T along a shallow arc. T is where the mouse sits.
    const S: Vec2 = [-0.5 * L, -0.12 * L];
    const T: Vec2 = [0.5 * L, 0.14 * L];
    const dx = T[0] - S[0];
    const dy = T[1] - S[1];
    const len = Math.hypot(dx, dy);
    const bow = 0.14 * L;
    const arc = (g: number): Vec2 => [
      S[0] + dx * g - (dy / len) * bow * Math.sin(Math.PI * g),
      S[1] + dy * g + (dx / len) * bow * Math.sin(Math.PI * g),
    ];

    /** Where the disc is, how big, how strong the zoom and how the tail swings, at time u of the opening and of a hold. */
    interface State { pos: Vec2; size: number; zoom: number; wag: number }
    const opening = (u: number): State => ({
      pos: arc(ease.smooth(u)),
      size: ease.outBack(clamp01(u / 0.18)),
      zoom: 1 + (Z - 1) * ease.smooth(clamp01((u - 0.35) / 0.65)),
      wag: 0,
    });
    const holding = (u: number): State => ({
      pos: T,
      size: 1,
      zoom: Z * (1 + 0.05 * pulse(1)(u)),
      wag: 0.35 * Math.sin(u * TAU * 2),
    });

    // The rim and its rings are one world width in every theme; pixel art needs at least two art pixels of it.
    const rimWorld = Math.max(0.055 * chunk, pix ? 0.1 : 0);
    // Flat themes draw the window solid: a see-through window is a grey disc in toon and dots in pixel.
    const windowAlpha = soft ? 0.72 : 1;
    // On stop the whole lens closes like an iris, by size, solid, and is gone before the release is over.
    const closeSize = (e: number): number => (e >= 0.72 ? 0 : 1 - ease.in(e / 0.72));
    const close = { size: closeSize };

    /**
     * The sharp disc: its window, the magnified mouse inside it and its rim with the rings. `timing` says when it runs;
     * `last` steps aside at the very last instant of the opening, when the hold has already begun.
     */
    const lens = (timing: { loop?: boolean; dur?: number; at?: number }, st: (u: number) => State, last: boolean): void => {
      const quad = (u: number): number => Math.max(0.02, WINDOW_Q * R * st(u).size);
      const rimQuad = (u: number): number => Math.max(0.02, RIM_Q * R * st(u).size);
      const gone = (u: number): boolean => last && u >= 1;
      const pos = (u: number): Vec2 => st(u).pos;
      const offset = (axis: 0 | 1) => (u: number): number => {
        const s = st(u);
        return Math.max(-30, Math.min(30, ((T[axis] - s.pos[axis]) * s.zoom) / quad(u)));
      };
      fx.shape(disc, {
        name: 'window', ...timing, pos, size: quad, color: 'accent', color2: 'secondary', glow: 0,
        alpha: (u) => (gone(u) ? 0 : windowAlpha), close,
        p: { radius: 1 / WINDOW_Q, hole: -1, bloom: 0 },
      });
      fx.shape(pitMouse, {
        name: 'mouse', ...timing, pos, size: quad, color: 'core', color2: 'primary', color3: 'ink', glow: 0.5,
        alpha: (u) => (gone(u) ? 0 : 1), close,
        p: { x: offset(0), y: offset(1), scale: (u) => (unit * st(u).zoom) / quad(u), clip: 1 / WINDOW_Q, wag: (u) => st(u).wag, face: 1, bloom: 0.6 },
      });
      fx.shape(pitRim, {
        name: 'rim', ...timing, pos, size: rimQuad, color: 'primary', color2: 'secondary', color3: 'core', glow: 0.8,
        alpha: (u) => (gone(u) ? 0 : 1), close,
        p: {
          radius: 1 / RIM_Q, width: rimWorld / (RIM_Q * R), rings, falloff: fx.p.falloff, dashes: 18, ticks,
          turn: last ? 0 : 1, bloom: 0.8,
        },
      });
    };

    // ---- the soft field, outside the disc: haze that never sharpens
    // Flat themes have no see-through paint, so there the haze is small solid blobs that swell and shrink instead.
    fx.sprites({
      name: 'haze', sprite: flat ? 'mote' : 'glow', rate: (flat ? 3.5 : 5) * fx.p.haze * n, life: [1.2, 1.5],
      from: { shape: 'disc', r: 0.5 * L + 1.1 * R }, speed: [0.05, 0.2],
      size: flat ? [0.1, 0.22] : [0.35 * R + 0.15, 0.8 * R + 0.3],
      sizeOver: flat ? keys([0, 0], [0.4, 1], [1, 0]) : keys([0, 0.6], [0.5, 1], [1, 0.8]),
      alpha: soft ? 0.5 : 1, alphaOver: flat ? undefined : (u) => Math.min(clamp01(u / 0.35), clamp01((1 - u) / 0.35)),
      color: ['secondary', 'primary'], glow: 1, close: { size: keys([0, 1], [0.5, 0]) },
    });

    // ---- the scan: a streak behind the disc as it glides to the target, and the tiny mouse it glides to
    fx.ribbon({
      name: 'scan', loop: false, dur: GLIDE, path: (s) => arc(s), head: (u) => ease.smooth(u),
      tail: (u) => Math.max(0, ease.smooth(u) - 0.65 * (1 - ease.in(clamp01((u - 0.7) / 0.3)))),
      width: keys([0, 0], [0.15, 0.1 * chunk], [0.8, 0.1 * chunk], [1, 0]), color: ['accent', 'primary'], alpha: 1, glow: 0.7, segments: 24,
    });
    // The mouse, tiny, where it waits: it is gone by the time the disc covers it.
    fx.shape(pitMouse, {
      name: 'target', loop: false, dur: GLIDE, pos: T, size: (u) => TARGET_Q * unit * (1 - ease.in(clamp01((u - 0.45) / 0.35))) + 0.001,
      color: 'core', color2: 'primary', color3: 'ink', glow: 0.5,
      p: { x: 0, y: 0, scale: 1 / TARGET_Q, clip: 9, wag: 0, face: 1, bloom: 1 },
    });

    // ---- the disc, gliding to the target and enlarging it, then holding there
    lens({ loop: false, dur: GLIDE }, opening, true);
    lens({ at: GLIDE }, holding, false);

    // ---- the lock: a ring closes on the disc as it settles
    if (flat) {
      fx.shape(solidRing, {
        name: 'lock', loop: false, at: GLIDE * 0.88, dur: 0.4, pos: T, size: 1.8 * R, color: 'accent', color2: 'primary', glow: 0,
        p: { radius: ramp(0.95, 0.56, ease.outCubic), width: ramp(0.07 * chunk, 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'lock', loop: false, at: GLIDE * 0.88, dur: 0.4, pos: T, size: 1.8 * R, color: 'accent', color2: 'core', glow: 0.8,
        alpha: keys([0, 0], [0.2, 0.9], [1, 0]), p: { radius: ramp(0.95, 0.56, ease.outCubic), width: ramp(0.08, 0.02), bloom: 0.8 },
      });
    }
    fx.light({ name: 'light', loop: false, dur: GLIDE, pos: T, color: 'primary', intensity: ramp(0.1, 0.5, ease.in), radius: 2.5 * R + 1 });
    fx.light({ name: 'light', at: GLIDE, pos: T, color: 'primary', intensity: (u) => 0.5 + 0.15 * pulse(1)(u), radius: 2.5 * R + 1 });

    fx.sound('sweep', { volume: 0.5 });
    fx.sound('pop', { at: GLIDE * 0.9, volume: 0.45 });
  },
});
