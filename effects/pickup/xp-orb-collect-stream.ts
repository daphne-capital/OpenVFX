import { bump, clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { orbBloom, xpCollectCrest } from '../../shapes/pickup-xp-orb-collect-stream.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param =
  | 'scatterCount'
  | 'popHeight'
  | 'orbSize'
  | 'scatterRadius'
  | 'streamReach'
  | 'hangTime'
  | 'streamArcs'
  | 'sparkles';

const DURATION = 1.45;
const TRAIL_STEPS = 5;

interface Orb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hangEnd: number;
  curveSign: number;
  phase: number;
  sizeMul: number;
  done: boolean;
  arrivedAt: number;
  hx: number[];
  hy: number[];
}

interface OrbSimState {
  orbs: Orb[];
}

/** Shared builder for normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Param>, calm: boolean): void {
  const count = Math.round(fx.p.scatterCount);
  const popHeight = fx.p.popHeight;
  const orbSize = fx.p.orbSize;
  const scatterR = fx.p.scatterRadius;
  const reach = fx.p.streamReach;
  const hangTime = fx.p.hangTime;
  const arcCount = Math.round(fx.p.streamArcs);
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const sizeK = Math.min(1.2, 0.82 + 0.18 * k);
  const phase = fx.rand.next();

  // Default collect destination along +x when the game passes no live target.
  const goalAt = (): Vec2 => fx.target ?? [reach, 0.2];
  const collectAt = Math.min(DURATION - 0.42, hangTime + 0.54);

  // ---- 1. Split-open kill bloom at origin (0, 0) where the foe bursts into orbs
  fx.shape(orbBloom, {
    name: 'splitBloom', at: 0, dur: 0.36, pos: [0, 0],
    size: (u) => {
      const grow = calm ? ease.outCubic(clamp01(u / 0.28)) : ease.outBack(clamp01(u / 0.24));
      const shrink = 1 - ease.in(clamp01((u - 0.52) / 0.48));
      const s = (0.48 + 0.52 * scatterR) * sizeK * (0.28 + 0.72 * grow) * shrink;
      return flat && s < 0.08 ? 0 : s;
    },
    rot: (u) => phase * TAU + (calm ? 0 : 0.45 * ease.out(u)),
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.75,
    alpha: flat ? 1 : keys([0, 0.95], [0.55, 0.85], [1, 0]),
    p: { radius: 0.68, petals: 8, hollow: ramp(0.08, 0.62, ease.outCubic) },
  });
  if (flat) {
    fx.shape(solidRing, {
      name: 'splitBloom', at: 0.02, dur: 0.3, pos: [0, 0], size: (0.62 + 0.52 * scatterR) * sizeK,
      color: 'accent', color2: 'core', glow: 0,
      p: { radius: ramp(0.18, 0.9, ease.outCubic), width: ramp(0.18, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'splitBloom', at: 0.02, dur: 0.32, pos: [0, 0], size: (0.65 + 0.55 * scatterR) * sizeK,
      color: 'accent', color2: 'core', glow: 0.85,
      alpha: calm ? keys([0, 0], [0.22, 0.55], [1, 0]) : fall(0.22, ease.out),
      p: { radius: ramp(0.16, 0.92, ease.outCubic), width: ramp(0.16, 0.03, ease.out) },
    });
  }

  // ---- 2. Sweeping magnetic stream ribbons curving from the floating orb ring into the player
  if (arcCount >= 1) {
    const arcStart = Math.max(0.18, hangTime * 0.72);
    const arcDur = Math.min(DURATION - 0.08 - arcStart, 0.82);
    for (let i = 0; i < arcCount; i += 1) {
      const slot = arcCount === 1 ? 0 : (i / (arcCount - 1)) * 2 - 1;
      const startAng = slot * 1.15 + (i % 2 === 0 ? 0.35 : -0.35);
      const sx = Math.cos(startAng) * scatterR * 0.62;
      const sy = Math.sin(startAng) * scatterR * 0.45 + popHeight * 0.58;
      const ctrlY = sy + slot * (0.45 + 0.38 * popHeight) + 0.25 * popHeight;
      fx.ribbon({
        name: 'streamArcs', at: arcStart + i * 0.03, dur: Math.max(0.24, arcDur - i * 0.03), segments: 20,
        path: (s, u): Vec2 => {
          const g = goalAt();
          const cx = lerp(sx, g[0], 0.46);
          const wave = calm ? 0 : 0.08 * Math.sin(s * 6 - u * 16 + i * 1.7);
          // Quadratic Bezier sweep from the burst halo into the player collect point.
          const omt = 1 - s;
          const x = omt * omt * sx + 2 * omt * s * cx + s * s * g[0];
          const y = omt * omt * sy + 2 * omt * s * ctrlY + s * s * g[1] + wave * Math.sin(s * Math.PI);
          return [x, y];
        },
        head: (u) => ease.outCubic(clamp01(u / 0.52)),
        tail: (u) => ease.in(clamp01((u - 0.3) / 0.7)),
        width: (u) => {
          const w = (flat ? 0.11 : 0.098) * orbSize * (1 - ease.in(clamp01((u - 0.74) / 0.26)));
          return flat && w < 0.026 ? 0 : w;
        },
        taper: (s) => 0.35 + 0.65 * Math.sin(s * Math.PI),
        color: i % 2 === 0 ? ['secondary', 'primary', 'core'] : ['secondary', 'accent', 'core'],
        alpha: flat ? 1 : keys([0, 0.9], [0.76, 0.85], [1, 0]),
        glow: 0.85,
      });
    }
  }

  // ---- 3. Hero XP Orb ring & magnetic homing collect stream (`fx.sim`: burst -> arc -> hang -> tilt -> stream)
  const simCount = Math.max(4, count);
  // Flat themes enlarge small marks via chunk: compensate so toon/pixel orbs stay crisp and individually separated.
  const baseOrbR = (0.175 / Math.pow(fx.look.chunk, 0.85)) * orbSize * sizeK;
  fx.sim<OrbSimState>({
    name: 'orbs',
    init(rng) {
      const orbs: Orb[] = [];
      for (let i = 0; i < simCount; i += 1) {
        const ang = (i / simCount) * TAU + rng.range(-0.16, 0.16);
        // Outward burst velocity scaled by scatterRadius and popHeight.
        const outV = (1.75 + 2.25 * scatterR) * rng.range(0.86, 1.14);
        const vx = Math.cos(ang) * outV;
        const vy = Math.sin(ang) * outV * 0.72 + (1.6 + 2.25 * popHeight) * rng.range(0.88, 1.12);
        const hangEnd = hangTime + (i / Math.max(1, simCount - 1)) * 0.26 + rng.range(0, 0.05);
        orbs.push({
          x: Math.cos(ang) * 0.08,
          y: Math.sin(ang) * 0.08,
          vx,
          vy,
          hangEnd,
          curveSign: i % 2 === 0 ? 1 : -1,
          phase: rng.next() * TAU,
          sizeMul: rng.range(0.85, 1.18),
          done: false,
          arrivedAt: 99,
          hx: Array.from({ length: TRAIL_STEPS }, () => 0),
          hy: Array.from({ length: TRAIL_STEPS }, () => 0),
        });
      }
      return { orbs };
    },
    step(state, dt, t, _rng, io) {
      const targetX = io.target[0] !== 0 || io.target[1] !== 0 ? io.target[0] : reach;
      const targetY = io.target[0] !== 0 || io.target[1] !== 0 ? io.target[1] : 0.2;
      const popPhase = Math.max(0.14, hangTime * 0.65);

      for (let i = 0; i < state.orbs.length; i += 1) {
        const o = state.orbs[i];
        if (o && !o.done) {
          // Shift trail history every fixed step.
          for (let h = TRAIL_STEPS - 1; h > 0; h -= 1) {
            o.hx[h] = o.hx[h - 1] ?? o.x;
            o.hy[h] = o.hy[h - 1] ?? o.y;
          }
          o.hx[0] = o.x;
          o.hy[0] = o.y;

          if (t < popPhase) {
            // Phase 1: Burst outward & arc up under real gravity + wind.
            o.vy -= 6.2 * io.gravity * dt;
            o.vx += io.wind * 0.45 * dt;
            const damp = Math.exp(-3.4 * dt);
            o.vx *= damp;
            o.vy *= damp;
          } else if (t < o.hangEnd) {
            // Phase 2: Hang for a breath in a buoyant levitating ring, gently starting to tilt toward the player.
            const uHang = clamp01((t - popPhase) / Math.max(0.06, o.hangEnd - popPhase));
            const damp = Math.exp(-5.5 * dt);
            o.vx *= damp;
            o.vy *= damp;
            const bob = calm ? 0 : Math.cos(t * 9 + o.phase) * 0.35;
            o.vy += (bob - 0.8 * io.gravity * (1 - uHang)) * dt;
            // Gentle magnetic lean toward the player as the breath finishes.
            const dx = targetX - o.x;
            const dy = targetY - o.y;
            const dist = Math.max(0.1, Math.hypot(dx, dy));
            o.vx += ((dx / dist) * 3.2 * uHang * uHang + io.wind * 0.25) * dt;
            o.vy += (dy / dist) * 3.2 * uHang * uHang * dt;
          } else {
            // Phase 3: Accelerate into a curved magnetic collect stream straight to the player.
            const uStream = clamp01((t - o.hangEnd) / 0.42);
            const dx = targetX - o.x;
            const dy = targetY - o.y;
            const dist = Math.max(0.05, Math.hypot(dx, dy));
            const nx = dx / dist;
            const ny = dy / dist;
            // Perpendicular curve impulse early in the flight so orbs arc gracefully instead of snapping linearly.
            const swirl = (1 - uStream) * (calm ? 1.5 : 5.2) * o.curveSign;
            const pull = (calm ? 14 : 24) + 28 * uStream;
            o.vx += (nx * pull - ny * swirl + io.wind * 0.2) * dt;
            o.vy += (ny * pull + nx * swirl) * dt;
            const steer = Math.exp(-4.2 * dt);
            o.vx *= steer;
            o.vy *= steer;

            if (dist < 0.22 || t > DURATION - 0.12) {
              o.done = true;
              o.arrivedAt = t;
              o.x = targetX;
              o.y = targetY;
            }
          }

          o.x += o.vx * dt;
          o.y += o.vy * dt;

          // Honour a game's floor if provided.
          if (io.floor !== null && o.y < io.floor.y) {
            o.y = io.floor.y;
            o.vy = Math.abs(o.vy) * io.floor.bounce;
            o.vx *= Math.max(0, 1 - io.floor.friction);
          }
        }
      }
    },
    draw(state, pen, t, io) {
      const keep = Math.max(4, Math.round(state.orbs.length * Math.max(0.55, io.density)));
      const endShrink = 1 - ease.in(clamp01((t - (DURATION - 0.24)) / 0.2));
      if (endShrink <= 0.02) return;

      for (let i = 0; i < Math.min(keep, state.orbs.length); i += 1) {
        const o = state.orbs[i];
        if (o && !o.done) {
          const intro = ease.outBack(clamp01(t / 0.14));
          const speed = Math.hypot(o.vx, o.vy);
          const angle = speed > 0.2 ? Math.atan2(o.vy, o.vx) : 0;
          const stretch = t > o.hangEnd ? Math.min(2.2, 1 + speed * 0.085) : 1;
          const pulse = 1 + (calm ? 0.04 : 0.14) * Math.sin(t * 14 + o.phase);
          const r = baseOrbR * o.sizeMul * intro * pulse * endShrink;
          if (!flat || r >= 0.045) {
            // Shimmering comet-bead trail behind each moving orb.
            if (t > 0.08) {
              for (let h = 1; h < TRAIL_STEPS; h += 1) {
                const frac = 1 - h / TRAIL_STEPS;
                const tr = r * (0.38 + 0.42 * frac);
                if (!flat || tr >= 0.04) {
                  pen.mark({
                    x: o.hx[h] ?? o.x,
                    y: o.hy[h] ?? o.y,
                    size: tr,
                    sprite: pix ? 'square' : 'mote',
                    color: h <= 2 ? 'accent' : 'secondary',
                    alpha: flat ? 1 : 0.55 * frac * endShrink,
                    glow: 0.75,
                    rand: (i * 0.13 + h * 0.07) % 1,
                  });
                }
              }
            }

            // Outer luminous orb aura / ring (`secondary` colour share).
            pen.mark({
              x: o.x,
              y: o.y,
              size: r * (flat ? 1.28 : 1.55),
              aspect: stretch,
              rot: angle,
              sprite: flat ? 'disc' : 'mote',
              color: 'secondary',
              alpha: flat ? 1 : 0.72 * endShrink,
              glow: 0.85,
              rand: (i * 0.19) % 1,
            });

            // Main faceted XP orb body (`primary`).
            pen.mark({
              x: o.x,
              y: o.y,
              size: r,
              aspect: stretch,
              rot: angle,
              sprite: 'disc',
              color: 'primary',
              alpha: flat ? 1 : 0.96 * endShrink,
              glow: 0.7,
              rand: (i * 0.29) % 1,
            });

            // Crisp twinkling inner star highlight (`accent` / `core`).
            pen.mark({
              x: o.x,
              y: o.y,
              size: r * (flat ? 0.62 : 0.78),
              rot: pix ? 0 : t * 2.5 + o.phase,
              sprite: pix ? 'square' : 'star',
              color: i % 3 === 0 ? 'accent' : 'core',
              alpha: flat ? 1 : 0.95 * endShrink,
              glow: 1,
              rand: (i * 0.37) % 1,
            });
          }
        }
      }
    },
  });

  // ---- 4. Absorption chime crest at the player collect point when the stream lands
  const collectDur = Math.max(0.28, DURATION - 0.16 - collectAt);
  fx.shape(xpCollectCrest, {
    name: 'collectPop', at: collectAt, dur: collectDur,
    pos: () => goalAt(),
    size: (u) => {
      const pop = calm ? ease.outCubic(clamp01(u / 0.24)) : ease.outBack(clamp01(u / 0.2));
      const shrink = 1 - ease.in(clamp01((u - 0.5) / 0.5));
      const s = (0.64 + 0.34 * orbSize) * sizeK * (0.25 + 0.75 * pop) * shrink;
      return flat && s < 0.22 ? 0 : s;
    },
    rot: (u) => (calm ? 0 : 0.6 * ease.out(u)),
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.85,
    alpha: flat ? 1 : keys([0, 0.95], [0.55, 0.88], [1, 0]),
    p: { radius: 0.68, ring: ramp(0.24, 0.65, ease.outCubic) },
  });
  if (flat) {
    fx.shape(solidRing, {
      name: 'collectPop', at: collectAt + 0.04, dur: Math.min(0.32, collectDur),
      pos: () => goalAt(), size: (0.72 + 0.35 * orbSize) * sizeK,
      color: 'accent', color2: 'core', glow: 0,
      p: { radius: ramp(0.2, 0.92, ease.outCubic), width: ramp(0.18, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'collectPop', at: collectAt + 0.04, dur: Math.min(0.34, collectDur),
      pos: () => goalAt(), size: (0.76 + 0.38 * orbSize) * sizeK,
      color: 'accent', color2: 'core', glow: 0.9,
      alpha: calm ? keys([0, 0], [0.22, 0.6], [1, 0]) : fall(0.24, ease.out),
      p: { radius: ramp(0.2, 0.92, ease.outCubic), width: ramp(0.16, 0.03, ease.out) },
    });
  }

  // ---- 5. Burst scatter sparks & absorption sparkles (real gravity for `forces-kept`)
  if (fx.p.sparkles >= 1) {
    const spCount = fx.p.sparkles * n;
    // Outward kill-scatter glints with real downward gravity.
    fx.sprites({
      name: 'sparkles', sprite: 'spark', at: 0.01, count: spCount * 0.55, emit: 0.06, life: [0.3, 0.58],
      from: { shape: 'ring', r: 0.14 }, spread: TAU,
      speed: calm ? [1.2 * scatterR, 2.4 * scatterR] : [2.4 * scatterR, 5.0 * scatterR],
      drag: 2.8, gravity: 5.2,
      size: [0.055 * orbSize, 0.095 * orbSize], aspect: [2.2, 4.0],
      sizeOver: pix ? keys([0, 0.5], [0.2, 1], [0.76, 0.65], [1, 0]) : fall(0.32),
      alphaOver: pix ? undefined : fall(0.45),
      color: ['core', 'primary', 'secondary'], glow: 0.95,
    });
    // Rising buoyant absorption sparkles popping off the collect crest.
    const g = goalAt();
    fx.sprites({
      name: 'sparkles', sprite: 'flare', at: collectAt + 0.02, count: spCount * 0.45, emit: 0.1,
      life: [0.24, Math.max(0.28, collectDur - 0.04)],
      from: { shape: 'disc', r: 0.22, at: g }, spread: TAU,
      speed: calm ? [0.8, 1.8] : [1.6, 3.6], drag: 3.4, gravity: -2.2,
      size: [0.11 * orbSize, 0.19 * orbSize],
      sizeOver: pix ? keys([0, 0.45], [0.25, 1], [0.75, 0.55], [1, 0]) : bump(0.25),
      alphaOver: pix ? undefined : fade(0.08, 0.45),
      rot: pix ? 0 : [0, 1.5], spin: pix ? 0 : [-3, 3],
      color: ['core', 'accent', 'primary'], glow: 0.95,
    });
  }

  // ---- 6. Light, tactile cues, collect signal, and melodic audio chimes
  fx.light({
    name: 'light', dur: 0.45, pos: [0, 0.2], color: 'primary',
    intensity: keys([0, 1.5], [0.25, 0.9], [1, 0]), radius: 2.8 + scatterR,
  });
  fx.light({
    name: 'light', at: collectAt, dur: Math.min(0.42, collectDur), pos: goalAt(), color: 'accent',
    intensity: keys([0, 0.4], [0.22, 1.6], [1, 0]), radius: 3.0,
  });
  fx.signal('collect', collectAt);
  fx.feel(calm ? { at: 0, hitstop: 15 } : { at: 0, shake: 0.14 });
  if (!calm) {
    fx.feel({ at: collectAt, shake: 0.1, zoom: 0.03 });
  }
  fx.sound('pop', { at: 0, volume: 0.8, pitch: 1.15 });
  fx.sound('sparkle', { at: Math.max(0.18, hangTime * 0.85), volume: 0.72, pitch: 1.05 });
  fx.sound('coin', { at: collectAt, volume: 0.85, pitch: 1.1 });
}

export default defineEffect({
  id: 'pickup.xp-orb-collect-stream',
  title: 'XP Orb Collect Stream',
  category: 'pickup',
  kind: 'spray',
  objects: [],
  source: 'xp-orb-collect-stream/xp-orb-kill-bloom-scatter',
  use: 'A defeated foe splits open into a ring of XP orbs that arc up, hang for a breath, and stream magnetically into the player; pass target for the player position.',
  find: {
    en: ['xp orb', 'experience orbs', 'collect stream', 'kill drop', 'homing pickup', 'orb scatter', 'magnet loot', 'soul orb'],
    zh: ['经验球', '经验光球', '掉落吸收', '磁吸经验', '击杀光球', '光球收集'],
  },
  events: ['pickup.item', 'score.gain', 'pickup.gem'],
  timing: 'once',
  duration: DURATION,
  extent: 2.55,
  center: [1.1, 0.25],
  // At scatterRadius 1.85, popHeight 2.1, streamReach 3.8 and orbSize 1.65 the orbs and crests reach ~4.1 units from center.
  extentMax: 4.5,
  elemental: true,
  params: {
    scatterCount: {
      default: 9, min: 4, max: 16,
      about: 'Number of XP orbs bursting from the split bloom and streaming to the player; rounded to a whole number.',
    },
    popHeight: {
      default: 1.15, min: 0.45, max: 2.1,
      about: 'How high the XP orbs arc upward out of the split bloom before hanging and curving toward the player.',
    },
    orbSize: {
      default: 1, min: 0.55, max: 1.65,
      about: 'Size of each glowing XP orb, its trail beads and the collect chime crest.',
    },
    scatterRadius: {
      default: 1.05, min: 0.5, max: 1.85,
      about: 'Outward spread radius of the initial kill-bloom ring before the orbs tilt into the stream.',
    },
    streamReach: {
      default: 2.4, min: 1.2, max: 3.8,
      about: 'Distance along +x to the default collect point when no live target is passed by the game.',
    },
    hangTime: {
      default: 0.34, min: 0.14, max: 0.54,
      about: 'Seconds the burst orbs float and hover in mid-air before accelerating toward the player.',
    },
    streamArcs: {
      default: 3, min: 0, max: 5,
      about: 'Number of sweeping magnetic flow ribbons guiding the orbs into the collect crest; 0 for none. Rounded to a whole number.',
    },
    sparkles: {
      default: 14, min: 0, max: 32,
      about: 'Number of burst sparks and absorption flare sparkles around the bloom and collect point; 0 for none.',
    },
  },
  variants: {
    goldenXp: {
      about: 'Classic golden-white RPG experience burst: twelve big radiant gold orbs with high hover and bright sparkles.',
      colors: ['#ffd43b', '#ff8c1a', '#fff6b8', '#ffffff'],
      params: { scatterCount: 12, orbSize: 1.25, popHeight: 1.45, sparkles: 24 },
    },
    bossDrop: {
      about: 'A massive emerald-and-gold boss defeat fountain: sixteen wide-scattering orbs, five sweeping flow arcs and a rich sparkle shower.',
      colors: ['#2ee89a', '#0f8c6c', '#ffe95c', '#f5fffa'],
      params: { scatterCount: 16, scatterRadius: 1.6, popHeight: 1.7, orbSize: 1.25, hangTime: 0.44, streamArcs: 5, sparkles: 30 },
      shake: 1.5,
    },
    quickSip: {
      about: 'A snappy minion pickup: five compact violet-cyan orbs that hop lightly and zip straight in with no flow ribbons.',
      colors: ['#7c5cff', '#3d24a8', '#5cf2ff', '#ffffff'],
      speed: 1.3,
      params: { scatterCount: 5, orbSize: 0.72, popHeight: 0.65, scatterRadius: 0.65, hangTime: 0.16, streamArcs: 0, sparkles: 6 },
      parts: { streamArcs: { off: true } },
    },
    orangePlasma: {
      about: 'A glowing stream of orange plasma bends toward the target and narrows to a hot yellow tip.',
      colors: ['#ff7108', '#ff3904', '#ff9a18', '#ffdf73'],
      glow: 2,
      params: { streamReach: 3.25, hangTime: 0.15, streamArcs: 1, scatterCount: 6, scatterRadius: 0.5, popHeight: 2.1, orbSize: 1.65, sparkles: 0 },
      parts: { orbs: { size: 0.28 }, splitBloom: { off: true }, collectPop: { off: true }, streamArcs: { size: 3.2 } },
    },
    soulSiphon: {
      about: 'A hypnotic slow-motion spirit siphon: glowing ice-blue and magenta wisps drifting across a long magnetic reach.',
      colors: ['#6be0ff', '#5b36d6', '#ff7ae2', '#f2fcff'],
      speed: 0.78, glow: 1.4,
      params: { streamReach: 3.1, hangTime: 0.48, streamArcs: 4, orbSize: 1.15, sparkles: 20 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
