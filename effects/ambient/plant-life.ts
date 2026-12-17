import { defineEffect, fade, keys, ramp } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { palisadeCells, spongyCells } from '../../shapes/plant-cells.ts';

/** One pass of the light: five seconds, a whole number of drawings at 12 and 15 a second, so stepped themes loop exactly. */
const PERIOD = 5;
/** Width of the slice of leaf, in units. */
const WIDTH = 3.2;
/** Seconds the light takes to run down a cell. */
const TRAVEL = 0.5;
/** Height of the loose cells' layer under the columns, and the gap between the two layers. */
const SPONGE = 0.9;
const GAP = 0.1;

export default defineEffect({
  id: 'ambient.plant-life',
  title: 'Light in a leaf',
  category: 'ambient',
  kind: 'lightcast',
  objects: ['cells', 'columns'],
  use: 'A slice through a leaf with sunlight running down its tall cells and lighting the layer below: for a plant, a greenhouse or a lesson in photosynthesis. Play it at the middle of the leaf and stop it when the plant is done.',
  find: {
    en: ['leaf', 'photosynthesis', 'palisade cells', 'plant cells', 'sunlight in a leaf', 'leaf cross section', 'chloroplast', 'plant life', 'light through a leaf'],
    zh: ['叶片', '光合作用', '栅栏组织', '植物细胞', '叶绿体', '阳光穿过叶子'],
  },
  events: ['buff.regen', 'ambient.fireflies'],
  timing: 'sustained',
  duration: PERIOD,
  release: 0.6,
  attack: 0.3,
  extent: 1.9,
  center: [0, 0.6],
  // A tall column and a leaning ray run past the leaf's top and side; the leaf grows a little with its height.
  extentMax: 3.2,
  params: {
    columnHeight: { default: 1, min: 0.6, max: 1.4, about: 'How tall the columns of cells are, in units.' },
    lightAngle: { default: 12, min: -35, max: 35, about: 'The angle the sunlight comes in at, in degrees from straight down; the rays and the front of light lean with it.' },
    columns: { default: 10, min: 6, max: 12, about: 'How many columns of cells stand side by side. Rounded to a whole number.' },
    lightSpeed: { default: 8, min: 5, max: 14, about: 'How fast the light passes from column to column, in columns per second.' },
    glow: { default: 0.25, min: 0.05, max: 0.6, about: 'How brightly the cells keep glowing between pulses of light.' },
    flash: { default: 1, min: 0.3, max: 1.5, about: 'How much brighter the light is as it runs down a cell than the glow it leaves.' },
    cellSize: { default: 0.28, min: 0.18, max: 0.4, about: 'Size of the round cells in the layer below the columns, in units.' },
    rays: { default: 3, min: 0, max: 5, about: 'How many shafts of sunlight come down onto the leaf; 0 for none. Rounded to a whole number.' },
    spores: { default: 1, min: 0, max: 3, about: 'How many specks of light drift up through the cells; 0 for none.' },
  },
  variants: {
    duskSpots: {
      about: 'Mint green spots brighten in a slow wave across a leaf at dusk.',
      colors: ['#352960', '#61ffc5', '#ba92ff', '#edffb5'],
      parts: { columns: { off: true }, spores: { size: 2 } },
      intensity: 1.35,
      params: { rays: 0, spores: 1.35, cellSize: 0.34, columnHeight: 0.6, glow: 0.6, lightSpeed: 5, flash: 1.45 },
    },
    twilight: {
      about: 'A dim leaf at dusk: faint violet light, a slow low pulse and a long slant of rays.',
      colors: ['#9a7bff', '#5c3fd0', '#d8c8ff', '#ffffff'], params: { glow: 0.1, flash: 0.6, lightSpeed: 5, lightAngle: 30, spores: 1.8 },
    },
    noon: {
      about: 'Midday sun straight overhead: tall bright columns, fast pulses and shafts of light pouring in.',
      colors: ['#7dff5a', '#fff08a', '#3fcf3a', '#ffffff'], params: { lightAngle: 0, columnHeight: 1.3, flash: 1.5, lightSpeed: 13, rays: 5, glow: 0.4 },
    },
    autumn: {
      about: 'A turning leaf: amber and red cells, larger and sparser, with slow gold light.',
      colors: ['#ff9a2e', '#c43a1a', '#ffd24a', '#fff3c4'], params: { cellSize: 0.38, columns: 7, lightSpeed: 6, glow: 0.15 },
    },
    bare: {
      about: 'Only the cells and the light inside them: no shafts of sunlight and no drifting specks.',
      params: { rays: 0, spores: 0 },
    },
  },
  source: 'plant-life/light-down-the-palisade',
  build(fx) {
    const n = Math.round(fx.p.columns);
    const colH = fx.p.columnHeight;
    const angle = (fx.p.lightAngle * Math.PI) / 180;
    const rate = fx.p.lightSpeed;
    const soft = fx.look.edge > 0.2;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    // Unrecoloured, a leaf is green and its sun gold, as its meaning asks. Given colours (the whole play or the part) the
    // columns take the main colour, the loose cells the second and the sunlight the third, so every colour of a list
    // shows.
    const own = (part: string, role: Role, plain: Role): Role => (fx.recoloured(part) ? role : plain);
    const body = own('columns', 'primary', 'good');
    const cells = own('cells', 'secondary', 'good');
    const sun = own('rays', 'accent', 'gold');
    const wall = own('columns', 'accent', 'good');
    const spark = own('spores', 'accent', 'good');
    // How far the front of light leans: the angle's tangent, across the height of a column, in columns.
    const colW = WIDTH / n;
    const lean = (colH * Math.tan(angle)) / colW;
    const timeCurve = ramp(0, PERIOD);
    const shared = { n, width: WIDTH, rate, travel: TRAVEL, flash: fx.p.flash };

    const topY = GAP + colH;
    // The loose cells under the columns.
    fx.shape(spongyCells, {
      name: 'cells', pos: [0, -GAP - SPONGE / 2], size: [WIDTH / 2 + 0.35, SPONGE / 2 + 0.3], color: cells, color2: 'core', color3: sun === 'gold' ? 'gold' : 'accent', glow: 0,
      p: { ...shared, height: SPONGE, base: fx.p.glow * 0.8, time: timeCurve, cell: fx.p.cellSize },
      close: { size: keys([0, 1], [0.55, 1], [1, 0]) },
    });
    // The tall columns, with the light running down them in turn.
    fx.shape(palisadeCells, {
      name: 'columns', pos: [0, GAP + colH / 2], size: [WIDTH / 2 + 0.1, colH / 2 + 0.08], color: body, color2: 'core', color3: wall, glow: 0,
      p: { ...shared, height: colH, base: fx.p.glow, time: timeCurve, k: lean, fill: soft ? 0.82 : 0.78 },
      close: { size: keys([0, 1], [0.55, 1], [1, 0]) },
    });

    // Shafts of sunlight coming down onto the leaf at the light's angle, each arriving over its column just before the
    // light does. Painted in the sun's colour; a ray streaks down and then is gone, so a pass leaves nothing behind.
    const rays = Math.round(fx.p.rays);
    const reach = 1.1;
    for (let r = 0; r < rays; r += 1) {
      const x = rays === 1 ? 0 : -WIDTH / 2 + 0.3 + ((WIDTH - 0.6) * r) / (rays - 1);
      const col = Math.min(n - 1, Math.max(0, Math.floor((x + WIDTH / 2) / colW)));
      const start = Math.max(0, col / rate - 0.25) / PERIOD;
      const sweep = 0.5 / PERIOD;
      fx.ribbon({
        name: 'rays', path: (s) => [x - Math.tan(angle) * reach * (1 - s), topY + 0.04 + reach * (1 - s)],
        head: keys([0, 0], [start, 0], [start + sweep, 1], [1, 1]), tail: keys([0, 0], [start + 0.8 / PERIOD, 0], [start + 1.5 / PERIOD, 1], [1, 1]),
        width: soft ? 0.26 : Math.max(0.16, 0.1 * chunk), color: sun, alpha: soft ? 0.55 : 1, glow: soft ? 0.9 : 0, segments: 8,
        close: { size: keys([0, 1], [0.3, 0]), alpha: keys([0, 1], [0.3, 0]) },
      });
    }

    // Specks of light drifting up through the cells. They only drift: nothing here falls.
    fx.sprites({
      name: 'spores', sprite: 'mote', rate: 6 * fx.p.spores * fx.intensity, life: [0.6, 1],
      from: { shape: 'box', w: WIDTH * 0.9, h: SPONGE + colH, at: [0, GAP + (colH - SPONGE) / 2 - GAP / 2] }, dir: Math.PI / 2, spread: 2, speed: [0.05, 0.2], gravity: -0.1, drag: 0.5,
      size: [0.03, 0.06], sizeOver: pix ? keys([0, 0.5], [0.3, 1], [1, 0]) : keys([0, 0], [0.2, 1], [1, 0]), alphaOver: pix ? undefined : fade(0.2, 0.4),
      color: spark, glow: 1, wobble: { amp: 0.05, freq: 1 }, close: { size: keys([0, 1], [0.35, 0]) },
    });

    fx.light({ name: 'columns', color: body, intensity: (u) => 0.5 + 0.6 * fx.p.flash * Math.max(0, Math.sin(Math.PI * Math.min(1, u * PERIOD / 2.2))) * (u * PERIOD < 2.2 ? 1 : 0) + fx.p.glow, radius: 2.4 });
    fx.sound('sparkle', { volume: 0.2 });
    fx.sound('rise', { volume: 0.2 });
  },
});
