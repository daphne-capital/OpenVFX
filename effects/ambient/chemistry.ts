import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import { glow, disc, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { flaskGlass, flaskLiquid } from '../../shapes/ambient-flask.ts';

const UP = Math.PI / 2;
// Seconds the whole play takes: the flask appears, a drop falls in, the liquid floods and swirls, settles, and the flask
// folds away.
const DURATION = 11 / 3;
// The flask appears over this long.
const POP = 0.3;
// The drop leaves the neck here and lands HIT seconds in.
const DROP_AT = 0.3;
const HIT = 0.75;
// The flood of dye from the drop spreads over the whole liquid this fast, whatever the swirl's pace.
const FLOOD = 0.35;
// The flask folds away over its last stretch.
const FOLD = 0.34;
// The flask is gone this long before the play ends, so the last drawings (held for a whole step in the flat themes) are empty.
const GONE = 0.1;
// Where the flask's neck top and its start are in its quad (1 is the quad's edge).
const DROP_FROM = 1.3;

export default defineEffect({
  id: 'ambient.chemistry',
  title: 'Chemical reactions',
  category: 'ambient',
  kind: 'vapour',
  objects: ['glass'],
  use: 'A potion, a lab puzzle or a crafting table: a drop of indicator meets a clear flask and the liquid flashes deep colour, swirls once and settles pale. Play it on the flask or the crafting spot.',
  find: {
    en: ['chemistry', 'chemical reaction', 'indicator', 'blue bottle', 'flask', 'potion mixing', 'color change', 'laboratory', 'titration', 'dye drop'],
    zh: ['化学反应', '烧瓶', '指示剂', '变色', '药水', '实验室', '蓝瓶子', '滴定'],
  },
  events: ['water.splash', 'ui.confirm'],
  source: 'chemistry/blue-bottle-turn',
  timing: 'once',
  duration: DURATION,
  extent: 1.8,
  center: [0, 0.25],
  extentMax: 3.1,
  params: {
    mixTime: { default: 1.5, min: 0.7, max: 2.4, about: 'Seconds the dye takes to swirl out and settle, once it has flooded the flask.' },
    tintDepth: { default: 0.5, min: 0.15, max: 1, about: 'How deep the colour is once settled: 0.15 a faint tint, 1 as deep as the flash.' },
    swirlTurns: { default: 1, min: 0.5, max: 3, about: 'Turns the spiral arms make as the colour swirls out.' },
    arms: { default: 2, min: 1, max: 4, about: 'Spiral arms of dye in the swirl. Rounded to a whole number.' },
    flaskSize: { default: 1, min: 0.7, max: 1.6, about: 'Size of the flask, as a share of the usual size.' },
    fill: { default: 0.6, min: 0.35, max: 0.95, about: 'How full the flask is: 0.35 low in the round body, 0.95 well up the neck.' },
    dropSize: { default: 1, min: 0.5, max: 2, about: 'Size of the falling drop of indicator.' },
    splash: { default: 12, min: 0, max: 30, about: 'Droplets thrown up where the drop lands; 0 for none.' },
    bubbles: { default: 14, min: 0, max: 40, about: 'Bubbles rising through the liquid as it reacts; 0 for none.' },
    glass: { default: 1, min: 0.5, max: 2.2, about: 'Thickness of the glass wall, as a share of the usual thickness.' },
  },
  variants: {
    toxic: {
      about: 'A sickly green brew: a deep, lasting tint, many bubbles and a hard splash.',
      colors: ['#7bd62c', '#2e8a1d', '#d4ff5a', '#f2ffc4'], params: { tintDepth: 0.85, bubbles: 34, splash: 22 },
    },
    mini: {
      about: 'A small test tube of a flask with a tiny drop, a few bubbles and a quick swirl.',
      params: { flaskSize: 0.7, dropSize: 0.6, splash: 4, bubbles: 6, mixTime: 0.9, fill: 0.5 },
    },
    slow: {
      about: 'A slow reaction: a long lazy swirl of half a turn, a faint tint and few bubbles.',
      params: { mixTime: 2.4, swirlTurns: 0.5, tintDepth: 0.3, bubbles: 5, splash: 5 },
    },
    potion: {
      about: 'A violet potion: a full flask with four winding arms, many bubbles and a deep tint.',
      colors: ['#9b4dff', '#4a1fa8', '#ff6ad5', '#f6e6ff'], params: { fill: 0.85, arms: 4, swirlTurns: 2.5, tintDepth: 0.9, bubbles: 32 },
      parts: { splash: { off: true } },
    },
    oliveBath: {
      about: 'A drop of dye swirls through a shallow bath and leaves the whole pool dull olive.',
      colors: ['#81804c', '#444a2c', '#aaa984', '#cbc9ae'], glow: 0,
      params: { flaskSize: 1.55, fill: 0.5, tintDepth: 1, mixTime: 1.65, swirlTurns: 0.8, bubbles: 4, splash: 2 },
      parts: { glass: { off: true }, flash: { off: true }, ripple: { size: 0.65 } },
    },
  },
  build(fx) {
    const Q = 1.2 * fx.p.flaskSize;
    const n = fx.intensity;
    const flat = fx.look.solid > 0;
    const soft = fx.look.edge > 0.2;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const S = fx.p.mixTime;
    const turns = fx.p.swirlTurns;
    const level = -0.6 + 1.05 * fx.p.fill;
    const surface = level * Q;
    const wall = 0.045 * fx.p.glass * Math.max(soft ? 1.9 : 1, 0.75 * chunk);

    // Seconds into the play, from a layer's age over the whole play.
    const sec = (u: number): number => u * DURATION;
    // How far through the swirl the play is, 0 at the drop's landing, 1 when it has settled.
    const q = (u: number): number => Math.min(1, Math.max(0, (sec(u) - HIT) / S));

    // The flask pops in solid and folds away solid: a fade is a ghost in the flat themes.
    const flaskScale = (u: number): number => {
      const t = sec(u);
      if (t < POP) return 0.35 + 0.65 * ease.outBack(Math.max(0, t) / POP);
      if (t > DURATION - GONE - FOLD) return Math.max(0, 1 - ease.in((t - (DURATION - GONE - FOLD)) / FOLD));
      return 1;
    };
    const quad = (u: number): number => Q * flaskScale(u);
    const quadSize = [quad, quad] as const;

    // ---- the liquid, and the glass round it

    fx.shape(flaskLiquid, {
      name: 'liquid', size: quadSize, color: 'primary', color2: 'core', color3: 'secondary', glow: 0.08,
      p: {
        level,
        front: (u) => (sec(u) < HIT ? 0 : 0.12 + 1.9 * ease.out(Math.min(1, (sec(u) - HIT) / FLOOD))),
        spin: (u) => turns * (0.65 * q(u) + 0.35 * ease.out(q(u))),
        twist: 4,
        arms: fx.p.arms,
        calm: (u) => 1 - ease.smooth(Math.min(1, Math.max(0, (q(u) - 0.5) / 0.45))),
        tint: (u) => 1 - (1 - fx.p.tintDepth) * ease.smooth(Math.min(1, Math.max(0, (q(u) - 0.3) / 0.7))),
        reach: (u) => 0.2 + 1.9 * Math.min(1, q(u) / 0.8),
        wall,
        hot: (u) => Math.max(0, 1 - (sec(u) - HIT) / 0.5),
      },
    });
    fx.shape(flaskGlass, {
      name: 'glass', size: quadSize, color: 'accent', color2: 'core', glow: soft ? 0.7 : 0,
      p: { wall, sheen: 1 },
    });

    // ---- the drop of indicator

    fx.shape(disc, {
      name: 'drop', at: DROP_AT, dur: HIT - DROP_AT, glow: 0.7,
      pos: (u) => [0, Q * (DROP_FROM + (level - DROP_FROM) * u * u)],
      size: [0.13 * fx.p.dropSize * Math.sqrt(chunk), 0.18 * fx.p.dropSize * Math.sqrt(chunk)],
      color: 'primary', color2: 'core', p: { radius: 0.8 },
    });

    // ---- the landing: a ripple on the surface, a flash of light and a few droplets

    const rippleSize: readonly [number, number] = [0.5 * Q, 0.17 * Q];
    if (flat) {
      fx.shape(solidRing, {
        name: 'ripple', at: HIT, dur: 0.6, pos: [0, surface], size: rippleSize, color: 'core', color2: 'accent', glow: 0,
        p: { radius: ramp(0.2, 0.85, ease.outCubic), width: keys([0, 0.2], [0.5, 0.14], [1, 0]) },
      });
    } else {
      fx.shape(ring, {
        name: 'ripple', at: HIT, dur: 0.7, pos: [0, surface], size: rippleSize, color: 'core', color2: 'accent', glow: 0.7,
        alpha: keys([0, 0], [0.1, 0.9], [1, 0]), p: { radius: ramp(0.15, 0.85, ease.outCubic), width: ramp(0.2, 0.05, ease.out) },
      });
    }
    if (soft) {
      fx.shape(glow, {
        name: 'flash', at: HIT, dur: 1.1, pos: [0, -0.3 * Q], size: [1.0 * Q, 1.0 * Q], color: 'primary', color2: 'core', glow: 1,
        alpha: keys([0, 0], [0.12, 0.55], [1, 0]), p: { power: 1.4 },
      });
    }
    fx.light({
      name: 'flash', at: HIT, dur: 1.2, pos: [0, -0.2 * Q], color: 'primary', intensity: keys([0, 0], [0.1, 1], [1, 0]), radius: 3 * Q + 1,
    });
    fx.sprites({
      name: 'splash', sprite: 'drop', at: HIT, count: fx.p.splash * n, emit: 0.06, life: [0.35, 0.65],
      from: { shape: 'box', w: 0.2 * Q, h: 0.02, at: [0, surface] }, dir: UP, spread: 1.1, speed: [2.2, 4.2], gravity: 9, drag: 0.3,
      size: [0.05, 0.1], sizeOver: pix ? keys([0, 1], [0.8, 1], [1, 0]) : keys([0, 1], [0.7, 0.8], [1, 0.1]), alphaOver: pix ? undefined : fade(0.05, 0.3),
      color: 'primary', glow: 0.5,
    });

    // ---- bubbles of the reaction, rising through the liquid

    fx.sprites({
      name: 'bubbles', sprite: 'mote', at: HIT + 0.1, count: fx.p.bubbles * n, emit: 0.8 * S, life: [0.4, 0.7],
      from: { shape: 'box', w: 0.8 * Q, h: 0.4 * Q, at: [0, -0.4 * Q] }, dir: UP, spread: 0.3, speed: [0, 0.25], gravity: -1.2 * Q, drag: 0.5,
      size: [0.04, 0.09], sizeOver: keys([0, 0.4], [0.2, 1], [0.8, 1], [1, 0]), alphaOver: pix ? undefined : fade(0.15, 0.25),
      wobble: { amp: 0.04, freq: 2 }, color: 'core', glow: 0.6,
    });

    fx.sound('pop', { at: HIT, volume: 0.7 });
    fx.sound('sparkle', { at: HIT + 0.35 + S * 0.7, volume: 0.35 });
  },
});
