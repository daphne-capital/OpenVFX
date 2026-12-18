import { defineEffect, ease, fade, keys, pulse, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { orbArcs, orbRings, orbSphere } from '../../shapes/energy-orb.ts';

type Params = 'radius' | 'rings' | 'arcRate' | 'ringRadius' | 'ringSpeed' | 'pulse' | 'shell' | 'motes';

// Two seconds: exact whole number of drawings in toon (30 at 15 fps) and pixel (24 at 12 fps),
// and two 1-second beats per loop so the orb swells and brightens once a second.
const PERIOD = 2;
const OPEN = 0.25;
const RELEASE = 0.55;
// Sphere radius inside its quad; leaves generous margin for soft bloom so glow never clips on quad edges.
const SPHERE_R = 0.68;
// Orbital ring radius inside its quad.
const RING_R = 0.78;

/** Standing layers swell briefly at stop(), then collapse cleanly to 0 before the release ends (no flat-theme ghosts). */
function closeCollapse(swell: number, gone: number): (e: number) => number {
  return (e) => {
    if (e < 0.16) return 1 + swell * ease.out(e / 0.16);
    if (e >= gone) return 0;
    return (1 + swell) * (1 - ease.in((e - 0.16) / (gone - 0.16)));
  };
}

/** Shared builder for both normal and reduced-motion versions; `calm` holds the rings and shell steady with a gentle pulse. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const k = Math.sqrt(fx.intensity);
  const ringCount = Math.round(fx.p.rings);
  const ringR = R * fx.p.ringRadius;
  const ringSpeed = calm ? 0 : Math.round(fx.p.ringSpeed);
  const arcRate = calm ? Math.max(1, Math.min(2, Math.round(fx.p.arcRate))) : Math.round(fx.p.arcRate);
  const arcCount = calm ? 2 : Math.min(6, Math.max(1, Math.round(1 + fx.p.arcRate * 0.45)));
  const pulseAmp = fx.p.pulse * (calm ? 0.35 : 1);
  const shellScale = fx.p.shell;

  const soft = fx.look.edge > 0.2;
  const solid = fx.look.solid > 0.2 ? 1 : 0;
  const chunk = soft ? 1 : 1 + 0.3 * (fx.look.chunk - 1);
  const phase = fx.rand.next();

  // Twice per 2 s period = once per second swell and brightness beat.
  const beat = pulse(2);
  const sphereQuad = R / SPHERE_R;
  const ringQuad = ringR / RING_R;

  // Swell slightly once per second (scaled by pulse parameter).
  const swellScale = (u: number): number => 1 + 0.10 * pulseAmp * beat(u);
  const beatVal = (u: number): number => Math.min(1, 0.72 * pulseAmp * beat(u));

  const shutOrb = closeCollapse(0.1, 0.82);
  const shutRings = closeCollapse(0.08, 0.78);
  const shutMotes = { size: keys([0, 1], [0.35, 0]) };

  const sphereParams = {
    radius: SPHERE_R,
    shell: 0.032 * shellScale * chunk,
    phase,
    solid,
    bloom: 1,
    flicker: calm ? 0 : 1,
  };
  const ringParams = {
    radius: RING_R,
    rings: ringCount,
    width: 0.02 * shellScale * chunk,
    phase,
    solid,
    bloom: 1,
  };

  // ---- Opening (0..OPEN): solid grow-in so flat and pixel themes pop open cleanly without a translucent alpha ghost.
  // Ends at U = 1, which matches U = 0 of the standing loop bit-for-bit on both sphere and rings.
  const openScale = (u: number): number => 0.14 + 0.86 * ease.outBack(u);
  const openRingScale = (u: number): number => 0.22 + 0.78 * ease.outCubic(u);
  if (soft) {
    fx.shape(glow, {
      name: 'glow',
      loop: false,
      dur: OPEN,
      size: (u) => R * 1.75 * openScale(u) * k,
      color: 'primary',
      color2: 'core',
      glow: 1,
      alpha: (u) => 0.22 * ease.out(u),
      p: { power: 2.0 },
    });
  }
  fx.shape(orbRings, {
    name: 'rings',
    loop: false,
    dur: OPEN,
    size: (u) => ringQuad * openRingScale(u),
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.85 : 0.25,
    p: { ...ringParams, speed: 0, beat: 0, half: -1 },
  });
  fx.shape(orbSphere, {
    name: 'core',
    loop: false,
    dur: OPEN,
    size: (u) => sphereQuad * openScale(u),
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.72 : 0.2,
    p: { ...sphereParams, beat: 0 },
  });
  fx.shape(orbRings, {
    name: 'rings',
    loop: false,
    dur: OPEN,
    size: (u) => ringQuad * openRingScale(u),
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.95 : 0.3,
    p: { ...ringParams, speed: 0, beat: 0, half: 1 },
  });

  // ---- Standing loop (starts cleanly at OPEN, repeating every 2 s)

  // 1. Soft radiant aura behind the orb on glowing themes only
  if (soft) {
    fx.shape(glow, {
      name: 'glow',
      at: OPEN,
      size: (u) => R * (1.75 + 0.32 * pulseAmp * beat(u)) * k,
      color: 'primary',
      color2: 'core',
      glow: 1,
      alpha: (u) => 0.22 + 0.20 * Math.min(1.5, pulseAmp) * beat(u),
      p: { power: 2.0 },
      close: { size: shutOrb, alpha: keys([0, 1], [0.75, 0]) },
    });
  }

  // 2. Back halves of the tilted orbital rings (drawn behind the sphere for true 3D depth)
  fx.shape(orbRings, {
    name: 'rings',
    at: OPEN,
    size: (u) => ringQuad * (1 + 0.035 * pulseAmp * beat(u)),
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.85 : 0.25,
    p: { ...ringParams, speed: ringSpeed, beat: beatVal, half: -1 },
    close: { size: shutRings },
  });

  // 3. Floating glowing sphere with focused hot core, plasma swirl and flickering thin outer shell
  fx.shape(orbSphere, {
    name: 'core',
    at: OPEN,
    size: (u) => sphereQuad * swellScale(u),
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.72 : 0.2,
    p: { ...sphereParams, beat: beatVal },
    close: { size: shutOrb },
  });

  // 4. Small crackling arcs crawling across the sphere's surface
  fx.shape(orbArcs, {
    name: 'arcs',
    at: OPEN,
    size: (u) => sphereQuad * swellScale(u),
    color: 'accent',
    color2: 'core',
    glow: soft ? 0.95 : 0.35,
    p: {
      radius: SPHERE_R * 1.02,
      rate: arcRate,
      count: arcCount,
      width: 0.022 * (0.7 + 0.3 * shellScale) * chunk,
      phase,
      solid,
      bloom: 1,
    },
    close: { size: shutOrb },
  });

  // 5. Front halves of the tilted orbital rings (wrapping cleanly in front of the sphere)
  fx.shape(orbRings, {
    name: 'rings',
    at: OPEN,
    size: (u) => ringQuad * (1 + 0.035 * pulseAmp * beat(u)),
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.95 : 0.3,
    p: { ...ringParams, speed: ringSpeed, beat: beatVal, half: 1 },
    close: { size: shutRings },
  });

  // 6. Charged motes drifting and orbiting gently around the orb (max life 1.0 divides PERIOD = 2)
  if (fx.p.motes > 0) {
    const orbitOmega = calm ? 0 : (TAU * (ringSpeed === 0 ? 1 : ringSpeed)) / PERIOD;
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: fx.p.motes * fx.intensity,
      life: [0.5, 1.0],
      from: { shape: 'ring', r: R * 1.2 },
      speed: [0.15, 0.55],
      drag: 1.8,
      gravity: -0.95,
      orbit: calm ? 0 : [orbitOmega * 0.7, orbitOmega * 1.25],
      wobble: calm ? undefined : { amp: 0.06, freq: 1.5 },
      size: [0.05, 0.09],
      sizeOver: keys([0, 0.15], [0.16, 1], [0.76, 0.75], [1, 0]),
      alphaOver: fade(0.08, 0.25),
      color: ['accent', 'core', 'primary'],
      glow: 0.95,
      close: shutMotes,
    });
  }

  // 7. Dynamic light pulsing once a second to illuminate the orb's surroundings
  fx.light({
    name: 'light',
    color: 'primary',
    intensity: (u) => 1.0 + 0.5 * Math.min(1.8, pulseAmp) * beat(u),
    radius: R * 4.5 + 1.0,
    close: { alpha: keys([0, 1], [0.16, 1.25], [0.82, 0]) },
  });

  // 8. Closing implosion motes drawn cleanly into the collapsing core before release ends
  if (fx.p.motes > 0) {
    fx.sprites({
      name: 'motes',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(4, Math.round(fx.p.motes * 0.6)) * k,
      emit: 0.1,
      life: [0.22, 0.3],
      from: { shape: 'ring', r: ringR * 0.95 },
      speed: 0,
      pull: { to: [0, 0], over: (u) => u * u },
      size: [0.05, 0.085],
      sizeOver: keys([0, 0.7], [0.2, 1], [0.75, 0.7], [1, 0]),
      alphaOver: 1,
      color: ['accent', 'core', 'primary'],
      glow: 1,
    });
  }

  // Soft resonant hum while active, crisp pop as it collapses shut.
  fx.sound('shield', { loop: true, volume: 0.55, pitch: 1.08 });
  fx.sound('pop', { when: 'stop', volume: 0.5, pitch: 1.15 });
}

export default defineEffect({
  id: 'energy.orb',
  title: 'Energy orb',
  category: 'energy',
  kind: 'glow',
  objects: [],
  use: 'A floating power core, magic orb or charged object hovering in place: place it at the orb centre and stop it when collected or spent.',
  find: {
    en: ['energy orb', 'power core', 'magic orb', 'floating orb', 'plasma sphere', 'charged orb', 'energy ball', 'mana orb'],
    zh: ['能量球', '能量核心', '魔法球', '浮空光球', '充能球', '魔力球'],
  },
  events: [],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  extent: 1.8,
  // Single-parameter max reach is ~3.3 (at radius 1.45); combined max (radius 1.45, ringRadius 2.15) reaches ~4.3.
  extentMax: 4.3,
  elemental: true,
  params: {
    radius: { default: 0.72, min: 0.35, max: 1.45, about: 'Radius of the glowing energy sphere in units; rings and aura scale with it.' },
    rings: { default: 3, min: 1, max: 4, about: 'Number of tilted thin energy rings orbiting the sphere; rounded to a whole number.' },
    arcRate: { default: 4, min: 1, max: 10, about: 'How rapidly small energy arcs crawl across the sphere per 2 s loop; rounded to a whole number.' },
    ringRadius: { default: 1.68, min: 1.22, max: 2.15, about: 'Orbit radius of the tilted rings as a multiple of the sphere radius.' },
    ringSpeed: { default: 1, min: -3, max: 3, about: 'Whole orbits the ring glints complete per 2 s loop; negative reverses direction, 0 holds still.' },
    pulse: { default: 1.0, min: 0.2, max: 2.4, about: 'Strength of the once-a-second swell and brightness beat.' },
    shell: { default: 1.0, min: 0.4, max: 2.2, about: 'Thickness multiplier for the flickering outer shell and orbital rings.' },
    motes: { default: 10, min: 0, max: 28, about: 'Charged energy motes drifting around the orb per second; 0 for none.' },
  },
  variants: {
    reactor: {
      about: 'An amber power core: a thick flickering shell, four wide fast-orbiting rings and a deep steady pulse.',
      colors: ['#ff9c2a', '#b33800', '#fff0a6'],
      params: { rings: 4, ringRadius: 1.9, ringSpeed: 2, shell: 1.6, pulse: 1.6, arcRate: 7 },
    },
    arcane: {
      about: 'A mystical violet magic orb: two tight reverse-orbiting rings, golden surface arcs and diamond motes.',
      colors: ['#9b5cff', '#3d108c', '#e6d4ff'],
      shapes: { mote: 'diamond' },
      params: { rings: 2, ringRadius: 1.35, ringSpeed: -1, motes: 18, arcRate: 3 },
      parts: { arcs: { colors: '#ffe47a' } },
    },
    unstable: {
      about: 'An overcharged crimson core: heavy crackling arcs crawling rapidly over a strongly pulsing sphere with no rings.',
      colors: ['#ff3855', '#8c0020', '#ffd6dc'],
      params: { arcRate: 10, pulse: 2.2, shell: 1.4, motes: 22 },
      parts: { rings: { off: true } },
    },
    calm: {
      about: 'A tranquil emerald power sphere: one wide slow ring, gentle breathing and no crackling arcs or motes.',
      colors: ['#32e89c', '#0b6b52', '#d2ffec'],
      params: { rings: 1, ringRadius: 1.75, pulse: 0.4, motes: 0 },
      parts: { arcs: { off: true } },
    },
    stationRibbon: {
      about: 'A bright glint travels along a tilted cyan plasma ribbon around a compact station power core.',
      colors: ['#258cff', '#5221d0', '#12ebfc'],
      params: { rings: 1, ringRadius: 2.1, ringSpeed: 1, shell: 2.2, pulse: 0.65, motes: 0 },
      parts: { core: { size: 0.38 }, arcs: { off: true }, glow: { off: true } },
    },
    mini: {
      about: 'A compact floating power core: half the size with two tight thin rings and a few orbiting motes.',
      params: { radius: 0.42, rings: 2, ringRadius: 1.45, shell: 0.75, motes: 6, arcRate: 3 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
