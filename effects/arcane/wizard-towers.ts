import { defineEffect, ease, fade, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { wizardClimber, wizardNewel, wizardTreads } from '../../shapes/arcane-wizard-towers.ts';

type Params =
  | 'treads' | 'height' | 'spiralSpeed' | 'radius' | 'rampLength' | 'thickness' | 'sparks' | 'lantern' | 'motes';

const DURATION = 2.4;
/** The moment the climber reaches the landing, as a share of the effect. */
const ARRIVE = 0.64;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** 0 a tight coil, 1 a straight ramp: it uncoils early, holds while the climber walks up and lands, then curls back. */
const unwound = (u: number): number => smooth(0.26, 0.48, u) * (1 - smooth(0.72, 0.86, u));
/** The stair leaves smoothly before the end so stepped themes never pop. */
const leaving = (u: number): number => 1 - smooth(0.84, 0.96, u);

function make(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const flat = fx.look.solid > 0;
  const n = Math.round(p.treads);
  const rise = p.height / (n - 1);
  const rampLen = p.rampLength;
  const spin = (u: number): number => (calm ? 0.6 : p.spiralSpeed * TAU * u * 1.2);
  const halfw = Math.max(p.radius, rampLen / 2 + 0.6) + 0.7;
  const halfh = (p.height + 1.6) / 2;
  const cy = (p.height + 1.6) / 2 - 0.7;
  const geo = { halfw, halfh, cy };
  const spec = { size: [halfw, halfh] as [number, number], pos: [0, cy] as [number, number] };

  // Where the middle of tread i is, the same way the shape works it out, so the climber stands on the stair.
  const tread = (i: number, u: number): [number, number] => {
    const w = unwound(u);
    const th = i * (TAU / 6) + spin(u);
    const cs = 0.5 * p.radius * Math.sin(th);
    const cr = (i / (n - 1) - 0.5) * rampLen;
    return [cs + (cr - cs) * w, i * rise];
  };
  const climb = (u: number): number => smooth(0.18, ARRIVE, u) * (n - 1);
  const climber = (u: number): [number, number] => {
    const f = climb(u);
    const i0 = Math.min(n - 2, Math.floor(f));
    const a = tread(i0, u);
    const b = tread(i0 + 1, u);
    const t = f - i0;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 0.38];
  };

  fx.shape(wizardNewel, {
    ...spec, name: 'column', dur: DURATION, color: 'secondary', color2: 'core', color3: 'accent', glow: 0.45,
    alpha: (u) => (u < 0.96 ? 1 : 0),
    p: { ...geo, top: p.height + 0.15, show: (u) => (1 - unwound(u)) * smooth(0, 0.12, u) * leaving(u) },
  });
  fx.shape(wizardTreads, {
    ...spec, name: 'treads', dur: DURATION, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.3,
    alpha: (u) => (u < 0.96 ? 1 : 0),
    p: {
      ...geo, count: n, rise, radius: p.radius, ramp: rampLen, thick: p.thickness, w: unwound, spin,
      build: (u) => Math.min(1, u / 0.22), gone: leaving,
    },
  });
  const land = climber(ARRIVE);
  fx.shape(wizardClimber, {
    name: 'climber', dur: DURATION, size: (u) => {
      const s = smooth(0.10, 0.20, u) * leaving(u);
      return flat && s < 0.2 ? 0 : 0.54 * s;
    },
    pos: climber, alpha: (u) => (u < 0.96 ? 1 : 0), color: 'accent', color2: 'core', color3: 'secondary', glow: 0.4,
    p: { lamp: p.lantern },
  });
  fx.shape(ring, {
    name: 'landing', at: ARRIVE * DURATION, dur: 0.34, pos: [land[0], land[1] - 0.16], size: calm ? 0.95 : 1.15,
    color: 'core', color2: 'primary',
    alpha: (u) => (flat ? (u < 0.82 ? 1 : 0) : 0.9 * (1 - u * u)),
    glow: 0.85,
    p: {
      radius: (u) => 0.15 + 0.78 * ease.outCubic(u),
      width: (u) => (flat ? (u < 0.82 ? 0.22 * (1 - 0.58 * u) : 0) : 0.18 * (1 - u) * (1 - u)),
    },
  });
  if (!calm && p.sparks > 0) {
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: ARRIVE * DURATION, count: p.sparks * fx.intensity, life: [0.22, 0.48],
      from: { shape: 'point', at: [land[0], land[1] - 0.1] }, dir: Math.PI / 2, spread: 3.0, speed: [0.9, 2.8], drag: 3.2, gravity: 2.6,
      size: [0.052, 0.085], aspect: [1.8, 3.2], sizeOver: fade(0.1, 0.45), color: ['core', 'primary', 'accent'], glow: 0.95,
    });
  }
  if (!calm && p.motes > 0) {
    fx.sprites({
      name: 'motes', sprite: 'mote', rate: p.motes * fx.intensity, at: 0.08, life: [0.38, 0.68], dur: DURATION - 0.95,
      from: { shape: 'box', w: Math.max(p.radius * 2, rampLen * 0.55), h: p.height * 0.92, at: [0, p.height / 2] },
      dir: Math.PI / 2, spread: 6.28, speed: [0.05, 0.28], gravity: -0.25, size: [0.045, 0.068], alphaOver: fade(0.2, 0.45),
      color: ['core', 'accent', 'primary'], glow: 0.9,
    });
  }
  fx.sound('rise', { volume: 0.4 });
  fx.sound('sparkle', { at: ARRIVE * DURATION, volume: 0.45 });
}

export default defineEffect<Params>({
  id: 'arcane.wizard-towers',
  title: 'Unwinding wizard stair',
  category: 'arcane',
  kind: 'growth',
  objects: ['column', 'climber'],
  use: 'A wizard tower\'s spiral stair uncoils into a straight ramp as a cloaked climber walks up, then curls back when they reach the landing. Play it centred on the foot of the stair.',
  find: {
    en: ['spiral staircase', 'wizard tower', 'magic stairs', 'uncoiling stairs', 'climbing tower', 'enchanted staircase', 'arcane stair', 'ascend'],
    zh: ['螺旋楼梯', '法师塔', '魔法楼梯', '登塔', '展开的楼梯', '奥术阶梯'],
  },
  events: ['levelup', 'level.complete'],
  timing: 'once',
  duration: DURATION,
  extent: 2.9,
  center: [0, 1.8],
  extentMax: 4.5,
  params: {
    treads: { default: 12, min: 6, max: 16, about: 'Treads in the stair, one per level. Rounded to a whole number.' },
    height: { default: 3.2, min: 2.4, max: 4.6, about: 'How tall the stair climbs, in units; taller steps are further apart.' },
    spiralSpeed: { default: 1, min: 0, max: 2, about: 'How fast the coil turns while it is tight: 0 holds it still, 2 spins it twice as fast as usual.' },
    radius: { default: 0.9, min: 0.6, max: 1.3, about: 'How wide the coil spreads round the column.' },
    rampLength: { default: 3, min: 1.6, max: 4, about: 'How long the straight ramp is, left to right, in units.' },
    thickness: { default: 1, min: 0.65, max: 1.5, about: 'Thickness of each tread: 0.65 thin planks, 1.5 chunky slabs.' },
    sparks: { default: 14, min: 0, max: 30, about: 'Sparks thrown up when the climber reaches the landing; 0 for none.' },
    lantern: { default: 1, min: 0, max: 2, about: 'Brightness of the climber\'s lantern; 0 for none.' },
    motes: { default: 14, min: 0, max: 40, about: 'Specks of magic drifting up round the stair each second; 0 for none.' },
  },
  variants: {
    grand: {
      about: 'A tall, wide stair of many chunky treads, uncoiling over a long ramp.',
      params: { treads: 16, height: 4.4, radius: 1.2, rampLength: 3.8, thickness: 1.3 },
    },
    tight: {
      about: 'A short, narrow coil of few treads that whips round fast and unrolls into a short ramp.',
      params: { treads: 8, height: 2.4, radius: 0.65, rampLength: 1.8, spiralSpeed: 2 },
    },
    frost: {
      about: 'An icy blue stair with a cold lantern and plenty of drifting frost.',
      colors: ['#7fe7ff', '#2f6bff', '#e8fbff'], params: { motes: 34, lantern: 1.4 },
    },
    ember: {
      about: 'A glowing red-gold stair of heavy slabs, throwing more sparks at the landing.',
      colors: ['#ff8a2a', '#8f1d0a', '#ffd86b'], params: { thickness: 1.4, sparks: 28 },
    },
    still: {
      about: 'A calm stair: the coil hardly turns and nothing drifts or sparks, only the climb.',
      params: { spiralSpeed: 0, motes: 0, sparks: 0, lantern: 0.5 },
    },
  },
  source: 'wizard-towers/staircase-unwinding',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
