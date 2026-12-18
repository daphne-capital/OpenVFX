import { bump, clamp01, defineEffect, ease, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'facets' | 'radius' | 'pace' | 'drift' | 'sparks' | 'heel' | 'glint' | 'outline';

/** Seconds the whole play takes. */
const TIME = 2.6;
/** When the sparks have reached the heel and the outline is drawn, in seconds. */
const LAND = 1.5;
/** Points the sparks settle on, spread round the heel's outline. */
const MARKS = 12;
/** The heel's outline, a small tapered heel seen from the side: x, y in units for heel 1, drawn round and closed. */
const HEEL: readonly Vec2[] = [
  [-0.42, 0.55], [0.0, 0.62], [0.34, 0.52], [0.4, 0.3], [0.26, 0.02], [0.17, -0.3], [0.15, -0.62],
  [-0.03, -0.62], [-0.05, -0.3], [-0.12, -0.04], [-0.3, 0.12], [-0.46, 0.3],
];

/** Both versions share one builder. */
function make(fx: Fx<Params>): void {
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const k = Math.sqrt(fx.intensity);
  const R = fx.p.radius;
  const sp = fx.p.pace;
  const wide = 1 + (chunk - 1) * 0.6;

  // ---- The heel's outline as a path by share of its length, so the ribbon draws it and the sparks find their places.
  const pts: Vec2[] = HEEL.map(([x, y]) => [x * fx.p.heel, y * fx.p.heel]);
  const loop: Vec2[] = [...pts, pts[0] ?? [0, 0]];
  const lens: number[] = [0];
  for (let i = 1; i < loop.length; i += 1) {
    const a = loop[i - 1] ?? [0, 0];
    const b = loop[i] ?? [0, 0];
    lens.push((lens[i - 1] ?? 0) + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const whole = lens[lens.length - 1] ?? 1;
  const along = (s: number): Vec2 => {
    const d = clamp01(s) * whole;
    let i = 1;
    while (i < lens.length - 1 && (lens[i] ?? 0) < d) i += 1;
    const l0 = lens[i - 1] ?? 0;
    const l1 = lens[i] ?? 1;
    const a = loop[i - 1] ?? [0, 0];
    const b = loop[i] ?? [0, 0];
    const f = (d - l0) / Math.max(1e-6, l1 - l0);
    return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
  };
  const sec = (a: number, b: number, e: (u: number) => number = ease.linear) => (u: number): number => e(clamp01((u * TIME - a) / (b - a)));

  // ---- It catches the light: a starburst of glints, one bright flash and a pool of light under the shoe.
  const star = (0.35 + 0.1 * fx.p.facets) * fx.p.glint * k;
  fx.shape(burst, {
    name: 'glint', dur: 0.5, rot: fx.rand.angle(), color: 'core', color2: 'primary', glow: 1,
    // Flat themes cannot fade: the burst stays solid and shrinks shut instead.
    size: flat ? (u) => star * lerp(0.5, 1, ease.outExpo(u)) * (1 - ease.in(clamp01((u - 0.45) / 0.55))) : ramp(star * 0.5, star, ease.outExpo),
    alpha: flat ? 1 : fall(0.35, ease.out), p: { spikes: fx.p.facets, sharp: 2.6, inner: 0.12, jitter: 0.25 },
  });
  if (!flat) fx.shape(glow, {
    name: 'glint', dur: 0.28, size: star * 0.9, color: 'primary', color2: 'core', alpha: ramp(1, 0, ease.out), glow: 1, p: { power: 1.4 },
  });
  if (!flat) {
    fx.shape(glow, {
      name: 'floor', space: 'ground', dur: TIME, size: R * 1.05, color: 'secondary', color2: 'accent', glow: 0.8,
      alpha: keys([0, 0], [0.06, 0.55], [0.55, 0.45], [1, 0]), p: { power: 1.6 },
    });
  }

  // ---- The ring races across the floor.
  const reach = 0.5 / sp;
  const quad = R * 1.2;
  if (flat) {
    fx.shape(solidRing, {
      name: 'ring', space: 'ground', at: 0.04, dur: reach, size: quad, color: 'primary', color2: 'core', glow: 0,
      p: { radius: (u) => (R * ease.outCubic(u)) / quad, width: ramp(0.12 * wide, 0) },
    });
    // A second, smaller ring where the sparks will gather, thinning away as it settles.
    fx.shape(solidRing, {
      name: 'floor', space: 'ground', at: 0.2, dur: LAND, size: quad, color: 'secondary', color2: 'accent', glow: 0,
      p: { radius: ramp(0.28 / 1.2, 0.18 / 1.2, ease.out), width: ramp(0.08 * wide, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'ring', space: 'ground', at: 0.04, dur: reach, size: quad, color: 'primary', color2: 'core', glow: 0.9, alpha: fall(0.3, ease.out),
      p: { radius: (u) => (R * ease.outCubic(u)) / quad, width: ramp(0.1, 0.02, ease.out) },
    });
  }

  // ---- Sparks fly out to the ring's edge, drift, then are drawn in, each to its own place on the heel's outline.
  // Thrown at 3 x radius x speed with a drag of 3 x speed, a spark stops one radius out whatever the speed.
  const each = Math.max(1, Math.round((fx.p.sparks * fx.intensity) / MARKS));
  for (let j = 0; j < MARKS; j += 1) {
    const to = along(j / MARKS);
    fx.sprites({
      name: 'sparks', at: 0.06, sprite: 'spark', count: each, emit: 0.05, life: [LAND - 0.2, LAND + 0.1], from: { shape: 'disc', r: 0.15 },
      speed: [2.4 * R * sp, 3.4 * R * sp], drag: 3 * sp, wobble: { amp: fx.p.drift, freq: 2.2 },
      pull: { to, over: keys([0, 0], [0.4, 0], [0.92, 1]) },
      size: flat ? [0.06, 0.09] : [0.06, 0.1], aspect: flat ? [1.3, 2] : [1.8, 3], sizeOver: keys([0, 0.4], [0.15, 1], [0.8, 1], [1, 0.2]),
      color: ['core', 'primary', 'accent'], glow: 1,
    });
  }

  // ---- The heel's outline draws itself round as the sparks arrive, holds, then is wiped from its start.
  fx.ribbon({
    name: 'heel', at: 0, dur: TIME, path: (s) => along(s), head: sec(LAND - 0.55, LAND + 0.1, ease.out), tail: sec(TIME - 0.55, TIME - 0.05, ease.in),
    width: fx.p.outline * wide * k, taper: () => 1, color: ['secondary', 'accent', 'core', 'primary'], alpha: 1, glow: 1, segments: 40,
  });
  fx.sprites({
    name: 'twinkles', at: LAND - 0.1, sprite: 'flare', count: 7 * fx.intensity, emit: 0.3, life: [0.4, 0.7],
    from: { shape: 'box', w: 0.8 * fx.p.heel, h: 1.1 * fx.p.heel }, speed: [0, 0.3], drag: 2, size: [0.1, 0.18], sizeOver: bump(0.4),
    spin: [-2, 2], color: ['core', 'secondary'], glow: 1,
  });

  fx.sound('sparkle');
  fx.sound('rise', { at: 0.5, volume: 0.35 });
}

export default defineEffect({
  id: 'wind.fairy-tales',
  title: 'Glass slipper glint',
  category: 'wind',
  kind: 'glints',
  objects: [],
  use: 'A glass shoe catches a spotlight: a starburst glints on it, a ring of sparks races across the floor, then the sparks drift back in and settle into the outline of a small heel. Place it on the shoe.',
  find: {
    en: ['glass slipper', 'fairy tale', 'glint', 'sparkle ring', 'storybook magic', 'cinderella', 'crystal shoe', 'magic sparkle'],
    zh: ['水晶鞋', '童话', '闪光', '魔法光环', '灰姑娘', '星光'],
  },
  events: ['pickup.item', 'achievement'],
  timing: 'once',
  duration: TIME,
  extent: 2.4,
  extentMax: 4.4,
  params: {
    facets: { default: 6, min: 3, max: 12, about: 'Facets of the glass: the points of the starburst glint, and how finely it is cut.' },
    radius: { default: 1.8, min: 0.8, max: 3, about: 'How far the ring of sparks is thrown across the floor, in units.' },
    pace: { default: 1, min: 0.5, max: 2, about: 'How fast the glint and ring race out: 2 is twice as quick, 0.5 half as quick. The sparks still reach the same ring.' },
    drift: { default: 0.5, min: 0, max: 1.3, about: 'How far the sparks wander off a straight path while they drift together; 0 for none, 1.3 for a restless swarm.' },
    sparks: { default: 36, min: 12, max: 72, about: 'Sparks in the ring, shared between the places on the heel they settle on.' },
    heel: { default: 1.3, min: 0.6, max: 2, about: 'Size of the heel the sparks settle into, 1 is about a character wide.' },
    glint: { default: 1, min: 0.5, max: 2, about: 'Size of the starburst glint on the glass.' },
    outline: { default: 0.09, min: 0.04, max: 0.16, about: 'Width of the heel\'s outline in units.' },
  },
  variants: {
    midnight: {
      about: 'Deep blue and violet sparks drifting back slowly under the stroke of midnight.',
      colors: ['#6a7bff', '#3a2a9a', '#d6dcff'], params: { drift: 1, glint: 0.7 }, speed: 0.8,
    },
    diamond: {
      about: 'A hard white diamond glint: many facets, a big flash and a crisp tight heel.',
      colors: ['#ffffff', '#bfe9ff', '#ffe6fb'], params: { facets: 12, glint: 1.6, sparks: 60, drift: 0.1 },
    },
    rosegold: {
      about: 'A warm rose-gold shimmer with a small, loose heel and a wide ring.',
      colors: ['#ffb38a', '#ff6f91', '#fff1d6'], params: { radius: 2.6, heel: 0.7, drift: 1 },
    },
    glassPolish: {
      about: 'Fine ice-blue dust scatters from a buffing spot on glass and clears to a few crisp glints.',
      colors: ['#67b9dd', '#357aa8', '#28749a', '#f5fdff'], speed: 1.55, glow: 0.7, density: 1.6,
      params: { facets: 4, glint: 0.8, radius: 1, pace: 0.5, sparks: 72, drift: 1.1, heel: 1.25 },
      parts: {
        heel: { off: true }, floor: { off: true }, ring: { off: true },
        sparks: { size: 0.72 }, twinkles: { size: 1.3 },
      },
    },
    snap: {
      about: 'A quick tiny glint: a small ring thrown and gathered fast, with a thin outline.',
      params: { radius: 1.3, pace: 2, sparks: 24, glint: 0.8, outline: 0.06 },
    },
  },
  source: 'fairy-tales/slipper-glint',
  build(fx) {
    make(fx);
  },
});
