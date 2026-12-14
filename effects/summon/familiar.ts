import { clamp01, defineEffect, ease, fade, fall, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { familiarOrb } from '../../shapes/familiar.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'size' | 'bobHeight' | 'glow' | 'offset' | 'height' | 'tail' | 'motes' | 'pulse';

const PERIOD = 2;
const OPEN = 0.52;
const RELEASE = 0.54;
const ROOM = 1.2;

/** Both normal and reduced-motion versions share one builder. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const orbS = fx.p.size * k;
  const bob = fx.p.bobHeight * (calm ? 0.22 : 1);
  const sway = Math.min(0.24, 0.12 + bob * 0.3) * (calm ? 0.25 : 1);
  const perchX = fx.p.offset;
  const perchY = fx.p.height;
  const glowAmt = fx.p.glow;
  const pulseAmt = fx.p.pulse;
  const spinDir = fx.rand.sign();
  const phase = fx.rand.next() * TAU;

  // Motion of the familiar itself:
  // 1) Over OPEN seconds, spirals up tightly from the owner's hand (0, 0) to the shoulder perch [perchX, perchY].
  // 2) Afterwards, hovers in a gentle, seamless figure-8 bob beside the shoulder (period 2 s).
  // Moving the effect via fx.motion means fx.trail and world:true motes automatically lag smoothly when the game moves it.
  fx.motion((age) => {
    if (age < OPEN) {
      const u = clamp01(age / OPEN);
      const lift = ease.outCubic(u);
      const spiralR = (calm ? 0.08 : 0.34) * Math.sin(Math.PI * u);
      const ang = spinDir * u * TAU * 1.5 + phase;
      return [
        perchX * lift + Math.cos(ang) * spiralR,
        perchY * lift + Math.sin(ang) * spiralR * 0.65,
      ];
    }
    const theta = ((age - OPEN) / PERIOD) * TAU;
    return [
      perchX + sway * Math.sin(theta),
      perchY + bob * Math.sin(theta * 2),
    ];
  });

  // Gentle 2 s heartbeat/pulse curve: peaks smoothly near the start of each 2 s cycle.
  const gentleBeat = (u: number): number => {
    if (u > 0.48) return 0;
    return Math.sin((u / 0.48) * Math.PI) ** 1.6;
  };

  // Orb quad half-size: body radius inside quad is 0.38, so at size=1 the orb is ~0.38 units across (0.19 radius),
  // leaving generous room inside the quad for its soft halo and breathing swell without border clipping.
  const orbQuad = 0.52 * orbS * (flat ? Math.sqrt(chunk) : 1);
  // Standing layers hand off cleanly to the `when: 'stop'` spiral-down orb right at stop().
  const hideOnStop = { size: keys([0, 1], [0.03, 0]) };
  const fadeFastOnStop = { size: keys([0, 1], [0.22, 0]), alpha: keys([0, 1], [0.22, 0]) };

  // ---- 1. Smooth lagging spirit tail (follows opening spiral, shoulder bob, and live host movement with lag).
  const tailW = 0.2 * orbS * (flat ? Math.sqrt(chunk) : 1);
  fx.trail({
    name: 'tail', length: fx.p.tail, width: tailW,
    color: ['secondary', 'primary', 'core'],
    alpha: flat ? 0.94 : 0.76, glow: calm ? 0.45 : 0.85, segments: 18,
    close: { size: keys([0, 1], [0.1, 0]), alpha: keys([0, 1], [0.1, 0]) },
  });

  // ---- 2. Soft halo (soft themes: luminous round glow scaled by `glow`; flat themes: crisp orbiting star glints).
  if (soft) {
    fx.shape(glow, {
      name: 'halo', loop: false, dur: OPEN,
      size: (u) => (0.3 + 0.34 * glowAmt) * orbS * ease.outCubic(u),
      color: 'secondary', color2: 'primary', glow: 1,
      alpha: (u) => Math.min(0.86, (0.24 + 0.26 * glowAmt) * ease.out(u)),
      p: { power: 1.9 },
      close: fadeFastOnStop,
    });
    fx.shape(glow, {
      name: 'halo', at: OPEN,
      size: (u) => (0.3 + 0.34 * glowAmt) * orbS * (1 + 0.22 * gentleBeat(u)),
      color: 'secondary', color2: 'primary', glow: 1,
      alpha: (u) => Math.min(0.86, (0.24 + 0.26 * glowAmt) * (0.85 + 0.35 * gentleBeat(u))),
      p: { power: 1.9 },
      close: fadeFastOnStop,
    });
  } else {
    // On flat themes, a crisp orbital halo of tiny breathing star flares scaled by `glow` keeps `glow` clearly visible.
    fx.sprites({
      name: 'halo', at: OPEN, sprite: 'flare', rate: Math.max(2, Math.round(3.5 * glowAmt)), life: [0.5, 1.0],
      from: { shape: 'ring', r: 0.28 * orbS * (0.7 + 0.35 * glowAmt) }, speed: 0,
      orbit: calm ? 0 : [spinDir * 1.4, spinDir * 2.2],
      size: [0.065 * (0.65 + 0.35 * glowAmt), 0.105 * (0.65 + 0.35 * glowAmt)],
      sizeOver: keys([0, 0], [0.28, 1], [0.76, 0.9], [1, 0]),
      alphaOver: fade(0.1, 0.2), color: ['core', 'primary'], glow: 0.6,
      close: { size: keys([0, 1], [0.22, 0]) },
    });
  }

  // ---- 3. Gentle pulse ring every 2 s around the hovering familiar.
  const pulseSize = 0.68 * Math.min(2.2, orbS * 0.85 + 0.15) * pulseAmt * ROOM;
  if (flat) {
    // Wide enough in toon & pixel so solidRing stays above its 1.5 px cutoff over the first half of the pulse.
    const startW = (pixel ? 0.3 : 0.22) / ROOM;
    fx.shape(solidRing, {
      name: 'pulse', at: OPEN, dur: PERIOD, size: pulseSize,
      color: 'primary', color2: 'core', glow: 0,
      p: {
        radius: (u) => (u > 0.45 ? 0.95 : ramp(0.28 / ROOM, 0.88 / ROOM, ease.outCubic)(u / 0.45)),
        width: (u) => (u > 0.45 ? 0 : ramp(startW, 0, ease.out)(u / 0.45)),
      },
      close: { size: keys([0, 1], [0.18, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'pulse', at: OPEN, dur: PERIOD, size: pulseSize,
      color: 'primary', color2: 'core', glow: 0.9,
      alpha: (u) => (u > 0.45 ? 0 : keys([0, 0], [0.15, 0.74], [1, 0])(u / 0.45)),
      p: {
        radius: (u) => (u > 0.45 ? 0.92 / ROOM : ramp(0.24 / ROOM, 0.9 / ROOM, ease.outCubic)(u / 0.45)),
        width: (u) => (u > 0.45 ? 0.02 / ROOM : ramp(0.12 / ROOM, 0.025 / ROOM, ease.out)(u / 0.45)),
      },
      close: { alpha: fall(0, ease.out), size: keys([0, 1], [0.22, 0]) },
    });
  }

  // ---- 4. Opening spark swelling into the orb as it spirals up from the hand.
  fx.shape(familiarOrb, {
    name: 'orb', loop: false, dur: OPEN,
    size: (u) => orbQuad * (0.28 + 0.72 * ease.outBack(u)),
    color: 'primary', color2: 'core', color3: 'secondary', glow: 0.75,
    p: { radius: 0.38, glow: glowAmt, beat: (u) => 0.4 * (1 - u), solid: flat ? 1 : 0 },
    close: hideOnStop,
  });

  // ---- 5. Standing hovering companion orb: breathes gently every 2 s.
  fx.shape(familiarOrb, {
    name: 'orb', at: OPEN, size: orbQuad,
    color: 'primary', color2: 'core', color3: 'secondary', glow: 0.75,
    p: { radius: 0.38, glow: glowAmt, beat: gentleBeat, solid: flat ? 1 : 0 },
    close: hideOnStop,
  });

  // ---- 6. Short tail of twinkling motes shed behind the familiar in world space (buoyant rise responds to gravity/wind).
  fx.sprites({
    name: 'motes', sprite: 'mote', rate: fx.p.motes * fx.intensity, life: [0.45, 1.0],
    from: { shape: 'disc', r: 0.11 * orbS }, spread: TAU, speed: [0.15, 0.55], drag: 1.8, gravity: -0.75,
    size: [0.055 * Math.sqrt(orbS), 0.095 * Math.sqrt(orbS)],
    sizeOver: keys([0, 0.25], [0.18, 1], [0.72, 0.75], [1, 0]),
    alphaOver: fade(0.1, 0.35), color: ['core', 'primary', 'secondary'], glow: 0.95, world: true,
    close: { size: keys([0, 1], [0.25, 0]) },
  });

  // ---- 7. On stop: the familiar spirals smoothly back down from its current perch to the hand and winks out cleanly.
  const stopDur = RELEASE * 0.72;
  const stopCurve = (s: number): readonly [number, number] => {
    const drop = ease.inOut(clamp01(s));
    const spiralR = (calm ? 0.06 : 0.28) * Math.sin(Math.PI * clamp01(s));
    const ang = -spinDir * s * TAU * 1.5 + phase;
    return [
      -perchX * drop + Math.cos(ang) * spiralR,
      -perchY * drop + Math.sin(ang) * spiralR * 0.65,
    ];
  };
  // Silky descending spiral tail tracing the familiar as it swoops back down to the hand.
  fx.ribbon({
    name: 'tail', when: 'stop', dur: stopDur, path: (s) => stopCurve(s),
    head: (u) => clamp01(u), tail: (u) => clamp01(u - 0.36),
    width: (u) => tailW * keys([0, 0.9], [0.5, 0.65], [1, 0])(u),
    taper: (q) => q ** 0.7,
    color: ['secondary', 'primary', 'core'],
    alpha: flat ? 1 : keys([0, 0.78], [0.75, 0.5], [1, 0]),
    glow: calm ? 0.45 : 0.85, segments: 18,
  });
  const stopScale = keys([0, 1], [0.15, 1.1], [0.75, 0.45], [1, 0]);
  fx.shape(familiarOrb, {
    name: 'orb', when: 'stop', dur: stopDur,
    pos: (u) => stopCurve(u), size: (u) => orbQuad * stopScale(u),
    color: 'primary', color2: 'core', color3: 'secondary', glow: 0.85,
    p: { radius: 0.38, glow: glowAmt, beat: (u) => keys([0, 0.5], [0.2, 1], [1, 0])(u), solid: flat ? 1 : 0 },
  });
  // Crisp little wink-out sparkle right as it lands at the hand, finished well before RELEASE ends (zero late pixel speck).
  fx.sprites({
    name: 'motes', when: 'stop', at: stopDur * 0.82, sprite: 'flare', count: Math.max(3, Math.round(5 * k)),
    emit: 0.02, life: [0.07, 0.1], from: { shape: 'point', at: [-perchX, -perchY] },
    spread: TAU, speed: [0.6, 1.5], drag: 4, gravity: -0.4,
    size: [0.065 * Math.sqrt(orbS), 0.105 * Math.sqrt(orbS)],
    sizeOver: keys([0, 1], [0.65, 0.8], [1, 0]), alphaOver: fade(0.05, 0),
    color: ['core', 'primary'], glow: 1,
  });

  // ---- Light & sound
  const lightPulse = pulse(1);
  fx.light({
    name: 'light', color: 'primary',
    intensity: (u) => (0.55 + 0.35 * glowAmt) * (0.85 + 0.25 * lightPulse(u)),
    radius: (1.8 + 0.8 * glowAmt) * orbS,
    close: { alpha: keys([0, 1], [0.18, 1.2], [0.76, 0]) },
  });
  fx.sound('sparkle', { volume: 0.7, pitch: 1.1 });
  fx.sound('rise', { at: 0.05, volume: 0.45, pitch: 1.25 });
  fx.sound('pop', { when: 'stop', at: stopDur * 0.85, volume: 0.5, pitch: 1.35 });
}

export default defineEffect({
  id: 'summon.familiar',
  title: 'Familiar',
  category: 'summon',
  use: 'A small companion spirit is called from the owner\'s hand and hovers beside their shoulder while active. Play it on the owner, move it with them, and stop it to dismiss.',
  find: {
    en: ['familiar', 'companion', 'spirit orb', 'fairy', 'wisp companion', 'pet orb', 'summon companion', 'shoulder spirit', 'guide light'],
    zh: ['使魔', '随从', '精灵球', '召唤小精灵', '伴生灵', '肩旁光球'],
  },
  events: [],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.12,
  extent: 1.48,
  center: [0.35, 0.52],
  extentMax: 3.6,
  elemental: true,
  params: {
    size: { default: 1.0, min: 0.55, max: 2.0, about: 'Size of the familiar orb and its pulse; 1 is a small companion about 0.35 units across.' },
    bobHeight: { default: 0.24, min: 0.05, max: 0.65, about: 'How far up and down the familiar bobs beside the shoulder, in units.' },
    glow: { default: 1.0, min: 0.25, max: 2.2, about: 'Strength and reach of the soft halo and shimmer around the familiar.' },
    offset: { default: 0.65, min: -1.1, max: 1.1, about: 'Horizontal perch beside the owner in units; positive hovers right, negative hovers left.' },
    height: { default: 0.78, min: 0.25, max: 1.4, about: 'Hover height above the owner\'s hand (origin), in units.' },
    tail: { default: 0.36, min: 0.12, max: 0.7, about: 'Length of the smooth lagging spirit tail, in seconds of motion.' },
    motes: { default: 10, min: 2, max: 28, about: 'Twinkling motes trailed behind the familiar per second.' },
    pulse: { default: 1.0, min: 0.3, max: 2.0, about: 'Reach and brightness of the gentle pulse ring emitted every 2 s.' },
  },
  variants: {
    wisp: {
      about: 'A cool sea-green forest wisp: wide soft halo, tall gentle bob and a long misty tail on the left shoulder.',
      colors: ['#56f5b5', '#1d8a78', '#e6fff5'],
      params: { glow: 1.6, bobHeight: 0.42, tail: 0.55, offset: -0.65, motes: 16 },
    },
    ember: {
      about: 'A lively fiery ember sprite: compact glowing orange spark with a brisk bob and showers of embers.',
      colors: ['#ff8826', '#d12c0f', '#fff1b8'],
      params: { size: 0.8, bobHeight: 0.34, motes: 24, pulse: 1.4 },
      speed: 1.35, pitch: 1.2,
    },
    fairy: {
      about: 'A bright rose-pink fairy companion: shimmering star motes, lush halo and wide gentle pulses.',
      colors: ['#ff6ec7', '#b338ff', '#fff0fa'],
      shapes: { mote: 'star' },
      params: { size: 1.25, glow: 1.8, pulse: 1.7, motes: 18 },
      pitch: 1.3,
    },
    sentinel: {
      about: 'A steady golden arcane drone: large poised orb hovering calmly with almost no bob and no trailing motes.',
      colors: ['#ffd54a', '#c97b12', '#fff9db'],
      params: { size: 1.6, bobHeight: 0.06, tail: 0.16, pulse: 1.5 },
      parts: { motes: { off: true } },
      pitch: 0.85,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
