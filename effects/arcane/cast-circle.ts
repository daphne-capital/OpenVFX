import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { castCircle, castRing } from '../../shapes/cast-circle.ts';

type Params = 'radius' | 'runes' | 'spin' | 'sides' | 'tilt' | 'launch' | 'lineWidth' | 'motes' | 'sparks';

const DURATION = 0.6;
// Outer rim radius inside the shape quad; leaves margin for soft bloom so glow never clips against quad edges.
const RIM = 0.84;
const INNER = 0.50;
// Time at which the circle finishes drawing itself and the spell ring launches along +x.
const LAUNCH_AT = 0.15;

/** Shared builder for both normal and reduced-motion versions; `calm` holds the circle still and softens the peak flash. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const k = Math.sqrt(fx.intensity);
  const quad = R / RIM;
  const tilt = fx.p.tilt;
  const spin = calm ? 0 : fx.p.spin;
  const runes = Math.round(fx.p.runes);
  const sides = Math.round(fx.p.sides);
  const launch = fx.p.launch;
  const lw = fx.p.lineWidth;

  // Circle sits upright in front of the caster's hand (origin) along +x.
  const offset = 0.45 * R;
  const soft = fx.look.edge > 0.2;
  const solid = fx.look.solid > 0.2 ? 1 : 0;
  // Flat themes need slightly heavier strokes to stay solid and crisp at game scale.
  const baseWidth = 0.025 * lw * (soft ? 1 : 1.0 + 0.3 * (fx.look.chunk - 1));
  const seed = fx.rand.next();

  // Circle lifetime: draws itself in 0..0.15 s, brightens at launch, recoils slightly and unwinds cleanly by 0.52 s.
  const circleDur = 0.54;
  const drawAt = LAUNCH_AT / circleDur; // ~0.278

  // Smooth rotation in whole turns over the circle's lifetime (0 in calm mode).
  const turn = (u: number): number => spin * circleDur * (u + 0.14 * (1 - ease.outCubic(Math.min(1, u / drawAt))));
  // Dual-arc draw-in over 0..0.15 s, then held complete.
  const draw = (u: number): number => (u < drawAt ? ease.outCubic(u / drawAt) : 1);
  // Arc-unwind dissolve over the second half so flat/pixel themes dissipate smoothly instead of popping.
  const dissolve = (u: number): number => (u < 0.48 ? 0 : ease.in(Math.min(1, (u - 0.48) / 0.42)));
  // Brighten sharply as the circle completes and the spell launches, gentler in reduced motion.
  const peakFlash = calm ? 0.35 : 1.0;
  const flash = (u: number): number => {
    if (u < drawAt * 0.72) return 0.15 * peakFlash;
    if (u < drawAt * 1.12) return peakFlash * ease.out((u - drawAt * 0.72) / (drawAt * 0.4));
    return peakFlash * (1 - ease.out(Math.min(1, (u - drawAt * 1.12) / 0.36)));
  };
  // Width stays crisp through the cast, then thins smoothly as the arcs unwind.
  const strokeWidth = (u: number): number => {
    if (u < drawAt) return baseWidth * (0.85 + 0.15 * ease.out(u / drawAt));
    if (u < 0.48) return baseWidth * (1 + 0.18 * (1 - (u - drawAt) / (0.48 - drawAt)));
    if (u >= 0.94) return 0;
    return baseWidth * (1 - 0.72 * ease.in((u - 0.48) / 0.46));
  };
  // Gentle recoil as the spell leaves the circle face.
  const circlePos = (u: number): [number, number] => {
    if (calm) return [offset, 0];
    const recoil = u < drawAt ? 0 : -0.09 * R * Math.sin(Math.min(1, (u - drawAt) / 0.34) * Math.PI);
    return [offset + recoil, 0];
  };
  const circleScale = (u: number): number => {
    if (u < drawAt) return 0.88 + 0.12 * ease.outCubic(u / drawAt);
    return 1 + 0.08 * ease.out((u - drawAt) / (1 - drawAt));
  };
  const circleAlpha = soft ? keys([0, 0.25], [0.06, 1], [0.54, 1], [0.94, 0], [1, 0]) : keys([0, 1], [0.94, 1], [1, 0]);

  const sharedParams = {
    radius: RIM,
    inner: INNER,
    width: strokeWidth,
    sides,
    runes,
    turn,
    draw,
    fade: dissolve,
    flash,
    solid,
    bloom: 1,
    seed,
  };

  // Soft backing glow behind the circle face on glowing themes only (flat themes skip soft washes).
  if (soft) {
    fx.shape(glow, {
      name: 'flash',
      at: 0.04,
      dur: 0.32,
      pos: [offset, 0],
      size: [
        (u) => R * tilt * (0.72 + 0.52 * ease.outCubic(u)) * k,
        (u) => R * (0.72 + 0.52 * ease.outCubic(u)) * k,
      ],
      color: 'primary',
      color2: 'core',
      glow: 1,
      alpha: calm ? keys([0, 0], [0.35, 0.32], [1, 0]) : keys([0, 0], [0.32, 0.65], [1, 0]),
      p: { power: 1.8 },
    });
  }

  // ---- 1. Geometric arcane circle (outer rim, inner ring, interlocked star, center node)
  fx.shape(castCircle, {
    name: 'circle',
    dur: circleDur,
    pos: circlePos,
    size: [(u) => quad * tilt * circleScale(u), (u) => quad * circleScale(u)],
    color: fx.recoloured('circle') ? 'secondary' : 'primary',
    color2: fx.recoloured('circle') ? 'primary' : 'core',
    color3: 'secondary',
    alpha: circleAlpha,
    glow: soft ? 0.85 : 0.25,
    p: { ...sharedParams, mode: 0 },
  });

  // ---- 2. Turning perimeter ring of arcane runes (its own named part for independent recolouring or toggling)
  fx.shape(castCircle, {
    name: 'runes',
    dur: circleDur,
    pos: circlePos,
    size: [(u) => quad * tilt * circleScale(u), (u) => quad * circleScale(u)],
    color: fx.recoloured('runes') ? 'primary' : 'accent',
    color2: 'core',
    color3: 'primary',
    alpha: circleAlpha,
    glow: soft ? 0.95 : 0.35,
    p: { ...sharedParams, mode: 1 },
  });

  // ---- 3. Focal cast star-flare just ahead of the circle center as the spell launches
  const flareSize = (calm ? 0.24 : 0.34) * R * k;
  fx.shape(burst, {
    name: 'flash',
    at: LAUNCH_AT - 0.015,
    dur: 0.12,
    pos: [offset + 0.22 * R, 0],
    size: [
      (u) => flareSize * tilt * 1.2 * keys([0, 0.25], [0.28, 1], [0.82, 0.12], [1, 0])(u),
      (u) => flareSize * keys([0, 0.25], [0.28, 1], [0.82, 0.12], [1, 0])(u),
    ],
    rot: fx.rand.angle(),
    color: 'primary',
    color2: 'core',
    alpha: soft ? keys([0, 0.4], [0.22, 0.95], [1, 0]) : keys([0, 1], [0.8, 1], [1, 0]),
    glow: 0.95,
    p: { spikes: sides * 2, sharp: 2.8, inner: ramp(0.22, 0.08), jitter: 0.22 },
  });

  // ---- 4. Launched shockwave ring flying forward out of the circle along +x and breaking into receding arcs
  const ringDur = 0.36;
  const ringQuad = (u: number): number => quad * (0.94 + 0.22 * ease.outCubic(u));
  const ringBaseW = 0.048 * lw * (soft ? 1 : 1.0 + 0.25 * (fx.look.chunk - 1));
  fx.shape(castRing, {
    name: 'launchRing',
    at: LAUNCH_AT - 0.01,
    dur: ringDur,
    pos: (u) => [offset + launch * (calm ? ease.out(u) : ease.outCubic(u)), 0],
    size: [(u) => ringQuad(u) * tilt, ringQuad],
    color: fx.recoloured('launchRing') ? 'accent' : 'primary',
    color2: fx.recoloured('launchRing') ? 'primary' : 'core',
    color3: 'secondary',
    alpha: soft ? keys([0, 0.75], [0.12, 1], [0.58, 0.78], [0.94, 0], [1, 0]) : keys([0, 1], [0.9, 1], [1, 0]),
    glow: soft ? 0.95 : 0.3,
    p: {
      radius: ramp(0.76, 0.85, ease.outCubic),
      width: (u) => (u >= 0.92 ? 0 : ringBaseW * (1 - 0.65 * ease.in(u / 0.92))),
      breakup: (u) => (u < 0.44 ? 0 : ease.in(Math.min(1, (u - 0.44) / 0.48))),
      flash: fall(0.15, ease.out),
      solid,
      bloom: 1,
      turn: (u) => (calm ? 0 : spin * 0.24 * u),
    },
  });

  // ---- 5. Forward cast sparks shooting along +x through the launched ring
  if (fx.p.sparks > 0) {
    const kLaunch = 0.55 + 0.45 * (launch / 1.5);
    const sparkSpeed = (calm ? 0.65 : 1) * kLaunch;
    fx.sprites({
      name: 'sparks',
      at: LAUNCH_AT - 0.01,
      emit: 0.05,
      sprite: 'spark',
      count: Math.max(1, Math.round(fx.p.sparks)) * fx.intensity,
      life: [0.16, 0.28],
      from: { shape: 'box', w: R * tilt, h: 1.1 * R, at: [offset, 0] },
      dir: 0,
      spread: 0.52,
      speed: [4.2 * sparkSpeed, 7.6 * sparkSpeed],
      drag: 5.0,
      gravity: 0.5,
      size: [0.06, 0.095],
      aspect: [2.8, 5.0],
      sizeOver: keys([0, 0.5], [0.14, 1], [0.78, 0.55], [1, 0]),
      alphaOver: fade(0.05, 0.25),
      color: ['core', 'primary', 'secondary'],
      glow: 1,
    });
  }

  // ---- 6. Motes spilling off the upright circle rim under real gravity (respects game gravity & wind)
  // Emit directly from short chords of the tilted rim. Wind, lift and the
  // floor then act from the real starting point of each mote.
  const count = Math.round(fx.p.motes * fx.intensity);
  const segments = Math.min(8, count);
  const rim = (i: number): [number, number] => {
    const a = TAU * (seed + i / segments);
    return [offset + Math.cos(a) * R * tilt, Math.sin(a) * R];
  };
  for (let i = 0; i < segments; i += 1) {
    fx.sprites({
      name: 'motes',
      at: 0.08,
      emit: 0.12,
      sprite: 'mote',
      count: Math.floor(count * (i + 1) / segments) - Math.floor(count * i / segments),
      life: [0.22, 0.32],
      from: { shape: 'line', from: rim(i), to: rim(i + 1) },
      dir: 0,
      spread: 2.1,
      speed: [0.75 * (0.6 + 0.4 * R), 1.85 * (0.6 + 0.4 * R)],
      drag: 2.1,
      gravity: 2.8,
      size: [0.068, 0.115],
      sizeOver: keys([0, 0.35], [0.16, 1], [0.74, 0.8], [1, 0]),
      alphaOver: fade(0.06, 0.25),
      color: ['core', 'accent', 'primary'],
      glow: 0.95,
    });
  }

  // ---- 7. Dynamic light, subtle camera feel, and two-beat cast audio
  fx.light({
    name: 'light',
    dur: 0.46,
    pos: [offset, 0],
    color: 'primary',
    intensity: keys([0, 0.25], [0.3, calm ? 1.1 : 1.9], [0.55, 0.9], [1, 0]),
    radius: R * 3.4 + 0.8,
  });
  fx.feel({ at: LAUNCH_AT, shake: 0.09, zoom: 0.018 });
  fx.sound('sparkle', { at: 0, pitch: 1.15, volume: 0.55 });
  fx.sound('whoosh', { at: LAUNCH_AT - 0.01, pitch: 1.1, volume: 0.72 });
}

export default defineEffect({
  id: 'arcane.cast-circle',
  title: 'Spell circle',
  category: 'arcane',
  use: 'A caster releases a spell: place it at the casting hand and point it along the spell direction so an upright rune circle flashes and launches a ring ahead.',
  find: {
    en: ['spell circle', 'magic circle', 'cast circle', 'arcane sigil', 'spell cast', 'rune circle', 'casting seal', 'mage cast'],
    zh: ['施法法阵', '魔法阵', '符文圆阵', '施法圈', '奥术法阵', '释放法术'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: DURATION,
  extent: 1.85,
  center: [1.0, 0],
  // Single-parameter max reach is ~3.25 (at radius 2); with radius, launch and tilt all at max together it reaches ~5.2.
  extentMax: 5.2,
  elemental: true,
  params: {
    radius: { default: 1.05, min: 0.45, max: 2.0, about: 'Radius of the upright spell circle in units; 1.05 frames a caster cleanly.' },
    runes: { default: 8, min: 4, max: 16, about: 'Number of arcane rune glyphs around the perimeter band; rounded to a whole number.' },
    spin: { default: 1.0, min: -3.0, max: 3.0, about: 'Turns per second the circle spins while drawing and firing; negative reverses direction.' },
    sides: { default: 3, min: 3, max: 6, about: 'Vertices of each interlocked polygon inscribed inside the circle (3 is a hexagram, 4 an octagram); rounded to a whole number.' },
    tilt: { default: 0.54, min: 0.34, max: 1.0, about: 'Horizontal foreshortening of the upright circle facing +x: 0.54 is a three-quarter side view, 1.0 is face-on.' },
    launch: { default: 1.5, min: 0.5, max: 3.0, about: 'Distance along +x the launched shockwave ring travels out of the circle, in units.' },
    lineWidth: { default: 1.0, min: 0.5, max: 2.0, about: 'Thickness multiplier for the circle rims, inscribed star lines, runes and launch ring.' },
    motes: { default: 14, min: 2, max: 36, about: 'Number of glowing motes spilling from the circle rim as the spell fires.' },
    sparks: { default: 10, min: 0, max: 28, about: 'Number of forward sparks shooting along +x with the launched ring. Use 0 for none.' },
  },
  variants: {
    quick: {
      about: 'A swift cantrip seal: smaller, faster and tighter with six runes and a short ring pop.',
      speed: 1.35,
      params: { radius: 0.6, runes: 6, launch: 0.85, sparks: 6, motes: 6 },
    },
    grand: {
      about: 'A grand archmage seal: a wide golden twelve-rune octagram that turns slowly and fires a broad shockwave.',
      colors: ['#ffd24c', '#c96a00', '#fff4b8'],
      speed: 0.82,
      params: { radius: 1.55, runes: 12, sides: 4, spin: 0.6, launch: 2.2, motes: 24, sparks: 18 },
    },
    eldritch: {
      about: 'A sinister violet seal: a fast reverse-spinning hexagram with heavy lines, no forward sparks and dense rim motes.',
      colors: ['#a84cff', '#3a0e7a', '#ff5ce8'],
      params: { spin: -2.2, lineWidth: 1.5, runes: 10, sparks: 0, motes: 28 },
      parts: { sparks: { off: true } },
    },
    warded: {
      about: 'A crisp cyan spell sigil viewed nearly face-on, with fine five-fold geometry and a golden rune ring.',
      colors: ['#38e8ff', '#0068a8', '#d4fbff'],
      params: { tilt: 0.85, sides: 5, runes: 12, lineWidth: 0.75 },
      parts: { runes: { colors: '#ffd86b' } },
    },
    ember: {
      about: 'A fiery invocation seal: warm flame hues with thick runes, diamond motes and a fierce forward spark burst.',
      colors: ['#ff6b2b', '#a81900', '#ffe066'],
      shapes: { mote: 'diamond' },
      params: { sides: 3, runes: 6, lineWidth: 1.35, launch: 2.0, sparks: 24, motes: 18 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
