import { clamp01, defineEffect, ease, fade, keys, lerp, TAU } from '../../core/index.ts';
import type { Fx, MarkShape, Particle, Role } from '../../core/index.ts';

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
// Cap on total simultaneous marks across extreme parameter combinations so intensity 3 stays well inside budget.
const MOST = 800;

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
  prefill: number;
}

const FAR: LeafLayer = {
  name: 'farLeaves', perUnit: 0.38, fallSpeed: 1.5, size: [0.16, 0.22], alpha: 0.85, glow: 0.65,
  color: ['secondary', 'primary'], spiral: false, swayScale: 0.72, tumbleScale: 0.85, prefill: 0.68,
};
const MAIN: LeafLayer = {
  name: 'leaves', perUnit: 0.5, fallSpeed: 1.85, size: [0.25, 0.36], alpha: 1, glow: 0.95,
  color: ['primary', 'gold', 'secondary'], spiral: false, swayScale: 1, tumbleScale: 1, prefill: 0.75,
};
const SPIRAL: LeafLayer = {
  name: 'spirals', perUnit: 0.25, fallSpeed: 1.72, size: [0.21, 0.3], alpha: 1, glow: 1,
  color: ['core', 'gold', 'primary'], spiral: true, swayScale: 1, tumbleScale: 1.45, prefill: 0.68,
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

  const rawInAir = layers.reduce((sum, l) => sum + l.perUnit * layerScale(l) * spawnW * PERIOD, 0) * fx.p.density * fx.intensity;
  const moteBase = (calm ? 0.55 : 0.65) * area * fx.p.density * fx.intensity;
  const settleBase = (calm ? 0.36 : 0.42) * area * fx.p.density * fx.intensity;
  const estTotal = rawInAir + moteBase * 2 + settleBase;
  const k = fx.p.density * fx.intensity * Math.min(1, MOST / Math.max(1e-6, estTotal));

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

  // Pendulum rocking + 3D edge-to-face tumbling, or helical spiralling, layered on top of the gravity-driven fall.
  const leafMotion = (layer: LeafLayer, isPrefill: boolean) => (p: Particle): void => {
    // Wind drift along x, plus a subtle lean into the breeze.
    p.x += wind * p.age;
    const windLean = -Math.atan2(wind * 0.45, Math.max(0.6, layer.fallSpeed)) * 0.55;

    if (layer.spiral) {
      const sign = p.r[0] < 0.5 ? 1 : -1;
      const spinFreq = (0.58 + 0.38 * p.r[1]) * (0.7 + 0.3 * fx.p.tumble);
      const ph = p.age * spinFreq * TAU * sign + p.r[2] * TAU;
      const r = spiralRad * (0.65 + 0.65 * p.r[3]);
      p.x += Math.cos(ph) * r;
      // Foreshortened horizontal helix seen from side / three-quarter view.
      p.y += Math.sin(ph) * r * 0.24;
      p.rot = ph * 0.85 + windLean;
      const face = Math.cos(ph * 1.35 + p.r[0] * TAU);
      const flatness = 0.28 + 0.72 * Math.abs(face);
      // Narrow width while keeping length constant so the leaf visibly turns edge-on then face-on.
      p.size *= flatness;
      p.aspect /= flatness;
      const shade = 0.88 + 0.12 * face;
      p.rgb[0] *= shade; p.rgb[1] *= shade; p.rgb[2] *= shade;
    } else {
      // Pendulum U-arc glide: wide side-to-side swing with aerodynamic bank tilt and subtle dip at the arc valley.
      const swayFreq = (0.42 + 0.28 * p.r[0]) * (calm ? 0.5 : 1);
      const ph = p.age * swayFreq * TAU + p.r[1] * TAU;
      const amp = swayAmp * layer.swayScale * (0.7 + 0.6 * p.r[3]);
      const swing = Math.sin(ph);
      p.x += amp * swing;
      // Slight aerodynamic hover at the two ends of each swing, dipping gently through the centre.
      p.y += amp * 0.14 * (-Math.cos(2 * ph));
      const rockAngle = (calm ? 0.24 : 0.66) * clamp01(0.35 + 0.65 * fx.p.sway);
      p.rot = rockAngle * swing + windLean + (p.r[2] - 0.5) * 0.28;

      // 3D tumble showing face and edge in turn; slightly deeper shade when showing the underside.
      // Reduced motion keeps leaves mostly face-on for a calmer, steadier silhouette.
      const tFreq = tumbleFreq * layer.tumbleScale * (0.72 + 0.56 * p.r[2]);
      const face = tFreq > 1e-3 ? Math.cos(p.age * tFreq * TAU + p.r[3] * TAU) : 1;
      const minFlat = calm ? 0.62 : 0.28;
      const flatness = minFlat + (1 - minFlat) * Math.abs(face);
      p.size *= flatness;
      p.aspect /= flatness;
      const shade = 0.88 + 0.12 * face;
      p.rgb[0] *= shade; p.rgb[1] *= shade; p.rgb[2] *= shade;
    }

    if (isPrefill) {
      // Fade pre-fill leaves in gently with the opening attack.
      p.alpha *= ease.smooth(clamp01(p.age / 0.18));
    }
    clipToScene(p);
  };

  for (const layer of layers) {
    const mult = layerScale(layer);
    if (mult > 0) {
      const rate = layer.perUnit * mult * spawnW * k;
      const size: readonly [number, number] = [layer.size[0] * leafScale, layer.size[1] * leafScale];
      const alpha = flat ? 1 : layer.alpha;
      const glow = soft ? layer.glow : 0.08;
      const grav = layer.fallSpeed * DRAG * pace;

      // Continuous looping stream entering from the canopy above (+top).
      fx.sprites({
        name: layer.name, sprite: shape, rate, life: PERIOD,
        from: { shape: 'box', w: spawnW, h: 0.65 * pace, at: [-drift * 0.45, up * (top + 0.25 * pace)] },
        dir: 0, spread: TAU, speed: [0.04, 0.18], drag: DRAG, gravity: grav,
        size, aspect: baseAspect, rot: 0, color: layer.color, alpha, alphaOver: fade(0.06, 0.1),
        glow, each: leafMotion(layer, false), close: leafClose,
      });

      // Opening drift already mid-air at t = 0 so the scene starts naturally populated while the top stream descends.
      // Finishes before one full period (3.6 s < 4 s), leaving every loop boundary completely seamless.
      const preCount = Math.max(1, Math.round(layer.perUnit * mult * area * PERIOD * layer.prefill * k));
      fx.sprites({
        name: layer.name, loop: false, sprite: shape, count: preCount, emit: 0, life: [1.4, 3.6],
        from: { shape: 'box', w: area * 0.92, h: top * 1.65, at: [-drift * 0.12, up * (top * 0.08)] },
        dir: 0, spread: TAU, speed: [0.04, 0.18], drag: DRAG, gravity: grav,
        size, aspect: baseAspect, rot: 0, color: layer.color, alpha, alphaOver: fade(0.06, 0.16),
        glow, each: leafMotion(layer, true), close: leafClose,
      });
    }
  }

  // Floating pollen / blossom specks drifting through the air with the breeze for atmosphere and depth.
  const moteRate = (calm ? 0.55 : 0.65) * area * k;
  fx.sprites({
    name: 'motes', sprite: 'mote', rate: moteRate, life: [1.4, 2],
    from: { shape: 'box', w: area * 0.95, h: top * 1.75, at: [-wind * 0.6, up * (top * 0.12)] },
    dir: 0, spread: TAU, speed: [0.04, 0.15], drag: DRAG, gravity: 0.65 * DRAG * pace,
    size: [0.05 * softBoost, 0.085 * softBoost], sizeOver: keys([0, 0.35], [0.2, 1], [0.75, 0.9], [1, 0.2]),
    color: ['core', 'gold', 'accent'], alpha: flat ? 1 : 0.9, alphaOver: fade(0.2, 0.3),
    glow: soft ? 0.95 : 0.15, wobble: { amp: calm ? 0.08 : 0.22, freq: calm ? 0.45 : 0.85 },
    each(p) {
      p.x += wind * 0.75 * p.age;
      clipToScene(p);
    },
    close: leafClose,
  });

  // Settled leaves touching down at the floor line, skidding briefly in the breeze before fading/shrinking away.
  const settleRate = (calm ? 0.36 : 0.42) * area * k;
  fx.sprites({
    name: 'settled', sprite: shape, rate: settleRate, life: [0.75, 1],
    from: { shape: 'box', w: area * 0.84, h: 0.36, at: [0, up * (-top + 0.18)] },
    dir: 0, spread: TAU, speed: [0.02, 0.08], drag: DRAG * 1.5, gravity: 0.28 * DRAG * pace,
    size: [0.19 * leafScale, 0.27 * leafScale], sizeOver: keys([0, 0.45], [0.16, 1], [0.68, 0.92], [1, 0]),
    aspect: [baseAspect[0] * 1.1, baseAspect[1] * 1.2], rot: [-0.28, 0.28],
    color: ['secondary', 'primary'], alpha: flat ? 1 : 0.88, alphaOver: fade(0.14, 0.32),
    glow: soft ? 0.65 : 0.05,
    each(p) {
      // Gently skim along the floor with the breeze, then stay tucked inside the area.
      p.x += wind * 0.22 * p.age;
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
      params: { density: 0.45, wind: 0.15, leafSize: 1.35, sway: 1.4, spirals: 0 },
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
