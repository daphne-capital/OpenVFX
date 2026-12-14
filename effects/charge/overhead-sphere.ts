import { bump, defineEffect, ease, fade, fall, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { overheadPool, overheadRim, overheadSphere } from '../../shapes/overhead-sphere.ts';

type Params =
  | 'finalSize'
  | 'gatherRadius'
  | 'growthTime'
  | 'swirl'
  | 'turbulence'
  | 'rimWidth'
  | 'motes'
  | 'streams'
  | 'sparks';

const UP = Math.PI / 2;
/** Two seconds: 30 drawings at 15 fps (toon) and 24 at 12 fps (pixel), so stepped loops never stutter. */
const PERIOD = 2;
/** Seconds the release takes after stop(): the sphere coils, lurches along +x and flies off cleanly. */
const RELEASE = 0.72;
/** Sphere height above the caster's origin, in units. */
const SPHERE_Y = 2;
/** Sphere radius as a fraction of its quad half-size, leaving margin outside for the rim corona. */
const DISC = 0.8;

/** Cubic Bezier point for a curving floor-to-sphere gathering stream. */
function bezier(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, s: number): Vec2 {
  const m = 1 - s;
  const m2 = m * m;
  const s2 = s * s;
  const x = m2 * m * p0[0] + 3 * m2 * s * p1[0] + 3 * m * s2 * p2[0] + s2 * s * p3[0];
  const y = m2 * m * p0[1] + 3 * m2 * s * p1[1] + 3 * m * s2 * p2[1] + s2 * s * p3[1];
  return [x, y];
}

/** Shared builder for full and reduced-motion plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.finalSize;
  const gatherR = fx.p.gatherRadius;
  const growDur = fx.p.growthTime;
  const quad = R / DISC;
  const k = Math.sqrt(fx.intensity);
  const spin = calm ? 0 : Math.round(fx.p.swirl);
  const turb = fx.p.turbulence;
  const phase = fx.rand.next();
  const isFlat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const solidFlag = isFlat ? 1 : 0;
  const chunk = fx.look.chunk;
  const rimBand = 0.068 * Math.sqrt(chunk) * fx.p.rimWidth;
  const breathe = pulse(1);

  // Instant hand-off on stop so the standing sphere cleanly becomes the launching sphere along +x.
  const handoffClose = { size: (e: number): number => (e > 0.001 ? 0 : 1) };
  // Non-overlapping intro end so intro and standing loop never double-draw on the exact seam frame.
  const introDur = Math.max(0.1, growDur - 0.0005);

  // ---- 1. Ground light pool beneath the caster (space: 'ground' at floor below origin) ----
  const poolBaseW = R * 1.42;
  const poolBaseH = R * 0.62;
  const poolIntroW = (u: number): number => poolBaseW * (0.28 + 0.72 * ease.outCubic(u));
  const poolIntroH = (u: number): number => poolBaseH * (0.28 + 0.72 * ease.outCubic(u));
  const poolClose = isFlat
    ? { size: keys([0, 1], [0.42, 0]) }
    : { size: keys([0, 1], [0.2, 1.06], [0.78, 0.25], [0.9, 0]), alpha: keys([0, 1], [0.78, 0]) };

  fx.shape(overheadPool, {
    name: 'groundGlow', space: 'ground', loop: false, at: 0, dur: introDur, pos: [0, -0.22],
    size: [poolIntroW, poolIntroH], color: 'primary', color2: 'core', color3: 'secondary', glow: isFlat ? 0 : 0.75,
    p: { radius: 0.88, breath: ramp(0.15, 0.75, ease.out), solid: solidFlag },
    close: poolClose,
  });
  fx.shape(overheadPool, {
    name: 'groundGlow', space: 'ground', at: growDur, dur: PERIOD, pos: [0, -0.22],
    size: [
      (u) => poolBaseW * (0.96 + 0.06 * breathe(u)),
      (u) => poolBaseH * (0.96 + 0.06 * breathe(u)),
    ],
    color: 'primary', color2: 'core', color3: 'secondary', glow: isFlat ? 0 : 0.75,
    p: { radius: 0.88, breath: (u) => 0.32 + 0.58 * breathe(u), solid: solidFlag },
    close: poolClose,
  });

  // ---- 2. Long curving energy streams rising from the floor into the sphere's underside ----
  const rawStreams = Math.round(fx.p.streams);
  const streamCount = calm ? Math.min(rawStreams, Math.ceil(rawStreams * 0.5)) : rawStreams;
  const streamW = (0.14 + 0.045 * R) * (isFlat ? Math.sqrt(chunk) : 1);
  for (let i = 0; i < streamCount; i += 1) {
    // Alternate left and right sides across the full gather radius with seeded variety.
    const side = i % 2 === 0 ? -1 : 1;
    const band = streamCount <= 2 ? 0.82 : 0.36 + 0.62 * (Math.floor(i / 2) / Math.max(1, Math.ceil(streamCount / 2) - 1));
    const jitterX = (fx.rand.next() - 0.5) * 0.2 * gatherR;
    const x0 = Math.max(-gatherR, Math.min(gatherR, side * gatherR * band + jitterX));
    const y0 = -0.32 + fx.rand.next() * 0.34;
    const outBow = side * (0.18 + 0.16 * fx.rand.next()) * gatherR * (calm ? 0.45 : 1);
    const enterAng = -Math.PI * 0.5 + side * (0.28 + 0.42 * band);
    const p0: Vec2 = [x0, y0];
    const p1: Vec2 = [x0 + outBow * 0.65, 0.32 + 0.28 * fx.rand.next()];
    const p2: Vec2 = [x0 * 0.62 + outBow * 0.18, SPHERE_Y - 0.92 * R];
    const p3: Vec2 = [Math.cos(enterAng) * R * 0.92, SPHERE_Y + Math.sin(enterAng) * R * 0.92];
    const swayAmp = calm ? 0.04 : 0.13;
    const swayPhase = fx.rand.next() * TAU;

    fx.ribbon({
      name: 'streams', at: i === 0 ? 0 : ((i + 0.35) / streamCount) * 0.84, dur: 1,
      path: (s, u) => {
        const pt = bezier(p0, p1, p2, p3, s);
        const w = Math.sin(s * Math.PI) * swayAmp * Math.sin(u * TAU + swayPhase + s * 3.5);
        return [pt[0] + w, pt[1]];
      },
      head: ramp(0.08, 1, ease.outCubic),
      tail: ramp(0, 0.92, ease.inCubic),
      width: (u) => streamW * bump(0.46)(u),
      taper: (s) => Math.sin(s * Math.PI) ** 0.8,
      color: ['accent', 'primary', 'core'],
      alpha: isFlat ? 1 : 0.9,
      glow: isFlat ? 0.15 : 0.88,
      segments: 20,
      close: { size: keys([0, 1], [0.28, 0]), alpha: keys([0, 1], [0.28, 1], [0.3, 0]) },
    });
  }

  // ---- 3. Rising motes drawn from the whole floor in curving buoyant streams ----
  const moteRate = fx.p.motes * fx.intensity;
  const moteSizeOver = pix
    ? keys([0, 0.5], [0.14, 1], [0.76, 0.75], [1, 0])
    : keys([0, 0.18], [0.15, 1], [0.8, 0.68], [1, 0]);
  fx.sprites({
    name: 'motes', sprite: 'mote', rate: moteRate, life: [0.78, 1],
    from: { shape: 'box', w: gatherR * 2, h: 0.6, at: [0, -0.05] },
    dir: UP, spread: 1.35, speed: [0.35, 0.9], gravity: -2.5, drag: 0.35,
    wobble: calm ? { amp: 0.06, freq: 0.9 } : { amp: 0.28, freq: 1.75 },
    pull: { to: [0, SPHERE_Y], over: (u) => ease.inCubic(u) * 0.9 },
    size: [0.085, 0.16], sizeOver: moteSizeOver,
    alphaOver: pix ? undefined : fade(0.06, 0.16),
    color: ['accent', 'primary', 'core'], glow: 0.95,
    close: { size: keys([0, 1], [0.3, 0]) },
  });
  fx.sprites({
    name: 'motes', sprite: 'flare', rate: moteRate * 0.35, life: [0.7, 1],
    from: { shape: 'box', w: gatherR * 1.85, h: 0.5, at: [0, -0.08] },
    dir: UP, spread: 1.1, speed: [0.4, 0.95], gravity: -2.2, drag: 0.3,
    wobble: calm ? { amp: 0.04, freq: 0.8 } : { amp: 0.22, freq: 1.5 },
    pull: { to: [0, SPHERE_Y], over: (u) => ease.inCubic(u) * 0.92 },
    size: [0.1, 0.175], sizeOver: moteSizeOver, spin: calm ? 0 : [-2.5, 2.5],
    alphaOver: pix ? undefined : fade(0.08, 0.18),
    color: ['core', 'accent', 'primary'], glow: 0.95,
    close: { size: keys([0, 1], [0.28, 0]) },
  });

  // ---- 4. Overhead sphere (growing intro -> churning held loop -> +x launch on stop) ----
  const introGrow = (u: number): number => quad * (0.16 + 0.84 * ease.outCubic(u));
  const introTurn = (u: number): number => spin * (u - 1) * (growDur / PERIOD);
  const standSize = (u: number): number => quad * (1 + (calm ? 0.015 : 0.032) * Math.sin(u * TAU));

  // Growing intro body + rim
  fx.shape(overheadSphere, {
    name: 'sphere', loop: false, at: 0, dur: introDur, pos: [0, SPHERE_Y], size: introGrow,
    color: 'primary', color2: 'secondary', color3: 'core', glow: isFlat ? 0.05 : 0.48,
    p: { radius: DISC, spin: 0, turn: introTurn, phase, turb, pulse: 0, solid: solidFlag },
    close: handoffClose,
  });
  fx.shape(overheadRim, {
    name: 'rim', loop: false, at: 0, dur: introDur, pos: [0, SPHERE_Y], size: introGrow,
    color: 'accent', color2: 'core', color3: 'primary', glow: isFlat ? 0.1 : 0.88,
    p: { radius: DISC, rim: rimBand, spin: 0, turn: introTurn, phase, pulse: 0, solid: solidFlag },
    close: handoffClose,
  });

  // Standing churning body + rim (seamless loop every 2 s)
  fx.shape(overheadSphere, {
    name: 'sphere', at: growDur, dur: PERIOD, pos: [0, SPHERE_Y], size: standSize,
    color: 'primary', color2: 'secondary', color3: 'core', glow: isFlat ? 0.05 : 0.48,
    p: { radius: DISC, spin, turn: 0, phase, turb, pulse: (u) => 0.08 * breathe(u), solid: solidFlag },
    close: handoffClose,
  });
  fx.shape(overheadRim, {
    name: 'rim', at: growDur, dur: PERIOD, pos: [0, SPHERE_Y], size: standSize,
    color: 'accent', color2: 'core', color3: 'primary', glow: isFlat ? 0.1 : 0.88,
    p: { radius: DISC, rim: rimBand, spin, turn: 0, phase, pulse: (u) => 0.12 * breathe(u), solid: solidFlag },
    close: handoffClose,
  });

  // ---- 5. Crackling sparks shedding off the sphere rim under real gravity ----
  const sparkRate = fx.p.sparks * fx.intensity;
  fx.sprites({
    name: 'sparks', sprite: 'spark', rate: sparkRate, life: [0.4, 2 / 3],
    from: { shape: 'ring', r: R * 0.84, at: [0, SPHERE_Y] },
    speed: calm ? [0.6, 1.2] : [1.1, 2.2], drag: 3.2, gravity: 2.8,
    size: [0.05, 0.085], aspect: [2.2, 3.8],
    sizeOver: pix ? keys([0, 0.5], [0.16, 1], [0.7, 0.6], [1, 0]) : fall(0.3),
    alphaOver: pix ? undefined : fade(0.05, 0.25),
    color: ['core', 'accent', 'secondary'], glow: 0.95,
    close: { size: keys([0, 1], [0.25, 0]) },
  });

  // ---- 6. Stop / Release: wake + thrust behind, then sphere coils, lurches along +x and flies off ----
  const launchDur = RELEASE * 0.86;
  const launchDist = Math.min(2.45, gatherR * 0.88) * (calm ? 0.55 : 1);
  const launchPos = (u: number): Vec2 => {
    if (calm) {
      return [launchDist * ease.inOut(u), SPHERE_Y - 0.08 * u];
    }
    if (u < 0.15) {
      const t = u / 0.15;
      return [-0.22 * Math.sin(t * Math.PI * 0.5), SPHERE_Y - 0.08 * Math.sin(t * Math.PI)];
    }
    const t = (u - 0.15) / 0.85;
    return [-0.22 + (launchDist + 0.22) * ease.in(t), SPHERE_Y - 0.18 * ease.in(t)];
  };
  const launchSizeX = (u: number): number => {
    if (calm) return quad * (1 - ease.in(Math.max(0, (u - 0.2) / 0.8)));
    if (u < 0.18) return quad * (1 + 0.09 * ease.out(u / 0.18));
    if (u < 0.56) {
      const t = (u - 0.18) / 0.38;
      return quad * (1.09 + 0.18 * Math.sin(t * Math.PI) - 0.15 * t);
    }
    return quad * 0.94 * (1 - ease.in((u - 0.56) / 0.44));
  };
  const launchSizeY = (u: number): number => {
    if (calm) return quad * (1 - ease.in(Math.max(0, (u - 0.2) / 0.8)));
    if (u < 0.18) return quad * (1 + 0.09 * ease.out(u / 0.18));
    if (u < 0.56) {
      const t = (u - 0.18) / 0.38;
      return quad * (1.09 - 0.3 * t);
    }
    return quad * 0.79 * (1 - ease.in((u - 0.56) / 0.44));
  };
  const launchTurn = (u: number): number => (calm ? 0 : spin * (0.45 * u + 1.5 * u * u));
  const launchPulse = keys([0, 0.08], [0.2, 0.38], [0.65, 0.22], [1, 0]);

  // Launch wake ribbon trailing cleanly behind the flying sphere after it surges along +x.
  if (streamCount > 0) {
    fx.ribbon({
      name: 'streams', when: 'stop', at: 0.24, dur: RELEASE * 0.52,
      path: (s) => [-0.25 + (launchDist * 0.68 + 0.25) * s, SPHERE_Y - 0.1 * s],
      head: ramp(0.15, 1, ease.out),
      tail: ramp(0, 0.98, ease.in),
      width: (u) => (0.42 * R) * bump(0.35)(u),
      taper: (s) => Math.sin(s * Math.PI) ** 0.7,
      color: ['accent', 'primary', 'core'],
      alpha: isFlat ? 1 : 0.86,
      glow: isFlat ? 0.15 : 0.85,
      segments: 16,
    });
  }

  // Launch thrust sparks kicking backward (-x) from behind the sphere once it surges forward.
  fx.sprites({
    name: 'sparks', when: 'stop', at: 0.14, sprite: 'spark', count: fx.p.sparks * 1.6 * k,
    emit: 0.18, life: [0.16, 0.32],
    from: { shape: 'arc', r: R * 0.78, a0: Math.PI * 0.65, a1: Math.PI * 1.35, at: [-0.28, SPHERE_Y] },
    dir: Math.PI, spread: 0.9, speed: calm ? [1.0, 2.0] : [2.4, 4.6], drag: 3.4, gravity: 2.2,
    size: [0.06, 0.095], aspect: [2.5, 4.2],
    sizeOver: pix ? keys([0, 0.6], [0.2, 1], [1, 0]) : fall(0.25),
    alphaOver: pix ? undefined : fade(0.04, 0.25),
    color: ['core', 'accent', 'secondary'], glow: 1,
  });

  // Launching sphere + rim drawn on top of its own wake.
  fx.shape(overheadSphere, {
    name: 'sphere', when: 'stop', at: 0.001, dur: launchDur, pos: launchPos, size: [launchSizeX, launchSizeY],
    color: 'primary', color2: 'secondary', color3: 'core', glow: isFlat ? 0.05 : 0.55,
    p: { radius: DISC, spin: 0, turn: launchTurn, phase, turb, pulse: launchPulse, solid: solidFlag },
  });
  fx.shape(overheadRim, {
    name: 'rim', when: 'stop', at: 0.001, dur: launchDur, pos: launchPos, size: [launchSizeX, launchSizeY],
    color: 'accent', color2: 'core', color3: 'primary', glow: isFlat ? 0.1 : 0.92,
    p: { radius: DISC, rim: rimBand, spin: 0, turn: launchTurn, phase, pulse: launchPulse, solid: solidFlag },
  });

  // ---- 7. Dynamic lights: overhead globe and ground cast illumination ----
  fx.light({
    name: 'light', loop: false, at: 0, dur: introDur, pos: [0, SPHERE_Y], color: 'primary',
    intensity: ramp(0.35, 1.35, ease.outCubic), radius: R * 3.8,
    close: { alpha: keys([0, 1], [0.6, 0]) },
  });
  fx.light({
    name: 'light', at: growDur, dur: PERIOD, pos: [0, SPHERE_Y], color: 'primary',
    intensity: (u) => 1.25 + 0.2 * breathe(u), radius: R * 3.8,
    close: { alpha: keys([0, 1], [0.6, 0]) },
  });
  fx.light({
    name: 'light', pos: [0, 0.25], color: 'accent',
    intensity: (u) => 0.45 + 0.18 * breathe(u), radius: gatherR * 1.3,
    close: { alpha: keys([0, 1], [0.55, 0]) },
  });

  // ---- Sound and camera feel ----
  fx.sound('rise', { at: 0, volume: 0.55, pitch: 0.85 });
  fx.sound('charge', { loop: true, volume: 0.72 });
  fx.sound('whoosh', { when: 'stop', at: 0.08, volume: 0.85, pitch: 0.8 });
  fx.sound('heavy', { when: 'stop', at: 0.1, volume: 0.45, pitch: 1.1 });
  if (!calm) {
    fx.feel({ at: 0.05, shake: 0.04, zoom: 0.015 });
    fx.feel({ when: 'stop', at: 0.08, shake: 0.2, zoom: 0.04 });
  }
}

export default defineEffect({
  id: 'charge.overhead-sphere',
  title: 'Overhead charge',
  category: 'charge',
  use: 'A caster raises both hands to gather a massive energy sphere overhead from the surrounding floor before launching it forward; place at the caster\'s feet and stop when the sphere is thrown.',
  find: {
    en: ['overhead charge', 'spirit bomb', 'giant energy sphere', 'charge sphere', 'ultimate charge', 'gathering orb', 'overhead orb', 'power sphere'],
    zh: ['头顶蓄力', '元气弹', '巨型能量球', '蓄力球', '聚能球', '大招蓄力', '能量汇聚'],
  },
  events: ['charge.gather'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.12,
  extent: 3.3,
  center: [0, 1.3],
  extentMax: 4.8,
  elemental: true,
  params: {
    finalSize: {
      default: 1.25, min: 0.7, max: 1.8,
      about: 'Final radius of the overhead sphere in units; 1.25 makes a globe much wider than a character.',
    },
    gatherRadius: {
      default: 2.8, min: 1.4, max: 4.2,
      about: 'Half-width of the floor area motes and curving streams rise from, in units.',
    },
    growthTime: {
      default: 2, min: 0.6, max: 3,
      about: 'Seconds the sphere takes to swell overhead to its full size.',
    },
    swirl: {
      default: 1, min: -2, max: 2,
      about: 'Full turns the churning surface swirls per 2 s hold; negative reverses, 0 holds still. Rounded to a whole number.',
    },
    turbulence: {
      default: 1, min: 0.3, max: 2.2,
      about: 'Tightness and contrast of the churning energy bands across the sphere.',
    },
    rimWidth: {
      default: 1, min: 0.4, max: 1.9,
      about: 'Width of the bright energy rim encircling the overhead sphere.',
    },
    motes: {
      default: 34, min: 0, max: 64,
      about: 'Rising motes drawn per second from the floor into the sphere; 0 for none.',
    },
    streams: {
      default: 6, min: 0, max: 8,
      about: 'Long curving energy streams sweeping up from the floor into the sphere; 0 for none. Rounded to a whole number.',
    },
    sparks: {
      default: 10, min: 0, max: 28,
      about: 'Crackling sparks shedding off the sphere rim per second and trailing its launch; 0 for none.',
    },
  },
  variants: {
    solar: {
      about: 'A blazing golden sun-sphere: huge, intensely turbulent, fed by six fiery streams and a broad bright rim.',
      colors: ['#ff9d1c', '#b82400', '#fff078'],
      params: { finalSize: 1.65, turbulence: 1.9, rimWidth: 1.5, streams: 6, motes: 36 },
      shake: 1.4,
    },
    spirit: {
      about: 'A serene sky-blue gathering orb drawn from far across the ground, with gentle swirls and no crackling sparks.',
      colors: ['#4be3ff', '#1658d6', '#d4faff'],
      params: { gatherRadius: 3.8, swirl: 1, turbulence: 0.6, motes: 44, streams: 6, sparks: 0 },
      parts: { sparks: { off: true } },
    },
    void: {
      about: 'A dark violet charge with reverse rotation, sharp magenta-rimmed sparks and a fast swell.',
      colors: ['#8d38ff', '#21074a', '#ff47c8'],
      params: { growthTime: 1, swirl: -2, turbulence: 2, rimWidth: 1.3, sparks: 24, streams: 3 },
      pitch: 0.8,
    },
    compact: {
      about: 'A quick, smaller overhead charge that swells in under a second over a tight area, for rapid casts.',
      params: { finalSize: 0.78, gatherRadius: 1.6, growthTime: 0.7, motes: 14, streams: 2, sparks: 8 },
      volume: 0.75, shake: 0.6,
    },
    emerald: {
      about: 'A nature-infused jade energy globe fed by dense rising motes and a bright floor pool, without energy ribbons.',
      colors: ['#2ee87a', '#0c6b3d', '#e4ff6b'],
      params: { finalSize: 1.4, gatherRadius: 3.4, motes: 46, streams: 0, rimWidth: 1.2 },
      parts: { streams: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
