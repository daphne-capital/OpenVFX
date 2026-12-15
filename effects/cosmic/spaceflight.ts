import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param = 'ringSize' | 'ringWidth' | 'flashDelay' | 'flameLength' | 'exhaustSpread' | 'steam' | 'steamHeight' | 'sparks';

/** Seconds the whole ignition takes. The longest wait (0.5 s) plus the longest steam life and its release fits. */
const DURATION = 2.8;
const UP = Math.PI / 2;

export default defineEffect({
  id: 'cosmic.spaceflight',
  title: 'Launch pad ignition',
  category: 'cosmic',
  use: 'A rocket lights its engines on the pad: a flash under the engines, a white ring of exhaust bursting across the ground and clouds of steam rolling out of the trench. Play it at the base of the rocket as the countdown ends.',
  find: {
    en: ['rocket launch', 'ignition', 'engine start', 'launch pad', 'liftoff', 'exhaust ring', 'blast off', 'rocket engine', 'steam trench', 'countdown zero'],
    zh: ['火箭发射', '点火', '发射台', '尾焰', '升空', '蒸汽', '引擎启动'],
  },
  events: ['level.start', 'spawn'],
  timing: 'once',
  duration: DURATION,
  extent: 6.4,
  center: [0, 0],
  extentMax: 12,
  source: 'spaceflight/pad-ignition-ring',
  params: {
    ringSize: { default: 4, min: 1.5, max: 8, about: 'Radius the white ring of exhaust spreads to across the ground, in units; the steam rolls out as far.' },
    ringWidth: { default: 1, min: 0.4, max: 2.2, about: 'Thickness of the ring as a share of its usual band: 0.4 a fine line, 2.2 a heavy wave.' },
    flashDelay: { default: 0.12, min: 0, max: 0.5, about: 'Seconds between the engine flash and the ring bursting out: 0 for both together.' },
    flameLength: { default: 1, min: 0.5, max: 1.8, about: 'How far the jet of flame shoots down beneath the engines, as a share of the usual length.' },
    exhaustSpread: { default: 0.45, min: 0.15, max: 1.1, about: 'How far the sideways exhaust fans up from the ground, in radians: low hugs the concrete, high billows.' },
    steam: { default: 18, min: 4, max: 36, about: 'How many clouds of steam roll out of the trench.' },
    steamHeight: { default: 1, min: 0.4, max: 2.2, about: 'How high the steam climbs as it drifts, as a share of the usual height.' },
    sparks: { default: 16, min: 0, max: 40, about: 'How many hot sparks fly off the ground; 0 for none.' },
  },
  variants: {
    lunar: {
      about: 'A launch from a dusty grey moon: low gravity, a wide ring of dust and no steam.',
      colors: ['#cfc7bd', '#8a8278', '#e8e1d5'], gravity: 0.25, params: { ringSize: 6, sparks: 30, exhaustSpread: 0.25 }, parts: { steam: { off: true } },
    },
    cryo: {
      about: 'A cold-fuel launch: blue-white vapour, a thick fog of steam and a shorter, cooler flame.',
      colors: ['#7ad8ff', '#2f7fff', '#d9f6ff'], params: { steam: 36, steamHeight: 1.8, flameLength: 0.7, sparks: 4 },
    },
    ember: {
      about: 'A hot solid-fuel launch: a long red flame and a spray of sparks over a thin haze of steam.',
      colors: ['#ff6a2b', '#c4170c', '#ffd27a'], params: { flameLength: 1.7, sparks: 40, steam: 6, ringWidth: 1.6 },
    },
    mini: {
      about: 'A small model rocket: a tight ring, a short flame and a puff of steam.',
      scale: 0.5, params: { ringSize: 3, steam: 8, sparks: 6 },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const R = fx.p.ringSize;
    const wait = fx.p.flashDelay;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const fan = fx.p.exhaustSpread;
    const length = fx.p.flameLength;
    const rise = fx.p.steamHeight;
    // A pixel mark fades into a checker, so there particles come and go by size alone.
    const alphaOut = (up: number, down: number) => (pix ? undefined : fade(up, down));

    // ---- the ignition flash under the engines: a hard white pop, a star and a pool of heat
    if (!flat) {
      fx.shape(glow, { name: 'flash', dur: 0.14, pos: [0, -0.3], size: ramp(1.4, 2.8 * Math.sqrt(R / 4), ease.outExpo), color: 'core', color2: 'primary', alpha: fall(0.2), glow: 1 });
    }
    fx.shape(burst, {
      name: 'flash', dur: 0.16, pos: [0, -0.3], size: ramp(1, 2.2 * Math.sqrt(R / 4), ease.outExpo), rot: fx.rand.angle(), color: 'core', color2: 'primary',
      alpha: fall(0.3), glow: 0.9, p: { spikes: 12, sharp: 1.8, inner: ramp(0.4, 0.14), jitter: 0.5 },
    });

    // ---- the jet of flame, shooting down out of the engines for as long as the ring is bursting
    fx.sprites({
      name: 'flame', sprite: 'puff', count: 90 * n, emit: 1.1, life: [0.35, 0.65], from: { shape: 'line', from: [-0.45, -0.2], to: [0.45, -0.2] },
      dir: -UP, spread: 0.28, speed: [6 * length, 10 * length], drag: 1.4, size: [0.5, 0.85], sizeOver: ramp(1, 0.3),
      rot: [0, 6.28], color: ['core', 'primary', 'secondary'], alphaOver: alphaOut(0.08, 0.5), glow: 0.9,
    });
    if (!flat) fx.shape(glow, {
      name: 'flame', dur: 1.3, pos: [0, -0.9 * length], size: [0.9, 1.5 * length], color: 'primary', color2: 'core', alpha: keys([0, 0], [0.1, 0.6], [0.75, 0.5], [1, 0]), glow: 1, p: { power: 1.5 },
    });

    // ---- the ring of exhaust: a white wave across the concrete, then a second, fainter one behind it
    const band = (0.1 * fx.p.ringWidth) * Math.min(chunk, 1.4);
    if (flat) {
      fx.shape(solidRing, {
        name: 'ring', at: wait, dur: 0.75, space: 'ground', size: R * 1.1, color: 'core', color2: 'accent', glow: 0,
        p: { radius: ramp(0.1, 0.9, ease.outCubic), width: keys([0, 0], [0.08, band], [1, 0]) },
      });
      fx.shape(solidRing, {
        name: 'ring', at: wait + 0.18, dur: 0.9, space: 'ground', size: R * 1.1, color: 'secondary', color2: 'accent', glow: 0,
        p: { radius: ramp(0.08, 0.72, ease.outCubic), width: keys([0, 0], [0.1, band * 0.7], [1, 0]) },
      });
    } else {
      fx.shape(ring, {
        name: 'ring', at: wait, dur: 0.75, space: 'ground', size: R * 1.2, color: 'core', color2: 'accent', alpha: fall(0.3, ease.out), glow: 0.9,
        p: { radius: ramp(0.09, 0.82, ease.outCubic), width: (u: number) => band * 1.3 * (1 - 0.88 * u) / 1.2, bloom: 0.7 },
      });
      fx.shape(ring, {
        name: 'ring', at: wait + 0.18, dur: 0.9, space: 'ground', size: R * 1.2, color: 'secondary', color2: 'accent', alpha: keys([0, 0], [0.15, 0.5], [1, 0]), glow: 0.7,
        p: { radius: ramp(0.07, 0.6, ease.outCubic), width: ramp(0.16 / 1.2, 0.03 / 1.2), bloom: 0.6 },
      });
    }

    // ---- the exhaust itself: bright puffs thrown sideways along the ground from both sides, fanning up as they slow
    for (const side of [0, Math.PI]) {
      fx.sprites({
        name: 'exhaust', sprite: 'puff', at: wait, count: 9 * n, emit: 0.2, life: [0.5, 0.85], from: { shape: 'line', from: [-0.3, -0.5], to: [0.3, -0.5] },
        dir: side, spread: fan, speed: [R * 2, R * 3.4], drag: 2.6, size: [0.38, 0.62], sizeOver: ramp(0.6, 1.5, ease.outCubic),
        rot: [0, 6.28], color: ['core', 'accent', 'secondary', 'primary'], alphaOver: alphaOut(0.06, 0.6), glow: 0.5,
      });
    }

    // ---- the steam: big slow clouds that roll out of the trench along the ground and climb as they go
    for (const side of [0, Math.PI]) {
      fx.sprites({
        name: 'steam', sprite: 'puff', at: wait + 0.08, count: (fx.p.steam / 2) * n, emit: 0.7, life: [1.3, 1.9], from: { shape: 'box', w: 0.8, h: 0.3, at: [0, -0.6] },
        dir: side, spread: 0.5, speed: [R * 1.1, R * 2], drag: 1.1, gravity: -0.9 * rise, size: [0.55, 0.95],
        // Flat themes cannot fade a cloud, so it swells and then shrinks away.
        sizeOver: flat ? keys([0, 0.7], [0.6, 1.8], [1, 0.1]) : ramp(0.7, 1.9, ease.outCubic),
        rot: [0, 6.28], spin: [-0.4, 0.4], wobble: { amp: 0.1, freq: 1.2 }, color: ['core', 'secondary', 'primary'], alpha: 0.7,
        alphaOver: pix ? undefined : keys([0, 0], [0.15, 1], [0.65, 0.6], [1, 0]), glow: 0.2,
      });
    }

    // ---- sparks thrown off the concrete, falling back under the game's gravity
    if (fx.p.sparks >= 1) {
      fx.sprites({
        name: 'sparks', sprite: 'spark', at: wait, count: fx.p.sparks * n, emit: 0.3, life: [0.5, 1], from: { shape: 'line', from: [-0.6, -0.5], to: [0.6, -0.5] },
        dir: UP, spread: 2.4, speed: [R * 1.2, R * 2.4], drag: 1.5, gravity: 7, size: [0.05, 0.09], aspect: [2.5, 4.5],
        sizeOver: fall(0.4), alphaOver: pix ? undefined : fall(0.5), color: ['core', 'accent', 'accent', 'secondary'], glow: 1,
      });
    }

    fx.light({ name: 'flash', dur: 1.4, pos: [0, -0.6], color: 'primary', radius: 4 + 0.8 * R, intensity: keys([0, 3], [0.1, 2.2], [1, 0.5], [1.4, 0]) });
    fx.feel({ shake: 0.55, zoom: 0.02 });
    fx.sound('heavy');
    fx.sound('whoosh', { at: wait, volume: 0.7 });
  },
});
