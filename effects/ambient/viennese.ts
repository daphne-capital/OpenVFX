import { bump, defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { waltzFloor, waltzPair } from '../../shapes/ambient-viennese.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'radius' | 'spins' | 'swing' | 'trailLength' | 'trailWidth' | 'pairSize' | 'skirt' | 'rings' | 'seams' | 'glints';

/** One lap of the room: three bars of three beats. 6 s is a whole number of drawings at 12 and at 15 a second. */
const LAP = 6;
const BARS = 3;
const BEATS = 9;
// The floor's own radius inside its quad; the quad is sized so the floor lands on its radius in units.
const FLOOR = 0.9;
const RELEASE = 0.6;

/** How a standing part draws in over the release (e is 0 at the stop, 1 at the end): smoothly in to nothing. */
function closeIn(e: number): number {
  return 1 - ease.in(Math.min(1, e / 0.82));
}

/** The pair finishes shrinking slightly earlier than the floor so the dancers never float outside the closing rim. */
function closePair(e: number): number {
  return 1 - ease.in(Math.min(1, e / 0.5));
}

/** Both versions share one builder; `calm` is the reduced-motion one: the pair does not spin on itself, no glints. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const swing = fx.p.swing;
  const spins = calm ? 0 : Math.round(fx.p.spins);
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const k = Math.sqrt(fx.intensity);
  const phase = fx.rand.next();

  // The floor reaches a little past the widest the pair swings.
  const F = R * 1.25 + 0.35;
  const quad = F / FLOOR;
  // The pair's place at lap time u (0..1; any number, it is periodic): each bar it surges a little further round the
  // room and out, so every lap is whole turns and the loop closes.
  const angle = (u: number): number => TAU * (u + phase) + 0.16 * swing * Math.sin(TAU * BARS * u);
  const reach = (u: number): number => R * (1 - 0.25 * Math.min(1, swing) * (0.5 - 0.5 * Math.cos(TAU * BARS * u)));
  const at = (u: number): [number, number] => [reach(u) * Math.cos(angle(u)), reach(u) * Math.sin(angle(u))];
  // 0 on a beat, 1 half way between two.
  const beat = (u: number): number => 0.5 - 0.5 * Math.cos(TAU * BEATS * u);

  // ---- the floor: rim, inlaid rings and radial seams, with a glint that runs once round the rim each lap
  const floor = {
    radius: FLOOR, rings: Math.round(fx.p.rings), seams: flat ? Math.max(6, Math.round(fx.p.seams * 0.65)) : Math.round(fx.p.seams),
    line: pix ? 0.005 : Math.max(0.008 * chunk, 0.006), rim: 0.022 * Math.sqrt(chunk), reach: 0.28,
  };
  fx.shape(waltzFloor, {
    name: 'floor', space: 'ground', size: quad, color: 'secondary', color2: 'accent', color3: 'primary', glow: 0.3, alpha: flat ? 0.95 : 0.85,
    p: { ...floor, glint: (u) => TAU * (u + phase) }, close: { size: closeIn },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'bloom', space: 'ground', size: F * 1.1, color: 'primary', color2: 'accent', glow: 1,
      alpha: (u) => 0.1 + 0.08 * (0.5 - 0.5 * Math.cos(TAU * BEATS * u)), p: { power: 1.8 }, close: { alpha: fall(0, ease.out) },
    });
  }

  // ---- a beat ripple from the middle of the room, once a beat
  const BEAT = LAP / BEATS;
  const rippleQuad = F * 0.82;
  if (flat) {
    fx.shape(solidRing, {
      name: 'ripple', space: 'ground', dur: BEAT, size: rippleQuad, color: 'accent', color2: 'core', glow: 0,
      p: { radius: (u) => 0.78 * ease.out(u), width: keys([0, 0], [0.14, 0.11], [0.65, 0.055], [1, 0]) },
      close: { size: closeIn },
    });
  } else {
    fx.shape(ring, {
      name: 'ripple', space: 'ground', dur: BEAT, size: rippleQuad, color: 'accent', color2: 'core', glow: 0.7, alpha: keys([0, 0], [0.14, 0.55], [1, 0]),
      p: { radius: (u) => 0.78 * ease.out(u), width: ramp(0.11, 0.035), bloom: 0.6 },
      close: { alpha: fall(0, ease.out) },
    });
  }

  // ---- the trail the feet leave: a curved band along the path the pair has just taken, ending at the pair
  fx.ribbon({
    name: 'trail', space: 'ground', segments: 56, path: (s, u) => at(u - (1 - s) * fx.p.trailLength),
    width: 0.22 * fx.p.trailWidth * Math.sqrt(chunk),
    taper: (s) => Math.pow(s, 1.35) * (1 - 0.35 * Math.pow(s, 8)),
    alpha: flat ? 0.92 : 0.65, color: ['primary', 'accent'], glow: 0.7,
    close: flat
      ? { size: keys([0, 1], [0.42, 0]), alpha: keys([0, 1], [0.42, 1], [0.46, 0]) }
      : { size: keys([0, 1], [0.45, 0]), alpha: keys([0, 1], [0.45, 0]) },
  });

  // ---- the pair: two sets of shoulders and heads in a ballroom hold, spinning as they travel; the follower's gown
  // skirt flares on each beat.
  const half = 0.68 * fx.p.pairSize;
  fx.shape(waltzPair, {
    name: 'pair', space: 'ground', pos: at, size: half, rot: (u) => TAU * (spins * u + phase), color: 'primary', color2: 'accent', color3: 'core', glow: 0.4,
    p: { sep: 0.24, skirt: fx.p.skirt > 0 ? (u: number) => 0.24 + 0.16 * fx.p.skirt * (0.45 + 0.55 * beat(u)) : 0, bloom: 0.8 },
    close: { size: closePair },
  });

  // ---- sparkles on the polished boards
  if (!calm) {
    fx.sprites({
      name: 'glints', space: 'ground', sprite: 'flare', rate: fx.p.glints * k, life: [0.35, 0.75], from: { shape: 'disc', r: F * 0.85 }, speed: 0,
      size: [0.09, 0.16], sizeOver: bump(0.4), alphaOver: pix ? undefined : bump(0.4), spin: [-2, 2], color: ['core', 'secondary'], glow: 1,
      close: { size: keys([0, 1], [0.4, 0]) },
    });
  }

  fx.light({ name: 'light', color: 'primary', intensity: (u) => 0.3 + 0.15 * beat(u), radius: 2.2 * F + 1 });
  fx.sound('sweep', { loop: true, volume: 0.3 });
}

export default defineEffect({
  id: 'ambient.viennese',
  title: 'Waltz around the room',
  category: 'ambient',
  kind: 'trail',
  objects: ['floor', 'pair'],
  use: 'A ballroom or an opera night: a dancing pair swings round a polished floor in three-beat bars, leaving a faint curved trail that fades before the lap ends. Play it centred on the dance floor and stop it when the dance ends.',
  find: {
    en: ['waltz', 'ballroom', 'dance floor', 'viennese', 'dancing couple', 'three beat', 'ball', 'opera night', 'dance trail'],
    zh: ['华尔兹', '舞厅', '舞池', '维也纳', '双人舞', '三拍子', '舞会'],
  },
  events: ['objective', 'ui.target'],
  source: 'viennese/three-beat-turn',
  timing: 'loop',
  duration: LAP,
  release: RELEASE,
  extent: 2.25,
  extentMax: 3.55,
  params: {
    radius: { default: 1.3, min: 0.7, max: 2.2, about: 'Radius of the circle the pair swings round the room, in units.' },
    spins: { default: 6, min: 1, max: 12, about: 'Times the pair turns on itself during one lap of the room. Rounded to a whole number so the loop closes.' },
    swing: { default: 1, min: 0, max: 1.5, about: 'How far the pair surges out and round on every bar; 0 is a steady circle.' },
    trailLength: { default: 0.3, min: 0.1, max: 0.5, about: 'Length of the trail behind the pair, as a share of a lap of the room.' },
    trailWidth: { default: 1, min: 0.5, max: 2.5, about: 'Width of the trail, as a share of the usual width.' },
    pairSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the dancing pair, as a share of the usual size.' },
    skirt: { default: 1, min: 0, max: 1.6, about: 'How far the follower\'s skirt flares on each beat; 0 for no skirt.' },
    rings: { default: 3, min: 1, max: 5, about: 'Inlaid rings on the floor. Rounded to a whole number.' },
    seams: { default: 12, min: 6, max: 24, about: 'Boards radiating across the floor. Rounded to a whole number.' },
    glints: { default: 6, min: 0, max: 20, about: 'Sparkles per second on the polished boards; 0 for none.' },
  },
  variants: {
    ember: {
      about: 'A firelit ball: warm gold and red, a wider surge on every bar and four inlaid rings.',
      colors: ['#ffb347', '#d2402a', '#ffe9b0', '#ff7a3c'], params: { rings: 4, swing: 1.4, glints: 10 },
    },
    moonlit: {
      about: 'A moonlit terrace: cool blue and lilac, a long silvery trail and many glints.',
      colors: ['#9bb7ff', '#4a5fd0', '#e6eeff', '#c9a8ff'], params: { trailLength: 0.5, trailWidth: 1.4, glints: 16 },
    },
    quick: {
      about: 'A quick polka-like turn: a tight circle, a pair that spins fast and a short trail.',
      params: { radius: 0.9, spins: 12, trailLength: 0.15, swing: 0.5 }, speed: 1.4,
    },
    grand: {
      about: 'The grand ball: a huge floor, a big pair, many boards and a long sweeping trail.',
      params: { radius: 2.1, pairSize: 1.4, rings: 5, seams: 22, trailLength: 0.4, trailWidth: 1.6 },
    },
    ghost: {
      about: 'An empty ballroom: no dancers, only the trail drawing itself round the floor and a lot of glints.',
      params: { glints: 18, trailLength: 0.45 }, parts: { pair: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
