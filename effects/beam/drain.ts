import { bump, defineEffect, ease, fade, keys, lerp, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle, Rgb, Role, Vec2 } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { drainRibbon, drainRing } from '../../shapes/drain.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'width' | 'pullRate' | 'twist' | 'reach' | 'ragged' | 'coreWidth' | 'targetRing' | 'pulseSize';

/** Two seconds: 30 frames in toon (15 fps) and 24 in pixel (12 fps), so loops never stutter. */
const PERIOD = 2;
/** Three drain pulses per 2 s period (10 frames in toon, 8 in pixel): divides PERIOD cleanly. */
const BEAT = PERIOD / 3;
/** Seconds the tether takes to lash out and latch onto the target. */
const OPEN = 0.22;
/** Seconds the snap-back and fray take after stop(). */
const RELEASE = 0.55;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Snap-back curve over the release: caster end whips rapidly back toward the target and vanishes before release ends. */
const snapBack = (e: number): number => Math.max(0, 1 - ease.in(Math.min(1, e / 0.6)));

/** After the ribbon has snapped away (e = 0.6), drop the now-empty quad before the release ends so nothing pops. */
const ribbonClose = { size: keys([0, 1], [0.64, 1], [0.72, 0]), p: { keep: snapBack } };

/** Quick solid shrink-out for particles in flight on stop(), keeping flat themes free of stray dots. */
const shrinkOut = { size: keys([0, 1], [0.32, 0]) };

/** Shared builder; `calm` is the reduced-motion version: gentle steady curve, slower flow, softer pulses. */
function make(fx: Fx<Params>, calm: boolean): void {
  const { width, pullRate, twist, reach, ragged, coreWidth, targetRing, pulseSize } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const phase = fx.rand.next();

  // Over a light backdrop some themes turn `core` into a dark ink colour (deep blue in neon); keep the highlight
  // in the drain's colour family when `core` is darker than `bad`.
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.bad) ? 'core' : 'bad';
  const moteColors: readonly Role[] = [hot, 'bad', 'bad', 'secondary'];

  // Live target vector (caster is always at origin [0, 0]).
  const goal = (): Vec2 => fx.target ?? [reach, 0];
  const span = (): { tx: number; ty: number; len: number; ux: number; uy: number; nx: number; ny: number; ang: number } => {
    const g = goal();
    const tx = g[0];
    const ty = g[1];
    const len = Math.max(0.4, Math.hypot(tx, ty));
    const ux = tx / len;
    const uy = ty / len;
    return { tx, ty, len, ux, uy, nx: -uy, ny: ux, ang: Math.atan2(ty, tx) };
  };

  // Twist geometry shared between the ribbon shader and the motes pulled along it.
  const amp = (calm ? 0.32 : 1) * (0.09 + 0.068 * twist);
  const freq = 0.7 + 0.32 * twist;
  const flow = calm ? 0 : 2;
  const padX = 0.25;
  const ribbonHalfH = amp * 1.6 + width * (0.72 + 0.42 * ragged) + 0.32;

  const ribbonPos = (): Vec2 => {
    const g = goal();
    return [g[0] * 0.5, g[1] * 0.5];
  };
  const ribbonSize: readonly [(u: number) => number, number] = [() => span().len * 0.5 + padX, ribbonHalfH];
  const ribbonRot = (): number => span().ang;
  const ribbonLen = (): number => span().len;

  const baseRibbon = { len: ribbonLen, width, amp, freq, ragged, phase, coreW: coreWidth };

  // Helper matching drainCenter() in shapes/drain.ts so pulled motes track the twisting ribbon closely.
  const twistAt = (s: number, phaseShift: number): number => {
    const env = Math.sin(Math.PI * Math.min(1, Math.max(0, s))) ** 0.78;
    const w1 = Math.sin(s * freq * TAU + phaseShift * TAU);
    const w2 = 0.34 * Math.sin(s * freq * 1.85 * TAU + phaseShift * 2 * TAU + phase * 11.3);
    return env * amp * (w1 + w2);
  };

  // ---- Opening (0..OPEN): the dark tether lashes out quickly to hook the target and the wisp ring locks on.
  const latch = ramp(0.18, 1, ease.outCubic);
  fx.shape(drainRibbon, {
    name: 'ribbon', loop: false, dur: OPEN, pos: ribbonPos, size: ribbonSize, rot: ribbonRot,
    color: 'bad', color2: 'secondary', color3: 'dark', glow: 0.16,
    p: { ...baseRibbon, flow: calm ? 0 : 1, reach: latch, keep: 1, mode: 0 },
    close: ribbonClose,
  });
  fx.shape(drainRibbon, {
    name: 'core', loop: false, dur: OPEN, pos: ribbonPos, size: ribbonSize, rot: ribbonRot,
    color: hot, color2: 'bad', glow: 0.95,
    p: { ...baseRibbon, flow: calm ? 0 : 1, reach: latch, keep: 1, mode: 1 },
    close: ribbonClose,
  });

  const targetQuad = targetRing * 1.5;
  const ringW = 0.175 * Math.sqrt(chunk);
  const ringGrow = (u: number): number => targetQuad * (0.25 + 0.75 * ease.outBack(u));
  fx.shape(drainRing, {
    name: 'wisps', loop: false, at: OPEN * 0.3, dur: OPEN * 0.7, pos: goal, rot: ribbonRot, size: ringGrow,
    color: 'bad', color2: 'secondary', color3: hot, glow: 0.35,
    p: { radius: 0.6, width: ringW, spin: 0, ragged, phase },
    close: { size: keys([0, 1], [0.45, 0]), p: { width: keys([0, 1], [0.45, 0]) } },
  });

  // ---- Standing tether (at: OPEN): dark ragged ribbon with bad edge + thin bright core thread, snapping back on stop.
  fx.shape(drainRibbon, {
    name: 'ribbon', at: OPEN, pos: ribbonPos, size: ribbonSize, rot: ribbonRot,
    color: 'bad', color2: 'secondary', color3: 'dark', glow: 0.16,
    p: { ...baseRibbon, flow, reach: 1, keep: 1, mode: 0 },
    close: ribbonClose,
  });
  fx.shape(drainRibbon, {
    name: 'core', at: OPEN, pos: ribbonPos, size: ribbonSize, rot: ribbonRot,
    color: hot, color2: 'bad', glow: 0.95,
    p: { ...baseRibbon, flow, reach: 1, keep: 1, mode: 1 },
    close: ribbonClose,
  });

  // ---- Target's end: a broken, ragged ring of wisps being plucked away toward the caster.
  fx.shape(drainRing, {
    name: 'wisps', at: OPEN, pos: goal, rot: ribbonRot, size: targetQuad,
    color: 'bad', color2: 'secondary', color3: hot, glow: 0.35,
    p: { radius: 0.6, width: ringW, spin: calm ? 0 : 1, ragged, phase },
    close: { size: keys([0, 1], [0.15, 1.1], [0.52, 0]), p: { width: keys([0, 1], [0.48, 0]) } },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'wisps', at: OPEN, pos: goal, size: targetRing * 1.05, color: 'bad', color2: 'secondary', glow: 0.75,
      alpha: (u) => 0.22 + 0.12 * pulse(3)(u), p: { power: 1.9 },
      close: { alpha: keys([0, 1], [0.45, 0]), size: keys([0, 1], [0.48, 0]) },
    });
  }
  // Wisps peeled off the ring around the target and yanked leftward into the tether's mouth.
  fx.sprites({
    name: 'wisps', at: OPEN, sprite: 'spark', rate: Math.max(5, pullRate * 0.75) * n, life: [0.34, BEAT],
    from: { shape: 'point' }, speed: 0,
    size: [0.065, 0.105], aspect: soft ? [2.2, 3.8] : [1.5, 2.5],
    sizeOver: keys([0, 0.3], [0.18, 1], [0.8, 0.75], [1, 0]),
    alphaOver: fade(0.08, 0.26), color: [hot, 'bad', 'secondary'], glow: 0.9, close: shrinkOut,
    each: (p: Particle) => {
      const sp = span();
      const ang = p.r[0] * TAU;
      const r0 = targetRing * (0.82 + 0.26 * p.r[1]);
      const pull = ease.in(p.u);
      const sx = sp.tx + Math.cos(ang) * r0;
      const sy = sp.ty + Math.sin(ang) * r0;
      const mouthX = sp.tx - sp.ux * Math.min(sp.len * 0.3, 1.05);
      const mouthY = sp.ty - sp.uy * Math.min(sp.len * 0.3, 1.05);
      const arc = Math.sin(p.u * Math.PI) * (p.r[2] - 0.5) * targetRing * 0.65;
      p.x += lerp(sx, mouthX, pull) + sp.nx * arc;
      p.y += lerp(sy, mouthY, pull) + sp.ny * arc;
      p.rot = Math.atan2(mouthY - sy, mouthX - sx);
    },
  });

  // ---- Pulled motes: torn from the target in distinct small bursts + continuous stream along the twisting tether.
  const rideTether = (wide: number) => (p: Particle): void => {
    const sp = span();
    // Tear loose from target (s = 1) and accelerate steadily into caster (s = 0).
    const prog = calm ? p.u : 0.4 * p.u + 0.6 * ease.in(p.u);
    const s = 1 - prog;
    const funnelIn = 1 - ease.outCubic(Math.min(1, prog * 2.8));
    const radialSpread = targetRing * (0.45 + 0.45 * p.r[1]) * funnelIn;
    const theta = p.r[0] * TAU;
    const ribbonY = twistAt(s, phase + p.r[2] * 0.22);
    const orbitOff = Math.sin(prog * TAU * 1.5 + p.r[3] * TAU) * width * wide * Math.sin(Math.PI * s);
    const along = s * sp.len;
    const lat = ribbonY + orbitOff;
    p.x += sp.ux * along + sp.nx * lat + Math.cos(theta) * radialSpread;
    p.y += sp.uy * along + sp.ny * lat + Math.sin(theta) * radialSpread;
    const s2 = Math.max(0, s - 0.045);
    const lat2 = twistAt(s2, phase + p.r[2] * 0.22) + orbitOff * 0.85;
    const dx = sp.ux * (s2 * sp.len - along) + sp.nx * (lat2 - lat);
    const dy = sp.uy * (s2 * sp.len - along) + sp.ny * (lat2 - lat);
    p.rot = Math.atan2(dy, dx);
  };

  // Flat themes already enlarge small marks by `chunk`; scale burst motes down slightly so toon stays crisp, not blobby.
  const moteScale = 1 / Math.sqrt(chunk);

  // Rhythmic small bursts torn from the target every BEAT (2/3 s) and pulled in bright clumps into the caster.
  fx.sprites({
    name: 'motes', at: OPEN * 0.45, dur: BEAT, loop: true, sprite: 'mote',
    count: Math.max(4, Math.round(pullRate * 0.38)) * k, emit: 0.11, life: [0.36, 0.5],
    from: { shape: 'point' }, speed: 0,
    size: [0.068 * moteScale, 0.105 * moteScale], aspect: soft ? [1.5, 2.5] : [1.1, 1.5],
    sizeOver: keys([0, 0.35], [0.16, 1.05], [0.85, 0.85], [1, 0.2]),
    alphaOver: fade(0.06, 0.16), color: moteColors, glow: 1, close: shrinkOut, each: rideTether(0.85),
  });

  // Steady stream of stretched spark motes riding the tether between bursts so flow direction always reads.
  fx.sprites({
    name: 'motes', at: OPEN, sprite: 'spark', rate: pullRate * 0.65 * n, life: [0.4, BEAT],
    from: { shape: 'point' }, speed: 0,
    size: [0.052, 0.085], aspect: soft ? [2.2, 3.8] : [1.5, 2.4],
    sizeOver: keys([0, 0.25], [0.15, 1], [0.85, 0.8], [1, 0]),
    alphaOver: fade(0.08, 0.2), color: [hot, 'bad'], glow: 1, close: shrinkOut, each: rideTether(0.62),
  });

  // Loose ragged embers rising softly off the drain ribbon under real gravity & wind (so gravity/wind options work).
  fx.sprites({
    name: 'motes', at: OPEN, sprite: 'mote', rate: Math.max(3, pullRate * 0.32) * n, life: [0.38, BEAT],
    from: { shape: 'point' }, speed: [0.2, 0.5], gravity: -1.6, drag: 1.2,
    size: [0.052, 0.085], sizeOver: bump(0.25), alphaOver: fade(0.1, 0.32),
    color: ['bad', 'secondary'], glow: 0.85, close: shrinkOut,
    each: (p: Particle) => {
      const sp = span();
      const s = 0.1 + 0.82 * p.r[0];
      const lat = twistAt(s, phase + p.r[1] * 0.4) + (p.r[2] - 0.5) * width * 0.6;
      p.x += sp.ux * s * sp.len + sp.nx * lat;
      p.y += sp.uy * s * sp.len + sp.ny * lat;
    },
  });

  // ---- Caster's origin [0, 0]: compact sink anchor + tiny bright pulses of light as each burst sinks in.
  const pulseClose = { size: keys([0, 1], [0.32, 0]), alpha: keys([0, 1], [0.32, 0]) };
  if (soft) {
    fx.shape(glow, {
      name: 'pulse', at: OPEN * 0.4, size: pulseSize * 0.82, color: 'bad', color2: hot, glow: 1,
      alpha: (u) => 0.42 + 0.38 * pulse(calm ? 1 : 3)(u), p: { power: 1.9 }, close: pulseClose,
    });
  } else {
    fx.shape(disc, {
      name: 'pulse', at: OPEN * 0.4, size: (u) => pulseSize * (0.4 + 0.12 * pulse(calm ? 1 : 3)(u)),
      color: 'bad', color2: hot, glow: 0.35, p: { radius: 0.72, bloom: 0 },
      close: { size: keys([0, 1], [0.32, 0]) },
    });
  }

  // Tight, crisp light pulse every BEAT (synced to arriving mote bursts at [0, 0]).
  const pulseDur = calm ? PERIOD : BEAT;
  const pulseStart = OPEN + 0.3;
  if (flat) {
    fx.shape(solidRing, {
      name: 'pulse', at: pulseStart, dur: pulseDur, loop: true, size: pulseSize * 1.05,
      color: 'bad', color2: hot, glow: 0.4,
      p: {
        radius: (u) => 0.18 + 0.66 * ease.outCubic(Math.min(1, u / 0.34)),
        width: (u) => {
          if (u >= 0.34) return 0;
          const w = 0.24 * (1 - (u / 0.34) ** 1.3);
          return w > 0.055 ? w : 0;
        },
      },
      close: { size: keys([0, 1], [0.28, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'pulse', at: pulseStart, dur: pulseDur, loop: true, size: pulseSize * 1.05,
      color: hot, color2: 'bad', glow: 1,
      alpha: keys([0, 0], [0.05, 0.95], [0.36, 0], [1, 0]),
      p: {
        radius: (u) => 0.14 + 0.7 * ease.outCubic(Math.min(1, u / 0.38)),
        width: (u) => 0.18 - 0.13 * ease.out(Math.min(1, u / 0.38)),
        bloom: 0.75,
      },
      close: pulseClose,
    });
  }
  fx.sprites({
    name: 'pulse', at: pulseStart, dur: pulseDur, loop: true, sprite: 'flare',
    count: Math.max(3, Math.round(5 * k)), emit: 0.05, life: [0.14, 0.24],
    from: { shape: 'disc', r: pulseSize * 0.22 }, speed: [0.4 * pulseSize, 1.05 * pulseSize], drag: 4.5,
    size: [0.065 * pulseSize * 1.65, 0.11 * pulseSize * 1.65], sizeOver: bump(0.22),
    alphaOver: fade(0.08, 0.32), spin: calm ? 0 : [-4, 4], color: [hot, 'bad'], glow: 1, close: shrinkOut,
  });

  // ---- Dynamic lights for hosts with lighting.
  const targetAtBuild = fx.target ?? [reach, 0];
  fx.light({
    name: 'light', pos: [0, 0], color: 'bad',
    intensity: (u) => 0.65 + 0.5 * pulse(calm ? 1 : 3)(u), radius: 2.2 + pulseSize * 1.6,
    close: { alpha: keys([0, 1], [0.45, 0]) },
  });
  fx.light({
    name: 'light', pos: targetAtBuild, color: 'secondary',
    intensity: (u) => 0.5 + 0.2 * pulse(2)(u), radius: 1.8 + targetRing * 1.8,
    close: { alpha: keys([0, 1], [0.55, 0]) },
  });

  // ---- Ending (when: 'stop'): while the ribbon snaps back and frays (`snapBack`), frayed shreds scatter along the line
  // and the target sheds a final flutter of plucked wisps.
  fx.sprites({
    name: 'motes', when: 'stop', sprite: 'spark', count: Math.max(8, Math.round(pullRate * 0.85)) * k,
    emit: 0.07, life: [0.18, 0.3], from: { shape: 'point' },
    speed: [0.6, 1.9], drag: 3.4, gravity: -1.3,
    size: [0.055 * moteScale, 0.092 * moteScale], aspect: soft ? [2, 3.6] : [1.3, 2.2],
    sizeOver: keys([0, 0.6], [0.18, 1], [0.72, 0.7], [1, 0]),
    alphaOver: fade(0.05, 0.22), color: [hot, 'bad', 'secondary'], glow: 0.9,
    each: (p: Particle) => {
      const sp = span();
      const s = 0.08 + 0.86 * p.r[0];
      const recoil = 0.35 * sp.len * (1 - s) * ease.outCubic(p.u) * 0.35;
      const lat = twistAt(s, phase + p.r[1] * 0.3) + (p.r[2] - 0.5) * width * 0.6;
      p.x += sp.ux * (s * sp.len + recoil) + sp.nx * lat;
      p.y += sp.uy * (s * sp.len + recoil) + sp.ny * lat;
    },
  });
  fx.sprites({
    name: 'wisps', when: 'stop', at: 0.07, sprite: 'mote', count: Math.max(6, Math.round(10 * k)),
    emit: 0.06, life: [0.15, 0.25], from: { shape: 'point' },
    speed: [0.9, 2.2], drag: 4.2,
    size: [0.058 * moteScale, 0.095 * moteScale], sizeOver: keys([0, 0.8], [0.68, 0.75], [1, 0]),
    alphaOver: fade(0.05, 0.2), color: ['bad', 'secondary'], glow: 0.85,
    each: (p: Particle) => {
      const sp = span();
      const a = p.r[0] * TAU;
      p.x += sp.tx + Math.cos(a) * targetRing * 0.7;
      p.y += sp.ty + Math.sin(a) * targetRing * 0.7;
    },
  });

  // ---- Sound & camera feel.
  fx.sound('whoosh', { volume: 0.55, pitch: 0.75 });
  fx.sound('charge', { loop: true, volume: 0.45, pitch: 0.7 });
  fx.sound('sweep', { when: 'stop', volume: 0.55, pitch: 0.85 });
  if (!calm) {
    fx.feel({ shake: 0.08, zoom: 0.015 });
    fx.feel({ when: 'stop', shake: 0.06 });
  }
}

export default defineEffect({
  id: 'beam.drain',
  title: 'Life drain',
  category: 'beam',
  use: 'A caster siphons life or energy from a target: place at the caster and pass target (or rotate toward it along +x); stop when the drain ends.',
  find: {
    en: ['life drain', 'drain beam', 'siphon', 'leech', 'soul drain', 'vampiric tether', 'energy drain', 'absorb beam', 'life steal'],
    zh: ['生命汲取', '吸血射线', '吸取光束', '灵魂虹吸', '能量汲取', '吸血'],
  },
  events: ['absorb'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.15,
  extent: 3.1,
  center: [2, 0],
  // At reach 7 and targetRing 1.2, the target wisp ring quad reaches x = 8.8 (6.8 from center [2, 0]).
  extentMax: 7.2,
  params: {
    width: { default: 0.42, min: 0.16, max: 0.95, about: 'Width of the dark ragged tether ribbon in units.' },
    pullRate: { default: 18, min: 4, max: 44, about: 'Motes torn from the target and pulled into the caster per second.' },
    twist: { default: 2.5, min: 0.5, max: 6, about: 'How strongly the ribbon coils and snakes along the span: 0.5 is a slight shiver, 6 a tight writhing twist.' },
    reach: { default: 4, min: 1.8, max: 7, about: 'Distance from the caster at the origin to the target along +x when no target is given, in units.' },
    ragged: { default: 1, min: 0.1, max: 2.2, about: 'How torn and serrated the ribbon and target ring edges are: 0.1 is sleek, 2.2 is shredded.' },
    coreWidth: { default: 1, min: 0.3, max: 2.4, about: 'Thickness of the bright energy thread winding inside the ribbon, as a share of its usual width.' },
    targetRing: { default: 0.55, min: 0.25, max: 1.2, about: 'Radius of the ring of wisps being plucked away at the target end, in units.' },
    pulseSize: { default: 0.5, min: 0.2, max: 1.2, about: 'Size of the light pulses where drained motes sink into the caster, in units.' },
  },
  variants: {
    soulSiphon: {
      about: 'A spectral violet siphon: broad, tightly coiled and ragged, tearing a heavy rush of ghostly wisps from the target.',
      colors: ['#8c52ff', '#2a1266', '#9ef0ff'],
      params: { width: 0.62, twist: 4.5, ragged: 1.7, pullRate: 34, targetRing: 0.8 },
    },
    bloodLeech: {
      about: 'A heavy crimson blood drain: thick, slow-pulsing tether with a slender core thread and large caster pulses.',
      colors: ['#e8173a', '#4a0614', '#ff99a8'],
      speed: 0.75,
      params: { width: 0.72, coreWidth: 0.55, twist: 1.6, pulseSize: 0.95, pullRate: 26 },
    },
    manaTap: {
      about: 'A crisp arcane mana siphon: slender cyan tether with sleek edges, a bold core thread and fast diamond motes.',
      colors: ['#38d9ff', '#1b47b8', '#e6fbff'],
      shapes: { mote: 'diamond' },
      speed: 1.25,
      params: { width: 0.24, ragged: 0.25, coreWidth: 1.65, twist: 1.3, pullRate: 28 },
    },
    parasite: {
      about: 'A toxic green life-leech: short, wildly thrashing and shredded tether with its bright core thread switched off.',
      colors: ['#7dff3a', '#1d5412', '#e8ff8a'],
      params: { reach: 2.8, twist: 5.4, ragged: 2, width: 0.52, targetRing: 0.72 },
      parts: { core: { off: true } },
    },
    subtle: {
      about: 'A quiet passive drain: thin, low-twist tether with a sparse trickle of motes and no target wisp ring.',
      params: { width: 0.2, twist: 0.8, ragged: 0.4, pullRate: 8, pulseSize: 0.3 },
      parts: { wisps: { off: true } },
      volume: 0.5,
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
