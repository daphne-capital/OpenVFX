import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { iceFloe } from '../../shapes/ambient-icefloe.ts';

/** Length of the whole play, in seconds. */
const D = 2.2;
/** Points the crack's wander is drawn from. */
const JAG = 9;

const clamp = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);

export default defineEffect({
  id: 'ambient.seasons',
  title: 'Ice plate drift',
  category: 'ambient',
  kind: 'debris',
  objects: [],
  use: 'A frozen river or lake breaks up in spring: a crack runs over the ice, meltwater wells up and the sheet splits into plates that tilt and drift off with the current. Place it at the middle of the ice; the plates float toward +x.',
  find: {
    en: ['ice breakup', 'river ice', 'ice plates', 'thaw', 'ice floes', 'cracking ice', 'spring melt', 'ice sheet', 'frozen lake breaks'],
    zh: ['冰裂', '河冰', '解冻', '浮冰', '春天融冰', '冰面碎裂'],
  },
  events: ['break.glass', 'water.splash'],
  timing: 'once',
  duration: D,
  extent: 3.8,
  // At sheetSize 2.6 and drift 3.2 the fastest plate of a single-column sheet sails out to about 6.7 units.
  extentMax: 7,
  elemental: true,
  source: 'seasons/ice-plate-drift',
  params: {
    crackTime: { default: 0.35, min: 0.15, max: 0.8, about: 'Seconds the first crack takes to race across the sheet: 0.15 a snap, 0.8 a slow creep.' },
    meltwater: { default: 1, min: 0.4, max: 2, about: 'How much meltwater wells up: the width of the open channel and of the pool under the plates.' },
    frost: { default: 0.5, min: 0, max: 1, about: 'How frosted the ice is: 0 for clear glassy ice, 1 for white, opaque ice.' },
    pieces: { default: 4, min: 2, max: 8, about: 'How many plates the sheet splits into: two rows, so the number is rounded to an even one.' },
    sheetSize: { default: 1.6, min: 1, max: 2.6, about: 'Half the width of the ice sheet, in units.' },
    drift: { default: 1.6, min: 0.5, max: 3.2, about: 'How far the current carries the plates before they melt away, in units.' },
    tilt: { default: 1, min: 0, max: 1.5, about: 'How far the plates tilt and turn as they drift: 0 keeps them flat and square on.' },
    roughness: { default: 0.5, min: 0, max: 1, about: 'How uneven the plates\' edges are: 0 smooth rounded slabs, 1 ragged chunks.' },
    droplets: { default: 14, min: 0, max: 30, about: 'How many drops of meltwater spurt up through the crack; 0 for none.' },
    shards: { default: 8, min: 0, max: 20, about: 'How many splinters of ice fly off the crack; 0 for none.' },
  },
  variants: {
    glacier: {
      about: 'Deep glacier ice: a few big, white, heavily frosted slabs that drift slowly and sit on dark blue water.',
      colors: ['#bfe6ff', '#1c5fa8', '#ffffff', '#6fc0ff'], speed: 0.8, params: { pieces: 2, frost: 1, drift: 1, crackTime: 0.6, droplets: 4 },
    },
    thaw: {
      about: 'Spring thaw: many small clear plates on a wide pool of brown-green meltwater, with plenty of drops.',
      colors: ['#c8f2ee', '#5f8a4a', '#ffffff', '#e6c872'], params: { pieces: 8, frost: 0, meltwater: 2, droplets: 30, roughness: 0.9 },
    },
    snap: {
      about: 'A violent snap: the crack tears across at once and the plates are flung out, tumbling, in a spray of splinters.',
      params: { crackTime: 0.15, pieces: 6, tilt: 1.5, drift: 3, shards: 20, roughness: 1 }, shake: 1.8,
    },
    amber: {
      about: 'A crust over molten rock: orange glowing water under cracking dark plates, with no drops.',
      colors: ['#5a3a30', '#ff7a1a', '#ffd04a', '#ffe9a0'], params: { frost: 0.2, meltwater: 1.6, roughness: 0.8 }, parts: { droplets: { off: true } },
    },
    sunset: {
      about: 'Cracked glassy ice reflecting sunset light: cool pale-blue slabs glazed with orange-gold reflections, blazing amber cracks, and twilight-rose water.',
      colors: ['#b2cef2', '#7a3052', '#ffe07d', '#ff6d2e'],
      glow: 1.4,
      speed: 0.8,
      params: { frost: 0.78, pieces: 6, sheetSize: 2.3, crackTime: 0.5, meltwater: 0.45, drift: 0.9, tilt: 0.55, roughness: 0.85, droplets: 0, shards: 16 },
      parts: {
        droplets: { off: true },
        water: { colors: ['#ffe184', '#7a3052', '#ffe89e', '#ff7b2e'] },
        cracks: { colors: ['#ff8c38', '#ff5733', '#fff2b8', '#ffbe4f'] },
      },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const W = fx.p.sheetSize;
    const Hs = 0.55 * W;
    const cols = Math.max(1, Math.round(fx.p.pieces / 2));
    const ct = fx.p.crackTime;
    const depth = fx.p.meltwater;
    const tilt = fx.p.tilt;
    // The plates start to part as the crack passes, so the gap opens behind it.
    const ts = ct * 0.85;
    const gap = 0.14 + 0.2 * depth;
    const amp = 0.05 * W;
    const jag = Array.from({ length: JAG }, () => fx.rand.range(-1, 1));
    const wander = (s: number): number => {
      const f = clamp(s) * (JAG - 1);
      const i = Math.min(JAG - 2, Math.floor(f));
      return amp * (jag[i]! + (jag[i + 1]! - jag[i]!) * (f - i));
    };

    // The pool: meltwater under the plates, opening from the crack once it has passed.
    const Sw = 1.2 * W;
    const open = keys([0, 0], [ct / D, 0], [(ct + 0.4) / D, 1], [0.72, 1], [1, 0.3]);
    const th = Hs * (0.4 + 0.5 * depth);
    fx.shape(iceFloe, {
      name: 'water', size: keys([0, Sw], [0.78, Sw], [1, 0]), color: 'secondary', color2: 'accent', color3: 'primary',
      alpha: keys([0, 0], [ct / D, 0], [(ct + 0.05) / D, 0.9], [0.78, 0.9], [1, 0]), glow: 0.5,
      p: { wide: (1.12 * W) / Sw, tall: (u) => (th * open(u)) / Sw, round: 0.4, rough: fx.p.roughness * 0.6, frost: 0 },
    });

    // The plates: two rows of slabs, split by the crack along the middle, each carried off at its own pace.
    const hw = W / cols - 0.015;
    const hh = Hs / 2 - 0.015;
    const Sp = Math.max(hw, hh) / 0.9;
    for (const row of [1, -1]) {
      for (let c = 0; c < cols; c += 1) {
        const cx = -W + ((2 * c + 1) * W) / cols;
        const cy = (row * Hs) / 2;
        const sp = fx.rand.range(0.7, 1.25);
        const spin = fx.rand.range(-0.5, 0.5);
        const ph = fx.rand.range(0, 6.28);
        const sc = fx.rand.range(0.86, 1);
        const run = (u: number): number => clamp((u * D - ts) / (D - ts));
        fx.shape(iceFloe, {
          name: 'plates', size: keys([0, Sp], [0.78, Sp], [1, 0]), color: 'primary', color2: 'accent', color3: 'core',
          pos: (u): Vec2 => {
            const s = run(u);
            const g = gap * ease.outCubic(clamp((u * D - ts) / 0.45));
            return [cx + fx.p.drift * sp * ease.out(s), cy + row * g + 0.05 * tilt * Math.sin(u * D * 3 + ph) * s];
          },
          rot: (u) => spin * tilt * 1.4 * ease.out(run(u)),
          alpha: fall(0.75), glow: 0.4,
          p: {
            wide: (sc * hw) / Sp,
            tall: (u) => ((sc * hh) / Sp) * (1 - 0.16 * tilt * Math.sin(run(u) * 4.7 + ph) * run(u)),
            round: 0.2, rough: fx.p.roughness, frost: fx.p.frost,
          },
        });
      }
    }

    // The first crack, racing across the middle of the sheet, and the ones that follow it between the columns.
    const w = 0.06;
    fx.ribbon({
      name: 'cracks', dur: 1, path: (s): Vec2 => [-W + 2 * W * s, wander(s)], head: keys([0, 0], [ct, 1]), tail: keys([0, 0], [0.5, 0], [0.95, 1]),
      width: keys([0, w], [0.7, w], [1, 0]), taper: () => 1, color: ['primary', 'core'], alpha: 1, glow: 0.9, segments: 24,
    });
    for (let k = 1; k < cols; k += 1) {
      const xb = -W + (2 * W * k) / cols;
      const off = fx.rand.range(-1, 1);
      fx.ribbon({
        name: 'cracks', at: (ct * k) / cols, dur: 0.7, path: (s): Vec2 => [xb + 0.04 * off * Math.sin(s * 9), Hs - 2 * Hs * s],
        head: keys([0, 0], [0.18, 1]), tail: keys([0, 0], [0.4, 0], [0.95, 1]), width: keys([0, w], [0.7, w], [1, 0]), taper: () => 1,
        color: ['secondary', 'core'], alpha: 1, glow: 0.8, segments: 12,
      });
    }

    // Meltwater spurts up through the crack as it opens, and splinters of ice fly off it.
    const line = { shape: 'line', from: [-W, 0], to: [W, 0] } as const;
    if (fx.p.droplets >= 1) {
      fx.sprites({
        name: 'droplets', sprite: 'mote', at: ct * 0.3, count: fx.p.droplets * n, emit: ct, life: [0.45, 0.9], from: line,
        dir: Math.PI / 2, spread: 1.4, speed: [1.2, 3.4], gravity: 7, drag: 0.6, size: [0.05, 0.1], sizeOver: fall(0.4),
        color: ['secondary', 'core', 'accent', 'primary'], glow: 0.8,
      });
    }
    if (fx.p.shards >= 1) {
      fx.sprites({
        name: 'shards', sprite: 'shard', at: ct * 0.4, count: fx.p.shards * n, emit: ct, life: [0.3, 0.7], from: line,
        dir: Math.PI / 2, spread: 3.4, speed: [1, 3.4], gravity: 5, drag: 1.5, size: [0.06, 0.11], aspect: [1.2, 2.2], sizeOver: fall(0.3),
        color: ['core', 'primary', 'accent'], glow: 0.8,
      });
    }

    fx.light({ name: 'cracks', at: ts, dur: 0.6, color: 'primary', radius: 2 + W, intensity: keys([0, 1.2], [0.3, 0.7], [1, 0]) });
    fx.feel({ at: ct * 0.5, shake: 0.08 });
    fx.sound('slash', { volume: 0.7 });
    fx.sound('whoosh', { at: ts, volume: 0.5 });
  },
});
