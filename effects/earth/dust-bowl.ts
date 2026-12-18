import { clamp01, defineEffect, ease, fade, fall, keys, lerp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { screenTint } from '../../shapes/basic.ts';
import { dustSun, dustWall } from '../../shapes/earth-dust-wall.ts';

type Params = 'wallHeight' | 'rollSpeed' | 'skyDarkness' | 'thickness' | 'billow' | 'lean' | 'dust' | 'grit' | 'posts' | 'sunSize';

/** Seconds the storm takes at roll speed 1, from the first sight of the front to the last of its tail leaving. */
const DURATION = 6;
/** Where the ground is, in units from the origin. */
const GROUND = -0.8;
/** Where the front of the wall is when it first shows, on the right. */
const START = 3.0;
/** Where the sun hangs, in units from the origin. */
const SUN: Vec2 = [-1.5, GROUND + 4.4];
/** Fence posts: the first is at the right, each next one this far to the left. */
const POST_AT = 1.9;
const POST_GAP = 1.25;
const POST_TALL = 1.5;
/** The wall's quad is this wide (half), centred here: it is as wide as the picture, so the wall never carries it along. */
const QUAD = 5.4;
const CENTRE = 0.2;

const smooth = (x: number): number => ease.smooth(clamp01(x));

/** Both versions share one builder; `calm` is the reduced-motion one: the churning of the dust slows right down. */
function make(fx: Fx<Params>, calm: boolean): void {
  const roll = fx.p.rollSpeed;
  const W = fx.p.thickness;
  const hmax = fx.p.wallHeight;
  const sky = fx.p.skyDarkness;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const thick = 1 + 0.5 * (chunk - 1);

  // How far through its run the wall is at time u: it is over by u = 1 / roll, and speeds up as it comes.
  const run = (u: number): number => clamp01((u * roll) / 0.85);
  const END = -5.6 - W;
  const front = (u: number): number => lerp(START, END, run(u));
  const risen = (u: number): number => hmax * (0.18 + 0.82 * smooth((u * roll) / 0.35));
  // Once the tail has left the picture the wall's quad shrinks to nothing, unseen.
  const gone = (u: number): number => 1 - smooth((u - 0.9) / 0.1);

  // The wall's quad is as wide as the wall, its overhanging face and its ragged edges, and as high as its crests.
  const lean = fx.p.lean;
  // The wall's quad is fixed and as wide as the picture; the wall runs through it.
  const halfW = QUAD;
  const HH = ((1.35 * hmax + 0.15) / 2) * 1.05;
  const cy = GROUND + (1.35 * hmax - 0.15) / 2;
  const rel = 1 / HH;

  // How much dust is overhead at time u: 0 before the front arrives, 1 once it is over the middle, 0 after the tail has gone.
  const cover = (u: number): number => smooth((2.5 - front(u)) / 3.5) * smooth((front(u) + W + 3) / 3.5);

  // The sun, which dims to a copper disc as the dust thickens.
  const sunR = 0.8 * fx.p.sunSize;
  fx.shape(dustSun, {
    name: 'sun', pos: SUN, size: (u) => (sunR / 0.55) * (1 - 0.15 * cover(u)) * (1 - smooth((u - 0.86) / 0.14)),
    color: 'accent', color2: 'core', color3: 'secondary', glow: 0.8,
    p: { radius: 0.55, heat: cover, bloom: (u) => 1 - 0.85 * cover(u) },
  });
  fx.light({ name: 'light', pos: SUN, color: 'accent', radius: 7, intensity: (u) => 1.6 * (1 - 0.55 * cover(u)) * (1 - smooth((u - 0.85) / 0.15)) });

  // The fence the wall swallows, post by post: a post or a stretch of wire is drawn only while the front has not reached
  // it (hidden behind the wall's body the moment it does).
  const posts = Math.round(fx.p.posts);
  const xs = Array.from({ length: posts }, (_, i) => POST_AT - POST_GAP * i);
  const standing = (x: number) => (u: number): number => (front(u) > x - 0.1 ? 1 : 0);
  for (const x of xs) {
    const on = standing(x);
    fx.ribbon({
      name: 'fence', path: (s) => [x, lerp(GROUND, GROUND + POST_TALL, s)], width: (u) => 0.17 * thick * on(u), alpha: on, taper: () => 1,
      color: 'secondary',
    });
  }
  for (let i = 0; i + 1 < xs.length; i += 1) {
    const xb = xs[i] ?? 0;
    const xa = xs[i + 1] ?? 0;
    for (const h of [0.35, 0.7]) {
      fx.ribbon({
        name: 'fence', path: (s) => [lerp(xa, xb, s), GROUND + h * POST_TALL - 0.04 * Math.sin(Math.PI * s)],
        head: (u) => clamp01((front(u) - 0.1 - xa) / (xb - xa)), width: 0.035 * thick, alpha: (u) => (front(u) > xa - 0.1 ? 1 : 0), taper: () => 1,
        color: 'core',
      });
    }
  }

  // The wall itself, drawn over the fence and the sun.
  fx.shape(dustWall, {
    name: 'wall', size: [(u) => halfW * gone(u), (u) => HH * gone(u)], pos: [CENTRE, cy], color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.1,
    alpha: keys([0, 0], [0.04, 1], [0.88, 1], [1, 0]),
    p: {
      front: (u) => (front(u) - CENTRE) * rel, rear: (u) => (front(u) + W - CENTRE) * rel, ground: (GROUND - cy) * rel, height: (u) => risen(u) * rel, lean: fx.p.lean, billow: fx.p.billow,
      roll: (u) => u * DURATION * (calm ? 0.25 : 1.4) * roll, dense: 0.8,
    },
  });

  // The dust the wind throws ahead of it: big soft puffs rolling along the ground, and grit streaking through the air.
  fx.sprites({
    name: 'dust', at: 0.08 * DURATION, sprite: 'puff', count: fx.p.dust * k, emit: 0.5 * DURATION, life: [1.4, 2.4],
    from: { shape: 'line', from: [1.2, GROUND + 0.1], to: [3.6, GROUND + 0.1] }, dir: Math.PI, spread: 0.5, speed: [1.5, 3.5], drag: 0.3,
    gravity: -0.4, size: [0.7, 1.3], sizeOver: flat ? keys([0, 0.4], [0.3, 1], [1, 0]) : keys([0, 0.5], [0.4, 1], [1, 1.3]),
    ...(flat ? {} : { alphaOver: fade(0.15, 0.6) }), color: ['accent', 'primary'], glow: 0.2,
  });
  fx.sprites({
    name: 'dust', at: 0.1 * DURATION, sprite: 'spark', count: fx.p.grit * k, emit: 0.5 * DURATION, life: [0.5, 1],
    from: { shape: 'box', w: 1.5, h: 0.5 + 0.7 * hmax, at: [3.0, GROUND + 0.35 * hmax] }, dir: Math.PI, spread: 0.3, speed: [4, 8], gravity: 1,
    size: [0.03, 0.06], aspect: [3, 6], sizeOver: fall(0.4), color: ['core', 'accent'], glow: 0.5,
  });

  // The sky goes dark as the front passes over: a brown wash over the whole picture.
  fx.post(screenTint, {
    name: 'shade', color: 'secondary', p: { radial: 0 },
    alpha: (u) => sky * 0.5 * cover(u),
  });

  fx.sound('whoosh', { at: 0.15 * DURATION, volume: 0.6, pitch: 0.5 });
  fx.sound('thunder', { at: 0.45 * DURATION, volume: 0.35, pitch: 0.6 });
  if (!calm) fx.feel({ at: 0.45 * DURATION, shake: 0.1 });
}

export default defineEffect({
  id: 'earth.dust-bowl',
  title: 'Dust storm',
  category: 'earth',
  kind: 'fog',
  objects: ['fence'],
  use: 'A black blizzard of soil rolls in across open farmland: a tall brown wall swallows the fence posts, the sun dims to copper and the sky goes dark. Play it across the horizon as a weather event or a cutscene.',
  find: {
    en: ['dust storm', 'dust bowl', 'sandstorm', 'haboob', 'dust wall', 'black blizzard', 'drought', 'farm disaster'],
    zh: ['沙尘暴', '沙暴', '黑风暴', '尘土', '干旱'],
  },
  events: ['weather.thunder'],
  timing: 'once',
  duration: DURATION,
  extent: 5.4,
  center: [0.2, 1.5],
  elemental: true,
  source: 'dust-bowl/brown-wall-at-noon',
  params: {
    wallHeight: { default: 3.4, min: 1.6, max: 4.8, about: 'Height of the wall of dust above the ground, in units.' },
    rollSpeed: { default: 1.2, min: 1, max: 2, about: 'How fast the wall rolls in: 1 takes the whole 6 seconds to pass, 2 passes in half of it.' },
    skyDarkness: { default: 0.7, min: 0, max: 1, about: 'How dark the sky goes under the wall; 0 for no darkening.' },
    thickness: { default: 4.2, min: 2.4, max: 6, about: 'How thick the wall is from front to tail, in units.' },
    billow: { default: 0.6, min: 0.3, max: 1, about: 'How ragged and billowing the face and the crest of the wall are.' },
    lean: { default: 0.25, min: 0, max: 0.5, about: 'How far the top of the wall overhangs its foot; 0 is a straight face.' },
    dust: { default: 12, min: 0, max: 24, about: 'Soft puffs of dust blown ahead of the wall; 0 for none.' },
    grit: { default: 20, min: 0, max: 40, about: 'Streaks of grit flying ahead of the wall; 0 for none.' },
    posts: { default: 3, min: 0, max: 5, about: 'Fence posts in the wall\'s way, swallowed one by one; 0 for no fence. Rounded to a whole number.' },
    sunSize: { default: 1, min: 0.5, max: 1.6, about: 'Size of the sun disc that dims to copper.' },
  },
  variants: {
    topsoil: {
      about: 'Rich brown topsoil in a dark wall with copper light, the classic black blizzard.',
      colors: ['#7a4e26', '#3b2412', '#e0a35a', '#ffe0a8'],
    },
    redclay: {
      about: 'A tall, rust-red wall of clay dust under a blood-orange sun, for a desert or a hot plain.',
      colors: ['#b0432a', '#5a1c10', '#ff9a4a', '#ffd9b0'], params: { wallHeight: 4.5, thickness: 5 },
    },
    haze: {
      about: 'A low, pale, thin veil of dust that barely darkens the sky, for the start of a drought.',
      colors: ['#c9b48a', '#8a7650', '#e8d6a8', '#fff4d6'], params: { wallHeight: 1.7, skyDarkness: 0.25, billow: 0.4, grit: 10, thickness: 2.4 },
    },
    clearingHaze: {
      about: 'A wall of pale blue haze sweeps left, leaving clear air behind it.',
      colors: ['#a0bdca', '#69899f', '#dfedf2', '#f8ffff'], shake: 0, scale: 1.5,
      params: { wallHeight: 4.8, thickness: 6, rollSpeed: 1, lean: 0.08, billow: 0.55, skyDarkness: 0, posts: 0, grit: 0, dust: 0 },
      parts: { sun: { off: true }, light: { off: true } },
    },
    rotorWash: {
      about: 'Rotor wash lifts loose brown soil into low drifting puffs with streaks of grit beneath the blades.',
      colors: ['#966b44', '#a17a57', '#d3ad7e', '#e4c398'], speed: 1.7, density: 1.8, shake: 0, glow: 0,
      params: { wallHeight: 1.6, thickness: 2.4, billow: 0.75, lean: 0.28, rollSpeed: 1, skyDarkness: 0, posts: 0, dust: 24, grit: 12 },
      parts: { sun: { off: true }, light: { off: true }, wall: { size: 0.65 }, dust: { size: 1.45 } },
    },
    gale: {
      about: 'A fast, ragged, heavily leaning wall flinging a storm of grit, for a violent storm.',
      params: { rollSpeed: 2, billow: 1, lean: 0.5, grit: 40, dust: 20 }, shake: 1.5,
    },
    bare: {
      about: 'Only the wall rolling by: no sun, fence, puffs or grit, for a storm in a scene that has its own.',
      params: { skyDarkness: 0 }, parts: { sun: { off: true }, light: { off: true }, fence: { off: true }, dust: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
