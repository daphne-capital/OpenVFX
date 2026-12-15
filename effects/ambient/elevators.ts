import { defineEffect, ease, fade, keys, pulse } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { DIAL_QUAD, dialChevrons, dialDigits, dialFrame } from '../../shapes/ambient-dial.ts';

const UP = Math.PI / 2;
/** One period. 2 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon); the numerals count on T, so they never repeat a seam. */
const PERIOD = 2;
// Seconds the ending takes after stop().
const RELEASE = 0.5;
// Seconds the dial takes to open. The looping layers begin there, counting on from where the opening left off.
const GROW = 0.3;

export default defineEffect({
  id: 'ambient.elevators',
  title: 'Elevator floor dial',
  category: 'ambient',
  use: 'A lift is climbing and its floor dial counts up: play it on the lift wall or a HUD panel while the car moves, and stop it when the doors open.',
  find: {
    en: ['elevator dial', 'floor counter', 'lift display', 'seven segment', 'count up', 'floor indicator', 'digital counter', 'level counter', 'rolling numbers'],
    zh: ['电梯楼层', '楼层显示', '七段数码管', '数字滚动', '计数器', '电梯指示灯'],
  },
  events: ['objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: GROW,
  // The dial is 2.3 x 1.3 dial heights half-size; at the default height of 0.8 that is 1.72 units wide.
  extent: 1.9,
  // At the greatest height (1.5) the quad is 3.45 units half-wide; the rising lights add a little above it.
  extentMax: 3.7,
  params: {
    digitHeight: { default: 0.8, min: 0.5, max: 1.5, about: 'Height of the numerals, in units: the whole dial grows with it.' },
    countSpeed: { default: 1.5, min: 0.5, max: 4, about: 'Floors the dial climbs every second.' },
    glowDecay: { default: 3, min: 1, max: 10, about: 'How fast the extra light of a new numeral settles: 1 lingers for a second, 10 is a quick flash.' },
    weight: { default: 1, min: 0.6, max: 1.4, about: 'Thickness of the segments: 0.6 thin and fine, 1.4 fat and bold.' },
    slant: { default: 0.1, min: -0.3, max: 0.3, about: 'How far the numerals lean to the right; negative leans them left, 0 stands them upright.' },
    startFloor: { default: 1, min: 0, max: 98, about: 'Floor the dial starts from. Rounded to a whole number; it counts on to 99 and wraps to 0.' },
    rollShare: { default: 0.45, min: 0.2, max: 0.9, about: 'Share of each floor spent rolling to the next numeral: 0.2 a quick flick, 0.9 a slow continuous roll.' },
    chevrons: { default: 3, min: 0, max: 5, about: 'Up chevrons lit in turn at each side of the numerals; 0 for none. Rounded to a whole number.' },
    sparks: { default: 2, min: 0, max: 6, about: 'Motes of light shed above the dial on each floor; 0 for none.' },
    bezel: { default: 1, min: 0.5, max: 2, about: 'Width of the frame round the numerals, as a share of the usual width.' },
  },
  variants: {
    express: {
      about: 'A fast express car: the dial races up with long rolls, a full column of chevrons and many sparks.',
      params: { countSpeed: 3.6, rollShare: 0.8, chevrons: 5, sparks: 5, glowDecay: 8 },
    },
    amber: {
      about: 'An old amber lift indicator: heavy upright numerals that glow and linger, a thick frame and no chevrons.',
      colors: ['#ffb02e', '#ff6a1a', '#ffe08a'],
      params: { weight: 1.35, slant: 0, glowDecay: 1.2, bezel: 1.7, chevrons: 0, countSpeed: 0.8 },
    },
    grand: {
      about: 'A slow, large lobby dial in icy blue: tall numerals, a broad frame and gentle sparks.',
      colors: ['#58e0ff', '#3b6bff', '#d8f8ff'],
      params: { digitHeight: 1.3, countSpeed: 0.7, rollShare: 0.7, bezel: 1.6, sparks: 4, glowDecay: 1.5 },
    },
    plain: {
      about: 'Just the numerals: the frame, chevrons and sparks are switched off, for a dial drawn over your own panel.',
      parts: { frame: { off: true }, chevrons: { off: true }, sparks: { off: true } }, params: { weight: 1.2 },
    },
    panic: {
      about: 'A red, jittery fault dial: thin leaning numerals that flare and die in a flash and a quick, short roll.',
      colors: ['#ff3b30', '#ff9f1a', '#ffd6c2'],
      params: { weight: 0.7, slant: -0.25, glowDecay: 10, rollShare: 0.25, countSpeed: 2.6, sparks: 5 },
    },
  },
  build(fx) {
    const h = fx.p.digitHeight;
    const n = fx.intensity;
    const speed = fx.p.countSpeed;
    const start = Math.round(fx.p.startFloor);
    const count = Math.round(fx.p.chevrons);
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    // Hard-edged themes draw marks bigger; the segments follow so a numeral stays a numeral at art-pixel size.
    const weight = fx.p.weight * (flat ? Math.min(1.4, 1.0 + 0.25 * fx.look.chunk) : 1 + 0.4 * fx.look.edge);
    const bezel = 0.07 * fx.p.bezel * (flat ? 1.2 : 1);

    // The dial opens with a quick pop, solid, and its looping layers carry on from the same moment: the clock of the
    // loop starts GROW later, so its numerals start GROW later too (count speed times GROW floors on).
    const size = (open: boolean): readonly [(u: number) => number, (u: number) => number] => {
      const k = open ? (u: number): number => 0.35 + 0.65 * ease.outBack(u) : (): number => 1;
      return [(u) => DIAL_QUAD.w * h * k(u), (u) => DIAL_QUAD.h * h * k(u)];
    };
    // The ending: it draws in to nothing, solid, and is gone once under a third of its size.
    const closeIn = (e: number): number => {
      const k = e < 0.12 ? 1 + 0.05 * ease.out(e / 0.12) : 1.05 * (1 - ease.in(Math.min(1, (e - 0.12) / 0.8)));
      return flat && k < 0.3 ? 0 : k;
    };
    const solidNow = (open: boolean) => (open ? { alpha: (u: number): number => (u < 1 ? 1 : 0) } : {});

    const dial = (open: boolean): void => {
      const timing = open ? { loop: false, dur: GROW } : { at: GROW };
      const shut = open ? {} : { close: { size: closeIn } };
      if (soft) {
        fx.shape(glow, {
          name: 'glow', ...timing, size: [DIAL_QUAD.w * h * 1.05, DIAL_QUAD.h * h * 1.25], color: 'secondary', color2: 'primary', glow: 1,
          alpha: open ? keys([0, 0], [1, 0.2]) : 0.2, p: { power: 1.4 }, ...shut,
        });
      }
      fx.shape(dialFrame, {
        name: 'frame', ...timing, size: size(open), color: 'secondary', color2: 'accent', color3: 'accent', glow: 0.7,
        p: { width: bezel, round: 0.32 }, ...solidNow(open), ...shut,
      });
      if (count > 0) {
        fx.shape(dialChevrons, {
          name: 'chevrons', ...timing, size: size(open), color: 'accent', color2: 'core', color3: 'secondary', glow: 0.8,
          p: { count, rate: 0.35 + 0.35 * speed, weight: Math.max(1, 0.8 * (flat ? fx.look.chunk : 1)) }, ...solidNow(open), ...shut,
        });
      }
      fx.shape(dialDigits, {
        name: 'digits', ...timing, size: size(open), color: 'primary', color2: 'core', color3: 'secondary', glow: 1,
        p: {
          start: start + (open ? 0 : GROW * speed), speed, roll: fx.p.rollShare, decay: fx.p.glowDecay, weight, slant: fx.p.slant,
        },
        ...solidNow(open), ...shut,
      });
    };
    dial(true);
    dial(false);

    // Motes of light shed above the numerals, one stream that keeps pace with the floors. They rise on buoyancy (a
    // negative gravity, which a game's gravity scales) and leave by shrinking in flat themes.
    const ownFade = pix ? undefined : fade(0.1, 0.45);
    fx.sprites({
      name: 'sparks', sprite: 'mote', at: GROW, rate: speed * fx.p.sparks * n * (flat ? 0.6 : 1), life: [0.5, 1],
      from: { shape: 'box', w: 1.9 * h, h: 0.9 * h, at: [0, 0.1 * h] }, dir: UP, spread: 0.6, speed: [0.3 * h, 0.8 * h], gravity: -0.7, drag: 0.4,
      size: [0.06, 0.1], sizeOver: flat ? keys([0, 0.5], [0.2, 1], [0.7, 0.8], [1, 0]) : keys([0, 0.5], [0.2, 1], [1, 0.2]),
      alphaOver: ownFade, color: ['core', 'primary', 'accent'], glow: 1, close: { size: keys([0, 1], [0.35, 0]) },
    });
    fx.light({ name: 'light', at: GROW, pos: [0, 0], color: 'primary', intensity: (u) => 0.55 + 0.3 * pulse(1)(u), radius: 2.5 * h + 1 });

    fx.sound('rise', { volume: 0.5 });
    // A soft chime as the dial settles and the car arrives.
    fx.sound('pop', { when: 'stop', volume: 0.5 });
  },
});
