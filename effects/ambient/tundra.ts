import { clamp01, defineEffect, ease, fall, keys } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { frostCracks } from '../../shapes/ambient-tundra.ts';

const UP = Math.PI / 2;
const DURATION = 2.6;
// When the seams start to run, and how long after them the rime starts to follow.
const START = 0.1;
const RIME_LAG = 0.3;
// The quad is this much wider than the patch, so the glow of the front is never cut off by its edge.
const ROOM = 1.15;

export default defineEffect({
  id: 'ambient.tundra',
  title: 'Frost cracks',
  category: 'ambient',
  kind: 'creep',
  objects: [],
  use: 'The first hard frost reaches bare ground and splits it into frozen polygons. Play it with the origin at the middle of the patch of ground that freezes.',
  find: {
    en: ['frost cracks', 'frozen ground', 'tundra', 'permafrost', 'ice cracks', 'rime', 'freeze', 'winter', 'polygon cracks'],
    zh: ['冻土', '霜裂', '冰裂', '苔原', '结霜', '冻结'],
  },
  events: ['level.start', 'checkpoint', 'break.stone'],
  source: 'tundra/polygon-cracks-spread',
  timing: 'once',
  duration: DURATION,
  extent: 2.9,
  // At radius 3.5 the patch is 3.5 units from the origin and the glints and chips fly a little past it.
  extentMax: 4.4,
  params: {
    radius: { default: 2.2, min: 1.2, max: 3.5, about: 'Radius of the patch of ground that freezes, in units.' },
    crackSpacing: { default: 0.8, min: 0.45, max: 1.4, about: 'Size of one frozen block in units: small is a fine mosaic, large a few big slabs.' },
    crackSpeed: { default: 1, min: 0.5, max: 2, about: 'How fast the seams race out from the middle; 2 is twice as fast.' },
    soilTone: { default: 0.5, min: 0, max: 1, about: 'How much each block of soil differs in tone from the next; 0 for one even tone.' },
    rimeGlow: { default: 1, min: 0.4, max: 2, about: 'Width of the bright rime line along every seam.' },
    crackWidth: { default: 1, min: 0.5, max: 2, about: 'Width of the dark seams.' },
    glints: { default: 18, min: 0, max: 40, about: 'How many specks of rime glitter on the frozen ground; 0 for none.' },
    chill: { default: 5, min: 0, max: 18, about: 'How many wisps of cold mist rise off the ground; 0 for none.' },
  },
  variants: {
    permafrost: {
      about: 'A dark, hard permafrost: small blocks of black soil with thin white rime, racing out fast.',
      colors: ['#cfe8ff', '#1d2430', '#ffffff', '#e8f6ff'], params: { crackSpacing: 0.5, crackSpeed: 1.6, soilTone: 0.9, rimeGlow: 0.7 },
    },
    glacier: {
      about: 'A slow glacier crack: large blue slabs, broad seams and thick pale rime.',
      colors: ['#7fd4ff', '#1f5f9a', '#d8f4ff', '#ffffff'], params: { crackSpacing: 1.35, crackSpeed: 0.6, crackWidth: 1.7, rimeGlow: 1.8, chill: 14 },
    },
    drought: {
      about: 'Parched ground cracking in the heat: warm brown blocks, wide dark seams and no frost mist.',
      colors: ['#e0b070', '#7a4a22', '#ffe0a0', '#fff2d0'], params: { crackSpacing: 0.7, crackWidth: 1.6, soilTone: 1, glints: 0, chill: 0 },
    },
    tiny: {
      about: 'A small patch of frost on a rock or a window sill, quick and fine.',
      params: { radius: 1.2, crackSpacing: 0.45, crackSpeed: 1.5, glints: 8, chill: 3 }, speed: 1.2,
    },
    thinIce: {
      about: 'Fine fractures spread through thin blue ice and catch the light in brief glints.',
      colors: ['#9be7fa', '#235174', '#d0fcff', '#ffffff'],
      params: { radius: 1.8, crackSpacing: 1.4, crackSpeed: 0.93, crackWidth: 0.8, rimeGlow: 0.65, soilTone: 0.1, glints: 38, chill: 0 },
      parts: { front: { off: true }, chips: { off: true }, glints: { size: 2.5 } },
    },
    dockRime: {
      about: 'A thin crust of salt-white ice spreads over the dock boards and glints along fine seams.',
      colors: ['#83cbe7', '#b3dbec', '#e4fbff', '#ffffff'],
      params: { radius: 1.45, crackSpacing: 0.48, crackSpeed: 0.8, soilTone: 0.28, crackWidth: 0.5, rimeGlow: 0.78, glints: 26, chill: 0 },
      parts: { front: { off: true }, chips: { off: true }, light: { off: true }, glints: { size: 2.2 } },
    },
    iceThaw: {
      about: 'A warm sunlit thaw ring expands across pale ice, melting it into glistening water with rising vapor.',
      colors: ['#8ee4ff', '#275f73', '#ffd88a', '#fff6dc'],
      params: { radius: 2.4, crackSpacing: 1.4, crackSpeed: 0.6, soilTone: 0, rimeGlow: 0.4, crackWidth: 0.5, glints: 28, chill: 14 },
      parts: {
        chips: { off: true },
        cracks: { colors: ['#9ce8ff', '#275d70', '#86d9f0', '#dff8ff'] },
        front: { colors: ['#ffe29e', '#7ad8f5', '#ffc45c', '#fff6dc'], size: 1.03 },
        glints: { size: 1.8, speed: 1.25 },
        mist: { size: 1.45, speed: 1.8 },
      },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const R = fx.p.radius;
    const T = 0.9 / fx.p.crackSpeed;
    const flat = fx.look.solid > 0;
    const soft = fx.look.edge > 0.2;
    const chunk = fx.look.chunk;
    const q = R * ROOM;
    const frontOf = (t: number, lag: number): number => 1.05 * ease.out(clamp01((t - START - lag) / T));

    // The ground: a patch of frozen soil cut by seams that race out from the middle and meet at right angles, each
    // block then edged with rime. Flat themes have no see-through paint, so there the soil is solid.
    fx.shape(frostCracks, {
      name: 'cracks', space: 'ground', size: q, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.3,
      alpha: keys([0, 1], [0.82, 1], [1, 0]),
      p: {
        front: (u) => (frontOf(u * DURATION, 0) * R) / q,
        rime: (u) => (frontOf(u * DURATION, RIME_LAG) * R) / q,
        cells: (2 * q) / fx.p.crackSpacing,
        width: (0.03 * fx.p.crackWidth * Math.sqrt(chunk)) / q,
        rimew: (0.04 * fx.p.rimeGlow * Math.sqrt(chunk)) / q,
        tone: fx.p.soilTone,
        patch: flat ? 1 : 0.42,
      },
    });

    // The frost front: a thin bright ring on the ground that runs ahead of the seams.
    if (flat) {
      fx.shape(solidRing, {
        name: 'front', space: 'ground', dur: T + 0.2, at: START, size: q, color: 'core', color2: 'accent', glow: 0,
        p: { radius: (u) => (1.05 * ease.out(clamp01(u * (T + 0.2) / T)) * R) / q, width: (u) => 0.07 * chunk * (1 - ease.in(u)) },
      });
    } else {
      fx.shape(ring, {
        name: 'front', space: 'ground', dur: T + 0.2, at: START, size: q, color: 'core', color2: 'accent', alpha: fall(0.5, ease.out), glow: 0.9,
        p: { radius: (u) => (1.05 * ease.out(clamp01(u * (T + 0.2) / T)) * R) / q, width: (u) => 0.06 * (1 - 0.6 * u) },
      });
    }

    // Chips of ice thrown up where the ground first splits, and a faint flash at the middle.
    fx.sprites({
      name: 'chips', sprite: 'shard', at: START, count: 10 * n, emit: 0.15, life: [0.35, 0.65], from: { shape: 'disc', r: 0.2 * R },
      dir: UP, spread: 2.6, speed: [1.5, 4], gravity: 9, drag: 1, size: [0.05, 0.1], sizeOver: keys([0, 1], [0.7, 1], [1, 0]), rot: [0, 6.28], spin: [-6, 6],
      color: ['core', 'accent', 'primary'], glow: 0.7,
    });
    if (soft) {
      fx.shape(glow, {
        name: 'front', space: 'ground', at: START, dur: 0.5, size: 0.9 * R, color: 'accent', color2: 'core', alpha: keys([0, 0], [0.2, 0.5], [1, 0]), glow: 1, p: { power: 1.8 },
      });
    }

    // Rime specks glittering over the frozen blocks, and wisps of cold mist rising off them. Both start once the
    // front has gone by, so they follow it out.
    fx.sprites({
      name: 'glints', sprite: 'flare', at: START + 0.35, count: fx.p.glints * n, emit: T * 1.2, life: [0.3, 0.55], from: { shape: 'disc', r: R * 0.95 }, speed: 0,
      size: [0.08, 0.15], sizeOver: keys([0, 0], [0.4, 1], [1, 0]), color: ['core', 'accent'], glow: 1,
    });
    fx.sprites({
      name: 'mist', sprite: 'puff', at: START + 0.3, count: fx.p.chill * n, emit: T * 1.1, life: [0.9, 1.4], from: { shape: 'disc', r: R * 0.9 }, dir: UP, spread: 0.5,
      speed: [0.2, 0.5], gravity: -0.3, drag: 0.4, size: [0.2, 0.32], sizeOver: keys([0, 0.5], [0.3, 1], [1, 0]), alphaOver: flat ? undefined : keys([0, 0], [0.25, 0.4], [1, 0]),
      rot: [0, 6.28], color: ['primary', 'accent'], glow: 0.1,
    });

    fx.light({ name: 'light', at: START, dur: 1.8, pos: [0, 0.3], color: 'accent', intensity: keys([0, 0], [0.3, 0.6], [1, 0]), radius: 2.5 * R });
    fx.sound('hit', { at: START, volume: 0.5, pitch: 0.7 });
    fx.sound('sparkle', { at: START + RIME_LAG + 0.2, volume: 0.5 });
  },
});
