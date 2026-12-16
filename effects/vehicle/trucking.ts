import { clamp01, defineEffect, fall, keys } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { rumbleBars, trailerFlex } from '../../shapes/vehicle-trucking.ts';

type ParamKey = 'length' | 'stiffness' | 'bump' | 'travel' | 'damping' | 'echo' | 'dust' | 'rattle' | 'bars' | 'line';

/** One bump of the road, repeated: 2 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 2;
/** Seconds into the period that the front wheels cross the strip and the hitch takes the jolt. */
const HIT = 0.06;
/** Seconds the sway's last ring-down is left before the period closes. */
const SETTLE = 0.3;
/** The box's half height and where the ground is under it, in units. */
const HH = 0.6;
const GROUND = -0.98;
/** Half the height of the box's quad: room for the biggest sway and the wheels. */
const QUAD_H = 2.4;
/** The most a bump may lift the box, whatever a game sets live. */
const MAX_BUMP = 0.8;

const smooth = (a: number, b: number, x: number): number => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function buildTrucking(fx: Fx<ParamKey>, calm: boolean): void {
  const n = fx.intensity;
  const L = fx.p.length / 2;
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;
  const travel = fx.p.travel;
  const lw = 0.075 * fx.p.line * Math.sqrt(chunk);
  // The wave. Every point along the box starts to ring when the front reaches it, so a stiffer frame rings faster and
  // settles sooner. The ring-down is taken away over the last part of the period by `end`, so each bump joins the next.
  const calmScale = calm ? 0.35 : 1;
  const freq = (): number => (calm ? 0.8 : 1.3) * fx.input('stiffness', fx.p.stiffness);
  const decay = (): number => fx.p.damping * (1.2 + 0.7 * fx.input('stiffness', fx.p.stiffness));
  const amp = (): number => (Math.min(MAX_BUMP, fx.input('bump', fx.p.bump)) * calmScale) / (0.5 + 0.5 * fx.input('stiffness', fx.p.stiffness));
  const endFrom = Math.min(HIT + travel + SETTLE, PERIOD - 0.45);
  const endAt = (t: number): number => 1 - smooth(endFrom, PERIOD - 0.04, t);
  const sway = (s: number, t: number): number => {
    const tau = t - HIT - travel * s;
    if (tau <= 0) return 0;
    return Math.sin(6.2831853 * freq() * tau) * Math.exp(-decay() * tau) * smooth(0, 0.12, tau) * amp() * endAt(t) * (0.55 + 0.7 * s);
  };
  const gx = L - 0.1;
  const barPitch = 0.26;
  const closeShow = keys([0, 1], [0.45, 0]);
  const closeBoxSize = keys([0, 1], [0.45, 1], [0.5, 0]);

  // The roles. The body is primary with secondary ribs and lower chassis band and accent doors, hitch and wheels; the wave crest is core.
  const ghost: Role = 'secondary';

  // ---- the rumble strip under the hitch end: bars that jump one after another
  fx.shape(rumbleBars, {
    name: 'strip', pos: [gx, GROUND + 0.8 * 0.72], size: [(Math.round(fx.p.bars) * barPitch) / 2 + 0.28, 0.72],
    color: 'accent', color2: 'core', alpha: 1,
    p: {
      n: Math.round(fx.p.bars), pitch: barPitch, bar: 0.14 * Math.sqrt(chunk), h: calm ? 0.18 : 0.34,
      t: (u) => Math.max(0, u * PERIOD - HIT), gap: 0.055, show: 1,
    },
    close: { p: { show: closeShow }, size: closeBoxSize },
  });

  // ---- the ghost: the same box a beat behind, trailing slightly in -x so the settling is seen after the sway has passed
  fx.shape(trailerFlex, {
    name: 'echo', pos: [-0.14 - fx.p.echo * 0.8, 0], size: [L + 0.8, QUAD_H], color: ghost, color2: ghost, color3: ghost, glow: 0.5,
    alpha: soft ? 0.58 : 1,
    p: {
      len: L, hh: HH, amp: () => amp(), t: (u) => u * PERIOD - HIT - fx.p.echo, travel, freq, decay,
      end: (u) => endAt(u * PERIOD - fx.p.echo), lw: lw * (soft ? 0.78 : 0.7), pitch: 0.9, body: 0, show: 1,
    },
    close: { p: { show: closeShow }, size: closeBoxSize },
  });

  // ---- the box: outline, panel, ribs, doors, hitch and wheels, bent by the wave
  fx.shape(trailerFlex, {
    name: 'box', pos: [0, 0], size: [L + 0.8, QUAD_H], color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.9,
    alpha: 1,
    p: {
      len: L, hh: HH, amp: () => amp(), t: (u) => u * PERIOD - HIT, travel, freq, decay,
      end: (u) => endAt(u * PERIOD), lw, pitch: 0.9, body: 1, show: 1,
    },
    close: { p: { show: closeShow }, size: closeBoxSize },
  });

  // ---- the crest: a bright band that rides the roof from the hitch to the rear doors with the wave
  const front = (u: number): number => (u * PERIOD - HIT) / travel;
  fx.ribbon({
    name: 'crest', segments: 56,
    path: (s, u) => [L - 2 * L * s, HH + 0.08 + sway(s, u * PERIOD)],
    head: (u) => clamp01(front(u)),
    tail: (u) => clamp01(front(u) - 0.34),
    width: (u) => (front(u) < 0 || front(u) > 1.34 ? 0 : (soft ? 0.18 : 0.14 * chunk) * Math.min(1, 6 * clamp01(front(u))) * Math.min(1, 4 * (1.34 - front(u)))),
    taper: (s) => 0.25 + 0.75 * s,
    color: ['secondary', 'primary', 'core'], alpha: 1, glow: 1,
    close: { size: keys([0, 1], [0.36, 0]), alpha: keys([0, 1], [0.36, 1], [0.4, 0]) },
  });

  // ---- dust thrown up at the strip: it hangs a moment and thins out
  if (fx.p.dust >= 1) {
    fx.sprites({
      name: 'dust', sprite: 'puff', count: fx.p.dust * n, emit: 0.22, at: HIT + 0.02,
      life: [0.5, 0.85], from: { shape: 'box', w: Math.max(0.6, fx.p.bars * 0.25), h: 0.12, at: [gx, GROUND + 0.14] },
      dir: Math.PI * 0.65, spread: 1.3, speed: calm ? [0.4, 1.0] : [0.9, 2.3], gravity: -0.5, drag: 2,
      size: [0.18, 0.35], sizeOver: soft ? keys([0, 0.4], [0.28, 1], [1, 0.85]) : keys([0, 0.45], [0.3, 1], [0.82, 0.35], [1, 0]),
      rot: [0, 6.28], color: 'secondary', alpha: soft ? 0.8 : 1,
      alphaOver: soft ? keys([0, 0], [0.12, 1], [1, 0]) : keys([0, 1], [1, 1]),
      glow: 0.3, close: { size: keys([0, 1], [0.35, 0]) },
    });
  }

  // ---- sparks shaken off the rear doors when the sway arrives there
  if (fx.p.rattle >= 1) {
    fx.sprites({
      name: 'rattle', sprite: 'spark', count: fx.p.rattle * n, emit: 0.14, at: HIT + travel,
      life: [0.32, 0.55], from: { shape: 'line', from: [-L, -HH * 0.7], to: [-L, HH * 0.7] },
      dir: Math.PI * 0.9, spread: 1.1, speed: calm ? [0.6, 1.3] : [1.1, 2.5], gravity: 6, drag: 1.5,
      size: [0.07, 0.12], aspect: [2.0, 3.4], sizeOver: fall(0.35), color: ['core', 'accent', 'primary'], glow: 1,
      close: { size: keys([0, 1], [0.35, 0]) },
    });
  }

  fx.light({ name: 'light', at: HIT, dur: 0.5, pos: [gx, GROUND + 0.45], color: 'accent', intensity: keys([0, 0], [0.1, 1], [1, 0]), radius: 3 });

  if (!calm) fx.feel({ at: HIT, shake: 0.12 });
  fx.sound('heavy', { at: HIT, volume: 0.5 });
  fx.sound('hit', { at: HIT + travel, volume: 0.3, pitch: 0.7 });
}

export default defineEffect({
  id: 'vehicle.trucking',
  title: 'Trailer flex',
  category: 'vehicle',
  kind: 'deform',
  objects: ['box', 'echo', 'strip'],
  use: 'A loaded truck crosses a rumble strip or a bad patch of road and its long trailer sways in a slow wave from the hitch to the rear doors. Play it at the trailer\'s middle, facing +x (the hitch end), and stop it when the road is smooth.',
  find: {
    en: ['trailer flex', 'trailer sway', 'rumble strip', 'truck bump', 'long haul', 'trucking', 'lorry', 'semi trailer', 'road bump', 'rough road', 'articulated lorry'],
    zh: ['拖车摇摆', '车厢晃动', '减速带', '卡车颠簸', '长途货运', '挂车', '路面颠簸'],
  },
  events: ['world.quake'],
  timing: 'reactive',
  duration: PERIOD,
  release: 0.4,
  attack: 0.1,
  // The box runs from the rear doors to the hitch bar and the strip lies just past it; at length 10 that is 6.6 units.
  extent: 4.6,
  extentMax: 6.8,
  params: {
    length: { default: 6.4, min: 3.2, max: 10, about: 'Length of the trailer box, in units: 3.2 a short box, 10 a long haul.' },
    stiffness: { default: 1, min: 0.4, max: 2.5, about: 'How stiff the frame is: 0.4 wallows in a slow, wide, long-lasting sway, 2.5 shivers quickly in a small, tight one. The game can also drive this live with handle.set("stiffness", n).' },
    bump: { default: 0.35, min: 0.08, max: 0.8, about: 'How high the bump throws the box, in units. The game can also drive this live with handle.set("bump", n).' },
    travel: { default: 0.7, min: 0.3, max: 1.2, about: 'Seconds the sway takes to run from the hitch to the rear doors: the delay before the back end feels the bump.' },
    damping: { default: 1, min: 0.5, max: 2, about: 'How fast the sway dies away once it has passed: 0.5 rings on, 2 settles level almost at once.' },
    echo: { default: 0.16, min: 0.05, max: 0.4, about: 'Seconds the ghost outline trails the box: the cab and load settling a beat behind.' },
    dust: { default: 10, min: 0, max: 30, about: 'Puffs of dust thrown up at the strip; 0 for none.' },
    rattle: { default: 8, min: 0, max: 24, about: 'Sparks shaken off the rear doors as the sway reaches them; 0 for none.' },
    bars: { default: 6, min: 3, max: 10, about: 'Bars in the rumble strip. Rounded to a whole number.' },
    line: { default: 1, min: 0.6, max: 2, about: 'Weight of the outline: 0.6 a fine line, 2 a heavy one.' },
  },
  variants: {
    wallow: {
      about: 'A heavily loaded trailer: a big, slow, soft sway that takes long to settle and throws little dust.',
      params: { stiffness: 0.45, bump: 0.55, travel: 1.1, damping: 0.6, dust: 4 }, speed: 0.9,
    },
    tanker: {
      about: 'A tanker full of liquid: blue, a long slow slosh with no rattle and no dust.',
      colors: ['#4fc3ff', '#2468ff', '#d6f6ff'], params: { stiffness: 0.6, bump: 0.45, travel: 1, damping: 0.7, length: 8 },
      parts: { rattle: { off: true }, dust: { off: true } },
    },
    rigid: {
      about: 'A stiff box: a small, quick shiver that crosses the trailer almost at once.',
      params: { stiffness: 2.4, bump: 0.14, travel: 0.35, damping: 1.4, echo: 0.08 }, parts: { echo: { off: true } },
    },
    desert: {
      about: 'A dusty gravel road: sandy colours, a long strip and a storm of dust and loose sparks.',
      colors: ['#f0b25a', '#b8742e', '#ffe6a8'], params: { dust: 28, rattle: 16, bars: 10, bump: 0.45 },
    },
    mini: {
      about: 'A small delivery van: a short box, a quick sway and a short strip, drawn small.',
      scale: 0.7, params: { length: 3.6, travel: 0.4, bars: 4, bump: 0.3, dust: 6, rattle: 4 },
    },
  },
  source: 'trucking/trailer-flex',
  build(fx) {
    buildTrucking(fx, false);
  },
  reduced(fx) {
    buildTrucking(fx, true);
  },
});
