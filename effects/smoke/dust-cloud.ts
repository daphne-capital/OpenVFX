import { defineEffect, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';

type Params = 'radius' | 'height' | 'density' | 'puffSize' | 'hang' | 'tumble' | 'grit' | 'wave';

/** Total duration: rolling front slows at ~0.6 s, then the cloud rises and hangs, thinning over 3 s. */
const DURATION = 3.1;

/**
 * Shared builder for normal and reduced-motion versions.
 * When `calm` is true, camera shake is dropped, the wave rolls out more gently, puffs tumble slowly, and the dust
 * cloud swells and hangs softly without abrupt bursts.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius * Math.sqrt(fx.intensity);
  const H = fx.p.height * Math.sqrt(fx.intensity);
  const n = fx.intensity * fx.p.density;
  const hang = fx.p.hang;
  const tumble = fx.p.tumble * (calm ? 0.22 : 1);
  const pixel = fx.look.theme.pixel > 0;
  const soft = fx.look.edge > 0.2;
  const billow = soft ? 'disc' : 'puff';
  // Soft themes blur puff edges so puffs need a fuller radius to blend into cohesive billowing clouds; flat themes
  // moderate chunk so clouds keep the same overall footprint.
  const P = (fx.p.puffSize * (1 + 0.42 * fx.look.edge)) / Math.sqrt(fx.look.chunk);

  // Clamp puff lifespans cleanly below DURATION so every theme (including 12 fps pixel) ends empty with no pop.
  const lifeOf = (at: number, emit: number, lo: number, hi: number): readonly [number, number] => {
    const cap = Math.max(0.45, DURATION - 0.16 - at - emit);
    const maxL = Math.min(cap, hi * hang);
    return [Math.min(maxL * 0.72, lo * hang), maxL];
  };

  // ---- 1. Fast low leading ground-skimming dust surge racing out ahead of the heavy billows
  const waveCount = 16 * fx.p.wave * n;
  if (waveCount > 0) {
    fx.sprites({
      name: 'groundWave',
      space: 'ground',
      sprite: 'puff',
      count: waveCount,
      emit: calm ? 0.12 : 0.05,
      life: lifeOf(0, calm ? 0.12 : 0.05, 0.7, 1.25),
      from: { shape: 'ring', r: 0.4 },
      speed: calm ? [R * 1.9, R * 2.55] : [R * 2.4, R * 3.1],
      drag: 2.85,
      size: [0.46 * P, 0.72 * P],
      sizeOver: keys([0, 0.48], [0.16, 1.05], [0.65, 1.25], [0.88, 0.45], [1, 0]),
      rot: [0, TAU],
      spin: [-3.8 * tumble, 3.8 * tumble],
      alpha: pixel ? 0.88 : 0.45,
      alphaOver: fade(0.05, 0.42),
      color: ['core', 'primary', 'secondary'],
      glow: 0.08,
    });
  }

  // ---- 2. Heavy dark ground shadow bed hugging the floor across the wake and beneath the rolling front
  fx.sprites({
    name: 'shadow',
    space: 'ground',
    sprite: billow,
    at: 0.01,
    count: Math.max(8, 24 * n),
    emit: calm ? 0.18 : 0.08,
    life: lifeOf(0.01, calm ? 0.18 : 0.08, 1.65, 2.55),
    from: { shape: 'disc', r: 1.0 },
    speed: calm ? [R * 0.1, R * 1.5] : [R * 0.12, R * 1.9],
    drag: 2.55,
    size: [0.68 * P, 1.08 * P],
    sizeOver: keys([0, 0.42], [0.16, 1.0], [0.7, 1.38], [0.92, 0.45], [1, 0]),
    rot: [0, TAU],
    spin: [-2.4 * tumble, 2.4 * tumble],
    alpha: pixel ? 0.92 : 0.58,
    alphaOver: fade(0.08, 0.46),
    color: fx.recoloured('shadow') ? ['secondary', 'primary', 'secondary'] : ['secondary', 'dark', 'dark'],
    glow: 0,
  });

  // ---- 3. Main rolling dust front bursting outward along the floor and slowing cleanly near `radius`
  fx.sprites({
    name: 'front',
    space: 'ground',
    sprite: billow,
    at: 0,
    count: Math.max(10, 30 * n),
    emit: calm ? 0.16 : 0.07,
    life: lifeOf(0, calm ? 0.16 : 0.07, 1.75, 2.65),
    from: { shape: 'disc', r: 0.75 },
    speed: calm ? [R * 0.35, R * 1.95] : [R * 0.42, R * 2.45],
    drag: 2.6,
    size: [0.66 * P, 1.08 * P],
    sizeOver: keys([0, 0.46], [0.15, 1.05], [0.7, 1.4], [0.92, 0.48], [1, 0]),
    rot: [0, TAU],
    spin: [-3.6 * tumble, 3.6 * tumble],
    alpha: pixel ? 0.96 : 0.68,
    alphaOver: fade(0.06, 0.44),
    color: ['core', 'primary', 'secondary'],
    glow: 0.06,
  });

  // ---- 4. Rising tumbling billows bursting low left/right and lifting into a dense hanging cloud
  // A rolling bank beneath the smaller tufts. Its lobes spread together from
  // the impact, so a wide cloud with sparse detail still has a continuous body.
  const lobe = (0.34 * R + 0.24 * fx.p.puffSize) * (soft ? 1.45 : 1) / Math.sqrt(fx.look.chunk);
  for (let i = -3; i <= 3; i++) {
    const side = i / 3;
    const x = side * R * (calm ? 1.1 : 1.42);
    const arch = 1 - Math.abs(side);
    const y = 0.26 * H + (0.48 * H + 0.29 * R) * arch * fx.rand.range(0.72, 1.28);
    const at = 0.03 + 0.03 * Math.abs(i);
    fx.sprites({
      name: 'billows', sprite: billow, count: 1, at,
      life: lifeOf(at, 0, 2.38, 2.72),
      from: { shape: 'disc', r: 0.14 * lobe, at: [0.12 * R * side, 0.08] },
      dir: Math.atan2(y, x), speed: Math.hypot(x, y), spread: 0.08,
      drag: 2.35, gravity: -0.42 * H,
      size: lobe * (0.74 + 0.3 * arch) * fx.rand.range(0.92, 1.13), aspect: [0.9, 1.15],
      sizeOver: keys([0, 0.15], [0.22, 0.92], [0.59, 1.15], [0.82, 0.84], [1, 0]),
      rot: [-0.24, 0.24], spin: [-0.5 * tumble, 0.5 * tumble],
      alpha: soft ? 0.42 + 0.15 * fx.p.density : 0.93,
      alphaOver: fade(0.12, 0.42),
      color: ['core', 'primary', 'secondary'], glow: 0.04,
    });
  }
  fx.sprites({
    name: 'billows',
    sprite: billow,
    at: 0.03,
    count: Math.max(10, 30 * n),
    emit: calm ? 0.24 : 0.15,
    life: lifeOf(0.03, calm ? 0.24 : 0.15, 1.95, 2.8),
    from: { shape: 'box', w: R * 0.85, h: 0.38, at: [0, -0.05] },
    dir: Math.PI / 2,
    spread: 3.0,
    speed: calm ? [R * 0.65, R * 1.5] : [R * 0.85, R * 2.05],
    drag: 2.35,
    gravity: -0.72 * H,
    wobble: { amp: calm ? 0.06 : 0.24, freq: 0.85 },
    size: [0.64 * P, 1.08 * P],
    sizeOver: keys([0, 0.3], [0.16, 1.02], [0.72, 1.44], [0.93, 0.48], [1, 0]),
    rot: [0, TAU],
    spin: [-3.2 * tumble, 3.2 * tumble],
    alpha: pixel ? 0.96 : 0.64,
    alphaOver: fade(0.08, 0.44),
    color: ['core', 'primary', 'secondary'],
    glow: 0.08,
  });

  // ---- 5. Lighter sunlit upper wisps curling off the top of the wave and lingering as the cloud thins
  fx.sprites({
    name: 'crest',
    sprite: 'puff',
    at: 0.14,
    count: Math.max(8, 20 * n),
    emit: 0.26,
    life: lifeOf(0.14, 0.26, 1.85, 2.65),
    from: { shape: 'box', w: R * 1.25, h: 0.42, at: [0, 0.38] },
    dir: Math.PI / 2,
    spread: 1.65,
    speed: calm ? [0.4, 0.95] : [0.6, 1.45],
    drag: 1.85,
    gravity: -0.72 * H,
    wobble: { amp: calm ? 0.07 : 0.26, freq: 0.8 },
    size: [0.46 * P, 0.84 * P],
    sizeOver: keys([0, 0.25], [0.2, 1.0], [0.74, 1.4], [0.94, 0.42], [1, 0]),
    rot: [0, TAU],
    spin: [-2.0 * tumble, 2.0 * tumble],
    alpha: pixel ? 0.92 : 0.56,
    alphaOver: fade(0.12, 0.45),
    color: ['core', 'primary', 'secondary'],
    glow: 0.12,
  });

  // ---- 6. Kicked-up dust grit and fine specks spraying low off the front and settling under real gravity
  const gritCount = 28 * fx.p.grit * n;
  if (gritCount > 0) {
    fx.sprites({
      name: 'grit',
      sprite: 'shard',
      at: 0.02,
      count: gritCount,
      emit: calm ? 0.2 : 0.14,
      life: [0.45, 0.98],
      from: { shape: 'box', w: R * 0.45, h: 0.16, at: [0, 0.08] },
      dir: Math.PI / 2,
      spread: 2.55,
      speed: calm ? [R * 0.7, R * 1.3] : [R * 1.15, R * 2.15],
      drag: 1.85,
      gravity: 8.5,
      size: [0.072 * (1 + 0.35 * fx.look.edge), 0.122 * (1 + 0.35 * fx.look.edge)],
      aspect: [1.1, 1.6],
      rot: [0, TAU],
      spin: calm ? [-2, 2] : [-8, 8],
      sizeOver: keys([0, 0.5], [0.15, 1], [0.75, 0.75], [1, 0]),
      alpha: 0.94,
      alphaOver: fade(0.05, 0.35),
      color: ['core', 'primary', 'secondary'],
      glow: 0.15,
    });
  }

  // ---- 7. Subtle dusty ground-bounce light, heavy thud feel and rolling whoosh sounds
  fx.light({
    name: 'light',
    dur: 0.5,
    color: 'primary',
    intensity: calm ? keys([0, 0], [0.25, 0.45], [1, 0]) : keys([0, 0.85], [0.25, 0.5], [1, 0]),
    radius: R * 1.5,
  });

  fx.feel(calm ? {} : { shake: 0.32, zoom: 0.02 });
  fx.sound('heavy', { volume: 0.85, pitch: 0.82 });
  fx.sound('whoosh', { at: 0.04, volume: 0.72, pitch: 0.65 });
}

export default defineEffect({
  id: 'smoke.dust-cloud',
  title: 'Dust cloud',
  category: 'smoke',
  use: 'A big rolling billow of dust spreads across the ground and hangs in the air: play it at the point of a collapse, heavy landing or vehicle stop.',
  find: {
    en: ['dust cloud', 'dust wave', 'billow', 'ground dust', 'sand cloud', 'collapse dust', 'heavy landing', 'cavalry dust', 'skid dust'],
    zh: ['尘土云', '扬尘', '烟尘波', '地面扬尘', '坍塌烟尘', '沙尘'],
  },
  events: ['break.stone', 'land.heavy'],
  timing: 'once',
  duration: DURATION,
  extent: 6.4,
  center: [0, 0.35],
  // Allow for tumbling billows at the end of the widest expanding wave.
  extentMax: 12.8,
  params: {
    radius: { default: 4, min: 2, max: 7, about: 'How far the rolling dust front spreads across the ground before slowing, in units.' },
    height: { default: 2.2, min: 0.8, max: 4.5, about: 'How high the hanging dust cloud lifts after the front slows, in units.' },
    density: { default: 1, min: 0.3, max: 2.2, about: 'How thickly dust puffs fill the rolling wave and hanging cloud.' },
    puffSize: { default: 1, min: 0.5, max: 1.8, about: 'Size of the tumbling dust puffs.' },
    hang: { default: 1, min: 0.45, max: 1.3, about: 'How long the lifted cloud hangs in the air before thinning away.' },
    tumble: { default: 1, min: 0, max: 2.5, about: 'How fast the dust puffs roll and churn over themselves; 0 drifts without spinning.' },
    grit: { default: 1, min: 0, max: 2.5, about: 'How many fine kicked-up dust grains spray off the rolling front; 0 leaves smooth clouds only.' },
    wave: { default: 1, min: 0, max: 2, about: 'How thickly the fast ground-skimming dust surge leads the main rolling front; 0 removes the leading surge.' },
  },
  variants: {
    sandstorm: {
      about: 'A wide desert sand surge: warm ochre billows rolling far across the ground with heavy kicked-up grit.',
      colors: ['#e8be78', '#9e682c', '#fff0cc'],
      params: { radius: 5.8, height: 2.6, density: 1.5, grit: 2.2, wave: 1.5 },
    },
    chalk: {
      about: 'Fine pale quarry dust: tall, soft white-grey clouds that rise high and hang slowly in the air.',
      colors: ['#d8dde8', '#8d96aa', '#ffffff'],
      params: { height: 3.6, hang: 1.25, tumble: 0.6, puffSize: 1.2 },
    },
    volcanic: {
      about: 'A heavy ash collapse: dense, churning ember-tinted basalt billows with thick puffs and grit.',
      colors: ['#e07a3c', '#522c22', '#ffd4a3'],
      params: { radius: 4.8, density: 1.8, puffSize: 1.35, tumble: 1.8, grit: 1.9 },
      shake: 1.5,
    },
    skid: {
      about: 'A compact vehicle or cavalry brake cloud: smaller, lower, brisk dust that clears quickly with no leading surge.',
      colors: ['#cfa97e', '#7d5f44', '#f5e2c8'],
      params: { radius: 2.3, height: 1.2, hang: 0.62, density: 0.85, wave: 0 },
      parts: { groundWave: { off: true } },
    },
    toxicMist: {
      about: 'A low billowing chemical cloud: glowing lime-green vapour rolling across the floor with no solid grit.',
      colors: ['#8dff4a', '#2f7d22', '#e2ff99'],
      glow: 0.85,
      params: { height: 1.4, hang: 1.25, density: 1.3, grit: 0 },
      parts: { grit: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
