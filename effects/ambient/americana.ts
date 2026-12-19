import { clamp01, defineEffect, ease, keys, ramp } from '../../core/index.ts';
import { neonPool, neonSign } from '../../shapes/ambient-neon-tube.ts';

type Param = 'tubes' | 'strikeDelay' | 'glowSpread' | 'tubeWidth' | 'flicker' | 'reflection' | 'spacing' | 'size' | 'sparks' | 'hum';

/** The whole ignition, in seconds: the letters light one after another, hold, then go dark together in the last half second. */
const DURATION = 2.8;
/** Seconds a letter takes from its first strike to full colour. */
const LIGHT = 0.75;
/** The closing fade, in seconds. */
const OUT = 0.55;

export default defineEffect({
  id: 'ambient.americana',
  title: 'Diner sign ignition',
  category: 'ambient',
  kind: 'lamprow',
  objects: ['tubes'],
  use: 'A neon sign switches on, one letter at a time, over a wet pavement. Play it where a diner, motel or shop sign is lit; the origin is the pavement under the middle of the sign.',
  find: {
    en: ['neon sign', 'diner sign', 'sign ignition', 'neon tubes', 'sign on', 'open sign', 'motel sign', 'americana', 'wet pavement reflection'],
    zh: ['霓虹灯', '霓虹招牌', '点亮招牌', '餐厅招牌', '灯管点亮', '湿路面倒影'],
  },
  events: ['level.start', 'checkpoint'],
  timing: 'once',
  duration: DURATION,
  extent: 3.9,
  // Eight letters at the largest size, spacing and spread: the row, the reflection below it and the pool of light round it.
  extentMax: 8.2,
  params: {
    tubes: { default: 6, min: 3, max: 8, about: 'How many letters of tube the sign has. Rounded to a whole number.' },
    strikeDelay: { default: 0.2, min: 0.06, max: 0.28, about: 'Seconds between one letter striking and the next.' },
    glowSpread: { default: 1, min: 0.4, max: 1.6, about: 'How far the halo round each tube and the pool of light on the pavement spread.' },
    tubeWidth: { default: 1, min: 0.6, max: 1.8, about: 'How thick the glass tube is, as a share of the usual thickness.' },
    flicker: { default: 0.6, min: 0, max: 1, about: 'How badly each tube stutters before it catches; 0 lights cleanly at once.' },
    reflection: { default: 0.6, min: 0.15, max: 1, about: 'How bright the letters are in the wet pavement beneath the sign.' },
    spacing: { default: 1, min: 0.8, max: 1.3, about: 'Gap between the letters, as a share of the usual pitch.' },
    size: { default: 1, min: 0.7, max: 1.5, about: 'Height of the letters, as a share of the usual height.' },
    sparks: { default: 3, min: 0, max: 8, about: 'Sparks that jump from each tube as it strikes; 0 for none.' },
    hum: { default: 0.5, min: 0, max: 1, about: 'How much the lit tubes shimmer with the mains hum; 0 holds them steady.' },
  },
  variants: {
    open: {
      about: 'A red and blue OPEN sign: fast ignition, short tubes and a hard flicker.',
      colors: ['#ff3b30', '#2b7bff', '#ffb3a8', '#ffffff'], params: { tubes: 4, strikeDelay: 0.1, flicker: 1, spacing: 1.2 },
    },
    motel: {
      about: 'A slow motel sign in sickly green and amber: wide spread, a deep puddle and a heavy hum.',
      colors: ['#7dff5a', '#ffb02e', '#e8ff9c', '#fffbe0'], params: { tubes: 8, strikeDelay: 0.26, glowSpread: 1.5, hum: 1, reflection: 1 },
    },
    motelLightsOut: {
      about: 'Five neon letters on a motel sign go dark one by one from right to left.',
      reverse: true,
      colors: ['#ff493c', '#43e9cd', '#ffa552', '#fff3dc'],
      params: { tubes: 5, strikeDelay: 0.28, spacing: 1.15, size: 1.12, flicker: 0, hum: 0, sparks: 0, glowSpread: 0.85, reflection: 0.35 },
    },
    dim: {
      about: 'A tired sign with thinner tubes, little glow and a faint reflection, still stuttering.',
      params: { tubeWidth: 0.8, glowSpread: 0.5, reflection: 0.3, flicker: 1, sparks: 0 }, parts: { pool: { off: true } },
    },
    giant: {
      about: 'A big roadside sign: tall fat letters, spread wide, throwing a shower of sparks.',
      params: { size: 1.5, tubeWidth: 1.6, spacing: 1.2, tubes: 5, sparks: 8, glowSpread: 1.3 },
    },
    stallLetters: {
      about: 'Compact market-stall neon letters in warm amber and coral-red, flickering and glowing brightly with a heavy hum.',
      colors: ['#ff5e2b', '#ffd03b', '#ff8c42', '#fff7d6'],
      glow: 1.25,
      params: { tubes: 5, strikeDelay: 0.14, glowSpread: 1.45, tubeWidth: 1.15, flicker: 1, hum: 0.95, reflection: 0.3, spacing: 0.9, size: 0.9, sparks: 2 },
      parts: { reflection: { off: true } },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const N = Math.round(fx.p.tubes);
    const size = fx.p.size;
    const Q = 0.85 * size;
    const pitch = Q * 0.95 * fx.p.spacing;
    const signY = 0.8 * size + 0.9;
    // The last letter must be lit, and have held for a moment, before the fade at the end.
    const gap = Math.min(fx.p.strikeDelay, (DURATION - LIGHT - 0.4) / Math.max(1, N - 1));
    const spread = fx.p.glowSpread;
    const reach = ((N - 1) * gap + LIGHT) / DURATION;
    // Flat themes ink every edge, which eats a thin tube: they draw it fatter.
    const width = 0.1 * fx.p.tubeWidth * (fx.look.solid > 0 ? 1.7 : 1);
    // The thin hot line burns toward white on a dark backdrop; over a light one white would vanish.
    const hot = fx.look.backdrop === 'light' ? 0.15 : 1;
    // The whole sign goes dark together in the last half second.
    const out = (u: number): number => 1 - ease.smooth(clamp01((u * DURATION - (DURATION - OUT - 0.12)) / OUT));
    const half = ((N - 1) * pitch) / 2 + Q;
    const letters = { count: N, pitch, gap, flick: fx.p.flicker, hum: fx.p.hum };
    const tube = { ...letters, q: Q, width, spread, hot };

    // The letters and their reflection in the wet pavement under the sign.
    fx.shape(neonSign, {
      name: 'tubes', pos: [0, signY], size: [half, Q], color: 'primary', color2: 'accent', color3: 'secondary', alpha: out, glow: 0.9, p: tube,
    });
    fx.shape(neonSign, {
      name: 'reflection', pos: [0, -signY * 0.95], size: [half, Q * 1.22], color: 'primary', color2: 'accent', color3: 'secondary',
      alpha: (u) => out(u) * fx.p.reflection * 0.8, glow: 0.7, p: { ...tube, width: width * 1.2, flip: 1, wet: 1 },
    });
    // The colour the tubes spill onto the pavement: broad soft light, or in flat styles flat puddles that stay apart.
    const puddle = fx.look.solid > 0
      ? { wide: Q * (0.5 + 0.3 * spread), high: Q * (0.22 + 0.16 * spread) }
      : { wide: Q * (1 + 0.8 * spread), high: Q * (0.5 + 0.4 * spread) };
    fx.shape(neonPool, {
      name: 'pool', pos: [0, -0.25], space: 'ground', size: [half + Q, puddle.high], color: 'primary', color2: 'accent', color3: 'secondary',
      alpha: (u) => out(u) * fx.p.reflection, glow: 1, p: { ...letters, ...puddle },
    });

    // Sparks jumping off the glass as the letters strike, one after another along the sign.
    if (fx.p.sparks >= 1) {
      fx.sprites({
        name: 'sparks', sprite: 'spark', dur: DURATION, loop: false, count: fx.p.sparks * N * n, emit: (N - 1) * gap + 0.2, life: [0.2, 0.45],
        from: { shape: 'box', w: half * 2, h: 1.2 * Q, at: [0, signY] }, dir: Math.PI / 2, spread: 2.4, speed: [1.5, 4], drag: 2.5, gravity: 8,
        size: [0.04, 0.08], aspect: [2, 4], sizeOver: ramp(1, 0.2), alphaOver: keys([0, 1], [0.6, 0.8], [1, 0]), color: ['core', 'primary', 'accent', 'secondary'], glow: 1,
      });
    }

    fx.light({
      name: 'light', dur: DURATION, pos: [0, signY * 0.6], color: 'primary', radius: 4 + half,
      intensity: (u) => 1.6 * clamp01(u / reach) * out(u),
    });
    for (let i = 0; i < N; i++) fx.sound('zap', { at: i * gap, volume: 0.3, pitch: 0.9 + 0.06 * i });
    fx.sound('charge', { volume: 0.35 });
  },
});
