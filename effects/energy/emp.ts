import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { burst, disc, glow } from '../../shapes/basic.ts';
import { empInterference, empRing } from '../../shapes/emp.ts';

type Params = 'radius' | 'interference' | 'ringWidth' | 'arcs' | 'speed' | 'sparks' | 'fizzle' | 'popSize';

/** Total duration: 0.2 s pulse sweep followed by 1 s of scattered fizzling sparks. */
const DURATION = 1.22;
/** Quad margin around expanding rings so leaping edge arcs and outer glow never clip at the quad border. */
const ROOM = 1.34;

/**
 * Shared builder for normal and reduced-motion versions.
 * When `calm` is true, the screen interference is omitted, the origin pop is gentler, the pulse rings expand more
 * slowly with steady rim arcs (no rapid crackle), and fizzling sparks scatter softly across the area.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius * Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;
  const pop = fx.p.popSize * Math.sqrt(fx.intensity);
  const sweepDur = (calm ? 0.42 : 0.22) / fx.p.speed;
  const fizzleLen = Math.min(1.0, Math.max(0.36, fx.p.fizzle * 0.92));
  const softBoost = 1 + 0.4 * fx.look.edge;

  // ---- 1. Sharp electric pop at the origin (0..0.13 s)
  const popDur = calm ? 0.24 : 0.13;
  if (soft) {
    fx.shape(glow, {
      name: 'pop',
      dur: popDur * 1.15,
      size: ramp(0.45 * pop, (calm ? 1.05 : 1.35) * pop, ease.outExpo),
      color: 'primary',
      color2: calm ? 'primary' : 'core',
      alpha: calm ? keys([0, 0.15], [0.28, 0.38], [1, 0]) : keys([0, 0.88], [0.25, 0.68], [1, 0]),
      glow: calm ? 0.45 : 0.9,
      p: { radius: 0.95, power: 2.0 },
    });
  }
  fx.shape(disc, {
    name: 'pop',
    dur: popDur,
    size: calm ? keys([0, 0.15 * pop], [0.35, 0.48 * pop], [1, 0]) : keys([0, 0.2 * pop], [0.22, 0.62 * pop], [0.7, 0.28 * pop], [1, 0]),
    color: 'primary',
    color2: calm ? 'primary' : 'core',
    alpha: calm ? keys([0, 0.18], [0.24, 0.56], [0.75, 0.36], [1, 0]) : fall(0.45, ease.out),
    glow: calm ? 0.4 : 0.9,
    p: { radius: 0.72, hole: calm ? -1 : ramp(0.08, 0.48, ease.in), bloom: calm ? 0.35 : 0.7 },
  });
  if (!calm) {
    fx.shape(burst, {
      name: 'pop',
      dur: 0.11,
      size: keys([0, 0.35 * pop], [0.28, 1.1 * pop], [1, 0]),
      rot: fx.rand.angle(),
      color: 'accent',
      color2: 'core',
      alpha: fall(0.35, ease.out),
      glow: 0.95,
      p: { spikes: 9, sharp: 2.3, inner: ramp(0.32, 0.12), jitter: 0.55 },
    });
  }

  // ---- 2. Thin crackling pulse ring racing across the floor (0..0.22 s)
  const baseWidth = (0.046 + 0.018 * (chunk - 1)) * fx.p.ringWidth;
  fx.shape(empRing, {
    name: 'groundPulse',
    space: 'ground',
    at: 0.005,
    dur: sweepDur,
    size: R * ROOM,
    color: 'primary',
    color2: calm ? 'primary' : 'core',
    color3: 'secondary',
    alpha: calm ? keys([0, 0], [0.24, 0.52], [0.76, 0.4], [1, 0]) : keys([0, 0.96], [0.72, 0.92], [1, 0]),
    glow: calm ? 0.4 : 0.78,
    p: {
      radius: ramp(0.08 / ROOM, 0.96 / ROOM, ease.outCubic),
      width: keys([0, baseWidth * 1.28], [0.4, baseWidth], [0.85, baseWidth * 0.48], [1, 0]),
      arcs: fx.p.arcs,
      crackle: calm ? 0 : 20,
      bloom: calm ? 0.35 : 0.9,
    },
  });

  // ---- 3. Thin crackling pulse shell racing through the air (0.02..0.23 s)
  fx.shape(empRing, {
    name: 'airPulse',
    at: calm ? 0.02 : 0.022,
    dur: sweepDur * 0.94,
    size: R * 0.96 * ROOM,
    color: 'accent',
    color2: calm ? 'accent' : 'core',
    color3: 'secondary',
    alpha: calm ? keys([0, 0], [0.28, 0.38], [0.76, 0.28], [1, 0]) : keys([0, 0.9], [0.7, 0.84], [1, 0]),
    glow: calm ? 0.35 : 0.78,
    p: {
      radius: ramp(0.1 / ROOM, 0.95 / ROOM, ease.outCubic),
      width: keys([0, baseWidth * 1.15], [0.45, baseWidth * 0.92], [0.85, baseWidth * 0.44], [1, 0]),
      arcs: fx.p.arcs * 1.15,
      crackle: calm ? 0 : 24,
      bloom: calm ? 0.3 : 0.9,
    },
  });

  // ---- 4. Brief screen-space horizontal interference bands as the pulse passes (0.03..0.23 s, flash-marked)
  if (!calm && fx.p.interference > 0) {
    fx.post(empInterference, {
      name: 'interference',
      at: 0.03,
      dur: 0.2,
      flash: true,
      color: 'primary',
      color2: 'accent',
      alpha: keys([0, 0], [0.16, 1], [0.68, 0.82], [1, 0]),
      p: {
        strength: fx.p.interference,
        bands: 20,
        drift: 0.42,
      },
    });
  }

  // ---- 5. Fizzling electric sparks scattering and crackling across the knocked-out area (~0.14..1.18 s)
  const sparkCount = fx.p.sparks * n;
  if (sparkCount > 0) {
    // Subtle electrical crackle twinkle without dimming sparks out of view.
    const fizzleFlicker = (p: Particle): void => {
      if (calm) return;
      const snap = Math.sin(p.age * (22 + p.r[2] * 18) + p.r[0] * TAU);
      p.size *= snap > -0.45 ? 1.08 : 0.72;
    };
    const emitWin = Math.min(0.68, fizzleLen * 0.72);
    const sparkLifeMax = Math.max(0.24, Math.min(0.38, 1.12 - 0.14 - emitWin));
    const sparkLifeMin = sparkLifeMax * 0.55;

    // Hopping electric spark streaks with real gravity so sparks pop up and arc down across the knocked-out area.
    fx.sprites({
      name: 'sparks',
      sprite: 'spark',
      at: 0.14,
      count: sparkCount * 1.35,
      emit: emitWin,
      life: [sparkLifeMin, sparkLifeMax],
      from: { shape: 'disc', r: R * 0.88 },
      dir: Math.PI / 2,
      spread: 2.6,
      speed: calm ? [0.7, 1.6] : [1.8, 4.0],
      drag: 3.0,
      gravity: calm ? 3.5 : 9.0,
      size: [0.078 * softBoost, 0.128 * softBoost],
      aspect: [2.4, 4.2],
      rot: 'velocity',
      sizeOver: keys([0, 0.35], [0.14, 1], [0.72, 0.82], [1, 0]),
      alpha: 0.98,
      alphaOver: fade(0.06, 0.3),
      color: ['core', 'primary', 'secondary'],
      glow: 1,
      each: fizzleFlicker,
    });

    // Short-circuit crackle nodes popping across the affected radius as electronics fizzle out.
    const flareEmit = Math.min(0.72, fizzleLen * 0.76);
    const flareLifeMax = Math.max(0.22, Math.min(0.34, 1.12 - 0.12 - flareEmit));
    fx.sprites({
      name: 'sparks',
      sprite: 'flare',
      at: 0.12,
      count: Math.max(10, sparkCount * 0.85),
      emit: flareEmit,
      life: [flareLifeMax * 0.5, flareLifeMax],
      from: { shape: 'disc', r: R * 0.86 },
      speed: [0.2, 0.7],
      drag: 4,
      gravity: 1.8,
      size: [0.145 * softBoost, 0.245 * softBoost],
      rot: [0, TAU],
      spin: calm ? [-0.5, 0.5] : [-4.5, 4.5],
      sizeOver: keys([0, 0.22], [0.18, 1.15], [0.58, 0.78], [1, 0]),
      alpha: 0.98,
      alphaOver: fade(0.05, 0.32),
      color: ['accent', 'accent', 'primary'],
      glow: 1,
      each: fizzleFlicker,
    });

    // Tiny glowing ionized motes snapping and falling beside the short-circuit pops so the fizzle reads clearly everywhere.
    fx.sprites({
      name: 'sparks',
      sprite: 'mote',
      at: 0.15,
      count: Math.max(8, sparkCount * 0.6),
      emit: emitWin,
      life: [sparkLifeMin, sparkLifeMax],
      from: { shape: 'disc', r: R * 0.86 },
      dir: Math.PI / 2,
      spread: 2.8,
      speed: calm ? [0.4, 1.0] : [0.8, 2.2],
      drag: 3.5,
      gravity: calm ? 2.0 : 5.5,
      size: [0.075 * (1 + 0.55 * fx.look.edge), 0.125 * (1 + 0.55 * fx.look.edge)],
      sizeOver: keys([0, 0.3], [0.16, 1], [0.7, 0.75], [1, 0]),
      alpha: 0.95,
      alphaOver: fade(0.06, 0.32),
      color: ['secondary', 'secondary', 'primary'],
      glow: 1,
    });
  }

  // ---- 6. Electric pulse light, subtle feel and timed sounds
  fx.light({
    name: 'light',
    dur: Math.max(0.4, sweepDur * 1.6),
    color: 'primary',
    intensity: calm ? keys([0, 0], [0.25, 1.3], [1, 0]) : keys([0, 2.4], [0.2, 1.5], [1, 0]),
    radius: R * 2.4,
  });

  fx.feel(calm ? { hitstop: 35 } : { at: 0.01, shake: 0.28, hitstop: 35, zoom: 0.025 });
  fx.sound('pop', { volume: 0.85, pitch: 1.25 });
  fx.sound('zap', { at: 0.02, volume: 0.85, pitch: 0.92 });
  fx.sound('sweep', { at: 0.03, volume: 0.48, pitch: 1.35 });
}

export default defineEffect({
  id: 'energy.emp',
  title: 'EMP',
  category: 'energy',
  kind: 'rings',
  objects: [],
  use: 'An electromagnetic pulse disables machines and electronics across an area: play it at the pulse origin.',
  find: {
    en: ['emp', 'electromagnetic pulse', 'pulse', 'electric shockwave', 'jammer', 'disable', 'ion blast', 'static interference', 'emp grenade'],
    zh: ['电磁脉冲', 'EMP', '干扰脉冲', '电磁冲击波', '电子干扰', '离子脉冲'],
  },
  events: [],
  timing: 'once',
  duration: DURATION,
  extent: 4.4,
  // At radius 6 the expanding ring quad reaches 6 x 1.34 = 8.04 units.
  extentMax: 8.4,
  params: {
    radius: { default: 3.2, min: 1.5, max: 6, about: 'How far the electromagnetic pulse ring and fizzling sparks reach, in units.' },
    interference: { default: 1, min: 0, max: 2, about: 'Strength of the horizontal screen interference bands as the pulse passes; 0 removes screen static.' },
    ringWidth: { default: 1, min: 0.45, max: 2.2, about: 'Thickness of the expanding crackling energy rings.' },
    arcs: { default: 1, min: 0, max: 2.5, about: 'Jaggedness and strength of the small electric arcs leaping around the pulse edge; 0 leaves a smooth ring.' },
    speed: { default: 1, min: 0.5, max: 1.8, about: 'How fast the pulse ring races out: 0.5 is a heavy sweep, 1.8 a sharp snap.' },
    sparks: { default: 32, min: 0, max: 64, about: 'How many fizzling electric sparks and crackle nodes scatter across the area after the pulse.' },
    fizzle: { default: 1, min: 0.4, max: 1.4, about: 'How long the scattered sparks keep fizzling across the area, in seconds.' },
    popSize: { default: 1, min: 0.4, max: 2, about: 'Size of the sharp electric discharge pop at the origin.' },
  },
  variants: {
    jammer: {
      about: 'A heavy signal jammer: stronger cyan-violet screen interference bands and a wider, slower sweep.',
      colors: ['#47b8ff', '#5d3aff', '#d8f6ff'],
      params: { radius: 4.5, interference: 1.8, speed: 0.7, arcs: 1.5 },
    },
    micro: {
      about: 'A tight pocket EMP grenade: small radius, snappy pulse, mild static and sparse fizzling sparks.',
      colors: ['#5cf2ff', '#1b6ca8', '#e8ffff'],
      params: { radius: 1.8, speed: 1.5, interference: 0.5, sparks: 12, popSize: 0.7 },
    },
    overload: {
      about: 'A reactor overload: thick golden-white crackling arcs, huge origin pop and a dense shower of sparks.',
      colors: ['#ffd94a', '#ff7b1c', '#fffbe0'],
      glow: 1.3,
      params: { radius: 4.8, ringWidth: 1.8, arcs: 2.2, popSize: 1.7, sparks: 56 },
      shake: 1.5,
    },
    silent: {
      about: 'A clean tactical pulse: crisp violet-indigo crackling rings and sparks with no screen interference.',
      colors: ['#9b6bff', '#3822a8', '#e6d8ff'],
      params: { interference: 0, arcs: 1.3, ringWidth: 0.8 },
      parts: { interference: { off: true } },
    },
    ion: {
      about: 'An emerald ion discharge: ground-hugging crackling ring with fierce edge arcs and no air shell.',
      colors: ['#3dffb0', '#0d8a6a', '#d9fff0'],
      params: { radius: 4.2, arcs: 2.0, ringWidth: 1.3, sparks: 42 },
      parts: { airPulse: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
