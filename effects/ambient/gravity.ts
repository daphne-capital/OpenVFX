import { defineEffect, ease, fall, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { teaBubble, teaRipple, teaSphere } from '../../shapes/ambient-tea-sphere.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'radius' | 'wobble' | 'rippleSpeed' | 'tapSpacing' | 'rippleRings' | 'bubbles' | 'bubbleSize' | 'droplets' | 'shade';

// One slow cycle. 3 s is a whole number of drawings at 12 and 15 a second, and the sphere's two wobble modes turn a
// whole number of times in it (3 and 2), so the loop closes.
const PERIOD = 3;
// The sphere inside its quad, as a share of the quad's half-size; the rest is room for the wobble.
const SPHERE = 0.72;
// Seconds a bubble takes to climb from the rim to the middle.
const CLIMB = 1.7;
const GOLDEN = 2.399963;

/** Both versions share one builder; `calm` is the reduced-motion one: the sphere holds its shape, nothing sheds. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const quad = R / SPHERE;
  const k = Math.sqrt(fx.intensity);
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const wobble = calm ? 0 : fx.p.wobble;
  // The play's own number decides which side the first tap lands on; the next ones follow the golden angle, so
  // taps never fall in the same place twice in a row.
  const side = fx.rand.next() * TAU;
  const taps = Math.max(1, Math.min(6, Math.round(PERIOD / fx.p.tapSpacing)));
  const nTaps = calm ? Math.min(taps, 2) : taps;
  const tapAt = (i: number): number => 0.2 + (i * PERIOD) / taps;
  const tapAngle = (i: number): number => side + i * GOLDEN;
  const phase = ramp(0, 1);
  // Seconds a ripple lives; it crosses the sphere (about 1.5 half-sizes) in that time at any speed.
  const life = Math.min(1.8 / fx.p.rippleSpeed, 2.8);
  const lifeU = life / PERIOD;

  // ---- the halo: a soft light round the sphere in soft themes, a thin breathing line in flat ones
  const breathe = pulse(1);
  if (flat) {
    const room = 1.3;
    fx.shape(solidRing, {
      name: 'halo', size: quad * room, color: 'accent', color2: 'accent', glow: 0,
      p: { radius: (u) => (R * (1.22 + 0.05 * breathe(u))) / (quad * room), width: 0.035 * chunk },
      close: { size: keys([0, 1], [0.3, 0]) },
    });
  } else {
    fx.shape(glow, {
      name: 'halo', size: R * 1.9, color: 'accent', color2: 'primary', glow: 1, alpha: (u) => 0.3 + 0.12 * breathe(u),
      p: { power: 1.6 }, close: { alpha: keys([0, 1], [0.5, 0]) },
    });
  }
  fx.light({ name: 'halo', color: 'primary', intensity: 0.7, radius: R * 3 });

  // ---- the sphere: it holds, trembling, and swells and bursts when stopped
  fx.shape(teaSphere, {
    name: 'sphere', size: quad, color: 'primary', color2: 'core', color3: 'secondary', glow: 0.35,
    p: { radius: SPHERE, wobble, phase, shade: fx.p.shade, solid: flat ? 1 : 0, shine: 1 },
    close: { size: keys([0, 1], [0.12, 1.09], [0.5, 0]) },
  });

  // ---- taps: each one a ripple across the sphere from a point on its rim, with a few drops shaken off there
  const speed = fx.p.rippleSpeed;
  for (let i = 0; i < nTaps; i += 1) {
    const a = tapAngle(i);
    const at = tapAt(i);
    const tx = Math.cos(a) * SPHERE * 0.95;
    const ty = Math.sin(a) * SPHERE * 0.95;
    fx.shape(teaRipple, {
      name: 'ripples', at, size: quad, color: 'core', color2: 'accent', glow: 0.3,
      alpha: keys([0, 1], [lifeU * 0.55, 0.9], [lifeU, 0]),
      p: {
        radius: SPHERE, wobble, phase: (u) => (at / PERIOD + u) % 1, tapX: tx, tapY: ty,
        front: (u) => Math.min(u, lifeU) * PERIOD * speed, width: 0.06 * (0.5 + 0.5 * chunk),
        rings: Math.round(fx.p.rippleRings), gap: 0.26, solid: flat ? 1 : 0,
        dimple: keys([0, 0.07], [lifeU * 0.3, 0]),
      },
      close: { size: keys([0, 1], [0.25, 0]) },
    });
    if (!calm) {
      fx.sprites({
        name: 'taps', at, sprite: 'spark', count: 5 * k, life: [0.18, 0.34], from: { shape: 'point', at: [tx * quad, ty * quad] },
        dir: a, spread: 1.1, speed: [0.5 * R, 1.3 * R], drag: 4, size: [0.04, 0.07], aspect: [1.5, 2.5], sizeOver: fall(0.3),
        color: ['core', 'accent'], glow: 1,
      });
    }
    fx.sound('pop', { at, volume: 0.25, pitch: 1.7 });
  }

  // ---- bubbles: each one climbs from the rim toward the middle, wobbling a little, and is gone on arrival
  const nBub = Math.round(fx.p.bubbles);
  const lifeB = CLIMB / PERIOD;
  const bubbleR = 0.19 * fx.p.bubbleSize * (0.6 + 0.4 * chunk) * Math.sqrt(R);
  for (let j = 0; j < nBub; j += 1) {
    const a = side + 1.7 + j * GOLDEN * 1.3;
    const at = 0.4 + (j * PERIOD) / nBub;
    const climb = (u: number): number => ease.inOut(Math.min(1, u / lifeB));
    fx.shape(teaBubble, {
      name: 'bubbles', at, size: (u) => (bubbleR / 0.62) * keys([0, 0.2], [0.12, 1], [0.8, 1], [1, 0.25])(Math.min(1, u / lifeB)) * (u > lifeB ? 0 : 1),
      pos: (u) => {
        const r = R * (0.78 * (1 - climb(u)) + 0.04);
        const sway = 0.05 * R * Math.sin(TAU * 1.5 * Math.min(1, u / lifeB)) * (1 - climb(u));
        return [Math.cos(a) * r - Math.sin(a) * sway, Math.sin(a) * r + Math.cos(a) * sway];
      },
      color: 'accent', color2: 'core', glow: 0.4, alpha: keys([0, 0], [0.1 * lifeB, 0.85], [lifeB * 0.8, 0.85], [lifeB, 0]),
      p: { inside: flat ? 0 : 0.3 }, close: { size: keys([0, 1], [0.3, 0]) },
    });
  }

  // ---- droplets: a few specks shaken loose now and then drift near the sphere, hanging in the air
  if (!calm) {
    fx.sprites({
      name: 'droplets', sprite: 'mote', rate: fx.p.droplets * fx.intensity, life: [0.8, 1.5], from: { shape: 'ring', r: R * 1.04 },
      speed: [0.1 * R, 0.4 * R], drag: 0.6, orbit: [-0.25, 0.25], size: [0.04, 0.085], sizeOver: keys([0, 0.3], [0.2, 1], [0.75, 1], [1, 0]),
      color: ['accent', 'primary'], glow: 0.5, close: { size: keys([0, 1], [0.3, 0]) },
    });
  }

  // ---- when stopped: the sphere swells, bursts into drops that fly out and hang, and a ring leaves its edge
  if (flat) {
    const room = 1.4;
    fx.shape(solidRing, {
      name: 'pop', when: 'stop', dur: 0.26, size: quad * room, color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp((R * 1.0) / (quad * room), (R * 1.45) / (quad * room), ease.outCubic), width: ramp(0.09, 0, ease.out) },
    });
  } else {
    fx.shape(ring, {
      name: 'pop', when: 'stop', dur: 0.32, size: quad * 1.5, color: 'core', color2: 'accent', glow: 1, alpha: keys([0, 0.9], [1, 0]),
      p: { radius: ramp(SPHERE / 1.5, (SPHERE * 1.4) / 1.5, ease.outCubic), width: ramp(0.1, 0.02, ease.outCubic) },
    });
  }
  fx.sprites({
    name: 'droplets', when: 'stop', at: 0.04, sprite: 'mote', count: (12 + fx.p.droplets * 3) * k, life: [0.35, 0.7],
    from: { shape: 'disc', r: R * 0.85 }, speed: [0.8 * R, 2.4 * R], drag: 2.6, size: [0.05, 0.11 * Math.sqrt(R)], sizeOver: fall(0.3),
    color: ['core', 'accent', 'primary'], glow: 0.7,
  });

  fx.sound('rise', { volume: 0.4, pitch: 0.8 });
  fx.sound('pop', { when: 'stop', volume: 0.6, pitch: 0.9 });
}

export default defineEffect({
  id: 'ambient.gravity',
  title: 'Weightless liquid sphere',
  category: 'ambient',
  kind: 'deform',
  objects: [],
  use: 'Something floats weightless: a drop of liquid hangs as a trembling sphere, gentle taps send ripples across it, and a bubble drifts toward its middle. Play it where the thing floats and stop it when gravity returns.',
  find: {
    en: [
      'zero gravity', 'weightless', 'floating liquid', 'water sphere', 'tea sphere', 'orbit', 'space station', 'floating drop',
      'levitation', 'microgravity', 'liquid ripple', 'floating bubble',
    ],
    zh: ['零重力', '失重', '漂浮水球', '悬浮液体', '太空', '水滴涟漪', '微重力'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: 0.6,
  attack: 0.5,
  extent: 2,
  // The halo reaches 1.9 radii, a burst of drops about 1.9, at the largest radius.
  extentMax: 3.1,
  source: 'gravity/tea-sphere-in-orbit',
  params: {
    radius: { default: 1, min: 0.5, max: 1.6, about: 'Radius of the sphere in units; 1 is about a character wide.' },
    wobble: { default: 1, min: 0, max: 2, about: 'How much the surface trembles; 0 holds a perfect sphere, 2 sloshes wildly.' },
    rippleSpeed: { default: 1, min: 0.5, max: 2, about: 'How fast ripples run across the surface; 2 is twice as fast.' },
    tapSpacing: {
      default: 1, min: 0.5, max: 3,
      about: 'Seconds between taps. A whole number of taps fits in 3 seconds, so 1 gives three, 0.5 six and 3 one.',
    },
    rippleRings: { default: 3, min: 1, max: 4, about: 'Rings in each ripple, the first leading and the others trailing; rounded to a whole number.' },
    bubbles: { default: 1, min: 1, max: 5, about: 'Bubbles climbing toward the middle at the same time; rounded to a whole number.' },
    bubbleSize: { default: 1, min: 0.5, max: 2, about: 'Size of the bubbles; 2 makes them twice as big.' },
    droplets: { default: 4, min: 0, max: 14, about: 'Specks shaken loose per second that hang near the sphere; 0 for none.' },
    shade: { default: 1, min: 0.3, max: 1.5, about: 'How much deeper the colour is toward the edge; 1.5 gives a dark rim, 0.3 an even, clear body.' },
  },
  variants: {
    matcha: {
      about: 'Thick green matcha: a bigger, heavy sphere with a deep edge and slow, long ripples.',
      colors: ['#9ad65a', '#3f7d2a', '#d9ff9a', '#f4ffe0'], params: { radius: 1.2, shade: 1.4, rippleSpeed: 0.7, wobble: 0.6 },
    },
    hibiscus: {
      about: 'A red hibiscus infusion with large bubbles and a fast, quick-tapped surface.',
      colors: ['#e0245e', '#8a1240', '#ff9ab8', '#fff0f4'], params: { bubbles: 3, bubbleSize: 1.5, tapSpacing: 0.6, rippleSpeed: 1.5 },
    },
    mini: {
      about: 'A small bead of liquid that shivers fast, for a drop in a tight corner of the screen.',
      params: { radius: 0.55, wobble: 1.5, rippleSpeed: 1.6, rippleRings: 2, bubbleSize: 0.7, droplets: 1 }, volume: 0.7,
    },
    still: {
      about: 'A calm, clear sphere with one slow ripple at a time and no loose specks, for a quiet moment.',
      params: { wobble: 0.3, tapSpacing: 3, rippleSpeed: 0.6, droplets: 0, shade: 0.5 }, parts: { taps: { off: true } },
    },
    churning: {
      about: 'A shaken, sloshing sphere with rapid taps, many bubbles and a spray of specks.',
      params: { wobble: 2, tapSpacing: 0.5, rippleSpeed: 1.8, bubbles: 5, droplets: 14 }, shake: 0,
    },
    vapor: {
      about: 'A pale, soft cloud of water vapor floating weightless, with loose specks drifting off and no hard ripples.',
      colors: ['#cfe8f5', '#8fb8d0', '#c2e0f2', '#f2fbff'],
      params: { radius: 1.2, bubbles: 5, bubbleSize: 1.8, droplets: 10 },
      sounds: { pop: false },
      parts: {
        sphere: { off: true }, ripples: { off: true }, taps: { off: true }, pop: { off: true },
        // Keep the seeded drift paths, but replace each bubble with a diffuse puff.
        halo: { off: true },
        bubbles: { sprite: 'glow', size: 2.45, stretch: [1.08, 0.94], glow: 0.15 },
        droplets: { stretch: [1.04, 0.65], opacity: 0.8 },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
