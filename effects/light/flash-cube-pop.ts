import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  flashBulbRim,
  flashCubeBody,
  flashHotShoe,
  flashPopRing,
} from '../../shapes/light-flash-cube-pop.ts';

type Params =
  | 'turnSpeed'
  | 'faceTint'
  | 'shadowDepth'
  | 'cubeSize'
  | 'bloomReach'
  | 'rimHold'
  | 'sparkCount'
  | 'dustCount';

const UP = Math.PI / 2;
const HALF_PI = Math.PI / 2;
const BASE_YAW = 0.24;
const DUR = 1.4;

/** Smooth entrance & solid exit scale for the cube & hot-shoe mount (0 by u = 0.89 so zero pop/ghost). */
function cubeEnvelope(size: number, flat: boolean): (u: number) => number {
  return (u) => {
    if (u < 0.08) return size * (0.28 + 0.72 * ease.outBack(u / 0.08));
    if (u <= 0.72) return size;
    const x = Math.min(1, (u - 0.72) / 0.17);
    const s = 1 - ease.inOut(x);
    return flat && s < 0.15 ? 0 : size * Math.max(0, s);
  };
}

/** Shared builder for full and reduced-motion versions. */
function make(fx: Fx<Params>, calmMode: boolean): void {
  const cubeScale = fx.p.cubeSize;
  const turnSpeed = fx.p.turnSpeed;
  const faceTint = fx.p.faceTint;
  const shadowDepth = fx.p.shadowDepth;
  const bloomReach = fx.p.bloomReach;
  const rimHold = fx.p.rimHold;
  const n = fx.intensity;

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Mechanical shutter + quarter-turn cadence inside DUR = 1.4 s:
  // 1. POP #1 on Face 0 at pop1At (0.14 s)
  // 2. Smooth 90-degree quarter-turn from BASE_YAW (0.24 rad) -> BASE_YAW + PI/2 over turnDur
  // 3. POP #2 on fresh Face 1 once locked into the front slot!
  const pop1At = 0.14;
  const turnStart = 0.26;
  const turnDur = Math.min(0.62, Math.max(0.22, 0.44 / turnSpeed));
  const turnEnd = turnStart + turnDur;
  const pop2At = Math.min(0.9, turnEnd + 0.02);

  // Continuous 3/4 quarter-turn yaw angle (always shows 3D depth on every frame!).
  const yawCurve = (u: number): number => {
    const t = u * DUR;
    if (t <= turnStart) return BASE_YAW;
    const p = Math.min(1, (t - turnStart) / turnDur);
    const turned = calmMode ? ease.smooth(p) : ease.inOut(p);
    // Tiny subtle mechanical ratchet settle right at lock-in.
    const settle = !calmMode && t > turnEnd && t < turnEnd + 0.12
      ? Math.sin((t - turnEnd) * 52) * Math.exp(-(t - turnEnd) * 24) * 0.045
      : 0;
    return BASE_YAW + HALF_PI * turned + settle;
  };

  // Face 0 flash pop intensity.
  const flash0 = (u: number): number => {
    const dt = u * DUR - pop1At;
    if (dt < 0 || dt > 0.28) return 0;
    const p = dt / 0.28;
    return p < 0.15 ? ease.out(p / 0.15) : 1 - ease.out((p - 0.15) / 0.85);
  };

  // Face 1 flash pop intensity once quarter-turn seats it forward.
  const flash1 = (u: number): number => {
    const dt = u * DUR - pop2At;
    if (dt < 0 || dt > 0.28) return 0;
    const p = dt / 0.28;
    return p < 0.15 ? ease.out(p / 0.15) : 1 - ease.out((p - 0.15) / 0.85);
  };

  // Face 0 darkens into its spent shade right after POP #1 as it turns away.
  const face0Spent = (u: number): number => {
    const t = u * DUR;
    if (t < pop1At + 0.08) return 0;
    return ease.out(Math.min(1, (t - (pop1At + 0.08)) / 0.16));
  };

  // Signature lingering pale rim along the edge that just went dark as the cube rotates!
  const edgeRim = (u: number): number => {
    const t = u * DUR;
    const start = pop1At + 0.1;
    const holdDur = 0.26 + 0.56 * rimHold;
    if (t < start || t > start + holdDur) return 0;
    const p = (t - start) / holdDur;
    const fadeIn = Math.min(1, p / 0.12);
    const fadeOut = 1 - ease.in(Math.max(0, (p - 0.38) / 0.62));
    return fadeIn * fadeOut * (0.65 + 0.35 * rimHold);
  };

  const env = cubeEnvelope(cubeScale, flat);
  const cubeCenterY = 0.08 * cubeScale;

  // ---- 1. Camera hot-shoe mount, ratchet hub & cast drop shadow (`mount`).
  fx.shape(flashHotShoe, {
    name: 'mount',
    dur: DUR,
    size: env,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: 0.12,
    p: {
      shadowDepth,
      yaw: yawCurve,
      flash: (u) => Math.max(flash0(u), flash1(u)),
    },
  });

  // ---- 2. Heroic rotating four-face flash cube body (`cube`).
  fx.shape(flashCubeBody, {
    name: 'cube',
    dur: DUR,
    size: env,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: 0.2,
    p: {
      yaw: yawCurve,
      face0Spent,
      flash0,
      flash1,
      faceTint,
      shadowDepth,
    },
  });

  // ---- 3. Hot firing bulb filament flare & lingering pale receding edge rim (`bulbGlow`).
  fx.shape(flashBulbRim, {
    name: 'bulbGlow',
    dur: DUR,
    size: env,
    color: 'core',
    color2: 'accent',
    color3: 'primary',
    glow: 0.9,
    p: {
      yaw: yawCurve,
      flash0,
      flash1,
      edgeRim,
      faceTint,
    },
  });

  // ---- 4. Expanding rounded-square flash pop burst rings (`popBloom`) on POP #1 and POP #2!
  const bloomSize = cubeScale * (0.98 + 0.34 * bloomReach);
  const popDur = 0.36;
  const ringWidth = keys([0, 0.18], [0.45, 0.12], [0.85, 0.04], [1, 0]);
  fx.shape(flashPopRing, {
    name: 'popBloom',
    at: pop1At,
    dur: popDur,
    pos: [0, cubeCenterY],
    size: bloomSize,
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: 0.85,
    alpha: flat ? 1 : keys([0, 0.2], [0.14, 0.96], [0.75, 0.52], [1, 0]),
    p: {
      radius: ramp(0.28, 0.84, ease.outCubic),
      width: ringWidth,
      faceTint,
    },
  });
  fx.shape(flashPopRing, {
    name: 'popBloom',
    at: pop2At,
    dur: Math.min(popDur, DUR - pop2At - 0.14),
    pos: [0, cubeCenterY],
    size: bloomSize * 0.92,
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: 0.85,
    alpha: flat ? 1 : keys([0, 0.2], [0.14, 0.92], [0.75, 0.48], [1, 0]),
    p: {
      radius: ramp(0.28, 0.82, ease.outCubic),
      width: ringWidth,
      faceTint,
    },
  });

  // ---- 5. Warm flash-bulb sparks showered from each shutter pop (`sparks`, real downward gravity!).
  const sparksPerPop = fx.p.sparkCount * n;
  if (sparksPerPop > 0) {
    const sparkSpec = {
      name: 'sparks',
      sprite: 'spark' as const,
      count: Math.max(1, Math.round(sparksPerPop)),
      emit: 0.03,
      life: [0.24, 0.38] as const,
      from: { shape: 'disc' as const, r: 0.26 * cubeScale, at: [0, cubeCenterY] as const },
      dir: UP,
      spread: 2.2,
      speed: [1.4 * bloomReach, 2.8 * bloomReach] as const,
      gravity: 4.8,
      drag: 1.5,
      rot: 'velocity' as const,
      size: [0.055, 0.09] as const,
      aspect: [2.2, 3.8] as const,
      sizeOver: keys([0, 0.85], [0.16, 1], [0.75, 0.72], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.36),
      color: ['core', 'accent', 'primary'] as const,
      glow: 1,
    };
    fx.sprites({ ...sparkSpec, at: pop1At });
    fx.sprites({ ...sparkSpec, at: pop2At, life: [0.2, 0.32] });
  }

  // ---- 6. Floating room-dust motes illuminated in a soft halo around the flash cube (`dustHalo`).
  const dustTotal = fx.p.dustCount * n;
  if (dustTotal > 0) {
    fx.sprites({
      name: 'dustHalo',
      at: pop1At + 0.02,
      sprite: 'mote',
      count: Math.max(2, Math.round(dustTotal)),
      emit: 0.14,
      life: [0.55, 0.88],
      from: { shape: 'ring', r: 0.62 * cubeScale, at: [0, cubeCenterY] },
      speed: calmMode ? [0.15, 0.35] : [0.35, 0.82],
      gravity: -0.35,
      drag: 1.6,
      wobble: calmMode ? undefined : { amp: 0.06, freq: 1.8 },
      size: [0.058, 0.1],
      sizeOver: pix
        ? keys([0, 0.35], [0.16, 1], [0.76, 0.78], [1, 0])
        : keys([0, 0.25], [0.18, 1], [0.78, 0.8], [1, 0.12]),
      alphaOver: pix ? undefined : fade(0.1, 0.38),
      color: ['core', 'secondary', 'accent'],
      glow: 0.85,
    });
  }

  // ---- 7. Crisp camera-flash host light pulsing on both pops and clearing cleanly before DUR.
  fx.light({
    name: 'light',
    dur: DUR,
    pos: [0, cubeCenterY],
    color: 'core',
    intensity: (u) => Math.max(flash0(u) * 1.8, flash1(u) * 1.5),
    radius: cubeScale * (2.4 + bloomReach),
  });

  // ---- Subtle shutter pop feel (stripped automatically in reduced motion).
  fx.feel({ at: pop1At, shake: 0.05, zoom: 0.02 });
  fx.feel({ at: pop2At, shake: 0.04, zoom: 0.015 });

  // ---- Sounds: bulb flash pop #1, mechanical quarter-turn ratchet click, and face #2 pop shimmer.
  fx.sound('pop', { at: pop1At, pitch: 1.18, volume: 0.55 });
  fx.sound('hit', { at: turnStart + 0.04, pitch: 1.55, volume: 0.32 });
  fx.sound('sparkle', { at: pop2At, pitch: 1.25, volume: 0.44 });
}

export default defineEffect({
  id: 'light.flash-cube-pop',
  title: 'Flash Cube Pop',
  category: 'light',
  kind: 'glow',
  objects: ['mount', 'cube'],
  use: 'A four-sided camera flash cube sits on a hot shoe, pops with a square flash bloom, rotates a crisp quarter turn leaving a pale rim on its spent edge, and lights the next face; play on snapshots, discoveries or checkpoints.',
  find: {
    en: [
      'flash cube',
      'camera flash',
      'flash pop',
      'quarter turn',
      'snapshot flash',
      'retro camera',
      'bulb pop',
      'hot shoe',
      'shutter flash',
    ],
    zh: ['闪光魔方', '相机闪光', '四面闪光灯', '快门闪烁', '复古闪光灯', '旋转闪光'],
  },
  events: ['checkpoint', 'ui.confirm', 'ui.select'],
  timing: 'once',
  duration: DUR,
  extent: 2.05,
  extentMax: 3.45,
  elemental: true,
  source: 'flash-cube-pop/four-face-cube-quarter-turn',
  params: {
    turnSpeed: {
      default: 1.0,
      min: 0.5,
      max: 2.0,
      about: 'How briskly the four-face flash cube rotates a quarter turn on its hot-shoe hub between pops.',
    },
    faceTint: {
      default: 0.55,
      min: 0.05,
      max: 1.0,
      about: 'Size and prominence of the accent-tinted parabolic reflector bowls and prism trim across the cube faces.',
    },
    shadowDepth: {
      default: 0.65,
      min: 0.1,
      max: 1.0,
      about: 'Darkness and contrast of the spent cube face, hot-shoe chassis and cast shadow beneath the mount.',
    },
    cubeSize: {
      default: 1.4,
      min: 0.85,
      max: 2.0,
      about: 'Scale of the rotating flash cube and hot-shoe mount in units.',
    },
    bloomReach: {
      default: 1.0,
      min: 0.5,
      max: 1.7,
      about: 'Radius of the expanding square pop-burst ring and launch reach of the flash sparks.',
    },
    rimHold: {
      default: 0.6,
      min: 0.15,
      max: 1.0,
      about: 'How long and brightly the just-darkened cube edge holds its soft pale afterglow rim while turning.',
    },
    sparkCount: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Warm flash-bulb sparks showered from each shutter pop; 0 for none.',
    },
    dustCount: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Floating room-dust motes lit into a halo around the flash cube; 0 for none.',
    },
  },
  variants: {
    vintageWarm: {
      about: 'A 1970s living-room snapshot flash: warm tungsten amber bowls, deep walnut contrast and a rich shower of sparks.',
      colors: ['#ffd27a', '#4a3028', '#ff7b47'],
      params: { faceTint: 0.72, shadowDepth: 0.85, sparkCount: 22 },
    },
    cyanStudio: {
      about: 'A cool daylight studio strobe cube: icy cyan facets turning briskly with a wide crisp square pop bloom.',
      colors: ['#4ce6ff', '#223b7a', '#a8ff78'],
      params: { turnSpeed: 1.85, bloomReach: 1.55, faceTint: 0.45 },
    },
    darkroomSafe: {
      about: 'A ruby darkroom safelight flash: crimson-tinted bowls, heavy darkroom shadow contrast and a long lingering edge rim.',
      colors: ['#ff4769', '#3d1024', '#ffb84d'],
      params: { shadowDepth: 0.95, rimHold: 0.95, faceTint: 0.85 },
    },
    darkroomTimer: {
      about: 'A darkroom timer flashes a small red safelight twice, one second apart.',
      colors: ['#420007', '#260208', '#290003', '#ff3c19'],
      speed: 0.76,
      glow: 1.45,
      params: { turnSpeed: 0.65, cubeSize: 1.15, bloomReach: 0.55, rimHold: 0.15, sparkCount: 0, dustCount: 0 },
      parts: {
        mount: { off: true },
        cube: { off: true },
        popBloom: { size: 0.8, colors: ['#620009', '#320003', '#eb1009', '#ff3016'] },
      },
    },
    pocketMini: {
      about: 'A compact toy pocket-camera cube: nimble small scale, tight pop ring and no flying sparks.',
      params: { cubeSize: 0.9, bloomReach: 0.65, sparkCount: 0, dustCount: 8 },
    },
    steelPivot: {
      about: 'A steel swivel joint flashes before and after a quarter turn.',
      colors: ['#74869a', '#202c39', '#d6e5ee', '#f5fcff'],
      params: { turnSpeed: 0.95, faceTint: 0.05, shadowDepth: 0.9, cubeSize: 1.7, rimHold: 0.2, bloomReach: 0.55, sparkCount: 5, dustCount: 0 },
      parts: {
        mount: { colors: ['#b5c4cf', '#48586a', '#e8f4ff', '#ffffff'] },
        popBloom: { off: true },
      },
    },
    slowRatchet: {
      about: 'A deliberate slow-motion mechanical ratchet turn with an oversized cube and abundant backlit room dust.',
      speed: 0.75,
      pitch: 0.8,
      params: { turnSpeed: 0.55, cubeSize: 1.75, dustCount: 28 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
