import { bump, clamp01, defineEffect, ease, fall, keys, lerp } from '../../core/index.ts';
import { bellyPenguin } from '../../shapes/ambient-seabirds.ts';

/** The whole play, in seconds: the slide is at most 1.8 of it, the rest is snow settling and the chute's shine going out. */
const DURATION = 2.4;
/** Seconds the penguin takes to flop onto its belly at the lip before it starts to slide. */
const FLOP = 0.14;

export default defineEffect({
  id: 'ambient.seabirds',
  title: 'Tobogganing run',
  category: 'ambient',
  kind: 'figure',
  objects: ['penguin'],
  use: 'A penguin flops onto its belly at an ice lip and skids down a glossy chute, spraying snow, to vanish into a drift at the bottom. Play it at the top of the slope for a colony scene, a cheerful pickup or a level opening.',
  find: {
    en: ['penguin slide', 'tobogganing', 'belly slide', 'ice chute', 'snow spray', 'penguin', 'sliding on ice', 'sledding', 'seabird'],
    zh: ['企鹅滑雪', '企鹅滑行', '冰滑道', '雪花飞溅', '肚皮滑', '企鹅'],
  },
  events: ['dash', 'land'],
  timing: 'once',
  duration: DURATION,
  extent: 3.6,
  // At run 9 and drop 3 the chute spans 9 by 3 units, with the biggest penguin and its spray beyond.
  extentMax: 6.6,
  params: {
    run: { default: 4.8, min: 2.5, max: 9, about: 'Length of the chute along the ground, in units.' },
    drop: { default: 1.8, min: 0.4, max: 3, about: 'How far the chute falls from the lip to the bottom, in units: a gentle slope or a steep one that flattens out.' },
    slide: { default: 1.3, min: 0.8, max: 1.8, about: 'Seconds the slide takes from the lip to the drift: the slide speed.' },
    size: { default: 1, min: 0.6, max: 1.6, about: 'Size of the penguin, as a share of the usual size.' },
    lean: { default: 0.12, min: -0.35, max: 0.5, about: 'Belly angle: how far the nose tips up (positive) or down (negative) from the slope, in radians.' },
    spray: { default: 34, min: 8, max: 70, about: 'Snow thrown up from its feet, in flakes per second of the slide.' },
    fan: { default: 1.1, min: 0.5, max: 2.2, about: 'How wide the spray fans out, in radians: a tight plume or a wide sheet.' },
    sheen: { default: 1, min: 0.5, max: 2, about: 'Width and brightness of the polished streak the penguin leaves on the ice.' },
  },
  variants: {
    chick: {
      about: 'A small chick on a short, gentle slope, sliding slowly with a light dusting of snow.',
      params: { size: 0.85, run: 3.4, drop: 0.9, slide: 1.7, spray: 22, fan: 0.9 },
    },
    rocket: {
      about: 'A steep, fast run: a long drop, the nose tipped down and a heavy wide sheet of snow.',
      params: { drop: 2.8, slide: 0.85, lean: -0.25, spray: 60, fan: 1.8, run: 6.5 },
    },
    aurora: {
      about: 'A polar night run: a glittering green and violet chute with a bright streak and light snow.',
      colors: ['#4dffb2', '#3a2fa8', '#c06bff', '#f0fff8'], params: { sheen: 1.8, spray: 24 },
    },
    jelly: {
      about: 'A glowing pink slide that leaves a thick, shining track and no spray at all.',
      colors: ['#ff5fa8', '#7a1d5e', '#ffb4d9', '#fff0f8'], params: { sheen: 2, spray: 8 }, parts: { glints: { off: true } },
    },
    snowStreamers: {
      about: 'White snow streamers sliding steeply down a slope with trailing powder and a bottom drift.',
      colors: ['#f5faff', '#e4f1ff', '#ffffff', '#ffffff'],
      glow: 0.85,
      params: { run: 3.8, drop: 3, slide: 1.4, spray: 62, fan: 1.6, sheen: 1.7 },
      parts: {
        penguin: { off: true },
        sheen: { offset: [0.48, 0.32], delay: 0.12, size: 2.1 },
        spray: { offset: [0.15, 0.1], size: 1.35 },
        glints: { offset: [0.2, 0.15], size: 1.3 },
        drift: { offset: [0.2, 0.1], size: 1.35 },
      },
    },
  },
  build(fx) {
    const L = fx.p.run;
    const H = fx.p.drop;
    const T = fx.p.slide;
    const sz = fx.p.size;
    const n = fx.intensity;
    const flat = fx.look.solid > 0;
    const chunk = fx.look.chunk;

    // ---- the chute: a curve that is steep at the lip and flattens out. f is how far along it (0 lip .. 1 bottom).
    const px = (f: number): number => L * (f - 0.5);
    const py = (f: number): number => H * ((1 - f) * (1 - f) - 0.5);
    // How far along it the penguin is at an age: it starts fast and slows as the slope flattens.
    const along = (age: number): number => {
      const k = clamp01((age - FLOP) / (T - FLOP));
      return 1 - (1 - k) * (1 - k);
    };
    const slope = (f: number): number => Math.atan2(-2 * H * (1 - f), L);
    // ---- the penguin, drawn on its belly along the slope; before it slides it flops down from upright
    const body = 0.95 * sz * Math.sqrt(chunk);
    const lipAngle = slope(0) + fx.p.lean;
    const D = T + 0.1;
    fx.shape(bellyPenguin, {
      name: 'penguin', dur: D, size: (u) => body * (1 - clamp01((u * D - (T - 0.06)) / 0.16) ** 2),
      pos: (u) => {
        const age = u * D;
        const f = along(age);
        const hop = age < FLOP ? 0.6 * sz * Math.sin(Math.PI * (age / FLOP)) : 0;
        return [px(f), py(f) + hop];
      },
      rot: (u) => {
        const age = u * D;
        const flop = ease.outCubic(clamp01(age / FLOP));
        return lerp(1.25, lipAngle, flop) + (slope(along(age)) - slope(0)) * flop;
      },
      color: 'secondary', color2: 'core', color3: 'accent', glow: 0.1,
      p: { flap: (u) => 0.25 + 0.5 * bump(0.15)(u) },
    });

    // ---- the polished streak left on the ice: a wide groove and a thin bright line inside it. Both are drawn along the
    // chute up to where the penguin is, and wipe away from the top once it has gone.
    const streak = 0.3 * fx.p.sheen;
    const lit = (dur: number): ((u: number) => number) => (u) => along(FLOP + u * dur);
    const wipe = (dur: number, from: number): ((u: number) => number) => (u) => clamp01((u * dur - from) / (dur - from)) * along(FLOP + u * dur);
    const groove = T - FLOP + 0.45;
    fx.ribbon({
      name: 'chute', at: FLOP, dur: groove, path: (s) => [px(s), py(s)], head: lit(groove), tail: wipe(groove, T - FLOP),
      width: streak * (flat ? 1.3 : 1), taper: (s) => 0.35 + 0.65 * Math.sqrt(s),
      color: ['secondary', 'accent', 'primary'], alpha: keys([0, 1], [0.9, 1], [1, 0]), glow: 0.35, segments: 40,
    });
    const shine = T - FLOP + 0.35;
    fx.ribbon({
      name: 'sheen', at: FLOP, dur: shine, path: (s) => [px(s), py(s) + 0.02], head: lit(shine), tail: wipe(shine, T - FLOP),
      width: streak * 0.32, taper: (s) => 0.2 + 0.8 * Math.sqrt(s),
      color: ['core', 'accent', 'core'], alpha: keys([0, 1], [0.9, 1], [1, 0]), glow: 0.9, segments: 40,
    });

    // ---- snow thrown up from its feet, in waves as the penguin slows: each wave from where it is then
    const span = T - FLOP;
    const feet = (f: number, sx: number, sy: number): { shape: 'disc'; r: number; at: [number, number] } => ({
      shape: 'disc', r: 0.14 * sz, at: [px(f) + sx * sz, py(f) + sy * sz],
    });
    const wave = (k: number, len: number, power: number, rate: number): void => {
      const mid = along(FLOP + span * (k + len / 2));
      fx.sprites({
        name: 'spray', sprite: 'puff', at: FLOP + span * k, dur: span * len, rate: rate * n, life: [0.35, 0.6], from: feet(mid, -0.42, -0.12),
        dir: 2.35, spread: fx.p.fan, speed: [1.6 * power, 4.4 * power], gravity: 4.5, drag: 1.4, size: [0.15, 0.3], sizeOver: keys([0, 0.5], [0.3, 1], [1, 0]), rot: [0, 6.28],
        color: ['core', 'core', 'primary', 'accent'], alphaOver: fall(0.45), glow: 0.35,
      });
    };
    wave(0, 0.2, 1, fx.p.spray);
    wave(0.2, 0.25, 0.9, fx.p.spray);
    wave(0.45, 0.3, 0.7, fx.p.spray * 0.8);
    wave(0.75, 0.25, 0.5, fx.p.spray * 0.55);

    // ---- glints of ice flying off the polished track
    const glint = (k: number, len: number): void => {
      fx.sprites({
        name: 'glints', sprite: 'spark', at: FLOP + span * k, dur: span * len, rate: fx.p.spray * 0.35 * n, life: [0.25, 0.5], from: feet(along(FLOP + span * (k + len / 2)), -0.2, -0.2),
        dir: 1.9, spread: 1.4, speed: [1.5, 4], gravity: 3, drag: 1, size: [0.05, 0.09], aspect: [1.5, 3], sizeOver: fall(0.3),
        color: ['core', 'accent', 'primary'], alphaOver: fall(0.5), glow: 1,
      });
    };
    glint(0, 0.5);
    glint(0.5, 0.5);

    // ---- the snowdrift at the bottom: the penguin ploughs in and a big puff goes up where it was
    const end = feet(1, 0, 0);
    fx.sprites({
      name: 'drift', sprite: 'puff', at: T - 0.08, count: 16 * n, emit: 0.1, life: [0.5, 0.85], from: { ...end, r: 0.35 * sz },
      dir: Math.PI / 2, spread: 2.4, speed: [0.8, 3], drag: 2, gravity: 1.2, size: [0.18, 0.34], sizeOver: keys([0, 0.4], [0.35, 1], [1, 0]), rot: [0, 6.28],
      color: ['core', 'primary', 'accent'], alphaOver: fall(0.5), glow: 0.35,
    });
    fx.sprites({
      name: 'drift', sprite: 'mote', at: T - 0.05, count: 10 * n, emit: 0.1, life: [0.5, 0.9], from: { ...end, r: 0.3 * sz },
      dir: Math.PI / 2, spread: 2.6, speed: [1, 3.5], drag: 1.5, gravity: 2.5, size: [0.05, 0.1], sizeOver: fall(0.3), color: ['core', 'accent'], alphaOver: fall(0.5), glow: 1,
    });

    fx.light({ name: 'light', dur: T + 0.2, pos: [px(0.6), py(0.6)], color: 'primary', radius: 2.2 * sz + 1, intensity: keys([0, 0.8], [0.8, 0.5], [1, 0]) });
    fx.sound('whoosh', { volume: 0.7 });
    fx.sound('pop', { at: T - 0.05, volume: 0.6 });
  },
});
