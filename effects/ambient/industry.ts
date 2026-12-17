import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Curve, Vec2 } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { meltSheet } from '../../shapes/ambient-melt.ts';

// Seconds the whole pour takes, from the ladle tipping to the last crust sliding into the mold.
const DUR = 3.4;
// Seconds before the stream leaves the lip, and seconds the metal takes to fall to the sand.
const START = 0.2;
const FALL = 0.22;
// Where the stream lands, and the height of the sand's surface.
const LAND_X = -0.5;
const GROUND = -0.8;
// How far the lip sits to the left of the landing point.
const LIP_BACK = 0.9;
// The sheet's quad: it starts this far (units) before the landing point and the metal leaves from this far into it.
const LEAD = 0.6;
// The sheet's layer ends here, a little before the effect does, with the sheet already thinned to nothing.
const SHEET_END = DUR - 0.3;
const HALF_Y = 1;

const clamp = (x: number, lo = 0, hi = 1): number => Math.max(lo, Math.min(hi, x));

export default defineEffect({
  id: 'ambient.industry',
  title: 'Molten pour',
  category: 'ambient',
  kind: 'liquid',
  objects: [],
  use: 'A foundry scene needs a pour: iron slides over a ladle lip, lands on sand and crawls toward a mold as it cools. Play it at the spot where the metal lands, with the ladle to its left and the mold to its right.',
  find: {
    en: ['molten metal', 'ladle pour', 'foundry', 'forge', 'molten iron', 'casting', 'lava pour', 'liquid metal', 'smelter'],
    zh: ['铁水', '浇铸', '熔炉', '铸造', '钢水', '熔融金属'],
  },
  events: ['water.splash'],
  timing: 'once',
  duration: DUR,
  // The stream stands 1.8 units over the sand and the sheet crawls 2.6 units to the right of the landing point.
  elemental: true,
  extent: 2.1,
  center: [0.4, 0.2],
  extentMax: 3.2,
  params: {
    pour: { default: 0.9, min: 0.4, max: 1.4, about: 'Seconds the ladle keeps pouring: a short spill or a long, steady stream.' },
    lip: { default: 0.28, min: 0.12, max: 0.55, about: 'Width of the stream where it leaves the lip, in units.' },
    cooling: { default: 1, min: 0.4, max: 2.5, about: 'How fast the metal cools from white heat to a dull crust: 0.4 stays glowing to the mold, 2.5 greys within a second of the pour.' },
    fan: { default: 1.2, min: 0.6, max: 1.6, about: 'Thickness of the sheet the metal makes on the sand: 0.6 a thin film, 1.6 a deep pool.' },
    crawl: { default: 2.6, min: 1.4, max: 4, about: 'How far the sheet crawls along the sand toward the mold, in units.' },
    height: { default: 1.8, min: 0.9, max: 2.5, about: 'Height of the ladle lip over the sand, in units: how far the stream falls.' },
    sparks: { default: 22, min: 0, max: 60, about: 'Sparks thrown up where the stream lands, per second of pouring; 0 for none.' },
    embers: { default: 8, min: 0, max: 30, about: 'Embers rising off the hot sheet per second; 0 for none.' },
    glare: { default: 1, min: 0, max: 1.6, about: 'How brightly the metal lights up the air and ground round it; 0 for no glow or light.' },
  },
  variants: {
    brass: {
      about: 'A pour of molten brass: a paler yellow-gold stream that cools slowly into a rich brown.',
      colors: ['#ffc83a', '#8a4a10', '#fff3b0', '#ffe27a'], params: { cooling: 0.6, lip: 0.35 },
    },
    lava: {
      about: 'A thick lava flow: a wide, deep sheet that creeps far and cools slowly under a heavy glare.',
      colors: ['#ff5a1a', '#7a1200', '#ffb23a', '#ffe9a0'], params: { fan: 1.5, lip: 0.5, crawl: 3.6, cooling: 0.5, pour: 1.4, sparks: 12 },
    },
    trickle: {
      about: 'A thin trickle from a low lip: a narrow stream, a flat film and only a few sparks.',
      params: { lip: 0.14, fan: 0.7, height: 1.1, pour: 0.6, sparks: 8, embers: 3, crawl: 2 },
    },
    cold: {
      about: 'Cold-blue plasma metal: a pale blue stream that quenches almost at once, with no embers.',
      colors: ['#4fb8ff', '#1a3a8a', '#d8f2ff', '#8ae0ff'], params: { cooling: 2.2, embers: 0 }, speed: 1.2,
    },
    flashPour: {
      about: 'A short white-hot pour that flares bright: a deep sheet, a burst of sparks and a hard glare that fades fast.',
      colors: ['#fff1c8', '#a8441a', '#ffffff', '#ffd27a'], params: { pour: 0.5, fan: 1.6, cooling: 1.8, sparks: 60, glare: 1.6, embers: 14 }, speed: 1.25,
    },
  },
  build(fx) {
    const k = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const pe = START + fx.p.pour;
    const land = START + FALL;
    const coolDur = 1.7 / fx.p.cooling;
    // How hot the metal is over the whole play: white hot while pouring, then cooling.
    const heat: Curve = (u) => {
      const t = u * DUR;
      return t <= pe ? 1 : clamp(1 - ((t - pe) / coolDur) ** 0.9);
    };
    const lip: Vec2 = [LAND_X - LIP_BACK, GROUND + fx.p.height];
    const touch: Vec2 = [LAND_X, GROUND];
    const C = fx.p.crawl;
    const quadW = (LEAD + C + 0.4) / 2;

    // ---- the sheet on the sand: it spreads from the landing point, and once the pour stops its back edge runs
    // after the front until the whole sheet has slid into the mold at the far end and nothing is left.
    const front: Curve = (u) => LEAD + C * ease.outCubic(clamp((u * DUR - land) / 1.9));
    const back: Curve = (u) => {
      const t = u * DUR;
      const from = pe + 0.15;
      const run = clamp((t - from) / (SHEET_END - 0.1 - from));
      return 0.15 + (LEAD + C + 0.1) * ease.in(run);
    };
    // Held at nothing until the metal lands, so the lens does not start as a line of ink.
    const sheetThick: Curve = (u) => 0.22 * fx.p.fan * ease.out(clamp((u * DUR - land) / 0.3)) * (1 - ease.in(clamp((u * DUR - (SHEET_END - 0.4)) / 0.3)));
    fx.shape(meltSheet, {
      name: 'sheet', at: land, dur: SHEET_END - land, pos: [LAND_X - LEAD + quadW, GROUND + 0.04], size: [quadW, HALF_Y],
      color: 'primary', color2: 'core', color3: 'secondary', glow: 0.5,
      p: {
        back: (u) => back((land + u * (SHEET_END - land)) / DUR), front: (u) => front((land + u * (SHEET_END - land)) / DUR), thick: (u) => sheetThick((land + u * (SHEET_END - land)) / DUR) * Math.sqrt(chunk),
        round: 0.35, source: LEAD, mound: (u) => 1.1 * (1 - clamp((land + u * (SHEET_END - land) - pe) / 0.6)), heat: (u) => heat((land + u * (SHEET_END - land)) / DUR),
      },
    });
    void pix;

    // ---- the stream: an arc from the lip to the sand, wide and white in the middle with an orange skin.
    const path = (s: number): Vec2 => [lip[0] + (touch[0] - lip[0]) * s, lip[1] - (lip[1] - touch[1]) * s * s];
    const ribbonHead: Curve = (u) => ease.in(clamp((u * DUR - START) / FALL));
    const ribbonTail: Curve = (u) => ease.in(clamp((u * DUR - pe) / FALL));
    const flow = (u: number): number => {
      const t = u * DUR;
      return clamp((t - START) / 0.12) * (1 - 0.5 * clamp((t - pe) / FALL));
    };
    fx.ribbon({
      name: 'stream', path: (s) => path(s), head: ribbonHead, tail: ribbonTail, width: (u) => fx.p.lip * 1.5 * flow(u) * Math.sqrt(chunk),
      taper: (s) => 1 - 0.4 * s, color: ['primary', 'accent', 'primary'], glow: 0.8,
    });
    fx.ribbon({
      name: 'stream', path: (s) => path(s), head: ribbonHead, tail: ribbonTail, width: (u) => fx.p.lip * 0.75 * flow(u) * Math.sqrt(chunk),
      taper: (s) => 1 - 0.4 * s, color: ['core', 'core', 'accent'], glow: 1,
    });

    // The metal at the lip: a hot bead that swells as it tips over and shrinks when the pour is done.
    fx.shape(disc, {
      name: 'stream', at: 0, pos: lip, size: keys([0, 0], [START / DUR, 0.1], [pe / DUR, 0.18 * (fx.p.lip / 0.28 + 1) / 2], [(pe + FALL) / DUR, 0]),
      color: 'core', color2: 'accent', glow: 0.9, p: { radius: 0.6, bloom: 0.3 },
    });

    // ---- where it lands: sparks thrown up while it pours, a pool of light and a light.
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: land, count: fx.p.sparks * fx.p.pour * k, emit: fx.p.pour, life: [0.3, 0.7],
      from: { shape: 'point', at: [touch[0], touch[1] + 0.05] }, dir: Math.PI / 2, spread: 1.3, speed: [1.5, 4.5], gravity: 9, drag: 0.4,
      size: [0.04, 0.08], aspect: [2, 4], rot: 'velocity', sizeOver: keys([0, 1], [0.7, 0.8], [1, 0]), color: ['core', 'primary', 'accent'], glow: 1,
    });
    fx.sprites({
      name: 'embers', sprite: 'mote', at: land + 0.2, dur: DUR - land - 1.5, rate: fx.p.embers * k, life: [0.6, 1.1],
      from: { shape: 'box', w: C * 0.8, h: 0.1, at: [touch[0] + C * 0.45, touch[1] + 0.1] }, dir: Math.PI / 2, spread: 0.8, speed: [0.2, 0.7], gravity: -0.5, drag: 0.3,
      size: [0.04, 0.07], sizeOver: keys([0, 0.3], [0.2, 1], [1, 0]), alphaOver: pix ? undefined : keys([0, 0], [0.15, 1], [1, 0]), wobble: { amp: 0.08, freq: 1.2 },
      color: ['accent', 'primary', 'core'], glow: 1,
    });
    const glare: Curve = (u) => fx.p.glare * (0.15 + 0.85 * heat(u)) * ease.out(clamp((u * DUR - land + 0.1) / 0.3)) * (1 - ease.in(clamp((u * DUR - (SHEET_END - 0.6)) / 0.6)));
    if (soft) {
      fx.shape(glow, {
        name: 'glare', pos: [touch[0] + C * 0.35, touch[1] + 0.35], size: [1.1 + C * 0.45, 1.1], color: 'primary', color2: 'core', glow: 1,
        alpha: (u) => 0.28 * glare(u), p: { power: 1.6 },
      });
    }
    fx.light({ name: 'glare', pos: [touch[0] + 0.4, touch[1] + 0.5], color: 'primary', intensity: (u) => 1.4 * glare(u), radius: 3 + C * 0.5 });

    fx.sound('whoosh', { at: START, volume: 0.5 });
    fx.sound('sparkle', { at: land, volume: 0.5 });
  },
});
