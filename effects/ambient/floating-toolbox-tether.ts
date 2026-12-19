import { defineEffect, ease, clamp01, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { toolboxCase } from '../../shapes/floating-toolbox.ts';

type Params = 'drop' | 'tug' | 'swing' | 'sag' | 'ropeWidth' | 'boxSize' | 'sparks' | 'rebound' | 'wave';

const smooth = (a: number, b: number, x: number): number => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Shared builder for the full and the reduced-motion plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const { drop, tug, swing, sag, ropeWidth, boxSize, sparks, rebound, wave } = fx.p as Record<Params, number>;
  const k = Math.sqrt(fx.intensity);
  const D = fx.duration;

  // Layout: the eye bolt sits at the top, the toolbox hangs below it on the tether.
  const anchorY = 1.05;
  const ringR = 0.155;
  const R0: Vec2 = [0, anchorY - ringR];
  const w = 0.62 * boxSize;
  const h = 0.56 * boxSize;
  const handleTop = 0.775 * h;
  const restY = R0[1] - drop - handleTop;

  // Timing: the tug pulls the rope taut, the tension pulse runs up to the anchor, then the box rebounds.
  const t0 = 0.30;
  const t1 = 0.48;
  const travel = 0.22;
  const tHit = t1 + travel;
  const end = D - 0.12;
  const pulseDur = tHit + 0.06;

  // Seeded variation: which way the slack rope bows, the swing and tilt signs, the float phase.
  const side = fx.rand.sign();
  const swingAmp = swing * fx.rand.range(0.85, 1);
  const tiltAmp = 0.10 * fx.rand.sign();
  const bobPhase = fx.rand.angle();
  const bobAmp = 0.03;

  const damp = 3.0;
  const omega = rebound * TAU;

  function pull(t: number): number {
    if (calm) {
      if (t <= t0) return 0;
      if (t < t1) return ease.inOut((t - t0) / (t1 - t0));
      const holdEnd = tHit + 0.2;
      const back = D - 0.3;
      if (t < holdEnd) return 1;
      return 1 - ease.inOut(clamp01((t - holdEnd) / (back - holdEnd)));
    }
    if (t <= t0) return 0;
    if (t < t1) return ease.outCubic((t - t0) / (t1 - t0));
    const tau = t - t1;
    return Math.exp(-damp * tau) * Math.cos(omega * tau);
  }

  function swingX(t: number): number {
    if (calm || t <= t1) return 0;
    const tau = t - t1;
    return swingAmp * Math.sin(omega * tau) * Math.exp(-damp * tau);
  }

  function bob(t: number): number {
    return calm ? 0 : bobAmp * Math.sin(TAU * 0.4 * t + bobPhase);
  }

  function tilt(t: number): number {
    const p = pull(t);
    return calm ? tiltAmp * p : tiltAmp * p + 0.045 * Math.sin(TAU * 0.4 * t + bobPhase + 1.1);
  }

  function stretchAt(t: number): number {
    const p = pull(t);
    return 0.10 * clamp01(p) - 0.06 * clamp01(-p);
  }

  function shrink(t: number): number {
    return 1 - smooth(end - 0.16, end, t);
  }

  function boxPos(t: number): Vec2 {
    return [swingX(t), restY - tug * pull(t) + bob(t)];
  }

  function attach(t: number): Vec2 {
    const a = tilt(t);
    const ht = handleTop * (1 + stretchAt(t)) * shrink(t);
    const p = boxPos(t);
    return [p[0] - ht * Math.sin(a), p[1] + ht * Math.cos(a)];
  }

  // The rope is just long enough to reach the handle when the box is at its lowest.
  const tautEnd = attach(t1);
  const L = Math.hypot(tautEnd[0] - R0[0], tautEnd[1] - R0[1]);

  function ropePoint(s: number, t: number): Vec2 {
    const b = attach(t);
    const dx = b[0] - R0[0];
    const dy = b[1] - R0[1];
    const len = Math.max(1e-4, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    const slack = Math.max(0, L - len);
    const bow = sag * Math.sqrt(slack / Math.max(0.05, tug)) * side;
    const droop = 0.2 * bow;
    const tau = Math.max(0, t - t1);
    const ripple = calm ? 0 : wave * Math.exp(-3.4 * tau) * Math.sin(TAU * (1.6 * s + (1.6 / travel) * tau)) * Math.sin(Math.PI * s);
    const off = (bow + ripple) * Math.sin(Math.PI * s);
    return [R0[0] + dx * s + nx * off, R0[1] + dy * s + ny * off - droop * Math.sin(Math.PI * s)];
  }

  // Anchor: a mounting plate and an eye bolt the tether is tied to.
  fx.shape(disc, {
    name: 'anchor', pos: [0, anchorY], size: (u) => 0.42 * shrink(u * D),
    color: 'secondary', color2: 'primary', glow: 0.2,
    p: { radius: 0.62, hole: -0.1, bloom: 0.35 },
  });
  fx.shape(ring, {
    name: 'anchor', pos: [0, anchorY], size: (u) => 0.22 * shrink(u * D),
    color: 'accent', color2: 'core', glow: 0.4,
    p: { radius: 0.55, width: 0.32, bloom: 0.35 },
  });

  // Tether: the rope, with a bright core stripe.
  const ropeW = ropeWidth * k;
  fx.ribbon({
    name: 'tether', dur: end, segments: 40, head: 1, tail: 0,
    path: (s, u) => ropePoint(s, u * end),
    width: (u) => ropeW * (1 - smooth(0.9, 1, u)),
    taper: (s) => 0.8 + 0.2 * Math.cos(TAU * 12 * s),
    color: ['accent', 'primary', 'secondary', 'primary', 'accent'], glow: 0.25,
  });
  fx.ribbon({
    name: 'tether', dur: end, segments: 40, head: 1, tail: 0,
    path: (s, u) => ropePoint(s, u * end),
    width: (u) => ropeW * 0.36 * (1 - smooth(0.9, 1, u)),
    taper: (s) => 0.7 + 0.3 * Math.sin(Math.PI * s),
    color: 'core', glow: 0.6,
  });

  // Tension pulse: a bright band that runs up the rope from the handle to the anchor.
  const pulseEnv = (t: number): number => Math.sin(Math.PI * clamp01((t - t1) / travel));
  const pulsePos = (t: number): number => 1 - clamp01((t - t1) / travel);
  const pulseW = ropeW * 2.0 + 0.05;
  fx.ribbon({
    name: 'pulse', dur: pulseDur, segments: 24, head: 1, tail: 0,
    path: (s, u) => {
      const t = u * pulseDur;
      return ropePoint(clamp01(pulsePos(t) + (s - 0.5) * 0.32), t);
    },
    width: (u) => pulseW * pulseEnv(u * pulseDur),
    taper: (s) => Math.sin(Math.PI * s),
    color: ['accent', 'core', 'accent'], glow: 0.9,
  });

  // Toolbox: the floating tool case, squashing and stretching as the tether pulls.
  fx.shape(toolboxCase, {
    name: 'toolbox', pos: (u) => boxPos(u * D), rot: (u) => tilt(u * D),
    size: [(u) => w * shrink(u * D), (u) => h * shrink(u * D)],
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.15,
    p: { stretch: (u) => stretchAt(u * D) },
  });

  // Anchor ripple: a ring that spreads from the eye bolt when the tug arrives.
  fx.shape(ring, {
    name: 'ripple', at: tHit, dur: 0.55, pos: [0, anchorY], size: 0.62,
    color: 'accent', color2: 'core', glow: 0.7,
    p: { radius: (u) => 0.22 + 0.56 * ease.outCubic(u), width: (u) => 0.22 * (1 - u), bloom: 0.8 },
  });

  // Sparks: a snap at the handle when the rope goes taut, and a clink at the anchor when the tug arrives.
  const snapAt = attach(t1);
  const sparkCount = Math.round(sparks * fx.intensity);
  if (sparkCount > 0) {
    fx.sprites({
      name: 'sparks', at: t1, sprite: 'spark', count: sparkCount,
      from: { shape: 'point', at: snapAt }, dir: Math.PI / 2, spread: 2.4,
      speed: [1.2, 3.6], drag: 2.6, gravity: 1.4, life: [0.22, 0.42],
      size: [0.06, 0.10], aspect: [2, 3.4], rot: 'velocity', sizeOver: (u) => 1 - 0.65 * u,
      alphaOver: (u) => 1 - u * u, color: ['core', 'accent', 'primary', 'secondary'], glow: 0.9,
    });
    fx.sprites({
      name: 'sparks', at: tHit, sprite: 'spark', count: Math.max(1, Math.round(sparks * 0.8 * fx.intensity)),
      from: { shape: 'point', at: [0, anchorY - 0.12] }, dir: Math.PI / 2, spread: 2.6,
      speed: [0.7, 2.2], drag: 3.2, gravity: 1.0, life: [0.18, 0.34],
      size: [0.055, 0.09], aspect: [2, 3.2], rot: 'velocity', sizeOver: (u) => 1 - 0.65 * u,
      alphaOver: (u) => 1 - u * u, color: ['core', 'accent', 'primary', 'secondary'], glow: 0.9,
    });
  }

  fx.sound('whoosh', { at: t0, volume: 0.45, pitch: 1.15 });
  fx.sound('tick', { at: t1, volume: 0.7, pitch: 0.85 });
  fx.sound('click', { at: tHit, volume: 0.5, pitch: 1.25 });
  fx.feel({ at: t1, shake: 0.12 });
  fx.feel({ at: tHit, shake: 0.06 });
}

export default defineEffect({
  id: 'ambient.floating-toolbox-tether',
  title: 'Floating toolbox tether tug',
  category: 'ambient',
  use: 'Place the anchor point at the top of the tether when a floating tool case pulls its line taut and rebounds in zero gravity.',
  find: {
    en: ['floating toolbox tugs its tether', 'tool case pulling a rope taut', 'zero gravity toolbox on a tether', 'floating tool chest rebounds on its line', 'tethered toolbox tug'],
    zh: ['漂浮工具箱拉扯系绳', '失重工具箱拉紧绳索', '工具箱拽紧缆绳回弹', '太空漂浮工具箱系绳'],
  },
  events: ['spawn', 'pickup.item'],
  timing: 'once',
  duration: 1.9,
  extent: 2,
  extentMax: 2.7,
  center: [0, -0.3],
  kind: 'cord',
  objects: ['toolbox'],
  params: {
    drop: { default: 1.4, min: 1.1, max: 1.8, about: 'Length of the tether from the anchor to the toolbox handle at rest, in units.' },
    tug: { default: 0.42, min: 0.2, max: 0.6, about: 'How far the toolbox pulls the tether taut, in units.' },
    swing: { default: 0.45, min: 0.15, max: 0.7, about: 'Sideways swing of the toolbox on the rebound, in units.' },
    sag: { default: 0.6, min: 0.25, max: 0.9, about: 'How far the slack tether bows out to the side, in units.' },
    ropeWidth: { default: 0.1, min: 0.06, max: 0.15, about: 'Thickness of the tether, in units.' },
    boxSize: { default: 1, min: 0.75, max: 1.3, about: 'Scale of the toolbox.' },
    sparks: { default: 12, min: 0, max: 28, about: 'Sparks at the snap and the anchor, 0 for none.' },
    rebound: { default: 1.5, min: 0.8, max: 2.4, about: 'Rebounds per second of the toolbox after the tug.' },
    wave: { default: 0.14, min: 0, max: 0.3, about: 'Amplitude of the tension ripple running along the tether, 0 for none.' },
  },
  variants: {
    heavy: {
      about: 'A heavy iron chest drops hard, swings wide and settles slowly.',
      colors: ['#9aa4b8', '#3c4354', '#ffd166'],
      params: { boxSize: 1.28, tug: 0.58, swing: 0.68, ropeWidth: 0.135, rebound: 0.9, drop: 1.55, sparks: 20 },
    },
    snappy: {
      about: 'A quick, tight yank with a fast rebound and a sharp ripple.',
      speed: 1.15,
      params: { drop: 1.2, tug: 0.56, swing: 0.25, rebound: 2.3, wave: 0.28, ropeWidth: 0.07, sparks: 16 },
    },
    gentle: {
      about: 'A slow, lazy float with a long sagging tether and a soft settle.',
      speed: 0.85,
      params: { drop: 1.75, tug: 0.24, swing: 0.6, sag: 0.85, rebound: 0.85, ropeWidth: 0.08, sparks: 5, wave: 0.08 },
    },
    mini: {
      about: 'A small pocket tool case on a thin cord with a tiny tug.',
      params: { boxSize: 0.75, drop: 1.15, tug: 0.26, swing: 0.3, ropeWidth: 0.06, sparks: 6, wave: 0.1 },
    },
  },
  build(fx) { make(fx, false); },
  reduced(fx) { make(fx, true); },
});
