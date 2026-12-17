import { clamp01, defineEffect, ease, fade, hash01, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { mossBed } from '../../shapes/nature-firefly-moss-glow.ts';

type Params =
  | 'fireflies'
  | 'patchRadius'
  | 'hoverHeight'
  | 'blinkRate'
  | 'flySize'
  | 'glow'
  | 'wander'
  | 'spores';

/**
 * Four seconds: a whole number of drawings in every stepped theme (60 at 15 fps in toon,
 * 48 at 12 fps in pixel) and divisible by the spore longest life (1.0 s), so the loop closes cleanly.
 */
const PERIOD = 4;
/** Seconds after stop() for the fireflies to wink out and the moss bed to settle. */
const RELEASE = 1.0;
const COHORTS = 4;
const UP = Math.PI / 2;

/**
 * Cushion anchors matching the seven moss mounds in `mossBed` (normalized inside the moss quad),
 * so the first fireflies and ground light pools hover directly above real moss cushions.
 */
const CUSHIONS: readonly (readonly [number, number])[] = [
  [-0.37, 0.28],
  [0.25, 0.31],
  [-0.01, 0.03],
  [0.49, -0.04],
  [-0.48, -0.15],
  [-0.14, -0.36],
  [0.32, -0.33],
];

/**
 * Organic firefly blink envelope over one cycle of `PERIOD / blinks` seconds:
 * crisp warm flash-on, luminous glowing hold, smooth taper down to a dark resting pause
 * so individual fireflies unmistakably blink ON and OFF across the moss cushions.
 */
function blinkPulse(u: number, blinks: number, phase: number, calm: boolean): number {
  const cycleSec = PERIOD / blinks;
  const cyc = (u * blinks + phase) % 1;
  const t = (cyc < 0 ? cyc + 1 : cyc) * cycleSec;
  if (calm) {
    const span = Math.min(cycleSec * 0.62, 1.6);
    if (t >= span) return 0;
    return Math.sin((t / span) * Math.PI) ** 1.35;
  }
  const rise = Math.min(0.12, cycleSec * 0.12);
  const hold = Math.min(0.38, cycleSec * 0.32);
  const end = Math.min(0.78, cycleSec * 0.56);
  if (t >= end) return 0;
  if (t < rise) return ease.outCubic(t / rise);
  if (t < hold) return 1 - 0.08 * ((t - rise) / Math.max(1e-4, hold - rise));
  const tail = clamp01((t - hold) / Math.max(1e-4, end - hold));
  return 0.92 * (1 - ease.inOut(tail)) ** 1.35;
}

interface FlySample {
  gx: number;
  gy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  blink: number;
  scale: number;
}

/**
 * Pure closed-loop firefly ground projection (`gx`, `gy`), hovering position (`x`, `y`),
 * velocity and blink brightness (0..1) at period phase `u`. Uses integer harmonics of TAU
 * so the 4 s loop closes identically with no seam.
 */
function sampleFirefly(
  seed: number,
  index: number,
  total: number,
  u: number,
  patchR: number,
  hoverH: number,
  wander: number,
  blinkRate: number,
  rotCos: number,
  rotSin: number,
  calm: boolean,
  out: FlySample,
): void {
  const h = (ch: number): number => hash01(seed, index, ch);

  // Anchor the first wave of fireflies directly over the moss cushions, and scatter extra ones across the bed.
  let ax: number;
  let ay: number;
  const cushion = CUSHIONS[index % CUSHIONS.length];
  if (cushion && index < CUSHIONS.length * 2) {
    const jitterR = index < CUSHIONS.length ? 0.10 : 0.22;
    const jx = (h(1) - 0.5) * jitterR;
    const jy = (h(2) - 0.5) * jitterR;
    const lx = (cushion[0] + jx) / 1.18;
    const ly = (cushion[1] + jy) / 1.18;
    // Rotate with the mossBed shape (inverse of shader's rot2).
    ax = (lx * rotCos + ly * rotSin) * patchR * 1.14;
    ay = (-lx * rotSin + ly * rotCos) * patchR * 1.14;
  } else {
    const ang = h(1) * TAU;
    const rad = Math.sqrt(0.18 + 0.82 * h(2)) * patchR * 1.02;
    ax = Math.cos(ang) * rad;
    ay = Math.sin(ang) * rad * 0.78;
  }

  // Gentle integer-harmonic figure-eight drift around the home moss cushion.
  const roam = (calm ? 0.22 : 1) * wander;
  const wxAmp = Math.min(patchR * 0.28, (0.20 + 0.16 * h(3)) * roam);
  const wyAmp = Math.min(patchR * 0.20, (0.14 + 0.12 * h(4)) * roam);
  const ph1 = h(5) * TAU;
  const ph2 = h(6) * TAU;
  const ph3 = h(7) * TAU;
  const ph4 = h(8) * TAU;

  const th = u * TAU;
  const th2 = th * 2;
  const dx = wxAmp * (0.66 * Math.sin(th + ph1) + 0.34 * Math.cos(th2 + ph2));
  const dy = wyAmp * (0.64 * Math.cos(th + ph3) + 0.36 * Math.sin(th2 + ph4));

  const k = TAU / PERIOD;
  const vx = wxAmp * k * (0.66 * Math.cos(th + ph1) - 0.68 * Math.sin(th2 + ph2));
  const vy = wyAmp * k * (-0.64 * Math.sin(th + ph3) + 0.72 * Math.cos(th2 + ph4));

  // Hover height above the moss cushion: some fireflies hover low near the moss tufts, others dance higher above.
  const baseHover = hoverH * (0.34 + 0.82 * h(9));
  const bobAmp = (calm ? 0.04 : 0.12) * Math.min(hoverH, 1.1);
  const bob = bobAmp * Math.sin(th + h(10) * TAU);

  // Staggered asynchronous blink rhythm: even at min firefly count, at least one firefly is always cresting.
  const blinks = Math.max(1, Math.round((1.25 + 1.05 * h(11)) * blinkRate));
  const stagger = index < 4 ? index * 0.25 + 0.06 : (index / Math.max(1, total) + 0.15 * h(12)) % 1;
  const blink = blinkPulse(u, blinks, stagger, calm);

  out.gx = ax + dx;
  out.gy = ay + dy;
  out.x = out.gx;
  out.y = out.gy * 0.50 + baseHover + bob;
  out.vx = vx;
  out.vy = vy * 0.50 + bobAmp * k * Math.cos(th + h(10) * TAU);
  out.blink = blink;
  out.scale = 0.78 + 0.42 * h(13);
}

/** Gust sway state so wind and gravity gently bend the hovering fireflies within the moss clearing. */
interface Gust {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

function make(fx: Fx<Params>, calm: boolean): void {
  const patchR = fx.p.patchRadius;
  const hoverH = fx.p.hoverHeight;
  const blinkRate = fx.p.blinkRate;
  const flySize = fx.p.flySize;
  const glowGain = fx.p.glow;
  const wander = fx.p.wander;
  const sporeRate = fx.p.spores;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const onDark = fx.look.backdrop === 'dark';

  const playSeed = fx.rand.int(0x7fffffff);
  const seedPhase = hash01(playSeed, 99, 1);
  const rotAngle = (seedPhase - 0.5) * 0.24;
  const rotCos = Math.cos(rotAngle);
  const rotSin = Math.sin(rotAngle);

  const total = Math.max(4, Math.round(fx.p.fireflies * fx.intensity));
  // Mild crowding compression so dense swarms keep crisp individual blinks.
  const spacing = Math.sqrt((Math.PI * patchR * patchR) / total);
  const fillRatio = (0.34 + 0.08 * glowGain) * flySize / Math.max(0.25, spacing);
  const room = (1 + fillRatio ** 4) ** -0.18;
  const sizeMul = flySize * room;

  // Synced cushion blink curves for the mossBed shader (matches the first 4 hero fireflies' blink clocks).
  const cushionCurve = (idx: number): ((u: number) => number) => {
    const blinks = Math.max(1, Math.round((1.25 + 1.05 * hash01(playSeed, idx, 11)) * blinkRate));
    const phase = idx * 0.25 + 0.06;
    return (u: number) => blinkPulse(u, blinks, phase, calm);
  };

  // ---- 1. Ground woodland moss cushion bed (`moss`, object part, `space: 'ground'`).
  const mossQuad = patchR * 1.18 * k;
  fx.shape(mossBed, {
    name: 'moss',
    dur: PERIOD,
    space: 'ground',
    size: mossQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.5 : 0,
    alpha: flat ? 1 : 0.96,
    close: {
      size: keys([0, 1], [0.14, 1.03], [0.56, 0]),
      ...(soft ? { alpha: keys([0, 1], [0.12, 0.92], [0.54, 0]) } : {}),
    },
    p: {
      b1: cushionCurve(0),
      b2: cushionCurve(1),
      b3: cushionCurve(2),
      b4: cushionCurve(3),
      glow: glowGain,
      phase: seedPhase,
      solid: flat ? 1 : 0,
    },
  });

  const ownFlyRecolour = fx.recoloured('fireflies', true);
  const ownGlintRecolour = fx.recoloured('glints', true);

  // ---- 2. Ground firefly light pools cast onto the moss cushions (`glowPools`, `space: 'ground'`).
  fx.sim<Gust>({
    name: 'glowPools',
    space: 'ground',
    init: () => ({ x: 0, y: 0, vx: 0, vy: 0 }),
    step(s, dt, _t, _rng, io) {
      const ax = io.wind * 0.45 - 10 * s.x - 5.5 * s.vx;
      const ay = fx.look.lift * 0.25 - 10 * s.y - 5.5 * s.vy;
      s.vx += ax * dt;
      s.vy += ay * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    },
    draw(s, pen, t, io) {
      if (io.density <= 0) return;
      const n = Math.max(2, Math.round(total * io.density));
      const dx = s.x / (1 + Math.abs(s.x) / (0.28 * patchR));
      const dy = s.y / (1 + Math.abs(s.y) / (0.24 * patchR));
      const u = (t / PERIOD) % 1;
      const opening = ease.outCubic(clamp01(t / 0.35));
      const sample: FlySample = { gx: 0, gy: 0, x: 0, y: 0, vx: 0, vy: 0, blink: 0, scale: 1 };
      const poolBase = (soft ? 0.26 + 0.22 * glowGain : 0.085 + 0.055 * glowGain) * sizeMul * (0.72 + 0.28 * room);

      for (let i = 0; i < n; i += 1) {
        const start = (i % COHORTS) * 0.08;
        const leave = io.stopped ? 1 - ease.smooth(clamp01((io.sinceStop / RELEASE - start) / 0.26)) : 1;
        if (leave > 0) {
          sampleFirefly(
            playSeed, i, n, u, patchR, hoverH, wander, blinkRate, rotCos, rotSin, calm, sample,
          );
          const b = sample.blink;
          if (b >= (flat ? 0.30 : 0.05)) {
            const x = sample.gx + dx;
            const y = Math.max(io.floor?.y ?? -Infinity, sample.gy + dy);
            const role: Role = i % 3 === 0 ? 'primary' : 'accent';
            const poolSize = poolBase * sample.scale * (0.32 + 0.72 * b) * opening * leave;
            if (poolSize > 0.01) {
              if (soft) {
                pen.mark({
                  x,
                  y,
                  sprite: 'glow',
                  color: role,
                  size: poolSize,
                  alpha: (0.14 + (0.26 + 0.22 * glowGain) * b) * (onDark ? 1 : 0.85) * opening * leave,
                  glow: 1,
                });
              } else {
                // Flat themes: crisp stylized diamond light-dapples shimmering on the moss surface beneath blinking fireflies.
                pen.mark({
                  x,
                  y,
                  sprite: 'diamond',
                  color: role,
                  size: poolSize * (pix ? 0.78 : 0.86),
                  alpha: 1,
                  glow: 0,
                });
              }
            }
          }
        }
      }
    },
  });

  // ---- 3. Blinking fireflies hovering and drifting above the moss (`fireflies`, `space: 'view'`).
  fx.sim<Gust>({
    name: 'fireflies',
    init: () => ({ x: 0, y: 0, vx: 0, vy: 0 }),
    step(s, dt, _t, _rng, io) {
      const ax = io.wind - 10 * s.x - 5.5 * s.vx;
      const ay = fx.look.lift + 0.45 * (1 - io.gravity) - 10 * s.y - 5.5 * s.vy;
      s.vx += ax * dt;
      s.vy += ay * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    },
    draw(s, pen, t, io) {
      if (io.density <= 0) return;
      const n = Math.max(2, Math.round(total * io.density));
      const dx = s.x / (1 + Math.abs(s.x) / (0.32 * patchR));
      const dy = s.y / (1 + Math.abs(s.y) / (0.35 * (patchR + hoverH)));
      const u = (t / PERIOD) % 1;
      const opening = ease.outCubic(clamp01(t / 0.35));
      const sample: FlySample = { gx: 0, gy: 0, x: 0, y: 0, vx: 0, vy: 0, blink: 0, scale: 1 };
      const bodyBase = (soft ? 0.142 : pix ? 0.098 : 0.132) * sizeMul;
      const haloBase = (0.25 + 0.22 * glowGain) * sizeMul * (0.72 + 0.28 * room);

      for (let i = 0; i < n; i += 1) {
        const start = (i % COHORTS) * 0.08;
        const leave = io.stopped ? 1 - ease.smooth(clamp01((io.sinceStop / RELEASE - start) / 0.26)) : 1;
        if (leave > 0) {
          sampleFirefly(
            playSeed, i, n, u, patchR, hoverH, wander, blinkRate, rotCos, rotSin, calm, sample,
          );
          const tick = Math.floor(t * 24 + 1e-6);
          const jitter = 0.22 * fx.look.jitter;
          const jx = jitter ? jitter * (hash01(playSeed, i, 41, tick) - 0.5) : 0;
          const jy = jitter ? jitter * (hash01(playSeed, i, 42, tick) - 0.5) : 0;

          const x = sample.x + dx + jx;
          const y = Math.max(io.floor?.y ?? -Infinity, sample.y + dy + jy);
          const b = sample.blink;
          const bodyRole: Role = i % 3 === 0 ? 'primary' : 'accent';
          const coreRole: Role = ownFlyRecolour ? 'primary' : 'core';

          // Soft luminous halo directly around the blinking firefly lantern.
          if (soft && b > 0.05) {
            pen.mark({
              x,
              y,
              sprite: 'glow',
              color: bodyRole,
              size: haloBase * sample.scale * (0.36 + 0.72 * b) * opening * leave,
              alpha: (0.08 + (0.36 + 0.26 * glowGain) * b) * (onDark ? 1 : 0.88) * opening * leave,
              glow: 1,
            });
          }

          // On flat/pixel themes, let resting fireflies wink cleanly off so the blinking rhythm is unmistakable.
          const blinkScale = flat ? (b < 0.12 ? 0 : 0.34 + 0.84 * b) : 0.26 + 0.88 * b;
          const flySz = bodyBase * sample.scale * blinkScale * opening * leave;
          if (flySz > 0.008) {
            pen.mark({
              x,
              y,
              sprite: 'mote',
              color: bodyRole,
              size: flySz,
              alpha: soft ? Math.min(1, (onDark ? 0.18 : 0.30) + 0.82 * b) * opening * leave : 1,
              glow: 1,
              rand: hash01(playSeed, i, 29),
            });

            // Hot glowing lantern center when the firefly blinks bright.
            if (b > 0.22) {
              const coreSz = flySz * (soft ? 0.56 : 0.50) * clamp01((b - 0.14) / 0.86);
              if (coreSz > 0.01) {
                pen.mark({
                  x,
                  y,
                  sprite: 'mote',
                  color: coreRole,
                  size: coreSz,
                  alpha: soft ? Math.min(1, 0.45 + 0.55 * b) * opening * leave : 1,
                  glow: 1,
                  rand: hash01(playSeed, i, 31),
                });
              }
            }
          }
        }
      }
    },
  });

  // ---- 4. Crisp peak twinkle flares flashing at the crest of each firefly blink (`glints`).
  fx.sim<Gust>({
    name: 'glints',
    init: () => ({ x: 0, y: 0, vx: 0, vy: 0 }),
    step(s, dt, _t, _rng, io) {
      const ax = io.wind - 10 * s.x - 5.5 * s.vx;
      const ay = fx.look.lift + 0.45 * (1 - io.gravity) - 10 * s.y - 5.5 * s.vy;
      s.vx += ax * dt;
      s.vy += ay * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    },
    draw(s, pen, t, io) {
      if (io.density <= 0) return;
      const n = Math.max(2, Math.round(total * io.density));
      const dx = s.x / (1 + Math.abs(s.x) / (0.32 * patchR));
      const dy = s.y / (1 + Math.abs(s.y) / (0.35 * (patchR + hoverH)));
      const u = (t / PERIOD) % 1;
      const opening = ease.outCubic(clamp01(t / 0.35));
      const sample: FlySample = { gx: 0, gy: 0, x: 0, y: 0, vx: 0, vy: 0, blink: 0, scale: 1 };
      const glintBase = (soft ? 0.25 : pix ? 0.16 : 0.22) * sizeMul * (0.78 + 0.28 * glowGain);

      for (let i = 0; i < n; i += 1) {
        const start = (i % COHORTS) * 0.08;
        const leave = io.stopped ? 1 - ease.smooth(clamp01((io.sinceStop / RELEASE - start) / 0.26)) : 1;
        if (leave > 0) {
          sampleFirefly(
            playSeed, i, n, u, patchR, hoverH, wander, blinkRate, rotCos, rotSin, calm, sample,
          );
          const thresh = soft ? 0.42 : 0.36;
          const crest = clamp01((sample.blink - thresh) / (1 - thresh));
          if (crest > 0.06) {
            const tick = Math.floor(t * 24 + 1e-6);
            const jitter = 0.22 * fx.look.jitter;
            const jx = jitter ? jitter * (hash01(playSeed, i, 41, tick) - 0.5) : 0;
            const jy = jitter ? jitter * (hash01(playSeed, i, 42, tick) - 0.5) : 0;

            const x = sample.x + dx + jx;
            const y = Math.max(io.floor?.y ?? -Infinity, sample.y + dy + jy);
            const role: Role = ownGlintRecolour ? 'primary' : i % 2 === 0 ? 'core' : 'accent';

            pen.mark({
              x,
              y,
              sprite: 'flare',
              color: role,
              size: glintBase * sample.scale * (0.42 + 0.80 * ease.outCubic(crest)) * opening * leave,
              alpha: soft ? (onDark ? 0.92 : 0.96) * crest * opening * leave : 1,
              rot: pix ? 0 : (hash01(playSeed, i, 21) - 0.5) * 0.55,
              glow: 1,
            });
          }
        }
      }
    },
  });

  // ---- 5. Buoyant glowing moss pollen motes lifting slowly off the cushions (`spores`, real negative gravity).
  if (sporeRate > 0) {
    fx.sprites({
      name: 'spores',
      dur: PERIOD,
      sprite: 'mote',
      rate: sporeRate * fx.intensity,
      // Longest life (1.0 s) divides PERIOD (4.0 s) evenly so the looping stream has no seam.
      life: [0.5, 1.0],
      from: { shape: 'disc', r: patchR * 0.72, at: [0, 0.04] },
      dir: UP,
      spread: 0.65,
      speed: calm ? [0.16, 0.34] : [0.24, 0.56],
      gravity: -(calm ? 0.72 : 1.08),
      drag: 1.55,
      size: [0.052, 0.092],
      sizeOver: pix
        ? keys([0, 0.4], [0.2, 1], [0.74, 0.68], [1, 0])
        : keys([0, 0.3], [0.2, 1], [0.76, 0.7], [1, 0.12]),
      alphaOver: pix ? undefined : fade(0.14, 0.34),
      wobble: calm ? undefined : { amp: 0.14, freq: 1.5 },
      color: ['accent', 'primary', 'secondary'],
      glow: 0.95,
      close: { size: keys([0, 1], [0.24, 0]) },
    });
  }

  // ---- 6. Warm pulsing ambient light cast over the mossy floor for hosts with lighting (`light`).
  fx.light({
    name: 'light',
    dur: PERIOD,
    pos: [0, 0.35],
    color: 'accent',
    radius: patchR * 2.1 + 1.2,
    intensity: (u) =>
      (0.45 + 0.18 * Math.sin(u * TAU * 2) + 0.12 * Math.cos(u * TAU * 3)) *
      Math.min(1.6, 0.55 + 0.48 * glowGain),
    close: { alpha: keys([0, 1], [0.16, 0.82], [0.58, 0]) },
  });

  // Gentle woodland shimmer on entry and soft wink-out chime on stop.
  fx.sound('sparkle', { volume: 0.2, pitch: 1.1 });
  fx.sound('sparkle', { when: 'stop', volume: 0.16, pitch: 0.86 });
}

export default defineEffect({
  id: 'nature.firefly-moss-glow',
  title: 'Firefly moss glow',
  category: 'nature',
  use: 'Blinking fireflies hover and wink above a bed of woodland moss cushions, casting localized pools of warm light onto the mossy tufts with twinkling glints and rising pollen; place on forest ground and stop when the player moves on.',
  find: {
    en: [
      'blinking firefly glow on moss',
      'firefly moss glow',
      'fireflies on moss',
      'glowing moss fireflies',
      'blinking fireflies moss',
      'woodland moss glow',
      'forest floor fireflies',
      'bioluminescent moss',
      'mossy glade lights',
    ],
    zh: ['苔藓萤火虫微光', '苔藓萤光', '闪烁萤火虫苔藓', '林地苔藓微光', '夜光苔藓', '流萤苔藓'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.35,
  // At defaults (patchRadius 1.55, hoverHeight 1.05, flySize 1, glow 1): moss quad 1.83 around [0,0],
  // center [0, 0.42] -> bottom reach 2.25, top fireflies/spores ~2.25.
  extent: 2.5,
  center: [0, 0.42],
  // At all params max (patchRadius 2.3, hoverHeight 1.85, flySize 1.8, glow 1.8, wander 1.5, spores 36):
  // moss quad 2.71 -> bottom -2.71 (3.13 from center y=0.42), top fireflies + halo ~3.85 (3.43 from center).
  extentMax: 4.0,
  elemental: true,
  kind: 'flock',
  objects: ['moss'],
  params: {
    fireflies: {
      default: 14,
      min: 4,
      max: 32,
      about: 'Number of blinking fireflies hovering and winking above the moss patch.',
    },
    patchRadius: {
      default: 1.55,
      min: 0.9,
      max: 2.3,
      about: 'Radius of the woodland moss cushion bed on the ground, in units.',
    },
    hoverHeight: {
      default: 1.05,
      min: 0.4,
      max: 1.85,
      about: 'How high above the moss cushions the blinking fireflies hover, in units.',
    },
    blinkRate: {
      default: 1.0,
      min: 0.5,
      max: 2.25,
      about: 'How quickly the fireflies blink on and off over the moss; 1 is a calm woodland rhythm.',
    },
    flySize: {
      default: 1.0,
      min: 0.6,
      max: 1.8,
      about: 'Size of each blinking firefly light and its peak star glint, as a share of the default.',
    },
    glow: {
      default: 1.0,
      min: 0.3,
      max: 1.8,
      about: 'Strength and reach of the luminous glow pools cast onto the moss cushions.',
    },
    wander: {
      default: 0.7,
      min: 0.15,
      max: 1.5,
      about: 'How widely each firefly drifts around its home moss cushion between blinks.',
    },
    spores: {
      default: 14,
      min: 0,
      max: 36,
      about: 'Buoyant glowing moss pollen motes rising slowly into the air; 0 for none.',
    },
  },
  variants: {
    woodland: {
      about: 'Classic nocturnal forest moss in lush emerald with warm golden-amber blinking fireflies and drifting pollen.',
      colors: ['#68e86b', '#174f32', '#ffe95c'],
      params: { fireflies: 18, glow: 1.3, blinkRate: 0.9, spores: 18 },
    },
    bogLanterns: {
      about: 'Slow, large ghostly teal marsh lights hovering low over a wide moss bank with sleepy blinks and no star glints.',
      colors: ['#3ef0d0', '#0e424a', '#a8fff0'],
      speed: 0.7,
      params: {
        patchRadius: 2.1,
        hoverHeight: 0.4,
        fireflies: 10,
        flySize: 1.55,
        blinkRate: 0.55,
        glow: 1.6,
        wander: 0.35,
        spores: 8,
      },
      parts: { glints: { off: true } },
    },
    twilightSwarm: {
      about: 'A lively violet-and-gold midsummer swarm of rapid blinking fireflies dancing high above a compact mossy knoll.',
      colors: ['#c77dff', '#2f195f', '#ffd859'],
      shapes: { mote: 'diamond' },
      params: {
        fireflies: 28,
        patchRadius: 1.3,
        hoverHeight: 1.35,
        blinkRate: 2.0,
        wander: 1.25,
        spores: 28,
      },
    },
    emberCushions: {
      about: 'Warm autumn copper-orange firefly sparks flickering over russet moss with crisp glints and zero rising spores.',
      colors: ['#ff7b38', '#5e1d14', '#ffe169'],
      params: {
        fireflies: 20,
        blinkRate: 1.55,
        flySize: 1.25,
        glow: 0.75,
        hoverHeight: 0.55,
        spores: 0,
      },
      parts: { glints: { size: 1.35 } },
    },
    floatingLights: {
      about: 'Moonlit silver-blue blinking fireflies and ground light pools alone, with the moss bed switched off for custom terrain.',
      colors: ['#7ad7ff', '#1b3d7a', '#e8f7ff'],
      params: { fireflies: 22, hoverHeight: 1.1, glow: 1.45, blinkRate: 1.2, spores: 22 },
      parts: { moss: { off: true } },
    },
    crystalPatches: {
      about: 'Clustered yellow crystal patches on the ground sparkling with crisp star glints across each facet, with hovering fireflies and rising spores turned off.',
      colors: ['#ffe624', '#7a5204', '#fff7a8'],
      params: {
        fireflies: 14,
        patchRadius: 1.85,
        hoverHeight: 0.4,
        blinkRate: 2.05,
        flySize: 1.0,
        glow: 0.55,
        wander: 0.15,
        spores: 0,
      },
      parts: {
        fireflies: { off: true },
        glowPools: { size: 0.7 },
        glints: { size: 1.45 },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
