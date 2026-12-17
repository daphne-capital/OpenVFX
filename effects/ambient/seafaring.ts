import { defineEffect, ease, fade, fall, keys, TAU } from '../../core/index.ts';
import type { Curve, Fx } from '../../core/index.ts';
import { sailBattens, sailCloth, sailYard } from '../../shapes/ambient-sail.ts';

type Params =
  | 'width' | 'height' | 'depth' | 'rise' | 'fillDelay' | 'battens' | 'seams' | 'slack' | 'breath' | 'streaks'
  | 'gustSpeed' | 'spray' | 'band';

/** One gust a period: 3 s is a whole number of drawings at 12 and 15 a second, so the stepped themes loop exactly. */
const PERIOD = 3;
const RELEASE = 0.85;
// Fraction of the sail's quad the cloth fills: the rest is room for its ink outline and glow.
const FILL = 0.78;
// Seconds the sail takes to drop from its yard.
const DROP = 0.45;
// Seconds the belly takes to fill, and then to ease off, once the gust reaches it.
const FILLING = 0.7;

/** Both versions share one builder; `calm` is the reduced-motion one: a light breeze, a steady belly, one streak. */
function make(fx: Fx<Params>, calm: boolean): void {
  const hw = fx.p.width / 2;
  const hh = fx.p.height / 2;
  const quad = Math.max(hw, hh) / FILL;
  const unit = 1 / quad;
  const depth = fx.p.depth;
  const delay = fx.p.fillDelay;
  const speed = fx.p.gustSpeed;
  const k = Math.sqrt(fx.intensity);
  // How far the belly eases off between gusts, as a share of its full depth.
  const dip = calm ? 0.1 : Math.min(0.9, 0.55 * fx.p.breath);
  // Seconds a gust takes to cross the sail, and how long the first one (the opening) lasts in all.
  const cross = 1.2 / speed;
  const open = Math.max(delay + DROP + FILLING + 0.3, 1.3 * cross + 0.4);
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const streaks = calm ? 1 : Math.round(fx.p.streaks);
  const lift = 0.4 + 0.25 * hw;
  const apexY = hh + 0.06 + lift;
  // Wind-borne marks fly further across a wider sail, and a quicker gust shortens their lives, not their reach.
  const reach = (2 * hw + 1.9) / 4.1;

  // The belly's fill, 0 (limp) to 1 (full), over the gust that opens the play and over each gust after it.
  // The opening fills past full, then settles to where every later breath starts.
  const filling = (u: number): number => {
    const t = u * open;
    if (t <= delay) return 0;
    if (t < delay + FILLING) return 1.12 * ease.outCubic((t - delay) / FILLING);
    const e = Math.min(1, (t - delay - FILLING) / Math.max(0.1, open - delay - FILLING));
    return 1.12 + (1 - dip - 1.12) * ease.inOut(e);
  };
  const breathe = (u: number): number => {
    const t = u * PERIOD;
    if (t <= delay) return 0;
    if (t < delay + FILLING) return ease.outCubic((t - delay) / FILLING);
    return 1 - ease.inOut(Math.min(1, (t - delay - FILLING) / (PERIOD - delay - FILLING)));
  };
  const held = (u: number): number => 1 - dip + dip * breathe(u);
  // Where the band of gust light is across the sail (-1 left edge to 1 right edge), over a layer `span` seconds long.
  const band = (span: number): Curve => (u) => {
    const t = u * span;
    return t < cross ? -1.5 + 3.1 * (t / cross) : -3;
  };
  const dropped: Curve = (u) => 0.03 + 0.97 * ease.outCubic(Math.min(1, (u * open) / DROP));

  const sails = (name: 'cloth' | 'battens', spec: { loop: boolean; at?: number; dur?: number }, whole: boolean): void => {
    const fillOf = whole ? (u: number): number => Math.max(0.05, filling(u)) : held;
    const frame = {
      sw: hw / quad, sh: hh / quad, unit,
      open: whole ? dropped : 1,
      depth: (u: number): number => depth * fillOf(u),
      belly: (u: number): number => 0.28 + fx.p.rise * Math.min(1, fillOf(u)),
    };
    // The last instant of the opening is where the standing sail starts: step aside there rather than draw it twice.
    const alpha = whole ? (u: number): number => (u < 1 ? 1 : 0) : undefined;
    // On the release it deflates and furls up to its yard.
    const closing = {
      size: keys([0, 1], [0.85, 1], [0.92, 0]),
      p: {
        open: (e: number): number => (e < 0.1 ? 1 : 1 - ease.inOut(Math.min(1, (e - 0.1) / 0.75))),
        depth: keys([0, 1], [0.35, 0.1]),
      },
    };
    if (name === 'cloth') {
      fx.shape(sailCloth, {
        name, ...spec, size: quad, color: 'primary', color2: 'core', color3: 'secondary', glow: 0.35, ...(alpha ? { alpha } : {}),
        p: {
          ...frame,
          slack: (u: number): number => fx.p.slack * Math.max(0, 1 - fillOf(u)),
          gust: band(whole ? open : PERIOD),
          seams: fx.p.seams,
        },
        close: closing,
      });
    } else {
      fx.shape(sailBattens, {
        name, ...spec, size: quad, color: 'accent', color2: 'core', color3: 'secondary', glow: 0.3, ...(alpha ? { alpha } : {}),
        p: { ...frame, count: fx.p.battens, thick: 0.034 * Math.sqrt(chunk) * unit, band: fx.p.band },
        close: closing,
      });
    }
  };

  // ---- The sail: it drops from its yard in the first gust, the belly fills from the lower corners and climbs toward
  // the yard (the top seam stays pinned), then eases off and fills again with every gust after it.
  sails('cloth', { loop: false, dur: open }, true);
  sails('cloth', { loop: true, at: open }, false);
  sails('battens', { loop: false, dur: open }, true);
  sails('battens', { loop: true, at: open }, false);

  // ---- The yard it hangs from, with its lashings and the lines up to the masthead.
  const yardQuad = hw + 0.55;
  fx.shape(sailYard, {
    name: 'yard', pos: [0, hh + 0.06], size: yardQuad, color: 'accent', color2: 'core', color3: 'secondary', glow: 0.3,
    p: {
      len: (hw * 1.1) / yardQuad, thick: (0.1 * Math.sqrt(chunk)) / yardQuad, ties: Math.round(fx.p.seams) + 1,
      lift: lift / yardQuad, unit: 1 / yardQuad,
    },
    close: { size: keys([0, 1], [0.7, 1], [0.92, 0]) },
  });
  // A pennant streams from the masthead, snapping when the gust reaches it. Whole waves per period, so it loops.
  const flutter = calm ? 0.03 : 0.1;
  fx.ribbon({
    name: 'pennant', color: ['accent', 'core', 'accent'], glow: 0.6, segments: 14,
    path: (s, u) => [s * 0.8, apexY - 0.04 * s + flutter * s * Math.sin(TAU * (1.5 * s - 2 * u))],
    width: 0.2 * Math.sqrt(chunk), taper: (s) => 1 - 0.85 * s,
    close: { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.5, 0]) },
  });

  // ---- The gust crossing the deck: streaks of wind and hot sparks that race across, with motes carried along.
  const gusts = (spec: { loop: boolean; at?: number; dur: number }): void => {
    const span = spec.dur;
    const x0 = -(hw + 0.9);
    const x1 = hw + 1;
    for (let i = 0; i < streaks; i += 1) {
      const yk = streaks === 1 ? 0.1 * hh : hh * (-0.7 + (1.4 * (i + 0.5)) / streaks);
      const lag = 0.07 * i;
      const sweep = (a: number) => (u: number): number => Math.min(1, Math.max(0, (u * span - lag - a) / cross));
      fx.ribbon({
        name: 'gust', ...spec, color: ['secondary', 'primary', 'core'], glow: 0.8, alpha: flat ? 1 : 0.85, segments: 18,
        path: (s) => {
          const x = x0 + (x1 - x0) * s;
          // The wind rides up over the belly as it passes the sail.
          const over = Math.exp(-(x * x) / (2 * (0.7 * hw + 0.2) ** 2));
          return [x, yk + 0.1 * Math.sin(TAU * (0.8 * s + 0.31 * i)) + 0.16 * hh * over];
        },
        head: (u) => ease.out(sweep(0)(u)), tail: (u) => ease.inOut(sweep(0.4 * cross)(u)),
        width: 0.12 * Math.sqrt(chunk), taper: (s) => 0.25 + 0.75 * s,
        close: { size: keys([0, 1], [0.35, 0]), alpha: keys([0, 1], [0.35, 0]) },
      });
    }
    fx.sprites({
      name: 'gust', ...spec, sprite: 'spark', count: 6 * streaks * k, emit: 0.7, life: [0.5 / speed, 0.9 / speed],
      from: { shape: 'box', w: 0.4, h: hh * 1.5, at: [x0, 0] }, dir: 0, spread: 0.14, speed: [4 * speed * reach, 6.5 * speed * reach], drag: 1.6,
      size: [0.05, 0.085], aspect: [3, 6], sizeOver: fall(0.3), color: ['core', 'primary'], glow: 1,
      close: { size: keys([0, 1], [0.3, 0]) },
    });
    // Spray and motes thrown off the foot and carried on the gust.
    fx.sprites({
      name: 'spray', ...spec, sprite: 'mote', count: fx.p.spray * 0.9 * k, emit: 0.8, life: [0.6 / speed, 1.2 / speed],
      from: { shape: 'box', w: 0.5, h: hh * 1.6, at: [x0 + 0.2, -0.1 * hh] }, dir: 0.08, spread: 0.45, speed: [2.5 * speed * reach, 4.5 * speed * reach], drag: 1.6,
      size: [0.05, 0.1], sizeOver: fall(0.35), ...(pix ? {} : { alphaOver: fade(0.1, 0.5) }), color: ['core', 'secondary'], glow: 1,
      close: { size: keys([0, 1], [0.3, 0]) },
    });
  };
  gusts({ loop: false, dur: open });
  gusts({ loop: true, at: open, dur: PERIOD });

  // Sea mist off the water under the foot, drifting up. The longest life is the period, so the loop closes.
  fx.sprites({
    name: 'spray', sprite: 'mote', rate: fx.p.spray * 0.5 * k, life: [1.2, PERIOD],
    from: { shape: 'box', w: hw * 1.8, h: 0.3, at: [0, -hh - 0.3] }, dir: 0.9, spread: 0.9, speed: [0.3, 0.9], gravity: -0.35, drag: 0.4,
    size: [0.05, 0.1], sizeOver: keys([0, 0.4], [0.2, 1], [0.8, 0.8], [1, 0.1]), ...(pix ? {} : { alphaOver: fade(0.12, 0.35) }),
    color: ['core', 'secondary', 'primary'], glow: 1, close: { size: keys([0, 1], [0.35, 0]) },
  });

  // ---- The breath out: when it stops, the sail lets go of the gust in a puff of motes.
  fx.sprites({
    name: 'spray', when: 'stop', sprite: 'mote', count: fx.p.spray * 0.8 * k, emit: 0.25, life: [0.3, 0.55],
    from: { shape: 'disc', r: 0.5 * hw, at: [0, -0.1 * hh] }, dir: 0.3, spread: 1.4, speed: [1.2, 3.2], drag: 2,
    size: [0.06, 0.11], sizeOver: fall(0.15), color: ['core', 'primary'], glow: 1,
  });

  fx.sound('whoosh', { volume: 0.5 });
  fx.sound('sweep', { when: 'stop', volume: 0.45 });
  if (!calm) fx.feel({ at: delay, shake: 0.03 });
}

export default defineEffect({
  id: 'ambient.seafaring',
  title: 'Sail filling with wind',
  category: 'ambient',
  kind: 'strips',
  objects: ['yard', 'pennant'],
  use: 'A ship under way: a square sail hung from its yard fills with each gust, the belly rising toward the yard. Play it on the mast; stop it when the ship drops anchor or the wind dies.',
  find: {
    en: ['sail', 'sail filling', 'ship', 'seafaring', 'sailing ship', 'square sail', 'canvas', 'billowing sail', 'gust', 'wind in the sails', 'pirate ship', 'boat'],
    zh: ['风帆', '帆船', '鼓帆', '航海', '海盗船', '船帆', '阵风'],
  },
  events: ['buff.speed'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 1.6,
  extent: 2.5,
  center: [0, 0.2],
  extentMax: 4.4,
  params: {
    width: { default: 2.2, min: 1.2, max: 4, about: 'Width of the sail in units; 2.2 is a little over two characters.' },
    height: { default: 2.4, min: 1.2, max: 4, about: 'Height of the sail from its yard to its foot, in units.' },
    depth: { default: 1, min: 0.3, max: 1.6, about: 'How far the belly bulges when a gust fills it; 0.3 is a flat sheet, 1.6 a swollen balloon.' },
    rise: { default: 0.3, min: 0, max: 0.4, about: 'How far the belly climbs toward the yard as it fills; 0 keeps it low on the sail.' },
    fillDelay: {
      default: 0.3, min: 0, max: 0.9,
      about: 'Seconds the sail hangs slack after the gust starts before the belly fills; 0 fills it at once.',
    },
    battens: { default: 4, min: 0, max: 8, about: 'Stiff battens across the sail, rounded to a whole number; 0 for none.' },
    seams: { default: 5, min: 2, max: 8, about: 'Cloth panels across the sail and lashings on its yard, rounded to a whole number.' },
    slack: { default: 1, min: 0, max: 1.5, about: 'How many wrinkles drag from the lower corners while the cloth is limp; 0 for none.' },
    breath: { default: 1, min: 0, max: 1.5, about: 'How much the belly eases off between gusts; 0 holds it full.' },
    streaks: { default: 3, min: 1, max: 6, about: 'Streaks of wind racing across with each gust, rounded to a whole number.' },
    gustSpeed: { default: 1, min: 0.7, max: 2, about: 'How fast each gust crosses the deck; 2 is twice as quick.' },
    spray: { default: 12, min: 0, max: 30, about: 'Motes of spray carried on the gusts and drifting off the water; 0 for none.' },
    band: { default: 0.1, min: 0, max: 0.2, about: 'Height of the broad band across the top of the sail, as a share of its height; 0 for none.' },
  },
  variants: {
    furlCanvas: {
      about: 'A taut linen sail rolls up against the yard when the ship stops.',
      colors: ['#e8c888', '#765138', '#79452a', '#fff7dc'],
      params: { width: 2.6, height: 2.9, depth: 0.5, slack: 0, breath: 0, seams: 7, spray: 0 },
      parts: { battens: { off: true }, pennant: { off: true }, gust: { off: true } },
      speed: 0.64, glow: 0.4,
    },
    seaMist: {
      about: 'A cool grey sail hangs slack in the still air as pale mist drifts past.',
      colors: ['#abbac0', '#65778a', '#506479', '#ebf6fa'],
      params: { depth: 0.3, rise: 0, slack: 1.5, fillDelay: 0.9, breath: 1.5, battens: 0, band: 0, streaks: 1, gustSpeed: 0.7, spray: 23 },
      parts: { pennant: { off: true }, gust: { off: true }, spray: { size: 7, brightness: 0.42, stretch: [2, 0.95] } },
      glow: 0.25,
      speed: 0.55,
    },
    windCanopy: {
      about: 'A broad coral canopy unfurls and swells in the passing breeze.',
      colors: ['#ea7453', '#943b42', '#ffc656', '#ffefc8'],
      params: { width: 3.4, height: 1.9, depth: 0.85, seams: 6, battens: 0, band: 0.18, gustSpeed: 0.85, streaks: 1, spray: 0, fillDelay: 0.55 },
      parts: { yard: { off: true }, pennant: { off: true } },
      speed: 0.7,
    },
    storm: {
      about: 'A hard squall: a swollen belly in slate cloth, six streaks of wind, and spray flung everywhere.',
      colors: ['#8fa9bd', '#2f4a63', '#dbe9f2', '#b9d3e6'],
      params: { depth: 1.5, gustSpeed: 1.8, streaks: 6, spray: 28, breath: 1.4, slack: 0.4 },
    },
    pirate: {
      about: 'A black sail with a blood-red band and more battens, filling slowly and heavily.',
      colors: ['#2b2b36', '#101015', '#d2352b', '#f4efe6'],
      params: { battens: 6, band: 0.16, gustSpeed: 0.8, spray: 6 }, speed: 0.9,
    },
    becalmed: {
      about: 'Barely a breath: a shallow belly on a limp, wrinkled sail, one lazy streak and almost no spray.',
      params: { depth: 0.4, slack: 1.5, breath: 0.3, streaks: 1, gustSpeed: 0.7, spray: 2, rise: 0.1 },
    },
    junk: {
      about: 'A tall amber sail stiffened with eight battens and no band, the way a junk is rigged.',
      colors: ['#e0912d', '#7a3a12', '#a2271d', '#ffe8b0'],
      params: { height: 3.2, width: 1.9, battens: 8, band: 0, seams: 3, depth: 0.7, rise: 0.2 },
    },
    skiff: {
      about: 'A small sail on a little boat: quick gusts, a light snap and only a sprinkle of spray.',
      params: { width: 1.4, height: 1.5, streaks: 2, gustSpeed: 1.5, spray: 5, battens: 2, band: 0.14 },
      volume: 0.7, shake: 0.5,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
