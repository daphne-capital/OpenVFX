import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { lavaPlates, lavaSeam } from '../../shapes/ambient-infernal.ts';

/** One pass of the current, in seconds: 4 s is a whole number of drawings in toon (15 a second) and pixel (12 a second). */
const PERIOD = 4;
const RELEASE = 0.9;
/** Half the seam's length in units at the default length. */
const HALF = 3.4;
/** Half the height of a plate's quad, in units. The plate's near edge sits 0.8 of that from the quad's centre. */
const PLATE = 0.75;

export default defineEffect({
  id: 'ambient.infernal',
  title: 'Lava seam',
  category: 'ambient',
  use: 'A hellish floor: play it across the ground of an infernal level and a river of lava glows between plates of black crust that lift and cool as the current passes; stop it to let the river cool and the crust close.',
  find: {
    en: ['lava river', 'lava seam', 'hellfire ground', 'infernal floor', 'molten crack', 'lava crust', 'volcanic ground', 'magma plates', 'hell'],
    zh: ['熔岩河', '岩浆裂缝', '地狱', '地狱火', '熔岩地面', '火山'],
  },
  events: ['fire.burn'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.6,
  extent: 3.7,
  center: [0, 0.2],
  extentMax: 5.6,
  params: {
    flowSpeed: { default: 1, min: 1, max: 3, about: 'How many times the current passes along the seam in each slide, so how fast the plates lift in turn. Rounded to a whole number.' },
    crustCover: { default: 0.6, min: 0.15, max: 1, about: 'How much of the river the crust hides: 0.15 a wide open river, 1 plates nearly closed over it.' },
    plates: { default: 5, min: 3, max: 7, about: 'Plates of crust along each side of the seam. Rounded to a whole number.' },
    lift: { default: 1, min: 0.4, max: 2, about: 'How far each plate\'s edge lifts as the current passes, and so how much of its hot underside shows.' },
    ridgeHeat: { default: 0.8, min: 0.2, max: 1.4, about: 'How hot the ridge along a plate\'s edge glows as it cools, and how long it takes to go dark.' },
    riverWidth: { default: 0.36, min: 0.18, max: 0.5, about: 'Width of the lava river, in units.' },
    bend: { default: 1, min: 0, max: 2.2, about: 'How much the seam winds; 0 leaves it straight.' },
    span: { default: 1, min: 0.6, max: 1.4, about: 'Length of the seam, as a share of the usual.' },
    embers: { default: 12, min: 0, max: 30, about: 'Embers rising off the lava each second; 0 for none.' },
  },
  variants: {
    cooled: {
      about: 'A cooled seam: plates nearly closed over a thin, dim river with only a few embers.',
      params: { crustCover: 1, riverWidth: 0.2, ridgeHeat: 0.3, embers: 3, lift: 0.5 }, parts: { glow: { opacity: 0.5 } },
    },
    spill: {
      about: 'A wide, fast river: the crust pulled far apart, lifting hard as the current rushes by.',
      params: { crustCover: 0.15, riverWidth: 0.5, flowSpeed: 3, lift: 1.8, embers: 26 },
    },
    toxic: {
      about: 'A poisoned seam: green, slow, with a thick crust and few embers.',
      colors: ['#7dff3a', '#1b4d1a', '#d4ff4a', '#f4ffd0'], params: { crustCover: 0.85, embers: 6, ridgeHeat: 1.2 },
    },
    frozen: {
      about: 'A glacier crack: pale blue ice plates over a cold glowing seam, with no embers.',
      colors: ['#7fd8ff', '#2a5a9c', '#c8f2ff', '#ffffff'], params: { embers: 0, ridgeHeat: 1.2, lift: 0.7 }, parts: { embers: { off: true } },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const { crustCover: cover, ridgeHeat: heat0, riverWidth: width, bend, span, lift: lift0 } = fx.p;
    const passes = Math.round(fx.p.flowSpeed);
    const count = Math.round(fx.p.plates);
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const reach = HALF * span;
    // Plates: black crust, or a game's own colours for it when recoloured.
    const crust: Role = fx.recoloured('plates') ? 'secondary' : 'dark';
    const gap = 0.12 + (1 - cover) * 0.6 + 0.5 * width;

    // The glow the lava throws on the ground round it.
    if (soft) {
      fx.shape(glow, {
        name: 'glow', pos: [0, 0], size: [reach * 1.15, 1.7], color: 'gold', color2: 'accent', glow: 1,
        alpha: (u) => 0.22 + 0.06 * Math.sin(u * 6.2832), p: { power: 1.6 },
      });
    }

    // The river itself.
    fx.shape(lavaSeam, {
      name: 'river', pos: [0, 0], size: [reach, 1], color: 'gold', color2: 'core', color3: 'accent', glow: 0.9,
      p: { amp: () => 0.1 * bend, width: () => width, waves: () => 2, flow: () => passes, bloom: () => 1 },
      close: { size: keys([0, 1], [0.7, 1], [1, 0]), p: { width: keys([0, 1], [0.7, 0.3]) } },
    });

    // Plates along both sides, one row each. Every plate lifts on its seam edge when the current reaches it, cools into
    // a glowing ridge and drops back; the lower row is a little behind the upper.
    for (const side of [1, -1] as const) {
      fx.shape(lavaPlates, {
        name: 'plates', pos: [0, side * (gap + 0.8 * PLATE)], size: [reach * 1.08, PLATE * 1.08], color: crust, color2: 'core', color3: 'accent',
        p: {
          side: () => side, count: () => count, flow: () => passes, late: () => (side < 0 ? 0.35 : 0), lift: () => lift0,
          heat: () => heat0 * (flat ? 0.9 : 1), rough: () => 0.6,
        },
        close: { size: keys([0, 1], [0.8, 1], [1, 0]) },
      });
    }

    // Embers lifting off the river.
    fx.sprites({
      name: 'embers', sprite: 'mote', rate: fx.p.embers * n, life: [1, 2],
      from: { shape: 'line', from: [-reach, 0], to: [reach, 0] }, dir: Math.PI / 2, spread: 0.7, speed: [0.2, 0.7], gravity: -0.7, drag: 0.2,
      size: [0.04, 0.08], sizeOver: keys([0, 1], [0.6, 0.9], [1, 0]), alphaOver: fade(0.05, 0.4), color: ['core', 'gold', 'accent'], glow: 1,
      wobble: { amp: 0.08, freq: 1 }, close: { size: keys([0, 1], [0.4, 0]) },
    });

    fx.light({ name: 'light', pos: [0, 0.3], color: 'gold', intensity: (u) => 0.8 + 0.15 * Math.sin(u * 6.2832), radius: 5 });
    fx.sound('charge', { loop: true, volume: 0.25 });
  },
});
