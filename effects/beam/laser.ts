import { bump, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle, Vec2 } from '../../core/index.ts';
import { burst, disc, glow } from '../../shapes/basic.ts';
import { laserBeam } from '../../shapes/laser.ts';

type Params = 'width' | 'range' | 'flicker' | 'core' | 'shimmer' | 'emitter' | 'splash' | 'impact';

// One second: a whole number of drawings in every stepped theme (15 at 15 fps toon, 12 at 12 fps pixel).
const PERIOD = 1;
// The beam shoots out from the emitter to the target in 0.1 s, then holds seamlessly.
const OPEN = 0.1;
// Snappy laser shut-off: the outer body thins away first, leaving a hot hairline that vanishes cleanly before the end.
const RELEASE = 0.32;
// Real forces on impact sparks, so a top-down game (gravity: 0) or breeze (wind) moves them naturally.
const SPARK_GRAVITY = 8.5;
const SPARK_DRAG = 2.3;

/** Shared builder for full and reduced-motion versions; `calm` removes edge flicker, camera shake and busy shimmer. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  // Flat and pixel themes get slightly chunkier beam weight so the body and core read boldly without soft glow.
  const weight = 1 + 0.24 * (chunk - 1);
  const baseW = fx.p.width * k * weight;
  const flick0 = calm ? 0 : fx.p.flicker;
  const shimmer0 = calm ? fx.p.shimmer * 0.3 : fx.p.shimmer;
  const emitterR = (0.18 + baseW * 0.68) * fx.p.emitter;
  const impactR = (0.2 + baseW * 0.74) * fx.p.impact;

  // Live beam geometry: aims at fx.target when the game calls handle.aim(), otherwise along +x to fx.p.range.
  const tip = (): Vec2 => fx.target ?? [fx.p.range, 0];
  const beamMid = (): Vec2 => {
    const [tx, ty] = tip();
    return [tx * 0.5, ty * 0.5];
  };
  const beamLen = (): number => {
    const [tx, ty] = tip();
    return Math.max(0.2, Math.hypot(tx, ty));
  };
  const beamAng = (): number => {
    const [tx, ty] = tip();
    return Math.atan2(ty, tx);
  };
  // Live inputs: games can pulse width or flicker while the beam is held via handle.set().
  const liveW = (): number => Math.max(0.04, Math.min(1.8, fx.input('width', fx.p.width))) * k * weight;
  const liveFlicker = (): number => (calm ? 0 : Math.max(0, Math.min(2.5, fx.input('flicker', fx.p.flicker))));

  // Generous quad margins around the beam so soft glows never clip against the quad border.
  const padX = Math.max(0.5, baseW * 1.9 + 0.25);
  const beamHh = Math.max(0.65, baseW * 3 + 0.32);
  const beamHw = (): number => beamLen() * 0.5 + padX;

  // Closing curves over RELEASE (0 at stop, 1 at end). The outer body thins away first, then the hot core holds a
  // brief razor hairline before vanishing cleanly; in pixel themes it finishes one step earlier so no lone bar lingers.
  const bodyEnd = pixel ? 0.54 : 0.62;
  const coreEnd = pixel ? 0.66 : 0.74;
  const bodyThin = keys([0, 1], [0.16, 0.7], [bodyEnd * 0.76, 0.14], [bodyEnd, 0]);
  const bodyQuad = keys([0, 1], [bodyEnd, 1], [bodyEnd + 0.04, 0]);
  const coreThin = keys([0, 1], [0.22, 0.86], [coreEnd * 0.78, 0.2], [coreEnd, 0]);
  const coreQuad = keys([0, 1], [coreEnd, 1], [coreEnd + 0.04, 0]);
  const haloOut = keys([0, 1], [0.38, 0.32], [bodyEnd + 0.04, 0]);
  const shimOut = keys([0, 1], [0.35, 0]);
  const shimQuad = keys([0, 1], [0.35, 1], [0.4, 0]);
  // Emitter and impact orbs shrink in lockstep with the closing filament so no stray end-dots outlive the beam.
  const orbClose = keys([0, 1], [0.12, 1.04], [bodyEnd, 0.24], [coreEnd - 0.02, 0]);
  const softAlphaOut = keys([0, 1], [0.5, 0.2], [coreEnd - 0.02, 0]);
  const sparkClose = { size: keys([0, 1], [0.45, 0]) };

  // Opening hand-off: opening runs 0 -> OPEN with scroll (u - 1) * OPEN / PERIOD so it lands at U_eff = 0 where the
  // standing loop starts, with zero phase jump.
  const introScroll = (u: number): number => (u - 1) * (OPEN / PERIOD);
  const introReach = ramp(0.04, 1, ease.outCubic);
  const commonBeam = {
    len: beamLen,
    width: liveW,
    flicker: liveFlicker,
    shimmer: shimmer0,
    core: fx.p.core,
    halo: soft ? 1 : 0,
  };

  // ---- 1. Beam body: wider band of primary/secondary colour whose edges ripple and flicker
  fx.shape(laserBeam, {
    name: 'beam', loop: false, dur: OPEN, pos: beamMid, size: [beamHw, beamHh], rot: beamAng,
    color: 'primary', color2: 'secondary', glow: soft ? 0.75 : 0.15,
    p: { ...commonBeam, reach: introReach, scroll: introScroll, layer: 0 },
    close: { size: bodyQuad, p: { width: bodyThin, halo: haloOut } },
  });
  fx.shape(laserBeam, {
    name: 'beam', at: OPEN, pos: beamMid, size: [beamHw, beamHh], rot: beamAng,
    color: 'primary', color2: 'secondary', glow: soft ? 0.75 : 0.15,
    p: { ...commonBeam, reach: 1, scroll: 0, layer: 0 },
    close: { size: bodyQuad, p: { width: bodyThin, halo: haloOut } },
  });

  // ---- 2. Shimmer: faint traveling energy waves along the band, sitting cleanly over the body and under the hot core
  fx.shape(laserBeam, {
    name: 'shimmer', at: OPEN, pos: beamMid, size: [beamHw, beamHh], rot: beamAng,
    color: 'core', color2: 'primary', glow: soft ? 0.9 : 0.25,
    p: { ...commonBeam, reach: 1, scroll: 0, layer: 2 },
    close: { size: shimQuad, p: { shimmer: shimOut } },
  });

  // ---- 3. Hot core line: narrow white-hot inner filament riding uninterrupted down the centre of the beam
  fx.shape(laserBeam, {
    name: 'core', loop: false, dur: OPEN, pos: beamMid, size: [beamHw, beamHh], rot: beamAng,
    color: 'core', color2: 'primary', glow: soft ? 0.95 : 0.2,
    p: { ...commonBeam, reach: introReach, scroll: introScroll, layer: 1 },
    close: { size: coreQuad, p: { width: coreThin, halo: haloOut } },
  });
  fx.shape(laserBeam, {
    name: 'core', at: OPEN, pos: beamMid, size: [beamHw, beamHh], rot: beamAng,
    color: 'core', color2: 'primary', glow: soft ? 0.95 : 0.2,
    p: { ...commonBeam, reach: 1, scroll: 0, layer: 1 },
    close: { size: coreQuad, p: { width: coreThin, halo: haloOut } },
  });

  // Soft-light themes also get luminous shimmer streaks gliding rapidly along the shaft.
  if (soft) {
    const shimmerRate = shimmer0 > 0 ? Math.round((8 + 10 * shimmer0) * fx.intensity) : 0;
    fx.sprites({
      name: 'shimmer', at: OPEN, sprite: 'spark', rate: shimmerRate, life: [0.18, 0.25],
      size: [Math.max(0.03, baseW * 0.11), Math.max(0.05, baseW * 0.18)],
      aspect: [4.5, 8],
      sizeOver: bump(0.42), alpha: 0.6, alphaOver: bump(0.42),
      color: ['core', 'accent', 'primary'], glow: 1, close: sparkClose,
      each: (p: Particle) => {
        const [tx, ty] = tip();
        const len = Math.max(0.2, Math.hypot(tx, ty));
        const ang = Math.atan2(ty, tx);
        const c = Math.cos(ang);
        const s = Math.sin(ang);
        const along = (0.06 + 0.88 * p.u) * len;
        const off = (p.r[0] - 0.5) * liveW() * 0.48;
        p.x = along * c - off * s;
        p.y = along * s + off * c;
        p.rot = ang;
      },
    });
  }

  // ---- 4. Emitter: glowing energy ball and ignition flare on the gun or hand origin
  const emitPulse = (u: number): number => 1 + flick0 * 0.12 * Math.sin(u * TAU * 4);
  if (soft) {
    fx.shape(glow, {
      name: 'emitter', size: (u) => emitterR * 2.4 * emitPulse(u), color: 'primary', color2: 'core', glow: 1,
      alpha: (u) => 0.78 + flick0 * 0.12 * Math.sin(u * TAU * 5), p: { radius: 0.92, power: 2.0 },
      close: { size: orbClose, alpha: softAlphaOut },
    });
  }
  // Brief ignition star drawn behind the orb so its spikes radiate outward cleanly in flat themes.
  if (!calm) {
    fx.shape(burst, {
      name: 'emitter', loop: false, dur: 0.15,
      size: ramp(emitterR * 3.15, emitterR * 0.65, ease.outCubic), rot: fx.rand.angle(),
      color: 'primary', color2: 'core', glow: soft ? 0.95 : 0.2,
      alpha: soft ? fall(0.25, ease.out) : 1,
      p: { radius: 0.62, spikes: 7, sharp: 2.3, inner: 0.28, jitter: 0.4 },
    });
  }
  fx.shape(disc, {
    name: 'emitter', size: (u) => emitterR * 1.48 * emitPulse(u), color: 'primary', color2: 'core',
    glow: soft ? 0.85 : 0.2,
    p: { radius: 0.54, bloom: soft ? 0.92 : 0 },
    close: { size: orbClose },
  });
  fx.light({
    name: 'emitter', pos: [0, 0], color: 'primary',
    intensity: (u) => (0.95 + flick0 * 0.22 * Math.sin(u * TAU * 4)) * fx.intensity,
    radius: Math.max(1.6, emitterR * 7),
    close: { alpha: orbClose },
  });

  // ---- 5. Impact: hot contact glow and sizzling flare at the far end, sliding live with handle.aim()
  const hitPulse = (u: number): number => 1 + flick0 * 0.15 * Math.sin(u * TAU * 6 + 1.1);
  if (soft) {
    fx.shape(glow, {
      name: 'impact', at: OPEN, pos: tip, size: (u) => impactR * 2.5 * hitPulse(u),
      color: 'primary', color2: 'core', glow: 1,
      alpha: (u) => 0.82 + flick0 * 0.14 * Math.sin(u * TAU * 6), p: { radius: 0.92, power: 1.9 },
      close: { size: orbClose, alpha: softAlphaOut },
    });
  }
  // Crackling contact star sits behind the hot disc so its spikes frame the hit point without scribbling across it.
  if (!calm) {
    fx.shape(burst, {
      name: 'impact', at: OPEN, pos: tip,
      size: (u) => impactR * (2.25 + 0.48 * flick0 * Math.sin(u * TAU * 5)) * (pixel ? 0.95 : 1),
      rot: (u) => u * TAU,
      color: 'primary', color2: 'core', glow: soft ? 0.9 : 0.15,
      alpha: soft ? 0.85 : 1,
      p: { radius: 0.60, spikes: 6, sharp: 2.4, inner: 0.3, jitter: 0.42 },
      close: { size: orbClose },
    });
  }
  fx.shape(disc, {
    name: 'impact', at: OPEN, pos: tip, size: (u) => impactR * 1.42 * hitPulse(u),
    color: 'primary', color2: 'core', glow: soft ? 0.9 : 0.2,
    p: { radius: 0.54, bloom: soft ? 0.95 : 0 },
    close: { size: orbClose },
  });
  // LightSpec.pos is static in core/types.ts, so the impact light sits at the default aim point.
  fx.light({
    name: 'impact', at: OPEN, pos: [fx.p.range, 0], color: 'primary',
    intensity: (u) => (1.15 + flick0 * 0.25 * Math.sin(u * TAU * 5)) * fx.intensity,
    radius: Math.max(2, impactR * 8),
    close: { alpha: orbClose },
  });

  // ---- 6. Sparks: lively splash spraying back off the target under real gravity and wind
  const placeSpark = (p: Particle): void => {
    const [tx, ty] = tip();
    if (ty === 0 && tx >= 0) {
      p.x += tx;
      return;
    }
    const ang = Math.atan2(ty, tx);
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const decay = Math.exp(-SPARK_DRAG * p.age);
    const d = (1 - decay) / SPARK_DRAG;
    const g = (p.age - d) / SPARK_DRAG;
    const gx = fx.look.wind;
    const gy = -SPARK_GRAVITY * fx.look.gravity + fx.look.lift;
    const lx = p.x - gx * g;
    const ly = p.y - gy * g;
    p.x = tx + lx * c - ly * s + gx * g;
    p.y = ty + lx * s + ly * c + gy * g;
    const lvx = p.vx - gx * d;
    const lvy = p.vy - gy * d;
    const vx = lvx * c - lvy * s + gx * d;
    const vy = lvx * s + lvy * c + gy * d;
    p.vx = vx;
    p.vy = vy;
    p.rot = Math.atan2(vy, vx);
  };

  const spd = calm ? 0.6 : 1;
  const sparkSize: readonly [number, number] = [0.064 * Math.sqrt(chunk), 0.105 * Math.sqrt(chunk)];
  // Continuous spray while the beam holds on target. Max life 0.5 s divides PERIOD (1 s) cleanly.
  fx.sprites({
    name: 'sparks', at: OPEN, sprite: 'spark', rate: fx.p.splash * fx.intensity, life: [0.22, 0.5],
    from: { shape: 'point' }, dir: Math.PI, spread: 2.75, speed: [3.0 * spd, 7.2 * spd],
    drag: SPARK_DRAG, gravity: SPARK_GRAVITY,
    size: sparkSize, aspect: pixel ? [1.8, 2.8] : [2.8, 5.2],
    sizeOver: fall(0.35), alphaOver: fade(0.04, 0.28),
    color: ['core', 'primary', 'secondary'], glow: 1,
    close: sparkClose, each: placeSpark,
  });
  // Hot ember motes popping out of the hit spot alongside the streaks.
  const emberRate = fx.p.splash > 0 ? fx.p.splash * 0.35 * fx.intensity : 0;
  fx.sprites({
    name: 'sparks', at: OPEN, sprite: 'mote', rate: emberRate, life: [0.2, 0.5],
    from: { shape: 'point' }, dir: Math.PI, spread: 2.9, speed: [1.8 * spd, 4.6 * spd],
    drag: SPARK_DRAG, gravity: SPARK_GRAVITY,
    size: [0.06 * Math.sqrt(chunk), 0.095 * Math.sqrt(chunk)],
    sizeOver: fall(0.32), alphaOver: fade(0.05, 0.35),
    color: ['core', 'primary', 'secondary'], glow: 1,
    close: sparkClose, each: placeSpark,
  });
  // Initial impact pop right as the opening beam strikes the target at OPEN.
  const initBurst = fx.p.splash > 0 ? Math.round(fx.p.splash * 0.45 * k) : 0;
  fx.sprites({
    name: 'sparks', loop: false, at: OPEN, sprite: 'spark', count: initBurst, emit: 0.03, life: [0.2, 0.42],
    from: { shape: 'point' }, dir: Math.PI, spread: 2.85, speed: [3.4 * spd, 7.6 * spd],
    drag: SPARK_DRAG, gravity: SPARK_GRAVITY,
    size: sparkSize, aspect: pixel ? [1.8, 2.8] : [2.8, 5.2],
    sizeOver: fall(0.3), alphaOver: fade(0.04, 0.3),
    color: ['core', 'primary', 'secondary'], glow: 1,
    close: sparkClose, each: placeSpark,
  });

  // ---- Sound & camera feel
  fx.sound('zap', { volume: 0.7, pitch: 1.15 });
  fx.sound('charge', { loop: true, volume: 0.45, pitch: 1.1 });
  fx.sound('whoosh', { when: 'stop', volume: 0.35, pitch: 1.4 });
  if (!calm) {
    fx.feel({ shake: 0.12, zoom: 0.015 });
  }
}

export default defineEffect({
  id: 'beam.laser',
  title: 'Laser beam',
  category: 'beam',
  use: 'A continuous beam fired from a gun, turret or hand to a live aim point; place it at the emitter, aim with handle.aim() and call stop() when firing ends.',
  find: {
    en: ['laser', 'laser beam', 'beam', 'ray', 'continuous beam', 'laser gun', 'energy beam', 'cutting beam', 'laser sight'],
    zh: ['激光', '激光束', '射线', '持续光束', '能量光束', '激光枪'],
  },
  events: [],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  extent: 3.7,
  // At range 10 (with center at [2.5, 0]) and max impact/width, the beam and splash reach ~9.6 units.
  extentMax: 9.6,
  center: [2.5, 0],
  elemental: true,
  params: {
    width: {
      default: 0.34, min: 0.1, max: 0.72,
      about: 'Full width of the beam body in units; 0.34 is a rifle laser, 0.72 a heavy cutter. Also driven live with handle.set("width", n).',
    },
    range: {
      default: 5, min: 2, max: 10,
      about: 'Length along +x in units when the game has not set a live aim point with handle.aim().',
    },
    flicker: {
      default: 0.65, min: 0, max: 1.5,
      about: 'How strongly the beam edges ripple and flicker; 0 holds a steady bar. Also driven live with handle.set("flicker", n).',
    },
    core: {
      default: 0.38, min: 0.12, max: 0.72,
      about: 'Width of the white-hot inner line as a share of the beam body.',
    },
    shimmer: {
      default: 1, min: 0, max: 2.5,
      about: 'Strength and density of the energy shimmer gliding along the band; 0 leaves a plain beam.',
    },
    emitter: {
      default: 1, min: 0.3, max: 2.2,
      about: 'Size of the glowing ball and ignition flare on the emitter.',
    },
    splash: {
      default: 24, min: 0, max: 55,
      about: 'Impact sparks spraying per second where the beam hits; 0 leaves only the contact glow.',
    },
    impact: {
      default: 1, min: 0.3, max: 2.2,
      about: 'Size of the hot contact light and flare at the far end of the beam.',
    },
  },
  variants: {
    sight: {
      about: 'A thin crimson targeting sight with steady edges, a pinpoint emitter and no impact sparks.',
      colors: ['#ff2a40', '#8c081a', '#ff9aa8'],
      params: { width: 0.12, flicker: 0, core: 0.55, shimmer: 0, emitter: 0.45, impact: 0.5, splash: 0 },
      parts: { shimmer: { off: true }, sparks: { off: true } },
      volume: 0.3, shake: 0,
    },
    cutter: {
      about: 'A heavy amber industrial cutting beam with fiercely rippling edges, a blazing hotspot and a shower of sparks.',
      colors: ['#ff8a1f', '#b33000', '#ffe36e'],
      params: { width: 0.58, flicker: 1.3, core: 0.46, shimmer: 1.8, emitter: 1.4, impact: 1.6, splash: 50 },
      shake: 1.6, pitch: 0.8,
    },
    disruptor: {
      about: 'An unstable acid-green disruptor with rapid shimmer pulses, jagged flickering edges and a narrow core.',
      colors: ['#5cff47', '#0f7a24', '#d8ff7a'],
      params: { width: 0.44, flicker: 1.45, core: 0.18, shimmer: 2.3, splash: 32 },
      speed: 1.25, pitch: 1.25,
    },
    sniper: {
      about: 'A long ice-blue precision beam with a crisp high-focus core and tight emitter glow.',
      colors: ['#47d1ff', '#1b5cff', '#e8fbff'],
      params: { range: 9, width: 0.2, flicker: 0.25, core: 0.58, shimmer: 1.5, emitter: 0.7, impact: 0.9, splash: 14 },
      pitch: 1.3,
    },
    void: {
      about: 'A deep violet energy beam with a broad, calm core and glowing shimmer that leaves no sparks where it hits.',
      colors: ['#9b4dff', '#3b0b8c', '#e5b8ff'],
      params: { width: 0.4, flicker: 0.35, core: 0.6, shimmer: 2, emitter: 1.3, impact: 1.2, splash: 0 },
      parts: { sparks: { off: true } },
      pitch: 0.75,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
