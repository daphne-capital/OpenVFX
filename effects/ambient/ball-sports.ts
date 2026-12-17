import { bump, clamp01, defineEffect, ease, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Role, Vec2 } from '../../core/index.ts';
import { burst, disc, glow, ring } from '../../shapes/basic.ts';

/** The roles laid along the ribbon from where the ball left to where it lands: deep, main, hot at the apex, accent, then the deep colour again as it drops. */
const LADDER: readonly Role[] = ['secondary', 'primary', 'core', 'accent', 'secondary'];
const roleAt = (k: number): Role => LADDER[Math.round(clamp01(k) * (LADDER.length - 1))] ?? 'primary';

export default defineEffect({
  id: 'ambient.ball-sports',
  title: 'Kick ribbon arc',
  category: 'ambient',
  kind: 'trail',
  objects: [],
  use: 'A boot strikes a ball and a glowing ribbon unrolls behind it along its flight, brightest at the apex, then fades away in segments as the ball drops. Play it at the kicker\'s foot; aim it at the landing spot, or let it fly its own reach.',
  find: {
    en: ['kick', 'ball flight', 'football', 'soccer', 'ball trail', 'ribbon trail', 'ball arc', 'lob', 'free kick', 'punt', 'stadium'],
    zh: ['踢球', '足球', '球的轨迹', '弧线球', '飘带拖尾', '任意球', '球场'],
  },
  events: ['projectile.fire'],
  timing: 'once',
  duration: 2.4,
  extent: 5.8,
  center: [0, 1.5],
  // At reach 14 the flight spans 14 units, and at height 6 the apex stands 6 units up.
  extentMax: 10.4,
  params: {
    height: { default: 3, min: 0.8, max: 6, about: 'Height of the apex above the line from kick to landing, in units: low drive to towering lob.' },
    reach: { default: 8, min: 3, max: 14, about: 'Distance flown along its direction when no target is given, in units.' },
    flight: { default: 0.9, min: 0.5, max: 1.4, about: 'Seconds the ball takes from the boot to the ground.' },
    width: { default: 0.44, min: 0.12, max: 0.8, about: 'Width of the ribbon at its widest, at the apex, in units.' },
    fade: { default: 0.7, min: 0.25, max: 0.95, about: 'Seconds the ribbon takes to fade away after the ball lands, one segment after another.' },
    pieces: { default: 5, min: 3, max: 8, about: 'How many segments the ribbon is cut into, each of which fades on its own.' },
    ball: { default: 0.36, min: 0.14, max: 0.6, about: 'Radius of the ball in units.' },
    glints: { default: 26, min: 0, max: 60, about: 'Glints shed along the ribbon as the ball passes; 0 for none.' },
    kick: { default: 1, min: 0.4, max: 2, about: 'Size of the flash and sparks at the boot.' },
    turf: { default: 10, min: 2, max: 24, about: 'Chips of turf thrown up where the ball lands.' },
  },
  variants: {
    lob: {
      about: 'A towering lob: the ball climbs high and hangs, with a long slow ribbon.',
      params: { height: 5.4, flight: 1.35, reach: 7, fade: 0.9, width: 0.45 },
    },
    drive: {
      about: 'A low hard drive: a fast, flat, thin ribbon that fades almost at once.',
      params: { height: 0.9, flight: 0.55, reach: 12, width: 0.2, fade: 0.35, pieces: 4, glints: 12 },
    },
    comet: {
      about: 'A blazing comet of a shot: a fat orange ribbon trailing a shower of glints.',
      colors: ['#ff9a2e', '#ff3d2a', '#fff1a8'], params: { width: 0.62, glints: 56, fade: 0.9, ball: 0.38, kick: 1.6 },
    },
    frost: {
      about: 'An icy, finely cut ribbon of many short segments, with no turf thrown up.',
      colors: ['#1fb6e8', '#1f4fd8', '#bff3ff'], params: { pieces: 8, width: 0.3, glints: 40, fade: 0.5 }, parts: { landing: { off: true } },
    },
    glitterWheel: {
      about: 'A spinning spoked wheel trailing a wide, glittering ribbon arc with no kick or turf.',
      colors: ['#ffd859', '#ff5cc8', '#78f4ff', '#fffdf2'],
      glow: 1.35,
      intensity: 1.5,
      density: 2.8,
      params: { height: 2.8, reach: 9.5, flight: 1.25, width: 0.78, fade: 0.95, pieces: 5, ball: 0.6, glints: 60 },
      parts: {
        kick: { off: true },
        landing: { off: true },
        ball: { size: 1.2, colors: ['#ffcf40', '#5a2600', '#fff2a6', '#fff7d9'] },
        glints: { size: 3.6, colors: ['#fff39e', '#ff8ae2', '#8cf7ff', '#ffffff'] },
      },
    },
  },
  build(fx) {
    const flight = fx.p.flight;
    const fadeLen = fx.p.fade;
    const total = flight + fadeLen;
    const N = Math.round(fx.p.pieces);
    const height = fx.p.height;
    const size = fx.p.ball;
    const x0 = fx.target ? 0 : -fx.p.reach / 2;
    const goal: Vec2 = fx.target ?? [fx.p.reach / 2, 0];

    /** Where the ball is when it has flown a share k of its way: a straight run with a bow up in the middle. */
    const spot = (k: number): Vec2 => [lerp(x0, goal[0], k), lerp(0, goal[1], k) + 4 * height * k * (1 - k)];
    /** The share of the flight done at time t. */
    const done = (t: number): number => clamp01(t / flight);
    const start = spot(0);
    const apex = spot(0.5);
    const end = spot(1);
    // The ribbon is widest at the apex and pinches toward the boot and the ground.
    const profile = (k: number): number => 0.3 + 0.7 * Math.sin(Math.PI * clamp01(k)) ** 0.8;
    // It swells a little as the ball passes the top.
    const swell = (t: number): number => 1 + 0.4 * Math.exp(-(((t - flight / 2) / (flight * 0.22)) ** 2));
    const slope = Math.atan2(spot(0.04)[1] - start[1], spot(0.04)[0] - start[0]);

    // The kick: a flash at the boot, sparks along the launch and a little dust.
    fx.shape(burst, {
      name: 'kick', at: 0, dur: 0.16, pos: start, size: ramp(0.4 * fx.p.kick, 1.2 * fx.p.kick, ease.outExpo), rot: fx.rand.angle(),
      color: 'core', color2: 'primary', alpha: fall(0.3), glow: 0.9, p: { spikes: 6, sharp: 2 },
    });
    fx.shape(ring, {
      name: 'kick', at: 0.02, dur: 0.26, pos: start, size: ramp(0.6 * fx.p.kick, 1.4 * fx.p.kick, ease.outCubic), color: 'secondary', color2: 'primary', alpha: fall(0.2), glow: 0.8,
      p: { radius: ramp(0.2, 0.92, ease.outCubic), width: ramp(0.16, 0.02) },
    });
    fx.sprites({
      name: 'kick', sprite: 'spark', count: 9 * fx.p.kick * fx.intensity, life: [0.15, 0.32], from: { shape: 'point', at: start }, dir: slope, spread: 1.1,
      speed: [3.5 * fx.p.kick, 8 * fx.p.kick], drag: 6, size: [0.06, 0.1], aspect: [2.5, 4.5], sizeOver: fall(0.3), color: ['core', 'primary', 'accent'], glow: 1,
    });

    // The ribbon: one band per piece, each laid along its own stretch of the path. A piece unrolls as the ball flies over
    // it and, once the ball has passed the top, closes up from its tail end toward the ball, one piece after another.
    const colour = (k0: number, k1: number): readonly Role[] => [roleAt(k0), roleAt(k1)];
    for (let i = 0; i < N; i += 1) {
      const passed = (flight * (i + 1)) / N;
      const goes = Math.max(passed, flight * 0.5 + (N > 1 ? (fadeLen * 0.5 * i) / (N - 1) : 0));
      const goneBy = fadeLen * 0.45;
      fx.ribbon({
        name: 'ribbon', at: 0, dur: total, segments: 14,
        path: (s) => spot((i + clamp01(s)) / N),
        head: (u) => clamp01(done(u * total) * N - i),
        tail: (u) => clamp01((u * total - goes) / goneBy),
        width: (u) => fx.p.width * swell(u * total),
        taper: (s) => profile((i + clamp01(s)) / N),
        color: colour(i / N, (i + 1) / N),
        alpha: 1, glow: 0.85,
      });
    }

    // The glints are shed from the stretch the ball is flying over, a piece at a time.
    for (let i = 0; i < N; i += 1) {
      const n = Math.round((fx.p.glints * flight * (i + 1)) / N) - Math.round((fx.p.glints * flight * i) / N);
      fx.sprites({
        name: 'glints', sprite: 'mote', count: n * fx.intensity, at: (flight * i) / N, emit: flight / N, life: [0.3, 0.6],
        from: { shape: 'line', from: spot(i / N), to: spot((i + 1) / N) }, speed: [0.2, 0.9], size: [0.05, 0.1],
        sizeOver: fall(0), color: ['secondary', 'primary', 'accent'], glow: 1,
      });
    }

    // The ball rides the path as shapes, so the game's wind does not blow it off.
    const ballLife = flight + 0.14;
    const place = (u: number): Vec2 => spot(done(u * ballLife));
    const bigger = (r: number): number => r * (1 + (fx.look.chunk - 1) * clamp01((0.8 - r) / 0.5));
    const shrink = (u: number): number => 1 - ease.in(clamp01((u * ballLife - flight) / 0.14));
    fx.shape(glow, {
      name: 'ball', at: 0, dur: ballLife, pos: place, size: (u) => bigger(size * 2.6) * shrink(u), color: 'secondary', color2: 'primary', alpha: 0.75, glow: 1, p: { power: 2.5 },
    });
    fx.shape(disc, {
      name: 'ball', at: 0, dur: ballLife, pos: place, size: (u) => (bigger(size) / 0.8) * shrink(u), color: 'core', color2: 'core', glow: 0.8, p: { radius: 0.8, hole: -1, bloom: 0 },
    });
    fx.shape(burst, {
      name: 'ball', at: 0, dur: ballLife, pos: place, size: (u) => (bigger(size) / 0.8) * 0.8 * shrink(u), rot: (u) => u * ballLife * 9,
      color: 'secondary', color2: 'secondary', alpha: 0.85, glow: 0, p: { spikes: 5, sharp: 1.2, inner: 0.35, jitter: 0 },
    });

    // The apex: a flare as the ball passes the top, the ribbon's brightest moment.
    const top = Math.max(0, flight * 0.5 - 0.1);
    if (fx.look.edge > 0.2) {
      fx.shape(glow, {
        name: 'apex', at: top, dur: 0.5, pos: apex, size: (u) => (0.8 + (1.4 + height * 0.15) * ease.outCubic(u)) * (1 - ease.in(u)), color: 'primary', color2: 'core', alpha: bump(0.3), glow: 1, p: { power: 2 },
      });
    }
    fx.shape(burst, {
      name: 'apex', at: top + 0.05, dur: 0.3, pos: apex, size: ramp(0.7, 1.7, ease.outExpo), rot: fx.rand.angle(), color: 'core', color2: 'primary', alpha: fall(0.3), glow: 0.9, p: { spikes: 4, sharp: 2.4 },
    });
    fx.light({ name: 'light', at: top, dur: 0.6, pos: apex, color: 'primary', intensity: bump(0.35), radius: 3.5 });

    // The landing: a ring on the ground, a puff and chips of turf.
    fx.shape(ring, {
      name: 'landing', at: flight, dur: 0.3, pos: end, space: 'ground', size: 1.9, color: 'accent', color2: 'primary', alpha: fall(0.2), glow: 0.7,
      p: { radius: ramp(0.15, 0.92, ease.outCubic), width: ramp(0.16, 0.02) },
    });
    fx.sprites({
      name: 'landing', sprite: 'puff', count: 4 * fx.intensity, at: flight, life: [0.3, 0.5], from: { shape: 'point', at: end }, dir: Math.PI / 2, spread: 2.6,
      speed: [0.6, 2], drag: 3, size: [0.14, 0.24], sizeOver: ramp(0.6, 1.3, ease.out), alphaOver: fall(0.3), color: 'secondary', glow: 0.4,
    });
    fx.sprites({
      name: 'landing', sprite: 'shard', count: fx.p.turf * fx.intensity, at: flight, life: [0.35, 0.6], from: { shape: 'point', at: end }, dir: Math.PI / 2, spread: 1.7,
      speed: [2.5, 6], gravity: 14, drag: 1, size: [0.05, 0.1], sizeOver: fall(0.5), color: ['primary', 'accent', 'secondary'], glow: 0.6,
    });

    fx.sound('hit', { volume: 0.8 });
    fx.sound('whoosh', { at: 0.04, volume: 0.6, pitch: 1.1 });
    fx.sound('pop', { at: flight, volume: 0.6 });
    fx.feel({ shake: 0.08 });
    fx.feel({ at: flight, shake: 0.05 });
    fx.signal('land', flight);
  },
});
