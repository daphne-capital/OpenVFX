import { bump, defineEffect, ease, fade, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { lavaBlob, lavaCracks, lavaCrust } from '../../shapes/lava.ts';

type Params = 'radius' | 'crust' | 'popRate' | 'plates' | 'spatter' | 'embers' | 'heat' | 'drift';

const UP = Math.PI / 2;
// Three seconds: a whole number of drawings in every stepped theme (45 at 15 fps, 36 at 12 fps), so the loop never stutters.
const PERIOD = 3;
// Pool body sits at 0.78 of its quad half-size, leaving room for organic shoreline lobes and outer heat halo.
const POOL_R = 0.78;
// Opening grow-in duration; the standing loop starts right here so flat themes grow solidly instead of fading in.
const OPEN = 0.35;
// Cooling shrink-shut duration after stop().
const RELEASE = 0.7;

/** Size curve for the closing pool: brief thermal swell, then shrinks cleanly to zero well before the release ends. */
function closePool(e: number): number {
  if (e < 0.12) return 1 + 0.05 * ease.out(e / 0.12);
  const t = Math.min(1, (e - 0.12) / 0.68);
  return 1.05 * (1 - t * t);
}

/** Shared builder for normal and reduced-motion (`calm`) versions so both stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const k = Math.sqrt(fx.intensity);
  const quad = R / POOL_R;
  const drift = calm ? 0 : Math.round(fx.p.drift);
  const pops = calm ? Math.min(2, Math.round(fx.p.popRate)) : Math.round(fx.p.popRate);
  const heat = fx.p.heat;
  const phase = fx.rand.next();

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const introAlpha = flat ? 1 : fade(0.2, 0);
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };

  const poolShape = {
    radius: POOL_R,
    crust: fx.p.crust,
    plates: fx.p.plates,
    phase,
  };

  // ---- Opening: the molten pool wells up solidly on the floor, arriving at the exact size and phase of the standing loop.
  const introSize = (u: number): number => quad * (0.14 + 0.86 * ease.outCubic(u));
  const introTurn = (u: number): number => drift * (u - 1) * (OPEN / PERIOD);

  fx.shape(lavaCrust, {
    name: 'crust', loop: false, space: 'ground', dur: OPEN, size: introSize,
    color: 'primary', color2: 'secondary', color3: 'dark', glow: 0, alpha: introAlpha,
    p: { ...poolShape, drift: 0, turn: introTurn },
  });
  fx.shape(lavaCracks, {
    name: 'cracks', loop: false, space: 'ground', dur: OPEN, size: introSize,
    color: 'primary', color2: 'core', color3: 'accent', glow: flat ? 0 : 0.72, alpha: introAlpha,
    p: { ...poolShape, drift: 0, turn: introTurn },
  });

  // ---- Standing molten pool on the floor: drifting dark basalt plates with blazing magma fissures between them.
  fx.shape(lavaCrust, {
    name: 'crust', at: OPEN, space: 'ground', size: quad,
    color: 'primary', color2: 'secondary', color3: 'dark', glow: 0,
    p: { ...poolShape, drift, turn: 0 },
    close: { size: closePool },
  });
  fx.shape(lavaCracks, {
    name: 'cracks', at: OPEN, space: 'ground', size: quad,
    color: 'primary', color2: 'core', color3: 'accent', glow: flat ? 0 : 0.72,
    p: { ...poolShape, drift, turn: 0 },
    close: { size: closePool },
  });

  // ---- Bulging lava blisters that swell up through the cracks and burst, spattering glowing drops.
  // Staggered across the 3 s loop; each pop's droplet burst fires at the exact moment its blister ruptures.
  const win = 0.38;
  const popOffset = 0.72 * win * PERIOD;
  const spatterCount = fx.p.spatter * k;
  for (let i = 0; i < pops; i += 1) {
    const slot = (i + 0.12 + 0.22 * fx.rand.next()) / Math.max(pops, 1);
    const bPhase = (slot % 1 + 1) % 1;
    const ang = phase * TAU + (i * TAU) / Math.max(pops, 1) + fx.rand.range(-0.35, 0.35);
    const dist = R * fx.rand.range(0.16, 0.54);
    const bx = Math.cos(ang) * dist;
    const by = Math.sin(ang) * dist;
    const blobQuad = R * fx.rand.range(0.30, 0.40);

    fx.shape(lavaBlob, {
      name: 'blobs', at: OPEN, space: 'ground', pos: [bx, by], size: blobQuad,
      color: 'primary', color2: 'core', color3: 'secondary', glow: flat ? 0 : 0.68,
      p: { phase: bPhase, win, bulge: 0.58, show: 1 },
      close: { size: closePool },
    });

    if (spatterCount > 0) {
      // Burst at the exact rupture moment inside the 3 s loop; drops arc upward and fall back under real gravity.
      const popAt = OPEN + ((bPhase * PERIOD + popOffset) % PERIOD);
      fx.sprites({
        name: 'spatter', at: popAt, dur: PERIOD, loop: true, sprite: 'spark',
        count: spatterCount, emit: 0.04, life: [0.32, 0.48],
        from: { shape: 'disc', r: blobQuad * 0.28, at: [bx, by * 0.52] },
        dir: UP, spread: 1.5, speed: [1.7 + 0.35 * R, 2.7 + 0.5 * R],
        gravity: 9.8, drag: 0.5,
        size: [0.072, 0.125], aspect: [1.4, 2.3], rot: 'velocity',
        sizeOver: pix ? keys([0, 0.5], [0.15, 1], [0.78, 0.85], [1, 0]) : keys([0, 0.4], [0.15, 1], [0.75, 0.8], [1, 0.15]),
        alphaOver: pix ? undefined : fade(0.05, 0.25),
        color: ['core', 'primary', 'secondary'], glow: flat ? 0 : 0.85,
        close: shrinkOut,
      });
    }
  }

  // ---- Rising embers: buoyant glowing cinders drifting up from the molten cracks (1 s max life divides 3 s exactly).
  const emberRate = fx.p.embers * fx.intensity;
  const lift = 0.65 + 0.75 * heat;
  if (emberRate > 0) {
    fx.sprites({
      name: 'embers', sprite: 'mote', rate: emberRate, life: [0.65, 1],
      from: { shape: 'disc', r: R * 0.75 },
      dir: UP, spread: 0.55, speed: [0.3 * lift, 0.65 * lift],
      gravity: -(calm ? 0.6 : 1.25) * lift, drag: 1.35,
      wobble: calm ? undefined : { amp: 0.15, freq: 1.7 },
      size: [0.065, 0.112],
      sizeOver: pix ? keys([0, 0.45], [0.15, 1], [0.78, 0.8], [1, 0]) : keys([0, 0.25], [0.15, 1], [0.75, 0.75], [1, 0.15]),
      alphaOver: pix ? undefined : fade(0.12, 0.3),
      color: ['core', 'accent', 'accent', 'primary'], glow: flat ? 0 : 0.9,
      close: shrinkOut,
    });
  }

  // ---- Heat shimmer: rising undulating thermal ribbons above the pool, plus soft radiant haze on glowing themes.
  if (heat > 0.02) {
    const waveCount = calm ? 2 : 4;
    const waveH = (0.75 + 0.4 * R) * heat;
    const waveW = (flat ? 0.085 : 0.15) * Math.min(1.5, 0.55 + 0.55 * heat);
    for (let i = 0; i < waveCount; i += 1) {
      const rx = ((i + 0.5) / waveCount - 0.5) * R * 1.25;
      const ry = (fx.rand.next() - 0.5) * R * 0.3;
      const sway = (calm ? 0.04 : 0.14) * (0.7 + 0.3 * fx.rand.next());
      const startAt = (i / waveCount) * 1.5;
      const ribbonPhase = fx.rand.next() * TAU;

      fx.ribbon({
        name: 'shimmer', at: startAt, dur: 1.5, loop: true, segments: 18,
        path: (s, u) => [
          rx + sway * Math.sin(s * 6.5 - u * TAU * (calm ? 0.5 : 1.5) + ribbonPhase),
          ry + (u * 0.45 + s * 0.65) * waveH,
        ],
        head: ramp(0.25, 1, ease.out),
        tail: ramp(0, 0.75, ease.in),
        width: (u) => waveW * bump(0.45)(u),
        taper: (s) => Math.sin(s * Math.PI),
        color: ['accent', 'primary', 'secondary'],
        alpha: flat ? 1 : 0.5,
        glow: flat ? 0 : 0.85,
        close: { size: keys([0, 1], [0.35, 0]), alpha: keys([0, 1], [0.32, 1], [0.38, 0]) },
      });
    }

    if (soft) {
      const shimmerPulse = pulse(2);
      fx.shape(glow, {
        name: 'shimmer', pos: [0, 0.35 * R * Math.min(1.3, heat)],
        size: [R * 1.02, R * (0.65 + 0.25 * heat)],
        color: 'primary', color2: 'accent', glow: 0.9,
        alpha: (u) => (0.12 + 0.07 * shimmerPulse(u)) * Math.min(1.2, heat),
        p: { radius: 0.92, power: 2.2 },
        close: { alpha: keys([0, 1], [0.72, 0]) },
      });
    }
  }

  // ---- Dynamic light and thermal audio/feel.
  const breathe = pulse(1);
  fx.light({
    name: 'light', color: 'primary', pos: [0, 0.2],
    intensity: (u) => 0.85 + 0.25 * breathe(u),
    radius: R * 3.2,
    close: { alpha: keys([0, 1], [0.78, 0]) },
  });

  if (!calm) {
    fx.feel({ at: 0.05, shake: 0.08 * Math.min(1.5, fx.intensity) });
  }

  fx.sound('portal', { loop: true, pitch: 0.52, volume: 0.45 });
  if (pops > 0) {
    fx.sound('pop', { at: OPEN + 0.45, pitch: 0.68, volume: 0.5 });
  }
  fx.sound('whoosh', { when: 'stop', pitch: 0.62, volume: 0.42 });
}

export default defineEffect({
  id: 'liquid.lava-pool',
  title: 'Lava pool',
  category: 'liquid',
  use: 'A glowing pool of molten rock with drifting dark crust plates, popping magma blisters and rising heat shimmer; place on the floor as a volcanic hazard.',
  find: {
    en: ['lava pool', 'magma pool', 'molten rock', 'lava hazard', 'volcanic floor', 'magma cracks', 'bubbling lava', 'lava puddle'],
    zh: ['熔岩池', '岩浆池', '岩浆地面', '火山熔岩', '熔岩裂缝', '岩浆冒泡'],
  },
  events: ['fire.burn'],
  timing: 'loop',
  duration: PERIOD,
  attack: 0.25,
  release: RELEASE,
  extent: 2.5,
  center: [0, 0.2],
  extentMax: 4.9,
  elemental: true,
  params: {
    radius: { default: 1.6, min: 0.7, max: 3.0, about: 'Radius of the molten rock pool on the floor, in units.' },
    crust: { default: 0.62, min: 0.18, max: 0.84, about: 'Share of the surface covered by dark cooling crust plates: 0.18 is mostly open magma, 0.84 is tight crust with thin cracks.' },
    popRate: { default: 3, min: 0, max: 6, about: 'Molten blobs that bulge through the cracks and pop per 3 s loop; 0 for none. Rounded to a whole number.' },
    plates: { default: 5, min: 3, max: 9, about: 'Density of fractured rock plates across the pool: 3 for a few big slabs, 9 for many small chunks.' },
    spatter: { default: 7, min: 0, max: 16, about: 'Glowing molten drops thrown out each time a lava blob pops; 0 for none.' },
    embers: { default: 10, min: 0, max: 28, about: 'Hot embers drifting upward off the molten pool per second; 0 for none.' },
    heat: { default: 1, min: 0, max: 1.8, about: 'Height and strength of the rising heat shimmer waves and ember lift; 0 for none.' },
    drift: { default: 1, min: 0, max: 2, about: 'Cycles the crust plates shift and rock per 3 s loop; 0 holds the crust still. Rounded to a whole number so the loop has no jump.' },
  },
  variants: {
    magma: {
      about: 'Classic volcanic magma: blazing orange-gold fissures threading dark basalt crust with lively popping blisters and rising embers.',
      colors: ['#ff7a18', '#b82500', '#ffe04a'],
      params: { crust: 0.56, popRate: 4, spatter: 10, embers: 16 },
    },
    obsidian: {
      about: 'Cooling obsidian crust: broad dark rock slabs over razor-thin crimson cracks, slow drift and no popping blobs.',
      colors: ['#ff2e1a', '#5e0a0a', '#ff884d'],
      params: { crust: 0.82, plates: 4, popRate: 0, embers: 5, heat: 0.5 },
      parts: { blobs: { off: true }, spatter: { off: true } },
    },
    toxic: {
      about: 'Bubbling toxic sludge: acid-green cracks with frequent popping blisters, heavy spatter and thick rising shimmer.',
      colors: ['#96ff22', '#2f6e00', '#eaff66'],
      params: { crust: 0.35, popRate: 6, spatter: 14, heat: 1.4 },
      speed: 1.15,
    },
    void: {
      about: 'An abyssal fissure pool: deep violet-magenta cracks glowing through fractured shadow plates with brisk tectonic drift.',
      colors: ['#c04dff', '#3d0b73', '#ff5cc8'],
      params: { crust: 0.72, plates: 7, popRate: 2, embers: 14, drift: 2 },
      speed: 0.75,
    },
    caldera: {
      about: 'A wide volcanic caldera: a broad, churning open-magma basin with intense heat shimmer and constant eruptions.',
      colors: ['#ff5514', '#9e1900', '#ffd038'],
      params: { radius: 2.6, crust: 0.28, plates: 8, popRate: 6, spatter: 14, embers: 22, heat: 1.5 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
