import { clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { pressureWave } from '../../shapes/shockwave.ts';
import { ripple } from '../../shapes/warp.ts';

type Params = 'radius' | 'dust' | 'waveSpeed' | 'thickness' | 'ripples' | 'debris' | 'dustLift' | 'distortion';

/** Total length of the shockwave effect in seconds; wave finishes by waveSpeed, dust and debris settle before 0.80 s. */
const DURATION = 0.80;
/** Outer radius of the pressure ring inside its quad, leaving room for bloom without clipping. */
const WAVE_R = 0.88;

interface DustPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  rot: number;
  spin: number;
  hot: boolean;
  rand: number;
}

interface DustState {
  puffs: DustPuff[];
  nextWaveIdx: number;
}

/** Shared builder; `calm` is the reduced-motion version: calmer expanding wave, no warp, no shake/zoom, gentle dust. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius * Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const waveDur = calm ? Math.min(0.68, fx.p.waveSpeed * 1.2) : fx.p.waveSpeed;
  const thick = fx.p.thickness;
  const ripCount = fx.p.ripples;
  const dist = fx.p.distortion;
  const dustAmt = fx.p.dust;
  const dustLift = fx.p.dustLift;
  const debrisCount = fx.p.debris;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const quad = R / WAVE_R;
  // Scale puff sizes slightly inversely with chunk so flat themes don't blow dust into giant blobs.
  const puffScale = Math.sqrt(R / 5) / Math.pow(chunk, 0.35);

  // ---- 1. Brief compression pop at the origin (first ~0.09 s only, leaving the centre completely clear) ----
  if (!calm) {
    fx.shape(ring, {
      name: 'wave',
      dur: 0.1,
      size: R * 0.34,
      color: 'core',
      color2: 'accent',
      glow: soft ? 1 : 0.2,
      alpha: flat ? 1 : fall(0.25, ease.out),
      p: {
        radius: ramp(0.14, 0.86, ease.outExpo),
        width: ramp(0.22 * Math.min(1.4, chunk), 0),
        bloom: soft ? 0.9 : 0,
      },
    });
  }

  // ---- 2. Main racing pressure wave: thick, see-through rippling air ring with bright leading edge ----
  const waveRadius = (u: number): number => 0.08 + (WAVE_R - 0.08) * (calm ? ease.out(u) : ease.outCubic(u));
  const waveWidth = (u: number): number => {
    // Holds bold thickness as it races across the space, then thins cleanly to 0 before the last stepped frame.
    const env = keys([0, 0.58], [0.16, 1], [0.70, 0.65], [0.92, 0])(u);
    const bandBase = soft ? (calm ? 0.24 : 0.28) : 0.21;
    return (bandBase * thick * Math.min(1.32, 0.86 + 0.14 * chunk)) * env;
  };
  fx.shape(pressureWave, {
    name: 'wave',
    dur: waveDur + 0.04,
    size: quad,
    color: 'primary',
    color2: calm ? 'primary' : 'core',
    color3: 'accent',
    glow: soft ? (calm ? 0.32 : 0.58) : 0.15,
    alpha: flat
      ? 1
      : calm
        ? keys([0, 0], [0.18, 0.44], [0.74, 0.36], [0.94, 0])
        : keys([0, 0.58], [0.1, 0.76], [0.74, 0.62], [0.94, 0]),
    p: {
      radius: waveRadius,
      width: waveWidth,
      ripples: ripCount,
      turbulence: (calm ? 0.25 : 0.75) * dist,
      crest: (calm ? 0.62 : 0.76) + 0.14 * Math.min(1.5, chunk),
      inside: soft ? (calm ? 0.26 : 0.38) : 0,
      bloom: soft ? (calm ? 0.4 : 0.78) : 0,
    },
  });

  // Refractive scene warp racing along with the pressure front on hosts that provide the scene image.
  if (!calm && dist > 0.02) {
    fx.post(ripple, {
      name: 'wave',
      anchored: true,
      dur: waveDur + 0.04,
      alpha: keys([0, 0.4], [0.12, 1], [0.70, 0.7], [0.94, 0]),
      fallback: 'none',
      p: {
        radius: (u) => R * (0.1 + 0.9 * ease.outCubic(u)),
        width: ramp(0.45 * thick, 0.9 * thick, ease.out),
        strength: 0.16 * dist * Math.min(1.3, R / 4),
      },
    });
  }

  // ---- 3. Ground shock ring scouring the floor beneath the blast front ----
  fx.shape(pressureWave, {
    name: 'groundRing',
    space: 'ground',
    at: 0.015,
    dur: waveDur + 0.02,
    size: quad * 0.98,
    color: 'secondary',
    color2: 'accent',
    color3: 'secondary',
    glow: soft ? (calm ? 0.2 : 0.38) : 0.1,
    alpha: flat
      ? 1
      : calm
        ? keys([0, 0], [0.18, 0.32], [0.72, 0.24], [0.94, 0])
        : keys([0, 0.45], [0.12, 0.62], [0.72, 0.48], [0.94, 0]),
    p: {
      radius: waveRadius,
      width: (u) => waveWidth(u) * 0.78,
      ripples: Math.max(1, ripCount * 0.7),
      turbulence: (calm ? 0.2 : 0.95) * dist,
      crest: calm ? 0.65 : 0.82,
      inside: soft ? (calm ? 0.18 : 0.24) : 0,
      bloom: soft ? (calm ? 0.25 : 0.45) : 0,
    },
  });

  // ---- 4. Dust curtain: lifts along the ground ring right as the shock edge passes and falls back behind it ----
  if (dustAmt > 0.01) {
    // 4 cohesive perimeter rings triggered as the shock front crosses each radius; short-lived so the centre stays clear.
    const rings = [0.34, 0.54, 0.74, 0.90];
    const dustColor: Role = 'secondary';
    const litDustColor: Role = 'primary';
    fx.sim<DustState>({
      name: 'dust',
      space: 'ground',
      init: () => ({ puffs: [], nextWaveIdx: 0 }),
      step: (s, dt, t, rng, io) => {
        const waveU = clamp01(t / Math.max(0.05, waveDur));
        const frontFrac = 0.08 + 0.92 * (calm ? ease.out(waveU) : ease.outCubic(waveU));
        // Spawn a tight curtain of dust puffs along the ground ring the instant the shock edge crosses it.
        if (s.nextWaveIdx < rings.length && t <= waveDur + 0.02) {
          const targetFrac = rings[s.nextWaveIdx];
          if (targetFrac !== undefined && frontFrac >= targetFrac) {
            s.nextWaveIdx += 1;
            const ringR = R * targetFrac;
            // Flat themes get cleaner, less crowded silhouettes; soft themes get lush billowy dust rings.
            const densityBias = flat ? 0.72 : 1.05;
            const baseCount = Math.round((7 + 11 * targetFrac) * densityBias * dustAmt * io.intensity * io.density);
            const count = Math.max(0, Math.min(28, baseCount));
            for (let i = 0; i < count; i += 1) {
              const ang = ((i + rng.range(-0.28, 0.28)) / Math.max(1, count)) * TAU;
              const ca = Math.cos(ang);
              const sa = Math.sin(ang);
              const rJitter = ringR * rng.range(0.95, 1.03);
              // Edge kicks dust upward (+y) and gently outward; inner rings clear early so the centre stays spotless.
              const lift = (calm ? 1.8 : 3.2) * dustLift * rng.range(0.8, 1.2) * (1.1 - 0.2 * targetFrac);
              const shove = (calm ? 0.45 : 1.15) * (R / 5) * rng.range(0.65, 1.25);
              const maxLife = Math.max(0.18, Math.min(0.32, DURATION - t - 0.05));
              const life = rng.range(maxLife * 0.72, maxLife);
              s.puffs.push({
                x: ca * rJitter,
                y: sa * rJitter,
                vx: ca * shove,
                vy: sa * shove * 0.35 + lift,
                age: 0,
                life,
                size: (soft ? rng.range(0.46, 0.72) : rng.range(0.32, 0.48)) * puffScale * (0.78 + 0.28 * thick),
                rot: rng.angle(),
                spin: calm ? 0 : rng.range(-2.0, 2.0),
                hot: rng.next() < 0.55,
                rand: rng.next(),
              });
            }
          }
        }
        // Step physics: dust lifts, slows with air drag, and falls back down under real gravity + wind.
        const grav = (calm ? 5.0 : 10.5) * dustLift;
        const drag = Math.exp(-3.2 * dt);
        let write = 0;
        for (let i = 0; i < s.puffs.length; i += 1) {
          const p = s.puffs[i];
          if (p) {
            p.age += dt;
            if (p.age < p.life) {
              p.vx = (p.vx + io.wind * dt) * drag;
              p.vy = (p.vy - grav * io.gravity * dt) * drag;
              p.x += p.vx * dt;
              p.y += p.vy * dt;
              p.rot += p.spin * dt;
              s.puffs[write] = p;
              write += 1;
            }
          }
        }
        s.puffs.length = write;
      },
      draw: (s, pen) => {
        for (let i = 0; i < s.puffs.length; i += 1) {
          const p = s.puffs[i];
          if (p) {
            const u = clamp01(p.age / p.life);
            // Swell briskly as it lifts, then shrink cleanly to 0 at the end (no flat-theme grey ghost or pixel checker).
            const sz = p.size * keys([0, 0.42], [0.22, 1.15], [0.68, 0.95], [1, 0])(u);
            const a = flat ? 1 : keys([0, 0.28], [0.16, 0.85], [0.68, 0.58], [1, 0])(u);
            if (sz > 0.01 && a > 0.01) {
              pen.mark({
                x: p.x,
                y: p.y,
                size: sz,
                sprite: 'puff',
                color: p.hot && u < 0.55 ? litDustColor : dustColor,
                alpha: a,
                rot: p.rot,
                glow: soft ? 0.42 * (1 - u * 0.7) : 0,
                rand: p.rand,
              });
            }
          }
        }
      },
    });
  }

  // ---- 5. Light debris shoved outward by the blast front (real gravity arcs) ----
  if (debrisCount >= 1) {
    const topSpeed = (calm ? 2.6 : 6.4) * (R / 5);
    fx.sprites({
      name: 'debris',
      sprite: 'shard',
      at: 0.04,
      count: debrisCount * n,
      emit: 0.14,
      life: [0.32, 0.54],
      from: { shape: 'ring', r: R * 0.34 },
      speed: [topSpeed * 0.55, topSpeed],
      drag: 2.6,
      gravity: (calm ? 2.5 : 5.4) * (R / 5),
      size: [0.09, 0.165],
      aspect: [1.2, 2.2],
      rot: [0, TAU],
      spin: calm ? 0 : [-10, 10],
      sizeOver: keys([0, 0.55], [0.14, 1], [0.74, 0.88], [1, 0]),
      alphaOver: fade(0.05, 0.18),
      color: ['accent', 'primary', 'secondary'],
      glow: soft ? 0.5 : 0,
    });
  }

  // ---- 6. Radial supersonic air-rush streaks riding just behind the leading edge ----
  if (!calm) {
    const streakSpeed = 10.5 * (R / 5);
    fx.sprites({
      name: 'streaks',
      sprite: 'spark',
      at: 0.015,
      count: (14 + 6 * thick) * n,
      emit: 0.08,
      life: [0.18, 0.34],
      from: { shape: 'ring', r: R * 0.18 },
      speed: [streakSpeed * 0.65, streakSpeed],
      drag: 4.2,
      size: [0.05, 0.085],
      aspect: [3.2, 5.8],
      rot: 'velocity',
      sizeOver: keys([0, 0.6], [0.18, 1], [0.7, 0.7], [1, 0]),
      alphaOver: fall(0.45, ease.out),
      color: ['accent', 'primary', 'secondary'],
      glow: 0.9,
    });
  }

  // ---- Brief compression light, heavy thump sound and camera kick ----
  fx.light({
    name: 'light',
    dur: 0.28,
    color: 'primary',
    radius: R * 1.4,
    intensity: calm ? keys([0, 0], [0.22, 0.9], [1, 0]) : keys([0, 1.8], [0.15, 1.1], [1, 0]),
  });
  fx.sound('heavy', { volume: 1, pitch: 0.84 });
  fx.sound('whoosh', { at: 0.03, volume: 0.72, pitch: 0.78 });
  if (!calm) {
    fx.feel({ shake: 0.46, zoom: 0.045, hitstop: 42 });
  } else {
    fx.feel({ hitstop: 35 });
  }
}

export default defineEffect({
  id: 'explosion.shockwave',
  title: 'Shockwave',
  category: 'explosion',
  use: 'A fireless pressure wave from a bomb blast front, heavy stomp or sonic boom: play at the point of impact.',
  find: {
    en: ['shockwave', 'pressure wave', 'sonic boom', 'stomp', 'blast wave', 'concussion', 'air blast', 'force push', 'ground slam'],
    zh: ['冲击波', '气浪', '音爆', '震荡波', '重踏', '气波'],
  },
  events: ['explode.large', 'charge.release'],
  timing: 'once',
  duration: DURATION,
  extent: 5.7,
  // At radius 7.5 the pressure wave quad reaches 7.5 / 0.88 = 8.52 units.
  extentMax: 8.8,
  elemental: true,
  kind: 'rings',
  objects: [],
  needs: ['scene-image'],
  params: {
    radius: { default: 5, min: 2, max: 7.5, about: 'How far the shockwave ring races outward, in units; 5 is a wide pressure wave.' },
    dust: { default: 1, min: 0, max: 2.5, about: 'Amount of dust kicked up into the ground curtain as the wave passes; 0 leaves clean air.' },
    waveSpeed: { default: 0.5, min: 0.3, max: 0.68, about: 'Seconds the main pressure ring takes to race out to its full radius.' },
    thickness: { default: 1, min: 0.4, max: 2.0, about: 'Thickness of the rippling air band and its bright leading edge.' },
    ripples: { default: 2.5, min: 1, max: 5, about: 'Number of faint compression ripples trailing inside the air ring.' },
    debris: { default: 18, min: 0, max: 44, about: 'Pieces of light debris shoved outward by the blast front; 0 for none.' },
    dustLift: { default: 1, min: 0.4, max: 2.0, about: 'How high the kicked-up dust curtain lifts before falling back behind the wave.' },
    distortion: { default: 1, min: 0, max: 2.2, about: 'Strength of the air ripple turbulence along the crest and its scene-warp refraction.' },
  },
  variants: {
    sonicBoom: {
      about: 'A razor-sharp supersonic crack: an ice-white ring racing fast with tight ripples and almost no dust.',
      colors: ['#b8f2ff', '#4b9cff', '#ffffff'],
      params: { waveSpeed: 0.34, thickness: 0.65, ripples: 4.5, dust: 0.25, debris: 8, distortion: 1.8 },
      pitch: 1.35,
      shake: 1.2,
    },
    stomp: {
      about: 'A heavy earth-shaking stomp: a warm dust wave throwing up a tall, dense curtain of earth and tumbling debris.',
      colors: ['#e8c07d', '#9e6c3b', '#fff0cc'],
      params: { radius: 4.2, dust: 2.2, dustLift: 1.7, debris: 38, thickness: 1.35 },
      parts: { streaks: { off: true } },
      pitch: 0.72,
      shake: 1.6,
      hitstop: 1.4,
    },
    concussion: {
      about: 'A massive bomb blast front: wide reach, thick turbulent air shell, heavy distortion and a violent camera kick.',
      colors: ['#9ad8ff', '#3a5fa8', '#f0f8ff'],
      params: { radius: 7.0, thickness: 1.75, distortion: 2.0, dust: 1.8, debris: 32 },
      shake: 1.8,
      zoom: 1.6,
    },
    pulse: {
      about: 'A clean telekinetic push: a tight violet pressure ring with crisp ripples and no dust or flying debris.',
      colors: ['#b580ff', '#5733cc', '#efe0ff'],
      params: { radius: 3.0, waveSpeed: 0.38, thickness: 0.9, dust: 0, debris: 0, ripples: 3 },
      parts: { dust: { off: true }, debris: { off: true } },
      volume: 0.75,
      shake: 0.6,
    },
    tremor: {
      about: 'A low, slow ground shockwave: wide floor ring lifting a thick rolling wall of dust with no upper air shell.',
      colors: ['#d4b483', '#7a6348', '#f5e6cc'],
      params: { waveSpeed: 0.66, dust: 2.3, dustLift: 1.3, debris: 26, thickness: 1.4 },
      parts: { wave: { off: true } },
      pitch: 0.65,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
