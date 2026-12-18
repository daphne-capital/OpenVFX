import { bump, defineEffect, ease, fade, fall, keys, pulse, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { driftSkids } from '../../shapes/drift-skids.ts';

type Params = 'wheelSpacing' | 'density' | 'markFade' | 'smokeSize' | 'driftSpeed' | 'curve' | 'rubber' | 'sparks';

// Three seconds: a whole number of frames at 12 fps (36) and 15 fps (45); smoke life 1.5 s, rubber 0.5 s and sparks 0.3 s all divide it cleanly.
const PERIOD = 3;
// Release window after stop(): smoke dissipates quickly while skid marks linger and fade over up to 2 s.
const RELEASE = 2;
const OPEN = 0.25;
const BACK = Math.PI;
const WHEEL_UV = 0.72;

function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const k = Math.sqrt(fx.intensity);

  const halfSpace = fx.p.wheelSpacing * 0.5;
  const spd = (calm ? 0.55 : 1) * fx.p.driftSpeed;
  const smk = fx.p.smokeSize;
  const curve = calm ? fx.p.curve * 0.45 : fx.p.curve;
  const markNorm = Math.max(0.28, Math.min(1, fx.p.markFade / RELEASE));

  // Skid quad sizing: keep wheel axle exactly at x = 0 (uv.x = WHEEL_UV) and ensure tracks stay well inside uv (-1..1).
  const quadW = 1.9 + 0.5 * spd;
  const curveUnits = curve * 1.75;
  const trackUnits = Math.min(0.28, 0.17 + 0.04 * smk);
  const quadH = halfSpace + Math.abs(curveUnits) + trackUnits + 0.48;
  const quadPos: readonly [number, number] = [-WHEEL_UV * quadW, 0];

  const skidParams = {
    spacing: halfSpace / quadH,
    trackW: trackUnits / quadH,
    curve: curveUnits / quadH,
    fade: markNorm,
    scroll: calm ? 0 : 6,
    heat: calm ? 0.45 : 0.88,
    flat: flat ? 1 : 0,
  };

  // Close curves for skid marks over the 2 s release: marks hold briefly, then retract/thin cleanly to zero by markFade seconds.
  const endShare = Math.max(0.22, Math.min(0.9, fx.p.markFade / RELEASE));
  const closeQuad = (e: number): number => (e >= endShare ? 0 : 1);
  const closeSkidW = (e: number): number => {
    const u = Math.min(1, e / endShare);
    if (u >= 0.96) return 0;
    return 1 - ease.in(u);
  };
  const closeSkidSpan = (e: number): number => {
    const u = Math.min(1, e / endShare);
    return 1 - 0.65 * ease.in(u);
  };
  const closeSkidAlpha = (e: number): number => {
    const u = Math.min(1, e / endShare);
    return 1 - ease.out(u);
  };

  // ---- 1. Ground skid marks behind both rear wheels (opening lay-down, then seamless standing tracks)
  fx.shape(driftSkids, {
    name: 'skids', space: 'ground', loop: false, dur: OPEN, pos: quadPos, size: [quadW, quadH],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: soft ? 0.25 : 0, alpha: 1,
    p: { ...skidParams, scroll: 0, fade: ramp(0.08, markNorm, ease.outCubic) },
  });
  fx.shape(driftSkids, {
    name: 'skids', space: 'ground', at: OPEN, pos: quadPos, size: [quadW, quadH],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: soft ? 0.25 : 0, alpha: 1,
    p: skidParams,
    close: flat
      ? { size: closeQuad, p: { trackW: closeSkidW, fade: closeSkidSpan } }
      : { size: closeQuad, p: { trackW: closeSkidW }, alpha: closeSkidAlpha },
  });

  // Drift direction angle follows the corner curve so billowing smoke sweeps along the skid path.
  const driftDir = BACK - curve * 0.48;
  const wheels: readonly number[] = [halfSpace, -halfSpace];

  // Smoke and debris shrink away cleanly after stop() while skid marks linger on the road.
  const stopSmoke = { size: keys([0, 1], [0.28, 0]) };
  const stopDebris = { size: keys([0, 1], [0.16, 0]) };
  const smokeSizeCurve = flat
    ? keys([0, 0.34], [0.28, 1.05], [0.76, 1.28], [1, 0.14])
    : keys([0, 0.3], [0.32, 1.05], [1, 1.82]);
  const smokeAlpha = flat ? 1 : 0.8;
  const smokeColors: readonly Role[] = ['primary', 'accent', 'secondary', 'primary'];
  const heatColors: readonly Role[] = ['core', 'accent', 'primary'];

  for (const wy of wheels) {
    // ---- 2. Thick billowing tyre smoke pouring from each rear wheel (longest life 1.5 s divides 3 s period)
    fx.sprites({
      name: 'smoke', loop: false, sprite: 'puff', count: Math.max(2, Math.round(fx.p.density * 0.16 * k)),
      emit: 0.18, life: [0.65, 1.05], from: { shape: 'disc', r: 0.14, at: [0, wy] },
      dir: driftDir, spread: 0.62, speed: [2.1 * spd, 3.4 * spd], drag: 1.05, gravity: -0.62,
      size: [0.26 * smk, 0.42 * smk], sizeOver: smokeSizeCurve, rot: [0, 6.28], spin: calm ? 0 : [-1.4, 1.4],
      color: smokeColors, alpha: smokeAlpha, alphaOver: fade(0.08, 0.36), glow: soft ? 0.2 : 0,
    });
    fx.sprites({
      name: 'smoke', sprite: 'puff', rate: fx.p.density * 0.5 * fx.intensity, life: [0.9, 1.5],
      from: { shape: 'disc', r: 0.15, at: [0, wy] },
      dir: driftDir, spread: 0.58, speed: [2.15 * spd, 3.55 * spd], drag: 0.98, gravity: -0.65,
      size: [0.28 * smk, 0.46 * smk], sizeOver: smokeSizeCurve, rot: [0, 6.28], spin: calm ? 0 : [-1.6, 1.6],
      wobble: calm ? undefined : { amp: 0.2, freq: 1.15 },
      color: smokeColors, alpha: smokeAlpha, alphaOver: fade(0.1, 0.38), glow: soft ? 0.2 : 0,
      close: stopSmoke,
    });

    // ---- 3. Hot dense friction plume right at the scorching tyre contact patch (life 0.5 s divides 3 s period)
    fx.sprites({
      name: 'heat', sprite: flat ? 'puff' : 'mote', rate: Math.max(2, fx.p.density * 0.34 * fx.intensity), life: [0.3, 0.5],
      from: { shape: 'disc', r: 0.1, at: [-0.05, wy] },
      dir: driftDir, spread: 0.42, speed: [1.9 * spd, 3.2 * spd], drag: 1.8, gravity: -0.4,
      size: [0.14 * smk, 0.24 * smk], sizeOver: bump(0.26), rot: [0, 6.28], spin: calm ? 0 : [-2, 2],
      color: heatColors, alpha: flat ? 1 : 0.82, alphaOver: fade(0.08, 0.42), glow: soft ? 0.8 : 0.25,
      close: stopDebris,
    });

    // ---- 4. Torn rubber specks & road grit flicking backward and arcing down under gravity (life 0.5 s divides 3 s)
    const rubberRate = fx.p.rubber * 0.5 * fx.intensity;
    if (rubberRate > 0) {
      fx.sprites({
        name: 'rubber', sprite: 'shard', rate: rubberRate, life: [0.3, 0.5],
        from: { shape: 'point', at: [-0.04, wy] },
        dir: driftDir - 0.38, spread: 0.68, speed: [3.4 * spd, 5.8 * spd], drag: 1.75, gravity: 5.8,
        size: [0.068, 0.115], sizeOver: fall(0.45), rot: [0, 6.28], spin: calm ? 0 : [-7, 7],
        color: ['accent', 'secondary', 'dark'], alpha: 1, alphaOver: fade(0.05, 0.32), glow: 0,
        close: stopDebris,
      });
    }

    // ---- 5. Hot friction sparks flicking off the tyres/rims during hard drift (life 0.3 s divides 3 s)
    const sparkRate = (calm ? 0.35 : 1) * fx.p.sparks * 0.5 * fx.intensity;
    if (sparkRate > 0) {
      fx.sprites({
        name: 'sparks', sprite: 'spark', rate: sparkRate, life: [0.15, 0.3],
        from: { shape: 'point', at: [0, wy] },
        dir: driftDir - 0.18, spread: 0.48, speed: [4.0 * spd, 6.8 * spd], drag: 2.4, gravity: 3.4,
        size: [0.05, 0.082], aspect: [2.6, 4.6], sizeOver: fall(0.3),
        color: ['core', 'accent', 'primary'], alpha: 1, alphaOver: fade(0.05, 0.35), glow: soft ? 0.95 : 0.35,
        close: stopDebris,
      });
    }
  }

  // ---- 6. Warm friction light at the rear tyres, fading cleanly on stop
  fx.light({
    name: 'light', pos: [-0.25, 0], color: 'accent',
    intensity: (u) => 0.45 + 0.18 * pulse(2)(u),
    radius: 1.8 + halfSpace * 1.5,
    close: { alpha: keys([0, 1], [0.32, 0]) },
  });

  // ---- Feel & sound: initial traction-break thump and continuous tyre-scrub hiss that stops cleanly on stop()
  fx.feel({ at: 0.02, shake: 0.07 * Math.min(1.5, fx.intensity) });
  fx.sound('pop', { at: 0, pitch: 0.65, volume: 0.34 });
  fx.sound('whoosh', { loop: true, pitch: 0.72 + 0.08 * spd, volume: 0.52 });
}

export default defineEffect({
  id: 'vehicle.drift-smoke',
  title: 'Drift smoke',
  category: 'vehicle',
  kind: 'vapour',
  objects: [],
  use: 'Thick tyre smoke billows from both rear wheels with curved ground skid marks and flicking rubber while a car drifts or brakes hard; place at the rear axle facing the car direction and stop when traction returns.',
  find: {
    en: ['drift smoke', 'tyre smoke', 'tire smoke', 'skid marks', 'burnout', 'powerslide', 'car drift', 'braking smoke', 'rubber marks'],
    zh: ['漂移烟雾', '轮胎烟', '刹车痕', '胎印', '烧胎', '甩尾烟雾', '赛车漂移'],
  },
  events: ['slide'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  extent: 2.8,
  center: [-1.6, 0.15],
  extentMax: 3.8,
  params: {
    wheelSpacing: {
      default: 0.9, min: 0.35, max: 1.8,
      about: 'Distance between the left and right rear tyres in units; 0.9 suits a compact car.',
    },
    density: {
      default: 26, min: 8, max: 48,
      about: 'Billowing smoke puffs poured per second across both rear tyres.',
    },
    markFade: {
      default: 1.5, min: 0.45, max: 1.95,
      about: 'Seconds the tyre skid marks linger after stopping, and how far they trail behind while sliding.',
    },
    smokeSize: {
      default: 1, min: 0.55, max: 1.7,
      about: 'Size multiplier of the billowing smoke clouds; 1.7 produces thick burnout plumes.',
    },
    driftSpeed: {
      default: 1, min: 0.5, max: 1.7,
      about: 'How fast smoke and rubber stream behind the tyres, as a share of the usual drift speed.',
    },
    curve: {
      default: 0.25, min: -0.45, max: 0.45,
      about: 'How sharply the dual skid marks curve sideways: 0 is straight braking, positive curves up, negative curves down.',
    },
    rubber: {
      default: 12, min: 0, max: 30,
      about: 'Small rubber specks flicked off the tyres per second; 0 for none.',
    },
    sparks: {
      default: 8, min: 0, max: 24,
      about: 'Hot friction sparks flicking off the tyres per second; 0 for none.',
    },
  },
  variants: {
    burnout: {
      about: 'A thick stationary burnout: huge golden-amber smoke plumes, straight dark skid marks and dense flung rubber.',
      colors: ['#ffb84d', '#6e4a2e', '#ff5722'],
      params: { density: 38, smokeSize: 1.55, driftSpeed: 0.6, curve: 0, rubber: 24, sparks: 14 },
    },
    cyberDrift: {
      about: 'A neon arcade powerslide: electric magenta and violet smoke with bright cyan sparks and a deep corner curve.',
      colors: ['#ff2d95', '#5a2dff', '#3cf0ff'],
      params: { curve: 0.4, density: 28, sparks: 20, driftSpeed: 1.4 },
    },
    dirtSlide: {
      about: 'A dusty rally powerslide on gravel: warm ochre dust clouds, heavy flung grit and no glowing sparks or heat.',
      colors: ['#d9a86c', '#7a5430', '#f2d399'],
      params: { density: 26, smokeSize: 1.25, rubber: 26, sparks: 0, markFade: 0.9 },
      parts: { heat: { off: true } },
    },
    brakeLock: {
      about: 'A hard straight emergency brake: long-lingering straight skid marks with modest smoke and no friction sparks.',
      params: { curve: 0, markFade: 1.9, density: 10, smokeSize: 0.75, rubber: 8, sparks: 0 },
      speed: 1.15,
    },
    kart: {
      about: 'A tight cartoon go-kart drift: narrow wheel spacing, punchy puffs, bright mini-turbo sparks and a sharp opposite bend.',
      colors: ['#35c8ff', '#ff7b29', '#ffe14d'],
      params: { wheelSpacing: 0.48, smokeSize: 0.78, curve: -0.38, sparks: 18, density: 16 },
      pitch: 1.25,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
