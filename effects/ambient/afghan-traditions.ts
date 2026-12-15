import { defineEffect, ease, fade, fall, keys } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { paperKite } from '../../shapes/ambient-kite.ts';

// Seconds in all.
const DURATION = 2.2;
// When the kite is thrown, and how long its upward jerk takes.
const THROW = 0.8;
const JERK = 0.5;
// The last stretch, in seconds, in which everything closes up to nothing.
const CLOSE = 0.3;
const UP = Math.PI / 2;
// The kite's quad: its half-height in units per unit of `kite`, with the quad a little larger than the kite.
const KITE_QUAD = 1.05;

export default defineEffect({
  id: 'ambient.afghan-traditions',
  title: 'Kite launch',
  category: 'ambient',
  use: 'A crowd runs together and throws a paper kite into the wind: it jerks up and scatters a ring of dust. Play it on the ground where the flyers stand, as a festival, rooftop or celebration beat.',
  find: {
    en: ['kite', 'kite launch', 'kite flying', 'paper kite', 'rooftop', 'crowd runs', 'festival', 'throw kite', 'dust ring', 'wind'],
    zh: ['风筝', '放风筝', '起飞', '人群奔跑', '尘土', '节日'],
  },
  events: ['spawn', 'reward.big'],
  timing: 'once',
  duration: DURATION,
  extent: 2.8,
  center: [-0.5, 1.7],
  extentMax: 6.4,
  source: 'afghan-traditions/launch-crowd-bloom',
  params: {
    crowd: { default: 10, min: 3, max: 24, about: 'How many flyers run together.' },
    pace: { default: 2.4, min: 1.4, max: 4, about: 'How fast the flyers run, in units per second.' },
    height: { default: 3, min: 1.8, max: 4.2, about: 'How high the kite is jerked into the sky, in units.' },
    kite: { default: 0.65, min: 0.3, max: 0.85, about: 'Size of the kite, as its half-height in units.' },
    dust: { default: 18, min: 4, max: 44, about: 'Dust puffs kicked up by the runners and by the launch.' },
    bloom: { default: 1, min: 0.5, max: 1.8, about: 'How wide the ring of dust spreads round the kite as it jerks up.' },
    tail: { default: 1.1, min: 0.5, max: 2, about: 'Length of the kite tail, in units.' },
    sway: { default: 0.6, min: 0, max: 1, about: 'How much the kite sways and tilts in the wind; 0 holds it still.' },
  },
  variants: {
    festival: {
      about: 'A holiday crowd: many flyers in bright colours, a bigger kite and a wide ring of dust.',
      colors: ['#ffb12b', '#d2381f', '#2fa7d8', '#fff2c2'], params: { crowd: 20, kite: 0.7, bloom: 1.4, dust: 30 },
    },
    dusk: {
      about: 'Evening flying: a few flyers, a deep rose sky and a high, slow kite.',
      colors: ['#ff7a59', '#7a2f6b', '#ffcf6b', '#ffe9c9'], params: { crowd: 5, height: 3.8, sway: 1, dust: 8 }, speed: 0.8,
    },
    gust: {
      about: 'A strong gust: fast runners, a low sharp jerk and a tight ring of dust blown sideways.',
      params: { pace: 3.6, height: 2.2, bloom: 0.7, sway: 0.2 }, wind: 6,
    },
    miniature: {
      about: 'A tiny toy kite on a short run, for small scenes.',
      params: { crowd: 4, kite: 0.32, tail: 0.6, height: 2 }, scale: 0.7,
    },
  },
  build(fx) {
    const n = fx.intensity;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const flat = fx.look.solid > 0;
    const light = fx.look.backdrop === 'light';
    // The kite's colours, and the dust, which is the warm light of the afternoon (the hot colour over dark, the main over light).
    const hot: Role = light ? 'primary' : 'core';
    const K = fx.p.kite;
    const H = fx.p.height;
    const sway = fx.p.sway;
    const wake = (t: number): number => Math.max(0, Math.min(1, t / JERK));
    // Where the kite is, seconds after the throw: tossed from the front of the crowd, jerked up and out, then swaying.
    const kiteAt = (t: number): [number, number] => {
      const k = wake(t);
      const settle = Math.max(0, t - JERK);
      const x = -0.4 + 1.5 * ease.out(k) + sway * 0.1 * Math.sin(settle * 3.1);
      const y = 0.85 + (H - 0.85) * ease.outBack(k) + sway * 0.08 * Math.sin(settle * 4.3 + 1);
      return [x, y];
    };
    const tilt = (t: number): number => -0.35 * (1 - ease.out(wake(t))) + sway * 0.18 * Math.sin(Math.max(0, t - JERK) * 3.1 + 0.5);
    // The hand holding the string, at the front of the crowd.
    const hand: [number, number] = [-0.5, 0.5];
    const life = DURATION - THROW;
    const end = (t: number): number => (t > life - CLOSE ? Math.max(0, (life - t) / CLOSE) : 1);
    const endAll = (t: number): number => (t > DURATION - CLOSE ? Math.max(0, (DURATION - t) / CLOSE) : 1);
    const run = fx.p.pace;
    const sizeK = K * KITE_QUAD;

    // ---- the rooftop: a flat line of concrete the flyers run along
    fx.ribbon({
      name: 'roof', segments: 4, head: (u) => ease.out(Math.min(1, u * 6)), tail: 0, width: (u) => 0.07 * Math.sqrt(chunk) * endAll(u * DURATION), taper: () => 1,
      path: (s) => [-2.7 + 3.4 * s, 0], color: ['secondary', 'secondary', 'primary'], glow: 0.1, alpha: (u) => endAll(u * DURATION),
    });

    // ---- the flyers run together toward the throw, bobbing as they go
    fx.sprites({
      name: 'crowd', sprite: 'disc', count: fx.p.crowd * n, emit: 0.25, life: [THROW + 0.3, THROW + 0.45],
      from: { shape: 'box', w: 0.9, h: 0.35, at: [-2.5, 0.4] }, dir: 0, spread: 0.02, speed: [run * 0.9, run * 1.15], drag: 0,
      size: [0.11, 0.16], aspect: [1.5, 1.9], rot: UP, wobble: { amp: 0.07, freq: 5 },
      sizeOver: keys([0, 0.9], [0.1, 1], [0.7, 1], [1, 0]), alphaOver: pix ? undefined : fade(0.05, 0.2),
      color: ['secondary', 'accent', 'primary', 'secondary'], glow: 0.1,
    });
    // Dust kicked up behind them, drifting up and settling.
    fx.sprites({
      name: 'dust', sprite: 'puff', count: fx.p.dust * 0.6 * n, emit: THROW, life: [0.5, 0.9],
      from: { shape: 'line', from: [-2.5, 0.05], to: [-0.6, 0.05] }, dir: UP, spread: 1.2, speed: [0.2, 0.7], gravity: -0.4, drag: 1.2,
      size: [0.14, 0.28], sizeOver: keys([0, 0.4], [0.3, 1], [1, 0]), alphaOver: pix ? undefined : fade(0.1, 0.6),
      color: [hot, 'primary', 'accent'], glow: 0.2,
    });

    // ---- the kite, thrown at THROW and jerked up into the sky
    fx.shape(glow, {
      name: 'sky', at: THROW, size: 0.9 + K * 1.2, color: 'primary', color2: hot, glow: 1,
      pos: (u) => kiteAt(u * life), alpha: (u) => 0.35 * Math.min(1, u * 8) * end(u * life) * (flat ? 0 : 1), p: { power: 1.8 },
    });
    fx.ribbon({
      name: 'string', at: THROW, segments: 14, head: 1, tail: 0, width: 0.035 * Math.sqrt(chunk) * 1, taper: () => 1,
      path: (s, u) => {
        const t = u * life;
        const k = kiteAt(t);
        const top: [number, number] = [k[0], k[1] - 0.8 * K];
        const sag = 0.35 * (1 - ease.out(wake(t))) * Math.sin(Math.PI * s);
        return [hand[0] + (top[0] - hand[0]) * s, hand[1] + (top[1] - hand[1]) * s - sag];
      },
      color: ['core', 'secondary'], glow: 0.1, alpha: (u) => end(u * life),
    });
    fx.shape(paperKite, {
      name: 'kite', at: THROW, size: (u) => sizeK * end(u * life) * (0.5 + 0.5 * ease.out(Math.min(1, u * life * 6))),
      pos: (u) => kiteAt(u * life), rot: (u) => tilt(u * life), color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.2,
      alpha: (u) => end(u * life), p: { w: 0.6, spar: 0.07 },
    });
    // The tail: a streamer with bows, waving below the kite.
    fx.ribbon({
      name: 'tail', at: THROW, segments: 16, head: 1, tail: 0, width: (u) => 0.1 * Math.sqrt(chunk) * end(u * life), taper: (s) => 1 - 0.6 * s,
      path: (s, u) => {
        const t = u * life;
        const k = kiteAt(t);
        const wave = (0.08 + 0.2 * sway) * Math.sin(7 * s - t * 6) * s;
        return [k[0] + wave * K * 2 - 0.12 * s, k[1] - 0.9 * K - s * fx.p.tail * 0.8];
      },
      color: ['secondary', 'accent', 'primary'], glow: 0.2, alpha: (u) => end(u * life),
    });

    // ---- the jerk: a ring of dust bursts out across the sky round the kite
    const at0 = kiteAt(0.12);
    fx.shape(ring, {
      name: 'bloom', at: THROW + 0.05, dur: 0.6, pos: at0, size: 1.6 * fx.p.bloom + 0.4, color: hot, color2: 'primary', glow: 0.7,
      alpha: fall(0.1, ease.out), p: { radius: (u) => 0.2 + 0.7 * ease.outCubic(u), width: (u) => 0.12 * chunk * (1 - ease.out(u)) + 0.01, bloom: 0.5 },
    });
    fx.sprites({
      name: 'bloom', sprite: 'puff', at: THROW + 0.05, count: fx.p.dust * 0.8 * n, emit: 0.1, life: [0.6, 1],
      from: { shape: 'ring', r: 0.25, at: at0 }, speed: [0.9 * fx.p.bloom, 1.9 * fx.p.bloom], drag: 2.2,
      size: [0.14, 0.3], sizeOver: keys([0, 0.4], [0.2, 1], [1, 0]), alphaOver: pix ? undefined : fade(0.05, 0.6),
      color: [hot, 'primary', 'accent', 'secondary'], glow: 0.4,
    });

    fx.light({ name: 'light', at: THROW, pos: at0, color: 'primary', intensity: keys([0, 0], [0.15, 0.9], [1, 0]), radius: 3 + K * 2, dur: 0.9 });

    fx.sound('whoosh', { at: THROW - 0.1, volume: 0.45 });
    fx.sound('pop', { at: THROW + 0.05, volume: 0.35 });
    fx.sound('sweep', { at: THROW + 0.1, volume: 0.3 });
  },
});
