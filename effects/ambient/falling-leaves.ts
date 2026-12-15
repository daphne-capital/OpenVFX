import { clamp01, defineEffect, ease, fade, hash01, keys, lerp, TAU } from '../../core/index.ts';
import type { Fx, MarkShape, Particle, Role, SimIo } from '../../core/index.ts';

type Params = 'density' | 'wind' | 'sprite' | 'leafSize' | 'sway' | 'tumble' | 'spirals' | 'area' | 'height';

// Four seconds: matches the brief and is an exact whole number of drawings in every stepped theme
// (60 at 15 fps in toon, 48 at 12 fps in pixel), so loops never stutter.
const PERIOD = 4;
// Seconds the effect takes to clear after stop(): no new leaves enter from above, and those still falling tuck away cleanly.
const RELEASE = 1.2;
// Default half-height in units: leaves enter at +TOP and fade at the floor line -TOP.
const TOP = 3;
// Air drag: leaves reach their gentle terminal fall speed quickly under real gravity, and stop falling if a game sets gravity: 0.
const DRAG = 3;
interface Leaf {
  x: number; y: number; vx: number; vy: number; age: number;
  homeX: number; homeY: number; a: number; b: number; c: number; d: number;
  size: number; aspect: number; color: Role;
}

interface LeafLayer {
  name: string;
  perUnit: number;
  fallSpeed: number;
  size: readonly [number, number];
  alpha: number;
  glow: number;
  color: readonly Role[];
  spiral: boolean;
  swayScale: number;
  tumbleScale: number;
}

const FAR: LeafLayer = {
  name: 'farLeaves', perUnit: 0.38, fallSpeed: 1.5, size: [0.16, 0.22], alpha: 0.85, glow: 0.65,
  color: ['secondary', 'primary'], spiral: false, swayScale: 0.72, tumbleScale: 0.85,
};
const MAIN: LeafLayer = {
  name: 'leaves', perUnit: 0.5, fallSpeed: 1.85, size: [0.25, 0.36], alpha: 1, glow: 0.95,
  color: ['primary', 'gold', 'secondary'], spiral: false, swayScale: 1, tumbleScale: 1,
};
const SPIRAL: LeafLayer = {
  name: 'spirals', perUnit: 0.25, fallSpeed: 1.72, size: [0.21, 0.3], alpha: 1, glow: 1,
  color: ['core', 'gold', 'primary'], spiral: true, swayScale: 1, tumbleScale: 1.45,
};

/** Shared builder for both normal and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const area = fx.p.area;
  const half = area / 2;
  const top = fx.p.height / 2;
  // Taller scenes fall faster in proportion so every leaf crosses from canopy to floor within one 4 s period.
  const pace = top / TOP;
  // Flip vertically if a game reverses gravity so leaves rise cleanly from the bottom instead of vanishing at the top.
  const up = fx.look.gravity < 0 ? -1 : 1;
  const wind = fx.p.wind;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  // Leaf (0) uses pointed leaf marks; blossom petal (1) uses rounded teardrop 'drop' marks.
  // On soft-edged themes a stretched 'diamond' rounds into a bright, solid-centred pointed leaf (where 'petal' is
  // thinned to half alpha by the soft edge); flat themes use crisp 'petal' directly.
  const petalness = fx.p.sprite;
  const softLeaf = soft && petalness < 0.5;
  const shape: MarkShape = petalness >= 0.5 ? 'drop' : softLeaf ? 'diamond' : 'petal';
  // Match leaf proportions across shapes: 'diamond' is 1:1 inside its quad while 'petal' is already 2:1.
  const shapeSize = softLeaf ? 0.68 : 1;
  const shapeAspect = softLeaf ? 1.85 : 1;
  // Sleek pointed leaves are longer than rounded blossom petals; proportions blend smoothly across 0..1.
  const baseAspect: readonly [number, number] = [
    lerp(1.05, 0.76, petalness) * shapeAspect,
    lerp(1.38, 0.98, petalness) * shapeAspect,
  ];
  // Soft themes blur mark edges, so leaves are drawn slightly fuller there to hold the same visual weight.
  const softBoost = 1 + 0.36 * fx.look.edge;
  const leafScale = fx.p.leafSize * softBoost * shapeSize;
  const swayAmp = (calm ? 0.28 : 1) * 0.55 * fx.p.sway * Math.min(1.5, Math.sqrt(pace));
  const tumbleFreq = (calm ? 0.2 : 1) * 0.65 * fx.p.tumble;
  const spiralRad = (calm ? 0.2 : 1) * (0.45 + 0.16 * fx.p.sway) * Math.min(1.4, Math.sqrt(pace));

  // Reduced motion keeps one calm, clearly readable depth layer (no parallax or fast spirals); the core already halves
  // density for it, so slightly fuller leaves keep it legible without adding busy motion.
  const layers: readonly LeafLayer[] = calm
    ? [{ ...MAIN, perUnit: 0.95, fallSpeed: 1.45, size: [0.3, 0.42], color: ['core', 'primary', 'gold'], alpha: 1, glow: 1 }]
    : [FAR, MAIN, SPIRAL];

  const layerScale = (l: LeafLayer): number => (l.spiral ? fx.p.spirals : 1);
  // Leaves are born upwind by how far the breeze carries them during their fall so the drift fills the whole area.
  const drift = wind * PERIOD * 0.85;
  const spawnW = area + Math.abs(drift) + swayAmp * 2;
  const sideBand = Math.min(1.0, half * 0.32);

  // Wider scenes increase the number of leaves, but not so quickly that density stops making a difference.
  const k = fx.p.density ** 0.78 * Math.sqrt(fx.intensity) * Math.min(1, (11 / spawnW) ** 0.4);

  // After stop(), no new leaves spawn at the top; leaves already falling keep drifting briefly then shrink shut cleanly
  // before the release ends so flat themes leave no ghost or lone pixel block.
  const leafClose = {
    size: keys([0, 1], [0.42, 0.88], [0.84, 0]),
    alpha: keys([0, 1], [0.48, 0.85], [0.86, 0]),
  };
  const floorClose = {
    size: keys([0, 1], [0.35, 0.75], [0.78, 0]),
    alpha: keys([0, 1], [0.4, 0.75], [0.8, 0]),
  };

  // Clip every leaf cleanly to the canopy top, sides and floor line, shrinking near edges on flat themes to avoid dithering.
  const clipToScene = (p: Particle): void => {
    const y = up * p.y;
    const topVis = ease.smooth(clamp01((top + 0.35 - y) / 0.85));
    const floorVis = ease.smooth(clamp01((y + top) / 0.75));
    const sideVis = ease.smooth(clamp01((half - Math.abs(p.x)) / sideBand));
    const vis = topVis * floorVis * sideVis;
    if (flat) {
      if (vis < 0.08) {
        p.alpha = 0;
      } else {
        p.size *= 0.22 + 0.78 * vis;
        if (vis < 0.5) p.alpha *= vis / 0.5;
      }
    } else {
      p.alpha *= vis;
    }
  };

  // Gravity and gusts act on the centre of each flight. The leaf turns about it, dipping as it banks, or
  // following a foreshortened helix. Keep the same seed and flight length on every turn for a clean loop.
  for (const layer of layers) {
    const mult = layerScale(layer);
    if (mult > 0) {
      const seed = fx.rand.int(0x7fffffff);
      const count = layer.perUnit * mult * spawnW * PERIOD * k;
      const gravity = layer.fallSpeed * DRAG * pace;
      const windLean = -Math.atan2(wind * 0.45, layer.fallSpeed) * 0.55;
      const painted = fx.recoloured(layer.name);
      const hues: readonly Role[] = painted ? ['primary', 'secondary', 'accent', 'core'] : layer.color;
      const advance = (b: Leaf, dt: number, io: SimIo): void => {
        const d = -Math.expm1(-DRAG * dt) / DRAG;
        const g = (dt - d) / DRAG;
        const ax = wind * DRAG + io.wind;
        const ay = fx.look.lift - gravity * io.gravity;
        b.x += b.vx * d + ax * g;
        b.y += b.vy * d + ay * g;
        b.vx += (ax - DRAG * b.vx) * d;
        b.vy += (ay - DRAG * b.vy) * d;
        if (io.floor && b.y < io.floor.y) {
          b.y = io.floor.y;
          b.vy = Math.abs(b.vy) * io.floor.bounce;
          b.vx *= 1 - io.floor.friction;
        }
      };
      fx.sim<{ leaves?: Leaf[] }>({
        name: layer.name,
        init: () => ({}),
        step(s, dt, _time, _rng, io) {
          if (!s.leaves) {
            const n = io.density > 0 ? Math.max(1, Math.round(count * io.density)) : 0;
            s.leaves = Array.from({ length: n }, (_, i) => {
              const h = (j: number): number => hash01(seed, i, j);
              const age = PERIOD * (i + h(1)) / n;
              const homeX = (h(2) - 0.5) * spawnW - drift * 0.45;
              const homeY = up * (top + 0.2 * pace - 2 * top * h(3) * (1 - clamp01(Math.abs(io.gravity))));
              const leaf: Leaf = {
                x: homeX, y: homeY, vx: wind, vy: 0, age, homeX, homeY,
                a: h(4), b: h(5), c: h(6), d: h(7),
                size: lerp(layer.size[0], layer.size[1], h(8)) * leafScale,
                aspect: lerp(baseAspect[0], baseAspect[1], h(9)),
                color: hues[i % hues.length] ?? 'primary',
              };
              advance(leaf, age, io);
              return leaf;
            });
          }
          for (const b of s.leaves) {
            b.age += dt;
            if (b.age >= PERIOD && !io.stopped) {
              b.age -= PERIOD;
              b.x = b.homeX; b.y = b.homeY; b.vx = wind; b.vy = 0;
              advance(b, b.age, io);
            } else if (b.age < PERIOD) {
              advance(b, dt, io);
            }
          }
        },
        draw(s, pen, t, io) {
          if (!s.leaves) return;
          const end = io.stopped ? 1 - ease.smooth(clamp01(io.sinceStop / (RELEASE * 0.84))) : 1;
          const open = ease.smooth(clamp01(t / 0.2));
          for (const b of s.leaves) {
            const age = b.age;
            const spiral = layer.spiral;
            const freq = spiral ? (0.58 + 0.38 * b.b) * (0.7 + 0.3 * fx.p.tumble) * (b.a < 0.5 ? 1 : -1)
              : (0.42 + 0.28 * b.a) * (calm ? 0.5 : 1);
            const ph = (age * freq + b.c) * TAU;
            const amp = spiral ? spiralRad * (0.65 + 0.65 * b.d) : swayAmp * layer.swayScale * (0.7 + 0.6 * b.d);
            // A seeded shake changes the leaf on screen without displacing the next flight.
            const key = Math.floor(b.c * 0x7fffffff);
            const tick = Math.floor(t * 24 + 1e-6);
            const shake = fx.look.jitter * 0.24;
            const dx = shake ? shake * (hash01(seed, key, 0, tick) - 0.5) : 0;
            const dy = shake ? shake * (hash01(seed, key, 1, tick) - 0.5) : 0;
            const x = b.x + dx + amp * (spiral ? Math.cos(ph) : Math.sin(ph));
            const y = Math.max(io.floor?.y ?? -Infinity, b.y + dy + amp * (spiral ? 0.24 * Math.sin(ph) : -0.14 * Math.cos(2 * ph)));
            const edge = clamp01((half - Math.abs(x)) / sideBand) * clamp01((top + 0.35 - up * y) / 0.85)
              * clamp01((up * y + top) / 0.75);
            const vis = open * end * ease.smooth(edge) * clamp01(age / 0.21) * clamp01((PERIOD - age) / 0.36);
            if (vis > 0.008) {
              const tilt = spiral ? ph * 0.85 : (calm ? 0.24 : 0.66) * clamp01(0.35 + 0.65 * fx.p.sway) * Math.sin(ph) + (b.c - 0.5) * 0.28;
              const turn = tumbleFreq * layer.tumbleScale * (0.72 + 0.56 * b.c);
              const face = tumbleFreq === 0 ? 1 : Math.abs(Math.cos((age * turn + b.d) * TAU));
              const narrow = lerp(calm ? 0.62 : 0.28, 1, face);
              pen.mark({ x, y, sprite: shape, color: b.color, size: b.size * narrow * (flat ? Math.sqrt(vis) : 1),
                aspect: b.aspect / narrow, rot: tilt + windLean, rand: b.c,
                alpha: flat ? 1 : layer.alpha * vis * (0.86 + 0.14 * face), glow: soft ? layer.glow : 0.08 });
            }
          }
        },
      });
    }
  }

  // Floating pollen / blossom specks drifting through the air with the breeze for atmosphere and depth.
  const lowMote = Math.max(up * top * 0.12 - 0.875 * top, fx.look.floor?.y ?? -Infinity);
  const highMote = Math.max(lowMote, up * top * 0.12 + 0.875 * top);
  const moteRate = (calm ? 0.55 : 0.65) * area * k;
  fx.sprites({
    name: 'motes', sprite: 'mote', rate: moteRate, life: [1.4, 2],
    from: { shape: 'box', w: area * 0.95, h: highMote - lowMote, at: [-wind * 0.6, (lowMote + highMote) / 2] },
    dir: 0, spread: TAU, speed: [0.04, 0.15], drag: DRAG, gravity: [wind * 0.75 * DRAG, -0.65 * DRAG * pace],
    size: [0.05 * softBoost, 0.085 * softBoost], sizeOver: keys([0, 0.35], [0.2, 1], [0.75, 0.9], [1, 0.2]),
    color: ['core', 'gold', 'accent'], alpha: flat ? 1 : 0.9, alphaOver: fade(0.2, 0.3),
    glow: soft ? 0.95 : 0.15, wobble: { amp: calm ? 0.08 : 0.22, freq: calm ? 0.45 : 0.85 },
    each: clipToScene,
    close: leafClose,
  });

  // Settled leaves touching down at the floor line, skidding briefly in the breeze before fading/shrinking away.
  const bank = Math.max(up * (-top + 0.18), (fx.look.floor?.y ?? -Infinity) + 0.18);
  const settleRate = (calm ? 0.36 : 0.42) * area * k;
  fx.sprites({
    name: 'settled', sprite: shape, rate: settleRate, life: [0.75, 1],
    from: { shape: 'box', w: area * 0.84, h: 0.36, at: [0, bank] },
    dir: 0, spread: TAU, speed: [0.02, 0.08], drag: DRAG * 1.5, gravity: [wind * 0.33 * DRAG, -0.28 * DRAG * pace],
    size: [0.19 * leafScale, 0.27 * leafScale], sizeOver: keys([0, 0.45], [0.16, 1], [0.68, 0.92], [1, 0]),
    aspect: [baseAspect[0] * 1.1, baseAspect[1] * 1.2], rot: [-0.28, 0.28],
    color: ['secondary', 'primary'], alpha: flat ? 1 : 0.88, alphaOver: fade(0.14, 0.32),
    glow: soft ? 0.65 : 0.05,
    each(p) {
      // Foreshortened as if resting flat on the floor line.
      p.size *= 0.48;
      p.aspect /= 0.48;
      const sideVis = ease.smooth(clamp01((half - Math.abs(p.x)) / sideBand));
      p.alpha *= sideVis;
    },
    close: floorClose,
  });

  // Soft high-pitched breeze rustle that stops cleanly when the effect stops.
  fx.sound('rain', { loop: true, pitch: 1.45, volume: Math.min(0.45, 0.15 + 0.1 * fx.p.density) });
}

export default defineEffect({
  id: 'ambient.falling-leaves',
  title: 'Falling leaves',
  category: 'ambient',
  use: 'Leaves or flower petals drift down through an autumn forest or blossom garden: play it centred on the area and stop it when the scene changes.',
  find: {
    en: ['falling leaves', 'leaves', 'autumn leaves', 'petals', 'cherry blossom', 'sakura', 'blossom petals', 'foliage', 'forest ambient', 'drifting leaves'],
    zh: ['落叶', '飘落树叶', '秋叶', '花瓣', '樱花瓣', '落花', '飘叶', '森林氛围'],
  },
  events: [],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 3.8,
  // At area 18 and height 12, leaves fill up to 9 units horizontally and 6 vertically.
  extentMax: 9.2,
  params: {
    density: { default: 1, min: 0.25, max: 3, about: 'How many leaves drift down at once: 0.25 is a sparse drift, 1 steady fall, 3 a thick shower.' },
    wind: { default: 0.35, min: -1.5, max: 1.5, about: 'Sideways drift in units per second carried by the breeze; negative blows to the left.' },
    sprite: { default: 0, min: 0, max: 1, about: 'Leaf or petal shape: 0 draws pointed leaves, 1 draws rounded blossom petals.' },
    leafSize: { default: 1, min: 0.5, max: 2, about: 'Size of each leaf or petal relative to the default.' },
    sway: { default: 1, min: 0, max: 2.2, about: 'Width of the pendulum rocking glide: 0 falls nearly straight, 2.2 swings in wide arcs.' },
    tumble: { default: 1, min: 0, max: 2.5, about: 'Speed at which leaves flip between face and edge; 0 holds them flat.' },
    spirals: { default: 1, min: 0, max: 2.5, about: 'How many leaves descend in looping helical spirals; 0 leaves only the pendulum drift.' },
    area: { default: 7, min: 3, max: 18, about: 'Width of the falling drift in units, centred on the effect.' },
    height: { default: 6, min: 3.5, max: 12, about: 'Height of the fall in units, from the canopy above to the floor line where leaves fade.' },
  },
  variants: {
    sakura: {
      about: 'Cherry blossom garden: soft pink rounded petals drifting gently in a light breeze.',
      colors: ['#ffb7d5', '#ff78b0', '#fff0f7'], speed: 0.85,
      params: { sprite: 1, density: 1.45, wind: 0.55, sway: 1.35, spirals: 1.5, leafSize: 0.88 },
    },
    autumn: {
      about: 'Autumn forest canopy: warm crimson, amber and gold leaves rocking lazily to the ground.',
      colors: ['#e85d1a', '#b5201a', '#ffca3a'],
      params: { sprite: 0, density: 1.3, wind: 0.25, sway: 1.3, leafSize: 1.18, tumble: 1.25 },
    },
    gale: {
      about: 'A brisk autumn gust: dense leaves swept hard sideways with lively tumbling and many spirals.',
      colors: ['#d97a29', '#8f3918', '#f5c75d'], speed: 1.35,
      params: { density: 2.2, wind: 1.4, sway: 1.6, tumble: 2.2, spirals: 2.2 },
    },
    canopy: {
      about: 'Quiet green woodland: a few large forest leaves gliding slowly with no spirals or floor pile.',
      colors: ['#5fd668', '#2a8f46', '#d4ff70'], speed: 0.72,
      params: { density: 0.58, wind: 0.15, leafSize: 1.44, sway: 1.4, spirals: 0 },
      parts: { spirals: { off: true }, settled: { off: true } },
    },
    blossomStorm: {
      about: 'A broad flurry of golden-white petals blowing across a wide clearing from right to left.',
      colors: ['#ffe8a3', '#f5b841', '#ffffff'],
      params: { sprite: 1, density: 2.0, wind: -1.1, area: 14, height: 8, spirals: 2.0, leafSize: 0.9 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
