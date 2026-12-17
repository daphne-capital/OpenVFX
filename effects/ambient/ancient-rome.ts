import { bump, defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { arcade } from '../../shapes/ambient-arcade.ts';

type Params = 'arches' | 'length' | 'height' | 'channelWidth' | 'pier' | 'sunAngle' | 'drift' | 'shadow' | 'glints' | 'dust';

/** Room round the scene, in units, inside its quad. */
const MARGIN = 0.3;
const RAD = Math.PI / 180;

/** Both versions share one builder; `calm` is the reduced-motion one: the shadows hold still and no dust drifts. */
function make(fx: Fx<Params>, calm: boolean): void {
  const { arches, length, height, channelWidth, pier, sunAngle, shadow } = fx.p;
  const total = height + channelWidth;
  const a = sunAngle * RAD;
  const cot = 1 / Math.tan(a);
  const quad: [number, number] = [length / 2 + MARGIN, total / 2 + MARGIN];
  const geometry = {
    n: Math.max(2, Math.round(arches)),
    fx: length / 2 / quad[0],
    fy: total / 2 / quad[1],
    deck: channelWidth / total,
    pier,
    // A low sun throws long, leaning, wide shadows; a high one short, upright, narrow ones.
    slant: 0.5 * cot,
    band: Math.min(0.7, Math.max(0.12, pier * (1 + 0.5 * cot))),
    drift: calm ? 0 : Math.round(fx.p.drift),
    shadow,
  };
  // The scene shuts into the ground when stopped: its height runs down to a line, then the line goes.
  const sink = { size: keys([0, 1], [0.7, 1], [1, 0]), p: { rise: keys([0, 1], [0.7, 0.04]) } };

  fx.shape(arcade, { name: 'arches', size: quad, color: 'primary', color2: 'secondary', glow: 0, p: { ...geometry, mode: 0 }, close: sink });
  fx.shape(arcade, {
    name: 'water', size: quad, color: 'accent', color2: 'secondary', color3: 'core', glow: 0, p: { ...geometry, mode: 1 }, close: sink,
  });

  // The sun sits up and to the left, higher the steeper the sun angle.
  const sun: [number, number] = [-0.4 * length * Math.cos(a), total / 2 + 0.35 + 0.55 * Math.sin(a)];
  if (fx.look.edge > 0.2) {
    fx.shape(glow, { name: 'sun', pos: sun, size: 1, color: 'core', color2: 'primary', glow: 1, alpha: 0.8, p: { power: 1.2 }, close: { size: keys([0, 1], [0.7, 1], [1, 0]) } });
  }
  fx.shape(disc, {
    name: 'sun', pos: sun, size: 0.3, color: 'core', color2: 'primary', glow: 1,
    p: { radius: 0.8, bloom: 1 }, close: { size: keys([0, 1], [0.6, 1], [1, 0]) },
  });

  // Sparkles on the water and dust in the sunlight. Lives divide the 6 s period, so the loop closes.
  fx.sprites({
    name: 'glints', sprite: 'flare', rate: fx.p.glints * fx.intensity, life: [0.4, 1], speed: 0,
    from: { shape: 'box', w: length * 0.92, h: channelWidth * 0.55, at: [0, total / 2 - channelWidth / 2] },
    size: [0.06, 0.12], sizeOver: bump(0.4), alphaOver: bump(0.4), spin: calm ? 0 : [-1, 1], color: ['core', 'accent'], glow: 1,
    close: { size: keys([0, 1], [0.4, 0]) },
  });
  if (!calm) {
    fx.sprites({
      name: 'dust', sprite: 'mote', rate: fx.p.dust * fx.intensity, life: [1.5, 3], dir: Math.PI / 2, spread: 1.6, speed: [0.03, 0.14],
      gravity: -0.05, from: { shape: 'box', w: length * 0.9, h: total, at: [0, 0] }, size: [0.025, 0.05], sizeOver: bump(0.5), alphaOver: bump(0.5),
      wobble: { amp: 0.04, freq: 1.5 }, color: ['core', 'primary'], glow: 0.8, close: { size: keys([0, 1], [0.4, 0]) },
    });
  }
  fx.sound('rain', { loop: true, volume: 0.2 });
}

export default defineEffect({
  id: 'ambient.ancient-rome',
  title: 'Aqueduct arcade shadows',
  category: 'ambient',
  kind: 'shadow',
  objects: ['arches'],
  use: 'A Roman aqueduct on a hillside: a row of stone arches carries a water channel, and the sun throws each pier\'s shadow across the water in slanted bands that slide along it. Place it as scenery behind the action.',
  find: {
    en: ['aqueduct', 'roman arches', 'arcade', 'stone arches', 'ancient rome', 'shadow bands', 'water channel', 'sunlit ruins'],
    zh: ['罗马水道', '渡槽', '石拱', '古罗马', '拱廊', '阴影', '水渠'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: 6,
  release: 0.6,
  attack: 0.4,
  extent: 3.1,
  extentMax: 4.8,
  params: {
    arches: { default: 5, min: 3, max: 9, about: 'Number of arches in the row; more arches mean closer piers. Rounded to a whole number.' },
    length: { default: 5, min: 3, max: 8, about: 'Length of the whole arcade in units.' },
    height: { default: 1.5, min: 0.9, max: 2.4, about: 'Height of the arches and their piers in units, below the channel.' },
    channelWidth: { default: 0.6, min: 0.3, max: 1.1, about: 'Width of the water channel on top, in units: wider shows more water for the shadows to cross.' },
    pier: { default: 0.28, min: 0.14, max: 0.5, about: 'Thickness of each pier as a share of the spacing: low gives wide open arches, high stout piers and narrow openings.' },
    sunAngle: { default: 45, min: 20, max: 80, about: 'Height of the sun in degrees: low throws long, leaning, wide shadows, high short upright narrow ones, and the sun rides higher.' },
    drift: { default: 1, min: 0, max: 3, about: 'Spaces between piers the shadows slide across every 6 s as the sun climbs; 0 holds them still. Rounded to a whole number.' },
    shadow: { default: 0.7, min: 0.2, max: 1, about: 'How dark the shadow bands are on the water.' },
    glints: { default: 5, min: 0, max: 14, about: 'Sparkles flashing on the sunlit water each second; 0 for none.' },
    dust: { default: 4, min: 0, max: 12, about: 'Specks of dust drifting in the sunlight each second; 0 for none.' },
  },
  variants: {
    noon: {
      about: 'High, hard sun: short upright shadows, bright water and a glaring sun, for a still midday scene.',
      params: { sunAngle: 75, shadow: 1, drift: 0, glints: 10 },
    },
    dusk: {
      about: 'A low red sun with long leaning shadows creeping fast over deep water, for the end of the day.',
      colors: ['#e8a05a', '#5a2d4a', '#6fa0c8', '#fff0c0'], params: { sunAngle: 22, drift: 2, dust: 8 },
    },
    ruin: {
      about: 'A stout, weathered arcade of few thick piers with pale water and no sparkles, for a ruined, dry-feeling backdrop.',
      params: { arches: 3, pier: 0.42, height: 2, channelWidth: 0.35, glints: 0, dust: 10 }, parts: { water: { saturation: 0.4 } },
    },
    mini: {
      about: 'A small close-up of a few arches, for a diorama or a thumbnail.',
      params: { arches: 4, length: 3, height: 1, channelWidth: 0.4, glints: 3, dust: 2 }, scale: 0.8,
    },
    deckShadow: {
      about: 'Slanted dark shadow bands sliding steadily across a warm sunlit deck strip with no arches or water sparkles.',
      colors: ['#b8926a', '#261e18', '#cca87e', '#b89670'],
      speed: 1.3,
      params: { arches: 3, length: 5.6, height: 0.9, channelWidth: 1.1, pier: 0.25, sunAngle: 35, drift: 1, shadow: 0.65, glints: 0, dust: 0 },
      parts: { arches: { off: true }, sun: { off: true }, water: { offset: [0, -0.6], stretch: [1, 1.35] } },
    },
    moonlightStone: {
      about: 'Bright silver moonlight stripes slanting across dark weathered stone masonry under a pale moon.',
      colors: ['#636c7a', '#161b26', '#dce4f0', '#eef4ff'],
      params: { arches: 7, length: 5.6, height: 1.1, channelWidth: 1, pier: 0.44, sunAngle: 40, drift: 1, shadow: 0.95, glints: 0, dust: 0 },
      parts: { sun: { alpha: 0.55, scale: 0.65 } },
    },
    chaseDashes: {
      about: 'Bright luminous dashes chasing briskly along a sleek horizontal band.',
      colors: ['#2b3b5c', '#35486e', '#fff6a8', '#ffffff'],
      speed: 1.4,
      params: { arches: 8, length: 5.8, height: 0.9, channelWidth: 0.42, pier: 0.5, sunAngle: 64, drift: 3, shadow: 1, glints: 0, dust: 0 },
      parts: { arches: { off: true }, sun: { off: true }, water: { offset: [0, -0.45], brightness: 1.2 } },
    },
    waterSurge: {
      about: 'Fast surging water with bright wave crests and spray crossing dark slanted shadow bands.',
      colors: ['#66d4ff', '#103458', '#34bcf0', '#f4feff'],
      speed: 2.4,
      intensity: 1.35,
      params: { arches: 5, length: 5.8, height: 0.9, channelWidth: 1.1, pier: 0.14, sunAngle: 42, drift: 0, shadow: 0.68, glints: 14, dust: 8 },
      parts: {
        arches: { off: true },
        sun: { off: true },
        water: { offset: [0, -0.85], stretch: [1, 1.9] },
        glints: { offset: [0, -0.45], scale: 1.7, stretch: [1.4, 0.9] },
        dust: { alpha: 0.7 },
      },
    },
    greenWaterShadows: {
      about: 'Moving green shadow bands sweeping steadily across bright clear water.',
      colors: ['#22c45a', '#128a38', '#4ecad8', '#dcfff6'],
      speed: 1.25,
      params: { arches: 4, length: 5.6, height: 0.9, channelWidth: 1.1, pier: 0.2, sunAngle: 38, drift: 2, shadow: 0.72, glints: 8, dust: 0 },
      parts: {
        arches: { off: true },
        sun: { off: true },
        water: { offset: [0, -0.9], stretch: [1, 2] },
        glints: { offset: [0, -0.45], scale: 1.4, alpha: 0.8 },
      },
    },
    concreteShadow: {
      about: 'Long slanted afternoon shadows sweeping steadily across a warm sunlit concrete surface.',
      colors: ['#a8a49c', '#3a4250', '#d6cec0', '#cfc7b9'],
      speed: 1.25,
      params: { arches: 3, length: 4.8, height: 0.9, channelWidth: 1.1, pier: 0.14, sunAngle: 20, drift: 1, shadow: 0.6, glints: 0, dust: 0 },
      parts: {
        arches: { off: true },
        sun: { off: true },
        water: { offset: [0, -1], stretch: [1, 2.4] },
      },
    },
  },
  source: 'ancient-rome/arcade-shadows',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
