import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { warpArc, warpFan } from '../../shapes/ambient-warpfan.ts';
import { disc, glow } from '../../shapes/basic.ts';

type Params =
  | 'threads' | 'reach' | 'fan' | 'slack' | 'shiver' | 'quiver' | 'thickness' | 'strap' | 'fibres' | 'pulse' | 'arcWidth';

/** One lean, seconds. A multiple of 1/3 s, so the stepped themes close the loop. */
const PERIOD = 2;
/** Where in the lean the fan comes taut: the strap has been drawn back by then, and the quiver starts. */
const PULL = 0.35;
/** Seconds the ending takes: the fan lets go and draws in to its anchor. */
const RELEASE = 0.5;

/** How taut the warp is over one lean: slack, drawn slowly taut, held, then let slowly out again. 0 at both ends. */
function tautness(u: number): number {
  if (u < PULL) return 0.25 + 0.75 * ease.inOut(u / PULL);
  if (u < 0.7) return 1;
  return 1 - 0.75 * ease.smooth((u - 0.7) / 0.3);
}

/** The quiver after the warp comes taut: a ring-down at `cycles` per lean, a faint tremble before it. Gone by the end. */
function quiverOf(cycles: number): (u: number) => number {
  return (u) => {
    if (u >= PULL) return Math.exp(-(u - PULL) * 7) * Math.sin(TAU * cycles * (u - PULL));
    const early = 1 - ease.smooth(Math.min(1, Math.max(0, (u - 0.25) / 0.1)));
    return 0.1 * ((tautness(u) - 0.25) / 0.75) * early * Math.sin(TAU * 9 * u);
  };
}

/** Both versions share one builder; `calm` is the reduced-motion one: the fan comes taut but hardly quivers. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.reach;
  const k = fx.intensity;
  const S = fx.p.fan / 2;
  const flat = fx.look.solid > 0;
  const sag = 0.28 * R * fx.p.slack;
  const amp = (calm ? 0.2 : 1) * 0.07 * R * fx.p.shiver;
  const ring = quiverOf(fx.p.quiver);
  const shake = (u: number): number => amp * ring(u);
  const lean = fx.p.strap;

  // The quad: from just behind the anchor to the arc's far reach, and high enough for the widest fan, the sag and the quiver.
  const x0 = -0.2;
  const x1 = R * 1.02 + 0.45;
  const half = Math.min(R * Math.sin(Math.min(S, 1.5)) * 1.02 + sag + 1.4 * amp + 0.5, 6);
  const cx = (x0 + x1) / 2;
  const fan = { n: Math.round(fx.p.threads), spread: fx.p.fan, sag, ax: -cx };
  const draw = (e: number): number => 1 - ease.inOut(Math.min(1, e / 0.85));
  const gone = keys([0, 1], [0.88, 1], [1, 0]);
  const closing = { reach: draw, sag: draw, shake: draw };

  // ---- The warp: a fan of threads in the first three colours, striped as a weaver sets them out. The core draws
  // the thread's width thinner when the theme turns fades into shrinking; the shape never draws below one art pixel.
  fx.shape(warpFan, {
    name: 'threads', pos: [cx, 0], size: [(x1 - x0) / 2, half], color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.5,
    p: { ...fan, reach: R, tension: tautness, shake, width: 0.045 * fx.p.thickness, mode: 0 },
    close: { p: closing, alpha: gone },
  });

  // ---- The strain runs back along the threads, bright, from the arc to the anchor, the moment the fan comes taut.
  const where = (u: number): number => 1 - (u - PULL) / 0.17;
  const gate = keys([0, 0], [PULL - 0.005, 0], [PULL + 0.01, 1], [PULL + 0.15, 1], [PULL + 0.18, 0]);
  fx.shape(warpFan, {
    name: 'pulse', pos: [cx, 0], size: [(x1 - x0) / 2, half], color: 'core', color2: 'core', color3: 'core', glow: 1,
    p: { ...fan, reach: R, tension: tautness, shake, width: 0.045 * fx.p.thickness, mode: 1, pulse: where, pulseW: (u) => 0.045 * fx.p.pulse * gate(u) },
    close: { p: closing, alpha: gone },
  });

  // ---- The bright arc the threads end on. It brightens and thickens as the warp comes taut.
  const arcW = (calm ? 1 : 1) * 0.05 * fx.p.arcWidth;
  fx.shape(warpArc, {
    name: 'arc', pos: [cx, 0], size: [(x1 - x0) / 2, half], color: 'core', color2: 'accent', color3: 'primary', glow: 0.9,
    alpha: (u) => 0.55 + 0.45 * tautness(u),
    p: { ...fan, reach: R, tension: tautness, shake, arc: (u) => arcW * (0.7 + 0.6 * tautness(u)) },
    close: { alpha: gone, p: { ...closing, arc: (e: number) => 1 - ease.smooth(Math.min(1, e / 0.7)) } },
  });

  // ---- The strap: the weaver leans back, so the band across the arc's ends bows away from the anchor as it comes taut.
  const wob = (th: number): number => (0.75 + 0.25 * Math.sin(th * 5 + 1.3)) * (1 - 0.35 * Math.cos(th * 3));
  const endAt = (sgn: number, u: number): [number, number] => {
    const t = tautness(u);
    const th = sgn * S;
    const len = R * (0.93 + 0.07 * t);
    return [len * Math.cos(th), len * Math.sin(th) - sag * (1 - t) + shake(u) * wob(th)];
  };
  fx.ribbon({
    name: 'strap', segments: 20, head: 1, tail: 0, color: ['accent', 'secondary', 'accent'], glow: 0.3,
    width: (u) => 0.2 * (0.8 + 0.4 * tautness(u)), taper: (s) => 0.55 + 0.45 * Math.sin(Math.PI * s),
    path: (s, u) => {
      const a = endAt(1, u);
      const b = endAt(-1, u);
      const bow = lean * 0.28 * R * (0.35 + 0.65 * tautness(u)) * Math.sin(Math.PI * s) ** 0.8;
      return [a[0] + (b[0] - a[0]) * s + bow, a[1] + (b[1] - a[1]) * s];
    },
    close: { size: keys([0, 1], [0.3, 0]), alpha: gone },
  });

  // ---- The anchor: the knot at the fixed end where every thread meets. It brightens with the strain.
  if (flat) {
    fx.shape(disc, {
      name: 'anchor', size: (u) => 0.2 + 0.1 * tautness(u), color: 'primary', color2: 'core', glow: 0, p: { radius: 0.9 },
      close: { size: keys([0, 1], [0.8, 0]) },
    });
  } else {
    fx.shape(glow, {
      name: 'anchor', size: (u) => 0.5 + 0.25 * tautness(u), color: 'primary', color2: 'core', glow: 1, alpha: (u) => 0.45 + 0.4 * tautness(u),
      p: { power: 1.4 },
    });
  }

  // ---- Loose fibres: when the warp comes taut a few of them are shaken off the arc and drift up.
  if (!calm || fx.p.fibres > 0) {
    fx.sprites({
      name: 'fibres', sprite: 'spark', at: PULL * PERIOD, emit: 0.12, count: fx.p.fibres * k * (calm ? 0.5 : 1), life: [0.5, 0.9],
      from: { shape: 'arc', r: R, a0: -S, a1: S, at: [0, 0] }, spread: 0.7, speed: [0.5, 1.5], drag: 1.8, gravity: -0.5,
      size: [0.05, 0.08], aspect: [2.2, 4], sizeOver: keys([0, 0.3], [0.2, 1], [1, 0]), alphaOver: fade(0.1, 0.5),
      color: ['accent', 'primary', 'secondary'], glow: 0.8, wobble: { amp: 0.06, freq: 1.4 },
    });
  }
  // When the warp is let go, the fan shakes a last few fibres off as it draws in.
  fx.sprites({
    name: 'fibres', when: 'stop', sprite: 'spark', count: fx.p.fibres * 0.4 * k, emit: 0.1, life: [0.2, 0.3],
    from: { shape: 'arc', r: R, a0: -S, a1: S, at: [0, 0] }, spread: 0.7, speed: [1, 2.5], drag: 3,
    size: [0.05, 0.08], aspect: [2.2, 3], sizeOver: keys([0, 1], [0.7, 0.8], [1, 0]), color: ['accent', 'primary', 'secondary'], glow: 0.8,
  });

  fx.light({ name: 'light', pos: [R * 0.5, 0], color: 'primary', intensity: (u) => 0.25 + 0.4 * tautness(u), radius: R + 1 });
  fx.sound('rise', { volume: 0.25 });
  fx.sound('sparkle', { when: 'stop', volume: 0.3 });
}

export default defineEffect({
  id: 'ambient.andean',
  title: 'Warp fan tightening',
  category: 'ambient',
  kind: 'cord',
  objects: [],
  use: 'A weaver leans back and the fan of warp threads comes taut in a bright arc, shivers, settles and slackens, over and over. Place it at the fixed end of the warp and point it the way the fan opens (+x); stop it when the weaving stops.',
  find: {
    en: ['weaving', 'loom', 'warp threads', 'backstrap loom', 'thread tension', 'taut strings', 'string quiver', 'andean textile', 'craft ambience', 'fibre fan'],
    zh: ['织布', '织机', '经线', '腰机', '线张紧', '安第斯纺织', '手工艺', '丝线'],
  },
  events: ['charge.gather'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  extent: 2.1,
  center: [1.5, 0],
  extentMax: 6,
  params: {
    threads: { default: 9, min: 5, max: 15, about: 'Warp threads in the fan, laid out in stripes of three colours. Rounded to a whole number.' },
    reach: { default: 2.4, min: 1.5, max: 4, about: 'Length of the threads, from the anchor to the bright arc, in units.' },
    fan: { default: 1.1, min: 0.6, max: 2.2, about: 'Angle the fan opens through, in radians: 0.6 a narrow bundle, 2.2 nearly a half circle.' },
    slack: { default: 1, min: 0.2, max: 1.8, about: 'How far the threads sag when the weaver lets them go slack; 0.2 is barely a droop.' },
    shiver: { default: 1, min: 0, max: 2, about: 'How hard the fan quivers once it comes taut; 0 for no quiver at all.' },
    quiver: { default: 7, min: 3, max: 12, about: 'How fast the fan quivers, in shakes per lean: 3 a slow wave, 12 a buzz.' },
    thickness: { default: 1, min: 0.5, max: 2, about: 'Thickness of the threads: 0.5 fine yarn, 2 heavy cord.' },
    strap: { default: 1, min: 0.4, max: 1.8, about: 'How far the strap bows back as the weaver leans: 0.4 hardly at all, 1.8 a deep lean.' },
    fibres: { default: 10, min: 0, max: 24, about: 'Loose fibres shaken off the arc each time the warp comes taut; 0 for none.' },
    pulse: { default: 1, min: 0, max: 2, about: 'Width of the bright band of strain that runs back along the threads to the anchor; 0 for none.' },
    arcWidth: { default: 1, min: 0.5, max: 2, about: 'Thickness of the bright arc the threads end on.' },
  },
  variants: {
    festival: {
      about: 'A feast-day warp in loom reds, turquoise and gold: more threads, a wider fan and a strong run of strain.',
      colors: ['#e0245e', '#14b8a6', '#ffc233', '#fff1c9'], params: { threads: 13, fan: 1.5, pulse: 1.6, fibres: 16 },
    },
    slack: {
      about: 'A loose, drooping warp that barely comes taut: deep sag, a faint quiver and no run of strain.',
      params: { slack: 1.8, shiver: 0.35, strap: 0.5, fibres: 3 }, parts: { pulse: { off: true } }, volume: 0.6,
    },
    twang: {
      about: 'A tight warp that is plucked: a hard, fast quiver that throws off a cloud of fibres.',
      params: { shiver: 2, quiver: 11, fibres: 24, strap: 1.4, slack: 0.5 }, speed: 1.2, pitch: 1.15,
    },
    fine: {
      about: 'Fine thread for a delicate cloth: a dense fan of thin threads on a long reach.',
      params: { threads: 15, thickness: 0.5, reach: 3.2, fan: 1.5, arcWidth: 0.6, fibres: 4 },
    },
    altiplano: {
      about: 'A cold highland dusk: blue-white threads, a bold arc and a slow, deep lean.',
      colors: ['#8fd3ff', '#3f6fd9', '#e6f6ff'], params: { arcWidth: 1.6, strap: 1.5, quiver: 4 }, speed: 0.75,
    },
    greyStrings: {
      about: 'Thin grey strings pulled from slack into a tight, quivering bundle with a faint silver glint of tension.',
      colors: ['#8c8c8c', '#585858', '#a8a8a8', '#dcdcdc'],
      glow: 0.25,
      params: { threads: 12, thickness: 0.65, fan: 0.95, reach: 2.8, slack: 1.3, shiver: 1.15, quiver: 9, pulse: 0.9, arcWidth: 0.5, fibres: 0 },
      parts: { strap: { off: true }, arc: { off: true }, anchor: { off: true }, fibres: { off: true } },
    },
  },
  source: 'andean/warp-fan-tightening',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
