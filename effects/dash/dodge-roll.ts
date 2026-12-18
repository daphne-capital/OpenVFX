import { defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle, Pen, Role, SimIo } from '../../core/index.ts';

type Params = 'length' | 'dust' | 'loops' | 'curlHeight' | 'ribbonWidth' | 'pebbles' | 'bounce' | 'stopPuff';

interface Pebble {
  spawnT: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  rot: number;
  spin: number;
  role: Role;
  r: number;
}

interface PebbleState {
  ready: boolean;
  pebbles: Pebble[];
}

function make(fx: Fx<Params>, calm: boolean): void {
  const L = fx.p.length;
  const loops = fx.p.loops;
  const H = fx.p.curlHeight * (calm ? 0.52 : 1);
  const W = fx.p.ribbonWidth * (calm ? 0.9 : 1);
  const sp = fx.p.stopPuff;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  // Keep puffs readable without bloating into oversized blobs on flat themes.
  const puffScale = 1 / Math.sqrt(fx.look.chunk);
  const phase = -0.25 + fx.rand.range(-0.18, 0.18);

  // Horizontal fold radius of each clockwise rolling loop: tuned so every turn curls back under itself cleanly.
  const loopSpan = L / loops;
  const rx = Math.min(H * 0.72, loopSpan * 0.44) * (calm ? 0.18 : 1);

  /** Clockwise rolling trochoid hugging the floor along +x. */
  const rollPath = (liftScale: number, phaseOff: number, heightScale: number, yBias = 0) => (s: number, u: number): [number, number] => {
    const phi = s * loops * TAU + phase + phaseOff;
    const env = Math.sin(Math.PI * (0.04 + 0.92 * s)) ** 0.3;
    const swell = 1 + 0.15 * ease.out(u);
    const x = s * L - rx * Math.sin(phi) * env * swell;
    const y = 0.05 + yBias + H * heightScale * 0.5 * (1 - Math.cos(phi)) * env * (0.86 + 0.2 * ease.out(u)) + liftScale * H * ease.out(u);
    return [x, y];
  };

  // ---- 1. Kick-off scuff at the start (0, 0): low backward kick of dust, hugging the floor
  fx.sprites({
    name: 'scuff', sprite: 'puff', at: 0, emit: 0.03, count: Math.round((calm ? 5 : 8) * fx.intensity),
    life: [0.16, 0.24], from: { shape: 'box', w: 0.22, h: 0.07, at: [0.05, 0.06] },
    dir: Math.PI - 0.28, spread: 0.55, speed: [1.3, 2.7], drag: 4.8, gravity: -0.5,
    size: [0.15 * puffScale, 0.26 * puffScale],
    sizeOver: keys([0, 0.55], [0.22, 1.1], [0.65, 0.85], [1, 0]),
    alphaOver: keys([0, 0.95], [0.5, 0.85], [1, 0]),
    rot: [0, TAU], spin: [-5, -2], color: ['core', 'primary', 'secondary'], glow: soft ? 0.5 : 0.05,
  });
  if (!calm) {
    fx.ribbon({
      name: 'scuff', at: 0, dur: 0.2,
      path: (s, u) => [-0.46 * s * ease.outCubic(u) + 0.08, 0.04 + 0.13 * s * s * ease.out(u)],
      head: ramp(0, 1, ease.outExpo),
      tail: keys([0, 0], [0.35, 0], [0.94, 1]),
      width: keys([0, W * 0.72], [0.35, W * 0.6], [0.9, 0]),
      taper: (q) => Math.sin(Math.PI * q) ** 0.55,
      color: ['secondary', 'primary', 'core'], alpha: fall(0.7), glow: soft ? 0.7 : 0.1, segments: 14,
    });
  }

  // ---- 2. Signature tumbling dust curl ribbons along +x
  const head = ramp(0, 1, ease.outCubic);
  const tail = keys([0, 0], [0.28, 0], [0.95, 1]);
  // Main rolling dust swirl ribbon.
  fx.ribbon({
    name: 'curl', at: 0, dur: 0.42, path: rollPath(0.08, 0, 1), head, tail,
    width: keys([0, W * 0.85], [0.22, W], [0.65, W * 0.74], [0.95, 0]),
    taper: (q) => Math.sin(Math.PI * q) ** 0.5,
    color: ['secondary', 'primary', 'core'], alpha: fall(0.76), glow: soft ? 0.62 : 0.1, segments: 64,
  });
  if (!calm) {
    // Low floor-hugging under-curl staying close to the ground for fuller tumbling volume.
    fx.ribbon({
      name: 'curl', at: 0.01, dur: 0.34, path: rollPath(0.03, -0.22, 0.52), head,
      tail: keys([0, 0], [0.3, 0], [0.94, 1]),
      width: keys([0, W * 0.52], [0.28, W * 0.58], [0.68, W * 0.36], [0.94, 0]),
      taper: (q) => Math.sin(Math.PI * q) ** 0.6,
      color: ['secondary', 'secondary', 'primary'], alpha: fall(0.72), glow: soft ? 0.38 : 0.05, segments: 52,
    });
    // Crisp bright crest tightly nested along the same tumbling curve (never drifting apart).
    fx.ribbon({
      name: 'curl', at: 0, dur: 0.38, path: rollPath(0.08, 0, 1, 0.035), head,
      tail: keys([0, 0], [0.34, 0], [0.94, 1]),
      width: keys([0, W * 0.3], [0.26, W * 0.34], [0.68, W * 0.18], [0.94, 0]),
      taper: (q) => Math.sin(Math.PI * q) ** 0.5,
      color: ['primary', 'accent', 'core'], alpha: fall(0.7), glow: soft ? 0.95 : 0.15, segments: 64,
    });
  }

  // ---- 3. Low curling dust puffs tumbling along the roll path
  const swirlR = Math.min(H * 0.5, loopSpan * 0.36) * (calm ? 0.25 : 1);
  fx.sprites({
    name: 'dust', sprite: 'puff', at: 0.01, emit: 0.22, count: fx.p.dust * fx.intensity,
    life: [0.19, 0.26], from: { shape: 'point', at: [0, 0.05] },
    dir: Math.PI * 0.78, spread: 1.05, speed: [0.35, 1.1], drag: 3.8, gravity: -0.75,
    size: [0.16 * puffScale, 0.29 * puffScale],
    sizeOver: keys([0, 0.4], [0.22, 1.06], [0.66, 0.82], [1, 0]),
    alphaOver: keys([0, 0.92], [0.52, 0.85], [1, 0]),
    rot: [0, TAU], spin: calm ? [-1.0, -0.3] : [-5.5, -2.0],
    color: ['accent', 'accent', 'secondary'], glow: soft ? 0.48 : 0.05,
    each(p: Particle) {
      const frac = (p.i + 0.5) / p.n;
      const phi = frac * loops * TAU + phase + (p.r[0] - 0.5) * 0.7;
      const spinAng = phi - p.u * (calm ? 0.6 : 2.5);
      p.x += frac * L - swirlR * Math.sin(spinAng) * (0.65 + 0.35 * p.u);
      p.y += H * 0.46 * (1 - Math.cos(spinAng)) * (0.75 + 0.25 * p.u) + (p.r[1] - 0.5) * 0.1;
    },
  });

  // ---- 4. Small pebbles kicked up and bouncing along the floor
  if (fx.p.pebbles >= 1) {
    const bounce = fx.p.bounce * (calm ? 0.55 : 1);
    const pebbleGoal = fx.p.pebbles;
    fx.sim<PebbleState>({
      name: 'pebbles',
      at: 0,
      init(): PebbleState {
        return { ready: false, pebbles: [] };
      },
      step(s, dt, t, rng, io: SimIo) {
        if (!s.ready) {
          s.ready = true;
          const count = Math.max(1, Math.round(pebbleGoal * io.intensity * io.density));
          for (let i = 0; i < count; i += 1) {
            const frac = (i + rng.range(0.08, 0.92)) / count;
            const spawnT = 0.01 + frac * 0.21;
            const pickRole = rng.next();
            const role: Role = pickRole < 0.45 ? 'secondary' : pickRole < 0.75 ? 'primary' : pickRole < 0.9 ? 'core' : 'accent';
            s.pebbles.push({
              spawnT,
              x: frac * L * 0.94 + rng.range(-0.08, 0.08),
              y: 0.04 + rng.range(0, 0.06),
              vx: rng.range(-1.7, 2.3) * Math.sqrt(bounce),
              vy: rng.range(3.3, 5.2) * bounce,
              age: -1,
              life: rng.range(0.22, 0.27),
              size: rng.range(0.065, 0.105) * (pixel ? 0.95 : 1),
              rot: rng.angle(),
              spin: rng.range(-16, 16),
              role,
              r: rng.next(),
            });
          }
        }
        const g = 25 * io.gravity;
        for (const p of s.pebbles) {
          if (t >= p.spawnT) {
            if (p.age < 0) p.age = t - p.spawnT;
            else p.age += dt;
            if (p.age < p.life) {
              p.vx += io.wind * dt;
              p.vy -= g * dt;
              p.x += p.vx * dt;
              p.y += p.vy * dt;
              p.rot += p.spin * dt;
              if (p.y < 0 && p.vy < 0 && io.gravity > 0) {
                p.y = 0;
                p.vy = -p.vy * 0.5;
                p.vx *= 0.78;
                p.spin *= 0.72;
              }
            }
          }
        }
      },
      draw(s, pen: Pen) {
        for (const p of s.pebbles) {
          if (p.age >= 0 && p.age < p.life) {
            const u = p.age / p.life;
            const sc = u < 0.1 ? 0.5 + 0.5 * (u / 0.1) : u > 0.65 ? Math.max(0, 1 - (u - 0.65) / 0.35) : 1;
            if (sc > 0.01) {
              pen.mark({
                x: p.x, y: p.y, size: p.size * sc, aspect: 1.05, rot: p.rot,
                sprite: 'shard', color: p.role,
                alpha: soft ? Math.min(1, (1 - u) * 2.5) : 1,
                glow: soft ? 0.72 : 0, rand: p.r,
              });
            }
          }
        }
      },
    });
  }

  // ---- 5. Small settling puff where the character stops at +x = length (low, hugging the floor)
  fx.sprites({
    name: 'endPuff', sprite: 'puff', at: 0.24, emit: 0.035,
    count: Math.round((5 + 6 * sp) * fx.intensity),
    life: [0.18, 0.24], from: { shape: 'box', w: 0.3 * sp, h: 0.08, at: [L, 0.06] },
    dir: Math.PI * 0.26, spread: 1.45, speed: [0.75 * sp, 1.85 * sp], drag: 4.8, gravity: -0.65,
    size: [0.17 * puffScale * Math.sqrt(sp), 0.32 * puffScale * Math.sqrt(sp)],
    sizeOver: keys([0, 0.38], [0.22, 1.15], [0.64, 0.86], [1, 0]),
    alphaOver: keys([0, 1], [0.5, 0.85], [1, 0]),
    rot: [0, TAU], spin: [-2.8, 2.8], color: ['accent', 'primary', 'secondary'], glow: soft ? 0.52 : 0.05,
  });
  fx.sprites({
    name: 'endPuff', sprite: 'puff', at: 0.25, emit: 0.03,
    count: Math.round((2 + 3 * sp) * fx.intensity),
    life: [0.16, 0.22], from: { shape: 'box', w: 0.18 * sp, h: 0.06, at: [L - 0.08, 0.05] },
    dir: Math.PI * 0.78, spread: 0.9, speed: [0.5 * sp, 1.2 * sp], drag: 5.0, gravity: -0.5,
    size: [0.13 * puffScale * Math.sqrt(sp), 0.23 * puffScale * Math.sqrt(sp)],
    sizeOver: keys([0, 0.38], [0.25, 1.05], [0.66, 0.8], [1, 0]),
    alphaOver: keys([0, 0.95], [0.5, 0.8], [1, 0]),
    rot: [0, TAU], spin: [-3, -1], color: ['primary', 'secondary'], glow: soft ? 0.38 : 0.05,
  });

  // ---- Light, sound, feel
  fx.light({
    name: 'light', at: 0, dur: 0.46, pos: [L * 0.5, 0.28], color: 'primary',
    intensity: keys([0, 0.45], [0.25, 0.95], [0.68, 0.45], [1, 0]), radius: L + 1.5,
  });
  fx.sound('whoosh', { at: 0, pitch: 0.95, volume: 0.75 });
  fx.sound('pop', { at: 0.26, pitch: 0.75, volume: 0.45 });
  if (!calm) fx.feel({ at: 0.26, shake: 0.09 });
}

export default defineEffect({
  id: 'dash.dodge-roll',
  title: 'Dodge roll',
  category: 'dash',
  kind: 'trail', objects: [],
  use: 'A character rolls out of the way along the floor. Play it at their feet where the roll starts, pointing along the roll direction.',
  find: {
    en: ['dodge roll', 'roll', 'evade', 'tumble', 'somersault', 'combat roll', 'dodge dust', 'evasion', 'dash roll'],
    zh: ['翻滚', '闪避翻滚', '滚地', '躲避', '翻滚尘土', '闪避'],
  },
  events: ['dash'],
  timing: 'once',
  duration: 0.6,
  extent: 1.75,
  center: [1.15, 0.35],
  extentMax: 4.3,
  elemental: true,
  params: {
    length: { default: 2.4, min: 1.0, max: 4.2, about: 'Distance the roll covers along +x, in units; 2.4 is a short combat roll.' },
    dust: { default: 18, min: 6, max: 40, about: 'How many tumbling dust puffs curl along the floor.' },
    loops: { default: 3, min: 1.5, max: 4.5, about: 'Number of tumbling loops the dust curl makes along the roll path.' },
    curlHeight: { default: 0.55, min: 0.25, max: 1.0, about: 'How high the rolling dust curls rise off the ground, in units.' },
    ribbonWidth: { default: 0.28, min: 0.1, max: 0.5, about: 'Thickness of the curling dust wake band, in units.' },
    pebbles: { default: 14, min: 0, max: 28, about: 'How many small pebbles kick up and bounce along the floor; 0 for none.' },
    bounce: { default: 1, min: 0.4, max: 1.8, about: 'How high and fast the kicked pebbles hop off the ground.' },
    stopPuff: { default: 1, min: 0.3, max: 1.8, about: 'Size and strength of the settling dust puff where the character stops.' },
  },
  variants: {
    dusty: {
      about: 'A warm earthy dirt roll: tan sand colours with thick tumbling clouds and a heavy stop puff.',
      colors: ['#d9b88c', '#8c6b43', '#f5e6cc'],
      params: { dust: 34, stopPuff: 1.6, ribbonWidth: 0.38 },
    },
    quick: {
      about: 'A short snappy sidestep roll: faster, tighter and low, with no takeoff scuff and few pebbles.',
      speed: 1.35,
      params: { length: 1.4, loops: 1.5, curlHeight: 0.35, pebbles: 4 },
      parts: { scuff: { off: true } },
    },
    gravel: {
      about: 'A stony tumble over loose rock: slate grey grit with a lively shower of high-bouncing pebbles and thin dust.',
      colors: ['#9aa8b8', '#4f5d6b', '#dce6f0'],
      params: { pebbles: 26, bounce: 1.6, dust: 9, ribbonWidth: 0.16 },
    },
    shadow: {
      about: 'A phantom evasive roll: a long, glowing violet swirl of three and a half loops with no pebbles.',
      colors: ['#8d5cff', '#2b155e', '#d6c2ff'],
      glow: 1.5,
      params: { length: 3.4, loops: 3.5, curlHeight: 0.75, pebbles: 0 },
      parts: { pebbles: { off: true } },
    },
    heavy: {
      about: 'An armoured heavy roll: slower and wider, kicking up high curls, heavy gravel and a big landing puff.',
      speed: 0.75, scale: 1.12, shake: 2.4,
      params: { curlHeight: 0.8, ribbonWidth: 0.44, stopPuff: 1.65, pebbles: 20 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
