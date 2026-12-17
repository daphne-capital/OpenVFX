import { clamp01, defineEffect, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Particle, Vec2 } from '../../core/index.ts';

type EmberThreadParam =
  | 'count'
  | 'length'
  | 'width'
  | 'spread'
  | 'wave'
  | 'fray'
  | 'embers'
  | 'cinders'
  | 'drift';

const PERIOD = 3;
const RELEASE = 0.9;
const UP = Math.PI / 2;
const DRAG = 2.3;

function buildThreads(fx: Fx<EmberThreadParam>, calm: boolean): void {
  const p = fx.p;
  const flat = fx.look.solid > 0;
  const softMote = 1 + 0.65 * fx.look.edge;
  const softCrisp = 1 + 0.3 * fx.look.edge;
  const alphaTwinkle = 1 - fx.look.solid * 0.88;
  const pace = calm ? 0.5 : 1;
  const n = Math.max(2, Math.round(p.count * (0.7 + 0.3 * Math.sqrt(fx.intensity))));

  const ribbonClose = {
    size: keys([0, 1], [0.18, 0.52], [0.44, 0]),
    alpha: keys([0, 1], [0.42, 1], [0.46, 0]),
  };
  const spriteClose = {
    size: keys([0, 1], [0.18, 0.54], [0.46, 0]),
  };

  const start = fx.rand.next();
  const threadFade = fade(0.16, 0.2);

  for (let i = 0; i < n; i++) {
    const baseLane = n <= 1 ? 0 : (i / (n - 1) - 0.5) * 2;
    const lane = baseLane * 0.86 + (fx.rand.next() - 0.5) * 0.22;
    const offset = (start + i / n) % 1;
    const phase = fx.rand.next() * TAU;
    const frayPhase = fx.rand.next() * TAU;
    const len = p.length * (i === 0 ? 1 : 0.78 + 0.24 * fx.rand.next());
    const freq = 2.9 + 1.5 * fx.rand.next();
    const tilt = 0.08 + 0.16 * fx.rand.next();
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);
    const baseWidth = p.width * (1 - 0.18 * Math.abs(lane)) * (flat ? 1.32 : 1.05);
    const swayTravel = 0.75 * p.drift * (calm ? 0.16 : 1);
    const riseTravel = 0.42 * p.drift * (calm ? 0.14 : 1);

    const age = (u: number) => (u + offset) % 1;
    const cycleT = (u: number) => (calm ? 0.5 + 0.07 * Math.sin(TAU * u + phase) : age(u));
    const weight = (u: number) => {
      const env = calm ? 0.88 + 0.08 * Math.sin(TAU * u + phase) : threadFade(age(u));
      return baseWidth * env;
    };

    const threadPath = (s: number, u: number): Vec2 => {
      const t = cycleT(u);
      const localX = (s - 0.5) * len;
      const primaryBend = p.wave * Math.sin(freq * s - TAU * t + phase);
      const fineRipple = 0.2 * p.wave * Math.sin(freq * 2.2 * s - TAU * 2 * t + phase * 1.4);
      const curlX = 0.14 * p.wave * Math.cos(freq * s - TAU * t + phase);
      const x0 = localX + curlX;
      const y0 = primaryBend + fineRipple;
      const rx = x0 * cosT - y0 * sinT + swayTravel * (t - 0.5);
      const ry = x0 * sinT + y0 * cosT + p.spread * lane + riseTravel * (t - 0.5);
      return [rx, ry];
    };

    const taper = (s: number) =>
      Math.pow(Math.sin(Math.PI * s), 0.44) * (0.84 + 0.24 * Math.sin(Math.PI * (s * 1.35)));

    const strand = {
      path: threadPath,
      segments: 18,
      head: 1,
      tail: 0,
      taper,
      close: ribbonClose,
    };

    // Luminous sheath / outer casing behind each incandescent thread.
    fx.ribbon({
      ...strand,
      name: 'halo',
      width: (u) => weight(u) * (flat ? 1.54 : 2.75),
      color: ['secondary', 'accent', 'secondary', 'primary', 'secondary'],
      alpha: flat ? 1 : 0.46,
      glow: flat ? 0.2 : 0.88,
    });

    // Hot glowing filament core.
    fx.ribbon({
      ...strand,
      name: 'threads',
      width: weight,
      color: ['primary', 'core', 'core', 'accent', 'primary'],
      alpha: 1,
      glow: 0.95,
    });

    // Loose fraying fibres peeling tangentially off the parent filament and curling into the drift.
    if (p.fray > 0) {
      const frayLen = (0.42 + 0.16 * len) * (0.42 + 0.58 * p.fray);
      const frayWidth = baseWidth * (0.5 + 0.18 * p.fray) * (flat ? 1.12 : 1);
      const frayTaper = (s: number) => (1 - s * 0.85) * Math.pow(Math.sin(Math.PI * (0.08 + 0.92 * s)), 0.3);

      for (let f = 0; f < 3; f++) {
        const anchorS =
          f === 0
            ? 0.25 + 0.12 * fx.rand.next()
            : f === 1
              ? 0.52 + 0.14 * fx.rand.next()
              : 0.74 + 0.12 * fx.rand.next();
        const sideSign = f % 2 === 0 ? 1 : -1;
        const fPhase = frayPhase + f * 2.05;
        const fScale = f === 2 ? 0.78 : 1;

        const frayPath = (s: number, u: number): Vec2 => {
          const [ax, ay] = threadPath(anchorS, u);
          const [bx, by] = threadPath(Math.min(0.98, anchorS + 0.04), u);
          const tx = bx - ax;
          const ty = by - ay;
          const mag = Math.hypot(tx, ty) || 1;
          const ux = tx / mag;
          const uy = ty / mag;
          const nx = -uy * sideSign;
          const ny = ux * sideSign;
          const t = cycleT(u);
          const along = s * frayLen * fScale * 0.82;
          const peel = s * s * frayLen * fScale * (0.68 + 0.26 * Math.sin(TAU * t + fPhase));
          const flutter = 0.22 * p.wave * s * s * Math.sin(4.8 * s - TAU * t + fPhase);
          const lift = 0.2 * p.drift * s * s * (calm ? 0.22 : 0.72);
          return [ax + ux * along + nx * (peel + flutter), ay + uy * along + ny * (peel + flutter) + lift];
        };

        fx.ribbon({
          name: 'frays',
          path: frayPath,
          segments: 7,
          head: 1,
          tail: 0,
          taper: frayTaper,
          width: (u) => {
            const env = calm ? 0.85 : threadFade(age(u));
            return frayWidth * fScale * env;
          },
          color: ['accent', 'primary', 'secondary', 'secondary'],
          alpha: 1,
          glow: flat ? 0.24 : 0.65,
          close: ribbonClose,
        });
      }
    }
  }

  const fieldW = Math.max(1.4, p.length * 0.86);
  const fieldH = Math.max(0.65, p.spread * 1.18 + p.wave * 0.65);

  const twinkle = (amount: number) => (pt: Particle): void => {
    const wave = 0.5 + 0.5 * Math.sin(pt.age * (7 + pt.r[3] * 7) + pt.r[1] * TAU);
    pt.size *= 1 + (wave - 0.5) * 0.3 * amount;
    pt.alpha *= clamp01(1 - (1 - wave) * 0.22 * amount * alphaTwinkle);
  };

  // Rising buoyant glowing embers and bright darting sparks drifting off the threads.
  if (p.embers > 0) {
    const emberRate = p.embers * fx.intensity;
    fx.sprites({
      name: 'embers',
      sprite: 'mote',
      rate: emberRate,
      life: calm ? [1.5, PERIOD] : [0.75, PERIOD / 2],
      from: { shape: 'box', w: fieldW, h: fieldH, at: [0, -0.3] },
      dir: UP - 0.16,
      spread: 0.68,
      speed: [0.35 * p.drift * pace, 0.92 * p.drift * pace],
      gravity: -3.5 * p.drift * pace,
      drag: DRAG,
      size: [0.06 * softMote, 0.118 * softMote],
      sizeOver: keys([0, 0.2], [0.12, 1], [0.68, 0.86], [0.9, 0.4], [1, 0.1]),
      alpha: 0.98,
      alphaOver: fade(0.08, 0.26),
      color: ['core', 'primary', 'accent', 'secondary'],
      glow: 1,
      wobble: { amp: (0.26 + 0.48 * p.wave) * (calm ? 0.2 : 1), freq: calm ? 0.6 : 1.5 },
      each: twinkle(calm ? 0.25 : 0.85),
      close: spriteClose,
    });

    fx.sprites({
      name: 'embers',
      sprite: 'spark',
      rate: emberRate * 0.45,
      life: calm ? [1.0, PERIOD / 2] : [0.5, PERIOD / 3],
      from: { shape: 'box', w: fieldW * 0.88, h: fieldH * 0.82, at: [0, -0.25] },
      dir: UP - 0.2,
      spread: 0.55,
      speed: [0.65 * p.drift * pace, 1.3 * p.drift * pace],
      gravity: -4.4 * p.drift * pace,
      drag: DRAG,
      size: [0.048 * softCrisp, 0.076 * softCrisp],
      aspect: [1.8, 3.0],
      rot: 'velocity',
      sizeOver: keys([0, 0.25], [0.14, 1], [0.72, 0.78], [1, 0.1]),
      alpha: 0.95,
      alphaOver: fade(0.08, 0.28),
      color: ['core', 'accent', 'primary'],
      glow: 1,
      wobble: { amp: (0.2 + 0.36 * p.wave) * (calm ? 0.2 : 1), freq: calm ? 0.6 : 1.7 },
      each: twinkle(calm ? 0.2 : 0.68),
      close: spriteClose,
    });
  }

  // Tumbling cooling ash and cinder flakes drifting gently away from the filaments.
  if (p.cinders > 0) {
    fx.sprites({
      name: 'cinders',
      sprite: 'shard',
      rate: p.cinders * fx.intensity,
      life: calm ? [1.5, PERIOD] : [0.75, PERIOD / 2],
      from: { shape: 'box', w: fieldW * 0.92, h: fieldH * 0.85, at: [0, 0.12] },
      dir: 0.16,
      spread: 1.05,
      speed: [0.22 * p.drift * pace, 0.64 * p.drift * pace],
      gravity: 1.35 * p.drift * pace,
      drag: DRAG + 0.2,
      size: [0.068 * softCrisp, 0.114 * softCrisp],
      aspect: [1.15, 1.65],
      rot: [0, TAU],
      spin: calm ? [-0.4, 0.4] : [-2.8, 2.8],
      sizeOver: keys([0, 0.24], [0.14, 1], [0.72, 0.84], [0.92, 0.4], [1, 0.1]),
      alpha: 0.94,
      alphaOver: fade(0.1, 0.28),
      color: ['accent', 'secondary', 'primary', 'secondary'],
      glow: 0.45,
      wobble: { amp: (0.28 + 0.48 * p.wave) * (calm ? 0.2 : 1), freq: calm ? 0.5 : 1.3 },
      close: spriteClose,
    });
  }

  // Soft warm ambient light tied to the halo part for lit hosts.
  fx.light({
    name: 'halo',
    pos: [0, 0],
    color: 'primary',
    intensity: (u) => (0.62 + 0.14 * Math.sin(u * TAU)) * Math.min(1.4, 0.6 + 0.1 * n),
    radius: Math.max(2.6, p.length * 1.1),
    close: { alpha: keys([0, 1], [0.45, 0.24], [0.7, 0]) },
  });

  fx.sound('rain', { loop: true, volume: 0.16, pitch: 0.74 });
  fx.sound('sparkle', { when: 'stop', volume: 0.18, pitch: 0.86 });
}

export default defineEffect({
  id: 'fire.ember-threads',
  title: 'Glowing ember threads',
  category: 'fire',
  use: 'Place in warm air, around a forge, hearth or magical weave to show luminous floating threads shedding drifting embers and ash.',
  find: {
    en: [
      'glowing threads with drifting embers',
      'ember threads',
      'cooling ember ash thread',
      'fraying dark threads drifting',
      'glowing filaments',
      'floating fiery strands',
      'burning silk wisps',
    ],
    zh: [
      '发光丝线与飘散余烬',
      '余烬丝线',
      '冷却灰烬丝线',
      '飘散磨损暗线',
      '炽热浮丝',
    ],
  },
  events: ['fire.burn', 'ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 2.65,
  extentMax: 4.5,
  kind: 'strips',
  objects: [],
  elemental: true,
  params: {
    count: { default: 5, min: 2, max: 8, about: 'Number of glowing threads drifting across the air.' },
    length: { default: 3.3, min: 1.6, max: 4.5, about: 'Length of each luminous thread in units.' },
    width: { default: 0.11, min: 0.072, max: 0.17, about: 'Thickness of each glowing thread core.' },
    spread: { default: 1.25, min: 0.25, max: 1.85, about: 'Vertical separation between the floating threads.' },
    wave: { default: 0.42, min: 0.1, max: 0.8, about: 'Amplitude of the undulating curves along the threads.' },
    fray: { default: 1, min: 0, max: 2, about: 'Length and boldness of loose fraying fibres peeling off the threads; 0 for none.' },
    embers: { default: 16, min: 0, max: 32, about: 'Glowing embers and sparks rising per second; 0 for none.' },
    cinders: { default: 6, min: 0, max: 24, about: 'Cooling ash and cinder flakes drifting per second; 0 for none.' },
    drift: { default: 1, min: 0.35, max: 1.65, about: 'How briskly threads sway and how strongly embers rise on the heat.' },
  },
  variants: {
    coolingAsh: {
      about: 'A pair of dying ember threads cool into pale ash, shedding slow cinders as their glow dims.',
      colors: ['#d4572a', '#635856', '#b8aba5', '#f2a979'],
      glow: 0.52,
      speed: 0.65,
      params: { count: 2, length: 3.4, width: 0.105, spread: 0.48, wave: 0.28, fray: 1.35, embers: 4, cinders: 22, drift: 0.55 },
    },
    frayingDark: {
      about: 'Tattered charcoal-slate threads unravel into drifting loose fibres and falling dark ash.',
      colors: ['#564a63', '#2e2638', '#877896', '#9e8fad'],
      glow: 0.12,
      speed: 0.8,
      params: { count: 6, length: 3.2, width: 0.105, spread: 1.45, wave: 0.62, fray: 1.95, embers: 0, cinders: 20, drift: 0.85 },
    },
    emberStorm: {
      about: 'Dense blazing gold-orange filaments whip swiftly through a heavy rising storm of sparks.',
      colors: ['#ff9824', '#bd2d0a', '#ffe85c', '#fff9d6'],
      glow: 1.3,
      speed: 1.4,
      params: { count: 8, length: 3.9, width: 0.14, spread: 1.65, wave: 0.68, fray: 0.5, embers: 30, cinders: 5, drift: 1.45 },
    },
    spiritSilk: {
      about: 'Smooth turquoise spirit threads float serenely with luminous motes and no dark ash.',
      colors: ['#32e8d2', '#126d82', '#9efcff', '#ebffff'],
      glow: 1.15,
      speed: 0.72,
      params: { count: 4, length: 3.7, width: 0.115, spread: 1.25, wave: 0.34, fray: 0, embers: 18, cinders: 0, drift: 0.7 },
    },
    mossThreads: {
      about: 'Faintly glowing mossy green threads drift softly while shedding frayed fibres and falling moss flecks.',
      colors: ['#6ea84f', '#2f5228', '#9fd676', '#c8f0a4'],
      glow: 0.34,
      speed: 0.65,
      params: { count: 5, length: 3.3, width: 0.105, spread: 1.35, wave: 0.46, fray: 1.65, embers: 0, cinders: 18, drift: 0.5 },
    },
  },
  build(fx) {
    buildThreads(fx, false);
  },
  reduced(fx) {
    buildThreads(fx, true);
  },
});
