import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Particle, Role } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { cherries, terraces } from '../../shapes/ambient-terrace.ts';

type Params = 'rows' | 'spread' | 'sunAngle' | 'shade' | 'density' | 'cherrySize' | 'width' | 'climb' | 'glints' | 'sunSize';

/** One season of the hillside, in seconds: a whole number of drawings in toon (15 a second) and pixel (12). */
const PERIOD = 6;
/** Where the wave starts and what it has left behind it: below the hill's foot, and past its crest. */
const FOOT = -0.35;
const CREST = 1.4;
/** The hill is this much lower than wide. */
const SQUAT = 0.66;
/** The cloud settles over its rows by 0.2 of the season, begins to lift at 0.5 and is gone at 0.66. */
const CLOUD = keys([0, 1], [0.05, 1], [0.2, 0], [0.5, 0], [0.66, 1], [1, 1]);
/** Cherries swell from the first bud, hold, and are picked away before the sun goes down. */
const GROW = keys([0, 0], [0.06, 1], [0.86, 1], [0.93, 0]);
/** Seconds of the season the cloud sits over the shaded rows. */
const CLOUD_FROM = 0.05;
const CLOUD_TO = 0.67;

/** The hill's outline in its own -1..1 coordinates, negative inside: the same numbers as the shape's. */
function hillEdge(x: number, y: number): number {
  const h = y * 0.5 + 0.5;
  return Math.max((h - (0.95 - 0.95 * Math.abs(x) ** 2.3)) * 1.1, (0.035 + 0.05 * x * x - h) * 1.1);
}

/** Both versions share one builder; `calm` is the reduced-motion one: the cloud holds still and no glints fly. */
function make(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const HW = p.width;
  const HH = p.width * SQUAT;
  const k = fx.intensity;
  const tilt = (p.sunAngle * Math.PI) / 180;
  const ax = Math.sin(tilt);
  const ay = Math.cos(tilt);
  const soft = fx.look.edge > 0.2;

  // The wave: the front starts below the hill's foot, climbs while the sun does, and drops back only after the
  // cherries are gone, so the next season starts from green again.
  const rise = Math.min(0.85, 0.04 + p.climb);
  const front = (u: number): number => {
    if (u < 0.04) return FOOT;
    if (u < rise) return FOOT + (CREST - FOOT) * ease.inOut((u - 0.04) / (rise - 0.04));
    if (u < 0.93) return CREST;
    return CREST + (FOOT - CREST) * ease.smooth((u - 0.93) / 0.07);
  };

  // Colours are roles. Left to itself the hill is green with yellow earth and the cherries go green, gold, red; a
  // game that recolours it gets the roles a recolour reaches.
  const own = (part: string, plain: Role, painted: Role): Role => (fx.recoloured(part) ? painted : plain);
  const hedge = own('terraces', 'good', 'primary');
  const wall = own('terraces', 'gold', 'secondary');
  const soil = own('terraces', 'gold', 'accent');
  const unripe = own('cherries', 'good', 'secondary');
  const turning = own('cherries', 'gold', 'accent');
  const ripe = own('cherries', 'bad', 'primary');

  const common = {
    rows: p.rows, tilt, spread: p.spread, shade: p.shade, cloud: CLOUD, size: p.cherrySize, density: p.density,
  };
  const quad: readonly [number, number] = [HW, HH];

  // ---- the hillside: curved terraces of hedge, wall and soil, lit as the wave passes.
  fx.shape(terraces, {
    name: 'terraces', size: quad, color: hedge, color2: wall, color3: soil, glow: 0,
    p: { ...common, front, grow: 1 },
    close: { size: keys([0, 1], [0.6, 1], [1, 0]) },
  });

  // ---- the cherries: they swell green, turn gold then red as the front passes, and the shaded rows lag.
  fx.shape(cherries, {
    name: 'cherries', size: quad, color: unripe, color2: turning, color3: ripe, glow: 0.2,
    p: { ...common, front, grow: GROW },
    close: { size: keys([0, 1], [0.5, 1], [0.9, 0]) },
  });

  // ---- the sun: a light that climbs the hill in the wave's direction and stays near its crest.
  const sunAt = (u: number): readonly [number, number] => {
    const along = clamp01((front(u) + 0.2) / 1.5) * 2 - 1;
    return [ax * along * HW * 0.78, ay * along * HH * 0.82 + HH * 0.12];
  };
  const sunLive = keys([0, 0], [0.08, 1], [0.9, 1], [0.97, 0]);
  const sunR = 0.24 * HW * p.sunSize;
  const sunCol = fx.recoloured('sun') ? 'accent' : 'gold';
  if (soft) {
    fx.shape(glow, {
      name: 'sun', pos: sunAt, size: sunR * 2.2, color: 'core', color2: sunCol, glow: 1,
      alpha: (u) => 0.85 * sunLive(u), p: { radius: 1, power: 1.6 },
      close: { alpha: keys([0, 1], [0.8, 0]) },
    });
  } else {
    fx.shape(disc, {
      name: 'sun', pos: sunAt, size: sunR * 0.8, color: 'core', color2: sunCol, glow: 0,
      alpha: sunLive, p: { radius: 0.9, hole: -1 },
      close: { size: keys([0, 1], [0.7, 0]) },
    });
  }
  fx.light({ name: 'sun', pos: [0, HH * 0.4], color: sunCol, intensity: fade(0.1, 0.12), radius: HW * 1.2 });

  // ---- glints: sparkles that wake on every cherry cluster the front has just passed, then die down. Each particle
  // is born at the start and judges where the front is by its own age.
  if (p.glints > 0 && !calm) {
    const tag = fx.recoloured('glints') ? (['core', 'accent', 'secondary'] as const) : (['core', 'gold'] as const);
    fx.sprites({
      name: 'glints', sprite: 'flare', count: p.glints * 1.8 * k, emit: 0, life: PERIOD * 0.95,
      from: { shape: 'box', w: HW * 1.9, h: HH * 1.8, at: [0, 0] }, speed: 0, size: [0.07, 0.14],
      sizeOver: keys([0, 1], [1, 1]), color: tag, glow: 1,
      each: (q: Particle): void => {
        const x = q.x / HW;
        const y = q.y / HH;
        const inside = hillEdge(x, y) < -0.12 ? 1 : 0;
        const s = (x * ax + y * ay) * 0.5 + 0.5 + (q.r[0] - 0.5) * 0.3;
        const behind = front(q.age / PERIOD) - s;
        const wake = behind > 0 ? Math.exp(-behind / 0.11) * clamp01(behind / 0.03) : 0;
        q.alpha *= wake * inside * GROW(q.age / PERIOD);
      },
    });
  }

  // ---- the cloud: slow puffs over the hill that thin away as it lifts and the shaded rows flush.
  if (p.shade > 0) {
    const grey = fx.recoloured('cloud') ? 'secondary' : 'dark';
    const life = PERIOD * (CLOUD_TO - CLOUD_FROM);
    fx.sprites({
      name: 'cloud', sprite: 'puff', at: PERIOD * CLOUD_FROM, count: Math.max(2, Math.round(16 * p.shade)) * k, emit: 0.6, life,
      from: { shape: 'box', w: HW * 1.2, h: HH * 0.7, at: [0, HH * 0.1] }, dir: 0, spread: 0.4, speed: calm ? 0 : [0.05, 0.2],
      size: [HW * 0.16, HW * 0.26], sizeOver: keys([0, 0.6], [0.25, 1], [0.75, 1], [1, 0.5]), rot: [-0.3, 0.3],
      color: grey, alpha: 0.5, alphaOver: fade(0.2, 0.32), glow: 0.2,
      close: { size: keys([0, 1], [0.5, 0]) },
    });
  }

  fx.sound('sweep', { volume: 0.3, pitch: 0.9 });
  fx.sound('sparkle', { at: PERIOD * 0.62, volume: 0.35 });
}

export default defineEffect({
  id: 'ambient.colombian',
  title: 'Ripening wave',
  category: 'ambient',
  kind: 'wave',
  objects: ['terraces', 'sun'],
  use: 'A coffee hillside in Colombia or Venezuela ripens in a wave that climbs with the sun: play it over the terraced slope of a farm, plantation or highland scene and stop it when the season turns.',
  find: {
    en: ['coffee', 'coffee farm', 'coffee cherries', 'ripening', 'terraced hillside', 'plantation', 'harvest', 'colombia', 'venezuela', 'highlands', 'sunrise over farm', 'terraces'],
    zh: ['咖啡', '咖啡园', '咖啡豆成熟', '梯田', '山坡', '丰收', '哥伦比亚', '委内瑞拉', '种植园'],
  },
  events: ['ambient.dust'],
  source: 'colombian/ripening-wave',
  timing: 'sustained',
  duration: PERIOD,
  release: 0.9,
  attack: 0.4,
  extent: 3.9,
  // Width 5 gives a hill 5 wide on each side, its cloud and sun inside it.
  extentMax: 6.4,
  params: {
    rows: { default: 5, min: 3, max: 8, about: 'Number of terraces climbing the hillside, as a whole number; more rows are thinner with smaller cherries.' },
    spread: { default: 0.2, min: 0.06, max: 0.5, about: 'How gradual the ripening is: 0.06 a sharp line of red climbing the slope, 0.5 a long mixed band of green, gold and red.' },
    sunAngle: { default: 20, min: -50, max: 50, about: 'Direction the sun and the wave climb, in degrees from straight up; negative leans left, positive right.' },
    shade: { default: 0.4, min: 0, max: 0.8, about: 'Share of the rows lying under the cloud, which ripen late and then flush red together as it lifts; 0 for none, with no cloud.' },
    density: { default: 1, min: 0.6, max: 2, about: 'How many cherry clusters grow along each row: 0.6 a sparse crop, 2 a heavy one.' },
    cherrySize: { default: 1, min: 0.6, max: 1.6, about: 'Size of each cherry: 0.6 small beads, 1.6 plump fruit.' },
    width: { default: 3.4, min: 2, max: 5, about: 'Half-width of the hillside in units; its height keeps the same proportion.' },
    climb: { default: 0.5, min: 0.3, max: 0.7, about: 'Share of the season the wave takes to climb from the foot to the crest: 0.3 a quick wave, 0.7 a slow one.' },
    glints: { default: 24, min: 0, max: 60, about: 'Sparkles that wake on the cherries as the wave passes; 0 for none.' },
    sunSize: { default: 1, min: 0.4, max: 1.5, about: 'Size of the sun that climbs with the wave: 0.4 a small bright point, 1.5 a broad glow.' },
  },
  variants: {
    highland: {
      about: 'A tall steep hillside of many narrow terraces under a heavy cloud, a slow wave of small cherries.',
      params: { rows: 8, shade: 0.7, cherrySize: 0.7, climb: 0.65, spread: 0.12 },
    },
    harvest: {
      about: 'A golden harvest: plump cherries in thick clusters ripening in one wide soft band, no cloud, with the sun enlarged.',
      colors: ['#ff4a2e', '#b34a1a', '#ffd25e', '#fff0c8'],
      params: { shade: 0, spread: 0.45, cherrySize: 1.4, density: 1.7, sunSize: 1.4, glints: 40 },
    },
    dusk: {
      about: 'A violet evening hill where the wave sweeps quickly from the left, with a small low sun and few sparkles.',
      colors: ['#8a5cff', '#3b2a8c', '#ff7ab8', '#ffe6f5'],
      params: { sunAngle: -40, climb: 0.35, sunSize: 0.6, glints: 10, shade: 0.2 },
      speed: 1.15,
    },
    miniature: {
      about: 'A small hillside of a few big cherries, a patch on a farm or a village scene.',
      params: { rows: 3, width: 2.2, cherrySize: 1.5, density: 0.7, glints: 12 },
    },
    heatherBloom: {
      about: 'A wave of purple heather flowers blooming up a rolling green hillside, with soft lilac sparkles waking along the climbing bloom.',
      colors: ['#a63cff', '#255229', '#f28cff', '#fff4ff'],
      stretch: [1.12, 0.84],
      params: { rows: 8, spread: 0.42, sunAngle: 15, shade: 0, density: 2, cherrySize: 1.02, climb: 0.7, glints: 52, sunSize: 0.4 },
      parts: {
        terraces: { colors: ['#3b753e', '#306334', '#26512a'] },
        glints: { colors: ['#d88cff', '#f6c8ff', '#ffffff'] },
        sun: { off: true },
      },
    },
    redSunset: {
      about: 'A red sunset wave sweeping across a crimson hillside under a large glowing low sun and warm evening clouds.',
      colors: ['#ff2a2a', '#6e1420', '#ff7a33', '#ffe8c2'],
      params: { rows: 6, spread: 0.38, sunAngle: -25, shade: 0.25, density: 1.2, cherrySize: 0.8, climb: 0.55, glints: 30, sunSize: 1.5 },
      parts: {
        terraces: { colors: ['#9e1c24', '#4d0f18', '#d94826'] },
        sun: { colors: ['#ff3b24', '#ff7a33', '#ffd4a3'] },
        cloud: { colors: ['#4a1220', '#7a1c2b', '#c43b33'] },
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
