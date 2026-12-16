import { defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle, Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { groundDent } from '../../shapes/dent.ts';

type Param =
  | 'size'
  | 'dust'
  | 'dustSpread'
  | 'ringReach'
  | 'pebbles'
  | 'hop'
  | 'dentSize'
  | 'grit';

const DURATION = 1.05;
const ROOM = 1.22;
const UP = Math.PI / 2;

interface Pebble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  groundY: number;
  rot: number;
  spin: number;
  size: number;
  life: number;
  age: number;
  bounced: boolean;
  tone: number;
  rand: number;
}

/** Dust puffs settle quickly from a slight initial lift highlight into dense earthy dust. */
const settleDust = (p: Particle): void => {
  p.glow *= 0.35 + 0.65 * Math.max(0, 1 - p.u * 2.2);
};

/**
 * Heavy landing builder shared between normal and reduced-motion (`calm`) plays.
 * Weight is conveyed through a shallow dark ground dent, a flat floor shock ring racing out to 2 units,
 * a thick low skirt of rolling dust that hangs until 0.8 s, a dozen hopping/bouncing pebbles and kicked-up grit.
 * No glowing cracks and no star.
 */
function buildHeavyLand(fx: Fx<Param>, calm: boolean): void {
  const R = fx.p.size * Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;
  const P = R / Math.sqrt(chunk);

  // ---- 1. Shallow dark dent ring under the feet, fading over 1 s ----
  // Soft themes fade smoothly in opacity; flat themes stay solid and shrink shut cleanly to avoid grey ghosts or dotted pixel rings.
  const dentR = fx.p.dentSize * R;
  fx.shape(groundDent, {
    name: 'dent',
    space: 'ground',
    at: 0,
    dur: 0.98,
    size: (u) => {
      const base = dentR * ROOM;
      if (u < 0.06) return base * (0.4 + 0.6 * ease.outCubic(u / 0.06));
      if (!soft && u > 0.7) {
        const t = (u - 0.7) / 0.24;
        return t >= 1 ? 0 : base * (1 - ease.in(t));
      }
      return base;
    },
    rot: fx.rand.angle(),
    color: 'primary',
    color2: 'dark',
    color3: 'secondary',
    alpha: (u) => (soft ? 1 : u < 0.94 ? 1 : 0),
    glow: 0,
    p: {
      radius: 0.72,
      rim: 0.16 * Math.min(1.3, Math.sqrt(chunk)),
      depth: soft ? 0.78 : 0.65,
      stay: keys([0, 1], [0.48, 0.92], [0.96, 0], [1, 0]),
    },
  });

  // ---- 2. Flat shock ring on the floor racing out to 2 units ----
  const ringR = fx.p.ringReach * R;
  const ringDur = calm ? 0.38 : 0.27;
  fx.shape(ring, {
    name: 'shockwave',
    space: 'ground',
    at: 0,
    dur: ringDur,
    size: ringR * ROOM,
    color: 'accent',
    color2: 'primary',
    alpha: 1,
    glow: soft ? 0.62 : 0.15,
    p: {
      radius: ramp(0.16 / ROOM, 0.92 / ROOM, ease.outCubic),
      width: keys([0, 0.24 / ROOM], [0.68, 0.12 / ROOM], [0.93, 0.09 / ROOM], [1, 0]),
      bloom: soft ? 0.55 : 0,
    },
  });

  // Subtle trailing floor compression ripple right behind the leading shock ring.
  if (!calm) {
    fx.shape(ring, {
      name: 'shockwave',
      space: 'ground',
      at: 0.03,
      dur: ringDur * 0.85,
      size: ringR * 0.78 * ROOM,
      color: 'secondary',
      color2: 'accent',
      alpha: 1,
      glow: soft ? 0.25 : 0,
      p: {
        radius: ramp(0.18 / ROOM, 0.9 / ROOM, ease.outCubic),
        width: keys([0, 0.17 / ROOM], [0.68, 0.1 / ROOM], [0.93, 0.07 / ROOM], [1, 0]),
        bloom: soft ? 0.25 : 0,
      },
    });
  }

  // ---- 3. Thick skirt of dust rolling outward low along the ground and hanging until 0.8 s ----
  // Starts on a ring around the dent so the pounded floor stays readable at centre while the dust rolls out.
  const spread = fx.p.dustSpread;
  const dustCount = fx.p.dust * n;
  const dustColors: readonly Role[] = ['primary', 'primary', 'primary', 'secondary'];

  // Main ground-hugging rolling dust skirt.
  fx.sprites({
    name: 'dust',
    space: 'ground',
    sprite: 'puff',
    at: 0.01,
    count: Math.round(dustCount * 0.68),
    emit: 0.04,
    life: [0.66, 0.85],
    from: { shape: 'ring', r: 0.48 * R },
    speed: calm ? [2.1 * R * spread, 3.6 * R * spread] : [3.8 * R * spread, 6.2 * R * spread],
    drag: 4.3,
    size: [0.34 * P, 0.56 * P],
    sizeOver: keys([0, 0.32], [0.16, 1.08], [0.74, 1.26], [1, 0]),
    rot: [0, TAU],
    spin: [-1.4, 1.4],
    color: dustColors,
    alpha: soft ? 0.86 : 0.95,
    alphaOver: keys([0, 0.25], [0.1, 1], [0.68, 0.9], [1, 0]),
    glow: soft ? 0.36 : 0,
    each: settleDust,
  });

  // Low curling dust collar around the outer edge (stays low so the hopping pebbles clear it cleanly).
  fx.sprites({
    name: 'dust',
    sprite: 'puff',
    at: 0.02,
    count: Math.round(dustCount * 0.32),
    emit: 0.05,
    life: [0.6, 0.82],
    from: { shape: 'box', w: 1.55 * R * spread, h: 0.14 * R, at: [0, 0.04 * R] },
    dir: UP,
    spread: 2.6,
    speed: calm ? [0.45 * R, 0.95 * R] : [0.75 * R * spread, 1.45 * R * spread],
    gravity: -0.25 * R,
    drag: 3.6,
    size: [0.24 * P, 0.4 * P],
    sizeOver: keys([0, 0.28], [0.18, 1.02], [0.72, 1.15], [1, 0]),
    rot: [0, TAU],
    spin: [-1.1, 1.1],
    color: 'accent',
    alpha: soft ? 0.78 : 0.92,
    alphaOver: keys([0, 0.2], [0.12, 1], [0.66, 0.84], [1, 0]),
    glow: soft ? 0.28 : 0,
    each: settleDust,
  });

  // ---- 4. A dozen pebbles hopping boldly upward above the dust and bouncing back down ----
  // Uses real gravity (multiplied by io.gravity), wind (io.wind), and density (io.density).
  const pebbleTarget = Math.round(fx.p.pebbles * n);
  const hop = fx.p.hop * (calm ? 0.65 : 1);
  const grav = 19.5 * R;
  fx.sim<{ items: Pebble[]; spawned: boolean }>({
    name: 'pebbles',
    at: 0,
    init: () => ({ items: [], spawned: false }),
    step(state, dt, _t, rng, io) {
      if (!state.spawned) {
        state.spawned = true;
        const total = Math.max(1, Math.round(pebbleTarget * io.density));
        for (let i = 0; i < total; i += 1) {
          const ang = (i / total) * TAU + rng.range(-0.22, 0.22);
          const startR = rng.range(0.3, 0.78) * R;
          const outSpeed = rng.range(1.4, 3.0) * R * (0.72 + 0.28 * hop);
          const groundY = Math.sin(ang) * startR * 0.36;
          state.items.push({
            x: Math.cos(ang) * startR,
            y: groundY + 0.04 * R,
            vx: Math.cos(ang) * outSpeed,
            // Strong upward launch so pebbles clearly hop above the low ground dust before falling and bouncing.
            vy: rng.range(4.8, 7.8) * hop * R + Math.sin(ang) * 0.3 * R,
            groundY,
            rot: rng.angle(),
            spin: rng.range(-11, 11) * (calm ? 0.4 : 1),
            size: rng.range(0.095, 0.165) * R,
            life: rng.range(0.64, 0.9),
            age: 0,
            bounced: false,
            tone: rng.next(),
            rand: rng.next(),
          });
        }
      }
      const g = grav * io.gravity;
      for (let i = 0; i < state.items.length; i += 1) {
        const p = state.items[i];
        if (p && p.age < p.life) {
          p.age += dt;
          p.vx += io.wind * dt;
          p.vy -= g * dt;
          // Gentle air drag in zero-gravity top-down mode so pebbles slow naturally instead of leaving bounds.
          if (Math.abs(io.gravity) < 0.05) {
            const damp = Math.exp(-3.4 * dt);
            p.vx *= damp;
            p.vy *= damp;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.spin * dt;
          // Bounce once on the ground plane when falling under positive gravity.
          if (g > 0 && p.vy < 0 && p.y <= p.groundY) {
            p.y = p.groundY;
            if (!p.bounced) {
              p.bounced = true;
              p.vy = -p.vy * 0.34;
              p.vx *= 0.6;
              p.spin *= 0.5;
            } else {
              p.vy = 0;
              p.vx *= 0.72;
              p.spin *= 0.4;
            }
          }
        }
      }
    },
    draw(state, pen) {
      for (let i = 0; i < state.items.length; i += 1) {
        const p = state.items[i];
        if (p && p.age < p.life) {
          const u = p.age / p.life;
          // Shrink cleanly away over the final quarter of life (no alpha dithering in flat themes).
          const scale = u < 0.74 ? 1 : Math.max(0, 1 - ease.in((u - 0.74) / 0.26));
          if (scale > 0.04) {
            const col: Role = p.tone < 0.42 ? 'primary' : p.tone < 0.74 ? 'secondary' : 'accent';
            pen.mark({
              x: p.x,
              y: p.y,
              size: p.size * scale,
              sprite: 'shard',
              color: col,
              alpha: 1,
              rot: p.rot,
              aspect: 1.25,
              glow: soft ? 0.55 : 0,
              rand: p.rand,
            });
          }
        }
      }
    },
  });

  // ---- 5. Fine kicked-up grit spraying out under gravity ----
  if (fx.p.grit >= 1) {
    fx.sprites({
      name: 'grit',
      sprite: 'mote',
      at: 0,
      count: fx.p.grit * n,
      emit: 0.03,
      life: [0.34, 0.58],
      from: { shape: 'ring', r: 0.36 * R },
      dir: UP,
      spread: 2.2,
      speed: calm ? [1.8 * R, 3.2 * R] : [3.2 * R, 5.8 * R],
      gravity: 14.5 * R,
      drag: 1.7,
      size: [0.055, 0.095],
      sizeOver: fall(0.45),
      alphaOver: fall(0.55),
      color: 'accent',
      glow: soft ? 0.45 : 0,
    });
  }

  // ---- 6. Strong camera shake & heavy physical thud audio ----
  fx.feel(calm ? { at: 0, hitstop: 40 } : { at: 0, shake: 0.74, hitstop: 48, zoom: 0.06 });
  fx.sound('heavy', { at: 0, volume: 1.0, pitch: 0.74 });
  fx.sound('whoosh', { at: 0.02, volume: 0.55, pitch: 0.65 });
  fx.sound('pop', { at: 0.34, volume: 0.24, pitch: 0.88 });
}

export default defineEffect({
  id: 'jump.heavy-land',
  title: 'Heavy landing',
  category: 'jump',
  kind: 'rings',
  objects: [],
  use: 'A character lands hard from a great height: a flat shock ring, a thick skirt of rolling ground dust, hopping pebbles and a shallow floor dent. Play it at their feet on touchdown.',
  find: {
    en: ['heavy landing', 'hard land', 'stomp landing', 'ground landing', 'fall impact', 'landing dust', 'heavy drop', 'superhero landing'],
    zh: ['重落地', '高处落地', '落地扬尘', '重踩', '落地冲击'],
  },
  events: ['land.heavy'],
  timing: 'once',
  duration: DURATION,
  extent: 2.6,
  // At max size (1.8) and ringReach (3.2), the floor shock ring quad reaches 1.8 * 3.2 * 1.22 = 7.03 units;
  // at max hop (1.7) and size (1.8), hopping pebbles arc up to ~5.1 units.
  extentMax: 7.3,
  elemental: false,
  params: {
    size: { default: 1, min: 0.5, max: 1.8, about: 'Overall scale of the heavy landing; 1 suits a character about one unit wide.' },
    dust: { default: 26, min: 6, max: 52, about: 'How many billowing puffs make up the thick rolling dust skirt along the ground.' },
    dustSpread: { default: 1, min: 0.5, max: 1.6, about: 'How far outward the rolling dust skirt travels along the floor, as a share of the default reach.' },
    ringReach: { default: 2.0, min: 1.0, max: 3.2, about: 'Radius the flat floor shockwave ring races out to at size 1, in units.' },
    pebbles: { default: 14, min: 4, max: 32, about: 'How many pebbles hop up from the impact and bounce back onto the ground; rounded to a whole number.' },
    hop: { default: 1, min: 0.45, max: 1.7, about: 'How high the hopping pebbles launch before gravity pulls them back down.' },
    dentSize: { default: 0.95, min: 0.45, max: 1.6, about: 'Radius of the shallow dark dent ring left under the feet at size 1, in units.' },
    grit: { default: 18, min: 0, max: 40, about: 'How many fine gravel specks spray outward from beneath the feet on impact; 0 for none.' },
  },
  variants: {
    mud: {
      about: 'A heavy splash into wet earth: warm dark mud colours, thick low dust and low-hopping clods with no shock ring.',
      colors: ['#8c6642', '#47301b', '#c49d72'],
      params: { dust: 38, dustSpread: 0.8, pebbles: 18, hop: 0.65, dentSize: 1.25 },
      parts: { shockwave: { off: true } },
    },
    stone: {
      about: 'A hard stomp on stone: slate grey dust, a crisp wide shock ring and a lively shower of high-bouncing pebbles.',
      colors: ['#9aa6b8', '#485263', '#dce4f0'],
      params: { dust: 16, ringReach: 2.6, pebbles: 26, hop: 1.45, grit: 32 },
    },
    sand: {
      about: 'A soft thud into dry sand: golden tan billows spreading wide with fine flying grit and few pebbles.',
      colors: ['#e3be7a', '#9c7338', '#fff0c7'],
      params: { dust: 44, dustSpread: 1.45, pebbles: 6, grit: 36, dentSize: 1.3 },
    },
    titan: {
      about: 'A giant crashing down: oversized shockwave, massive dust cloud, deep floor dent, flying boulders and crushing shake.',
      shake: 1.6,
      hitstop: 1.5,
      zoom: 1.5,
      params: { size: 1.55, dust: 48, dustSpread: 1.3, ringReach: 2.8, pebbles: 28, hop: 1.35, dentSize: 1.4 },
    },
    light: {
      about: 'A brisk medium drop: compact dust ring, small dent and a few quick pebbles for lighter characters.',
      speed: 1.25,
      shake: 0.4,
      params: { size: 0.65, dust: 12, ringReach: 1.3, pebbles: 6, grit: 8, dentSize: 0.6 },
    },
  },
  build(fx) {
    buildHeavyLand(fx, false);
  },
  reduced(fx) {
    buildHeavyLand(fx, true);
  },
});
