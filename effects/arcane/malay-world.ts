import { bump, clamp01, defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';
import { waua } from '../../shapes/arcane-wau.ts';

type Param = 'lift' | 'drift' | 'climb' | 'size' | 'arc' | 'tailLength' | 'wave' | 'waves' | 'glints' | 'motes';

const DUR = 2.4;
/** The tail hangs down from the kite over the first part of the lift; before that it lies along the ground. */
const HANG = 0.3;
/** Share of the play, from its end, over which everything shrinks and fades. */
const END = 0.16;

export default defineEffect({
  id: 'arcane.malay-world',
  title: 'Crescent kite lift',
  category: 'arcane',
  use: 'A crescent moon kite rises from the ground and climbs into the sky trailing a long wavy tail. Play it where the kite is launched, for a level-up, a spawn or a wish let go.',
  find: {
    en: ['kite', 'wau', 'moon kite', 'crescent kite', 'kite flying', 'kite tail', 'rising kite', 'paddy field', 'dusk kite', 'wish release'],
    zh: ['风筝', '月亮风筝', '新月', '放风筝', '长尾', '升空', '稻田', '黄昏'],
  },
  events: ['levelup', 'spawn', 'ui.ready'],
  timing: 'once',
  duration: DUR,
  extent: 2.9,
  extentMax: 4.6,
  center: [0.3, 2.6],
  params: {
    lift: { default: 3.6, min: 2.2, max: 5, about: 'How high the kite climbs above the ground, in units.' },
    drift: { default: 1.2, min: 0.2, max: 2.2, about: 'How far the wind carries the kite sideways while it climbs, in units.' },
    climb: { default: 0.8, min: 0.45, max: 1, about: 'How quickly the kite reaches the top, as a share of the play: 0.45 is a quick launch and a long glide, 1 climbs to the very end.' },
    size: { default: 1, min: 0.6, max: 1.5, about: 'Half the width of the kite itself, in units.' },
    arc: { default: 0.45, min: 0.2, max: 0.7, about: 'How thick the crescent frame is: a thin sliver of moon or a plump half-moon.' },
    tailLength: { default: 2.6, min: 1.2, max: 4.2, about: 'Length of the tail hanging below the kite, in units.' },
    wave: { default: 0.5, min: 0.2, max: 1, about: 'How wide the tail swings from side to side, in units.' },
    waves: { default: 1.4, min: 0.6, max: 3, about: 'How many loose waves run down the tail.' },
    glints: { default: 10, min: 0, max: 24, about: 'Bright glints shed from the bow as it catches the light; 0 for none.' },
    motes: { default: 10, min: 0, max: 24, about: 'Specks of chaff that lift from the field as the kite leaves; 0 for none.' },
  },
  variants: {
    dusk: {
      about: 'A dusk kite: a deep orange and violet crescent with a golden glint on its bow.',
      colors: ['#ff8a3d', '#6b2a8f', '#ffe08a'],
    },
    paper: {
      about: 'A small paper kite flown close to the ground: a short tail, a short climb and little glitter.',
      scale: 0.85, params: { lift: 2.6, tailLength: 1.8, glints: 4, motes: 4 },
    },
    festival: {
      about: 'A festival kite: a big plump moon with a very long, loosely waving tail and a shower of glints.',
      colors: ['#ff3d7f', '#ffb000', '#2de2ff'], params: { size: 1.4, arc: 0.6, tailLength: 4, wave: 0.9, waves: 2.4, glints: 22 },
    },
    gale: {
      about: 'A kite in a stiff wind: swept far sideways with a fast climb and a tight, snapping tail.',
      speed: 1.25, params: { drift: 2.1, climb: 0.5, wave: 0.35, waves: 2.8 },
    },
    still: {
      about: 'A calm evening: the kite climbs almost straight up with a lazy, slow wave in its tail and no chaff.',
      speed: 0.8, params: { drift: 0.3, waves: 0.7, wave: 0.7 }, parts: { motes: { off: true } },
    },
  },
  source: 'malay-world/crescent-wau-lift',
  build(fx) {
    const { lift, drift, climb, size, arc, tailLength, wave, waves } = fx.p;
    const soft = fx.look.edge > 0.2;
    const n = fx.intensity;
    /** The climb: slow off the ground, quick through the middle, easing into the sky. */
    const up = (u: number): number => ease.outCubic(ease.smooth(clamp01(u / climb)) * 0.6 + clamp01(u / climb) * 0.4);
    const K = (u: number): Vec2 => {
      const k = up(u);
      return [drift * ease.out(clamp01(u / climb)) + 0.12 * Math.sin(u * 7) * k, 0.3 + (lift - 0.3) * k];
    };
    /** The kite sways a little as it climbs, and leans into its drift. */
    const lean = (u: number): number => 0.18 * Math.sin(u * 7 + 0.6) - 0.08 * drift * (1 - ease.out(clamp01(u / climb)));
    const gone = (u: number): number => clamp01((1 - u) / END);

    // The string: taut from the ground to the kite, sagging a little as it pays out.
    fx.ribbon({
      name: 'line', dur: DUR, segments: 16,
      path: (s, u) => {
        const [kx, ky] = K(u);
        const t = 1 - s;
        return [kx * (1 - t), ky * (1 - t) - 0.18 * Math.sin(Math.PI * (1 - t)) * (1 - ease.out(clamp01(u / climb)) * 0.5)];
      },
      head: 1, tail: 0, width: (u) => 0.05 * gone(u), taper: () => 1, color: 'secondary', alpha: fall(0.7), close: { alpha: fall(0.7) }, glow: 0,
    });

    // The tail: two bands of cloth swinging in a loose wave down from the kite. At the start they lie on the ground
    // behind it, and hang as the kite lifts them.
    const tail = (phase: number) => (s: number, u: number): Vec2 => {
      const [kx, ky] = K(u);
      const t = 1 - s;
      const hang = ease.out(clamp01(u / HANG));
      const run = t * tailLength;
      const swing = wave * Math.sin(t * waves * 6.2831853 - u * 9 + phase) * (0.15 + t) * hang;
      const x = kx - run * (1 - hang) + swing;
      const y = Math.max(0.03, ky - run * 0.92 * hang - 0.1);
      return [x, y];
    };
    const tailWidth = (u: number): number => 0.22 * gone(u) * keys([0, 0.4], [0.2, 1])(u);
    fx.ribbon({
      name: 'tail', dur: DUR, path: tail(0), head: 1, tail: 0, width: tailWidth, segments: 36,
      color: soft ? ['secondary', 'primary', 'primary'] : 'secondary', alpha: keys([0, 1], [0.6, 1], [0.88, 0]), close: { alpha: keys([0, 1], [0.6, 1], [0.88, 0]) }, glow: 0.5,
    });
    fx.ribbon({
      name: 'tail', dur: DUR, path: tail(0.9), head: 1, tail: 0.1, width: (u) => 0.55 * tailWidth(u), segments: 36,
      color: soft ? ['accent', 'accent', 'core'] : 'accent', alpha: keys([0, 1], [0.6, 1], [0.88, 0]), close: { alpha: keys([0, 1], [0.6, 1], [0.88, 0]) }, glow: 0.7,
    });

    // The kite.
    fx.shape(waua, {
      name: 'kite', dur: DUR, pos: K, rot: lean, size: (u) => size * keys([0, 0.55], [0.18, 1])(u) * gone(u),
      color: 'primary', color2: 'core', color3: 'secondary', alpha: fall(0.85), glow: 0.9,
      p: { bow: arc, bands: 5, frame: 0.05, shine: 0.5 },
    });

    // The bow catching the last light: a star on the upper horn that flares as the kite climbs, and glints shed
    // behind it along its path.
    const horn = (u: number): Vec2 => {
      const [kx, ky] = K(u);
      const a = lean(u);
      const hx = -Math.sqrt(0.86 * 0.86 - (arc / 2) ** 2) * size;
      const hy = (arc / 2 - 0.08) * size;
      return [kx + hx * Math.cos(a) - hy * Math.sin(a), ky + hx * Math.sin(a) + hy * Math.cos(a)];
    };
    fx.shape(burst, {
      name: 'bow', at: 0.2, dur: DUR - 0.2, pos: (u) => horn(0.2 / DUR + u * (1 - 0.2 / DUR)),
      size: (u) => size * 0.55 * bump(0.45)(u) * (0.8 + 0.2 * Math.sin(u * 30)),
      rot: (u) => u * 2, color: 'accent', color2: 'core', alpha: fall(0.7), glow: 1,
      p: { spikes: 4, sharp: 2.4, inner: 0.15, jitter: 0.1 },
    });
    const glintCount = Math.round(fx.p.glints * n);
    if (glintCount > 0) {
      const pieces = 4;
      for (let i = 0; i < pieces; i += 1) {
        const t0 = 0.12 + (0.62 * i) / pieces;
        const count = Math.round((glintCount * (i + 1)) / pieces) - Math.round((glintCount * i) / pieces);
        if (count > 0) {
          fx.sprites({
            name: 'bow', at: t0 * DUR, count, emit: 0.18, life: [0.4, 0.7], sprite: 'spark',
            from: { shape: 'disc', r: 0.35 * size, at: horn(t0) }, speed: [0.1, 0.5], drag: 2, gravity: 0.3,
            size: [0.05, 0.09], sizeOver: bump(0.3), alphaOver: bump(0.35), color: ['core', 'accent', 'primary'], glow: 1,
          });
        }
      }
    }

    // Chaff from the field, stirred up as the kite pulls away.
    const moteCount = Math.round(fx.p.motes * n);
    if (moteCount > 0) {
      fx.sprites({
        name: 'motes', count: moteCount, emit: 0.4, life: [0.7, 1.2], sprite: 'mote',
        from: { shape: 'line', from: [-1.2, 0.05], to: [1.2, 0.05] }, dir: Math.PI / 2, spread: 1.2, speed: [0.3, 1.2], drag: 1.2,
        gravity: -0.4, size: soft ? [0.05, 0.09] : [0.035, 0.06], sizeOver: bump(0.35), alphaOver: bump(0.35),
        color: ['secondary', 'accent', 'primary'], glow: 0.7,
      });
    }

    // The last light on the kite as a soft warmth around it.
    fx.light({
      name: 'light', dur: DUR, color: 'primary', radius: 3, pos: [drift * 0.6, lift * 0.6],
      intensity: keys([0, 0], [0.5, 1.1], [0.85, 0.7], [1, 0]),
    });
    fx.sound('whoosh', { volume: 0.6 });
    fx.sound('sparkle', { at: 0.5, volume: 0.4 });
  },
});
