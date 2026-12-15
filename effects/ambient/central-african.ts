import { defineEffect, ease, keys, pulse } from '../../core/index.ts';
import { pileBlade, pileCloth } from '../../shapes/ambient-pile.ts';
import { glow } from '../../shapes/basic.ts';

const UP = Math.PI / 2;
/** One pass of the blade. 3 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon), so stepped themes loop exactly. */
const PERIOD = 3;
// Seconds the ending takes after stop(): the panel draws in over it.
const RELEASE = 0.5;
// Seconds the opening takes: the panel unrolls to full size, then the standing copy takes over on the same clock.
const GROW = 0.3;
// The panel's half-size inside its square quad, in the shapes' own units (see shapes/ambient-pile.ts).
const HX = 0.86;
const HY = 0.66;
// Half-size, in units, of the quad at size 1.
const QUAD = 1.5;

/** The panel's close, as a share of its standing size over the release (0 at the stop, 1 at the end): a small swell, then in. */
function closeIn(e: number): number {
  if (e < 0.12) return 1 + 0.04 * ease.out(e / 0.12);
  return 1.04 * (1 - ease.in(Math.min(1, (e - 0.12) / 0.88)));
}

export default defineEffect({
  id: 'ambient.central-african',
  title: 'Pile row shear',
  category: 'ambient',
  use: 'A craft or market scene with a woven pile cloth: a blade shears it row by row and each fresh cut glows. Play it on a panel, a stall banner or a loading card, and stop it when the scene ends.',
  find: {
    en: ['raffia cloth', 'pile cloth', 'shear', 'woven panel', 'kuba cloth', 'central african textile', 'weaving', 'fabric cut', 'embroidered cloth', 'loom'],
    zh: ['拉菲草布', '绒面织物', '剪绒', '织布', '中非纺织', '编织图案'],
  },
  events: ['ambient.dust'],
  source: 'central-african/pile-row-shear',
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: GROW,
  extent: QUAD,
  // Size 1.6, with the fibres it throws up.
  extentMax: 2.6,
  params: {
    rows: { default: 9, min: 4, max: 16, about: 'Rows of pile loops across the panel. Rounded to a whole number.' },
    bladeAngle: { default: 0.3, min: -0.7, max: 0.7, about: 'Tilt of the blade from level, in radians; negative tilts it the other way, 0 sweeps level.' },
    pileHeight: { default: 1, min: 0.3, max: 1.6, about: 'How tall the pile stands: shade and depth of the loops and of the ridges the blade lifts.' },
    loops: { default: 13, min: 6, max: 22, about: 'Loops along each row.' },
    size: { default: 1, min: 0.6, max: 1.6, about: 'Size of the panel, as a share of the usual size.' },
    pass: { default: 0.8, min: 0.45, max: 0.92, about: 'Share of each cycle the blade spends crossing the panel; the rest is the cloth settling. Lower is a faster blade.' },
    pooling: { default: 1, min: 0.2, max: 2, about: 'Strength of the light that pools in a fresh cut row.' },
    linger: { default: 1, min: 0.4, max: 2.2, about: 'How long that light stays in a cut row, as a share of the usual time.' },
    drift: { default: 1, min: -3, max: 3, about: 'Loops the pattern slides along each cycle; negative slides it the other way, 0 holds it still. Rounded to a whole number.' },
    bladeWidth: { default: 1, min: 0.5, max: 2.2, about: 'Thickness of the blade line, as a share of the usual width.' },
    fibres: { default: 10, min: 0, max: 30, about: 'Loose raffia fibres thrown up per second; 0 for none.' },
  },
  variants: {
    kuba: {
      about: 'Natural raffia: warm straw loops with dark brown shade and pale gold light.',
      colors: ['#c99a4b', '#5e3417', '#f0d27a', '#fff2c4'], params: { rows: 11, loops: 16, pileHeight: 1.2 },
    },
    deep: {
      about: 'Indigo cloth with a deep pile in a few fat rows and a slow, steeply tilted blade.',
      colors: ['#3d52c4', '#161c5e', '#8fb8ff', '#e6f0ff'], params: { rows: 6, loops: 9, pileHeight: 1.6, bladeAngle: -0.45, pass: 0.9, linger: 1.8 },
    },
    swift: {
      about: 'A quick blade over fine rows that throws a spray of fibres and leaves only a flash of light.',
      params: { rows: 14, loops: 20, pass: 0.5, linger: 0.5, fibres: 26, bladeWidth: 0.7 }, speed: 1.3,
    },
    mini: {
      about: 'A small swatch for a tag or icon: few big loops, no fibres.',
      params: { size: 0.65, rows: 5, loops: 8, bladeWidth: 1.6, fibres: 0 }, parts: { glow: { off: true } },
    },
    still: {
      about: 'A level blade over a cloth that does not slide, with no fibres and no light behind it.',
      params: { bladeAngle: 0, drift: 0, fibres: 0, pooling: 1.4 }, parts: { glow: { off: true }, light: { off: true } },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const s = fx.p.size;
    const quad = QUAD * s;
    const soft = fx.look.edge > 0.2;
    const rows = Math.round(fx.p.rows);
    const drift = Math.round(fx.p.drift);
    // Flat themes draw marks bigger, so the loops read there with fewer of them on a row.
    const loops = Math.max(4, Math.round(fx.p.loops / Math.sqrt(fx.look.chunk)));
    const sweep = fx.p.pass;
    const breathe = pulse(1);
    const panel = {
      hx: HX, hy: HY, rows, loops, angle: fx.p.bladeAngle, relief: fx.p.pileHeight, light: fx.p.pooling, fade: 7 / fx.p.linger, drift,
      sweep, period: PERIOD,
    };
    const blade = { hx: HX, hy: HY, angle: fx.p.bladeAngle, width: 0.1 * fx.p.bladeWidth * Math.sqrt(fx.look.chunk) / s, sweep, period: PERIOD };
    const shrinkOut = { size: keys([0, 1], [0.35, 0]) };

    // A soft pool of light behind the cloth, in themes that can draw light.
    if (soft) {
      fx.shape(glow, {
        name: 'glow', pos: [0, 0], size: quad * 1.25, color: 'accent', color2: 'primary', glow: 1,
        alpha: (u) => 0.18 + 0.1 * breathe(u), p: { power: 1.8 },
        close: { alpha: keys([0, 1], [0.5, 0]) },
      });
    }

    // The panel unrolls to full size, then the standing copy takes the same clock on.
    const clothColours = { color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.4 } as const;
    const bladeColours = { color: 'core', color2: 'accent', glow: 0.8 } as const;
    fx.shape(pileCloth, {
      name: 'cloth', loop: false, dur: GROW, size: (u) => quad * (0.3 + 0.7 * ease.outBack(u)), ...clothColours,
      alpha: (u) => (u < 1 ? 1 : 0), p: { ...panel, clock: 0 },
    });
    fx.shape(pileCloth, {
      name: 'cloth', at: GROW, size: quad, ...clothColours, p: { ...panel, clock: GROW }, close: { size: closeIn },
    });
    fx.shape(pileBlade, {
      name: 'blade', at: GROW, size: quad, ...bladeColours, p: { ...blade, clock: GROW },
      // The blade is gone at once as the panel starts to close, so it never crosses a panel that is drawing in.
      close: { size: closeIn, p: { width: keys([0, 1], [0.08, 0]) } },
    });

    // Loose fibres lifted off the cut and falling back. They may be blown about, so they are particles; the game's
    // gravity and wind move them.
    fx.sprites({
      name: 'fibres', at: GROW, sprite: 'mote', rate: fx.p.fibres * n, life: [0.5, 1],
      from: { shape: 'box', w: 2 * HX * quad, h: 2 * HY * quad }, dir: UP, spread: 1.4, speed: [0.4 * s, 1.3 * s], gravity: 1.2 * s, drag: 0.6,
      size: [0.05, 0.1], sizeOver: keys([0, 0.4], [0.2, 1], [1, 0.1]), color: ['accent', 'primary', 'core'], glow: 0.6, close: shrinkOut,
    });

    fx.light({ name: 'light', at: GROW, pos: [0, 0.3], color: 'accent', intensity: (u) => 0.45 + 0.25 * breathe(u), radius: 2.5 * s + 1 });

    fx.sound('sweep');
  },
});
