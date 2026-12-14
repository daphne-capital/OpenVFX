import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { lightFlower } from '../../shapes/light-flower.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'ribbons' | 'turns' | 'height' | 'radius' | 'ribbonWidth' | 'flowerSize' | 'petals' | 'stars';

const DURATION = 1.5;
const CLIMB_DUR = 0.88;
const BURST_AT = 0.72;
// Ground ring quad margin so soft-theme bloom is never clipped into flat sides.
const ROOM = 1.2;

/** Both normal and reduced-motion versions share one builder so they stay in sync. */
function make(fx: Fx<Params>, calm: boolean): void {
  const count = Math.round(fx.p.ribbons);
  const turns = calm ? fx.p.turns * 0.55 : fx.p.turns;
  const H = fx.p.height;
  const R = fx.p.radius;
  const ribW = fx.p.ribbonWidth;
  const flowerR = fx.p.flowerSize;
  const petalN = Math.round(fx.p.petals);
  const starCount = fx.p.stars;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const phase = fx.rand.next() * TAU;

  // ---- 1. Floor ring opening around the feet as the awakening starts (0 .. 0.62 s)
  const floorQuad = R * 1.18 * ROOM;
  if (flat) {
    // Solid thinning rings on flat/pixel themes: crisp edges, zero translucent ghosting or checkerboards.
    fx.shape(solidRing, {
      name: 'floorRing', space: 'ground', dur: 0.58, size: floorQuad, color: 'primary', color2: 'core', glow: 0,
      p: {
        radius: ramp(0.16 / ROOM, 0.88 / ROOM, ease.outCubic),
        width: keys([0, 0.18 / ROOM], [0.24, 0.14 / ROOM], [0.88, 0], [1, 0]),
      },
    });
    fx.shape(solidRing, {
      name: 'floorRing', space: 'ground', at: 0.05, dur: 0.5, size: floorQuad * 0.8, color: 'secondary', color2: 'accent', glow: 0,
      p: {
        radius: ramp(0.12 / ROOM, 0.82 / ROOM, ease.outCubic),
        width: keys([0, 0.14 / ROOM], [0.26, 0.11 / ROOM], [0.86, 0], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'floorRing', space: 'ground', dur: 0.62, size: floorQuad, color: 'primary', color2: 'core', glow: 0.85,
      alpha: keys([0, 0.55], [0.08, 0.95], [0.55, 0.68], [1, 0]),
      p: { radius: ramp(0.16 / ROOM, 0.88 / ROOM, ease.outCubic), width: ramp(0.16 / ROOM, 0.04 / ROOM, ease.out), bloom: 0.8 },
    });
    fx.shape(ring, {
      name: 'floorRing', space: 'ground', at: 0.05, dur: 0.54, size: floorQuad * 0.8, color: 'secondary', color2: 'accent', glow: 0.8,
      alpha: keys([0, 0.45], [0.1, 0.85], [0.58, 0.5], [1, 0]),
      p: { radius: ramp(0.12 / ROOM, 0.82 / ROOM, ease.outCubic), width: ramp(0.12 / ROOM, 0.03 / ROOM, ease.out), bloom: 0.7 },
    });
  }

  // ---- 2. Spiralling ribbons climbing from the floor to above the head (0 .. 0.88 s)
  // Wide around the legs/torso, tightening as they rise to converge right into the opening flower at [0, H].
  const headCurve = (u: number): number => ease.inOut(Math.min(1, u / 0.84));
  const tailCurve = (u: number): number => ease.in(Math.max(0, (u - 0.16) / 0.84));
  // Keep ribbon width strong all the way through convergence at u ~ 0.84, then pinch cleanly to 0 by 0.96.
  const ribWidth = keys([0, ribW * 0.65], [0.12, ribW], [0.78, ribW * 0.92], [0.96, 0], [1, 0]);
  // Lush comet profile: long thin tapering tail (q=0) swelling into a bold glowing ribbon body and sleek tip (q=1).
  const ribTaper = (q: number): number => (q ** 0.68) * Math.sin(Math.PI * (0.04 + 0.92 * q)) ** 0.28;
  const segments = Math.min(44, Math.max(26, Math.round(20 + turns * 9)));
  const ribAlpha = flat ? 1 : fall(0.78, ease.out);
  const ribbonPaints: readonly (readonly Role[])[] = [
    ['secondary', 'secondary', 'primary', 'core'],
    ['accent', 'accent', 'primary', 'core'],
    ['secondary', 'primary', 'accent', 'core'],
  ];

  for (let i = 0; i < count; i += 1) {
    const baseAngle = phase + (i / count) * TAU;
    const paint = ribbonPaints[i % ribbonPaints.length] ?? ribbonPaints[0]!;
    const stagger = (i % 3) * 0.018;
    const dur = CLIMB_DUR - stagger;
    fx.ribbon({
      name: 'ribbons',
      at: stagger,
      dur,
      path: (s, u) => {
        // Broad around the character's body, tightening steadily to pinch cleanly into [0, H] at s = 1.
        const rad = R * Math.cos(s * Math.PI * 0.5) ** 0.72;
        // Angular twist accelerates as the ribbons climb so coils wind tighter near the top.
        const twist = turns * TAU * (0.64 * s + 0.36 * s * s);
        const swirl = calm ? 0 : u * 0.55;
        const a = baseAngle + twist + swirl;
        return [rad * Math.cos(a), H * (s ** 0.92) + rad * 0.24 * Math.sin(a)];
      },
      head: headCurve,
      tail: tailCurve,
      width: ribWidth,
      taper: ribTaper,
      color: paint,
      alpha: ribAlpha,
      glow: 0.9,
      segments,
    });
  }

  // ---- 3. Rising motes shed along the spiral as the ribbons climb (0.05 .. 0.84 s)
  // Real buoyant upward gravity so a game's gravity and wind options move them.
  fx.sprites({
    name: 'sparks',
    sprite: 'mote',
    at: 0.05,
    count: Math.round((calm ? 8 : 16) * (count / 3)) * fx.intensity,
    emit: 0.38,
    life: [0.28, 0.44],
    from: { shape: 'box', w: R * 1.65, h: H * 0.65, at: [0, H * 0.42] },
    dir: Math.PI / 2,
    spread: 0.45,
    speed: [0.35, 0.95],
    gravity: -1.6,
    drag: 0.35,
    wobble: calm ? undefined : { amp: 0.08, freq: 2.2 },
    size: [0.06, 0.11],
    sizeOver: pix ? keys([0, 0.5], [0.16, 1], [0.72, 0.8], [1, 0]) : keys([0, 0.2], [0.18, 1], [0.75, 0.75], [1, 0]),
    alphaOver: pix ? undefined : fade(0.1, 0.35),
    color: ['core', 'accent', 'secondary'],
    glow: 0.95,
  });

  // ---- 4. Apex flower of light bursting where the ribbons meet (0.72 .. 1.24 s)
  const flowerDur = 0.52;
  const flowerQuad = flowerR * 1.15;
  const flowerRad = keys([0, 0.14], [0.24, 0.9], [0.5, 0.86], [0.84, 0.22], [0.92, 0], [1, 0]);
  const flowerWid = keys([0, 0.18], [0.24, 0.42], [0.56, 0.36], [0.88, 0], [1, 0]);
  const flowerAlpha = flat ? 1 : keys([0, 0], [0.08, 1], [0.72, 0.95], [1, 0]);

  if (soft) {
    fx.shape(glow, {
      name: 'flower',
      at: BURST_AT,
      dur: 0.38,
      pos: [0, H],
      size: flowerR * 0.95,
      color: 'primary',
      color2: 'core',
      glow: 0.95,
      alpha: keys([0, 0], [0.16, 0.68], [0.55, 0.3], [1, 0]),
      p: { power: 2.2 },
    });
  }

  fx.shape(lightFlower, {
    name: 'flower',
    at: BURST_AT,
    dur: flowerDur,
    pos: [0, H],
    size: flowerQuad,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: 0.85,
    alpha: flowerAlpha,
    p: {
      petals: petalN,
      radius: flowerRad,
      width: flowerWid,
      inner: keys([0, 0.08], [0.22, 0.22], [0.76, 0.14], [0.88, 0], [1, 0]),
      spin: calm ? 0.08 : 0.48,
      phase: phase * 0.5,
      bloom: soft ? 0.85 : 0,
    },
  });

  // Crisp crown ring racing outward past the blooming flower at the apex.
  const crownQuad = flowerR * 1.32 * ROOM;
  if (flat) {
    fx.shape(solidRing, {
      name: 'crownRing',
      at: BURST_AT + 0.01,
      dur: 0.34,
      pos: [0, H],
      size: crownQuad,
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: {
        radius: ramp(0.2 / ROOM, 0.88 / ROOM, ease.outCubic),
        width: keys([0, 0.14 / ROOM], [0.26, 0.09 / ROOM], [0.88, 0], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'crownRing',
      at: BURST_AT + 0.01,
      dur: 0.36,
      pos: [0, H],
      size: crownQuad,
      color: 'accent',
      color2: 'core',
      glow: 0.95,
      alpha: keys([0, 0], [0.12, 0.88], [1, 0]),
      p: { radius: ramp(0.2 / ROOM, 0.88 / ROOM, ease.outCubic), width: ramp(0.14 / ROOM, 0.025 / ROOM, ease.out), bloom: 0.85 },
    });
  }

  // ---- 5. Petals and stars bursting clear of the flower and drifting gently downward (0.74 .. 1.38 s)
  if (starCount > 0) {
    const petalCount = Math.max(1, Math.round(starCount * 0.55 * k));
    const flareCount = Math.max(1, Math.round(starCount * 0.45 * k));
    const burstSpeed = 2.65 + flowerR * 1.75;

    fx.sprites({
      name: 'petals',
      sprite: 'petal',
      at: BURST_AT + 0.02,
      count: petalCount,
      emit: 0.06,
      life: [0.4, 0.58],
      from: { shape: 'ring', r: flowerR * 0.35, at: [0, H] },
      speed: [burstSpeed * 0.62, burstSpeed],
      gravity: 2.0,
      drag: 2.0,
      wobble: calm ? undefined : { amp: 0.1, freq: 3.2 },
      size: [0.1, 0.17],
      aspect: [1.4, 1.95],
      spin: calm ? 0 : [-2.4, 2.4],
      sizeOver: pix ? keys([0, 0.55], [0.15, 1], [0.74, 0.8], [1, 0]) : keys([0, 0.3], [0.14, 1], [0.74, 0.78], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0.28),
      color: ['primary', 'secondary', 'secondary'],
      glow: 0.8,
    });

    fx.sprites({
      name: 'stars',
      sprite: 'flare',
      at: BURST_AT + 0.02,
      count: flareCount,
      emit: 0.05,
      life: [0.36, 0.54],
      from: { shape: 'ring', r: flowerR * 0.4, at: [0, H] },
      speed: [burstSpeed * 0.7, burstSpeed * 1.15],
      gravity: 1.2,
      drag: 2.3,
      size: [0.095, 0.16],
      spin: calm ? 0 : [-2, 2],
      sizeOver: pix ? keys([0, 0.6], [0.15, 1], [0.72, 0.78], [1, 0]) : keys([0, 0.3], [0.14, 1], [0.72, 0.75], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0.3),
      color: ['core', 'accent', 'accent'],
      glow: 1,
    });
  }

  // ---- 6. Light, camera feel and sound
  fx.light({
    name: 'light',
    dur: CLIMB_DUR,
    pos: [0, H * 0.5],
    color: 'primary',
    intensity: keys([0, 0.3], [0.4, 0.9], [0.85, 1.2], [1, 0]),
    radius: R * 2.6 + 1,
  });
  fx.light({
    name: 'light',
    at: BURST_AT,
    dur: 0.6,
    pos: [0, H],
    color: 'accent',
    intensity: keys([0, 0], [0.14, 1.8], [0.55, 0.9], [1, 0]),
    radius: flowerR * 3.4 + 1.2,
  });

  if (!calm) {
    fx.feel({ at: BURST_AT + 0.02, shake: 0.14, zoom: 0.04 });
  }
  fx.sound('rise', { at: 0, volume: 0.75 });
  fx.sound('sparkle', { at: BURST_AT + 0.02, volume: 0.88, pitch: 1.08 });
}

export default defineEffect({
  id: 'aura.spiral-ribbons',
  title: 'Spiral ribbons',
  category: 'aura',
  use: 'A character transforms, awakens or powers up: place at their feet so bright ribbons spiral up around the body and burst into a flower of light above the head.',
  find: {
    en: ['spiral ribbons', 'transformation', 'awakening', 'level up', 'powerup', 'magic ribbons', 'flower burst', 'ascension', 'evolve'],
    zh: ['螺旋丝带', '变身', '觉醒', '升级', '强化', '光花绽放', '光带盘旋'],
  },
  events: ['levelup', 'pickup.powerup'],
  timing: 'once',
  duration: DURATION,
  extent: 2.45,
  center: [0, 1.3],
  extentMax: 4.7,
  elemental: true,
  params: {
    ribbons: { default: 3, min: 2, max: 6, about: 'Number of bright ribbons spiralling up around the character; rounded to a whole number.' },
    turns: { default: 1.75, min: 0.75, max: 3.25, about: 'Full turns each ribbon winds around the body as it climbs.' },
    height: { default: 2.4, min: 1.4, max: 3.6, about: 'Height above the feet in units where the ribbons meet and burst.' },
    radius: { default: 1.1, min: 0.55, max: 1.65, about: 'Starting wrap radius around the feet in units, and size of the floor ring.' },
    ribbonWidth: { default: 0.28, min: 0.12, max: 0.38, about: 'Thickness of the climbing ribbons in units.' },
    flowerSize: { default: 1.05, min: 0.55, max: 1.65, about: 'Radius of the flower of light that blooms at the apex, in units.' },
    petals: { default: 6, min: 4, max: 10, about: 'Number of petals on the blooming flower of light; rounded to a whole number.' },
    stars: { default: 22, min: 0, max: 36, about: 'Petals and stars thrown out from the flower burst; 0 for none.' },
  },
  variants: {
    celestial: {
      about: 'A golden angelic awakening: four luminous ribbons climbing tall into an eight-petal sun bloom.',
      colors: ['#ffd95c', '#e88b1a', '#fff6b8'],
      speed: 0.88,
      params: { ribbons: 4, height: 2.9, petals: 8, flowerSize: 1.25, stars: 24 },
    },
    blossom: {
      about: 'A rose-petal transformation: wide silky ribbons opening into a lush five-petal bloom with fluttering petals.',
      colors: ['#ff6eb4', '#b82570', '#ffe3f1'],
      params: { ribbonWidth: 0.34, petals: 5, flowerSize: 1.4, stars: 32 },
    },
    arcane: {
      about: 'A mystic spell awakening: five slender, tightly coiled violet-cyan ribbons snapping into a sharp bloom.',
      colors: ['#7c5cff', '#2b1b99', '#4df7ff'],
      speed: 1.15,
      params: { ribbons: 5, turns: 3, ribbonWidth: 0.16, petals: 8, stars: 20 },
    },
    quick: {
      about: 'A brisk, compact power-up: two fast ribbons and a crisp overhead star with no rising trail motes.',
      speed: 1.35,
      params: { ribbons: 2, turns: 1.1, height: 1.7, radius: 0.75, flowerSize: 0.85, stars: 10 },
      parts: { sparks: { off: true } },
    },
    grand: {
      about: 'A towering evolution burst: six broad ribbons winding wide into a huge ten-petal flower of light.',
      colors: ['#38e8ff', '#1e4dff', '#ff47d1'],
      speed: 0.85,
      params: { ribbons: 6, height: 3.3, radius: 1.4, ribbonWidth: 0.32, flowerSize: 1.45, petals: 10, stars: 34 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
