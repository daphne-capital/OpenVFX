import { defineEffect, fade, fall, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import {
  hangarJetEngine,
  hoistRoofTruss,
  hoistSteelChain,
} from '../../shapes/tech-engine-hoist-swing.ts';

type Params =
  | 'swingArc'
  | 'linkGlint'
  | 'swayDamping'
  | 'chainLength'
  | 'engineScale'
  | 'trailWidth'
  | 'dustRate';

// Two seconds: exact multiple of 1/3 s (30 drawings in toon at 15 fps, 24 in pixel at 12 fps).
const PERIOD = 2;
const RELEASE = 0.45;
// Pivot Y of the overhead chain-block sheave inside effect coordinates.
const PIVOT_Y = 1.02;

/** Smooth 1-periodic pendulum angle with visible mid-cycle damping envelope controlled by `swayDamping`. */
function swingAngle(u: number, arc: number, damp: number): number {
  const env = 1 - 0.34 * damp * (0.5 - 0.5 * Math.cos(u * TAU + 0.45));
  return arc * Math.cos(u * TAU + 0.35) * env;
}

/** Point along the swinging pendulum at distance `dist` below the roof pivot `(0, PIVOT_Y)`. */
function pendPoint(theta: number, dist: number): Vec2 {
  return [Math.sin(theta) * dist, PIVOT_Y - Math.cos(theta) * dist];
}

/** Shared builder for full-motion and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const arc = fx.p.swingArc;
  const damp = fx.p.swayDamping;
  const glint = fx.p.linkGlint;
  const chainLen = 1.28 * fx.p.chainLength;
  const engQuad = 0.92 * fx.p.engineScale;
  const trussQuad = 1.38;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const solid = flat ? 1 : 0;

  // Per-part recolour handling for parts whose default main role is not `primary`.
  const trussMain = fx.recoloured('roofTruss', true) ? 'primary' : 'secondary';
  const chainMain = fx.recoloured('hoistChain', true) ? 'primary' : 'accent';

  // Pendulum angle across the seamless 2 s loop (calm mode holds a gentle steady hang near vertical).
  const thetaAt = (u: number): number => (calm ? 0.07 : swingAngle(u, arc, damp));
  // Overhead lamp intensity peaks cleanly as the chain swings through top-dead-center (theta near 0).
  const centerLit = (u: number): number => {
    const th = thetaAt(u);
    return 0.35 + 0.65 * Math.exp(-(th * th) / Math.max(0.035, arc * arc * 0.45));
  };
  // Link glint cascade wave smoothly runs down the chain twice per cycle (each time it passes the overhead lamp!).
  const glintWave = (u: number): number => (calm ? 0.38 : (u * 2) % 1);

  // Exact chain quad center (midway down chain) and engine quad center (hanging cleanly below chain hook).
  // Chain runs +0.58..-0.56 (span 1.14) inside hoistSteelChain -> chainQuad = chainLen / 1.14 keeps exact fit + margin!
  const chainQuad = chainLen * 0.88;
  const chainMidDist = chainLen * 0.5;
  // Engine lifting lug sits at local y = +0.46 inside hangarJetEngine -> offset engine center down by 0.46 * engQuad!
  const engDist = chainLen + 0.44 * engQuad;
  const trailDist = engDist + 0.42 * engQuad;

  const chainPos = (u: number): Vec2 => pendPoint(thetaAt(u), chainMidDist);
  const engPos = (u: number): Vec2 => pendPoint(thetaAt(u), engDist);
  // Subtle damped inertial lag on the heavy engine tilt relative to the steel chain.
  const engRot = (u: number): number => {
    const th = thetaAt(u);
    if (calm) return th;
    const vel = -Math.sin(u * TAU + 0.35) * arc * (1 - 0.25 * damp);
    return th - vel * 0.14;
  };

  // Clean release closing curves (everything shrinks/closes cleanly well before release ends).
  const closeSize = keys([0, 1], [0.12, 1.03], [0.54, 0], [1, 0]);
  const closeOpen = keys([0, 1], [0.48, 0], [1, 0]);
  const closeSoftAlpha = flat ? undefined : keys([0, 1], [0.26, 0.85], [0.5, 0], [1, 0]);
  const shapeClose = {
    size: closeSize,
    ...(closeSoftAlpha ? { alpha: closeSoftAlpha } : {}),
    p: { open: closeOpen },
  };

  // ---- 1. Overhead roof truss I-beam, pulley block, and hangar lamp light
  // Truss pivot sits at local (0, 0.15) inside hoistRoofTruss -> place quad so sheave lands at (0, PIVOT_Y).
  const trussPos: Vec2 = [0, PIVOT_Y - 0.15 * trussQuad];
  fx.shape(hoistRoofTruss, {
    name: 'roofTruss',
    pos: trussPos,
    size: trussQuad,
    color: trussMain,
    color2: 'accent',
    color3: 'core',
    glow: flat ? 0 : 0.35,
    p: { glint, open: 1, solid },
    close: shapeClose,
  });
  fx.light({
    name: 'roofTruss',
    pos: [0, PIVOT_Y],
    color: 'accent',
    intensity: (u) => (0.55 + 0.55 * centerLit(u)) * glint,
    radius: 2.8,
    close: { alpha: keys([0, 1], [0.5, 0]) },
  });

  // ---- 2. Curved pendulum swing arc ribbon beneath the heavy engine
  if (fx.p.trailWidth > 0) {
    const ribW = 0.095 * fx.p.trailWidth * (flat ? 1.2 : 1);
    const maxSpan = Math.max(0.32, arc * 1.65 * (1 - 0.15 * damp));
    fx.ribbon({
      name: 'swingTrail',
      path: (s, u) => {
        const cur = thetaAt(u);
        const target = calm ? (s - 0.5) * 0.65 : cur + (s - 0.5) * maxSpan;
        return pendPoint(target, trailDist);
      },
      head: calm ? 0.92 : (u) => 0.78 + 0.18 * Math.abs(Math.sin(u * TAU + 0.35)),
      tail: calm ? 0.08 : (u) => 0.22 - 0.18 * Math.abs(Math.sin(u * TAU + 0.35)),
      width: (u) => ribW * (calm ? 0.78 : 0.62 + 0.38 * (1 - 0.32 * damp * (0.5 - 0.5 * Math.cos(u * TAU + 0.45)))),
      taper: (s) => Math.sin(s * Math.PI) ** 0.7,
      color: ['secondary', 'accent', 'core'],
      alpha: flat ? 1 : 0.86,
      glow: flat ? 0.12 : 0.72,
      segments: 24,
      close: {
        size: keys([0, 1], [0.32, 0]),
        alpha: keys([0, 1], [0.32, 1], [0.34, 0]),
      },
    });
  }

  // ---- 3. Interlocking steel hoist chain catching sequential lamp glints near top-dead-center
  const linkCount = Math.round(5 + 2 * fx.p.chainLength);
  fx.shape(hoistSteelChain, {
    name: 'hoistChain',
    pos: chainPos,
    size: chainQuad,
    rot: thetaAt,
    color: chainMain,
    color2: 'core',
    color3: 'secondary',
    glow: flat ? 0.08 : 0.78,
    p: { links: linkCount, glint, centerLit, wave: glintWave, open: 1, solid },
    close: shapeClose,
  });

  // ---- 4. Heavy suspended turbofan jet engine nacelle & lifting sling bar
  fx.shape(hangarJetEngine, {
    name: 'engineBody',
    pos: engPos,
    size: engQuad,
    rot: engRot,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: flat ? 0 : 0.32,
    p: { lampLit: (u) => centerLit(u) * glint, open: 1, solid },
    close: shapeClose,
  });

  // ---- 5. Sunlit hangar dust motes & metallic chain glint flecks falling with real gravity & wind
  if (fx.p.dustRate > 0) {
    // Longest life 0.5 s divides PERIOD (2 s) cleanly for exact seamless loops.
    fx.sprites({
      name: 'hangarDust',
      sprite: 'mote',
      rate: fx.p.dustRate * fx.intensity * (calm ? 0.45 : 1),
      life: [0.28, 0.5],
      from: { shape: 'box', w: 1.4, h: 1.35, at: [0, PIVOT_Y - chainLen * 0.55] },
      dir: -Math.PI * 0.5,
      spread: Math.PI * 0.85,
      speed: [0.22, 0.75],
      gravity: 1.75,
      drag: 1.5,
      size: [0.052, 0.092],
      sizeOver: pix ? keys([0, 0.5], [0.2, 1], [0.75, 0.7], [1, 0]) : keys([0, 0.2], [0.2, 1], [1, 0]),
      ...(flat ? {} : { alphaOver: fade(0.1, 0.35) }),
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0.16 : 0.9,
      close: { size: keys([0, 1], [0.3, 0]) },
    });

    // Short closing cascade of chain sparks when the hoist stops.
    fx.sprites({
      name: 'hangarDust',
      when: 'stop',
      at: 0.02,
      sprite: 'spark',
      count: Math.max(3, Math.round(fx.p.dustRate * 0.85 * k)),
      life: [0.14, 0.25],
      from: { shape: 'line', from: [0, PIVOT_Y], to: [0, PIVOT_Y - chainLen] },
      dir: Math.PI * 0.5,
      spread: Math.PI * 1.4,
      speed: [0.55, 1.55],
      gravity: 2.6,
      drag: 2.2,
      size: [0.048, 0.078],
      aspect: pix ? [1, 1.35] : [1.8, 3.0],
      sizeOver: fall(0.25),
      ...(flat ? {} : { alphaOver: fall(0.4) }),
      color: ['accent', 'secondary', 'primary'],
      glow: flat ? 0.1 : 0.82,
    });
  }

  // ---- Sound & camera feel
  fx.sound('whoosh', { at: 0.12, volume: 0.42, pitch: 0.72 });
  fx.sound('sparkle', { at: 0.5, volume: 0.36, pitch: 1.18 });
  fx.sound('pop', { when: 'stop', volume: 0.48, pitch: 0.82 });
  if (!calm) {
    fx.feel({ at: 0.06, shake: 0.02 });
    fx.feel({ when: 'stop', shake: 0.03 });
  }
}

export default defineEffect({
  id: 'tech.engine-hoist-swing',
  title: 'Engine Hoist Swing',
  category: 'tech',
  use: 'A heavy turbofan engine hangs from a steel chain block in an overhead hangar roof truss, swinging in a slow damped pendulum arc as each steel chain link catches the lamp light.',
  find: {
    en: [
      'engine hoist',
      'chain hoist',
      'hangar',
      'jet engine',
      'turbofan',
      'pendulum swing',
      'steel chain',
      'roof truss',
      'pulley block',
    ],
    zh: ['发动机吊机', '链条葫芦', '机库吊装', '涡扇引擎', '钢链摆动', '桁架吊车', '链环反光'],
  },
  events: ['ui.target', 'objective', 'ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.12,
  extent: 2.5,
  // At chainLength 1.42, engineScale 1.45 and swingArc 0.78 the swinging engine and arc reach ~3.5 units.
  extentMax: 3.6,
  source: 'engine-hoist-swing/hoist-chain-link-counterweight',
  params: {
    swingArc: {
      default: 0.42,
      min: 0.15,
      max: 0.78,
      about: 'Maximum pendulum swing angle of the hanging engine in radians; 0.15 is a subtle sway, 0.78 a wide arc.',
    },
    linkGlint: {
      default: 1,
      min: 0.3,
      max: 1.85,
      about: 'Brightness and intensity of the overhead lamp glints catching each steel chain link near top center.',
    },
    swayDamping: {
      default: 1,
      min: 0.2,
      max: 2,
      about: 'How strongly mechanical damping eases out the swing energy across each cycle.',
    },
    chainLength: {
      default: 1,
      min: 0.68,
      max: 1.42,
      about: 'Length of the steel hoist chain suspending the engine beneath the overhead roof truss.',
    },
    engineScale: {
      default: 1,
      min: 0.68,
      max: 1.45,
      about: 'Overall size of the heavy suspended turbofan nacelle and steel spreader sling bar.',
    },
    trailWidth: {
      default: 1,
      min: 0,
      max: 1.8,
      about: 'Width of the curved pendulum swing arc ribbon beneath the engine; 0 for none.',
    },
    dustRate: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Hangar dust motes and chain glint specks drifting down through the lamp beam per second; 0 for none.',
    },
  },
  variants: {
    sodiumHangar: {
      about: 'Warm sodium-lamp maintenance bay with golden chain glints, a wide swing arc and rich drifting dust.',
      colors: ['#ffaa33', '#9e4e18', '#fff0a6'],
      params: { swingArc: 0.65, linkGlint: 1.6, dustRate: 18 },
    },
    blueprintBay: {
      about: 'Crisp cyan-and-steel technical hangar view with a long chain, heavy damping and bold swing arc.',
      colors: ['#38d8ff', '#2b54d4', '#d8f8ff'],
      params: { chainLength: 1.28, swayDamping: 1.7, trailWidth: 1.65, dustRate: 6 },
    },
    heavyRig: {
      about: 'Oversized industrial engine swinging slowly on a stout short chain with weighty inertia.',
      colors: ['#ff683b', '#52627a', '#ffd24d'],
      params: { engineScale: 1.38, chainLength: 0.78, swingArc: 0.3, linkGlint: 1.35 },
      speed: 0.75,
      pitch: 0.8,
    },
    quietStand: {
      about: 'A compact engine gently breathing near vertical with no arc ribbon or loose hangar dust.',
      params: { swingArc: 0.18, engineScale: 0.78, trailWidth: 0, dustRate: 0 },
      volume: 0.55,
      shake: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
