import { defineEffect, ease, fade, fall, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { burst, ring } from '../../shapes/basic.ts';
import { iceSplinter } from '../../shapes/ice-splinter.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'count' | 'radius' | 'splinterSize' | 'spin' | 'tumble' | 'tilt' | 'arcWidth' | 'chips';

// Two seconds: exact whole frames in both toon (30 at 15 fps) and pixel (24 at 12 fps), so loops never stutter.
const PERIOD = 2;
// Initial crystallization scale-in for the orbiting splinters.
const OPEN = 0.20;
// Seconds the shatter release takes after stop().
const RELEASE = 0.46;

interface SplinterPlan {
  baseAng: number;
  rMul: number;
  yBias: number;
  bobAmp: number;
  sizeMul: number;
  flip: number;
  baseRot: number;
  roll0: number;
  glintPhase: number;
  accentTier: boolean;
}

/** Shared builder for normal and reduced-motion plays; calm holds the whirl and tumble steady. */
function make(fx: Fx<Params>, calm: boolean): void {
  const N = Math.max(4, Math.min(9, Math.round(fx.p.count)));
  const R = fx.p.radius;
  const baseSize = fx.p.splinterSize;
  const spinTurns = calm ? 0 : Math.round(fx.p.spin);
  const tumbleTurns = calm ? 0 : Math.round(fx.p.tumble);
  const spinSign = spinTurns === 0 ? 1 : Math.sign(spinTurns);
  const tilt = fx.p.tilt;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;

  const phase = fx.rand.angle();

  // Build deterministic splinter plans, putting the largest outer splinter first so picture swaps anchor cleanly.
  const splinters: SplinterPlan[] = [];
  for (let i = 0; i < N; i += 1) {
    const accentTier = i % 2 === 1;
    const baseAng = phase + (i / N) * TAU + (i === 0 ? 0 : fx.rand.range(-0.14, 0.14));
    const rMul = i === 0 ? 1.08 : accentTier ? fx.rand.range(0.74, 0.88) : fx.rand.range(0.96, 1.12);
    const sizeMul = i === 0 ? 1.22 : accentTier ? fx.rand.range(0.76, 0.96) : fx.rand.range(0.94, 1.16);
    const yBias = (accentTier ? -1 : 1) * R * 0.10 * Math.sin(i * 1.9 + phase);
    const bobAmp = calm ? 0 : R * 0.065 * (0.55 + 0.45 * tilt);
    splinters.push({
      baseAng,
      rMul,
      yBias,
      bobAmp,
      sizeMul,
      flip: i % 2 === 0 ? 1 : -1,
      baseRot: fx.rand.angle(),
      roll0: fx.rand.angle(),
      glintPhase: i * 0.29 + fx.rand.next(),
      accentTier,
    });
  }

  // Closing curves over RELEASE: swell slightly, then snap cleanly to zero so flat themes show zero ghosts.
  const closeSplinter = keys([0, 1], [0.14, 1.16], [0.36, 0]);
  const closeArc = keys([0, 1], [0.12, 1.12], [0.30, 0]);
  const closeArcAlpha = keys([0, 1], [0.30, 1], [0.32, 0]);
  const closeRingSize = keys([0, 1], [0.12, 0]);
  const closeParticle = { size: keys([0, 1], [0.24, 0]) };

  // ---- 1. Opening crystallization flash (plays once at start).
  fx.shape(burst, {
    name: 'flash',
    loop: false,
    dur: 0.22,
    size: (u) => R * 0.72 * k * keys([0, 0.38], [0.24, 1], [0.68, 0.48], [1, 0])(u),
    rot: phase,
    color: 'accent',
    color2: 'core',
    glow: soft ? 0.95 : 0.35,
    alpha: 1,
    p: { radius: 0.88, spikes: Math.max(6, Math.min(10, N)), sharp: 2.6, inner: soft ? 0.16 : 0.22, jitter: 0.28 },
  });

  // ---- 2. Cold hub ring: tight recessed frost ring anchoring the centre with clean separation from the splinters.
  if (soft) {
    fx.shape(ring, {
      name: 'ring',
      size: [R * 0.72, R * 0.72 * tilt],
      color: 'accent',
      color2: 'secondary',
      glow: 0.85,
      alpha: 0.72,
      p: { radius: 0.74, width: 0.062, bloom: 0.85 },
      close: { size: closeRingSize, p: { width: keys([0, 1], [0.12, 0]) } },
    });
  } else {
    fx.shape(solidRing, {
      name: 'ring',
      size: [R * 0.60, R * 0.60 * tilt],
      color: 'accent',
      color2: 'secondary',
      glow: 0,
      alpha: 1,
      p: { radius: 0.86, width: 0.072 },
      close: { size: closeRingSize, p: { width: keys([0, 1], [0.12, 0]) } },
    });
  }

  // ---- 3. Whirling frost wind arcs: curved ice-wake ribbons tracing the spinning path.
  if (fx.p.arcWidth > 0) {
    const arcCount = 2;
    const arcSpin = calm ? 0 : spinTurns === 0 ? 1 : spinTurns;
    const arcMul = flat ? 0.74 : 1;
    for (let i = 0; i < arcCount; i += 1) {
      const arcR = R * (0.86 + i * 0.22);
      const arcSpan = 1.95 + i * 0.25;
      const arcPhase = phase + (i / arcCount) * TAU;
      const arcTilt = tilt * (0.95 + i * 0.05);
      const yOff = (i === 0 ? -1 : 1) * R * 0.06;
      fx.ribbon({
        name: 'arcs',
        path: (s: number, u: number): Vec2 => {
          const theta = arcPhase + arcSpin * TAU * u + (s - 0.5) * arcSpan * spinSign;
          return [Math.cos(theta) * arcR, Math.sin(theta) * arcR * arcTilt + yOff];
        },
        width: fx.p.arcWidth * arcMul * k * (i === 1 ? 1 : 0.82),
        taper: (s: number) => Math.sin(s * Math.PI) ** 1.15,
        color: i === 1 ? ['accent', 'primary', 'secondary'] : ['secondary', 'primary', 'accent'],
        alpha: soft ? 0.74 : 1,
        glow: soft ? 0.85 : 0.25,
        segments: 22,
        close: { size: closeArc, alpha: closeArcAlpha },
      });
    }
  }

  // ---- 4. Spinning faceted ice splinters: jagged crystals orbiting the centre while tumbling rapidly.
  for (let i = 0; i < N; i += 1) {
    const sp = splinters[i];
    if (sp) {
      const halfLen = baseSize * sp.sizeMul * k;
      const rollTurns = calm ? 0 : spinSign * Math.max(1, Math.abs(tumbleTurns) || Math.abs(spinTurns) || 1);
      fx.shape(iceSplinter, {
        name: 'splinters',
        pos: (u: number): Vec2 => {
          const theta = sp.baseAng + spinTurns * TAU * u;
          const r = R * sp.rMul;
          const bob = sp.bobAmp * Math.sin(theta * 2 + sp.glintPhase * TAU);
          return [Math.cos(theta) * r, Math.sin(theta) * r * tilt + sp.yBias + bob];
        },
        size: halfLen,
        rot: (u: number): number => {
          const theta = sp.baseAng + spinTurns * TAU * u;
          if (tumbleTurns === 0) {
            const tx = -Math.sin(theta) * spinSign;
            const ty = Math.cos(theta) * tilt * spinSign;
            return Math.atan2(ty, tx);
          }
          return sp.baseRot + spinSign * tumbleTurns * TAU * u;
        },
        color: sp.accentTier ? 'accent' : 'primary',
        color2: 'core',
        color3: 'secondary',
        glow: soft ? 0.88 : 0.25,
        alpha: 1,
        p: {
          len: 0.86,
          width: soft ? 0.33 : 0.36,
          flip: sp.flip,
          roll: (u: number) => sp.roll0 + rollTurns * TAU * u,
          glint: (u: number) => Math.sin((u * 2 + sp.glintPhase) * TAU) * 1.05,
          opening: OPEN,
          bloom: 0.9,
        },
        close: { size: closeSplinter },
      });
    }
  }

  // ---- 5. Shedding ice chips: fine jagged chips flinging off the spinning orbit with real gravity.
  if (fx.p.chips > 0) {
    fx.sprites({
      name: 'chips',
      sprite: 'shard',
      rate: fx.p.chips * fx.intensity,
      life: [0.30, 0.50],
      from: { shape: 'box', w: R * 1.75, h: R * tilt * 1.5 },
      speed: calm ? [0.22, 0.55] : [0.55, 1.3],
      orbit: calm ? 0 : [spinSign * 1.6, spinSign * 3.0],
      gravity: 2.4,
      drag: 2.5,
      size: [0.06, 0.115],
      aspect: [1.5, 2.6],
      rot: [0, TAU],
      spin: calm ? 0 : [-10, 10],
      sizeOver: flat ? keys([0, 0.5], [0.16, 1], [0.72, 0.78], [1, 0]) : keys([0, 0.35], [0.18, 1], [0.75, 0.68], [1, 0]),
      alphaOver: flat ? undefined : fade(0.08, 0.32),
      color: ['accent', 'primary', 'secondary'],
      glow: 0.85,
      close: closeParticle,
    });

    // Shatter burst of chips when stop() is called.
    fx.sprites({
      name: 'chips',
      when: 'stop',
      at: 0.06,
      sprite: 'shard',
      count: Math.max(8, Math.round(N * 2.2)) * fx.intensity,
      life: [0.12, 0.21],
      from: { shape: 'box', w: R * 1.6, h: R * tilt * 1.4 },
      speed: calm ? [0.8, 1.5] : [1.4, 2.7],
      drag: 4.5,
      gravity: 4.0,
      size: [0.065, 0.12],
      aspect: [1.5, 2.7],
      rot: [0, TAU],
      spin: calm ? 0 : [-11, 11],
      sizeOver: flat ? keys([0, 1], [0.58, 0.75], [1, 0]) : fall(0.25),
      alphaOver: flat ? undefined : fall(0.35),
      color: ['core', 'accent', 'primary', 'secondary'],
      glow: 0.9,
    });
  }

  // ---- 6. Frost motes and crystal glints: cold sinking mist specks and crisp sparkles around the orbit.
  fx.sprites({
    name: 'frost',
    sprite: 'mote',
    rate: (6 + N * 0.8) * fx.intensity,
    life: [0.45, 1.0],
    from: { shape: 'box', w: R * 1.8, h: R * tilt * 1.55 },
    speed: [0.14, 0.42],
    gravity: 1.35,
    drag: 1.7,
    size: [0.055, 0.095],
    sizeOver: flat ? keys([0, 0.45], [0.18, 1], [0.74, 0.72], [1, 0]) : keys([0, 0.25], [0.20, 1], [1, 0.22]),
    alphaOver: flat ? undefined : fade(0.12, 0.35),
    color: ['core', 'accent', 'primary'],
    glow: 1,
    close: closeParticle,
  });
  fx.sprites({
    name: 'frost',
    sprite: 'flare',
    rate: (3 + N * 0.4) * fx.intensity,
    life: [0.25, 0.50],
    from: { shape: 'box', w: R * 1.7, h: R * tilt * 1.45 },
    speed: [0.05, 0.22],
    gravity: 0.6,
    drag: 2.5,
    size: [0.075, 0.135],
    sizeOver: keys([0, 0.22], [0.28, 1], [0.76, 0.58], [1, 0]),
    alphaOver: flat ? undefined : fade(0.1, 0.35),
    color: ['core', 'accent'],
    glow: 1,
    close: closeParticle,
  });

  // ---- 7. Stop shatter flash (when: 'stop'): crisp icy starburst and expanding frost ring as splinters break.
  if (soft) {
    fx.shape(burst, {
      name: 'flash',
      when: 'stop',
      at: 0.06,
      dur: 0.17,
      size: (u) => R * 0.78 * k * keys([0, 0.30], [0.22, 1], [0.68, 0.45], [1, 0])(u),
      rot: phase + 0.4,
      color: 'accent',
      color2: 'core',
      glow: 1,
      alpha: keys([0, 0.95], [0.3, 0.9], [1, 0]),
      p: { radius: 0.88, spikes: Math.max(6, Math.min(10, N)), sharp: 2.4, inner: 0.16, jitter: 0.25 },
    });
    fx.shape(ring, {
      name: 'flash',
      when: 'stop',
      at: 0.06,
      dur: 0.17,
      size: [R * 1.12 * k, R * 1.12 * tilt * k],
      color: 'primary',
      color2: 'core',
      glow: 1,
      alpha: keys([0, 1], [0.28, 0.88], [1, 0]),
      p: { radius: ramp(0.24, 0.90, ease.outCubic), width: ramp(0.16, 0.04, ease.out), bloom: 0.8 },
    });
  } else {
    fx.shape(burst, {
      name: 'flash',
      when: 'stop',
      at: 0.06,
      dur: 0.17,
      size: (u) => R * 0.72 * k * keys([0, 0.32], [0.24, 1], [0.68, 0.60], [1, 0])(u),
      rot: phase + 0.4,
      color: 'accent',
      color2: 'core',
      glow: 0.3,
      p: { radius: 0.86, spikes: Math.max(6, Math.min(10, N)), sharp: 2.2, inner: 0.22, jitter: 0.22 },
    });
    fx.shape(solidRing, {
      name: 'flash',
      when: 'stop',
      at: 0.06,
      dur: 0.17,
      size: [R * 1.06 * k, R * 1.06 * tilt * k],
      color: 'primary',
      color2: 'core',
      glow: 0,
      p: { radius: ramp(0.26, 0.88, ease.outCubic), width: ramp(0.14, 0) },
    });
  }

  // ---- 8. Lighting.
  fx.light({
    name: 'light',
    loop: false,
    dur: 0.26,
    color: 'accent',
    intensity: ramp(1.4, 0, ease.out),
    radius: R * 3.0,
  });
  const breathe = pulse(1);
  fx.light({
    name: 'light',
    color: 'primary',
    intensity: (u) => 0.72 + 0.22 * breathe(u),
    radius: R * 2.8,
    close: { alpha: keys([0, 1], [0.26, 0]) },
  });
  fx.light({
    name: 'light',
    when: 'stop',
    at: 0.06,
    dur: 0.22,
    color: 'accent',
    intensity: keys([0, 0], [0.2, 2.0], [1, 0]),
    radius: R * 3.2,
  });

  // ---- Sound & camera feel.
  fx.sound('sparkle', { volume: 0.55, pitch: 1.4 });
  fx.sound('whoosh', { loop: true, volume: 0.36, pitch: 1.25 });
  fx.sound('hit', { when: 'stop', at: 0.06, volume: 0.65, pitch: 1.45 });
  fx.sound('sparkle', { when: 'stop', at: 0.08, volume: 0.5, pitch: 1.6 });
  if (!calm) {
    fx.feel({ zoom: 0.01 });
    fx.feel({ when: 'stop', at: 0.06, shake: 0.09, zoom: 0.02 });
  }
}

export default defineEffect({
  id: 'ice.spinning-splinters',
  title: 'Spinning ice splinters',
  category: 'ice',
  use: 'Jagged faceted ice splinters spin and tumble in a frosty whirl around a character or target; play it on the target and stop it to shatter the splinters outward.',
  find: {
    en: [
      'blue ice splinters spinning',
      'spinning ice splinters',
      'whirling ice shards',
      'orbiting ice crystals',
      'ice splinter whirl',
      'frost shard orbit',
      'ice barrier spin',
      'frozen crystal ring',
    ],
    zh: ['旋转冰刺', '蓝冰碎片旋转', '旋转冰晶', '寒冰碎片环绕', '冰晶旋涡', '冰棱旋转'],
  },
  events: ['shield.on', 'debuff.freeze', 'buff.defense'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 2.3,
  extentMax: 3.6,
  elemental: true,
  kind: 'orbit',
  objects: [],
  params: {
    count: { default: 8, min: 4, max: 9, about: 'Number of faceted ice splinters spinning around the centre; rounded to a whole number.' },
    radius: { default: 1.15, min: 0.65, max: 2.0, about: 'Orbit radius of the spinning ice splinters in units.' },
    splinterSize: { default: 0.48, min: 0.28, max: 0.70, about: 'Half-length of each jagged ice splinter in units.' },
    spin: {
      default: 2, min: -4, max: 4,
      about: 'Full orbit turns per 2 s period; negative reverses direction, 0 holds the ring in place while splinters still tumble. Rounded to a whole number.',
    },
    tumble: {
      default: 3, min: 0, max: 6,
      about: 'Full self-spins each ice splinter makes per 2 s period; 0 keeps splinters aligned tangentially along the orbit. Rounded to a whole number.',
    },
    tilt: { default: 0.54, min: 0.25, max: 0.95, about: 'Perspective flatness of the orbit: 0.25 is a sharp edge-on ring, 0.95 is nearly a flat face-on pinwheel.' },
    arcWidth: { default: 0.13, min: 0, max: 0.28, about: 'Width of the frosty wind arcs trailing the orbit in units; 0 for none.' },
    chips: { default: 16, min: 0, max: 36, about: 'Tumbling micro ice chips shed from the spinning splinters per second; 0 for none.' },
  },
  variants: {
    glacier: {
      about: 'Deep sapphire and electric-cyan ice splinters: nine oversized crystals whirling with bold frost arcs and dense chips.',
      colors: ['#24a8ff', '#0b3d91', '#9be7ff'],
      params: { count: 9, radius: 1.4, splinterSize: 0.60, spin: 2, tilt: 0.62, arcWidth: 0.20, chips: 26 },
    },
    pinwheel: {
      about: 'A fast face-on cyclone of nine bright cyan-blue ice splinters spinning rapidly in reverse.',
      colors: ['#00d4ff', '#155eef', '#d6f5ff'],
      params: { count: 9, radius: 1.25, splinterSize: 0.44, spin: -4, tumble: 5, tilt: 0.92, arcWidth: 0.22, chips: 30 },
    },
    frostbite: {
      about: 'A tight, slow pale-ice halo of six jagged splinters turning ominously with no wind arcs.',
      colors: ['#7dd3fc', '#1e3a8a', '#e0f2fe'],
      speed: 0.7,
      params: { count: 6, radius: 0.85, splinterSize: 0.54, spin: 1, tumble: 1, tilt: 0.34, arcWidth: 0, chips: 10 },
      parts: { arcs: { off: true } },
    },
    amethyst: {
      about: 'Razor-sharp violet crystal splinters orbiting steeply in reverse with bright cyan glints.',
      colors: ['#c084fc', '#4c1d95', '#38bdf8'],
      params: { count: 7, radius: 1.5, splinterSize: 0.56, spin: -2, tumble: 4, tilt: 0.48, arcWidth: 0.16, chips: 22 },
      pitch: 1.15,
    },
    mini: {
      about: 'A compact four-splinter ice ward hugging a small target with quiet audio and no shed chips.',
      params: { count: 4, radius: 0.72, splinterSize: 0.36, spin: 3, tumble: 3, tilt: 0.65, chips: 0 },
      parts: { chips: { off: true } },
      volume: 0.7,
      shake: 0.5,
    },
    rainbowParry: {
      about: 'A frozen parry ring flashing crisp ice-white while throwing spinning rainbow crystal splinters and prismatic shards.',
      colors: ['#ff2e93', '#00e5ff', '#ffe600', '#ffffff'],
      speed: 1.25,
      intensity: 1.15,
      glow: 1.3,
      params: { count: 9, radius: 1.2, splinterSize: 0.54, spin: 3, tumble: 4, tilt: 0.82, arcWidth: 0.16, chips: 32 },
      parts: {
        flash: { colors: ['#ffffff', '#38bdf8', '#e0f7ff', '#ffffff'], size: 1.45, glow: 1.65, brightness: 1.3, speed: 0.7 },
        ring: { colors: ['#7dd3fc', '#0ea5e9', '#e0f7ff', '#ffffff'], size: 1.12, glow: 1.65, brightness: 1.35 },
        arcs: { colors: ['#38bdf8', '#a855f7', '#4ade80', '#ffffff'], glow: 1.35 },
        chips: { colors: ['#4ade80', '#f97316', '#f43f5e', '#ffffff'], size: 1.55, glow: 1.5, brightness: 1.2 },
        frost: { colors: ['#a855f7', '#38bdf8', '#fde047', '#ffffff'], size: 1.45, glow: 1.5 },
      },
    },
    undertowBlades: {
      about: 'Six silver blades spin around the eye of a turquoise underwater vortex.',
      colors: ['#00bba9', '#034473', '#56f5da', '#ddffff'],
      params: { count: 6, radius: 1.22, splinterSize: 0.63, spin: 2, tumble: 0, tilt: 0.8, arcWidth: 0.28, chips: 0 },
      parts: {
        splinters: { colors: ['#bce4f5', '#295171', '#e1faff', '#ffffff'], glow: 0.6 },
        arcs: { speed: 1.5, size: 2.4, brightness: 1.25 },
        ring: { size: 0.62, brightness: 1.5 },
        frost: { size: 1.35 },
        flash: { off: true },
      },
    },
    frostFlash: {
      about: 'A bright icy-white starburst flash throwing dense tumbling frost shards and sparkling flares outward.',
      colors: ['#e0f7ff', '#0ea5e9', '#ffffff', '#ffffff'],
      speed: 1.15,
      intensity: 1.25,
      glow: 1.75,
      brightness: 1.25,
      params: { count: 9, radius: 1.18, splinterSize: 0.56, spin: 3, tumble: 5, tilt: 0.9, arcWidth: 0, chips: 36 },
      parts: {
        arcs: { off: true },
        ring: { off: true },
        flash: { colors: ['#ffffff', '#e0f7ff', '#ffffff', '#ffffff'], size: 1.45, glow: 2, brightness: 1.6, speed: 0.65 },
        chips: { colors: ['#ffffff', '#bae6fd', '#38bdf8', '#ffffff'], size: 1.55, glow: 1.6, brightness: 1.3 },
        frost: { colors: ['#ffffff', '#e0f7ff', '#ffffff', '#ffffff'], size: 2.2, glow: 2, brightness: 1.6 },
        light: { colors: ['#ffffff', '#e0f7ff', '#ffffff', '#ffffff'], size: 1.4, glow: 2, brightness: 1.5 },
      },
    },
    underIce: {
      about: 'Two turquoise bands of light turn beneath a rim of clear ice facets.',
      colors: ['#0affd6', '#009ad7', '#defffa', '#ffffff'],
      speed: 0.65,
      scale: 1.35,
      params: { count: 9, radius: 0.92, splinterSize: 0.68, spin: 0, tumble: 0, tilt: 0.72, arcWidth: 0.28, chips: 0 },
      parts: {
        splinters: { colors: ['#a7d9f4', '#39689a', '#d2edff', '#f6ffff'], glow: 0.18 },
        arcs: { size: 2.6, glow: 1.55, brightness: 1.2 },
        frost: { off: true },
        flash: { off: true },
        ring: { off: true },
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
