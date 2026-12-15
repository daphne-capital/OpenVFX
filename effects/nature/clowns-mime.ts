import { clamp01, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { stageMask } from '../../shapes/nature-mask.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'maskCount' | 'swapTime' | 'maskSize' | 'seamSoftness' | 'glints' | 'slide' | 'leer' | 'spotlight';

const DURATION = 3;
// Seconds the first mask takes to come up before the first swap, and the last takes to leave at the end.
const LEAD = 0.05;
// The last mask's going takes this much longer than a swap, so it is gone before the effect ends.
const LAST = 0.05;
const TAIL = 0.04;

interface Character {
  brow: number;
  eye: number;
  nose: number;
  grin: number;
}
// A leering mask, a sly one, a gloating one, a brute and a pale one: five faces, each a little further from the last.
const FACES: readonly Character[] = [
  { brow: 0.5, eye: 0.5, nose: 0.7, grin: 0.6 },
  { brow: 0.2, eye: 0.85, nose: 0.4, grin: 0.3 },
  { brow: -0.2, eye: 0.3, nose: 0.9, grin: 0.95 },
  { brow: 0.75, eye: 0.2, nose: 0.3, grin: -0.3 },
  { brow: -0.45, eye: 0.6, nose: 0.5, grin: 0.1 },
];
// The mask colours turn round the three body roles, so a list of colours shows on every mask.
const PAINT: readonly (readonly [Role, Role, Role])[] = [
  ['primary', 'secondary', 'accent'],
  ['secondary', 'accent', 'primary'],
  ['accent', 'primary', 'secondary'],
];

/** Both versions share one builder; `calm` is the reduced-motion one: the masks change in place, with no sliding. */
function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const n = Math.round(fx.p.maskCount);
  const S = fx.p.swapTime;
  const quad = 1.25 * fx.p.maskSize;
  const slide = calm ? 0.25 * fx.p.slide : fx.p.slide;
  // Each mask stays this long between its coming and its going; the swaps share the rest of the time.
  const linger = Math.max(0.12, (DURATION - LEAD - TAIL - S - LAST - n * S) / n);
  // Mask i comes in over [come(i), come(i) + S] and goes over [go(i), go(i) + S]; the next one comes in as it goes.
  const come = (i: number): number => LEAD + i * (linger + S);
  const go = (i: number): number => come(i) + S + linger;
  const seams: number[] = [];
  for (let i = 1; i < n; i += 1) seams.push(go(i - 1));

  // Flat themes have no see-through paint: a mask pops in at over half its size and leaves by shrinking, cut before it
  // is a smear.
  const popped = (f: number): number => (f < 0.5 ? 0 : f);

  for (let i = 0; i < n; i += 1) {
    const face = FACES[i % FACES.length] ?? FACES[0]!;
    const [c0, c1, c2] = PAINT[i % PAINT.length] ?? PAINT[0]!;
    const dir = i % 2 === 0 ? -1 : 1;
    const a = come(i);
    const b = go(i);
    const lastOne = i === n - 1;
    // Where the mask is over its life: rising in (p from 0 to 1), standing, then sliding away.
    const inP = (t: number): number => clamp01((t - a) / S);
    const outP = (t: number): number => (lastOne && t < b ? 0 : clamp01((t - b) / (lastOne ? S + LAST : S)));
    const here = (t: number): boolean => t >= a && t <= b + (lastOne ? S + LAST : S) + 0.001;
    const T = (u: number): number => u * DURATION;
    const leer = fx.p.leer;
    fx.shape(stageMask, {
      name: 'mask',
      pos: (u) => {
        const t = T(u);
        const o = ease.smooth(outP(t));
        const r = 1 - ease.outBack(inP(t));
        return [dir * slide * o, -0.7 * r * (calm ? 0.2 : 1) + 0.35 * o];
      },
      size: (u) => {
        const t = T(u);
        if (!here(t)) return 0;
        const enter = inP(t);
        const exit = outP(t);
        const base = quad * (0.82 + 0.18 * ease.out(enter)) * (1 - 0.3 * ease.smooth(exit));
        if (!flat) return base;
        return popped(Math.min(0.5 + enter * 0.5, 1 - exit * 0.9, 1)) === 0 ? 0 : base;
      },
      rot: (u) => dir * 0.55 * ease.smooth(outP(T(u))) * (calm ? 0 : 1),
      color: c0, color2: c1, color3: c2, glow: 0.4,
      alpha: (u) => {
        const t = T(u);
        if (flat) return 1;
        return Math.min(clamp01(inP(t) * 2.5), 1 - clamp01((outP(t) - 0.35) / 0.65));
      },
      p: {
        brow: Math.max(-1, Math.min(1, face.brow * leer)),
        eye: Math.max(0, Math.min(1, face.eye * (0.6 + 0.4 * leer))),
        nose: Math.max(0.1, Math.min(1.2, face.nose * leer)),
        grin: Math.max(-1, Math.min(1.1, face.grin * leer)),
      },
    });
  }

  // The seam that ripples out from the face as the masks swap: a bright ring, softer or crisper by `seamSoftness`.
  const soften = fx.p.seamSoftness;
  seams.forEach((t0, k) => {
    const dur = Math.max(0.25, S * 2.2);
    const reach = 1.9 * fx.p.maskSize;
    if (flat) {
      fx.shape(solidRing, {
        name: 'seam', at: t0, dur, size: reach * 1.1, color: 'core', color2: 'accent', glow: 0,
        p: { radius: ramp(0.2, 0.92, ease.outCubic), width: ramp(0.16 * (0.6 + 0.6 * soften), 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'seam', at: t0, dur, size: reach * 1.1, color: 'core', color2: 'accent', alpha: ramp(1, 0, ease.out), glow: 0.5 + 0.5 * soften,
        p: { radius: ramp(0.2, 0.92, ease.outCubic), width: ramp(0.12 * (0.5 + soften), 0.01 * soften), bloom: soften * 1.4 },
      });
    }
    // Glints thrown off the seam.
    fx.sprites({
      name: 'glints', at: t0, sprite: 'spark', count: fx.p.glints * fx.intensity * (k % 2 === 0 ? 1 : 0.8), emit: 0.05, life: [0.2, 0.45],
      from: { shape: 'ring', r: 0.8 * fx.p.maskSize }, speed: [2, 5], drag: 4, size: [0.05, 0.1], aspect: [2, 4],
      sizeOver: flat ? keys([0, 1], [0.55, 0.6], [0.56, 0]) : ramp(1, 0.2), color: ['core', 'accent', 'primary'], glow: 1,
      alphaOver: flat ? undefined : fade(0.05, 0.4),
    });
    fx.sound('pop', { at: t0, volume: 0.4, pitch: 1 + 0.12 * k });
  });

  // A soft pool of light behind the performer, soft themes only.
  if (soft && fx.p.spotlight > 0) {
    fx.shape(glow, {
      name: 'spotlight', size: 2.4 * fx.p.maskSize, color: 'accent', color2: 'secondary', glow: 1,
      alpha: (u) => 0.5 * fx.p.spotlight * keys([0, 0], [0.12, 1], [0.88, 1], [1, 0])(u), p: { radius: 1, power: 1.8 },
    });
  }
  fx.sound('whoosh', { at: 0.05, volume: 0.3 });
}

export default defineEffect({
  id: 'nature.clowns-mime',
  title: 'Mask swap',
  category: 'nature',
  use: 'A performer turns to the crowd and one stage mask slides away as another rises, each swap rippling out in a bright seam; play it over a character\'s face.',
  find: {
    en: ['mask swap', 'commedia mask', 'theatre mask', 'street performer', 'mime', 'clown', 'face change', 'mask reveal'],
    zh: ['面具切换', '变脸', '戏剧面具', '街头表演', '小丑', '默剧'],
  },
  events: ['spawn.enemy', 'respawn'],
  timing: 'once',
  duration: DURATION,
  extent: 3.2,
  extentMax: 5.6,
  params: {
    maskCount: { default: 3, min: 2, max: 5, about: 'How many masks are worn in turn; rounded to a whole number.' },
    swapTime: { default: 0.26, min: 0.12, max: 0.4, about: 'Seconds each swap takes: a short one snaps, a long one slides.' },
    maskSize: { default: 1, min: 0.7, max: 1.5, about: 'Size of the masks; 1 is a little taller than a character\'s face.' },
    seamSoftness: { default: 0.8, min: 0.2, max: 1.5, about: 'How soft the bright seam of each swap is: 0.2 a crisp thin ring, 1.5 a wide glowing one.' },
    glints: { default: 10, min: 0, max: 24, about: 'Glints thrown off the seam at each swap; 0 for none.' },
    slide: { default: 1.6, min: 0.8, max: 3, about: 'How far a mask slides sideways as it leaves, in units.' },
    leer: { default: 1, min: 0.4, max: 1.4, about: 'How exaggerated the masks are: fierce brows, long noses and wide grins; 0.4 is nearly blank.' },
    spotlight: { default: 1, min: 0, max: 1.5, about: 'How bright the pool of light behind the performer is; 0 for none.' },
  },
  variants: {
    gilded: {
      about: 'Gold masks with bright amber seams, for a grand carnival reveal.',
      colors: ['#ffc845', '#8a5a10', '#fff0b0'], params: { glints: 18, seamSoftness: 1.2 },
    },
    quickChange: {
      about: 'A rapid change of five masks with crisp seams and few glints, for a fast comic routine.',
      params: { maskCount: 5, swapTime: 0.14, seamSoftness: 0.3, glints: 4 }, speed: 1.1,
    },
    ghostly: {
      about: 'Pale, slow, nearly blank masks in a cold light, sliding far away.',
      colors: ['#bcd6ff', '#33436b', '#ffffff'], params: { leer: 0.5, swapTime: 0.4, slide: 2.6, maskCount: 2 }, speed: 0.85,
    },
    grotesque: {
      about: 'Big, wildly exaggerated masks with no spotlight and a bold seam.',
      params: { maskSize: 1.4, leer: 1.4, spotlight: 0, seamSoftness: 0.4 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
