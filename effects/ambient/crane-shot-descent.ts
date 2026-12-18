import { bump, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import {
  craneCameraBeam,
  craneJibArm,
  cranePivotHinge,
} from '../../shapes/ambient-crane-shot-descent.ts';

type Params = 'armLength' | 'pivotGlow' | 'armSpeed' | 'sweepArc' | 'trailWidth' | 'trailLength' | 'glints' | 'dustMotes';

// Two seconds: a whole number of drawings in stepped themes (30 at 15 fps, 24 at 12 fps), so the jib sweep loops cleanly.
const PERIOD = 2;
const OPEN = 0.3;
const RELEASE = 0.6;
// Tip beacon x-offset inside craneJibArm's quad; leaves 0.24 uv margin for the tip halo without quad clipping.
const TIP_UV = 0.76;
const MID_ANG = 0.18;

/** Clean closing scale for both soft and flat themes: settles smoothly to zero before RELEASE ends. */
function closeScale(flat: boolean): (e: number) => number {
  return (e) => {
    if (e < 0.12) return 1 + 0.04 * ease.out(e / 0.12);
    const s = 1.04 * (1 - ease.in(Math.min(1, (e - 0.12) / (flat ? 0.66 : 0.72))));
    return flat && s < 0.2 ? 0 : s;
  };
}

/** Shared builder for full and reduced-motion plays. `calm` reduces the jib swing to a gentle slow poise. */
function make(fx: Fx<Params>, calm: boolean): void {
  const L = fx.p.armLength;
  const k = Math.sqrt(fx.intensity);
  const quadArm = L / TIP_UV;
  const scale = Math.sqrt(L / 1.55);
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const cycles = calm ? 1 : Math.round(fx.p.armSpeed);
  const arc = calm ? fx.p.sweepArc * 0.22 : fx.p.sweepArc;
  const phase = fx.rand.next();

  // Anchor the brass pivot hinge slightly left-of-center so the swinging crane jib sweeps gracefully across the frame.
  const px = -0.3 * L;
  const py = -0.15 * L;
  const pivotPos: Vec2 = [px, py];
  const pivotQuad = 0.36 * L + 0.22;
  const beamQuad = 0.42 * L + 0.14;
  const closeS = closeScale(flat);
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };

  // Seamless periodic jib angle: begins high at u = 0, descends smoothly across the set, and returns to high at u = 1.
  const swingAng = (u: number): number => MID_ANG + 0.5 * arc * Math.cos(u * cycles * TAU);
  // Instantaneous angular speed factor 0..1: brightest hinge glint when the arm accelerates through mid-sweep.
  const swingVel = (u: number): number => Math.abs(Math.sin(u * cycles * TAU));
  const tipPos = (u: number): Vec2 => {
    const a = swingAng(u);
    return [px + Math.cos(a) * L, py + Math.sin(a) * L];
  };

  // Opening poise angle: rises cleanly into swingAng(0) so the hand-off at OPEN has zero jump.
  const startAng = swingAng(0);
  const openAng = (u: number): number => startAng - (calm ? 0.05 : 0.18) * (1 - ease.outCubic(u));

  // ---- Opening (0..OPEN): brass pivot unlocks with a glint ring as the jib arm poises to begin its sweep.
  if (flat) {
    fx.shape(solidRing, {
      name: 'pivotHinge',
      loop: false,
      dur: 0.28,
      pos: pivotPos,
      size: pivotQuad * 1.15,
      color: 'primary',
      color2: 'core',
      glow: 0,
      p: { radius: ramp(0.18, 0.88, ease.outCubic), width: ramp(0.12 * chunk, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'pivotHinge',
      loop: false,
      dur: 0.32,
      pos: pivotPos,
      size: pivotQuad * 1.25,
      color: 'primary',
      color2: 'core',
      color3: 'accent',
      alpha: keys([0, 0.2], [0.18, 0.85], [1, 0]),
      glow: 0.9,
      p: { radius: ramp(0.18, 0.86, ease.outCubic), width: ramp(0.12, 0.025, ease.out), bloom: 0.85 },
    });
  }

  const openSizeArm = (u: number): number => quadArm * (flat ? 0.45 + 0.55 * ease.outCubic(u) : 0.82 + 0.18 * ease.outCubic(u));
  const openSizePivot = (u: number): number => pivotQuad * (flat ? 0.45 + 0.55 * ease.outCubic(u) : 0.78 + 0.22 * ease.outCubic(u));
  const openAlpha = flat ? 1 : ramp(0.15, 1, ease.outCubic);

  fx.shape(craneJibArm, {
    name: 'jibArm',
    loop: false,
    dur: OPEN,
    pos: pivotPos,
    size: openSizeArm,
    rot: openAng,
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    alpha: openAlpha,
    glow: flat ? 0.15 : 0.55,
    p: { line: chunk, tipGlow: fx.p.pivotGlow, solid: flat ? 1 : 0 },
  });

  fx.shape(cranePivotHinge, {
    name: 'pivotHinge',
    loop: false,
    dur: OPEN,
    pos: pivotPos,
    size: openSizePivot,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    alpha: openAlpha,
    glow: flat ? 0.2 : 0.8,
    p: {
      glow: fx.p.pivotGlow,
      glint: ramp(0.95, 0.2, ease.out),
      spin: (u) => phase * TAU + openAng(u) * 1.2,
      solid: flat ? 1 : 0,
    },
  });

  // ---- Standing loop (at OPEN, repeating every PERIOD = 2 s) ----

  // 1. Warm sweeping light ribbon tracing the exact arc behind the swinging camera jib tip.
  const ribbonW = (flat ? 0.13 * chunk : 0.18) * fx.p.trailWidth * scale;
  const lagSpan = fx.p.trailLength / cycles;
  const trailPath = (s: number, u: number): Vec2 => {
    const a = swingAng(u - (1 - s) * lagSpan);
    return [px + Math.cos(a) * L, py + Math.sin(a) * L];
  };
  const trailClose = flat
    ? { size: keys([0, 1], [0.38, 0]), alpha: keys([0, 1], [0.38, 1], [0.42, 0]) }
    : { size: keys([0, 1], [0.42, 0]), alpha: keys([0, 1], [0.38, 0]) };
  const beamClose = flat
    ? { size: keys([0, 1], [0.34, 0]), alpha: keys([0, 1], [0.34, 1], [0.38, 0]) }
    : { size: keys([0, 1], [0.36, 0]), alpha: keys([0, 1], [0.32, 0]) };
  if (!flat) {
    fx.ribbon({
      name: 'tipTrail',
      at: OPEN,
      segments: 24,
      path: trailPath,
      head: 1,
      tail: 0,
      width: (u) => ribbonW * 2.0 * (0.76 + 0.34 * swingVel(u)),
      taper: (s) => Math.pow(s, 1.35),
      color: ['secondary', 'primary', 'accent'],
      alpha: 0.36,
      glow: 0.9,
      close: trailClose,
    });
  }
  fx.ribbon({
    name: 'tipTrail',
    at: OPEN,
    segments: 24,
    path: trailPath,
    head: 1,
    tail: 0,
    width: (u) => ribbonW * (0.76 + 0.34 * swingVel(u)),
    taper: (s) => Math.pow(s, 1.45),
    color: ['primary', 'accent', 'core'],
    alpha: flat ? 1 : 0.95,
    glow: flat ? 0.25 : 1,
    close: trailClose,
  });

  // 2. Soft studio viewfinder beam / spotlight cone projecting down from the moving camera gimbal tip.
  fx.shape(craneCameraBeam, {
    name: 'cameraBeam',
    at: OPEN,
    pos: (u) => {
      const [tx, ty] = tipPos(u);
      return [tx, ty - 0.32 * beamQuad];
    },
    size: beamQuad,
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    alpha: flat ? 1 : 0.85,
    glow: flat ? 0.2 : 0.8,
    p: { strength: fx.p.pivotGlow, solid: flat ? 1 : 0 },
    close: beamClose,
  });

  // 3. Swinging trussed camera jib boom with counterweight and glowing gimbal beacon.
  fx.shape(craneJibArm, {
    name: 'jibArm',
    at: OPEN,
    pos: pivotPos,
    size: quadArm,
    rot: swingAng,
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    glow: flat ? 0.15 : 0.55,
    p: { line: chunk, tipGlow: fx.p.pivotGlow, solid: flat ? 1 : 0 },
    close: flat
      ? { size: closeS }
      : { size: closeS, alpha: keys([0, 1], [0.5, 0.45], [0.82, 0]) },
  });

  // 4. Gleaming brass pivot hinge pedestal anchored at the base of the jib arm.
  fx.shape(cranePivotHinge, {
    name: 'pivotHinge',
    at: OPEN,
    pos: pivotPos,
    size: pivotQuad,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: flat ? 0.2 : 0.85,
    p: {
      glow: fx.p.pivotGlow,
      glint: (u) => 0.25 + 0.75 * swingVel(u),
      spin: (u) => phase * TAU + swingAng(u) * 1.4,
      solid: flat ? 1 : 0,
    },
    close: flat
      ? { size: closeS }
      : { size: closeS, alpha: keys([0, 1], [0.55, 0.45], [0.84, 0]) },
  });

  // 5. Brass hinge glint flares twinkling around the pivot bearing (longest life 1 s divides PERIOD = 2 s).
  fx.sprites({
    name: 'pivotGlint',
    sprite: 'flare',
    rate: fx.p.glints * fx.intensity,
    life: [0.45, 1],
    from: { shape: 'ring', r: 0.2 * L, at: pivotPos },
    speed: [0.06 * L, 0.18 * L],
    drag: 2.2,
    gravity: -0.18 * L,
    size: [0.08 * scale, 0.145 * scale],
    sizeOver: pix ? keys([0, 0.45], [0.22, 1], [0.75, 0.8], [1, 0]) : bump(0.35),
    alphaOver: pix ? undefined : bump(0.38),
    spin: calm ? 0 : [-2.2, 2.2],
    color: ['core', 'accent'],
    glow: flat ? 0.25 : 1,
    close: shrinkOut,
  });

  // 6. Film-set dust motes drifting slowly downward across the warm crane sweep (real gravity).
  const moteSize = pix ? keys([0, 0.45], [0.18, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.2], [0.18, 1], [0.78, 0.8], [1, 0.15]);
  const moteAlpha = pix ? undefined : fade(0.15, 0.32);
  fx.sprites({
    name: 'dustMotes',
    sprite: 'mote',
    rate: fx.p.dustMotes * fx.intensity,
    life: [0.55, 1],
    from: { shape: 'box', w: 1.75 * L, h: 1.05 * L, at: [0.15 * L, 0.18 * L] },
    dir: -Math.PI / 2,
    spread: 0.45,
    speed: [0.08 * L, 0.22 * L],
    gravity: 0.72 * L,
    drag: 0.6,
    wobble: calm ? undefined : { amp: 0.08 * scale, freq: 1.2 },
    size: [0.048 * scale, 0.088 * scale],
    sizeOver: moteSize,
    alphaOver: moteAlpha,
    color: ['core', 'primary', 'secondary'],
    glow: flat ? 0.18 : 0.8,
    close: shrinkOut,
  });

  // 7. Ambient studio set light brightening as the crane jib sweeps across the set.
  fx.light({
    name: 'light',
    at: OPEN,
    pos: [0.15 * L, 0.08 * L],
    color: 'primary',
    intensity: (u) => (0.55 + 0.35 * swingVel(u)) * (0.6 + 0.4 * fx.p.pivotGlow),
    radius: L * 2.6,
    close: { alpha: keys([0, 1], [0.2, 0.85], [0.85, 0]) },
  });

  // ---- Closing (when: 'stop'): one soft locking glint ring at the brass pivot as the jib settles.
  if (flat) {
    fx.shape(solidRing, {
      name: 'pivotHinge',
      when: 'stop',
      dur: 0.28,
      pos: pivotPos,
      size: pivotQuad * 1.1,
      color: 'primary',
      color2: 'core',
      glow: 0,
      p: { radius: ramp(0.75, 0.2, ease.inOut), width: ramp(0.1 * chunk, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'pivotHinge',
      when: 'stop',
      dur: 0.32,
      pos: pivotPos,
      size: pivotQuad * 1.15,
      color: 'primary',
      color2: 'core',
      alpha: keys([0, 0.55], [0.25, 0.6], [1, 0]),
      glow: 0.85,
      p: { radius: ramp(0.78, 0.22, ease.inOut), width: ramp(0.1, 0.02, ease.out), bloom: 0.75 },
    });
  }

  // ---- Sound & camera feel
  fx.sound('sparkle', { volume: 0.45, pitch: 0.95 });
  fx.sound('portal', { loop: true, volume: 0.25, pitch: 0.65 });
  fx.sound('whoosh', { when: 'stop', volume: 0.4, pitch: 0.75 });
  if (!calm) {
    fx.feel({ zoom: 0.012 });
  }
}

export default defineEffect({
  id: 'ambient.crane-shot-descent',
  title: 'Crane Shot Descent',
  category: 'ambient',
  kind: 'trail',
  objects: ['pivotHinge', 'jibArm'],
  use: 'A camera crane jib swings smoothly on a gleaming brass pivot hinge across a film set, tracing a warm luminous light ribbon behind its descending gimbal tip.',
  find: {
    en: ['crane shot', 'camera jib', 'brass pivot hinge', 'jib arm sweep', 'film set crane', 'cinema boom trail', 'gimbal descent'],
    zh: ['摇臂镜头', '摄影机摇臂', '黄铜枢轴', '摇臂轨迹', '片场吊臂'],
  },
  events: ['ambient.dust', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.55,
  // At armLength 2.0 and sweepArc 1.8 the rotated jib arm quad (2.63 at pivot [-0.6, -0.3]) and descending beam stay within 4.35 units.
  extentMax: 4.35,
  elemental: true,
  source: 'crane-shot-descent/jib-pivot-glow-hinge',
  params: {
    armLength: { default: 1.35, min: 0.75, max: 2.0, about: 'Reach of the swinging camera jib arm from the brass pivot to the lens tip, in units.' },
    pivotGlow: { default: 1.0, min: 0.25, max: 2.0, about: 'Brightness and size of the gleaming brass pivot hinge and its rotating glint star.' },
    armSpeed: { default: 1, min: 1, max: 3, about: 'Complete descent-and-rise crane sweeps per 2 s cycle; rounded to a whole number so the loop stays seamless.' },
    sweepArc: { default: 1.15, min: 0.45, max: 1.8, about: 'Angular sweep of the crane jib swing in radians; 0.45 is a subtle dip, 1.8 a dramatic full-set descent.' },
    trailWidth: { default: 1.0, min: 0.35, max: 2.0, about: 'Thickness of the warm light ribbon trailing behind the jib tip.' },
    trailLength: { default: 0.34, min: 0.14, max: 0.48, about: 'How long the warm light trail lingers behind the swinging tip, as a share of one sweep cycle.' },
    glints: { default: 7, min: 0, max: 18, about: 'Brass hinge glints twinkling around the crane pivot per second; 0 for none.' },
    dustMotes: { default: 12, min: 0, max: 30, about: 'Film-set dust motes drifting through the crane sweep per second; 0 for none.' },
  },
  variants: {
    goldenStudio: {
      about: 'Warm tungsten soundstage crane: rich brass glow, wide dramatic descent arc and lush golden light trail.',
      colors: ['#ffd166', '#b5651d', '#ff9f1c'],
      params: { pivotGlow: 1.65, sweepArc: 1.55, trailWidth: 1.45, dustMotes: 22 },
    },
    noirDolly: {
      about: 'High-contrast cool silver-cyan night-shoot jib with a slender slow-sweeping trail and no camera beam.',
      colors: ['#a8dadc', '#457b9d', '#f1faee'],
      speed: 0.7,
      params: { pivotGlow: 0.75, trailWidth: 0.65, dustMotes: 6 },
      parts: { cameraBeam: { off: true } },
    },
    actionWhip: {
      about: 'Brisk double-speed stunt crane swinging swiftly in neon magenta-cyan with bright hinge glints.',
      colors: ['#38f2ff', '#5e2bff', '#ff47b8'],
      params: { armSpeed: 2, sweepArc: 1.65, trailLength: 0.36, glints: 15 },
    },
    stageRig: {
      about: 'Wide overhead theatrical gantry rig with long jib reach, broad warm trail and rich floating stage dust.',
      params: { armLength: 1.9, pivotGlow: 1.4, trailWidth: 1.6, dustMotes: 26 },
    },
    brassFanPivot: {
      about: 'A four-point glint turns across the brass pivot of a small standing fan.',
      colors: ['#c18a32', '#693912', '#ffe094'],
      scale: 1.65,
      glow: 0.45,
      params: { armLength: 0.8, pivotGlow: 0.52, sweepArc: 1.75, glints: 6, dustMotes: 0 },
      parts: {
        pivotHinge: { size: 1.9 },
        jibArm: { off: true },
        cameraBeam: { off: true },
        tipTrail: { off: true },
        light: { off: true },
      },
    },
    tabletopJib: {
      about: 'Compact macro studio jib with short arm, gentle dip and quiet minimal sound.',
      params: { armLength: 0.95, pivotGlow: 1.2, sweepArc: 0.7, trailWidth: 1.0, glints: 5, dustMotes: 8 },
      volume: 0.65,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
