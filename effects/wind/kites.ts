import { clamp01, defineEffect, ease, keys, ramp, TAU } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { kite } from '../../shapes/wind-kite.ts';

// The whole play, in seconds: the gust, the climb, the break through the clouds.
const D = 3;
// When the gust catches the kite, and where the line is held.
const CATCH = 0.25;
const HAND: readonly [number, number] = [-1.7, -1.35];
const GROUND = -1.35;

type Param = 'height' | 'size' | 'turns' | 'climbTime' | 'tail' | 'tension' | 'gusts' | 'dust';

export default defineEffect({
  id: 'wind.kites',
  title: 'Kite gust lift',
  category: 'wind',
  use: 'A gust of wind lifts a kite, a paper toy or a banner. Play it at the spot the line is held; the kite climbs in a spiral and vanishes into the clouds.',
  find: {
    en: ['kite', 'gust', 'wind lift', 'kite flying', 'windy', 'paper kite', 'soaring', 'updraft', 'beach kite', 'wind toy'],
    zh: ['风筝', '阵风', '放风筝', '升空', '起风', '上升气流'],
  },
  events: ['pickup.powerup', 'jump'],
  timing: 'once',
  duration: D,
  extent: 3.6,
  center: [0.3, 0.6],
  extentMax: 6.4,
  params: {
    height: { default: 2.6, min: 1.4, max: 4.6, about: 'How high the kite climbs above the hand, in units.' },
    size: { default: 1, min: 0.6, max: 1.8, about: 'Size of the kite, as a share of the usual size.' },
    turns: { default: 1.5, min: 0.5, max: 3, about: 'Spirals the kite makes on its way up; 0.5 a gentle swing, 3 a tight corkscrew.' },
    climbTime: { default: 1.8, min: 1.1, max: 2.3, about: 'Seconds the kite takes from the gust to the clouds.' },
    tail: { default: 1, min: 0.4, max: 2, about: 'Length of the kite tail, as a share of the usual length.' },
    tension: { default: 1, min: 0.4, max: 2.5, about: 'How taut the line is: low lets it sag in a long curve, high pulls it straight.' },
    gusts: { default: 5, min: 2, max: 9, about: 'Streaks of wind that sweep in before the kite lifts. Rounded to a whole number.' },
    dust: { default: 10, min: 0, max: 26, about: 'Puffs of sand kicked up by the gust; 0 for none.' },
  },
  variants: {
    festival: {
      about: 'A festival kite: bigger, with a long tail and a bright rainbow of colours.',
      colors: ['#ff3b3b', '#ffcf2e', '#2ea8ff', '#ffffff'], params: { size: 1.5, tail: 1.8, turns: 1 },
    },
    stormy: {
      about: 'A kite in a storm: tight, fast spirals on a hard line, lashed by many gusts.',
      colors: ['#8aa4c8', '#4d6485', '#d6e4f6', '#ffffff'], params: { turns: 2.8, climbTime: 1.2, gusts: 9, tension: 2.2, dust: 22 },
    },
    paper: {
      about: 'A small paper plane of a kite: pale, light and quick, with no tail or sand.',
      colors: ['#f4efe2', '#d9cfb8', '#c2b79c', '#8a7a5c'], params: { size: 0.7, climbTime: 1.3, dust: 0 }, parts: { tail: { off: true } },
    },
    dusk: {
      about: 'An orange kite at sunset: slow, high and lazy on a slack line.',
      colors: ['#ff7a2e', '#c2307a', '#ffd36b', '#fff0d0'], params: { height: 4, climbTime: 2.2, turns: 0.8, tension: 0.5, gusts: 3 },
    },
    still: {
      about: 'Only the kite and its line, with no wind streaks, sand or shadow.',
      parts: { gust: { off: true }, dust: { off: true }, shadow: { off: true } },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const K = 0.85 * fx.p.size;
    const H = fx.p.height;
    const T1 = fx.p.climbTime;
    const turns = fx.p.turns;
    const chunk = fx.look.chunk;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const light = fx.look.backdrop === 'light';
    // Unrecoloured, a kite is a red diamond with a golden tail on sand; given colours of its own, the two panels take
    // primary and secondary, the tail accent and the spars, streaks and puffs core, so every colour of a list shows.
    const own = (part: string, role: Role, plain: Role): Role => (fx.recoloured(part) ? role : plain);
    const panelA = own('kite', 'primary', 'bad');
    const panelB = own('kite', 'secondary', 'bad');
    const spar = own('kite', 'core', light ? 'dark' : 'core');
    const tailPaint = own('tail', 'accent', 'gold');
    const gustPaint: readonly Role[] = fx.recoloured('gust') ? ['core', 'accent', 'accent'] : [light ? 'dark' : 'core', light ? 'dark' : 'core', 'primary'];
    const sand = own('dust', 'secondary', 'gold');
    const linePaint = own('line', 'core', light ? 'dark' : 'core');

    // Where the kite is at time t (seconds): on the ground until the gust, then up a widening spiral that drifts
    // downwind. p is its progress to the clouds.
    const prog = (t: number): number => clamp01((t - CATCH) / T1);
    const pos = (t: number): readonly [number, number] => {
      const p = prog(t);
      const e = ease.smooth(p);
      const r = 0.7 * (0.2 + 0.8 * p) * (1 - 0.35 * p);
      const a = TAU * turns * p;
      return [HAND[0] + 0.7 + 1.4 * p + r * Math.sin(a), HAND[1] + 0.8 + H * e + 0.3 * r * (1 - Math.cos(a))];
    };
    // The kite banks with its spiral and shivers while the gust holds it.
    const bank = (t: number): number => {
      const p = prog(t);
      return 0.5 * Math.cos(TAU * turns * p) * Math.min(1, p * 6) + 0.1 * Math.sin(t * 11) * (0.4 + 0.6 * Math.min(1, p * 4)) * (1 - p);
    };
    // The kite keeps its size, then shrinks into the distance over its last stretch.
    const far = (t: number): number => 1 - ease.in(clamp01((prog(t) - 0.72) / 0.28));
    const tip = (t: number): readonly [number, number] => {
      const [x, y] = pos(t);
      const b = 0.95 * K * 1.15 * far(t);
      const r = bank(t);
      return [x + b * Math.sin(r), y - b * Math.cos(r)];
    };

    // The shadow of the kite, sliding up the dune. A real shadow, solid, shrinking as the kite climbs.
    fx.shape(disc, {
      name: 'shadow', dur: D, space: 'ground', color: 'dark', color2: 'dark', glow: 0, alpha: 0.4,
      pos: (u) => [pos(u * D)[0] * 0.8 + 0.4, GROUND - 0.2 + 0.25 * prog(u * D)],
      size: [(u) => K * 1.4 * (1 - 0.5 * prog(u * D)) * far(u * D), (u) => K * 0.9 * (1 - 0.5 * prog(u * D)) * far(u * D)], p: { radius: 0.9, bloom: 0 },
    });

    // The line from the hand to the foot of the kite, sagging when slack. It is gone before the kite is.
    fx.ribbon({
      name: 'line', dur: D,
      path: (s, u) => {
        const t = u * D;
        const [x, y] = tip(t);
        const dx = x - HAND[0];
        const dy = y - HAND[1];
        const sag = (0.32 / fx.p.tension) * Math.hypot(dx, dy) * Math.sin(Math.PI * s) * (0.3 + 0.7 * prog(t));
        return [HAND[0] + dx * s, HAND[1] + dy * s - sag];
      },
      head: 1, tail: (u) => clamp01((u * D - (CATCH + 0.85 * T1)) / 0.45), width: 0.075 * Math.sqrt(chunk), taper: () => 1,
      color: linePaint, alpha: 1, glow: 0.3, segments: 16,
    });

    // The tail: a ribbon of bows streaming from the foot of the kite, rippling in the wind.
    const L = 1.0 * fx.p.tail;
    fx.ribbon({
      name: 'tail', dur: D,
      path: (s, u) => {
        const t = u * D;
        const [x, y] = tip(t);
        const q = 1 - s;
        const wave = 0.18 * q * Math.sin(q * 9 - t * 9) * (0.4 + 0.6 * Math.min(1, prog(t) * 4));
        return [x - 0.3 * L * q + wave, y - L * q * (1 - 0.25 * prog(t))];
      },
      head: (u) => far(u * D) > 0.02 ? 1 : 0, tail: 0, width: 0.2 * Math.sqrt(chunk), taper: (s) => 0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, s * 1.4)) ** 0.5,
      color: [tailPaint, tailPaint, panelA], alpha: 1, glow: 0.4, segments: 20,
    });

    // The kite itself, on a shape so it stays on its path whatever the game's wind does.
    fx.shape(kite, {
      name: 'kite', dur: D,
      pos: (u) => pos(u * D),
      size: (u) => K * 1.15 * far(u * D), rot: (u) => bank(u * D),
      color: panelA, color2: panelB, color3: spar, glow: 0.5, p: { wide: 0.62, top: 0.72, bottom: 0.95, cross: 0.12 },
    });

    // The gust: streaks of wind that sweep in from the left before the kite lifts.
    const G = Math.max(2, Math.min(9, Math.round(fx.p.gusts)));
    for (let i = 0; i < G; i += 1) {
      const y0 = HAND[1] + 0.6 + (i / (G - 1)) * 2.8 + fx.rand.range(-0.15, 0.15);
      const wob = 0.15 + 0.1 * (i % 3);
      const ph = fx.rand.angle();
      fx.ribbon({
        name: 'gust', at: 0.03 * i, dur: 0.75,
        path: (s, u) => [-3.6 + 7.4 * s, y0 + wob * Math.sin(s * 6 + ph + u * 3) + 0.08 * s * i],
        head: ramp(0, 1, ease.outCubic), tail: (u) => ease.in(clamp01((u - 0.2) / 0.8)),
        width: 0.12 * Math.sqrt(chunk), taper: (s) => 0.2 + 0.8 * s, color: gustPaint, alpha: fx.look.edge > 0.2 ? 0.8 : 1, glow: 0.7, segments: 14,
      });
    }

    // Sand kicked up at the hand as the gust arrives.
    fx.sprites({
      name: 'dust', sprite: 'puff', at: 0.05, count: fx.p.dust * n, emit: 0.35, life: [0.5, 0.9],
      from: { shape: 'box', w: 1.6, h: 0.15, at: [HAND[0] + 0.5, HAND[1]] }, dir: 0.5, spread: 0.7, speed: [1.2, 2.8], gravity: 1.2, drag: 1.4,
      size: [0.08, 0.15], sizeOver: keys([0, 0.4], [0.2, 1], [1, 0]), alphaOver: pix ? undefined : keys([0, 0], [0.15, 0.7], [1, 0]),
      color: [sand, own('dust', 'accent', 'gold'), own('dust', 'accent', 'gold')], glow: 0.2,
    });

    // The break through the clouds: a ring opens where the kite vanishes, with a few bright flecks.
    const topAt = CATCH + T1;
    const top = pos(topAt);
    const ringSize = 0.9 * fx.p.size + 0.3;
    if (flat) {
      fx.shape(solidRing, {
        name: 'breakthrough', at: topAt - 0.1, dur: 0.5, pos: top, size: ringSize, color: own('breakthrough', 'accent', 'gold'), color2: spar, glow: 0,
        p: { radius: ramp(0.2, 0.9, ease.outCubic), width: keys([0, 0.12 * chunk], [1, 0]) },
      });
    } else {
      fx.shape(ring, {
        name: 'breakthrough', at: topAt - 0.1, dur: 0.55, pos: top, size: ringSize, color: own('breakthrough', 'accent', 'gold'), color2: spar, glow: 0.9,
        alpha: keys([0, 0], [0.15, 0.8], [1, 0]), p: { radius: ramp(0.2, 0.92, ease.outCubic), width: ramp(0.16, 0.03, ease.out), bloom: 0.7 },
      });
    }
    fx.sprites({
      name: 'breakthrough', sprite: 'spark', at: topAt - 0.05, count: 8 * n, emit: 0.05, life: [0.3, 0.5],
      from: { shape: 'point', at: top }, speed: [1.5, 3.2], drag: 3, size: [0.05, 0.09], aspect: [1.8, 3], sizeOver: ramp(1, 0),
      color: [spar, own('breakthrough', 'accent', 'gold')], glow: 1,
    });

    fx.sound('whoosh', { volume: 0.5 });
    fx.sound('rise', { at: CATCH, volume: 0.35 });
  },
});
