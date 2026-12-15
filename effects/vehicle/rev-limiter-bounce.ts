import { bump, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  revExhaustPipe,
  revLimiterFlame,
  revShockRings,
} from '../../shapes/vehicle-rev-limiter-bounce.ts';

type Params = 'flameLength' | 'burstCount' | 'stutterRate' | 'flameWidth' | 'pipeSize' | 'shockRings' | 'sparks' | 'embers';

// Two seconds: a whole number of drawings in stepped themes (30 at 15 fps, 24 at 12 fps), so the limiter stutter loops cleanly.
const PERIOD = 2;
const OPEN = 0.25;
const RELEASE = 0.55;

/** Clean closing scale for both soft and flat themes: contracts smoothly to zero before RELEASE ends. */
function closeScale(flat: boolean): (e: number) => number {
  return (e) => {
    if (e < 0.12) return 1 + 0.04 * ease.out(e / 0.12);
    const s = 1.04 * (1 - ease.in(Math.min(1, (e - 0.12) / (flat ? 0.64 : 0.7))));
    return flat && s < 0.2 ? 0 : s;
  };
}

/** Shared builder for full and reduced-motion plays. `calm` reduces burst count to a smooth gentle pulse and drops shake. */
function make(fx: Fx<Params>, calm: boolean): void {
  const L = fx.p.flameLength;
  const k = Math.sqrt(fx.intensity);
  const scale = Math.sqrt(L / 1.55);
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const bursts = calm ? 2 : Math.round(fx.p.burstCount);
  const rate = calm ? Math.min(fx.p.stutterRate, 0.85) : fx.p.stutterRate;
  const phase = fx.rand.next();

  // Exact shared world x-coordinate of the exhaust pipe mouth so pipe, flame jet, rings and sparks lock together at every size.
  const mouthX = -0.36 * L;
  const pipeQuad = 0.8 * fx.p.pipeSize * scale;
  const flameQuad = L * 0.92;
  const pipePos: readonly [number, number] = [mouthX - 0.42 * pipeQuad, 0];
  const flamePos: readonly [number, number] = [mouthX + 0.82 * flameQuad, 0];
  const ringPos: readonly [number, number] = [mouthX + 0.66 * flameQuad, 0];

  const closeS = closeScale(flat);
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };
  const openAlpha = flat ? 1 : ramp(0.45, 1, ease.outCubic);
  const openPipeSize = (u: number): number => pipeQuad * (flat ? 0.55 + 0.45 * ease.outCubic(u) : 0.86 + 0.14 * ease.outCubic(u));

  // ---- Opening (0..OPEN): the short steel exhaust pipe settles into place as the first limiter pop ignites.
  fx.shape(revExhaustPipe, {
    name: 'exhaustPipe',
    loop: false,
    dur: OPEN,
    pos: pipePos,
    size: openPipeSize,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: openAlpha,
    glow: flat ? 0.15 : 0.55,
    p: { bursts, rate, solid: flat ? 1 : 0 },
  });

  // ---- Standing loop (at OPEN, repeating every PERIOD = 2 s) ----

  // 1. Stuttering supersonic exhaust flame plume spitting along +x with Mach shock diamonds.
  // Collapses smoothly by width straight into the exhaust mouth axis (never detaching from the tailpipe on close).
  const jetClose = flat
    ? { p: { width: keys([0, 1], [0.36, 0]) }, size: keys([0, 1], [0.36, 1], [0.4, 0]), alpha: keys([0, 1], [0.36, 1], [0.4, 0]) }
    : { p: { width: keys([0, 1], [0.38, 0]) }, alpha: keys([0, 1], [0.36, 0]) };
  const ringClose = flat
    ? { p: { size: keys([0, 1], [0.38, 0]) }, size: keys([0, 1], [0.38, 1], [0.42, 0]), alpha: keys([0, 1], [0.38, 1], [0.42, 0]) }
    : { p: { size: keys([0, 1], [0.4, 0]) }, alpha: keys([0, 1], [0.38, 0]) };
  fx.shape(revLimiterFlame, {
    name: 'flameJet',
    at: OPEN,
    pos: flamePos,
    size: flameQuad,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: flat ? 0.25 : 1,
    p: { bursts, rate, width: fx.p.flameWidth, phase, solid: flat ? 1 : 0 },
    close: jetClose,
  });

  // 2. Oval exhaust pressure shock rings racing along +x with each fuel-cut stutter.
  fx.shape(revShockRings, {
    name: 'shockRings',
    at: OPEN,
    pos: ringPos,
    size: flameQuad,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: flat ? 0.18 : 0.85,
    p: { bursts, rate, size: fx.p.shockRings, solid: flat ? 1 : 0 },
    close: ringClose,
  });

  // 3. Short bevel-cut steel exhaust tailpipe with heat-blued collar and glowing bore (drawn cleanly over the flame base).
  fx.shape(revExhaustPipe, {
    name: 'exhaustPipe',
    at: OPEN,
    pos: pipePos,
    size: pipeQuad,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: flat ? 0.15 : 0.55,
    p: { bursts, rate, solid: flat ? 1 : 0 },
    close: flat
      ? { size: closeS }
      : { size: closeS, alpha: keys([0, 1], [0.55, 0.45], [0.84, 0]) },
  });

  // 4. Hot metallic exhaust sparks shooting along +x and arcing downward under real gravity (max life 0.5 s divides PERIOD = 2 s).
  fx.sprites({
    name: 'sparks',
    sprite: 'spark',
    rate: fx.p.sparks * fx.intensity,
    life: [0.22, 0.5],
    from: { shape: 'line', from: [mouthX, -0.1 * pipeQuad], to: [mouthX, 0.1 * pipeQuad] },
    dir: 0,
    spread: 0.46,
    speed: [(calm ? 1.8 : 3.2) * scale, (calm ? 3.4 : 6.2) * scale],
    drag: 2.8,
    gravity: 2.2 * scale,
    size: [0.045 * scale, 0.082 * scale],
    aspect: [2.4, 4.4],
    sizeOver: fall(0.32),
    alphaOver: pix ? undefined : fade(0.05, 0.42),
    color: ['core', 'primary', 'accent'],
    glow: flat ? 0.25 : 1,
    close: shrinkOut,
  });

  // 5. Buoyant hot exhaust embers lifting off the jet plume (negative gravity) + quick vapour puffs.
  const emberSize = pix ? keys([0, 0.45], [0.18, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.2], [0.18, 1], [0.75, 0.8], [1, 0.15]);
  const emberAlpha = pix ? undefined : fade(0.12, 0.35);
  fx.sprites({
    name: 'embers',
    sprite: 'mote',
    rate: fx.p.embers * 0.65 * fx.intensity,
    life: [0.3, 0.5],
    from: { shape: 'box', w: 0.55 * L, h: 0.25 * L, at: [mouthX + 0.45 * L, 0] },
    dir: 0,
    spread: 0.55,
    speed: [1.1 * scale, 2.5 * scale],
    drag: 2.2,
    gravity: -1.6 * scale,
    wobble: calm ? undefined : { amp: 0.07 * scale, freq: 2.4 },
    size: [0.052 * scale, 0.095 * scale],
    sizeOver: emberSize,
    alphaOver: emberAlpha,
    color: ['core', 'accent', 'primary'],
    glow: flat ? 0.22 : 0.95,
    close: shrinkOut,
  });

  fx.sprites({
    name: 'embers',
    sprite: 'puff',
    rate: fx.p.embers * 0.35 * fx.intensity,
    life: [0.32, 0.5],
    from: { shape: 'disc', r: 0.18 * L, at: [mouthX + 0.3 * L, 0] },
    dir: 0,
    spread: 0.5,
    speed: [1.0 * scale, 2.2 * scale],
    drag: 2.6,
    gravity: -1.1 * scale,
    size: [0.12 * scale, 0.22 * scale],
    sizeOver: pix ? keys([0, 0.4], [0.25, 1], [0.8, 0.85], [1, 0]) : bump(0.32),
    alphaOver: pix ? undefined : fade(0.1, 0.45),
    color: ['secondary', 'primary'],
    glow: flat ? 0.08 : 0.3,
    close: shrinkOut,
  });

  // 6. Pulsing exhaust mouth light synced to the limiter stutter cadence.
  fx.light({
    name: 'light',
    at: OPEN,
    pos: [mouthX + 0.2 * L, 0],
    color: 'primary',
    intensity: (u) => 0.55 + 0.55 * (0.5 + 0.5 * Math.cos(u * bursts * TAU)),
    radius: L * 2.5,
    close: { alpha: keys([0, 1], [0.2, 0.85], [0.82, 0]) },
  });

  // ---- Closing (when: 'stop'): one crisp throttle-lift overrun pop of sparks from the tailpipe mouth.
  if (fx.p.sparks > 0) {
    fx.sprites({
      name: 'sparks',
      when: 'stop',
      sprite: 'spark',
      count: Math.min(14, Math.max(5, fx.p.sparks * 0.45)) * k,
      emit: 0.04,
      life: [0.18, 0.32],
      from: { shape: 'point', at: [mouthX, 0] },
      dir: 0,
      spread: 0.7,
      speed: [2.2 * scale, 4.5 * scale],
      drag: 3.4,
      gravity: 2.2 * scale,
      size: [0.045 * scale, 0.08 * scale],
      aspect: [2.2, 3.8],
      sizeOver: keys([0, 1], [0.65, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.04, 0.35),
      color: ['core', 'accent'],
      glow: flat ? 0.25 : 1,
    });
  }

  // ---- Sound & camera feel
  fx.sound('shoot', { volume: 0.5, pitch: 0.85 });
  fx.sound('portal', { loop: true, volume: 0.3, pitch: 0.55 });
  fx.sound('pop', { when: 'stop', volume: 0.6, pitch: 0.9 });
  if (!calm) {
    fx.feel({ shake: 0.08, zoom: 0.015 });
    fx.feel({ when: 'stop', shake: 0.06 });
  }
}

export default defineEffect({
  id: 'vehicle.rev-limiter-bounce',
  title: 'Rev Limiter Bounce',
  category: 'vehicle',
  use: 'Blue-white supersonic flame spits from a short steel exhaust pipe in a stuttering rev-limiter train, each burst shorter and paler than the last, with Mach diamonds, pressure rings and hot sparks.',
  find: {
    en: ['rev limiter', 'exhaust flame', 'backfire', 'tailpipe stutter', 'afterburner pop', 'anti-lag', 'race exhaust'],
    zh: ['限转回火', '排气管喷火', '赛车尾焰', '回火放炮', '引擎断油火焰'],
  },
  events: ['buff.speed', 'fire.burn'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.0,
  // At flameLength 2.3 and pipeSize 1.6 the pipe, flame quad and sparks stay within 3.9 units.
  extentMax: 3.9,
  elemental: true,
  source: 'rev-limiter-bounce/limiter-flame-stutter-pipe',
  params: {
    flameLength: { default: 1.55, min: 0.9, max: 2.3, about: 'Reach of the exhaust flame jet spitting out along +x in units.' },
    burstCount: { default: 3, min: 2, max: 5, about: 'Number of progressively shorter stuttering flame bursts per 2 s limiter cycle; rounded to a whole number.' },
    stutterRate: { default: 1.0, min: 0.65, max: 1.5, about: 'Tightness and sharpness of the fuel-cut stutter cadence across each burst train.' },
    flameWidth: { default: 1.0, min: 0.5, max: 1.8, about: 'Thickness of the spitting exhaust flame cone and Mach shock diamonds.' },
    pipeSize: { default: 1.0, min: 0.6, max: 1.6, about: 'Scale of the short bevel-cut steel exhaust pipe and heat-blued tip collar.' },
    shockRings: { default: 1.0, min: 0.25, max: 1.8, about: 'Size and strength of the oval pressure rings popping out of the tailpipe on each cut.' },
    sparks: { default: 18, min: 0, max: 42, about: 'Hot metallic sparks shooting out of the exhaust pipe per second; 0 for none.' },
    embers: { default: 12, min: 0, max: 30, about: 'Buoyant glowing embers and exhaust puffs lifting off the hot plume per second; 0 for none.' },
  },
  variants: {
    titaniumBlue: {
      about: 'Searing blue-white titanium race exhaust with crisp shock diamonds and tight four-cut limiter stutter.',
      colors: ['#48cae4', '#3a0ca3', '#ff70a6'],
      params: { burstCount: 4, stutterRate: 1.35, flameLength: 1.85, sparks: 28 },
    },
    rallyAntilag: {
      about: 'Aggressive orange-gold rally anti-lag bangs with thick five-cut stutter bursts, heavy sparks and dense embers.',
      colors: ['#ff9f1c', '#9d0208', '#ffec5c'],
      params: { burstCount: 5, flameWidth: 1.55, sparks: 38, embers: 26 },
      shake: 1.6,
    },
    nitroPurge: {
      about: 'Violet-cyan nitrous purge jet firing long twin bursts with huge oval pressure shock rings.',
      colors: ['#72efdd', '#5e60ce', '#ff4d9e'],
      params: { burstCount: 2, flameLength: 2.2, shockRings: 1.65, sparks: 22 },
    },
    streetPop: {
      about: 'Compact street-tuner muffler giving short mild two-cut pops with no shock rings and calmer sound.',
      params: { flameLength: 0.95, pipeSize: 0.78, burstCount: 2, sparks: 10, embers: 6 },
      parts: { shockRings: { off: true } },
      volume: 0.65,
      shake: 0.4,
    },
    dragLaunch: {
      about: 'High-speed staging-lane two-step launch control spitting rapid thick flames and crisp sparks.',
      speed: 1.3,
      params: { flameLength: 1.9, flameWidth: 1.45, stutterRate: 1.45, sparks: 32 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
