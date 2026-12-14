import { bump, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { sandPit, sandRipple } from '../../shapes/quicksand.ts';

type Params = 'radius' | 'spin' | 'ripples' | 'dip' | 'grains' | 'hops' | 'haze' | 'grainSize';

/** Three seconds: a whole number of drawings in both stepped themes (45 at 15 fps toon, 36 at 12 fps pixel). */
const PERIOD = 3;
/** Seconds the churning takes to settle flat after stop(). */
const RELEASE = 0.7;
/** Pit disc radius inside its quad, leaving room for the organic sandy rim wobble without quad-edge clipping. */
const DISC = 0.82;
const UP = Math.PI / 2;

/**
 * How the pit patch settles shut over the release (0 at stop, 1 at the end): it holds full width briefly while its
 * ripples and centre dip flatten out, then contracts smoothly to nothing well before the release ends so flat themes
 * stay solid without a grey ghost or checkerboard.
 */
function settleSize(e: number): number {
  if (e < 0.25) return 1;
  if (e >= 0.86) return 0;
  return 1 - ease.in((e - 0.25) / 0.61);
}

/** Shared builder for normal and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const { radius: R, dip, grains, hops, haze, grainSize } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const quad = R / DISC;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  // Whole turns per 3 s period so the spiral, ridges and noise texture close seamlessly with zero jump.
  const spin = calm ? 0 : Math.round(fx.p.spin);
  const ripples = Math.max(1, Math.round(fx.p.ripples));
  const omega = (TAU * spin) / PERIOD;
  const pitPhase = fx.rand.next();
  const ripplePhaseA = fx.rand.next();
  const ripplePhaseB = (ripplePhaseA + 0.37) % 1;
  const settleFade = keys([0, 1], [0.32, 0]);

  // ---- Part 1: the churning quicksand pit patch on the floor (space: 'ground')
  fx.shape(sandPit, {
    name: 'pit',
    space: 'ground',
    size: quad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.14 : 0,
    p: {
      radius: DISC,
      ripples,
      spin,
      dip,
      rippleAmp: calm ? 0.55 : 1,
      phase: pitPhase,
    },
    close: {
      size: settleSize,
      p: {
        rippleAmp: keys([0, 1], [0.45, 0]),
        dip: keys([0, 1], [0.55, 0]),
      },
    },
  });

  // ---- Part 2: slow inward-sinking surface ripple ridges across the floor (two staggered 1.5 s cycles divide 3 s)
  const rippleW = (flat ? 0.044 * Math.sqrt(chunk) : 0.052) * (0.85 + 0.045 * ripples);
  const rippleSpecs = [
    { at: 0, phase: ripplePhaseA },
    { at: 0.75, phase: ripplePhaseB },
  ] as const;
  for (const rs of rippleSpecs) {
    fx.shape(sandRipple, {
      name: 'ripples',
      space: 'ground',
      at: rs.at,
      dur: PERIOD / 2,
      size: quad,
      color: 'accent',
      color2: 'primary',
      alpha: flat ? 1 : 0.62,
      glow: soft ? 0.2 : 0,
      p: {
        radius: calm ? ramp(0.68, 0.28, ease.inOut) : ramp(0.71, 0.14, ease.inOut),
        width: (u) => rippleW * bump(0.35)(u),
        phase: rs.phase,
      },
      close: {
        size: settleFade,
        alpha: keys([0, 1], [0.32, 1], [0.36, 0]),
        p: { width: settleFade },
      },
    });
  }

  // ---- Part 3: coarse sand grains drifting inward in a lazy spiral across the floor (max life 1.5 s divides 3 s)
  if (grains > 0) {
    fx.sprites({
      name: 'grains',
      space: 'ground',
      sprite: 'shard',
      rate: grains * fx.intensity,
      life: [1.0, PERIOD / 2],
      from: { shape: 'ring', r: R * 0.88 },
      speed: 0,
      orbit: calm ? 0 : [omega * 0.85, omega * 1.35],
      pull: { to: [0, 0], over: (u) => u ** 1.35 },
      size: [0.05 * grainSize, 0.086 * grainSize],
      sizeOver: keys([0, 0.28], [0.15, 1], [0.8, 0.85], [1, 0]),
      aspect: flat ? 1 : [1.15, 1.55],
      rot: [0, TAU],
      spin: calm ? 0 : [-1.8, 1.8],
      color: ['accent', 'primary', 'secondary'],
      alpha: flat ? 1 : 0.94,
      alphaOver: flat ? 1 : fade(0.1, 0.25),
      glow: soft ? 0.24 : 0,
      close: { size: settleFade },
    });
  }

  // ---- Part 4: small grains hopping and sliding off the churning sand under real gravity (max life 0.5 s divides 3 s)
  if (hops > 0) {
    fx.sprites({
      name: 'hops',
      sprite: 'mote',
      rate: hops * fx.intensity,
      life: [0.28, PERIOD / 6],
      // Flattened band across the surface so hopping grains stay on the pit even in a squashed side view.
      from: { shape: 'box', w: R * 1.35, h: R * 0.34, at: [0, 0.08] },
      dir: UP,
      spread: 1.25,
      speed: calm ? [0.45, 0.78] : [0.85, 1.45],
      gravity: 4.8,
      drag: 0.5,
      size: [0.044 * grainSize, 0.074 * grainSize],
      sizeOver: keys([0, 0.35], [0.15, 1], [0.72, 0.8], [1, 0]),
      color: ['accent', 'primary'],
      alpha: flat ? 1 : 0.94,
      alphaOver: flat ? 1 : fade(0.08, 0.28),
      glow: soft ? 0.3 : 0,
      close: { size: keys([0, 1], [0.3, 0]) },
    });
  }

  // ---- Part 5: dry dusty haze hanging just above the pit (soft mist in neon, crisp shrinking dust puffs in flat themes)
  if (haze > 0) {
    fx.sprites({
      name: 'haze',
      sprite: 'puff',
      rate: haze * fx.intensity,
      life: [1.0, PERIOD / 2],
      from: { shape: 'box', w: R * 1.38, h: R * 0.26, at: [0, 0.18 * R] },
      dir: UP,
      spread: 0.6,
      speed: calm ? [0.08, 0.18] : [0.16, 0.36],
      gravity: -0.18,
      drag: 1.05,
      wobble: calm ? undefined : { amp: 0.12, freq: 0.65 },
      size: flat ? [0.075, 0.13] : [0.26, 0.44],
      sizeOver: flat ? keys([0, 0.15], [0.22, 1], [0.7, 0.85], [1, 0]) : keys([0, 0.45], [0.35, 1], [1, 1.18]),
      rot: [0, TAU],
      spin: calm ? 0 : [-0.45, 0.45],
      color: ['primary', 'secondary'],
      alpha: flat ? 1 : 0.42,
      alphaOver: flat ? 1 : fade(0.22, 0.45),
      glow: soft ? 0.22 : 0,
      close: { size: keys([0, 1], [0.35, 0]) },
    });

    // A brief quiet settling puff of dry dust as the pit flattens shut on stop.
    fx.sprites({
      name: 'haze',
      when: 'stop',
      sprite: 'puff',
      count: Math.max(3, Math.round(haze * 0.45 * k)),
      emit: 0.08,
      life: [0.22, 0.36],
      from: { shape: 'disc', r: R * 0.55, at: [0, 0.08] },
      dir: UP,
      spread: 1.4,
      speed: [0.22, 0.55],
      gravity: 0.3,
      drag: 1.8,
      size: flat ? [0.068, 0.11] : [0.2, 0.32],
      sizeOver: keys([0, 0.6], [0.25, 1], [1, 0]),
      color: ['primary', 'secondary'],
      alpha: flat ? 1 : 0.34,
      alphaOver: flat ? 1 : fade(0.08, 0.5),
      glow: soft ? 0.18 : 0,
    });
  }

  // ---- Sound: low gritty shifting sand loop, and a soft settling sigh when stopped
  fx.sound('rain', { loop: true, volume: 0.28, pitch: 0.55 });
  fx.sound('whoosh', { when: 'stop', volume: 0.3, pitch: 0.55 });
}

export default defineEffect({
  id: 'earth.quicksand',
  title: 'Quicksand',
  category: 'earth',
  use: 'A pit of sinking sand churns slowly on the floor, pulling grains inward under a dusty haze; place it on the ground hazard and stop it to let the sand settle flat.',
  find: {
    en: ['quicksand', 'sinking sand', 'sand pit', 'earth hazard', 'slow trap', 'sinkhole', 'mud pit', 'bog', 'desert trap'],
    zh: ['流沙', '沙坑', '沉陷', '泥潭', '减速陷阱', '流沙陷阱'],
  },
  events: ['debuff.slow'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  extent: 1.9,
  extentMax: 3.5,
  elemental: true,
  params: {
    radius: { default: 1.35, min: 0.6, max: 2.6, about: 'Radius of the quicksand pit on the floor, in units.' },
    spin: {
      default: 1, min: -3, max: 3,
      about: 'Lazy turns the churning sand makes per 3 s loop; negative turns the other way, 0 sinks straight in. Rounded to a whole number so the loop has no jump.',
    },
    ripples: { default: 4, min: 1, max: 8, about: 'Number of concentric sand ridges slumping inward across the pit; rounded to a whole number.' },
    dip: { default: 0.65, min: 0.15, max: 1, about: 'Depth of the shadowed sinking hollow at the centre of the pit.' },
    grains: { default: 22, min: 0, max: 60, about: 'Sand grains spiralling inward across the surface per second; 0 for none.' },
    hops: { default: 14, min: 0, max: 40, about: 'Small sand grains hopping and sliding off the churning surface per second; 0 for none.' },
    haze: { default: 8, min: 0, max: 24, about: 'Dusty puffs hanging and drifting just above the pit per second; 0 for none.' },
    grainSize: { default: 1, min: 0.55, max: 1.8, about: 'Size of the spiralling and hopping sand grains.' },
  },
  variants: {
    desert: {
      about: 'Dry golden desert dunes: warm ochre sand with brisk hopping grains and a wide dusty haze.',
      colors: ['#e3b55a', '#9c6621', '#ffe49e'],
      params: { hops: 26, haze: 16, ripples: 5 },
    },
    mud: {
      about: 'Thick swamp bog: dark earthy mire with slow, heavy ripples, a deep centre dip and no dry dust haze.',
      colors: ['#6b5438', '#332414', '#9e845c'],
      params: { dip: 1, ripples: 3, hops: 4, haze: 0 },
      speed: 0.65,
    },
    tar: {
      about: 'Sticky tar pit: deep violet-black pitch churning slowly with heavy ridges and coarse bubbles.',
      colors: ['#564170', '#211433', '#9d80c4'],
      params: { dip: 1, ripples: 2, grains: 10, hops: 8, haze: 4, grainSize: 1.5 },
      speed: 0.6,
    },
    ash: {
      about: 'Volcanic ash sinkhole: pale grey cinders collapsing rapidly inward under a thick cloud of dust.',
      colors: ['#9ea3ab', '#4c515c', '#e6e9f0'],
      params: { spin: 2, grains: 42, haze: 20, ripples: 6 },
    },
    sinkhole: {
      about: 'A wide collapsing sinkhole: broad pit pulling sand inward quickly in the opposite direction.',
      params: { radius: 2.2, spin: -2, dip: 0.95, grains: 48, hops: 28, ripples: 7 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
