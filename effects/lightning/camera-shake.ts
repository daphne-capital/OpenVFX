import { clamp01, defineEffect, ease, fall, hash01, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { burst, ring, screenTint } from '../../shapes/basic.ts';
import { bolt } from '../../shapes/bolt.ts';
import { electricCorona, joltWarp, shakeFrame, tremorBands } from '../../shapes/lightning-camera-shake.ts';

type Param = 'shake' | 'frequency' | 'bolts' | 'jag' | 'glowSize' | 'frameSize' | 'shockSize' | 'sparks';

/** Total play duration in seconds; every layer finishes cleanly before this. */
const DURATION = 0.72;
/** Active damped camera-shake window in seconds. */
const SHAKE_DUR = 0.58;

/** Piecewise-linear angular zigzag in -1..1 for razor-sharp lightning kinks. */
function zigzag(s: number, kinks: number, seed: number): number {
  const x = s * kinks;
  const i = Math.floor(x);
  const f = x - i;
  const a = hash01(i, seed) * 2 - 1;
  const b = hash01(i + 1, seed) * 2 - 1;
  return a + (b - a) * f;
}

/**
 * Shared builder for full camera-jolt motion and reduced-motion stillness (`calm`).
 * In `calm`, spatial camera shake, scene warp, screen flash and flicker crackle are omitted while steady lightning
 * bolts, electric corona glow, calm frame brackets, shock ring, gentle sparks and all sounds remain.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const shakeAmp = calm ? 0 : fx.p.shake;
  const freq = fx.p.frequency;
  const jag = fx.p.jag * (calm ? 0.45 : 1);
  const glowR = fx.p.glowSize;
  const frameR = fx.p.frameSize;
  const shockR = fx.p.shockSize;
  const n = fx.intensity;
  const k = Math.sqrt(n);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Seeded impact directions so each play shakes along a distinct impulse vector.
  const phaseX = fx.rand.angle();
  const phaseY = phaseX + fx.rand.range(0.7, 2.2);
  const boltTilt = fx.rand.range(-0.32, 0.32);

  // Damped camera tremor envelope: violent snap at t = 0, decaying cleanly to exact 0 at SHAKE_DUR.
  const tremorEnv = (t: number): number => {
    if (t <= 0) return 1;
    if (t >= SHAKE_DUR) return 0;
    return Math.exp(-4.8 * t) * (1 - ease.in(t / SHAKE_DUR));
  };
  const joltX = (t: number): number => shakeAmp * tremorEnv(t) * Math.cos(t * TAU * freq + phaseX);
  const joltY = (t: number): number => shakeAmp * 0.72 * tremorEnv(t) * Math.sin(t * TAU * freq * 0.83 + phaseY);
  const joltRot = (t: number): number =>
    Math.min(0.15, shakeAmp * 0.24) * tremorEnv(t) * Math.sin(t * TAU * freq * 0.91 + phaseX * 0.6);

  // Velocity-lagged tremor echo offset in UV space for double-exposed camera-shake ghost brackets.
  const echoScale = Math.min(0.18, 0.045 + shakeAmp * 0.22);
  const echoX = (t: number): number => -echoScale * tremorEnv(t) * Math.sin(t * TAU * freq + phaseX);
  const echoY = (t: number): number => echoScale * 0.78 * tremorEnv(t) * Math.cos(t * TAU * freq * 0.83 + phaseY);

  // ---- 1. Radiant lightning glow & electric corona (`electricGlow`)
  // Smooth single-surge decay so rapid stacked plays stay well inside WCAG flash limits.
  const glowDur = 0.56;
  const glowPulse = calm
    ? keys([0, 0.38], [0.16, 0.88], [0.62, 0.5], [1, 0])
    : keys([0, 0.72], [0.1, 0.9], [0.46, 0.56], [0.8, 0.22], [1, 0]);
  const glowRecol = fx.recoloured('electricGlow', true);
  fx.shape(electricCorona, {
    name: 'electricGlow',
    at: 0,
    dur: glowDur,
    pos: (u) => [joltX(u * glowDur) * 0.65, joltY(u * glowDur) * 0.65],
    size: glowR * k * (flat ? 0.84 : 1.0),
    color: 'primary',
    color2: 'accent',
    color3: glowRecol ? 'primary' : 'core',
    alpha: flat ? 1 : keys([0, 0.88], [0.12, 0.96], [0.58, 0.54], [1, 0]),
    glow: soft ? 0.94 : 0.15,
    p: {
      radius: 0.78,
      rays: 6 + Math.round(fx.p.bolts) * 2,
      pulse: glowPulse,
      jag: 0.2 + jag * 0.52,
      bloom: 0.92,
      spin: (u) => (calm ? 0 : joltRot(u * glowDur) * 1.8),
    },
  });
  fx.light({
    name: 'electricGlow',
    at: 0,
    dur: 0.6,
    color: 'primary',
    intensity: (u) => 2.8 * k * glowPulse(u),
    radius: glowR * 2.5 + 2.2,
  });

  // ---- 2. Shaking camera frame & scene-image jolt warp (`cameraFrame`)
  if (!calm) {
    fx.post(joltWarp, {
      name: 'cameraFrame',
      at: 0,
      dur: SHAKE_DUR,
      fallback: 'none',
      p: {
        shiftX: (u) => joltX(u * SHAKE_DUR) / 0.36,
        shiftY: (u) => joltY(u * SHAKE_DUR) / 0.36,
        tilt: (u) => joltRot(u * SHAKE_DUR),
        strength: Math.min(2.0, (0.55 + 1.25 * fx.p.shake) * k),
      },
    });
  }
  const frameDur = 0.58;
  const frameThick = Math.max(0.056 * Math.min(chunk, 1.55), pixel ? 0.092 : flat ? 0.086 : 0.056);
  fx.shape(shakeFrame, {
    name: 'cameraFrame',
    at: 0,
    dur: frameDur,
    pos: (u) => [joltX(u * frameDur), joltY(u * frameDur)],
    rot: (u) => joltRot(u * frameDur),
    size: frameR * k,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0.95], [0.16, 1.0], [0.64, 0.6], [1, 0]),
    glow: soft ? 0.86 : 0.15,
    p: {
      span: 0.76,
      arm: 0.29,
      thick: frameThick,
      echoX: (u) => (calm ? 0 : echoX(u * frameDur)),
      echoY: (u) => (calm ? 0 : echoY(u * frameDur)),
      pulse: keys([0, 1.0], [0.48, 0.8], [0.84, 0.22], [1, 0]),
      bloom: 0.88,
    },
  });

  // ---- 3. Kinetic camera-tremor smear bands flanking the viewport margins (`tremorLines`)
  const tremorAt = 0.01;
  const tremorDur = 0.48;
  const tremorThick = Math.max(0.058 * Math.min(chunk, 1.55), pixel ? 0.098 : flat ? 0.092 : 0.058);
  const tremorRecol = fx.recoloured('tremorLines', true);
  fx.shape(tremorBands, {
    name: 'tremorLines',
    at: tremorAt,
    dur: tremorDur,
    pos: (u) => [joltX(tremorAt + u * tremorDur) * 0.85, joltY(tremorAt + u * tremorDur) * 0.85],
    rot: (u) => joltRot(tremorAt + u * tremorDur) * 0.85,
    size: (frameR * 0.95 + fx.p.shake * 0.5) * k,
    color: 'accent',
    color2: 'secondary',
    color3: tremorRecol ? 'accent' : 'core',
    alpha: flat ? 1 : keys([0, 0.92], [0.18, 0.96], [0.64, 0.56], [1, 0]),
    glow: soft ? 0.9 : 0.15,
    p: {
      spread: 0.76,
      reach: Math.min(0.42, 0.2 + fx.p.shake * 0.34),
      thick: tremorThick,
      offset: (u) => (calm ? 0 : Math.max(-0.22, Math.min(0.22, -joltX(tremorAt + u * tremorDur) * 0.48))),
      pulse: keys([0, 1.0], [0.46, 0.78], [0.88, 0.12], [1, 0]),
      slant: calm ? 0.05 : 0.06 + (freq / 32) * 0.14,
    },
  });

  // ---- 4. Lightning impact shock ring, starburst & brief screen flash (`shock`)
  if (!calm && fx.look.backdrop !== 'light') {
    fx.post(screenTint, {
      name: 'shock',
      at: 0,
      dur: 0.08,
      flash: true,
      color: 'core',
      alpha: keys([0, 0.26], [0.35, 0.12], [1, 0]),
    });
  }
  const shockRecol = fx.recoloured('shock', true);
  const ringDur = 0.38;
  fx.shape(ring, {
    name: 'shock',
    at: 0.01,
    dur: ringDur,
    pos: (u) => [joltX(0.01 + u * ringDur) * 0.55, joltY(0.01 + u * ringDur) * 0.55],
    size: shockR * k,
    color: 'primary',
    color2: shockRecol ? 'primary' : 'core',
    alpha: flat ? 1 : keys([0, 0.92], [0.32, 0.76], [1, 0]),
    glow: soft ? 0.85 : 0.18,
    p: {
      radius: ramp(0.18, 0.92, ease.outCubic),
      width: flat ? keys([0, 0.22], [0.35, 0.15], [0.84, 0.05], [1, 0]) : ramp(0.18, 0.025, ease.out),
    },
  });
  const burstDur = 0.22;
  fx.shape(burst, {
    name: 'shock',
    at: 0,
    dur: burstDur,
    pos: (u) => [joltX(u * burstDur) * 0.5, joltY(u * burstDur) * 0.5],
    size: flat
      ? keys([0, 0.48 * shockR * k], [0.28, 0.72 * shockR * k], [0.86, 0.14 * shockR * k], [1, 0])
      : ramp(0.38 * shockR * k, 0.76 * shockR * k, ease.outExpo),
    rot: fx.rand.angle(),
    color: 'primary',
    color2: shockRecol ? 'primary' : 'core',
    alpha: flat ? 1 : keys([0, 0.65], [0.28, 0.48], [1, 0]),
    glow: soft ? 0.72 : 0.2,
    p: {
      spikes: 10,
      sharp: 2.3,
      inner: ramp(0.32, 0.12),
      jitter: calm ? 0.2 : 0.62,
    },
  });

  // ---- 5. Branching lightning bolts tearing across the shaken camera frame (`bolts`)
  const boltDur = 0.5;
  const boltLen = Math.min(4.1, frameR * 1.48) * k;
  const boltHw = Math.min(2.65, 1.5 + jag * 1.1) * k;
  const boltHh = boltLen * 0.5 + 0.55;
  const boltMid = boltLen * 0.5 - 0.12;
  const boltWidth = (0.115 + 0.03 * Math.min(1.5, fx.p.shake / 0.36)) * Math.min(chunk, 1.5) * k;
  const boltHalo = calm
    ? keys([0, 0.2], [0.16, 0.85], [0.55, 0.48], [1, 0])
    : keys([0, 0.84], [0.18, 0.8], [0.52, 0.54], [0.82, 0.24], [1, 0]);
  const boltThick = calm
    ? keys([0, boltWidth], [0.72, boltWidth * 0.75], [1, 0])
    : keys([0, boltWidth * 1.05], [0.28, boltWidth * 0.96], [0.62, boltWidth * 0.72], [0.82, boltWidth * 0.4], [0.94, 0], [1, 0]);
  const boltRecol = fx.recoloured('bolts', true);

  fx.shape(bolt, {
    name: 'bolts',
    at: 0,
    dur: boltDur,
    pos: (u) => [joltX(u * boltDur) * 0.75, joltY(u * boltDur) * 0.75 - 0.12],
    rot: (u) => boltTilt + joltRot(u * boltDur),
    size: [boltHw, boltHh],
    color: boltRecol ? 'primary' : 'core',
    color2: 'primary',
    color3: 'secondary',
    alpha: flat ? 1 : keys([0, 0.92], [0.5, 0.92], [1, 0]),
    glow: soft ? 0.95 : 0.2,
    p: {
      hw: boltHw,
      hh: boltHh,
      mid: boltMid,
      len: boltLen,
      jag: jag + 0.16 * fx.look.jitter,
      lean: fx.rand.range(-0.35, 0.35) * (boltLen / 3.5),
      width: boltThick,
      crackle: calm ? 0 : Math.min(26, 10 + freq * 0.45),
      settle: 0.32,
      reach: calm ? 1 : (u) => Math.min(1, 0.45 + 0.55 * ease.outExpo(clamp01(u / 0.12))),
      halo: 0.75,
      glow: boltHalo,
      forks: Math.min(3, Math.max(1, Math.round(fx.p.bolts * 0.55))),
      grow: calm ? 1 : keys([0, 0.2], [0.12, 1]),
      fade: keys([0, 1], [0.48, 1], [0.76, 0]),
      cool: keys([0, 0], [0.44, 0], [0.82, 1]),
    },
  });

  // Secondary jagged branching lightning arcs slashing across the shaken frame.
  const arcCount = Math.max(1, Math.round(fx.p.bolts));
  const arcRibbonW = (0.082 + 0.036 * k) * Math.pow(chunk, 0.45) * (soft ? 1.14 : 1.0);
  const arcRadius = frameR * 0.92 * k;

  for (let i = 0; i < arcCount; i += 1) {
    const at = i === 0 ? 0.01 : Math.min(0.24, 0.02 + (i - 1) * 0.042 + fx.rand.range(0, 0.015));
    const dur = Math.min(0.38, Math.max(0.22, 0.34 - i * 0.015));
    const baseAngle = (i / arcCount) * TAU + phaseX * 0.5 + fx.rand.range(-0.22, 0.22);
    const endAngle = baseAngle + fx.rand.sign() * fx.rand.range(1.65, 2.75);
    const p0: Vec2 = [Math.cos(baseAngle) * arcRadius, Math.sin(baseAngle) * arcRadius];
    const p1: Vec2 = [Math.cos(endAngle) * arcRadius, Math.sin(endAngle) * arcRadius];
    const arcSeed = fx.rand.int(10000);
    const dx = p1[0] - p0[0];
    const dy = p1[1] - p0[1];
    const len = Math.max(0.2, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    const kinkAmp = (0.28 + jag * 0.82) * Math.min(1.25, frameR / 2.2);

    fx.ribbon({
      name: 'bolts',
      at,
      dur,
      segments: 12,
      head: (u) => (i === 0 ? 0.5 + 0.5 * ease.outExpo(clamp01(u / 0.16)) : ease.outExpo(clamp01(u / 0.2))),
      tail: (u) => (u < 0.64 ? 0 : ease.in((u - 0.64) / 0.36)),
      width: (u) => arcRibbonW * (u < 0.15 ? 0.55 + 0.45 * (u / 0.15) : u < 0.72 ? 1 : 1 - ease.in((u - 0.72) / 0.28)),
      taper: (s) => 0.3 + 0.7 * Math.sin(s * Math.PI),
      color: boltRecol
        ? ['primary', 'secondary', 'accent']
        : i % 2 === 0
          ? ['core', 'primary', 'secondary']
          : ['primary', 'accent', 'core'],
      alpha: flat ? 1 : fall(0.76),
      glow: soft ? 1 : 0.25,
      path: (s, u) => {
        const tNow = at + u * dur;
        const jx = joltX(tNow) * 0.82;
        const jy = joltY(tNow) * 0.82;
        const bx = p0[0] + dx * s + jx;
        const by = p0[1] + dy * s + jy;
        const step = calm ? 0 : Math.floor(u * (1.8 + freq * 0.04)) * 31;
        const kink = zigzag(s, 7, arcSeed + step) * kinkAmp * Math.sin(s * Math.PI);
        return [bx + nx * kink, by + ny * kink];
      },
    });
  }

  // ---- 6. Charged electric sparks blasted outward under real gravity (`sparks`)
  if (fx.p.sparks > 0) {
    fx.sprites({
      name: 'sparks',
      sprite: 'spark',
      at: 0.02,
      count: fx.p.sparks * n,
      emit: 0.05,
      life: [0.22, 0.46],
      from: { shape: 'ring', r: Math.min(1.2, shockR * 0.35) },
      dir: Math.PI / 2,
      spread: 3.8,
      speed: calm ? [1.2, 2.6] : [2.4, 5.4],
      drag: 2.8,
      gravity: 13.0,
      size: [0.055, 0.095],
      aspect: pixel ? [1.25, 2.0] : [2.4, 4.4],
      sizeOver: keys([0, 0.85], [0.2, 1.0], [0.72, 0.75], [1, 0]),
      alphaOver: flat ? 1 : fall(0.46),
      color: ['core', 'primary', 'accent'],
      glow: soft ? 1 : 0.2,
    });
  }

  // ---- Camera feel and lightning thunderclap sounds
  const feelShake = Math.min(1, 0.32 + (fx.p.shake / 0.72) * 0.62);
  fx.feel(calm ? { at: 0, hitstop: 35 } : { at: 0, shake: feelShake, hitstop: 55, zoom: 0.045 });
  fx.sound('zap', { at: 0, volume: 0.9, pitch: 1.08 });
  fx.sound('thunder', { at: 0.04, volume: 0.95, pitch: 0.94 });
  fx.sound('hit', { at: 0.02, volume: 0.62, pitch: 0.86 });
}

export default defineEffect({
  id: 'lightning.camera-shake',
  title: 'Lightning camera shake',
  category: 'lightning',
  kind: 'jolt',
  objects: [],
  use: 'A violent lightning strike jolts the camera: jagged branching bolts tear across a shaking frame with tremor echoes, a pulsing electric glow, a shock ring, scene warp and falling sparks. Play at screen centre or the strike impact.',
  find: {
    en: [
      'lightning camera shake',
      'lightning glow camera shake',
      'electric camera shake',
      'thunder camera shake',
      'lightning screen shake',
      'lightning jolt',
      'thunderbolt screen jolt',
      'electric tremor',
      'lightning impact shake',
      'shockwave camera shake',
    ],
    zh: ['闪电镜头震动', '雷电屏幕抖动', '闪电发光震屏', '雷击震屏', '电流晃动', '闪电冲击抖动'],
  },
  events: ['strike.lightning', 'spell.lightning', 'weather.thunder', 'hit.heavy'],
  timing: 'once',
  duration: DURATION,
  extent: 3.3,
  extentMax: 4.8,
  elemental: true,
  needs: ['scene-image'],
  params: {
    shake: {
      default: 0.36,
      min: 0.1,
      max: 0.72,
      about: 'Amplitude of the damped camera shake displacement, scene warp and tremor echoes, in units.',
    },
    frequency: {
      default: 18,
      min: 8,
      max: 32,
      about: 'Oscillation rate of the damped camera tremor in cycles per second.',
    },
    bolts: {
      default: 3,
      min: 1,
      max: 6,
      about: 'Number of jagged branching lightning arcs tearing across the shaken frame.',
    },
    jag: {
      default: 0.42,
      min: 0.12,
      max: 0.9,
      about: 'How sharply the lightning bolts kink sideways; 0.12 is nearly straight.',
    },
    glowSize: {
      default: 1.9,
      min: 0.9,
      max: 3.1,
      about: 'Radius of the pulsing electric lightning glow and corona behind the bolts, in units.',
    },
    frameSize: {
      default: 2.35,
      min: 1.6,
      max: 3.1,
      about: 'Half-size of the shaking camera frame brackets and edge tremor bands, in units.',
    },
    shockSize: {
      default: 1.75,
      min: 0.8,
      max: 2.9,
      about: 'Maximum radius of the central lightning impact shock ring and starburst, in units.',
    },
    sparks: {
      default: 18,
      min: 0,
      max: 44,
      about: 'Charged electric sparks blasted outward under gravity; 0 for none.',
    },
  },
  variants: {
    electricGlow: {
      about: 'A radiant lightning glow camera shake with an oversized cyan-blue electric corona, luminous halo and heavy tremor.',
      colors: ['#38d6ff', '#1b4dff', '#d4f8ff'],
      glow: 1.5,
      shake: 1.4,
      params: { glowSize: 3.0, shake: 0.52, bolts: 4, shockSize: 2.4, sparks: 26 },
    },
    thunderSlam: {
      about: 'A violent gold-amber thunderbolt slam with maximum camera shake, six jagged bolts and fierce tremor streaks.',
      colors: ['#ffb830', '#c43818', '#fff08a'],
      shake: 1.8,
      speed: 0.85,
      params: { shake: 0.68, frequency: 26, bolts: 6, jag: 0.82, shockSize: 2.7, sparks: 40 },
    },
    staticPulse: {
      about: 'A tight violet EMP camera jolt with rapid high-frequency tremor, compact framing and no sparks.',
      colors: ['#c85aff', '#481898', '#ff80d8'],
      speed: 1.25,
      params: { frameSize: 1.7, glowSize: 1.35, shake: 0.22, frequency: 30, bolts: 2, sparks: 0 },
      parts: { sparks: { off: true } },
    },
    stormRumble: {
      about: 'A slow rolling teal storm tremor with wide brackets, low-frequency sway and a broad shockwave.',
      colors: ['#28f0b8', '#0d5866', '#9effe8'],
      speed: 0.72,
      params: { frequency: 9, shake: 0.48, frameSize: 2.95, shockSize: 2.6, jag: 0.62, bolts: 4 },
    },
    frostSnap: {
      about: 'A brittle ice-blue lightning snap with razor-jagged bolts, sharp tremor and a recessed delayed corona.',
      colors: ['#78e8ff', '#2868b8', '#e0fbff'],
      params: { jag: 0.85, frequency: 28, shake: 0.28, glowSize: 1.25, shockSize: 2.2, bolts: 5 },
      parts: { electricGlow: { delay: 0.04, opacity: 0.75 } },
    },
    sharpRecoil: {
      about: 'A standalone sharp-recoil screen jolt with crisp shaking frame brackets, fast kinetic edge tremor bands and no lightning bolts.',
      colors: ['#e8f0f8', '#687890', '#ffffff'],
      speed: 1.4,
      shake: 1.5,
      glow: 0.6,
      params: { shake: 0.62, frequency: 28, frameSize: 2.55, shockSize: 1.2, sparks: 0 },
      parts: { bolts: { off: true }, electricGlow: { off: true }, sparks: { off: true }, shock: { opacity: 0.35 } },
    },
    impactShake: {
      about: 'A heavy camera shake impact with a central shockwave ring, shuddering frame brackets, edge tremor bands and flying impact sparks, without lightning.',
      colors: ['#ffcf70', '#d85820', '#fff6dc'],
      shake: 1.6,
      speed: 1.05,
      glow: 0.85,
      params: { shake: 0.58, frequency: 22, frameSize: 2.45, shockSize: 2.4, sparks: 22 },
      parts: { bolts: { off: true }, electricGlow: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
