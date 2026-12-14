import { bump, defineEffect, ease, fade, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle, Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { spitGlob, spitPuddle, spitSplat } from '../../shapes/spit.ts';

type Params = 'arcHeight' | 'globSize' | 'puddleTime' | 'reach' | 'wobble' | 'droplets' | 'puddleSize' | 'vapour';

const DUR = 1.5;
/** Seconds the spit takes to fly along its arc from launch to impact. */
const FLIGHT = 0.42;

/**
 * Shared builder for Acid spit. `calm` is the reduced-motion version: softer mid-air wobble, gentler droplet scatter,
 * calmer fizz and vapour rise, no camera shake; keeps all sounds and the "hit" signal.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const { arcHeight, globSize, puddleTime, reach, wobble, droplets, puddleSize, vapour } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;
  const phase = fx.rand.next();
  const G = globSize * k;
  const P = 1 / Math.sqrt(chunk);
  // Keep puddle & vapour cleanly finished before the 1.5 s effect ends.
  const linger = Math.min(puddleTime, DUR - FLIGHT - 0.02);

  // With a target, launch from [0, 0] and arc to target; without one (previews), arc across [-reach/2, +reach/2].
  const startX = (): number => (fx.target ? 0 : -reach * 0.5);
  const goal = (): Vec2 => fx.target ?? [reach * 0.5, 0];
  const bow = arcHeight * 4;

  // Parabolic arc motion: flies over 0..FLIGHT, then rests at the impact spot for the splat & fizzing puddle.
  fx.motion((age) => {
    const t = Math.min(1, age / FLIGHT);
    const sx = startX();
    const g = goal();
    return [lerp(sx, g[0], t), lerp(0, g[1], t) + bow * t * (1 - t)];
  });

  // Tangent angle along the flight arc so the wobbly glob always points nose-first along its trajectory.
  const arcAngle = (u: number): number => {
    const sx = startX();
    const g = goal();
    const vx = (g[0] - sx) / FLIGHT;
    const vy = (g[1] + bow * (1 - 2 * u)) / FLIGHT;
    return Math.atan2(vy, vx);
  };
  const launchAngle = (): number => arcAngle(0);

  // ---- 1. Launch spray (at 0 s, world: true so it stays at the origin as the glob flies away).
  fx.sprites({
    name: 'spray', sprite: 'drop', count: Math.max(6, Math.round(11 * k)), emit: 0, life: [0.18, 0.34],
    from: { shape: 'disc', r: G * 0.55 }, dir: launchAngle(), spread: 0.95,
    speed: calm ? [1.8, 3.6] : [3.0, 6.2], drag: 3.8, gravity: 7.8,
    size: [0.072 * P, 0.12 * P], aspect: [1.5, 2.5], sizeOver: fall(0.32), alphaOver: fall(0.45),
    color: ['core', 'primary', 'secondary'], glow: 0.75, world: true,
  });
  if (soft) {
    fx.sprites({
      name: 'spray', sprite: 'glow', count: 1, life: 0.15, size: G * 2.4,
      sizeOver: ramp(0.5, 1.15, ease.out), color: 'primary', alpha: 0.65, alphaOver: fall(0), world: true,
    });
  }

  // ---- 2. Wobbly flying glob (0..FLIGHT): glossy undulating liquid blob + short wet trail.
  fx.trail({
    name: 'glob', dur: FLIGHT + 0.08, length: 0.1,
    width: keys([0, G * 0.95], [0.82, G * 0.72], [1, 0]),
    color: ['secondary', 'primary', 'core'], alpha: fall(0.75), glow: 0.65, segments: 14,
  });
  if (soft) {
    fx.shape(glow, {
      name: 'glob', dur: FLIGHT, size: G * 2.2, color: 'primary', color2: 'core', glow: 0.85,
      alpha: keys([0, 0.65], [0.85, 0.55], [1, 0]), p: { power: 1.7 },
    });
  }
  fx.shape(spitGlob, {
    name: 'glob', dur: FLIGHT, size: [G * 2.75, G * 2.3], rot: arcAngle,
    color: 'primary', color2: 'secondary', color3: 'core', glow: 0.42,
    p: {
      wobble: calm ? wobble * 0.25 : wobble,
      stretch: keys([0, 1.42], [0.5, 1.25], [1, 1.44]),
      scale: keys([0, 0.72], [0.14, 1.02], [0.92, 0.96], [1, 0.2]),
      phase,
    },
  });

  // ---- 3. Droplets falling off the flying glob (0..FLIGHT, world: true, real gravity).
  fx.sprites({
    name: 'droplets', dur: FLIGHT, sprite: 'drop', rate: Math.max(8, droplets * 1.55) * n, life: [0.24, 0.44],
    from: { shape: 'disc', r: G * 0.55 }, speed: [0.4, 1.35], drag: 1.1, gravity: 9.8,
    size: [0.068 * (0.7 + G) * P, 0.12 * (0.7 + G) * P], aspect: [1.3, 2.2],
    sizeOver: keys([0, 0.65], [0.15, 1], [0.75, 0.8], [1, 0]),
    alphaOver: fade(0.06, 0.25), color: ['core', 'primary', 'secondary'], glow: 0.65, world: true,
  });

  // ---- 4. Impact splat (at FLIGHT): liquid starburst in main colour + droplets thrown out under gravity.
  const splatSize = G * (3.55 + 0.65 * puddleSize);
  if (soft) {
    fx.shape(glow, {
      name: 'splat', at: FLIGHT, dur: 0.24, size: ramp(G * 1.8, splatSize * 0.95, ease.outExpo),
      color: 'primary', color2: 'core', glow: 0.9, alpha: fall(0.15, ease.out), p: { power: 1.6 },
    });
  }
  fx.shape(spitSplat, {
    name: 'splat', at: FLIGHT, dur: 0.34, size: splatSize, rot: phase * TAU,
    color: 'primary', color2: 'secondary', color3: 'core', glow: 0.5,
    p: {
      spread: ramp(0.24, 0.96, ease.outExpo),
      breakup: keys([0, 0], [0.3, 0.08], [0.86, 0.92], [1, 1]),
      fingers: 8,
      phase,
    },
    alpha: keys([0, 1], [0.88, 1], [1, 0]),
  });

  // Liquid droplets thrown upward & outward on impact, arcing down under real gravity.
  fx.sprites({
    name: 'droplets', at: FLIGHT, sprite: 'drop', count: Math.max(6, Math.round(droplets * 1.0)) * n, emit: 0.03,
    life: [0.28, 0.55], from: { shape: 'disc', r: G * 0.5 },
    dir: Math.PI / 2, spread: 2.45, speed: calm ? [1.8, 4.0] : [3.2, 6.8], drag: 2.2, gravity: 11.5,
    size: [0.075 * (0.7 + G) * P, 0.135 * (0.7 + G) * P], aspect: [1.35, 2.3],
    sizeOver: keys([0, 0.72], [0.15, 1], [0.75, 0.75], [1, 0]),
    alphaOver: fade(0.05, 0.25), color: ['core', 'primary', 'secondary'], glow: 0.7,
  });

  // ---- 5. Fizzing puddle (at FLIGHT, space: 'ground'): spreads on floor, bubbles & fizzes, dries cleanly before 1.5 s.
  const pudQuad = G * 2.95 * puddleSize;
  fx.shape(spitPuddle, {
    name: 'puddle', space: 'ground', at: FLIGHT, dur: linger, size: pudQuad,
    color: 'primary', color2: 'secondary', color3: 'core', glow: 0.45,
    p: {
      radius: keys([0, 0.24], [0.15, 0.84], [0.72, 0.86], [1, 0.52]),
      dry: keys([0, 0], [0.64, 0], [0.95, 0.96], [1, 1]),
      fizz: calm ? 0.35 : 1.2,
      phase,
    },
    alpha: keys([0, 1], [0.92, 1], [1, 0]),
  });
  // Tiny popping fizz droplets hopping just off the puddle surface while it sizzles.
  fx.sprites({
    name: 'puddle', at: FLIGHT + 0.05, dur: linger * 0.76, sprite: 'mote',
    rate: Math.max(5, Math.round((10 + droplets * 0.4) * puddleSize)) * n, life: [0.15, 0.25],
    from: { shape: 'disc', r: pudQuad * 0.58 }, dir: Math.PI / 2, spread: 1.15,
    speed: calm ? [0.5, 1.1] : [1.0, 2.2], drag: 3.4, gravity: 4.5,
    size: [0.052 * P, 0.092 * P], sizeOver: bump(0.3), alphaOver: fade(0.1, 0.3),
    color: ['core', 'primary'], glow: 0.9,
    each: (p: Particle) => {
      // Keep fizz pops close to the floor ring of the puddle.
      p.y = Math.max(-0.08, p.y);
    },
  });

  // ---- 6. Rising acidic vapour (at FLIGHT + 0.04): buoyant wisps & tiny fizzy bubbles lifting off the puddle.
  if (vapour >= 1) {
    const emitWin = linger * 0.46;
    const maxLife = Math.max(0.24, linger - emitWin - 0.06);
    fx.sprites({
      name: 'vapour', at: FLIGHT + 0.04, sprite: 'puff',
      count: Math.max(4, Math.round(vapour * 0.65)) * n, emit: emitWin,
      life: [maxLife * 0.65, maxLife],
      from: { shape: 'box', w: pudQuad * 1.15, h: 0.2 * puddleSize, at: [0, 0.08] },
      dir: Math.PI / 2, spread: 0.42, speed: [0.65, 1.35], gravity: -3.2, drag: 1.0,
      size: [0.22 * (0.7 + G) * P, 0.38 * (0.7 + G) * P],
      sizeOver: keys([0, 0.32], [0.22, 1], [0.75, 1.18], [1, 0]),
      rot: [0, TAU], spin: calm ? 0 : [-1.2, 1.2], wobble: { amp: 0.12, freq: 2.2 },
      color: ['core', 'primary', 'secondary'], alpha: soft ? 0.58 : 0.82,
      alphaOver: fade(0.1, 0.35), glow: 0.45,
    });
    fx.sprites({
      name: 'vapour', at: FLIGHT + 0.05, sprite: 'mote',
      count: Math.max(4, Math.round(vapour * 0.75)) * n, emit: emitWin,
      life: [maxLife * 0.6, maxLife * 0.95],
      from: { shape: 'box', w: pudQuad * 1.1, h: 0.18 * puddleSize, at: [0, 0.06] },
      dir: Math.PI / 2, spread: 0.5, speed: [0.85, 1.7], gravity: -3.4, drag: 0.85,
      size: [0.055 * P, 0.095 * P], sizeOver: bump(0.25), alphaOver: fade(0.1, 0.3),
      wobble: { amp: 0.14, freq: 2.6 }, color: ['core', 'primary'], glow: 0.95,
    });
  }

  // ---- 7. Dynamic light, sound, feel, and impact signal.
  const lit = FLIGHT + linger * 0.85;
  fx.light({
    name: 'light', dur: lit, color: 'primary', radius: 2.4 + pudQuad * 1.4,
    intensity: keys([0, 0.95], [FLIGHT / lit, 1.1], [(FLIGHT + 0.06) / lit, 1.65], [1, 0]),
  });
  fx.sound('shoot', { at: 0, volume: 0.65, pitch: 0.78 });
  fx.sound('pop', { at: FLIGHT, volume: 0.85, pitch: 0.72 });
  fx.sound('rain', { at: FLIGHT + 0.04, volume: 0.32, pitch: 1.65 });
  if (!calm) fx.feel({ at: FLIGHT, shake: 0.14 });
  fx.signal('hit', FLIGHT);
}

export default defineEffect({
  id: 'poison.spit',
  title: 'Acid spit',
  category: 'poison',
  use: 'A creature spits a lobbed glob of venom or acid at a target: place at the creature and pass target (or rotate along +x); listens for "hit" on splat.',
  find: {
    en: ['acid spit', 'venom spit', 'poison spit', 'slime glob', 'acid glob', 'corrosive projectile', 'spit attack', 'bile lob'],
    zh: ['酸液喷吐', '毒液喷射', '腐蚀粘液', '毒液弹', '酸液弹', '喷毒'],
  },
  events: ['projectile.fire', 'attack.shoot'],
  timing: 'once',
  duration: DUR,
  extent: 4.1,
  center: [0, 0.45],
  // Combined max params (reach 7, arcHeight 3.2, globSize 0.62, puddleSize 1.75) reach ~6.8 from center [0, 0.45].
  extentMax: 7.4,
  elemental: true,
  params: {
    arcHeight: { default: 1.5, min: 0.25, max: 3.2, about: 'Peak height of the lobbed flight arc above the line to the target, in units.' },
    globSize: { default: 0.42, min: 0.18, max: 0.62, about: 'Radius of the wobbly flying glob in units; the splat and puddle scale with it.' },
    puddleTime: { default: 1.02, min: 0.38, max: 1.06, about: 'Seconds the fizzing puddle and rising vapour linger after impact before fading.' },
    reach: { default: 4.2, min: 1.8, max: 7, about: 'Horizontal flight distance in units when no target is given.' },
    wobble: { default: 1, min: 0.1, max: 2.2, about: 'How strongly the flying glob jiggles and deforms in mid-air.' },
    droplets: { default: 18, min: 4, max: 40, about: 'Liquid droplets shed along the flight arc and thrown out on impact.' },
    puddleSize: { default: 1, min: 0.45, max: 1.75, about: 'Size of the fizzing puddle left on the ground, as a share of the usual puddle.' },
    vapour: { default: 14, min: 0, max: 32, about: 'Rising vapour wisps and fizz bubbles lifting off the puddle; 0 leaves a clean puddle.' },
  },
  variants: {
    acid: {
      about: 'Corrosive neon-green acid spit: wide fizzing puddle and dense rising toxic vapour.',
      colors: ['#8eff32', '#2f8c14', '#e9ff99'],
      params: { puddleSize: 1.4, vapour: 28, droplets: 26 },
    },
    venom: {
      about: 'A fast, low-arcing violet viper spit: sleek glob with sharp droplets and a brief, tight puddle.',
      colors: ['#b84dff', '#4b1280', '#f0ccff'],
      speed: 1.3,
      params: { arcHeight: 0.65, globSize: 0.24, puddleTime: 0.52, puddleSize: 0.65, wobble: 0.45 },
    },
    bile: {
      about: 'A heavy, high-lobbed amber glob of digestive bile: huge wobbly blob, wide splash and slow linger.',
      colors: ['#d4d926', '#7a6808', '#fff899'],
      speed: 0.85,
      params: { arcHeight: 2.6, globSize: 0.54, wobble: 1.9, puddleSize: 1.45, droplets: 32 },
    },
    ichor: {
      about: 'Eldritch crimson-magenta ichor: fiery liquid starburst and heavy droplet spray with no rising vapour.',
      colors: ['#ff2e7a', '#6e0b3a', '#ffccd9'],
      params: { droplets: 36, globSize: 0.42, vapour: 0 },
      parts: { vapour: { off: true } },
    },
    quickDrip: {
      about: 'A light, rapid venom dart: tiny glob on a flat arc leaving a quick splash and no ground puddle.',
      speed: 1.4,
      params: { arcHeight: 0.4, globSize: 0.2, droplets: 10, puddleSize: 0.45, vapour: 0 },
      parts: { puddle: { off: true }, vapour: { off: true } },
      volume: 0.7,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
