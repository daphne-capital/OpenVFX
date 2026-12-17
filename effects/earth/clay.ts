import { bump, defineEffect, ease, fade, fall, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { clayPrint } from '../../shapes/earth-clay.ts';

type Param = 'depth' | 'rebound' | 'ridges' | 'spread' | 'size' | 'crumbs' | 'dust' | 'lip';

const UP = Math.PI / 2;
const TOTAL = 1.8;

/**
 * A palm pressed into grey clay. The hollow shows at once and the clay swells back: the lip rises, wrinkles are
 * pushed up round the print one after another, and the whole print softens away. Crumbs and a puff of dust leave
 * the press. `calm` is the reduced-motion version: no crumbs, a slower softening.
 */
function press(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const R = fx.p.size;
  const S = 3 * R;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  // Art pixels are about 3 screen pixels: wrinkles must be two of them apart, or they run together into one band.
  const gap = fx.look.theme.pixel > 0 ? 2 : 1;
  const ridgeCount = Math.round(fx.p.ridges);
  // How long the clay takes to swell back: the rebound parameter makes it quicker, never past the effect's end.
  const slow = (t: number): number => Math.min(TOTAL - 0.02, t / fx.p.rebound);
  const hold = slow(1.5) * (calm ? 1 : 1);
  const depth = fx.p.depth;
  // A flat theme draws no see-through paint: the print there thins and shrinks instead of fading.
  const dent = Math.min(1, 0.55 + 0.35 * depth);

  // The hollow of the palm and fingers, with its raised lip. It swells shut from the edges, so it shrinks slightly
  // as it fades, in every theme.
  fx.shape(clayPrint, {
    name: 'print', dur: hold, space: 'ground', size: (u) => S * (1 - 0.1 * ease.out(u)), color: 'primary', color2: 'accent', color3: 'secondary',
    alpha: flat ? keys([0, 1], [0.8, 1], [1, 0]) : keys([0, dent], [0.45, dent * 0.8], [1, 0]),
    p: {
      dent: 1, lip: flat ? 1 : keys([0, 0.3], [0.3, 1], [0.8, 0.8], [1, 0]), ridge: 0, ridges: 0, spread: fx.p.spread * gap,
      lipw: 0.016 * fx.p.lip * chunk,
    },
  });

  // The wrinkles the clay pushes up round the print: they come one after another, spread out, then sink.
  if (ridgeCount > 0) {
    fx.shape(clayPrint, {
      name: 'ridges', at: slow(0.18), dur: slow(1.5) - slow(0.18) + 0.02, space: 'ground', size: S, color: 'secondary', color2: 'accent', color3: 'secondary',
      alpha: flat ? keys([0, 1], [0.7, 1], [1, 0]) : keys([0, 0], [0.2, 0.9], [0.7, 0.7], [1, 0]),
      p: {
        dent: 0, lip: 0, ridge: 1, ridges: ridgeCount, spread: (u) => fx.p.spread * gap * (0.6 + 0.6 * ease.outCubic(u)),
        ridgew: keys([0, 0.008 * chunk], [0.4, 0.014 * chunk], [1, 0.008 * chunk]),
      },
    });
  }

  // Crumbs of clay pushed out of the press and falling back.
  if (fx.p.crumbs >= 1 && !calm) {
    fx.sprites({
      name: 'crumbs', sprite: 'shard', count: fx.p.crumbs * n, emit: 0.04, life: [0.45, 0.8], from: { shape: 'disc', r: 0.5 * R, at: [0, 0] }, dir: UP, spread: 2.4,
      speed: [1.5 * depth, 4 * depth], gravity: 9, drag: 0.8, size: [0.07, 0.13], sizeOver: fall(0.3), rot: [0, TAU], spin: [-5, 5],
      alphaOver: flat ? undefined : fade(0.05, 0.3), color: ['primary', 'secondary', 'accent'], glow: 0.1,
    });
  }

  // A low puff of dry dust from the slab.
  if (fx.p.dust >= 1) {
    fx.sprites({
      name: 'dust', sprite: 'puff', count: fx.p.dust * n, emit: 0.06, life: [0.4, 0.7], from: { shape: 'ring', r: 0.55 * R }, speed: [0.6, 1.8], drag: 2.2,
      size: [0.12, 0.2], sizeOver: keys([0, 0.6], [0.4, 1.1], [1, 0]), rot: [0, TAU], alpha: 0.45, alphaOver: bump(0.25), color: ['accent', 'secondary', 'primary'], glow: 0.1,
    });
  }

  fx.feel(calm ? {} : { shake: 0.06 * depth });
  fx.sound('hit', { volume: 0.5, pitch: 0.6 });
}

export default defineEffect({
  id: 'earth.clay',
  title: 'Clay palm print',
  category: 'earth',
  kind: 'deform',
  objects: [],
  use: 'A hand or tool presses into soft clay, dough or mud and the print slowly swells back. Play it on the surface where the press lands.',
  find: {
    en: ['clay print', 'palm press', 'clay dent', 'plasticine', 'sculpting', 'handprint', 'soft clay rebound', 'dough press'],
    zh: ['黏土', '手印', '橡皮泥', '压痕', '雕塑'],
  },
  events: ['break.stone'],
  timing: 'once',
  duration: TOTAL,
  extent: 3.6,
  extentMax: 6.4,
  elemental: true,
  params: {
    depth: { default: 1, min: 0.4, max: 1.6, about: 'How hard the press lands: deeper makes a darker hollow, more thrown crumbs and a firmer thud.' },
    rebound: { default: 1, min: 0.6, max: 1.6, about: 'How fast the clay swells back: low is slow soft dough, high a springy rubber.' },
    ridges: { default: 4, min: 0, max: 6, about: 'Wrinkles pushed up round the print; 0 for none. Rounded to a whole number.' },
    spread: { default: 0.5, min: 0.25, max: 1, about: 'How far apart the wrinkles lie, as a share of the usual gap.' },
    size: { default: 1, min: 0.6, max: 1.8, about: 'Size of the hand, as a share of a character: 1 is about one unit wide.' },
    crumbs: { default: 10, min: 0, max: 24, about: 'Crumbs of clay thrown from the press; 0 for none.' },
    dust: { default: 8, min: 0, max: 16, about: 'Puffs of dry dust round the press; 0 for none.' },
    lip: { default: 1, min: 0.4, max: 2.2, about: 'Width of the raised lip round the hollow, as a share of the usual width.' },
  },
  variants: {
    mud: {
      about: 'A mud print: a dark brown hollow that fills back slowly, with big wet crumbs and no dust.',
      colors: ['#b5783a', '#8a5226', '#e0b070', '#f5d9a8'], params: { rebound: 0.6, depth: 1.5, crumbs: 18, lip: 1.6 }, parts: { dust: { off: true } },
    },
    wax: {
      about: 'A warm candle-wax press: pale yellow, few wrinkles and a quick springy rebound.',
      colors: ['#f0c24a', '#c78f1e', '#fff0a8', '#ffffff'], params: { rebound: 1.5, ridges: 2, crumbs: 0, depth: 0.6 },
    },
    deep: {
      about: 'A heavy, deep press with six wide wrinkles and a spray of crumbs.',
      params: { depth: 1.6, ridges: 6, spread: 0.9, crumbs: 24, size: 1.4 }, shake: 1.5,
    },
    petite: {
      about: 'A small pink plasticine press: a little print with close wrinkles.',
      colors: ['#ff4f98', '#b01e5c', '#ff9cc8', '#ffe0ef'], params: { size: 0.85, ridges: 3, spread: 0.4, crumbs: 6, dust: 3 },
    },
    glowStamp: {
      about: 'A terracotta clay stamp whose raised rim and tight rings glow warm gold briefly before fading.',
      colors: ['#d4733b', '#8c3f19', '#ffda47', '#fff8d1'], glow: 2.5,
      params: { depth: 1.3, rebound: 1.35, ridges: 2, spread: 0.35, size: 1.1, crumbs: 5, dust: 16, lip: 2 },
      parts: {
        print: { brightness: 1.2 },
        ridges: { blend: 'add', colors: ['#ffd84d', '#ff9914', '#fff5b8', '#ffffff'], speed: 1.7, brightness: 1.45 },
        dust: { blend: 'add', colors: ['#ffc845', '#ff8014', '#ffec8f', '#ffffff'], size: 2.3, speed: 1.35, brightness: 1.4 },
      },
    },
    dustyStamp: {
      about: 'A palm stamp leaves a deep impression in dry red clay as a puff of pale dust spreads from its rim.',
      colors: ['#bf5932', '#82371e', '#ee9b60', '#ffdfab'], glow: 0, density: 2,
      params: { depth: 1.5, rebound: 0.8, ridges: 1, spread: 0.35, size: 1.15, crumbs: 2, dust: 16, lip: 1.7 },
      parts: { dust: { colors: ['#c67740', '#e99c5a', '#ffc784', '#ffe9ca'], size: 3, speed: 0.55 } },
    },
    paleMudMark: {
      about: 'A thin handprint of pale mud fades on the rock without disturbing the surface.',
      colors: ['#d9c39c', '#eddab7', '#e7d4b0', '#f8ecd3'], glow: 0, shake: 0, speed: 0.65,
      params: { depth: 1.15, rebound: 0.75, ridges: 0, size: 1.5, crumbs: 18, dust: 0, lip: 1.7 },
      parts: { crumbs: { size: 1.8, speed: 0.5 } },
    },
    shadedStamp: {
      about: 'A dark shadow gathers along the inside edge of a palm stamp in red clay as the lip rises.',
      colors: ['#a04b29', '#723218', '#ec995b', '#ffdab2'], glow: 0, shake: 0, speed: 0.75,
      params: { depth: 1.45, rebound: 0.8, ridges: 6, spread: 0.25, size: 1.65, crumbs: 0, dust: 0, lip: 2 },
      parts: { ridges: { size: 0.51, speed: 1.15, colors: ['#6c321e', '#592819', '#763b24', '#924626'] } },
    },
    flourHandprint: {
      about: 'A pale flour handprint slowly fades as a puff of powder drifts away from the palm.',
      colors: ['#fffbed', '#e2d7c1', '#fffef8', '#ffffff'], glow: 0, shake: 0, speed: 0.8, density: 2,
      params: { depth: 1.15, rebound: 0.85, ridges: 0, size: 1.45, crumbs: 0, dust: 16, lip: 1.5 },
      parts: { dust: { size: 3, speed: 0.6, brightness: 1.35 } },
    },
  },
  build(fx) {
    press(fx, false);
  },
  reduced(fx) {
    press(fx, true);
  },
});
