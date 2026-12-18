import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { paperWad, scuffedDustRing } from '../../shapes/crumpled-ball-hop.ts';

const duration = 1.55;
type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function hop(fx: Builder, calm: boolean) {
  const { radius, height, spin, crinkle, spread, depth, count, puffSize, hang } = fx.p as Record<'radius' | 'height' | 'spin' | 'crinkle' | 'spread' | 'depth' | 'count' | 'puffSize' | 'hang', number>;
  const strength = Math.sqrt(fx.intensity);
  const lift = height * (calm ? 0.18 : 1) * strength;
  const size = radius * strength;
  const bounds = (u: number) => lift * arc(u * duration) + size * 2.22 * body(u);
  const first = hang;
  const last = first * 1.72;
  const squash = calm ? 0.06 : 0.21;
  const startAngle = fx.rand.range(-0.7, 0.7);
  const turn = spin * (calm ? 0.08 : 1);
  const travel = (t: number) => t < first ? t / first : 1 + Math.min(1, (t - first) / (last - first));
  const arc = (t: number) => {
    const phase = travel(t);
    const f = phase < 1 ? phase : phase - 1;
    return 4 * f * (1 - f) * (phase < 1 ? 1 : 0.5);
  };
  const body = keys([0, 0.65], [0.065, 1], [0.78, 1], [0.84, 0.92], [0.94, 0]);
  for (const [at, weight] of [[0, 0.7], [first, 1], [last, 0.82]] as const) {
    const reach = spread * strength * weight * (calm ? 0.78 : 1);
    const dur = 0.42 * weight;
    fx.shape(scuffedDustRing, {
      name: 'dustRings', at, dur, space: 'ground', size: reach,
      color: 'secondary', color2: 'accent', glow: 0,
      alpha: fx.look.solid > 0 ? 1 : fall(0.42),
      p: { radius: ramp(0.29, 0.89, ease.out), width: ramp(0.17, 0, u => u * u),
        scatter: ramp(0, 1.5, u => u * u), depth },
    });
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'dustPuffs', at, sprite: 'puff', count: Math.ceil(count * weight * fx.intensity / 2),
        life: [dur * 0.58, dur], dir: side > 0 ? 0.28 : Math.PI - 0.28, spread: 0.31,
        speed: [reach * 2.8, reach * 5.1], drag: 4, gravity: -1.1,
        size: [puffSize * 0.78, puffSize * 1.25], sizeOver: keys([0, 0.32], [0.36, 1], [1, 0]),
        color: ['accent', 'primary', 'secondary'], alphaOver: fall(0.4), glow: 0,
      });
    }
    fx.sound('hit', { at, volume: 0.26 * weight });
  }
  fx.shape(paperWad, {
    name: 'paperBall', dur: duration, size: bounds, color: 'primary', color2: 'secondary', color3: 'core',
    alpha: fx.look.solid > 0 ? 1 : fall(0.82), glow: 0,
    p: {
      radius: u => size * body(u) / Math.max(0.001, bounds(u)),
      rise: u => lift * arc(u * duration) / Math.max(0.001, bounds(u)),
      turn: u => startAngle + turn * travel(u * duration), crinkle,
      press: u => squash * Math.max(0, 1 - Math.min(u * duration, Math.abs(u * duration - first), Math.abs(u * duration - last)) / 0.09),
    },
  });
}

export default defineEffect({
  id: 'jump.crumpled-ball-hop',
  title: 'Crumpled paper ball hop',
  category: 'jump',
  use: 'Place at ground level for a wad of paper that hops twice, kicking up a broken dust ring on each landing.',
  find: {
    en: ['crumpled ball hopping dust rings', 'bouncing paper wad', 'paper ball double bounce', 'scrunched paper landing dust'],
    zh: ['皱纸团弹跳扬尘', '纸球落地尘环', '废纸团跳两下'],
  },
  events: ['land'],
  timing: 'once', duration, extent: 2, extentMax: 2.75,
  kind: 'rings', objects: ['paperBall'],
  params: {
    radius: { default: 0.39, min: 0.26, max: 0.52, about: 'Radius of the crushed paper ball.' },
    height: { default: 1.12, min: 0.55, max: 1.55, about: 'Height of the first hop above the floor.' },
    spin: { default: 2.7, min: 0.45, max: 5, about: 'Radians the paper tumbles through on each hop.' },
    crinkle: { default: 1, min: 0.5, max: 1.55, about: 'Depth of dents and width of folded creases.' },
    hang: { default: 0.55, min: 0.4, max: 0.64, about: 'Seconds in the air on the first hop.' },
    spread: { default: 1.46, min: 0.92, max: 1.92, about: 'Reach of the widest landing ring.' },
    depth: { default: 0.27, min: 0.15, max: 0.44, about: 'Depth of the foreshortened rings.' },
    count: { default: 12, min: 5, max: 23, about: 'Dust puffs thrown by the largest landing.' },
    puffSize: { default: 0.13, min: 0.075, max: 0.21, about: 'Size of the largest loose dust clumps.' },
  },
  variants: {
    receipt: { about: 'A small pale receipt skips high and spins fast.', colors: ['#ebdfbf', '#927e73', '#ffd69e'], params: { height: 1.46, radius: 0.27, spin: 4.7, count: 6 } },
    newsprint: { about: 'A heavy grey newspaper wad thumps down into broad clouds.', colors: ['#adbdc5', '#556071', '#d4b28b'], params: { height: 0.6, radius: 0.5, puffSize: 0.2, count: 20, spread: 1.85 } },
    foil: { about: 'A sharply creased blue foil ball tumbles slowly through clean rings.', colors: ['#55cafa', '#3345a8', '#97ffeb'], speed: 0.82, params: { crinkle: 1.5, hang: 0.63, depth: 0.4 }, parts: { dustPuffs: { off: true } } },
  },
  build(fx) { hop(fx, false); },
  reduced(fx) { hop(fx, true); },
});
